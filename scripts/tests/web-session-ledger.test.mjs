import assert from "node:assert/strict";
import { registerHooks } from "node:module";
import { beforeEach, test } from "node:test";

import { WebPractice } from "../../src/lib/sync/web-practice.ts";
import { validateSessionEvent } from "../../src/lib/sync/session-events.ts";

// Node's strip-only loader cannot evaluate the enum modules in the workspace barrel.
registerHooks({
  resolve(specifier, context, next) {
    return next(specifier === "@resonance/domain"
      ? new URL("../../packages/domain/src/sessions.ts", import.meta.url).href
      : specifier, context);
  },
});
const {
  commitWebPractice,
  enqueueWebSessionEvent,
  flushWebSessionOutbox,
  hydrateWebStats,
  mergeWebGuestData,
  nextWebSessionRetry,
  readWebStats,
} = await import("../../src/lib/sync/web-session-events.ts");

const mode = "Box Breathing";
const outbox = () => JSON.parse(localStorage.getItem("resonance_session_event_outbox_v1") ?? "[]");
const rows = () => outbox().map((item) => item.event);
const ack = (acceptedCount, duplicateCount = 0) =>
  Response.json({ accepted: true, acceptedCount, duplicateCount });

beforeEach(() => {
  const values = new Map();
  Object.defineProperty(globalThis, "localStorage", {
    configurable: true,
    value: {
      getItem: (key) => values.get(key) ?? null,
      setItem: (key, value) => values.set(key, value),
    },
  });
  Object.defineProperty(globalThis, "navigator", { configurable: true, value: { onLine: true } });
  globalThis.fetch = () => { throw new Error("Unexpected network request"); };
});

function complete(seconds) {
  const practice = new WebPractice();
  practice.start(mode, 0);
  return commitWebPractice(practice.end("completed", seconds * 1000, seconds));
}

for (const durations of [[45, 45], [35, 35, 35]]) {
  test(`one practice, immutable deltas and one completion across ${durations.join(" + ")} seconds`, () => {
    const practice = new WebPractice();
    const duration = durations.reduce((sum, n) => sum + n, 0);
    let elapsed = 0;
    let now = 0;
    for (const seconds of durations) {
      assert.equal(practice.start(mode, now).resumed, elapsed > 0);
      assert.equal(practice.start(mode, now + 10), null);
      now += seconds * 1000;
      elapsed += seconds;
      const done = elapsed === duration;
      const segment = practice.end(done ? "completed" : "paused", now, duration);
      const stats = commitWebPractice(segment);
      assert.equal(segment.elapsedSeconds, elapsed);
      assert.equal(stats.totalSeconds, elapsed);
      assert.equal(stats.totalMinutes, Math.floor(elapsed / 60));
      assert.equal(stats.sessionsCompleted, Number(done));
      assert.equal(practice.end("paused", now, duration), null);
      assert.deepEqual(readWebStats(), stats);
      now += 45_000;
    }
    assert.deepEqual(rows().map((e) => e.seconds), durations);
    assert.equal(new Set(rows().map((e) => e.id)).size, durations.length);
    assert.equal(new Set(rows().map((e) => e.practiceId)).size, 1);
    assert.equal(rows().filter((e) => e.completed).length, 1);
    assert.equal(practice.start(mode, now).resumed, false);
    commitWebPractice(practice.end("paused", now + 5000, duration));
    assert.notEqual(rows().at(-1).practiceId, rows()[0].practiceId);
    assert.equal(readWebStats().sessionsCompleted, 1);
  });
}

test("sub-second pauses preserve active milliseconds, with no credit for the gaps", () => {
  const practice = new WebPractice();
  practice.start(mode, 500);
  assert.equal(commitWebPractice(practice.end("paused", 1200, 60)), null);
  assert.equal(practice.start(mode, 21_200).resumed, true);
  commitWebPractice(practice.end("paused", 21_900, 60));
  assert.deepEqual(rows().map((e) => e.seconds), [1]);
  practice.start(mode, 40_000);
  commitWebPractice(practice.end("paused", 110_000, 60));
  assert.deepEqual(rows().map((e) => [e.seconds, e.endReason]), [[1, "paused"], [59, "completed"]]);
  assert.equal(practice.end("completed", 110_100, 60), null);
});

