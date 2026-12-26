"use client";

import {
  acknowledgedSessionBatch,
  commitPracticeStats,
  createSessionEvent,
  hydrateTotalSeconds,
  localCalendarDate,
  MAX_SESSION_EVENT_SECONDS,
  MAX_SESSION_RETRY_MS,
  retryDelayMs,
  sessionRetryDue,
  splitSessionEvent,
  type PracticeSegment,
  type SessionEvent,
} from "@resonance/domain";

const OUTBOX_KEY = "resonance_session_event_outbox_v1";
const GUEST_ID_KEY = "resonance_guest_id_v1";
const STATS_KEY = "resonance_stats";
const ACTIVE_DAYS_KEY = "resonance_active_days";
const MAX_BATCH_SIZE = 100;
const SYNC_TIMEOUT_MS = 15_000;

interface OutboxItem {
  event: SessionEvent;
  attempt: number;
  nextAttemptAt: number;
}

export interface WebStats {
  totalSeconds: number;
  totalMinutes: number;
  sessionsCompleted: number;
  currentStreak: number;
  lastSessionDate: string | null;
}

function readOutbox(): OutboxItem[] {
  try {
    const parsed: unknown = JSON.parse(localStorage.getItem(OUTBOX_KEY) ?? "[]");
    return Array.isArray(parsed) ? (parsed as OutboxItem[]) : [];
  } catch {
    return [];
  }
}

function writeOutbox(items: OutboxItem[]) {
  localStorage.setItem(OUTBOX_KEY, JSON.stringify(items));
}

export function getWebGuestId(): string {
  const existing = localStorage.getItem(GUEST_ID_KEY);
  if (existing) return existing;
  const guestId = crypto.randomUUID();
  localStorage.setItem(GUEST_ID_KEY, guestId);
  return guestId;
}

export function enqueueWebSessionEvent(event: SessionEvent) {
  const outbox = readOutbox();
  if (outbox.some((item) => item.event.id === event.id)) return;
  for (const row of splitSessionEvent(event, () => crypto.randomUUID())) {
    outbox.push({ event: row, attempt: 0, nextAttemptAt: 0 });
  }
  writeOutbox(outbox);
}

function readStoredObject(key: string) {
  try {
    return JSON.parse(localStorage.getItem(key) ?? "null");
  } catch {
    return null;
  }
}

export function readWebStats(): WebStats {
  const saved = readStoredObject(STATS_KEY);
  const totalSeconds = hydrateTotalSeconds(saved?.totalMinutes ?? 0, saved?.totalSeconds);
  return {
    totalSeconds,
    totalMinutes: Math.floor(totalSeconds / 60),
    sessionsCompleted: saved?.sessionsCompleted ?? 0,
    currentStreak: saved?.currentStreak ?? 0,
    lastSessionDate: saved?.lastSessionDate ?? null,
  };
}

export function commitWebPractice(segment: PracticeSegment, endedAt = new Date()): WebStats | null {
  const event = createSessionEvent({
    ...segment,
    eventId: crypto.randomUUID(),
    guestId: getWebGuestId(),
    endedAt,
    localDate: localCalendarDate(endedAt),
  }, "web");
  if (!event) return null;
  const previous = readWebStats();
  const totals = commitPracticeStats(previous, {
    sessionSeconds: segment.elapsedSeconds,
    sessionCommittedSeconds: segment.previouslyCommittedSeconds,
    reason: segment.reason,
  });
  const day = event.localDate;
  const last = previous.lastSessionDate;
  let currentStreak = previous.currentStreak;
  if (!last || day > last) {
    currentStreak = last && Date.parse(day) - Date.parse(last) === 86_400_000
      ? currentStreak + 1 : 1;
  }
  const stats = { ...totals, currentStreak, lastSessionDate: last && day < last ? last : day };

  // Persist both before notifying React or starting an upload. On pagehide
  // the tab can disappear before a state update's effect gets to run.
  enqueueWebSessionEvent(event);
  localStorage.setItem(STATS_KEY, JSON.stringify(stats));
  try {
    const days = JSON.parse(localStorage.getItem(ACTIVE_DAYS_KEY) ?? "[]");
    const history = new Set<string>(Array.isArray(days) ? days : []);
    history.add(day);
    localStorage.setItem(ACTIVE_DAYS_KEY, JSON.stringify([...history].slice(-400)));
  } catch {
    // The local calendar is best effort. The ledger also carries the day.
  }
  return stats;
}

