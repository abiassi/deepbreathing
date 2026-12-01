#!/usr/bin/env node
/**
 * Headless GSC x GA4 page opportunity report for deepbreathingexercises.com.
 *
 * Replaces paid Ahrefs page/keyword tracking by joining real Search Console
 * performance with GA4 engagement funnel events per page, using the durable
 * `ga-visibility` service account (no OAuth expiry, no browser needed).
 *
 * Usage:
 *   node scripts/seo-opportunities.mjs
 *   node scripts/seo-opportunities.mjs --days 28 --query-days 90
 *   node scripts/seo-opportunities.mjs --page /breathe/hope-cartel-9d-breathwork
 *   node scripts/seo-opportunities.mjs --json
 */
import { existsSync, readFileSync } from "node:fs";
import { createSign } from "node:crypto";
import path from "node:path";

const SITE_URL = "sc-domain:deepbreathingexercises.com";
const BING_SITE_URL = "https://deepbreathingexercises.com/";
const GA4_PROPERTY_ID = "527524722";
const DEFAULT_KEY_FILE = path.join(
  process.env.HOME ?? "",
  ".config",
  "dbe-ga-visibility-sa.json",
);
const DEFAULT_BING_KEY_FILE = path.join(
  process.env.HOME ?? "",
  ".config",
  "dbe-bing-api-key",
);
const SCOPES = [
  "https://www.googleapis.com/auth/webmasters.readonly",
  "https://www.googleapis.com/auth/analytics.readonly",
].join(" ");
const REQUEST_TIMEOUT_MS = 60_000;
const { locales } = JSON.parse(readFileSync(
  new URL("../src/i18n/locales.json", import.meta.url),
  "utf8",
));
const LOCALE_PREFIXES = locales.map(({ routePrefix }) => routePrefix).filter(Boolean);
const FUNNEL_EVENTS = [
  "page_viewed_breathing",
  "breathing_session_start",
  "breathing_session_end",
  "conversion_prompt_shown",
  "conversion_signup_completed",
];

function parseArgs(argv) {
  const opts = {
    days: 28,
    queryDays: 90,
    limit: 15,
    page: null,
    json: false,
  };
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === "--json") opts.json = true;
    else if (arg === "--days") opts.days = parsePositiveInt(argv[++i], "--days");
    else if (arg === "--query-days") opts.queryDays = parsePositiveInt(argv[++i], "--query-days");
    else if (arg === "--limit") opts.limit = parsePositiveInt(argv[++i], "--limit");
    else if (arg === "--page") opts.page = normalizePath(argv[++i] ?? "");
    else if (arg === "--help" || arg === "-h") {
      console.log(
        [
          "Usage: node scripts/seo-opportunities.mjs [options]",
          "",
          "Options:",
          "  --days N         Primary GSC + GA4 window in days (default: 28)",
          "  --query-days N   GSC page x query lookback window (default: 90)",
          "  --limit N        Max rows per table (default: 15)",
          "  --page /path     Deep-dive on one normalized path (e.g. /breathe/tummo)",
          "  --json           Emit machine-readable JSON instead of Markdown",
        ].join("\n"),
      );
      process.exit(0);
    } else {
      throw new Error(`Unknown argument: ${arg}`);
    }
  }
  return opts;
}

function parsePositiveInt(raw, flag) {
  const value = Number(raw);
  if (!Number.isInteger(value) || value < 1) {
    throw new Error(`${flag} requires a positive integer, got: ${raw ?? "(nothing)"}`);
  }
  return value;
}

function formatDate(date) {
  return date.toISOString().slice(0, 10);
}

function shiftDays(date, delta) {
  const copy = new Date(date.getTime());
  copy.setUTCDate(copy.getUTCDate() + delta);
  return copy;
}

function normalizePath(raw) {
  if (!raw) return "/";
  let pathname = raw.trim();
  if (/^https?:\/\//i.test(pathname)) {
    try {
      pathname = new URL(pathname).pathname;
    } catch {
      return raw;
    }
  }
  const suffixIdx = pathname.search(/[?#]/);
  if (suffixIdx !== -1) pathname = pathname.slice(0, suffixIdx);
  if (!pathname.startsWith("/")) pathname = `/${pathname}`;
  if (pathname !== "/") pathname = pathname.replace(/\/+$/, "");
  return pathname || "/";
}

function splitLocale(pathname) {
  for (const prefix of LOCALE_PREFIXES) {
    if (pathname === `/${prefix}`) return { locale: prefix, baseRoute: "/" };
    if (pathname.startsWith(`/${prefix}/`)) {
      return { locale: prefix, baseRoute: pathname.slice(prefix.length + 1) };
    }
  }
  return { locale: "en", baseRoute: pathname };
}

function base64url(input) {
  return Buffer.from(input).toString("base64url");
}

async function getAccessToken(key) {
  const now = Math.floor(Date.now() / 1000);
  const claim = {
    iss: key.client_email,
    scope: SCOPES,
    aud: "https://oauth2.googleapis.com/token",
    iat: now,
    exp: now + 3600,
  };
  const unsigned = `${base64url(JSON.stringify({ alg: "RS256", typ: "JWT" }))}.${base64url(
    JSON.stringify(claim),
  )}`;
  const signature = createSign("RSA-SHA256").update(unsigned).sign(key.private_key, "base64url");

  const res = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer",
      assertion: `${unsigned}.${signature}`,
    }),
  });
  if (!res.ok) throw new Error(`Token exchange failed: ${res.status} ${await res.text()}`);
  return (await res.json()).access_token;
}

