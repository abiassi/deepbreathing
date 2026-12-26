import type { Platform } from "./identity";

export const BREATHING_MODES = [
  "Box Breathing",
  "4-7-8 Relax",
  "Coherent Breathing",
  "Physiological Sigh",
  "Wim Hof Breathing",
  "Pursed Lip Breathing",
  "Nadi Shodhana",
  "Ujjayi Breathing",
  "Belly Breathing",
  "Buteyko Breathing",
  "Tummo Breathing",
  "Breath of Fire",
] as const;

export type BreathingMode = (typeof BREATHING_MODES)[number];

export const SESSION_END_REASONS = [
  "completed",
  "paused",
  "mode_switched",
] as const;

export type SessionEndReason = (typeof SESSION_END_REASONS)[number];

export interface SessionEvent {
  /** Immutable ledger row id, generated on the client for retry safety. */
  id: string;
  /** Stable physical-practice id shared by pause/resume segments. */
  practiceId: string;
  userId?: string;
  guestId?: string;
  startedAt: string;
  endedAt: string;
  seconds: number;
  mode: BreathingMode;
  completed: boolean;
  endReason: SessionEndReason;
  platform: Platform;
  /** The calendar day where the user practiced, in their local timezone. */
  localDate: string;
  clientVersion?: string;
}

export interface UserStats {
  totalMinutes: number;
  totalSeconds?: number;
  sessionsCompleted: number;
  updatedAt: string;
}

export interface UserSettings {
  mode: BreathingMode;
  speedMultiplier: number;
  selectedDuration: number | null;
  muted: boolean;
  hapticsEnabled: boolean;
  keepAwakeEnabled: boolean;
  theme: "system" | "light" | "dark";
  updatedAt: string;
}

/** Older mirrors only recorded whole minutes. New ones retain the remainder. */
export function hydrateTotalSeconds(totalMinutes: number, totalSeconds?: number): number {
  if (totalSeconds != null && Number.isFinite(totalSeconds) && totalSeconds >= 0) {
    return Math.floor(totalSeconds);
  }
  return Number.isFinite(totalMinutes) ? Math.max(0, Math.floor(totalMinutes)) * 60 : 0;
}

/** Floor the running clock, so a fraction left on pause counts on resume. */
function newlyPracticedSeconds(elapsed: number, committed: number): number {
  return Math.max(0, Math.floor(elapsed) - Math.floor(committed));
}

export function commitPracticeStats(
  stats: { totalSeconds: number; sessionsCompleted: number },
  input: { sessionSeconds: number; sessionCommittedSeconds: number; reason: SessionEndReason },
) {
  const delta = newlyPracticedSeconds(input.sessionSeconds, input.sessionCommittedSeconds);
  const totalSeconds = stats.totalSeconds + delta;
  return {
    totalSeconds,
    totalMinutes: Math.floor(totalSeconds / 60),
    sessionsCompleted: stats.sessionsCompleted + (input.reason === "completed" && delta > 0 ? 1 : 0),
  };
}

export function localCalendarDate(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export interface PracticeSegment {
  practiceId: string;
  mode: BreathingMode;
  reason: SessionEndReason;
  elapsedSeconds: number;
  previouslyCommittedSeconds: number;
}

export interface SessionEventInput extends PracticeSegment {
  eventId: string;
  guestId: string;
  endedAt: Date;
  localDate: string;
  clientVersion?: string;
}

export function createSessionEvent(input: SessionEventInput, platform: Platform): SessionEvent | null {
  const seconds = newlyPracticedSeconds(input.elapsedSeconds, input.previouslyCommittedSeconds);
  if (seconds <= 0) return null;
  return {
    id: input.eventId,
    practiceId: input.practiceId,
    guestId: input.guestId,
    startedAt: new Date(input.endedAt.getTime() - seconds * 1000).toISOString(),
    endedAt: input.endedAt.toISOString(),
    seconds,
    mode: input.mode,
    completed: input.reason === "completed",
    endReason: input.reason,
    platform,
    localDate: input.localDate,
    ...(input.clientVersion ? { clientVersion: input.clientVersion } : {}),
  };
}

export const MAX_SESSION_EVENT_SECONDS = 3600;
export const MAX_SESSION_RETRY_MS = 60_000;

export function retryDelayMs(attempt: number): number {
  return Math.min(MAX_SESSION_RETRY_MS, 1_000 * 2 ** Math.max(0, attempt));
}

/** A backward wall-clock correction must not strand persisted retries. */
export function sessionRetryDue(nextAttemptAt: number, now: number): boolean {
  return nextAttemptAt <= now || nextAttemptAt - now > MAX_SESSION_RETRY_MS;
}

/** Untimed practice can exceed the ledger's one-hour limit per row. */
export function splitSessionEvent(event: SessionEvent, newId: () => string): SessionEvent[] {
  if (event.seconds <= MAX_SESSION_EVENT_SECONDS) return [event];
  const rows: SessionEvent[] = [];
  let seconds = event.seconds;
  let start = Date.parse(event.startedAt);
  while (seconds > MAX_SESSION_EVENT_SECONDS) {
    const end = new Date(start + MAX_SESSION_EVENT_SECONDS * 1000);
    rows.push({
      ...event,
      id: newId(),
      seconds: MAX_SESSION_EVENT_SECONDS,
      startedAt: new Date(start).toISOString(),
      endedAt: end.toISOString(),
      localDate: localCalendarDate(end),
      completed: false,
      endReason: "paused",
    });
    seconds -= MAX_SESSION_EVENT_SECONDS;
    start = end.getTime();
  }
  rows.push({ ...event, seconds, startedAt: new Date(start).toISOString() });
  return rows;
}

/** A retry after a lost response may be acknowledged entirely as duplicates. */
export function acknowledgedSessionBatch(value: unknown, count: number): boolean {
  if (!value || typeof value !== "object") return false;
  const { accepted, acceptedCount, duplicateCount } = value as Record<string, unknown>;
  return accepted === true &&
    typeof acceptedCount === "number" && Number.isInteger(acceptedCount) && acceptedCount >= 0 &&
    typeof duplicateCount === "number" && Number.isInteger(duplicateCount) && duplicateCount >= 0 &&
    acceptedCount + duplicateCount === count;
}