// Guest reconciliation and bootstrap share the upload loop. A hung response
// at any stage must release it so new commits and reconnects can make progress.
export async function fetchWebSync(endpoint: "merge" | "bootstrap" | "session-events", body?: unknown) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), SYNC_TIMEOUT_MS);
  try {
    const response = await fetch(`/api/v1/sync/${endpoint}`, {
      signal: controller.signal,
      ...(body === undefined ? {} : {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      }),
    });
    return {
      status: response.status,
      ok: response.ok,
      data: response.ok ? await response.json() : null,
    };
  } finally {
    clearTimeout(timeout);
  }
}

let activeFlush: Promise<boolean> | null = null;

async function performFlush(): Promise<boolean> {
  while (true) {
    if (typeof navigator !== "undefined" && navigator.onLine === false) return false;
    const now = Date.now();
    let outbox = readOutbox();
    // Old clients could queue an oversized row that rejected the entire batch.
    // Save the replacement ids before the first attempt so retries reuse them.
    if (outbox.some(({ event }) => event.seconds > MAX_SESSION_EVENT_SECONDS)) {
      outbox = outbox.flatMap((item) =>
        splitSessionEvent(item.event, () => crypto.randomUUID()).map((event) => ({ ...item, event }))
      );
      writeOutbox(outbox);
    }
    const eligible = outbox.filter((item) => sessionRetryDue(item.nextAttemptAt, now)).slice(0, MAX_BATCH_SIZE);
    if (!eligible.length) return outbox.length === 0;

    const ids = new Set(eligible.map((item) => item.event.id));
    let acknowledged = false;
    try {
      const response = await fetchWebSync("session-events", {
        idempotencyKey: crypto.randomUUID(),
        clientTimestamp: new Date().toISOString(),
        payload: { events: eligible.map((item) => item.event) },
      });
      if (response.status === 401) return false;
      acknowledged = response.ok && acknowledgedSessionBatch(response.data, eligible.length);
    } catch {
      // Network failures, timeouts and unreadable acknowledgements all retry
      // the original immutable rows, including after a lost commit response.
    }

    // Fetch yielded to other commits. Only mutate the ids in this request.
    const current = readOutbox();
    if (acknowledged) {
      writeOutbox(current.filter((item) => !ids.has(item.event.id)));
      continue;
    }
    writeOutbox(current.map((item) => ids.has(item.event.id) ? {
      ...item,
      attempt: item.attempt + 1,
      nextAttemptAt: Date.now() + retryDelayMs(item.attempt),
    } : item));
    return false;
  }
}

export function flushWebSessionOutbox(): Promise<boolean> {
  if (!activeFlush) {
    activeFlush = performFlush().finally(() => {
      activeFlush = null;
    });
  }
  return activeFlush;
}

export function nextWebSessionRetry(): number | null {
  const outbox = readOutbox();
  if (!outbox.length) return null;
  const next = Math.min(...outbox.map((item) => item.nextAttemptAt));
  return Math.min(MAX_SESSION_RETRY_MS, Math.max(0, next - Date.now()));
}

export async function mergeWebGuestData(): Promise<boolean> {
  // Any pending row, including a row in backoff, would be counted twice if
  // the server inferred a legacy baseline from the aggregate before the row.
  if (!(await flushWebSessionOutbox()) || readOutbox().length) return false;
  const response = await fetchWebSync("merge", {
    settings: readStoredObject("resonance_settings"),
    stats: readStoredObject(STATS_KEY),
  });
  return response.ok;
}

export function hydrateWebStats(server: Partial<WebStats>): WebStats {
  const local = readWebStats();
  const totalSeconds = hydrateTotalSeconds(server.totalMinutes ?? 0, server.totalSeconds);
  if (totalSeconds < local.totalSeconds || readOutbox().length) return local;
  const stats = {
    totalSeconds,
    totalMinutes: Math.floor(totalSeconds / 60),
    sessionsCompleted: Math.max(local.sessionsCompleted, server.sessionsCompleted ?? 0),
    currentStreak: server.currentStreak ?? 0,
    lastSessionDate: server.lastSessionDate?.slice(0, 10) ?? null,
  };
  localStorage.setItem(STATS_KEY, JSON.stringify(stats));
  return stats;
}