async function gscQuery(token, body) {
  const encodedSite = encodeURIComponent(SITE_URL);
  const res = await fetch(
    `https://searchconsole.googleapis.com/webmasters/v3/sites/${encodedSite}/searchAnalytics/query`,
    {
      method: "POST",
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(body),
    },
  );
  if (!res.ok) throw new Error(`GSC query failed: ${res.status} ${await res.text()}`);
  return (await res.json()).rows ?? [];
}

async function ga4RunReport(token, body) {
  const res = await fetch(
    `https://analyticsdata.googleapis.com/v1beta/properties/${GA4_PROPERTY_ID}:runReport`,
    {
      method: "POST",
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(body),
    },
  );
  if (!res.ok) throw new Error(`GA4 runReport failed: ${res.status} ${await res.text()}`);
  return (await res.json()).rows ?? [];
}

function loadBingApiKey() {
  if (process.env.BING_WEBMASTER_API_KEY?.trim()) {
    return process.env.BING_WEBMASTER_API_KEY.trim();
  }
  const keyFile = (process.env.BING_API_KEY_FILE || DEFAULT_BING_KEY_FILE).replace(
    /^~/,
    process.env.HOME ?? "",
  );
  if (existsSync(keyFile)) {
    const value = readFileSync(keyFile, "utf8").trim();
    if (value) return value;
  }
  return null;
}

function parseBingDate(raw) {
  const match = String(raw ?? "").match(/Date\((-?\d+)/);
  if (!match) return null;
  return new Date(Number(match[1])).toISOString().slice(0, 10);
}

async function bingQuery(apiKey, method, extraParams = {}) {
  const params = new URLSearchParams({
    siteUrl: BING_SITE_URL,
    apikey: apiKey,
    ...extraParams,
  });
  const res = await fetch(
    `https://ssl.bing.com/webmaster/api.svc/json/${method}?${params.toString()}`,
    { signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS) },
  );
  if (!res.ok) throw new Error(`Bing ${method} failed: ${res.status}`);
  return (await res.json()).d ?? [];
}

function aggregateBingTraffic(rows, start, end) {
  let clicks = 0;
  let impressions = 0;
  for (const row of rows) {
    const d = parseBingDate(row.Date);
    if (!d || d < start || d > end) continue;
    clicks += row.Clicks ?? 0;
    impressions += row.Impressions ?? 0;
  }
  return {
    clicks,
    impressions,
    ctr: impressions > 0 ? clicks / impressions : 0,
  };
}

function aggregateBingPages(rows, start, end) {
  const map = new Map();
  for (const row of rows) {
    const d = parseBingDate(row.Date);
    if (!d || d < start || d > end) continue;
    const p = normalizePath(row.Query);
    const prev = map.get(p) ?? { path: p, clicks: 0, impressions: 0, weightedPos: 0 };
    const impr = row.Impressions ?? 0;
    prev.clicks += row.Clicks ?? 0;
    prev.impressions += impr;
    prev.weightedPos += (row.AvgImpressionPosition ?? 0) * impr;
    map.set(p, prev);
  }
  for (const entry of map.values()) {
    entry.ctr = entry.impressions > 0 ? entry.clicks / entry.impressions : 0;
    entry.position = entry.impressions > 0 ? entry.weightedPos / entry.impressions : 0;
    delete entry.weightedPos;
  }
  return map;
}

function aggregateBingQueries(rows, start, end) {
  const map = new Map();
  for (const row of rows) {
    const d = parseBingDate(row.Date);
    if (!d || d < start || d > end) continue;
    const query = row.Query;
    const prev = map.get(query) ?? { query, clicks: 0, impressions: 0, weightedPos: 0 };
    const impr = row.Impressions ?? 0;
    prev.clicks += row.Clicks ?? 0;
    prev.impressions += impr;
    prev.weightedPos += (row.AvgImpressionPosition ?? 0) * impr;
    map.set(query, prev);
  }
  return [...map.values()]
    .map((item) => ({
      query: item.query,
      clicks: item.clicks,
      impressions: item.impressions,
      ctr: item.impressions > 0 ? item.clicks / item.impressions : 0,
      position: item.impressions > 0 ? item.weightedPos / item.impressions : 0,
    }))
    .sort((a, b) => b.impressions - a.impressions || b.clicks - a.clicks);
}

function aggregateGscByPath(rows) {
  const map = new Map();
  for (const row of rows) {
    const p = normalizePath(row.keys[0]);
    const prev = map.get(p) ?? { path: p, clicks: 0, impressions: 0, weightedPos: 0 };
    prev.clicks += row.clicks ?? 0;
    prev.impressions += row.impressions ?? 0;
    prev.weightedPos += (row.position ?? 0) * (row.impressions ?? 0);
    map.set(p, prev);
  }
  for (const entry of map.values()) {
    entry.ctr = entry.impressions > 0 ? entry.clicks / entry.impressions : 0;
    entry.position = entry.impressions > 0 ? entry.weightedPos / entry.impressions : 0;
    delete entry.weightedPos;
  }
  return map;
}

