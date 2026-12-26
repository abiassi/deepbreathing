import { pathToFileURL } from "node:url";
import { buildWindows, GA4_PROPERTY_ID, ga4RunReport, getGoogleAccessToken } from "./collect.mjs";

const START = "breathing_session_start";
const END = "breathing_session_end";
const VIEW = "page_viewed_breathing";
const MUTE = "player_mute_toggled";
const exposure = ["mode", "duration", "sound", "sound_preset", "soundscape", "practice_day"];
const scores = ["melodic", "ambient"];
const ratio = (num, den) => den && num != null ? num / den : null;
const counts = () => ({ starts: 0, completed: 0 });
const byScore = () => ({ melodic: counts(), ambient: counts() });
const isoDay = (day) => /^\d{4}-\d{2}-\d{2}$/.test(day) &&
  Number.isFinite(Date.parse(day)) && new Date(day).toISOString().startsWith(day);

// Accept individual events or GA4 eventCount rows. A pause is a cumulative checkpoint.
export function compareStudio(events, { startDate, endDate } = {}) {
  const strata = new Map();
  const raw = byScore();
  for (const { name, params, count = 1 } of events) {
    if (name !== START && name !== END) continue;
    if (name === END && ["paused", "mode_switched"].includes(params.reason)) continue;
    const { mode, duration, sound, sound_preset: preset, soundscape, practice_day: day } = params;
    if (!isoDay(day) || !mode || mode.startsWith("(") || !/^\d+$/.test(duration) ||
        !["studio", "guide", "classic"].includes(sound) || !scores.includes(soundscape) ||
        !["ambient", "deep", "chimes", "off"].includes(preset) ||
        (name === END && params.reason !== "completed") || !Number.isSafeInteger(count) || count < 0) {
      throw new Error("Missing or invalid practice dimensions. Check registrations and deployment dates.");
    }
    if (day < startDate || day > endDate || sound !== "studio" ||
        preset === "off" || preset === "chimes" || Number(duration) < 300) continue;

    const key = JSON.stringify([mode, Number(duration)]);
    if (!strata.has(key)) strata.set(key, { mode, duration: Number(duration), ...byScore() });
    const field = name === START ? "starts" : "completed";
    strata.get(key)[soundscape][field] += count;
    raw[soundscape][field] += count;
  }

  // Direct standardization to the pooled start mix on shared mode x duration cells.
  const matched = byScore();
  const weighted = { melodic: 0, ambient: 0 };
  let weight = 0;
  for (const cell of strata.values()) {
    if (scores.some((s) => cell[s].completed > cell[s].starts)) {
      throw new Error("More completions than starts in a Studio cohort. Check coverage.");
    }
    if (!cell.melodic.starts || !cell.ambient.starts) continue;
    const size = cell.melodic.starts + cell.ambient.starts;
    weight += size;
    for (const score of scores) {
      const { starts, completed } = cell[score];
      matched[score].starts += starts;
      matched[score].completed += completed;
      weighted[score] += size * completed / starts;
    }
  }
  for (const score of scores) {
    raw[score].rate = ratio(raw[score].completed, raw[score].starts);
    matched[score].rate = ratio(weighted[score], weight);
  }
  const deltaPp = weight ? 100 * (weighted.ambient - weighted.melodic) / weight : null;
  const enoughStarts = scores.every((s) => matched[s].starts >= 100);
  return { raw, matched, deltaPp, enoughStarts, strata: [...strata.values()] };
}

export async function readStudio(startDate, endDate, through = buildWindows().current.end) {
  if (![startDate, endDate, through].every(isoDay) || startDate > endDate ||
      endDate > through || through > buildWindows().current.end) {
    throw new Error("Use YYYY-MM-DD start, end and optional follow-up dates through today minus two days.");
  }
  const { token, reason } = await getGoogleAccessToken();
  if (!token) throw new Error(reason);
  const meta = await fetch(`https://analyticsdata.googleapis.com/v1beta/properties/${GA4_PROPERTY_ID}/metadata`, {
    headers: { Authorization: `Bearer ${token}` }, signal: AbortSignal.timeout(45_000),
  });
  if (!meta.ok) throw new Error(`GA4 metadata failed (${meta.status})`);
  const { dimensions } = await meta.json();
  return studioReport({ startDate, endDate, through }, dimensions, (body) =>
    ga4RunReport(token, body, { requireComplete: true }));
}

export async function studioReport({ startDate, endDate, through }, metadata, runReport) {
  const dimensions = new Set(metadata.map((d) => d.apiName));
  const missing = ["reason", ...exposure, "muted", "running"].filter((p) => !dimensions.has("customEvent:" + p));
  if (missing.includes("reason")) throw new Error("GA4 customEvent:reason is required.");

  async function report(names, fields, until = endDate) {
    const rows = await runReport({
      dateRanges: [{ startDate, endDate: until }],
      dimensions: [{ name: "eventName" }, ...fields.map((p) => ({ name: "customEvent:" + p }))],
      metrics: [{ name: "eventCount" }, { name: "totalUsers" }],
      dimensionFilter: { andGroup: { expressions: [
        { filter: { fieldName: "hostName", inListFilter: { values: ["deepbreathingexercises.com", "www.deepbreathingexercises.com"] } } },
        { filter: { fieldName: "eventName", inListFilter: { values: names } } },
      ] } },
      limit: 250000,
    });
    return rows.map(({ dimensionValues, metricValues }) => ({
      name: dimensionValues[0].value,
      params: Object.fromEntries(fields.map((field, i) => [field, dimensionValues[i + 1].value])),
      count: Number(metricValues[0].value), users: Number(metricValues[1].value),
    }));
  }

  // Read distinct users for the whole window, never sum users across device, date or score.
  const totals = await report([VIEW, START, END], ["reason"]);
  const viewers = totals.find((r) => r.name === VIEW)?.users ?? 0;
  const starts = totals.find((r) => r.name === START) ?? { count: 0, users: 0 };
  const completed = totals.find((r) => r.name === END && r.params.reason === "completed") ?? { count: 0, users: 0 };
  const toggles = missing.includes("muted") || missing.includes("running") ? [] : await report([MUTE], ["muted", "running"]);
  const muteUsers = toggles.length && toggles.every(({ params }) =>
    [params.muted, params.running].every((v) => v === "true" || v === "false"))
    ? toggles.find(({ params }) => params.muted === "true" && params.running === "true")?.users ?? 0
    : null;
  const web = {
    viewers, starts: starts.count, starters: starts.users, completed: completed.count, completers: completed.users,
    eventCompletion: ratio(completed.count, starts.count), userCompletion: ratio(completed.users, starts.users),
    viewerToStarter: ratio(starts.users, viewers), muteUsers, runningMuteShare: ratio(muteUsers, starts.users),
  };
  const result = { startDate, endDate, through, missing, web, studio: null };
  if (exposure.some((p) => missing.includes(p))) return result;
  const events = await report([START, END], ["reason", ...exposure], through);
  // Registrations appear in metadata even for historical windows they don't cover.
  if (events.some((e) => !isoDay(e.params.practice_day))) {
    return { ...result, warning: "Incomplete start-day coverage. Check telemetry rollout and registration dates." };
  }
  result.studio = compareStudio(events, { startDate, endDate });
  return result;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  console.log(JSON.stringify(await readStudio(...process.argv.slice(2)), null, 2));
}