test("resets and mode changes separate practices, preserving time but not counting early stops", () => {
  const practice = new WebPractice();
  practice.start(mode, 10);
  commitWebPractice(practice.end("paused", 30_010, 90));
  practice.resetPaused();
  practice.resetPaused();
  assert.equal(practice.start(mode, 60_000).resumed, false);
  commitWebPractice(practice.end("mode_switched", 75_000, 60));
  assert.equal(practice.end("mode_switched", 76_000, 60), null);
  practice.start("4-7-8 Relax", 80_000);
  commitWebPractice(practice.end("paused", 95_000, 60));
  assert.deepEqual(rows().map((e) => e.seconds), [30, 15, 15]);
  assert.equal(new Set(rows().map((e) => e.practiceId)).size, 3);
  assert.equal(readWebStats().totalMinutes, 1);
  assert.equal(readWebStats().sessionsCompleted, 0);
});

test("calendar and legacy minutes survive reload, bootstrap and the next short practice", async () => {
  localStorage.setItem("resonance_stats", JSON.stringify({ totalMinutes: 7, sessionsCompleted: 3 }));
  const practice = new WebPractice();
  practice.start(mode, 0);
  commitWebPractice(practice.end("paused", 45_000, null), new Date(2026, 9, 25, 0, 5));
  assert.equal(readWebStats().totalSeconds, 465);
  assert.equal(readWebStats().lastSessionDate, "2026-10-25");
  assert.deepEqual(JSON.parse(localStorage.getItem("resonance_active_days")), [rows()[0].localDate]);
  assert.equal(hydrateWebStats({ totalMinutes: 20 }).totalSeconds, 465);
  globalThis.fetch = async () => ack(1);
  await flushWebSessionOutbox();
  assert.equal(hydrateWebStats({ totalMinutes: 7 }).totalSeconds, 465);
  hydrateWebStats({ totalMinutes: 8, totalSeconds: 525, sessionsCompleted: 4 });
  assert.equal(complete(15).totalMinutes, 9);
  assert.equal(readWebStats().sessionsCompleted, 5);
});

test("long open practice produces valid bounded rows and only a final completion", () => {
  const practice = new WebPractice();
  practice.start(mode, 0);
  commitWebPractice(practice.end("completed", 7_201_000, null));
  assert.deepEqual(rows().map((e) => e.seconds), [3600, 3600, 1]);
  assert.deepEqual(rows().map((e) => e.completed), [false, false, true]);
  assert.ok(rows().every((e) => validateSessionEvent(e).ok));
  assert.equal(rows()[0].endedAt, rows()[1].startedAt);
  assert.equal(readWebStats().totalSeconds, 7201);
});

test("a slow acknowledgement drains only its own ids and then posts the next batch", async () => {
  complete(45);
  const first = rows()[0];
  enqueueWebSessionEvent(first);
  const requests = [];
  let release;
  globalThis.fetch = async (url, init) => {
    requests.push(JSON.parse(init.body).payload.events);
    if (requests.length === 1) return new Promise((resolve) => { release = resolve; });
    return ack(1);
  };
  const inflight = flushWebSessionOutbox();
  assert.equal(flushWebSessionOutbox(), inflight);
  complete(30);
  const second = rows()[1];
  release(ack(0, 1));
  assert.equal(await inflight, true);
  assert.deepEqual(requests, [[first], [second]]);
  assert.deepEqual(rows(), []);
  assert.equal(readWebStats().totalSeconds, 75);
});