function groupGscQueriesByPath(rows) {
  const map = new Map();
  for (const row of rows) {
    const p = normalizePath(row.keys[0]);
    const query = row.keys[1];
    let byQuery = map.get(p);
    if (!byQuery) {
      byQuery = new Map();
      map.set(p, byQuery);
    }
    const prev = byQuery.get(query) ?? { query, clicks: 0, impressions: 0, weightedPos: 0 };
    prev.clicks += row.clicks ?? 0;
    prev.impressions += row.impressions ?? 0;
    prev.weightedPos += (row.position ?? 0) * (row.impressions ?? 0);
    byQuery.set(query, prev);
  }
  const out = new Map();
  for (const [p, byQuery] of map.entries()) {
    const list = [...byQuery.values()]
      .map((item) => ({
        query: item.query,
        clicks: item.clicks,
        impressions: item.impressions,
        ctr: item.impressions > 0 ? item.clicks / item.impressions : 0,
        position: item.impressions > 0 ? item.weightedPos / item.impressions : 0,
      }))
      .sort((a, b) => b.impressions - a.impressions || b.clicks - a.clicks);
    out.set(p, list);
  }
  return out;
}

function summarizeGsc(pageMap) {
  let clicks = 0;
  let impressions = 0;
  let weightedPos = 0;
  for (const item of pageMap.values()) {
    clicks += item.clicks;
    impressions += item.impressions;
    weightedPos += item.position * item.impressions;
  }
  return {
    clicks,
    impressions,
    ctr: impressions > 0 ? clicks / impressions : 0,
    position: impressions > 0 ? weightedPos / impressions : 0,
  };
}

function expectedCtrForPosition(position) {
  if (position <= 1.5) return 0.28;
  if (position <= 3) return 0.14;
  if (position <= 5) return 0.08;
  if (position <= 8) return 0.05;
  if (position <= 12) return 0.03;
  return 0.015;
}

function pct(value) {
  return `${(value * 100).toFixed(1)}%`;
}

function signedDelta(cur, prev) {
  const diff = cur - prev;
  const sign = diff > 0 ? "+" : "";
  return `${sign}${diff}`;
}

function signedPctDelta(cur, prev) {
  if (!prev) return cur > 0 ? "+∞" : "0.0%";
  const ratio = ((cur - prev) / prev) * 100;
  return `${ratio > 0 ? "+" : ""}${ratio.toFixed(1)}%`;
}

function shortQueries(queries, count = 3) {
  const real = (queries ?? []).filter((q) => !/^site:/i.test(q.query.trim()));
  if (!real.length) return "—";
  return real
    .slice(0, count)
    .map((q) => `\`${q.query}\` (${q.impressions} imp, pos ${q.position.toFixed(1)})`)
    .join("; ");
}

function printMarkdownTable(headers, rows) {
  const sep = headers.map(() => "---");
  console.log(`| ${headers.join(" | ")} |`);
  console.log(`| ${sep.join(" | ")} |`);
  for (const row of rows) {
    console.log(`| ${row.join(" | ")} |`);
  }
}

