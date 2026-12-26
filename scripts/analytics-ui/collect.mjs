import { createSign } from "node:crypto";
import { existsSync, readFileSync } from "node:fs";
import { homedir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { readApple } from "../appstore/apple-reports.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(__dirname, "../..");

const SITE_URL = "sc-domain:deepbreathingexercises.com";
const BING_SITE_URL = "https://deepbreathingexercises.com/";
export const GA4_PROPERTY_ID = "527524722";
const GA4_AI_CHANNEL_DIM = "sessionCustomChannelGroup:15333285890";
const APPLE_APP_ID = "6786431781";
const YOUTUBE_CHANNEL_ID = "UC17_GvnAKkxsv39BMVE3MdQ";
const REQUEST_TIMEOUT_MS = 45_000;

const DEFAULT_GA_KEY_FILE = path.join(homedir(), ".config", "dbe-ga-visibility-sa.json");
const DEFAULT_BING_KEY_FILE = path.join(homedir(), ".config", "dbe-bing-api-key");
const DEFAULT_YOUTUBE_KEY_FILE = path.join(homedir(), ".config", "dbe-youtube-api-key");
const DEFAULT_PG_READONLY_FILE = path.join(homedir(), ".config", "dbe-postgres-readonly-url");

const GOOGLE_SCOPES = [
  "https://www.googleapis.com/auth/webmasters.readonly",
  "https://www.googleapis.com/auth/analytics.readonly",
].join(" ");

const FUNNEL_EVENTS = [
  "first_visit",
  "page_viewed_breathing",
  "breathing_session_start",
  "breathing_session_end",
  "conversion_prompt_shown",
  "conversion_prompt_dismissed",
  "conversion_signup_completed",
  "app_store_promotion_view",
  "app_store_click",
];

const { locales } = JSON.parse(
  readFileSync(path.join(REPO_ROOT, "src/i18n/locales.json"), "utf8"),
);
const LOCALE_PREFIXES = locales.map(({ routePrefix }) => routePrefix).filter(Boolean);

function resolvePath(raw) {
  return raw ? raw.replace(/^~/, homedir()) : raw;
}

function formatDate(date) {
  return date.toISOString().slice(0, 10);
}

function shiftDays(date, delta) {
  const copy = new Date(date.getTime());
  copy.setUTCDate(copy.getUTCDate() + delta);
  return copy;
}

export function buildWindows(days = 28, queryDays = 90) {
  const nowUtc = new Date();
  const todayUtc = new Date(
    Date.UTC(nowUtc.getUTCFullYear(), nowUtc.getUTCMonth(), nowUtc.getUTCDate()),
  );
  // Clamp to today - 2 UTC so GSC and GA4 engagedSessions are matured (tools gotcha #20).
  const curEnd = shiftDays(todayUtc, -2);
  const curStart = shiftDays(curEnd, -(days - 1));
  const prevEnd = shiftDays(curStart, -1);
  const prevStart = shiftDays(prevEnd, -(days - 1));
  const queryStart = shiftDays(curEnd, -(queryDays - 1));
  return {
    days,
    queryDays,
    current: { start: formatDate(curStart), end: formatDate(curEnd) },
    previous: { start: formatDate(prevStart), end: formatDate(prevEnd) },
    queryLookback: { start: formatDate(queryStart), end: formatDate(curEnd) },
  };
}

export function normalizePath(raw) {
  if (!raw) return "/";
  let pathname = String(raw).trim();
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

function readSecretFromEnvOrFile(envVar, fileEnvVar, defaultFile) {
  if (process.env[envVar]?.trim()) return process.env[envVar].trim();
  const p = resolvePath(process.env[fileEnvVar] || defaultFile);
  if (p && existsSync(p)) {
    const text = readFileSync(p, "utf8").trim();
    if (text) return text;
  }
  return null;
}

function base64url(input) {
  return Buffer.from(input).toString("base64url");
}

export async function getGoogleAccessToken() {
  const keyFile = resolvePath(
    process.env.GA4_SA_KEY_FILE ||
      process.env.GSC_SA_KEY_FILE ||
      process.env.GOOGLE_APPLICATION_CREDENTIALS ||
      DEFAULT_GA_KEY_FILE,
  );
  if (!keyFile || !existsSync(keyFile)) {
    return { token: null, reason: `Service account JSON missing (${keyFile})` };
  }
  const key = JSON.parse(readFileSync(keyFile, "utf8"));
  const now = Math.floor(Date.now() / 1000);
  const claim = {
    iss: key.client_email,
    scope: GOOGLE_SCOPES,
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
  if (!res.ok) throw new Error(`Google token exchange failed (${res.status})`);
  return { token: (await res.json()).access_token, reason: null };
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
  if (!res.ok) throw new Error(`GSC query failed (${res.status})`);
  return (await res.json()).rows ?? [];
}

export async function ga4RunReport(token, body, { requireComplete = false } = {}) {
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
  if (!res.ok) throw new Error(`GA4 runReport failed (${res.status})`);
  const report = await res.json();
  const rows = report.rows ?? [];
  const { rowCount, metadata } = report;
  if (requireComplete && (rowCount > rows.length || metadata?.dataLossFromOtherRow ||
      metadata?.subjectToThresholding || metadata?.samplingMetadatas?.length)) {
    throw new Error("Incomplete GA4 report (truncated, grouped, thresholded or sampled)");
  }
  return rows;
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
  if (!res.ok) throw new Error(`Bing ${method} failed (${res.status})`);
  return (await res.json()).d ?? [];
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
    if (/^site:/i.test(query.trim())) continue;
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
    out.set(
      p,
      [...byQuery.values()]
        .map((item) => ({
          query: item.query,
          clicks: item.clicks,
          impressions: item.impressions,
          ctr: item.impressions > 0 ? item.clicks / item.impressions : 0,
          position: item.impressions > 0 ? item.weightedPos / item.impressions : 0,
        }))
        .sort((a, b) => b.impressions - a.impressions || b.clicks - a.clicks),
    );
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

function aggregateBingTraffic(rows, start, end) {
  let clicks = 0;
  let impressions = 0;
  const daily = new Map();
  for (const row of rows) {
    const d = parseBingDate(row.Date);
    if (!d || d < start || d > end) continue;
    const c = row.Clicks ?? 0;
    const imp = row.Impressions ?? 0;
    clicks += c;
    impressions += imp;
    const prev = daily.get(d) ?? { date: d, clicks: 0, impressions: 0 };
    prev.clicks += c;
    prev.impressions += imp;
    daily.set(d, prev);
  }
  return {
    clicks,
    impressions,
    ctr: impressions > 0 ? clicks / impressions : 0,
    daily,
  };
}

function aggregateBingPages(rows, start, end) {
  const map = new Map();
  for (const row of rows) {
    const d = parseBingDate(row.Date);
    if (!d || d < start || d > end) continue;
    const p = normalizePath(row.Query);
    const prev = map.get(p) ?? { path: p, clicks: 0, impressions: 0, weightedPos: 0 };
    const imp = row.Impressions ?? 0;
    prev.clicks += row.Clicks ?? 0;
    prev.impressions += imp;
    prev.weightedPos += (row.AvgImpressionPosition ?? 0) * imp;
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
    const imp = row.Impressions ?? 0;
    prev.clicks += row.Clicks ?? 0;
    prev.impressions += imp;
    prev.weightedPos += (row.AvgImpressionPosition ?? 0) * imp;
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

async function fetchYouTubeStats() {
  const apiKey = readSecretFromEnvOrFile("YOUTUBE_API_KEY", "YOUTUBE_API_KEY_FILE", DEFAULT_YOUTUBE_KEY_FILE);
  if (!apiKey) {
    return { status: "unavailable", reason: "No ~/.config/dbe-youtube-api-key found" };
  }
  try {
    const chUrl = `https://www.googleapis.com/youtube/v3/channels?part=statistics&id=${YOUTUBE_CHANNEL_ID}&key=${encodeURIComponent(apiKey)}`;
    const chRes = await fetch(chUrl, { signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS) });
    if (!chRes.ok) throw new Error(`YouTube channels HTTP ${chRes.status}`);
    const chJson = await chRes.json();
    const channel = chJson.items?.[0];
    if (!channel) return { status: "error", reason: "Channel not found" };

    const stats = channel.statistics ?? {};
    return {
      status: "ok",
      isAllTimeTotals: true,
      subscribers: Number(stats.subscriberCount ?? 0),
      totalViews: Number(stats.viewCount ?? 0),
      videoCount: Number(stats.videoCount ?? 0),
    };
  } catch (err) {
    return { status: "error", reason: err.message };
  }
}

async function withReadonlyNeonClient(fn) {
  const connStr = readSecretFromEnvOrFile(
    "POSTGRES_URL_READONLY",
    "POSTGRES_URL_READONLY_FILE",
    DEFAULT_PG_READONLY_FILE,
  );
  if (!connStr) {
    return {
      status: "unavailable",
      reason: "Set POSTGRES_URL_READONLY or ~/.config/dbe-postgres-readonly-url (dbe_read role)",
    };
  }
  let client;
  try {
    const pg = await import("pg");
    const Client = pg.default?.Client ?? pg.Client;
    client = new Client({ connectionString: connStr, connectionTimeoutMillis: 15_000 });
    await client.connect();
    const roleCheck = await client.query("SELECT current_user AS role");
    const role = roleCheck.rows[0]?.role;
    if (role !== "dbe_read") {
      return {
        status: "error",
        reason: `Refused non-readonly DB role "${role}" (expected dbe_read)`,
      };
    }
    return await fn(client, role);
  } catch (err) {
    return { status: "error", reason: err.message };
  } finally {
    if (client) await client.end().catch(() => {});
  }
}

async function fetchNeonCohort(windows) {
  return withReadonlyNeonClient(async (client, role) => {
    const { start: curStart, end: curEnd } = windows.current;
    const { start: prevStart, end: prevEnd } = windows.previous;

    const headline = await client.query(
      `
      WITH bounds AS (
        SELECT
          ($1::date)::timestamp AT TIME ZONE 'UTC' AS cur_start,
          (($2::date + 1)::timestamp AT TIME ZONE 'UTC') AS cur_end_excl,
          ($3::date)::timestamp AT TIME ZONE 'UTC' AS prev_start,
          (($4::date + 1)::timestamp AT TIME ZONE 'UTC') AS prev_end_excl
      ),
      practice_days AS (
        SELECT user_id, day FROM user_active_days
        UNION
        SELECT user_id, COALESCE(local_date, started_at::date) AS day
        FROM session_events
        WHERE user_id IS NOT NULL
      ),
      pd_win AS (
        SELECT
          user_id,
          BOOL_OR(day >= $1::date AND day <= $2::date) AS active_cur_day,
          BOOL_OR(day >= $3::date AND day <= $4::date) AS active_prev_day
        FROM practice_days
        GROUP BY user_id
      ),
      se AS (
        SELECT
          user_id,
          COUNT(*) FILTER (WHERE started_at >= b.cur_start AND started_at < b.cur_end_excl)::int AS sessions_in_window,
          COALESCE(SUM(seconds) FILTER (WHERE started_at >= b.cur_start AND started_at < b.cur_end_excl), 0)::int AS seconds_in_window
        FROM session_events
        CROSS JOIN bounds b
        WHERE user_id IS NOT NULL
        GROUP BY user_id
      ),
      us AS (
        SELECT "userId", MAX("updatedAt") AS last_session_at
        FROM session
        GROUP BY "userId"
      ),
      enriched AS (
        SELECT
          u.id,
          u."createdAt" AS created_at,
          COALESCE(st.total_minutes, 0) AS total_minutes,
          COALESCE(st.sessions_completed, 0) AS sessions_completed,
          COALESCE(se.sessions_in_window, 0) AS sessions_in_window,
          COALESCE(se.seconds_in_window, 0) AS seconds_in_window,
          (
            COALESCE(pd_win.active_cur_day, false)
            OR (us.last_session_at >= b.cur_start AND us.last_session_at < b.cur_end_excl)
          ) AS active_in_window,
          (
            COALESCE(pd_win.active_prev_day, false)
            OR (us.last_session_at >= b.prev_start AND us.last_session_at < b.prev_end_excl)
          ) AS active_prev_window
        FROM "user" u
        CROSS JOIN bounds b
        LEFT JOIN pd_win ON pd_win.user_id = u.id
        LEFT JOIN us ON us."userId" = u.id
        LEFT JOIN user_stats st ON st.user_id = u.id
        LEFT JOIN se ON se.user_id = u.id
      )
      SELECT
        COUNT(*)::int AS total_users,
        COUNT(*) FILTER (WHERE created_at >= b.cur_start AND created_at < b.cur_end_excl)::int AS signed_up_in_window,
        COUNT(*) FILTER (WHERE created_at >= b.prev_start AND created_at < b.prev_end_excl)::int AS signed_up_prev_window,
        COUNT(*) FILTER (WHERE created_at >= b.cur_end_excl)::int AS signed_up_recent_48h,
        COUNT(*) FILTER (WHERE active_in_window)::int AS active_in_window,
        COUNT(*) FILTER (WHERE active_prev_window)::int AS active_prev_window,
        COALESCE(SUM(sessions_in_window), 0)::int AS sessions_in_window,
        ROUND(COALESCE(SUM(seconds_in_window), 0) / 60.0)::int AS minutes_in_window,
        COUNT(*) FILTER (WHERE total_minutes >= 30)::int AS total_engaged_30plus_min,
        COUNT(*) FILTER (WHERE sessions_completed > 0)::int AS total_has_completed_session
      FROM enriched
      CROSS JOIN bounds b
    `,
      [curStart, curEnd, prevStart, prevEnd],
    );

    const cohortsRes = await client.query(`
      WITH u_weeks AS (
        SELECT
          u.id,
          date_trunc('week', u."createdAt" AT TIME ZONE 'UTC')::date AS signup_week,
          (u."createdAt" AT TIME ZONE 'UTC')::date AS signup_date
        FROM "user" u
        WHERE u."createdAt" >= date_trunc('week', now() AT TIME ZONE 'UTC') - interval '9 weeks'
      ),
      practice_days AS (
        SELECT user_id, day FROM user_active_days
        UNION
        SELECT user_id, COALESCE(local_date, (started_at AT TIME ZONE 'UTC')::date) AS day
        FROM session_events
        WHERE user_id IS NOT NULL
      )
      SELECT
        uw.signup_week::text AS week,
        COUNT(DISTINCT uw.id)::int AS size,
        (CURRENT_DATE - (uw.signup_week + 6)) >= 7 AS d7_mature,
        (CURRENT_DATE - (uw.signup_week + 6)) >= 28 AS d28_mature,
        COUNT(DISTINCT uw.id) FILTER (
          WHERE pd.day > uw.signup_date AND pd.day <= uw.signup_date + 7
        )::int AS practiced_d1_7,
        COUNT(DISTINCT uw.id) FILTER (
          WHERE pd.day >= uw.signup_date + 22 AND pd.day <= uw.signup_date + 28
        )::int AS practiced_d22_28
      FROM u_weeks uw
      LEFT JOIN practice_days pd ON pd.user_id = uw.id
      GROUP BY uw.signup_week
      ORDER BY uw.signup_week DESC
      LIMIT 10
    `);

    const platformsRes = await client.query(
      `
      SELECT
        COALESCE(NULLIF(LOWER(platform), ''), 'web') AS platform,
        COUNT(*)::int AS sessions,
        COUNT(*) FILTER (WHERE completed)::int AS completed,
        ROUND(COALESCE(SUM(seconds), 0) / 60.0)::int AS minutes
      FROM session_events
      WHERE started_at >= ($1::date)::timestamp AT TIME ZONE 'UTC'
        AND started_at < (($2::date + 1)::timestamp AT TIME ZONE 'UTC')
      GROUP BY 1
      ORDER BY minutes DESC
    `,
      [curStart, curEnd],
    );

    const providersRes = await client.query(
      `
      WITH acc AS (
        SELECT "userId", string_agg(DISTINCT "providerId", ', ' ORDER BY "providerId") AS provider
        FROM account
        GROUP BY "userId"
      )
      SELECT
        COALESCE(acc.provider, 'magic-link') AS provider,
        COUNT(*) FILTER (
          WHERE u."createdAt" >= ($1::date)::timestamp AT TIME ZONE 'UTC'
            AND u."createdAt" < (($2::date + 1)::timestamp AT TIME ZONE 'UTC')
        )::int AS in_window,
        COUNT(*)::int AS total
      FROM "user" u
      LEFT JOIN acc ON acc."userId" = u.id
      GROUP BY 1
      ORDER BY in_window DESC, total DESC
    `,
      [curStart, curEnd],
    );

    const allCohorts = (cohortsRes.rows ?? []).map((r) => ({
      week: r.week,
      size: Number(r.size ?? 0),
      d7Mature: Boolean(r.d7_mature),
      d28Mature: Boolean(r.d28_mature),
      practicedD1to7: Number(r.practiced_d1_7 ?? 0),
      practicedD22to28: Number(r.practiced_d22_28 ?? 0),
    }));

    const mature7d = allCohorts.filter((c) => c.d7Mature);
    const recent4 = mature7d.slice(0, 4);
    const prev4 = mature7d.slice(4, 8);
    const sumField = (arr, k) => arr.reduce((s, r) => s + r[k], 0);
    const curCount = sumField(recent4, "practicedD1to7");
    const curDenom = sumField(recent4, "size");
    const prevCount = sumField(prev4, "practicedD1to7");
    const prevDenom = sumField(prev4, "size");

    const totalPlatMinutes = (platformsRes.rows ?? []).reduce((s, r) => s + Number(r.minutes ?? 0), 0);
    const platforms = (platformsRes.rows ?? []).map((r) => {
      const sessions = Number(r.sessions ?? 0);
      const completed = Number(r.completed ?? 0);
      const minutes = Number(r.minutes ?? 0);
      return {
        platform: r.platform,
        sessions,
        completed,
        completionRate: sessions > 0 ? completed / sessions : null,
        minutes,
        minuteShare: totalPlatMinutes > 0 ? minutes / totalPlatMinutes : 0,
      };
    });

    return {
      status: "ok",
      role,
      days: windows.days,
      headline: headline.rows[0] ?? null,
      maturedRepeat7d: {
        count: curCount,
        denominator: curDenom,
        rate: curDenom > 0 ? curCount / curDenom : null,
        prevCount,
        prevDenominator: prevDenom,
        prevRate: prevDenom > 0 ? prevCount / prevDenom : null,
        weeks: recent4.length,
      },
      weeklyCohorts: allCohorts.slice(0, 8),
      platforms,
      providers: providersRes.rows ?? [],
    };
  });
}

export async function collectUsers({ days = 28, scope = "signed_up", limit = 500 } = {}) {
  const safeScope = scope === "active" || scope === "all" ? scope : "signed_up";
  const safeLimit = Math.min(1000, Math.max(1, Number(limit) || 500));
  return withReadonlyNeonClient(async (client, role) => {
    const res = await client.query(
      `
      WITH acc AS (
        SELECT "userId", string_agg(DISTINCT "providerId", ', ' ORDER BY "providerId") AS provider
        FROM account
        GROUP BY "userId"
      ),
      us AS (
        SELECT "userId", MAX("updatedAt") AS last_session_at
        FROM session
        GROUP BY "userId"
      ),
      se AS (
        SELECT
          user_id,
          COUNT(*) FILTER (WHERE started_at >= now() - ($1::int * interval '1 day'))::int AS sessions_in_window,
          ROUND(COALESCE(SUM(seconds) FILTER (WHERE started_at >= now() - ($1::int * interval '1 day')), 0) / 60.0)::int AS minutes_in_window,
          MAX(started_at) AS last_event_at,
          string_agg(DISTINCT platform, ', ' ORDER BY platform) FILTER (WHERE platform IS NOT NULL AND platform <> '') AS platforms
        FROM session_events
        WHERE user_id IS NOT NULL
        GROUP BY user_id
      ),
      uad AS (
        SELECT
          user_id,
          BOOL_OR(day >= (CURRENT_DATE - ($1::int - 1))) AS active_cur_day
        FROM user_active_days
        GROUP BY user_id
      ),
      base AS (
        SELECT
          u.id,
          u.name,
          u.email,
          u."emailVerified" AS email_verified,
          u."createdAt" AS created_at,
          COALESCE(acc.provider, 'magic-link') AS provider,
          GREATEST(us.last_session_at, st.updated_at, se.last_event_at) AS last_active,
          COALESCE(se.sessions_in_window, 0) AS sessions_in_window,
          COALESCE(se.minutes_in_window, 0) AS minutes_in_window,
          COALESCE(st.sessions_completed, 0) AS total_sessions,
          COALESCE(st.total_minutes, 0) AS total_minutes,
          COALESCE(st.current_streak, 0) AS current_streak,
          st.last_session_date,
          setg.mode AS preferred_mode,
          se.platforms,
          es.reason AS suppressed_reason,
          (
            COALESCE(uad.active_cur_day, false)
            OR GREATEST(us.last_session_at, st.updated_at, se.last_event_at) >= now() - ($1::int * interval '1 day')
          ) AS active_in_window
        FROM "user" u
        LEFT JOIN acc ON acc."userId" = u.id
        LEFT JOIN us ON us."userId" = u.id
        LEFT JOIN se ON se.user_id = u.id
        LEFT JOIN uad ON uad.user_id = u.id
        LEFT JOIN user_stats st ON st.user_id = u.id
        LEFT JOIN user_settings setg ON setg.user_id = u.id
        LEFT JOIN email_suppressions es ON lower(es.email) = lower(u.email)
      )
      SELECT
        *,
        COUNT(*) OVER()::int AS matching_count
      FROM base
      WHERE
        CASE
          WHEN $2 = 'signed_up' THEN created_at >= now() - ($1::int * interval '1 day')
          WHEN $2 = 'active' THEN active_in_window
          ELSE true
        END
      ORDER BY
        CASE WHEN $2 = 'active' THEN last_active END DESC NULLS LAST,
        created_at DESC
      LIMIT $3
    `,
      [days, safeScope, safeLimit],
    );
    const totalRes = await client.query(`SELECT COUNT(*)::int AS total FROM "user"`);
    const totalAllTime = totalRes.rows[0]?.total ?? 0;
    const rows = res.rows ?? [];
    const totalMatching = rows[0]?.matching_count ?? 0;
    return {
      status: "ok",
      role,
      generatedAt: new Date().toISOString(),
      days,
      scope: safeScope,
      totalMatching,
      totalAllTime,
      users: rows.map((r) => ({
        id: r.id,
        name: r.name ?? "",
        email: r.email ?? "",
        emailVerified: Boolean(r.email_verified),
        provider: r.provider,
        createdAt: r.created_at ? new Date(r.created_at).toISOString() : null,
        lastActive: r.last_active ? new Date(r.last_active).toISOString() : null,
        sessionsInWindow: Number(r.sessions_in_window ?? 0),
        minutesInWindow: Number(r.minutes_in_window ?? 0),
        totalSessions: Number(r.total_sessions ?? 0),
        totalMinutes: Number(r.total_minutes ?? 0),
        currentStreak: Number(r.current_streak ?? 0),
        preferredMode: r.preferred_mode ?? null,
        platforms: r.platforms ?? null,
        suppressedReason: r.suppressed_reason ?? null,
      })),
    };
  });
}

function githubSlug(heading) {
  return heading
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s-]/gu, "")
    .trim()
    .replace(/ /g, "-");
}

function looseSlug(heading) {
  return heading
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

const UNSHIPPED_STATUS_RE =
  /\b(locally|pending|unshipped|draft|not shipped|simulator verified)\b/i;

function parseExperimentsFile(relativePath, kind) {
  const fullPath = path.join(REPO_ROOT, relativePath);
  if (!existsSync(fullPath)) return [];
  const text = readFileSync(fullPath, "utf8");
  const lines = text.split("\n");
  const today = formatDate(new Date());

  // Map both exact GitHub slug and loose slug -> measure-after date inside that section.
  const measureDatesExact = new Map();
  const measureDatesLoose = new Map();
  let curExact = null;
  let curLoose = null;
  for (const line of lines) {
    if (line.startsWith("### ")) {
      const heading = line.slice(4).trim();
      curExact = githubSlug(heading);
      curLoose = looseSlug(heading);
      continue;
    }
    if (curExact && !measureDatesExact.has(curExact)) {
      const m =
        line.match(/measure[- ]after[^0-9]*(20\d{2}-\d{2}-\d{2})/i) ||
        line.match(/evaluate[^0-9]*(20\d{2}-\d{2}-\d{2})/i) ||
        line.match(/checkpoint[^0-9]*(20\d{2}-\d{2}-\d{2})/i) ||
        line.match(/(?:first mature read|verdict)[^0-9]*(20\d{2}-\d{2}-\d{2})/i);
      if (m) {
        measureDatesExact.set(curExact, m[1]);
        measureDatesLoose.set(curLoose, m[1]);
      }
    }
  }

  const active = [];
  for (const line of lines) {
    if (!line.startsWith("| 20")) continue;
    const cells = line.split("|").map((c) => c.trim()).filter(Boolean);
    if (cells.length < 3) continue;
    const [date, rawTitle, status] = cells;
    if (!status.includes("🔄") && !status.includes("⏳")) continue;
    const linkMatch = rawTitle.match(/^\[([^\]]+)\]\(#([^)]+)\)/);
    const title = linkMatch ? linkMatch[1] : rawTitle;
    const anchor = linkMatch ? linkMatch[2] : null;
    const measureAfter =
      (anchor && (measureDatesExact.get(anchor) || measureDatesLoose.get(looseSlug(anchor)))) ||
      measureDatesLoose.get(looseSlug(`${date} ${title}`)) ||
      status.match(/(20\d{2}-\d{2}-\d{2})/)?.[1] ||
      null;
    const unshipped = UNSHIPPED_STATUS_RE.test(status);
    const bucket = unshipped ? "unshipped" : measureAfter && measureAfter <= today ? "due" : "upcoming";
    active.push({ kind, date, title, status, measureAfter, bucket });
  }
  return active;
}

const LIVE_SCORECARD_SPECS = [
  {
    id: "breathing-visualizer-cta",
    title: "/breathing-visualizer In-Place Start CTA",
    path: "/breathing-visualizer",
    shipDate: "2026-12-01",
    checkpointDate: "2026-12-29",
    baselineStartRate: 0.251,
    targetStartRate: 0.35,
    failStartRate: 0.26,
    minViews: 100,
    guardrailEndRate: 0.85,
  },
];

async function fetchExperimentScorecards(token, maturedEndDate) {
  const results = [];
  for (const spec of LIVE_SCORECARD_SPECS) {
    if (!token) {
      results.push({ ...spec, status: "unavailable", reason: "No GA4 token" });
      continue;
    }
    if (maturedEndDate < spec.shipDate) {
      results.push({
        ...spec,
        status: "awaiting_maturity",
        maturedThrough: maturedEndDate,
        views: 0,
        starts: 0,
        ends: 0,
        startRate: null,
        endRate: null,
      });
      continue;
    }
    try {
      const rows = await ga4RunReport(token, {
        dateRanges: [{ startDate: spec.shipDate, endDate: maturedEndDate }],
        dimensions: [{ name: "eventName" }],
        metrics: [{ name: "totalUsers" }],
        dimensionFilter: {
          andGroup: {
            expressions: [
              { filter: { fieldName: "pagePath", stringFilter: { matchType: "EXACT", value: spec.path } } },
              {
                filter: {
                  fieldName: "eventName",
                  inListFilter: {
                    values: ["page_viewed_breathing", "breathing_session_start", "breathing_session_end"],
                  },
                },
              },
            ],
          },
        },
      });
      const counts = { page_viewed_breathing: 0, breathing_session_start: 0, breathing_session_end: 0 };
      for (const r of rows) {
        const ev = r.dimensionValues?.[0]?.value;
        if (ev in counts) counts[ev] += Number(r.metricValues?.[0]?.value ?? 0);
      }
      const views = counts.page_viewed_breathing;
      const starts = counts.breathing_session_start;
      const ends = counts.breathing_session_end;
      const startRate = views > 0 ? starts / views : null;
      const endRate = starts > 0 ? ends / starts : null;
      results.push({
        ...spec,
        status: "ok",
        maturedThrough: maturedEndDate,
        views,
        starts,
        ends,
        startRate,
        endRate,
      });
    } catch (err) {
      results.push({ ...spec, status: "error", reason: err.message });
    }
  }
  return results;
}

export async function collectAnalytics({ days = 28, queryDays = 90 } = {}) {
  const windows = buildWindows(days, queryDays);
  const generatedAt = new Date().toISOString();

  const googleAuth = await getGoogleAccessToken().catch((err) => ({
    token: null,
    reason: err.message,
  }));
  const bingApiKey = readSecretFromEnvOrFile(
    "BING_WEBMASTER_API_KEY",
    "BING_API_KEY_FILE",
    DEFAULT_BING_KEY_FILE,
  );

  const eventFilter = {
    filter: {
      fieldName: "eventName",
      inListFilter: { values: FUNNEL_EVENTS },
    },
  };

  const token = googleAuth.token;

  // Clamp 12-week sparkline to the last completed Saturday <= windows.current.end so the
  // trailing point is always a full 7-day week (never a 1–2 day cliff drop).
  const curEndDate = new Date(`${windows.current.end}T00:00:00Z`);
  const daysBackToSat = (curEndDate.getUTCDay() + 1) % 7;
  const weeklyEndDate = shiftDays(curEndDate, -daysBackToSat);
  const weeklyEnd = formatDate(weeklyEndDate);
  const weeklyStart = formatDate(shiftDays(weeklyEndDate, -83));
  const weeklyEventFilter = {
    filter: {
      fieldName: "eventName",
      inListFilter: {
        values: ["page_viewed_breathing", "breathing_session_start", "conversion_signup_completed"],
      },
    },
  };

  const [
    gscCurRes,
    gscPrevRes,
    gscDailyRes,
    gscQueryRes,
    ga4TotalsCurRes,
    ga4TotalsPrevRes,
    ga4DailyRes,
    ga4ChannelsRes,
    ga4DeviceEventsCurRes,
    ga4SiteEventsPrevRes,
    ga4PageTrafficRes,
    ga4PageEventsRes,
    ga4WeeklyRes,
    bingTrafficRes,
    bingPagesRes,
    youtubeRes,
    neonRes,
    experimentScorecards,
  ] = await Promise.all([
    token
      ? gscQuery(token, {
          startDate: windows.current.start,
          endDate: windows.current.end,
          dimensions: ["page"],
          rowLimit: 5000,
        }).then((data) => ({ ok: true, data })).catch((e) => ({ ok: false, error: e.message }))
      : Promise.resolve({ ok: false, error: googleAuth.reason }),
    token
      ? gscQuery(token, {
          startDate: windows.previous.start,
          endDate: windows.previous.end,
          dimensions: ["page"],
          rowLimit: 5000,
        }).then((data) => ({ ok: true, data })).catch((e) => ({ ok: false, error: e.message }))
      : Promise.resolve({ ok: false, error: googleAuth.reason }),
    token
      ? gscQuery(token, {
          startDate: windows.current.start,
          endDate: windows.current.end,
          dimensions: ["date"],
          rowLimit: 500,
        }).then((data) => ({ ok: true, data })).catch((e) => ({ ok: false, error: e.message }))
      : Promise.resolve({ ok: false, error: googleAuth.reason }),
    token
      ? gscQuery(token, {
          startDate: windows.queryLookback.start,
          endDate: windows.queryLookback.end,
          dimensions: ["page", "query"],
          rowLimit: 25000,
        }).then((data) => ({ ok: true, data })).catch((e) => ({ ok: false, error: e.message }))
      : Promise.resolve({ ok: false, error: googleAuth.reason }),
    token
      ? ga4RunReport(token, {
          dateRanges: [{ startDate: windows.current.start, endDate: windows.current.end }],
          metrics: [{ name: "activeUsers" }, { name: "newUsers" }, { name: "sessions" }, { name: "engagedSessions" }],
        }).then((data) => ({ ok: true, data })).catch((e) => ({ ok: false, error: e.message }))
      : Promise.resolve({ ok: false, error: googleAuth.reason }),
    token
      ? ga4RunReport(token, {
          dateRanges: [{ startDate: windows.previous.start, endDate: windows.previous.end }],
          metrics: [{ name: "activeUsers" }, { name: "newUsers" }, { name: "sessions" }, { name: "engagedSessions" }],
        }).then((data) => ({ ok: true, data })).catch((e) => ({ ok: false, error: e.message }))
      : Promise.resolve({ ok: false, error: googleAuth.reason }),
    token
      ? ga4RunReport(token, {
          dateRanges: [{ startDate: windows.current.start, endDate: windows.current.end }],
          dimensions: [{ name: "date" }],
          metrics: [{ name: "activeUsers" }, { name: "sessions" }],
          orderBys: [{ dimension: { dimensionName: "date" } }],
          limit: 500,
        }).then((data) => ({ ok: true, data })).catch((e) => ({ ok: false, error: e.message }))
      : Promise.resolve({ ok: false, error: googleAuth.reason }),
    token
      ? ga4RunReport(token, {
          dateRanges: [{ startDate: windows.current.start, endDate: windows.current.end }],
          dimensions: [{ name: GA4_AI_CHANNEL_DIM }],
          metrics: [{ name: "activeUsers" }, { name: "sessions" }, { name: "engagedSessions" }],
          limit: 30,
        }).then((data) => ({ ok: true, data })).catch((e) => ({ ok: false, error: e.message }))
      : Promise.resolve({ ok: false, error: googleAuth.reason }),
    token
      ? ga4RunReport(token, {
          dateRanges: [{ startDate: windows.current.start, endDate: windows.current.end }],
          dimensions: [{ name: "deviceCategory" }, { name: "eventName" }],
          metrics: [{ name: "totalUsers" }],
          dimensionFilter: eventFilter,
          limit: 500,
        }).then((data) => ({ ok: true, data })).catch((e) => ({ ok: false, error: e.message }))
      : Promise.resolve({ ok: false, error: googleAuth.reason }),
    token
      ? ga4RunReport(token, {
          dateRanges: [{ startDate: windows.previous.start, endDate: windows.previous.end }],
          dimensions: [{ name: "eventName" }],
          metrics: [{ name: "totalUsers" }],
          dimensionFilter: eventFilter,
          limit: 100,
        }).then((data) => ({ ok: true, data })).catch((e) => ({ ok: false, error: e.message }))
      : Promise.resolve({ ok: false, error: googleAuth.reason }),
    token
      ? ga4RunReport(token, {
          dateRanges: [{ startDate: windows.current.start, endDate: windows.current.end }],
          dimensions: [{ name: "pagePath" }],
          metrics: [{ name: "activeUsers" }, { name: "sessions" }, { name: "engagedSessions" }],
          limit: 2000,
        }).then((data) => ({ ok: true, data })).catch((e) => ({ ok: false, error: e.message }))
      : Promise.resolve({ ok: false, error: googleAuth.reason }),
    token
      ? ga4RunReport(token, {
          dateRanges: [{ startDate: windows.current.start, endDate: windows.current.end }],
          dimensions: [{ name: "pagePath" }, { name: "eventName" }],
          metrics: [{ name: "totalUsers" }],
          dimensionFilter: eventFilter,
          limit: 5000,
        }).then((data) => ({ ok: true, data })).catch((e) => ({ ok: false, error: e.message }))
      : Promise.resolve({ ok: false, error: googleAuth.reason }),
    token
      ? ga4RunReport(token, {
          dateRanges: [{ startDate: weeklyStart, endDate: weeklyEnd }],
          dimensions: [{ name: "yearWeek" }, { name: "eventName" }],
          metrics: [{ name: "totalUsers" }],
          dimensionFilter: weeklyEventFilter,
          limit: 200,
        }).then((data) => ({ ok: true, data })).catch((e) => ({ ok: false, error: e.message }))
      : Promise.resolve({ ok: false, error: googleAuth.reason }),
    bingApiKey
      ? bingQuery(bingApiKey, "GetRankAndTrafficStats")
          .then((data) => ({ ok: true, data }))
          .catch((e) => ({ ok: false, error: e.message }))
      : Promise.resolve({ ok: false, error: "No ~/.config/dbe-bing-api-key found" }),
    bingApiKey
      ? bingQuery(bingApiKey, "GetPageStats")
          .then((data) => ({ ok: true, data }))
          .catch((e) => ({ ok: false, error: e.message }))
      : Promise.resolve({ ok: false, error: "No ~/.config/dbe-bing-api-key found" }),
    fetchYouTubeStats(),
    fetchNeonCohort(windows),
    fetchExperimentScorecards(token, windows.current.end),
  ]);

  const gscCur = gscCurRes.ok ? aggregateGscByPath(gscCurRes.data) : new Map();
  const gscPrev = gscPrevRes.ok ? aggregateGscByPath(gscPrevRes.data) : new Map();
  const gscQueries = gscQueryRes.ok ? groupGscQueriesByPath(gscQueryRes.data) : new Map();
  const gscCurTotal = summarizeGsc(gscCur);
  const gscPrevTotal = summarizeGsc(gscPrev);

  const bingOk = bingTrafficRes.ok && bingPagesRes.ok;
  const bingCurAgg = bingOk
    ? aggregateBingTraffic(bingTrafficRes.data, windows.current.start, windows.current.end)
    : null;
  const bingPrevAgg = bingOk
    ? aggregateBingTraffic(bingTrafficRes.data, windows.previous.start, windows.previous.end)
    : null;
  const bingCurPages = bingOk
    ? aggregateBingPages(bingPagesRes.data, windows.current.start, windows.current.end)
    : new Map();
  const bingPrevPages = bingOk
    ? aggregateBingPages(bingPagesRes.data, windows.previous.start, windows.previous.end)
    : new Map();

  // GA4 totals & funnel by device
  const parseGa4Totals = (rows) => {
    const mv = rows?.[0]?.metricValues ?? [];
    const sessions = Number(mv[2]?.value ?? 0);
    const engagedSessions = Number(mv[3]?.value ?? 0);
    return {
      activeUsers: Number(mv[0]?.value ?? 0),
      newUsers: Number(mv[1]?.value ?? 0),
      sessions,
      engagedSessions,
      engagementRate: sessions > 0 ? engagedSessions / sessions : 0,
    };
  };
  const ga4CurTotal = ga4TotalsCurRes.ok ? parseGa4Totals(ga4TotalsCurRes.data) : null;
  const ga4PrevTotal = ga4TotalsPrevRes.ok ? parseGa4Totals(ga4TotalsPrevRes.data) : null;

  const emptyEvents = () => Object.fromEntries(FUNNEL_EVENTS.map((e) => [e, 0]));
  const funnelByDevice = { all: emptyEvents(), mobile: emptyEvents(), desktop: emptyEvents() };
  if (ga4DeviceEventsCurRes.ok) {
    for (const row of ga4DeviceEventsCurRes.data) {
      const device = (row.dimensionValues[0]?.value ?? "").toLowerCase();
      const eventName = row.dimensionValues[1]?.value;
      const users = Number(row.metricValues[0]?.value ?? 0);
      if (!(eventName in funnelByDevice.all)) continue;
      funnelByDevice.all[eventName] += users;
      if (device === "mobile" || device === "tablet") funnelByDevice.mobile[eventName] += users;
      else funnelByDevice.desktop[eventName] += users;
    }
  }
  const prevEvents = emptyEvents();
  if (ga4SiteEventsPrevRes.ok) {
    for (const row of ga4SiteEventsPrevRes.data) {
      const eventName = row.dimensionValues[0]?.value;
      if (eventName in prevEvents) prevEvents[eventName] = Number(row.metricValues[0]?.value ?? 0);
    }
  }

  const siteStartRate =
    funnelByDevice.all.page_viewed_breathing > 0
      ? funnelByDevice.all.breathing_session_start / funnelByDevice.all.page_viewed_breathing
      : 0;
  const prevStartRate =
    prevEvents.page_viewed_breathing > 0
      ? prevEvents.breathing_session_start / prevEvents.page_viewed_breathing
      : 0;

  // Daily series aligned across GSC, Bing, and GA4
  const dailyMap = new Map();
  const ensureDay = (d) => {
    let item = dailyMap.get(d);
    if (!item) {
      item = { date: d, gscClicks: 0, gscImpr: 0, bingClicks: 0, bingImpr: 0, ga4Users: 0, ga4Sessions: 0 };
      dailyMap.set(d, item);
    }
    return item;
  };
  if (gscDailyRes.ok) {
    for (const row of gscDailyRes.data) {
      const entry = ensureDay(row.keys[0]);
      entry.gscClicks = row.clicks ?? 0;
      entry.gscImpr = row.impressions ?? 0;
    }
  }
  if (bingCurAgg) {
    for (const [d, item] of bingCurAgg.daily.entries()) {
      const entry = ensureDay(d);
      entry.bingClicks = item.clicks;
      entry.bingImpr = item.impressions;
    }
  }
  if (ga4DailyRes.ok) {
    for (const row of ga4DailyRes.data) {
      const raw = row.dimensionValues[0]?.value ?? "";
      const formatted = raw.length === 8 ? `${raw.slice(0, 4)}-${raw.slice(4, 6)}-${raw.slice(6, 8)}` : raw;
      const entry = ensureDay(formatted);
      entry.ga4Users = Number(row.metricValues[0]?.value ?? 0);
      entry.ga4Sessions = Number(row.metricValues[1]?.value ?? 0);
    }
  }
  const dailySeries = [...dailyMap.values()].sort((a, b) => a.date.localeCompare(b.date));

  // Channels (AI consolidated)
  const channels = ga4ChannelsRes.ok
    ? ga4ChannelsRes.data
        .map((row) => {
          const sessions = Number(row.metricValues[1]?.value ?? 0);
          const engaged = Number(row.metricValues[2]?.value ?? 0);
          return {
            channel: row.dimensionValues[0]?.value || "(other)",
            users: Number(row.metricValues[0]?.value ?? 0),
            sessions,
            engagedSessions: engaged,
            engagementRate: sessions > 0 ? engaged / sessions : 0,
          };
        })
        .sort((a, b) => b.sessions - a.sessions)
    : [];

  // 12-week weekly trend for viewed -> start and signups
  const weeklyMap = new Map();
  if (ga4WeeklyRes.ok) {
    for (const row of ga4WeeklyRes.data) {
      const yw = row.dimensionValues[0]?.value;
      const ev = row.dimensionValues[1]?.value;
      if (!yw || !ev) continue;
      let entry = weeklyMap.get(yw);
      if (!entry) {
        entry = { week: yw, views: 0, starts: 0, signups: 0 };
        weeklyMap.set(yw, entry);
      }
      const val = Number(row.metricValues[0]?.value ?? 0);
      if (ev === "page_viewed_breathing") entry.views += val;
      else if (ev === "breathing_session_start") entry.starts += val;
      else if (ev === "conversion_signup_completed") entry.signups += val;
    }
  }
  const weeklyStartDate = shiftDays(weeklyEndDate, -83);
  const weeklyTrend = [...weeklyMap.values()]
    .sort((a, b) => a.week.localeCompare(b.week))
    .slice(-12)
    .map((w, idx, arr) => {
      const offsetWeeks = idx + (12 - arr.length);
      const start = formatDate(shiftDays(weeklyStartDate, offsetWeeks * 7));
      const end = formatDate(shiftDays(weeklyStartDate, offsetWeeks * 7 + 6));
      return {
        ...w,
        startDate: start,
        endDate: end,
        startRate: w.views > 0 ? w.starts / w.views : null,
      };
    });

  // Per-page GA4
  const ga4Pages = new Map();
  const ensureGa4Page = (rawPath) => {
    const p = normalizePath(rawPath);
    let entry = ga4Pages.get(p);
    if (!entry) {
      entry = { path: p, activeUsers: 0, sessions: 0, engagedSessions: 0, events: emptyEvents() };
      ga4Pages.set(p, entry);
    }
    return entry;
  };
  if (ga4PageTrafficRes.ok) {
    for (const row of ga4PageTrafficRes.data) {
      const entry = ensureGa4Page(row.dimensionValues[0]?.value);
      entry.activeUsers += Number(row.metricValues[0]?.value ?? 0);
      entry.sessions += Number(row.metricValues[1]?.value ?? 0);
      entry.engagedSessions += Number(row.metricValues[2]?.value ?? 0);
    }
  }
  if (ga4PageEventsRes.ok) {
    for (const row of ga4PageEventsRes.data) {
      const entry = ensureGa4Page(row.dimensionValues[0]?.value);
      const ev = row.dimensionValues[1]?.value;
      if (ev in entry.events) entry.events[ev] += Number(row.metricValues[0]?.value ?? 0);
    }
  }

  // Joined pages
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
    const ga4 = ga4Pages.get(p) ?? { activeUsers: 0, sessions: 0, engagedSessions: 0, events: emptyEvents() };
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
        views,
        starts,
        ends: ga4.events.breathing_session_end,
        signups: ga4.events.conversion_signup_completed,
        startRate,
      },
      topQueries: (gscQueries.get(p) ?? []).slice(0, 5),
    };
  });

  // Locale summary (all configured locales)
  const allLocales = ["en", ...LOCALE_PREFIXES];
  const localeSummary = allLocales.map((loc) => {
    const subset = pages.filter((p) => p.locale === loc);
    let clicks = 0;
    let prevClicks = 0;
    let impressions = 0;
    let weightedPos = 0;
    let bingClicks = 0;
    let views = 0;
    let starts = 0;
    for (const p of subset) {
      clicks += p.gsc.clicks;
      prevClicks += p.gscPrev.clicks;
      impressions += p.gsc.impressions;
      weightedPos += p.gsc.position * p.gsc.impressions;
      bingClicks += p.bing.clicks;
      views += p.ga4.views;
      starts += p.ga4.starts;
    }
    return {
      locale: loc,
      clicks,
      prevClicks,
      clickDelta: clicks - prevClicks,
      impressions,
      ctr: impressions > 0 ? clicks / impressions : 0,
      position: impressions > 0 ? weightedPos / impressions : 0,
      bingClicks,
      views,
      starts,
      startRate: views > 0 ? starts / views : null,
    };
  });

  // Opportunities buckets
  const strikingDistance = pages
    .filter((p) => p.gsc.impressions >= 40 && p.gsc.position >= 3.5 && p.gsc.position <= 20)
    .map((p) => {
      const targetCtr = Math.max(expectedCtrForPosition(Math.max(3, p.gsc.position - 3)), p.gsc.ctr + 0.02);
      return { ...p, upsideClicks: Math.max(0, p.gsc.impressions * (targetCtr - p.gsc.ctr)) };
    })
    .sort((a, b) => b.upsideClicks - a.upsideClicks)
    .slice(0, 20);

  const lowStartUx = pages
    .filter((p) => p.ga4.views >= 10 && p.ga4.startRate !== null && p.ga4.startRate < siteStartRate)
    .map((p) => ({
      ...p,
      missedStarts: Math.round(p.ga4.views * (siteStartRate - p.ga4.startRate)),
    }))
    .sort((a, b) => b.missedStarts - a.missedStarts)
    .slice(0, 20);

  const byBaseRoute = new Map();
  for (const p of pages) {
    if (!byBaseRoute.has(p.baseRoute)) byBaseRoute.set(p.baseRoute, new Map());
    byBaseRoute.get(p.baseRoute).set(p.locale, p);
  }
  const establishedLocales = new Set(["en", "es", "pt", "fr", "de", "ja"]);
  const localeMatrix = [];
  const localeGaps = [];
  for (const [baseRoute, localeMap] of byBaseRoute.entries()) {
    const entries = [...localeMap.values()];
    const totalClicks = entries.reduce((sum, item) => sum + item.gsc.clicks, 0);
    if (totalClicks < 5) continue;
    const byLocale = Object.fromEntries(
      allLocales.map((loc) => {
        const item = localeMap.get(loc);
        return [
          loc,
          item
            ? { clicks: item.gsc.clicks, impressions: item.gsc.impressions, position: item.gsc.position }
            : { clicks: 0, impressions: 0, position: 0 },
        ];
      }),
    );
    const strongLocales = allLocales.filter((loc) => {
      if (!establishedLocales.has(loc)) return false;
      const cell = byLocale[loc];
      return cell && (cell.clicks >= 5 || (cell.impressions >= 20 && cell.position > 0 && cell.position <= 6));
    });
    const missingLocales = allLocales.filter((loc) => {
      const cell = byLocale[loc];
      return cell && cell.clicks === 0 && cell.impressions === 0;
    });
    if (strongLocales.length >= 2 && missingLocales.length > 0) {
      localeGaps.push({
        baseRoute,
        totalClicks,
        strongLocales,
        missingLocales,
      });
    }
    localeMatrix.push({
      baseRoute,
      totalClicks,
      strongLocales,
      missingLocales,
      byLocale,
    });
  }
  localeMatrix.sort((a, b) => b.totalClicks - a.totalClicks);
  localeGaps.sort((a, b) => b.totalClicks - a.totalClicks);

  const bingTopPages = bingOk
    ? [...pages]
        .filter((p) => p.bing.impressions >= 20 || p.bing.clicks >= 3)
        .sort((a, b) => b.bing.clicks - a.bing.clicks || b.bing.impressions - a.bing.impressions)
        .slice(0, 20)
    : [];

  const risers = [...pages]
    .filter((p) => p.clickDelta > 0)
    .sort((a, b) => b.clickDelta - a.clickDelta || b.impressionDelta - a.impressionDelta)
    .slice(0, 12);
  const fallers = [...pages]
    .filter((p) => p.clickDelta < 0)
    .sort((a, b) => a.clickDelta - b.clickDelta || a.impressionDelta - b.impressionDelta)
    .slice(0, 12);

  const experiments = [
    ...parseExperimentsFile("docs/SEO-EXPERIMENTS.md", "SEO"),
    ...parseExperimentsFile("docs/PRODUCT-EXPERIMENTS.md", "Product"),
  ].sort((a, b) => (a.measureAfter ?? "9999").localeCompare(b.measureAfter ?? "9999"));

  const sources = {
    gsc: gscCurRes.ok ? { status: "ok" } : { status: "error", reason: gscCurRes.error },
    bing: bingOk
      ? { status: "ok" }
      : {
          status: bingApiKey ? "error" : "unavailable",
          reason: bingTrafficRes.error || bingPagesRes.error,
        },
    ga4: ga4TotalsCurRes.ok ? { status: "ok" } : { status: "error", reason: ga4TotalsCurRes.error },
    youtube: {
      status: youtubeRes.status,
      reason: youtubeRes.reason ?? null,
    },
    neon: {
      status: neonRes.status,
      reason: neonRes.reason ?? null,
    },
  };

  return {
    generatedAt,
    windows,
    locales: allLocales,
    sources,
    topline: {
      gsc: { current: gscCurTotal, previous: gscPrevTotal },
      bing: bingOk
        ? {
            current: { clicks: bingCurAgg.clicks, impressions: bingCurAgg.impressions, ctr: bingCurAgg.ctr },
            previous: { clicks: bingPrevAgg.clicks, impressions: bingPrevAgg.impressions, ctr: bingPrevAgg.ctr },
          }
        : null,
      ga4: {
        current: ga4CurTotal,
        previous: ga4PrevTotal,
        siteStartRate,
        prevStartRate,
        aiAssistantSessions:
          channels.find((c) => /ai\s+assistant/i.test(c.channel))?.sessions ?? 0,
      },
    },
    dailySeries,
    weeklyTrend,
    channels,
    funnel: {
      byDevice: funnelByDevice,
      previousAll: prevEvents,
    },
    localeSummary,
    opportunities: {
      strikingDistance,
      lowStartUx,
      localeMatrix: localeMatrix.slice(0, 20),
      localeGaps: localeGaps.slice(0, 6),
      bingTopPages,
      risers,
      fallers,
    },
    youtube: youtubeRes,
    neon: neonRes,
    experiments,
    experimentScorecards,
  };
}

const APPLE_UI_MAX_TERRITORIES = 8;

export function summarizeAppleObserved(apple, { maxTerritories = APPLE_UI_MAX_TERRITORIES } = {}) {
  if (!apple || typeof apple !== "object") {
    return {
      hasObservedData: false,
      observedDays: 0,
      requestedDays: 0,
      downloadsObservedDays: 0,
      downloadsRequestedDays: 0,
      discoveryObservedDays: 0,
      discoveryRequestedDays: 0,
      territories: [],
      totalTerritoryCount: 0,
    };
  }
  const dl = apple.downloads ?? {};
  const disc = apple.discovery ?? {};
  const dlMetrics = dl.metrics ?? {};
  const discMetrics = disc.metrics ?? {
    impressions: disc.events?.Impression,
    pageViews: disc.events?.["Page view"],
    taps: disc.events?.Tap,
  };

  const downloadsObservedDays = dl.observedDays ?? dl.ingestion?.coverage?.observedDays ?? 0;
  const downloadsRequestedDays = dl.requestedDays ?? dl.ingestion?.coverage?.requestedDays ?? 0;
  const discoveryObservedDays = disc.observedDays ?? disc.coverage?.observedDays ?? 0;
  const discoveryRequestedDays = disc.requestedDays ?? disc.coverage?.requestedDays ?? 0;

  const byTerritory = new Map();
  const ensure = (territory) => {
    let entry = byTerritory.get(territory);
    if (!entry) {
      entry = {
        territory,
        firstTimeDownloads: null,
        redownloads: null,
        totalDownloads: null,
        impressions: null,
        pageViews: null,
        taps: null,
      };
      byTerritory.set(territory, entry);
    }
    return entry;
  };

  for (const row of dl.territories ?? []) {
    const entry = ensure(row.territory);
    entry.firstTimeDownloads = row.firstTimeDownloads ?? null;
    entry.redownloads = row.redownloads ?? null;
    entry.totalDownloads = row.totalDownloads ?? null;
  }
  for (const row of disc.territories ?? []) {
    const entry = ensure(row.territory);
    entry.impressions = row.impressions ?? null;
    entry.pageViews = row.pageViews ?? null;
    entry.taps = row.taps ?? null;
  }

  const allTerritories = [...byTerritory.values()].sort(
    (left, right) =>
      (right.totalDownloads ?? right.firstTimeDownloads ?? 0) -
        (left.totalDownloads ?? left.firstTimeDownloads ?? 0) ||
      (right.impressions ?? 0) - (left.impressions ?? 0) ||
      (right.pageViews ?? 0) - (left.pageViews ?? 0) ||
      left.territory.localeCompare(right.territory),
  );

  const metricCandidates = [
    dlMetrics.firstTimeDownloads,
    dlMetrics.redownloads,
    dlMetrics.totalDownloads,
    discMetrics.impressions,
    discMetrics.pageViews,
    discMetrics.taps,
  ];
  const hasObservedMetric = metricCandidates.some(
    (m) => m && (m.value != null || m.observedValue != null),
  );
  const hasObservedData =
    hasObservedMetric ||
    (dl.ingestion?.rowCount ?? 0) > 0 ||
    (disc.rowCount ?? 0) > 0 ||
    allTerritories.length > 0;

  const observedDays =
    downloadsObservedDays > 0 ? downloadsObservedDays : discoveryObservedDays;
  const requestedDays =
    downloadsRequestedDays > 0 ? downloadsRequestedDays : discoveryRequestedDays;

  return {
    hasObservedData,
    observedDays,
    requestedDays,
    downloadsObservedDays,
    downloadsRequestedDays,
    discoveryObservedDays,
    discoveryRequestedDays,
    territories: allTerritories.slice(0, maxTerritories),
    totalTerritoryCount: allTerritories.length,
  };
}

export async function collectApple({ days = 28 } = {}) {
  const windows = buildWindows(days, 90);
  const rawApple = await readApple({
    appleAppId: APPLE_APP_ID,
    startDate: windows.current.start,
    endDate: windows.current.end,
    appleRequestId: null,
    appleReportName: null,
  }).catch((e) => ({ provider: "apple", status: "error", reason: e.message }));
  const apple =
    rawApple && typeof rawApple === "object"
      ? { ...rawApple, observed: summarizeAppleObserved(rawApple) }
      : rawApple;
  return { generatedAt: new Date().toISOString(), windows, apple };
}

export async function collectPageDetail({ pagePath, days = 28, queryDays = 90 }) {
  const normalized = normalizePath(pagePath);
  const windows = buildWindows(days, queryDays);
  const googleAuth = await getGoogleAccessToken().catch(() => ({ token: null }));
  const bingApiKey = readSecretFromEnvOrFile(
    "BING_WEBMASTER_API_KEY",
    "BING_API_KEY_FILE",
    DEFAULT_BING_KEY_FILE,
  );
  const fullUrl =
    normalized === "/"
      ? BING_SITE_URL
      : `${BING_SITE_URL.replace(/\/$/, "")}${normalized}`;

  const pageFilter = [
    {
      filters: [
        {
          dimension: "page",
          operator: "equals",
          expression: normalized === "/" ? BING_SITE_URL : fullUrl,
        },
      ],
    },
  ];

  const [gscQueriesRes, gscCurPageRes, gscPrevPageRes, ga4PageEvRes, bingQueriesRes] = await Promise.all([
    googleAuth.token
      ? gscQuery(googleAuth.token, {
          startDate: windows.queryLookback.start,
          endDate: windows.queryLookback.end,
          dimensions: ["query"],
          dimensionFilterGroups: pageFilter,
          rowLimit: 25,
        }).catch(() => [])
      : Promise.resolve([]),
    googleAuth.token
      ? gscQuery(googleAuth.token, {
          startDate: windows.current.start,
          endDate: windows.current.end,
          dimensions: ["page"],
          dimensionFilterGroups: pageFilter,
          rowLimit: 5,
        }).catch(() => [])
      : Promise.resolve([]),
    googleAuth.token
      ? gscQuery(googleAuth.token, {
          startDate: windows.previous.start,
          endDate: windows.previous.end,
          dimensions: ["page"],
          dimensionFilterGroups: pageFilter,
          rowLimit: 5,
        }).catch(() => [])
      : Promise.resolve([]),
    googleAuth.token
      ? ga4RunReport(googleAuth.token, {
          dateRanges: [{ startDate: windows.current.start, endDate: windows.current.end }],
          dimensions: [{ name: "eventName" }],
          metrics: [{ name: "totalUsers" }],
          dimensionFilter: {
            andGroup: {
              expressions: [
                { filter: { fieldName: "pagePath", stringFilter: { matchType: "EXACT", value: normalized } } },
                {
                  filter: {
                    fieldName: "eventName",
                    inListFilter: {
                      values: ["page_viewed_breathing", "breathing_session_start", "breathing_session_end"],
                    },
                  },
                },
              ],
            },
          },
        }).catch(() => [])
      : Promise.resolve([]),
    bingApiKey
      ? bingQuery(bingApiKey, "GetPageQueryStats", { page: fullUrl }).catch(() => [])
      : Promise.resolve([]),
  ]);

  const sumGsc = (rows) => {
    let clicks = 0;
    let impressions = 0;
    let wPos = 0;
    for (const r of rows ?? []) {
      const imp = r.impressions ?? 0;
      clicks += r.clicks ?? 0;
      impressions += imp;
      wPos += (r.position ?? 0) * imp;
    }
    return {
      clicks,
      impressions,
      ctr: impressions > 0 ? clicks / impressions : 0,
      position: impressions > 0 ? wPos / impressions : 0,
    };
  };
  const gscCur = sumGsc(gscCurPageRes);
  const gscPrev = sumGsc(gscPrevPageRes);

  const evCounts = { page_viewed_breathing: 0, breathing_session_start: 0, breathing_session_end: 0 };
  for (const r of ga4PageEvRes ?? []) {
    const ev = r.dimensionValues?.[0]?.value;
    if (ev in evCounts) evCounts[ev] += Number(r.metricValues?.[0]?.value ?? 0);
  }
  const views = evCounts.page_viewed_breathing;
  const starts = evCounts.breathing_session_start;
  const ends = evCounts.breathing_session_end;

  const gscQueries = gscQueriesRes
    .filter((r) => !/^site:/i.test(String(r.keys?.[0] ?? "").trim()))
    .map((r) => ({
      query: r.keys[0],
      clicks: r.clicks ?? 0,
      impressions: r.impressions ?? 0,
      ctr: r.ctr ?? 0,
      position: r.position ?? 0,
    }))
    .sort((a, b) => b.impressions - a.impressions || b.clicks - a.clicks)
    .slice(0, 20);

  const bingQueries = aggregateBingQueries(
    bingQueriesRes,
    windows.queryLookback.start,
    windows.queryLookback.end,
  ).slice(0, 20);

  return {
    path: normalized,
    windows,
    summary: {
      gsc: gscCur,
      gscPrev,
      ga4: {
        views,
        starts,
        ends,
        startRate: views > 0 ? starts / views : null,
        completionRate: starts > 0 ? ends / starts : null,
      },
    },
    gscQueries,
    bingQueries,
  };
}
