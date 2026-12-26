import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import vm from "node:vm";
import { userInfo } from "node:os";
import { Client } from "pg";
import ts from "typescript";

import {
  decodeSessionCursor,
  encodeSessionCursor,
  validateSessionEvent,
} from "../../src/lib/sync/session-events.ts";

const VALID_EVENT = {
  id: "018f3e02-ff1d-7c55-9bd1-2f32672a95d8",
  practiceId: "018f3e02-ff1d-7c55-9bd1-2f32672a95d9",
  guestId: "guest_018f3e02",
  startedAt: "2026-07-11T09:00:00.000Z",
  endedAt: "2026-07-11T09:05:00.000Z",
  seconds: 300,
  mode: "Box Breathing",
  completed: true,
  endReason: "completed",
  platform: "ios",
  localDate: "2026-07-11",
  clientVersion: "1.0.0",
};

test("session event validation accepts a canonical completed session", () => {
  const result = validateSessionEvent(VALID_EVENT);
  assert.equal(result.ok, true);
  if (result.ok) assert.deepEqual(result.event, VALID_EVENT);
});

test("session event validation rejects impossible and unbounded durations", () => {
  for (const seconds of [0, -1, 3601, 3.5]) {
    const result = validateSessionEvent({ ...VALID_EVENT, seconds });
    assert.equal(result.ok, false, `seconds=${seconds} must be rejected`);
  }
});

test("session event validation rejects unknown modes and platforms", () => {
  assert.equal(
    validateSessionEvent({ ...VALID_EVENT, mode: "Hyperventilate" }).ok,
    false
  );
  assert.equal(
    validateSessionEvent({ ...VALID_EVENT, platform: "watchos" }).ok,
    false
  );
});

test("session event validation rejects an end before its start", () => {
  const result = validateSessionEvent({
    ...VALID_EVENT,
    endedAt: "2026-07-11T08:59:59.000Z",
  });
  assert.equal(result.ok, false);
});

test("session event validation requires a real local calendar date", () => {
  assert.equal(
    validateSessionEvent({ ...VALID_EVENT, localDate: "2026-02-30" }).ok,
    false
  );
});

test("session cursors round-trip a stable timestamp and id pair", () => {
  const createdAt = "2026-07-11T09:06:00.123Z";
  const id = VALID_EVENT.id;
  assert.deepEqual(decodeSessionCursor(encodeSessionCursor(createdAt, id)), {
    createdAt,
    id,
  });
});

test("session cursor decoder rejects malformed values", () => {
  assert.equal(decodeSessionCursor("not-a-cursor"), null);
});

function loadRoute(name, session, pool) {
  const file = new URL(`../../src/app/api/v1/sync/${name}/route.ts`, import.meta.url);
  const { outputText } = ts.transpileModule(fs.readFileSync(file, "utf8"), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
  });
  const imports = {
    "next/server": { NextResponse: Response },
    "next/headers": { headers: () => ({}) },
    "@/lib/auth": { auth: { api: { getSession: () => session } } },
    "@/lib/db": { pool },
    "@/lib/sync/session-events": { validateSessionEvent, encodeSessionCursor, decodeSessionCursor },
  };
  const handlers = {};
  vm.runInNewContext(outputText, { exports: handlers, require: (id) => imports[id], console });
  return handlers;
}

const account = { user: { id: crypto.randomUUID() } };
const batch = (events) => ({ json: async () => ({ payload: { events } }) });

test("session routes require an account and reject bad uploads before opening a transaction", async () => {
  const guest = loadRoute("session-events", null);
  assert.equal((await guest.GET()).status, 401);
  assert.equal((await guest.POST(batch([VALID_EVENT]))).status, 401);
  assert.equal((await loadRoute("bootstrap", null).GET()).status, 401);
  const { POST } = loadRoute("session-events", account);
  assert.equal((await POST(batch([]))).status, 400);
  assert.equal((await POST(batch(Array(101).fill(VALID_EVENT)))).status, 413);
  const invalid = await POST(batch([VALID_EVENT, { ...VALID_EVENT, seconds: 0 }]));
  assert.equal(invalid.status, 400);
  assert.equal((await invalid.json()).eventIndex, 1);
});

