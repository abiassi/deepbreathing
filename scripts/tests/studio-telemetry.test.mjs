import assert from "node:assert/strict";
import test from "node:test";
import { trackPracticeStart } from "../../src/components/resonance/practice-telemetry.ts";
import { WebPractice } from "../../src/lib/sync/web-practice.ts";
import { compareStudio, studioReport } from "../analytics-ui/studio.mjs";

const mode = "Box Breathing";
const start = "breathing_session_start";
const end = "breathing_session_end";
const day = "2026-12-26";
const exposure = {
  mode, duration: 300, practice_day: day, sound: "studio", sound_preset: "ambient", soundscape: "melodic",
};

test("actual starting score, timer and preset survive switches, mute, midnight and multiple pauses", () => {
  const events = [];
  const practice = new WebPractice();
  const settings = {
    mode, duration: 300, startedAt: Date.parse(day + "T23:59:58Z"), soundPreset: "ambient",
    soundscape: "ambient", audio: { sound: "studio", studioSoundscape: "melodic" },
  };
  practice.start(mode, 0);
  const emitEnd = trackPracticeStart((name, params) => events.push({ name, params }), settings);
  settings.audio.studioSoundscape = "ambient";
  settings.soundPreset = "deep";
  emitEnd(practice.end("paused", 12_000, 300));
  assert.equal(practice.start(mode, 20_000).resumed, true);
  settings.soundPreset = "off";
  emitEnd(practice.end("paused", 32_000, 300));
  assert.equal(practice.start(mode, 40_000).resumed, true);
  emitEnd(practice.end("paused", 316_000, 300));
  assert.equal(practice.end("completed", 316_100, 300), null);
  assert.deepEqual(events, [
    { name: start, params: exposure },
    { name: end, params: { ...exposure, reason: "paused", seconds_elapsed: 12 } },
    { name: end, params: { ...exposure, reason: "paused", seconds_elapsed: 24 } },
    { name: end, params: { ...exposure, reason: "completed", seconds_elapsed: 300 } },
  ]);
  assert.deepEqual(compareStudio(events).raw.melodic, { starts: 1, completed: 1, rate: 1 });
});

test("exclude short, untimed, muted, chimes, non-Studio and out-of-window starts", () => {
  const events = [];
  for (const [duration, soundPreset, sound] of [
    [null, "ambient", "studio"], [299, "deep", "studio"], [300, "off", "studio"],
    [300, "chimes", "studio"], [300, "ambient", "classic"], [600, "deep", "guide"],
  ]) {
    const emitEnd = trackPracticeStart((name, params) => events.push({ name, params }), {
      mode, duration, startedAt: Date.parse("2026-06-30T23:30:00Z"), soundPreset,
      soundscape: "ambient", audio: { sound, studioSoundscape: "ambient" },
    });
    emitEnd({ reason: "completed", elapsedSeconds: duration ?? 300 });
    assert.equal(events.at(-1).params.sound, soundPreset === "chimes" ? "classic" : sound);
    assert.equal(events.at(-1).params.practice_day, "2026-07-01");
  }
  events.push({ name: start, params: exposure });
  assert.deepEqual(compareStudio(events, { startDate: "2026-07-01", endDate: "2026-07-28" }).strata, []);
});

test("match exact mode and planned seconds, weighting shared cells by pooled starts", () => {
  const events = [];
  for (const [pattern, duration, soundscape, starts, completed] of [
    [mode, 300, "melodic", 90, 45], [mode, 300, "ambient", 10, 6],
    [mode, 600, "melodic", 10, 9], [mode, 600, "ambient", 90, 81],
    ["Coherent Breathing", 600, "melodic", 80, 5],
  ]) {
    const params = { ...exposure, mode: pattern, duration: String(duration), soundscape };
    events.push({ name: start, params, count: starts });
    events.push({ name: end, params: { ...params, reason: "completed" }, count: completed });
    events.push({ name: end, params: { ...params, reason: "mode_switched" }, count: 1 });
    events.push({ name: end, params: { ...params, reason: "paused" }, count: 250 });
  }
  const report = compareStudio(events);
  assert.equal(report.raw.melodic.starts, 180);
  assert.equal(report.matched.melodic.starts, 100);
  assert.equal(report.matched.melodic.rate, 0.7);
  assert.equal(report.matched.ambient.rate, 0.75);
  assert.ok(Math.abs(report.deltaPp - 5) < 1e-10);
  assert.equal(report.enoughStarts, true);
  events[0].count--;
  assert.equal(compareStudio(events).enoughStarts, false);
});

test("incomplete dimensions and impossible completion counts cannot produce a verdict", () => {
  assert.throws(() => compareStudio([{ name: start, params: { ...exposure, duration: "(not set)" } }]));
  assert.throws(() => compareStudio([{ name: end, params: { ...exposure, reason: "completed" } }]));
  assert.equal(compareStudio([{ name: start, params: exposure }]).deltaPp, null);
});

test("GA4 separates event and user denominators and withholds unregistered and historical splits", async () => {
  const window = { startDate: day, endDate: day, through: "2026-12-27" };
  const definitions = ["reason", ...Object.keys(exposure), "running", "muted"]
    .map((field) => ({ apiName: "customEvent:" + field }));
  const row = (values, events, users) => ({
    dimensionValues: values.map((value) => ({ value })),
    metricValues: [{ value: String(events) }, { value: String(users) }],
  });
  let practiceDay = "(not set)";
  const run = async ({ dimensionFilter, dimensions, dateRanges }) => {
    const [hosts] = dimensionFilter.andGroup.expressions;
    assert.equal(hosts.filter.fieldName, "hostName");
    assert.deepEqual(hosts.filter.inListFilter.values, ["deepbreathingexercises.com", "www.deepbreathingexercises.com"]);
    if (dimensions.some((d) => d.name === "customEvent:practice_day")) {
      assert.equal(dateRanges[0].endDate, window.through);
      const cohort = [mode, "300", "studio", "deep", "ambient", practiceDay];
      return [row([start, "(not set)", ...cohort], 5, 2), row([end, "completed", ...cohort], 4, 2)];
    }
    assert.equal(dateRanges[0].endDate, day);
    if (dimensions.some((d) => d.name === "customEvent:muted")) {
      return [
        row(["player_mute_toggled", "true", "true"], 7, 2),
        row(["player_mute_toggled", "true", "false"], 15, 9),
      ];
    }
    return [
      row(["page_viewed_breathing", "(not set)"], 200, 100),
      row([start, "(not set)"], 80, 40), row([end, "paused"], 118, 30), row([end, "completed"], 40, 17),
    ];
  };
  const unregistered = await studioReport(window, definitions.slice(0, 1), run);
  assert.equal(unregistered.studio, null);
  assert.equal(unregistered.web.runningMuteShare, null);
  assert.ok(unregistered.missing.includes("mode"));
  const historical = await studioReport(window, definitions, run);
  assert.equal(historical.studio, null);
  assert.ok(historical.warning);
  assert.deepEqual(historical.web, {
    viewers: 100, starts: 80, starters: 40, completed: 40, completers: 17,
    eventCompletion: 0.5, userCompletion: 0.425, viewerToStarter: 0.4,
    muteUsers: 2, runningMuteShare: 0.05,
  });
  practiceDay = day;
  const registered = await studioReport(window, definitions, run);
  assert.deepEqual(registered.studio.raw.ambient, { starts: 5, completed: 4, rate: 0.8 });
});