for (const failure of ["500", "network", "timeout", "partial", "invalid"]) {
  test(`${failure} retains only failed ids in backoff and blocks aggregate merge until a complete ack`, async (t) => {
    t.mock.timers.enable({ apis: ["Date", "setTimeout"], now: 1_800_000_000_000 });
    complete(90);
    const first = rows()[0];
    const requests = [];
    globalThis.fetch = async (url, init) => {
      requests.push([url, JSON.parse(init.body)]);
      if (failure === "timeout") return new Promise((_, reject) => {
        init.signal.addEventListener("abort", () => reject(init.signal.reason));
      });
      if (failure === "network") throw new TypeError("disconnected");
      if (failure === "partial") return ack(0);
      if (failure === "invalid") return new Response("OK");
      return new Response(null, { status: 500 });
    };
    const uploading = mergeWebGuestData();
    complete(15);
    if (failure === "timeout") t.mock.timers.tick(15_000);
    assert.equal(await uploading, false);
    assert.deepEqual(outbox().map((item) => item.attempt), [1, 0]);
    assert.deepEqual(rows()[0], first);
    assert.equal(requests.length, 1);

    // Re-import with the same storage, as on reload. A fresh row can upload
    // while the first is in backoff, but the aggregate must still wait.
    const reloaded = await import(`../../src/lib/sync/web-session-events.ts?${failure}`);
    globalThis.fetch = async (url, init) => {
      requests.push([url, JSON.parse(init.body)]);
      return url.endsWith("/merge") ? Response.json({ ok: true }) : ack(0, 1);
    };
    assert.equal(await reloaded.mergeWebGuestData(), false);
    assert.equal(nextWebSessionRetry(), 1000);
    assert.deepEqual(rows(), [first]);
    t.mock.timers.tick(1000);
    assert.equal(await reloaded.mergeWebGuestData(), true);
    assert.deepEqual(requests.map(([url]) => url.split("/").pop()),
      ["session-events", "session-events", "session-events", "merge"]);
    assert.deepEqual(requests[2][1].payload.events, [first]);
    assert.equal(requests[3][1].stats.totalSeconds, 105);
    assert.deepEqual(rows(), []);
    assert.equal(nextWebSessionRetry(), null);
  });
}

test("offline and unauthorized outboxes survive intact and drain in bounded batches", async () => {
  for (let i = 0; i < 101; i++) complete(1);
  navigator.onLine = false;
  assert.equal(await mergeWebGuestData(), false);
  const pending = outbox();
  navigator.onLine = true;
  globalThis.fetch = async () => new Response(null, { status: 401 });
  assert.equal(await mergeWebGuestData(), false);
  assert.deepEqual(outbox(), pending);
  const sizes = [];
  globalThis.fetch = async (_, init) => {
    const events = JSON.parse(init.body).payload.events;
    sizes.push(events.length);
    return ack(events.length);
  };
  assert.equal(await flushWebSessionOutbox(), true);
  assert.deepEqual(sizes, [100, 1]);
  assert.equal(readWebStats().totalSeconds, 101);
});

test("oversized legacy uploads retain replacement ids through a lost ack and clock rollback", async (t) => {
  t.mock.timers.enable({ apis: ["Date", "setTimeout"], now: 1_800_000_000_000 });
  complete(1);
  const old = outbox()[0];
  old.event.seconds = 3601;
  old.event.startedAt = new Date(Date.parse(old.event.endedAt) - 3_601_000).toISOString();
  localStorage.setItem("resonance_session_event_outbox_v1", JSON.stringify([old]));
  const attempts = [];
  globalThis.fetch = async (_, init) => {
    attempts.push(JSON.parse(init.body).payload.events);
    if (attempts.length === 1) throw new TypeError("response lost");
    return ack(0, 2);
  };
  assert.equal(await flushWebSessionOutbox(), false);
  assert.deepEqual(rows().map((row) => [row.seconds, row.completed]), [[3600, false], [1, true]]);
  assert.equal(rows()[1].id, old.event.id);
  assert.deepEqual(rows(), attempts[0]);
  t.mock.timers.setTime(Date.now() - 3_600_000);
  assert.equal(await flushWebSessionOutbox(), true);
  assert.deepEqual(attempts[1], attempts[0]);
  assert.deepEqual(rows(), []);
});

test("a hung guest merge times out and leaves a concurrent practice ready for reconciliation", async (t) => {
  t.mock.timers.enable({ apis: ["setTimeout"] });
  let started;
  const waiting = new Promise((resolve) => { started = resolve; });
  globalThis.fetch = async (_, init) => new Promise((_, reject) => {
    started();
    init.signal.addEventListener("abort", () => reject(init.signal.reason));
  });
  const merge = mergeWebGuestData();
  await waiting;
  complete(45);
  t.mock.timers.tick(15_000);
  await assert.rejects(merge, { name: "AbortError" });
  assert.equal(rows()[0].seconds, 45);
  globalThis.fetch = async (url) => url.endsWith("/merge") ? Response.json({ ok: true }) : ack(1);
  assert.equal(await mergeWebGuestData(), true);
  assert.deepEqual(rows(), []);
  assert.equal(readWebStats().totalSeconds, 45);
});