test("PostgreSQL replay, legacy merge, exact bootstrap and paging use the same ledger", {
  skip: process.env.CHECK_SESSION_DB !== "1" && "set CHECK_SESSION_DB=1 with the local dev schema",
}, async (t) => {
  // Ignore deployment connection strings. Only empty, connection-local copies
  // are writable and they disappear when the client disconnects.
  const db = new Client({
    host: "127.0.0.1", port: 5432, database: "deepbreathing", user: userInfo().username, ssl: false,
  });
  await db.connect();
  t.after(() => db.end());
  await db.query("SET search_path = pg_temp");
  for (const table of ["user_stats", "user_settings", "session_events", "user_active_days"]) {
    await db.query(`CREATE TEMP TABLE ${table} (LIKE public.${table} INCLUDING ALL)`);
  }
  // Serialize bootstrap's parallel reads onto the one temporary connection.
  let tail = Promise.resolve();
  const query = (...args) => {
    const result = tail.then(() => db.query(...args));
    tail = result.catch(() => {});
    return result;
  };
  const pool = { query, connect: async () => ({ query, release() {} }) };
  const { GET, POST } = loadRoute("session-events", account, pool);
  const bootstrap = loadRoute("bootstrap", account, pool);
  const merge = loadRoute("merge", account, pool);
  const read = async () => (await bootstrap.GET()).json();
  const post = async (...events) => (await POST(batch(events))).json();
  const pause = { ...VALID_EVENT, completed: false, endReason: "paused", seconds: 45 };
  const finish = { ...VALID_EVENT, id: crypto.randomUUID(), seconds: 45 };
  assert.equal((await post(pause)).acceptedCount, 1);
  assert.equal((await read()).stats.totalSeconds, 45);
  assert.equal((await read()).stats.sessionsCompleted, 0);
  assert.equal((await post(finish)).acceptedCount, 1);
  assert.equal((await post(pause, finish)).duplicateCount, 2);
  assert.equal((await post({ ...finish, id: crypto.randomUUID() })).duplicateCount, 1);
  const saved = await read();
  assert.equal(saved.sessionEvents.length, 2);
  assert.equal(saved.stats.totalMinutes, 1);
  assert.equal(saved.stats.totalSeconds, 90);
  assert.equal(saved.stats.sessionsCompleted, 1);
  assert.equal(saved.stats.lastSessionDate, pause.localDate);

  const stats = { totalMinutes: 11, sessionsCompleted: 3 };
  for (let i = 0; i < 2; i++) await merge.POST({ json: async () => ({ stats }) });
  assert.equal((await read()).stats.totalSeconds, 690);
  const more = Array.from({ length: 99 }, () => ({
    ...pause, id: crypto.randomUUID(), practiceId: crypto.randomUUID(), seconds: 1,
  }));
  await post(...more);
  // Make truncation to JS millisecond precision deterministic, even on a
  // database whose transaction start happened to land on an exact millisecond.
  await db.query("UPDATE pg_temp.session_events SET created_at = '2026-07-12T00:00:00.123456Z'");
  const first = await read();
  const page = async (cursor) => (await GET({
    nextUrl: new URL(`http://localhost/?cursor=${cursor}`),
  })).json();
  const defaultPage = await GET({ nextUrl: new URL("http://localhost/") });
  assert.equal((await defaultPage.json()).events.length, 100);
  const second = await page(first.nextCursor);
  const last = await page(second.nextCursor);
  assert.deepEqual([first.sessionEvents.length, second.events.length, last.events.length], [100, 1, 0]);
  assert.equal(new Set([...first.sessionEvents, ...second.events].map((e) => e.id)).size, 101);
  assert.equal(first.stats.totalSeconds, 789);
  assert.equal(first.stats.totalMinutes, 13);
  assert.equal(first.stats.sessionsCompleted, 3);
});