async function main() {
  const opts = parseArgs(process.argv.slice(2));
  const keyFile = (process.env.GSC_SA_KEY_FILE || DEFAULT_KEY_FILE).replace(
    /^~/,
    process.env.HOME ?? "",
  );
  if (!existsSync(keyFile)) {
    throw new Error(
      `Service account key not found at ${keyFile}. Set GSC_SA_KEY_FILE to your ga-visibility SA JSON.`,
    );
  }

  const key = JSON.parse(readFileSync(keyFile, "utf8"));
  const token = await getAccessToken(key);

  // Clamp windows to today - 2 UTC so both GSC and GA4 engagedSessions are matured (gotcha #20).
  const nowUtc = new Date();
  const todayUtc = new Date(
    Date.UTC(nowUtc.getUTCFullYear(), nowUtc.getUTCMonth(), nowUtc.getUTCDate()),
  );
  const curEnd = shiftDays(todayUtc, -2);
  const curStart = shiftDays(curEnd, -(opts.days - 1));
  const prevEnd = shiftDays(curStart, -1);
  const prevStart = shiftDays(prevEnd, -(opts.days - 1));
  const queryStart = shiftDays(curEnd, -(opts.queryDays - 1));

  const windows = {
    current: { start: formatDate(curStart), end: formatDate(curEnd) },
    previous: { start: formatDate(prevStart), end: formatDate(prevEnd) },
    queryLookback: { start: formatDate(queryStart), end: formatDate(curEnd) },
  };

  const eventFilter = {
    filter: {
      fieldName: "eventName",
      inListFilter: { values: FUNNEL_EVENTS },
    },
  };

  const bingApiKey = loadBingApiKey();
  const bingPageUrl = opts.page
    ? (opts.page === "/" ? BING_SITE_URL : `${BING_SITE_URL.replace(/\/$/, "")}${opts.page}`)
    : null;

  const [
    gscCurRows,
    gscPrevRows,
    gscQueryRows,
    ga4PageTrafficRows,
    ga4PageEventsRows,
    ga4SiteTotalsCurRows,
    ga4SiteTotalsPrevRows,
    ga4SiteEventsCurRows,
    ga4SiteEventsPrevRows,
    bingTrafficRows,
    bingPageRows,
    bingPageQueryRows,
  ] = await Promise.all([
    gscQuery(token, {
      startDate: windows.current.start,
      endDate: windows.current.end,
      dimensions: ["page"],
      rowLimit: 5000,
    }),
    gscQuery(token, {
      startDate: windows.previous.start,
      endDate: windows.previous.end,
      dimensions: ["page"],
      rowLimit: 5000,
    }),
    gscQuery(token, {
      startDate: windows.queryLookback.start,
      endDate: windows.queryLookback.end,
      dimensions: ["page", "query"],
      rowLimit: 25000,
    }),
    ga4RunReport(token, {
      dateRanges: [{ startDate: windows.current.start, endDate: windows.current.end }],
      dimensions: [{ name: "pagePath" }],
      metrics: [
        { name: "activeUsers" },
        { name: "sessions" },
        { name: "engagedSessions" },
      ],
      limit: 2000,
    }),
    ga4RunReport(token, {
      dateRanges: [{ startDate: windows.current.start, endDate: windows.current.end }],
      dimensions: [{ name: "pagePath" }, { name: "eventName" }],
      metrics: [{ name: "totalUsers" }],
      dimensionFilter: eventFilter,
      limit: 5000,
    }),
    ga4RunReport(token, {
      dateRanges: [{ startDate: windows.current.start, endDate: windows.current.end }],
      metrics: [{ name: "activeUsers" }, { name: "sessions" }, { name: "engagedSessions" }],
    }),
    ga4RunReport(token, {
      dateRanges: [{ startDate: windows.previous.start, endDate: windows.previous.end }],
      metrics: [{ name: "activeUsers" }, { name: "sessions" }, { name: "engagedSessions" }],
    }),
    ga4RunReport(token, {
      dateRanges: [{ startDate: windows.current.start, endDate: windows.current.end }],
      dimensions: [{ name: "eventName" }],
      metrics: [{ name: "totalUsers" }],
      dimensionFilter: eventFilter,
    }),
    ga4RunReport(token, {
      dateRanges: [{ startDate: windows.previous.start, endDate: windows.previous.end }],
      dimensions: [{ name: "eventName" }],
      metrics: [{ name: "totalUsers" }],
      dimensionFilter: eventFilter,
    }),
    bingApiKey
      ? bingQuery(bingApiKey, "GetRankAndTrafficStats").catch(() => null)
      : Promise.resolve(null),
    bingApiKey
      ? bingQuery(bingApiKey, "GetPageStats").catch(() => null)
      : Promise.resolve(null),
    bingApiKey && bingPageUrl
      ? bingQuery(bingApiKey, "GetPageQueryStats", { page: bingPageUrl }).catch(() => null)
      : Promise.resolve(null),
  ]);

  const gscCur = aggregateGscByPath(gscCurRows);
  const gscPrev = aggregateGscByPath(gscPrevRows);
  const gscQueries = groupGscQueriesByPath(gscQueryRows);
  const bingEnabled = Array.isArray(bingTrafficRows) && Array.isArray(bingPageRows);
  const bingCurTotal = bingEnabled
    ? aggregateBingTraffic(bingTrafficRows, windows.current.start, windows.current.end)
    : null;
  const bingPrevTotal = bingEnabled
    ? aggregateBingTraffic(bingTrafficRows, windows.previous.start, windows.previous.end)
    : null;
  const bingCurPages = bingEnabled
    ? aggregateBingPages(bingPageRows, windows.current.start, windows.current.end)
    : new Map();
  const bingPrevPages = bingEnabled
    ? aggregateBingPages(bingPageRows, windows.previous.start, windows.previous.end)
    : new Map();
  const bingTargetQueries = Array.isArray(bingPageQueryRows)
    ? aggregateBingQueries(bingPageQueryRows, windows.queryLookback.start, windows.queryLookback.end)
    : [];

  const ga4Pages = new Map();
  const ensureGa4Page = (rawPath) => {
    const p = normalizePath(rawPath);
    let entry = ga4Pages.get(p);
    if (!entry) {
      entry = {
        path: p,
        activeUsers: 0,
        sessions: 0,
        engagedSessions: 0,
        events: Object.fromEntries(FUNNEL_EVENTS.map((e) => [e, 0])),
      };
      ga4Pages.set(p, entry);
    }
    return entry;
  };

  for (const row of ga4PageTrafficRows) {
    const entry = ensureGa4Page(row.dimensionValues[0].value);
    entry.activeUsers += Number(row.metricValues[0].value ?? 0);
    entry.sessions += Number(row.metricValues[1].value ?? 0);
    entry.engagedSessions += Number(row.metricValues[2].value ?? 0);
  }
  for (const row of ga4PageEventsRows) {
    const entry = ensureGa4Page(row.dimensionValues[0].value);
    const eventName = row.dimensionValues[1].value;
    entry.events[eventName] = (entry.events[eventName] ?? 0) + Number(row.metricValues[0].value ?? 0);
  }

  const parseSiteTotals = (trafficRows, eventRows) => {
    const mv = trafficRows[0]?.metricValues ?? [];
    const events = Object.fromEntries(FUNNEL_EVENTS.map((e) => [e, 0]));
    for (const row of eventRows) {
      events[row.dimensionValues[0].value] = Number(row.metricValues[0].value ?? 0);
    }
    return {
      activeUsers: Number(mv[0]?.value ?? 0),
      sessions: Number(mv[1]?.value ?? 0),
      engagedSessions: Number(mv[2]?.value ?? 0),
      events,
    };
  };

  const ga4CurTotal = parseSiteTotals(ga4SiteTotalsCurRows, ga4SiteEventsCurRows);
  const ga4PrevTotal = parseSiteTotals(ga4SiteTotalsPrevRows, ga4SiteEventsPrevRows);
  const gscCurTotal = summarizeGsc(gscCur);
  const gscPrevTotal = summarizeGsc(gscPrev);

  const siteStartRate =
    ga4CurTotal.events.page_viewed_breathing > 0
      ? ga4CurTotal.events.breathing_session_start / ga4CurTotal.events.page_viewed_breathing
      : 0;

  // Build joined per-path records.
  const allPaths = new Set([
    ...gscCur.keys(),
    ...gscPrev.keys(),
    ...ga4Pages.keys(),
    ...bingCurPages.keys(),
    ...bingPrevPages.keys(),
  ]);
  const pages = [...allPaths].map((p) => {
    const cur = gscCur.get(p) ?? { clicks: 0, impressions: 0, ctr: 0, position: 0 };
    const prev = gscPrev.get(p) ?? { clicks: 0, impressions: 0, ctr: 0, position: 0 };
    const bingCur = bingCurPages.get(p) ?? { clicks: 0, impressions: 0, ctr: 0, position: 0 };
    const bingPrev = bingPrevPages.get(p) ?? { clicks: 0, impressions: 0, ctr: 0, position: 0 };
    const ga4 = ga4Pages.get(p) ?? {
      activeUsers: 0,
      sessions: 0,
      engagedSessions: 0,
      events: Object.fromEntries(FUNNEL_EVENTS.map((e) => [e, 0])),
    };
    const queries = gscQueries.get(p) ?? [];
    const views = ga4.events.page_viewed_breathing;
    const starts = ga4.events.breathing_session_start;
    const startRate = views > 0 ? starts / views : null;
    const { locale, baseRoute } = splitLocale(p);

    return {
      path: p,
      locale,
      baseRoute,
      gsc: cur,
      gscPrev: prev,
      bing: bingCur,
      bingPrev,
      clickDelta: cur.clicks - prev.clicks,
      impressionDelta: cur.impressions - prev.impressions,
      ga4: {
        activeUsers: ga4.activeUsers,
        sessions: ga4.sessions,
        engagedSessions: ga4.engagedSessions,
        views,
        starts,
        ends: ga4.events.breathing_session_end,
        prompts: ga4.events.conversion_prompt_shown,
        signups: ga4.events.conversion_signup_completed,
        startRate,
      },
      topQueries: queries.slice(0, 15),
    };
  });

  // Single-page deep-dive mode.
  if (opts.page) {
    const target = pages.find((item) => item.path === opts.page);
    const { baseRoute } = splitLocale(opts.page);
    const siblings = pages
      .filter((item) => item.baseRoute === baseRoute)
      .sort((a, b) => b.gsc.clicks - a.gsc.clicks || b.gsc.impressions - a.gsc.impressions);

    const payload = {
      windows,
      page: opts.page,
      target: target ?? null,
      bingQueries: bingTargetQueries.slice(0, 15),
      siblings,
    };
    if (opts.json) {
      console.log(JSON.stringify(payload, null, 2));
      return;
    }

    console.log(`# Page Deep-Dive: \`${opts.page}\``);
    console.log(
      `Windows: ${windows.current.start}..${windows.current.end} (${opts.days}d) vs ${windows.previous.start}..${windows.previous.end} · Queries: ${windows.queryLookback.start}..${windows.queryLookback.end} (${opts.queryDays}d)\n`,
    );
    if (!target) {
      console.log("No GSC, Bing, or GA4 rows found for this exact path in the selected windows.");
      return;
    }

    const detailRows = [
      ["GSC clicks", target.gsc.clicks, target.gscPrev.clicks, signedDelta(target.gsc.clicks, target.gscPrev.clicks)],
      ["GSC impressions", target.gsc.impressions, target.gscPrev.impressions, signedDelta(target.gsc.impressions, target.gscPrev.impressions)],
      ["GSC CTR", pct(target.gsc.ctr), pct(target.gscPrev.ctr), "—"],
      ["GSC avg pos", target.gsc.position.toFixed(1), target.gscPrev.position.toFixed(1), "—"],
      ...(bingEnabled
        ? [
            ["Bing clicks", target.bing.clicks, target.bingPrev.clicks, signedDelta(target.bing.clicks, target.bingPrev.clicks)],
            ["Bing impressions", target.bing.impressions, target.bingPrev.impressions, signedDelta(target.bing.impressions, target.bingPrev.impressions)],
            ["Bing CTR / pos", `${pct(target.bing.ctr)} (pos ${target.bing.position ? target.bing.position.toFixed(1) : "—"})`, `${pct(target.bingPrev.ctr)} (pos ${target.bingPrev.position ? target.bingPrev.position.toFixed(1) : "—"})`, "—"],
          ]
        : []),
      ["GA4 active users", target.ga4.activeUsers, "—", "—"],
      ["GA4 viewed -> start", `${target.ga4.views} -> ${target.ga4.starts} (${target.ga4.startRate != null ? pct(target.ga4.startRate) : "—"})`, "—", `site avg ${pct(siteStartRate)}`],
      ["GA4 signups", target.ga4.signups, "—", "—"],
    ];
    printMarkdownTable(["Metric", "Current", "Previous", "Delta"], detailRows);

    console.log(`\n## Top Google Queries (${opts.queryDays}d)\n`);
    if (target.topQueries.length === 0) {
      console.log("No visible GSC queries (clicks/impressions may be anonymized).");
    } else {
      printMarkdownTable(
        ["Query", "Clicks", "Impressions", "CTR", "Pos"],
        target.topQueries.map((q) => [
          `\`${q.query}\``,
          q.clicks,
          q.impressions,
          pct(q.ctr),
          q.position.toFixed(1),
        ]),
      );
    }

    if (bingEnabled) {
      console.log(`\n## Top Bing Queries (${opts.queryDays}d)\n`);
      if (bingTargetQueries.length === 0) {
        console.log("No Bing query rows for this page in the selected window.");
      } else {
        printMarkdownTable(
          ["Query", "Clicks", "Impressions", "CTR", "Pos"],
          bingTargetQueries.slice(0, 15).map((q) => [
            `\`${q.query}\``,
            q.clicks,
            q.impressions,
            pct(q.ctr),
            q.position.toFixed(1),
          ]),
        );
      }
    }

    console.log(`\n## Sibling Locales for \`${baseRoute}\`\n`);
    printMarkdownTable(
      ["Path", "Locale", "Clicks", "Impr", "CTR", "Pos", "Views", "Starts"],
      siblings.map((s) => [
        `\`${s.path}\``,
        s.locale,
        s.gsc.clicks,
        s.gsc.impressions,
        pct(s.gsc.ctr),
        s.gsc.position ? s.gsc.position.toFixed(1) : "—",
        s.ga4.views,
        s.ga4.starts,
      ]),
    );
    return;
  }

  // 1. Striking-distance SEO opportunities (pos 3.5-20, >= 50 impressions, room to lift CTR/rank).
  const strikingDistance = pages
    .filter((p) => p.gsc.impressions >= 50 && p.gsc.position >= 3.5 && p.gsc.position <= 20)
    .map((p) => {
      const targetCtr = Math.max(expectedCtrForPosition(Math.max(3, p.gsc.position - 3)), p.gsc.ctr + 0.02);
      const upsideClicks = Math.max(0, p.gsc.impressions * (targetCtr - p.gsc.ctr));
      return { ...p, upsideClicks };
    })
    .sort((a, b) => b.upsideClicks - a.upsideClicks)
    .slice(0, opts.limit);

  // 2. High-traffic, low-start UX opportunities (views >= 15, startRate < site average).
  const lowStartUx = pages
    .filter(
      (p) =>
        p.ga4.views >= 15 &&
        p.ga4.startRate !== null &&
        p.ga4.startRate < siteStartRate,
    )
    .map((p) => ({
      ...p,
      missedStarts: Math.round(p.ga4.views * (siteStartRate - p.ga4.startRate)),
    }))
    .sort((a, b) => b.missedStarts - a.missedStarts)
    .slice(0, opts.limit);

  // 3. Cross-locale replication gaps (base routes with >= 5 clicks in any locale).
  const byBaseRoute = new Map();
  for (const p of pages) {
    if (!byBaseRoute.has(p.baseRoute)) byBaseRoute.set(p.baseRoute, new Map());
    byBaseRoute.get(p.baseRoute).set(p.locale, p);
  }
  const localeGaps = [];
  for (const [baseRoute, localeMap] of byBaseRoute.entries()) {
    const entries = [...localeMap.values()];
    const totalClicks = entries.reduce((sum, item) => sum + item.gsc.clicks, 0);
    const maxClicks = Math.max(...entries.map((item) => item.gsc.clicks));
    if (maxClicks < 5) continue;
    const leader = entries.reduce((best, cur) => (cur.gsc.clicks > best.gsc.clicks ? cur : best));
    const activeLocales = entries.filter((e) => e.gsc.clicks > 0).length;
    localeGaps.push({ baseRoute, totalClicks, leader, activeLocales, localeMap });
  }
  localeGaps.sort((a, b) => b.totalClicks - a.totalClicks);

  // 4. Biggest movers (clicks delta).
  const risers = [...pages]
    .filter((p) => p.clickDelta > 0)
    .sort((a, b) => b.clickDelta - a.clickDelta || b.impressionDelta - a.impressionDelta)
    .slice(0, 8);
  const fallers = [...pages]
    .filter((p) => p.clickDelta < 0)
    .sort((a, b) => a.clickDelta - b.clickDelta || a.impressionDelta - b.impressionDelta)
    .slice(0, 8);

  const bingTopPages = bingEnabled
    ? [...pages]
        .filter((p) => p.bing.impressions >= 25 || p.bing.clicks >= 3)
        .sort((a, b) => b.bing.clicks - a.bing.clicks || b.bing.impressions - a.bing.impressions)
        .slice(0, opts.limit)
    : [];

  const report = {
    windows,
    topline: {
      gsc: { current: gscCurTotal, previous: gscPrevTotal },
      bing: bingEnabled ? { current: bingCurTotal, previous: bingPrevTotal } : null,
      ga4: { current: ga4CurTotal, previous: ga4PrevTotal, siteStartRate },
    },
    strikingDistance,
    lowStartUx,
    localeGaps: localeGaps.slice(0, opts.limit).map((g) => ({
      baseRoute: g.baseRoute,
      totalClicks: g.totalClicks,
      leader: { locale: g.leader.locale, clicks: g.leader.gsc.clicks, position: g.leader.gsc.position },
      byLocale: Object.fromEntries(
        ["en", ...LOCALE_PREFIXES].map((loc) => {
          const item = g.localeMap.get(loc);
          return [
            loc,
            item
              ? { clicks: item.gsc.clicks, impressions: item.gsc.impressions, position: item.gsc.position }
              : { clicks: 0, impressions: 0, position: 0 },
          ];
        }),
      ),
    })),
    risers,
    fallers,
    bingTopPages,
  };

  if (opts.json) {
    console.log(JSON.stringify(report, null, 2));
    return;
  }

  console.log(
    `# Deep Breathing — Page Improvement Opportunities (GSC${bingEnabled ? " x Bing" : ""} x GA4)\n`,
  );
  console.log(
    `- **Primary window (${opts.days}d, matured):** ${windows.current.start} to ${windows.current.end} (vs ${windows.previous.start} to ${windows.previous.end})`,
  );
  console.log(
    `- **Query lookback (${opts.queryDays}d):** ${windows.queryLookback.start} to ${windows.queryLookback.end}\n`,
  );

  const prevStartRate =
    ga4PrevTotal.events.page_viewed_breathing > 0
      ? ga4PrevTotal.events.breathing_session_start / ga4PrevTotal.events.page_viewed_breathing
      : 0;
  const startRateDeltaPp = ((siteStartRate - prevStartRate) * 100).toFixed(1);

  console.log("## 1. Topline Search & Funnel\n");
  printMarkdownTable(
    ["Metric", `Current (${opts.days}d)`, `Previous (${opts.days}d)`, "Change"],
    [
      ["GSC clicks", gscCurTotal.clicks, gscPrevTotal.clicks, `${signedDelta(gscCurTotal.clicks, gscPrevTotal.clicks)} (${signedPctDelta(gscCurTotal.clicks, gscPrevTotal.clicks)})`],
      ["GSC impressions", gscCurTotal.impressions, gscPrevTotal.impressions, `${signedDelta(gscCurTotal.impressions, gscPrevTotal.impressions)} (${signedPctDelta(gscCurTotal.impressions, gscPrevTotal.impressions)})`],
      ["GSC CTR", pct(gscCurTotal.ctr), pct(gscPrevTotal.ctr), `${((gscCurTotal.ctr - gscPrevTotal.ctr) * 100) >= 0 ? "+" : ""}${((gscCurTotal.ctr - gscPrevTotal.ctr) * 100).toFixed(2)}pp`],
      ["GSC avg position", gscCurTotal.position.toFixed(1), gscPrevTotal.position.toFixed(1), `${(gscCurTotal.position - gscPrevTotal.position) >= 0 ? "+" : ""}${(gscCurTotal.position - gscPrevTotal.position).toFixed(1)}`],
      ...(bingEnabled
        ? [
            ["Bing clicks", bingCurTotal.clicks, bingPrevTotal.clicks, `${signedDelta(bingCurTotal.clicks, bingPrevTotal.clicks)} (${signedPctDelta(bingCurTotal.clicks, bingPrevTotal.clicks)})`],
            ["Bing impressions", bingCurTotal.impressions, bingPrevTotal.impressions, `${signedDelta(bingCurTotal.impressions, bingPrevTotal.impressions)} (${signedPctDelta(bingCurTotal.impressions, bingPrevTotal.impressions)})`],
            ["Bing CTR", pct(bingCurTotal.ctr), pct(bingPrevTotal.ctr), `${((bingCurTotal.ctr - bingPrevTotal.ctr) * 100) >= 0 ? "+" : ""}${((bingCurTotal.ctr - bingPrevTotal.ctr) * 100).toFixed(2)}pp`],
          ]
        : []),
      ["GA4 active users", ga4CurTotal.activeUsers, ga4PrevTotal.activeUsers, signedPctDelta(ga4CurTotal.activeUsers, ga4PrevTotal.activeUsers)],
      ["GA4 sessions (engaged %)", `${ga4CurTotal.sessions} (${pct(ga4CurTotal.sessions ? ga4CurTotal.engagedSessions / ga4CurTotal.sessions : 0)})`, `${ga4PrevTotal.sessions} (${pct(ga4PrevTotal.sessions ? ga4PrevTotal.engagedSessions / ga4PrevTotal.sessions : 0)})`, signedPctDelta(ga4CurTotal.sessions, ga4PrevTotal.sessions)],
      ["Viewed -> Start", `${ga4CurTotal.events.page_viewed_breathing} -> ${ga4CurTotal.events.breathing_session_start} (${pct(siteStartRate)})`, `${ga4PrevTotal.events.page_viewed_breathing} -> ${ga4PrevTotal.events.breathing_session_start} (${pct(prevStartRate)})`, `${Number(startRateDeltaPp) >= 0 ? "+" : ""}${startRateDeltaPp}pp`],
      ["Signups (`conversion_signup_completed`)", ga4CurTotal.events.conversion_signup_completed, ga4PrevTotal.events.conversion_signup_completed, signedDelta(ga4CurTotal.events.conversion_signup_completed, ga4PrevTotal.events.conversion_signup_completed)],
    ],
  );

  console.log("\n## 2. Striking-Distance SEO Wins (Pos 3.5–20, >=50 Impr)\n");
  console.log("Pages already ranking near top 5 where title/H1/copy intent fit can lift clicks:\n");
  printMarkdownTable(
    ["Page", "Clicks", "Impr", "CTR", "Pos", "Viewed->Start", `Top Queries (${opts.queryDays}d)`],
    strikingDistance.map((p) => [
      `\`${p.path}\``,
      p.gsc.clicks,
      p.gsc.impressions,
      pct(p.gsc.ctr),
      p.gsc.position.toFixed(1),
      p.ga4.startRate != null ? `${pct(p.ga4.startRate)} (${p.ga4.starts}/${p.ga4.views})` : "—",
      shortQueries(p.topQueries, 3),
    ]),
  );

  console.log(`\n## 3. High-Traffic, Low-Start Pages (UX > SEO, site avg ${pct(siteStartRate)})\n`);
  console.log("Pages already earning visits where improving above-the-fold orb/CTA beats chasing more rankings:\n");
  printMarkdownTable(
    ["Page", "Views", "Starts", "Start %", "Est. Missed Starts", "GSC Clicks", "Signups"],
    lowStartUx.map((p) => [
      `\`${p.path}\``,
      p.ga4.views,
      p.ga4.starts,
      pct(p.ga4.startRate),
      `~${p.missedStarts}`,
      p.gsc.clicks,
      p.ga4.signups,
    ]),
  );

  console.log("\n## 4. Cross-Locale Replication Gaps (Clicks by Locale)\n");
  console.log("Routes with >=5 clicks in at least one locale; `clicks (pos)` per language:\n");
  const allLocales = ["en", ...LOCALE_PREFIXES];
  printMarkdownTable(
    ["Base Route", "Total", ...allLocales.map((l) => l.toUpperCase())],
    localeGaps.slice(0, opts.limit).map((g) => [
      `\`${g.baseRoute}\``,
      g.totalClicks,
      ...allLocales.map((loc) => {
        const item = g.localeMap.get(loc);
        if (!item || (item.gsc.clicks === 0 && item.gsc.impressions === 0)) return "—";
        return `${item.gsc.clicks} (${item.gsc.position.toFixed(0)})`;
      }),
    ]),
  );

  console.log(`\n## 5. Biggest Movers (${opts.days}d vs Previous ${opts.days}d)\n`);
  console.log("**Rising:**\n");
  printMarkdownTable(
    ["Page", "Clicks", "Delta", "Impr Delta", "Pos"],
    risers.map((p) => [
      `\`${p.path}\``,
      p.gsc.clicks,
      signedDelta(p.gsc.clicks, p.gscPrev.clicks),
      signedDelta(p.gsc.impressions, p.gscPrev.impressions),
      p.gsc.position.toFixed(1),
    ]),
  );
  console.log("\n**Falling:**\n");
  printMarkdownTable(
    ["Page", "Clicks", "Delta", "Impr Delta", "Pos"],
    fallers.map((p) => [
      `\`${p.path}\``,
      p.gsc.clicks,
      signedDelta(p.gsc.clicks, p.gscPrev.clicks),
      signedDelta(p.gsc.impressions, p.gscPrev.impressions),
      p.gsc.position ? p.gsc.position.toFixed(1) : "—",
    ]),
  );

  if (bingEnabled && bingTopPages.length > 0) {
    console.log(`\n## 6. Bing Top Pages (${opts.days}d)\n`);
    printMarkdownTable(
      ["Page", "Bing Clicks", "Delta", "Bing Impr", "CTR", "Pos", "GSC Clicks"],
      bingTopPages.map((p) => [
        `\`${p.path}\``,
        p.bing.clicks,
        signedDelta(p.bing.clicks, p.bingPrev.clicks),
        p.bing.impressions,
        pct(p.bing.ctr),
        p.bing.position ? p.bing.position.toFixed(1) : "—",
        p.gsc.clicks,
      ]),
    );
  }
}

main().catch((error) => {
  console.error(error?.stack || String(error));
  process.exit(1);
});
