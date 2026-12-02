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
const GA4_PROPERTY_ID = "527524722";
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

async function getGoogleAccessToken() {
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
  if (!res.ok) throw new Error(`GA4 runReport failed (${res.status})`);
  return (await res.json()).rows ?? [];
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

async function fetchYouTubeStats(days = 28) {
  const apiKey = readSecretFromEnvOrFile("YOUTUBE_API_KEY", "YOUTUBE_API_KEY_FILE", DEFAULT_YOUTUBE_KEY_FILE);
  if (!apiKey) {
    return { status: "unavailable", reason: "No ~/.config/dbe-youtube-api-key found" };
  }
  try {
    const chUrl = `https://www.googleapis.com/youtube/v3/channels?part=statistics,contentDetails&id=${YOUTUBE_CHANNEL_ID}&key=${encodeURIComponent(apiKey)}`;
    const chRes = await fetch(chUrl, { signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS) });
    if (!chRes.ok) throw new Error(`YouTube channels HTTP ${chRes.status}`);
    const chJson = await chRes.json();
    const channel = chJson.items?.[0];
    if (!channel) return { status: "error", reason: "Channel not found" };

    const stats = channel.statistics ?? {};
    const uploadsId = channel.contentDetails?.relatedPlaylists?.uploads;
    const cutoffIso = formatDate(shiftDays(new Date(), -days));
    let recentVideos = [];
    if (uploadsId) {
      const plUrl = `https://www.googleapis.com/youtube/v3/playlistItems?part=contentDetails&playlistId=${encodeURIComponent(uploadsId)}&maxResults=25&key=${encodeURIComponent(apiKey)}`;
      const plRes = await fetch(plUrl, { signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS) });
      if (plRes.ok) {
        const plJson = await plRes.json();
        const ids = (plJson.items ?? [])
          .map((item) => item.contentDetails?.videoId)
          .filter(Boolean);
        if (ids.length) {
          const vidUrl = `https://www.googleapis.com/youtube/v3/videos?part=snippet,statistics&id=${encodeURIComponent(ids.join(","))}&key=${encodeURIComponent(apiKey)}`;
          const vidRes = await fetch(vidUrl, { signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS) });
          if (vidRes.ok) {
            const vidJson = await vidRes.json();
            recentVideos = (vidJson.items ?? []).map((v) => {
              const publishedAt = (v.snippet?.publishedAt ?? "").slice(0, 10);
              return {
                id: v.id,
                title: v.snippet?.title ?? "",
                publishedAt,
                inWindow: Boolean(publishedAt && publishedAt >= cutoffIso),
                views: Number(v.statistics?.viewCount ?? 0),
                likes: Number(v.statistics?.likeCount ?? 0),
              };
            });
          }
        }
      }
    }
    const videosInWindow = recentVideos.filter((v) => v.inWindow);
    const publishedInWindowViews = videosInWindow.reduce((sum, v) => sum + v.views, 0);
    const topRecentVideos = [...recentVideos].sort((a, b) => b.views - a.views).slice(0, 6);
    const windowVideos = [...videosInWindow].sort((a, b) => b.views - a.views).slice(0, 6);
    return {
      status: "ok",
      days,
      isAllTimeTotals: true,
      subscribers: Number(stats.subscriberCount ?? 0),
      totalViews: Number(stats.viewCount ?? 0),
      videoCount: Number(stats.videoCount ?? 0),
      publishedInWindowCount: videosInWindow.length,
      publishedInWindowViews,
      windowVideos,
      topRecentVideos,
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

async function fetchNeonCohort(days = 28) {
  return withReadonlyNeonClient(async (client, role) => {
    const prevDays = days * 2;
    const headline = await client.query(
      `
      WITH us AS (
        SELECT "userId", MAX("updatedAt") AS last_session_at, MIN("createdAt") AS first_login
        FROM session
        GROUP BY "userId"
      ),
      uad AS (
        SELECT
          user_id,
          MAX(day) AS last_active_day,
          BOOL_OR(day >= (CURRENT_DATE - ($1::int - 1))) AS active_cur_day,
          BOOL_OR(day >= (CURRENT_DATE - ($2::int - 1)) AND day < (CURRENT_DATE - ($1::int - 1))) AS active_prev_day
        FROM user_active_days
        GROUP BY user_id
      ),
      se AS (
        SELECT
          user_id,
          COUNT(*) FILTER (WHERE started_at >= now() - ($1::int * interval '1 day'))::int AS sessions_in_window,
          COALESCE(SUM(seconds) FILTER (WHERE started_at >= now() - ($1::int * interval '1 day')), 0)::int AS seconds_in_window,
          MAX(started_at) AS last_event_at
        FROM session_events
        WHERE user_id IS NOT NULL
        GROUP BY user_id
      ),
      enriched AS (
        SELECT
          u.id,
          u."createdAt" AS created_at,
          us."userId" IS NOT NULL AS has_session,
          GREATEST(us.last_session_at, st.updated_at, se.last_event_at) AS last_active_at,
          (us.last_session_at::date > u."createdAt"::date OR uad.last_active_day > u."createdAt"::date) AS returned_after_day1,
          COALESCE(st.total_minutes, 0) AS total_minutes,
          COALESCE(st.sessions_completed, 0) AS sessions_completed,
          COALESCE(se.sessions_in_window, 0) AS sessions_in_window,
          COALESCE(se.seconds_in_window, 0) AS seconds_in_window,
          (
            COALESCE(uad.active_cur_day, false)
            OR GREATEST(us.last_session_at, st.updated_at, se.last_event_at) >= now() - ($1::int * interval '1 day')
          ) AS active_in_window,
          (
            COALESCE(uad.active_prev_day, false)
            OR (
              GREATEST(us.last_session_at, st.updated_at, se.last_event_at) >= now() - ($2::int * interval '1 day')
              AND GREATEST(us.last_session_at, st.updated_at, se.last_event_at) < now() - ($1::int * interval '1 day')
            )
          ) AS active_prev_window
        FROM "user" u
        LEFT JOIN us ON us."userId" = u.id
        LEFT JOIN uad ON uad.user_id = u.id
        LEFT JOIN user_stats st ON st.user_id = u.id
        LEFT JOIN se ON se.user_id = u.id
      )
      SELECT
        COUNT(*)::int AS total_users,
        COUNT(*) FILTER (WHERE created_at >= now() - ($1::int * interval '1 day'))::int AS signed_up_in_window,
        COUNT(*) FILTER (WHERE created_at >= now() - ($2::int * interval '1 day') AND created_at < now() - ($1::int * interval '1 day'))::int AS signed_up_prev_window,
        COUNT(*) FILTER (WHERE active_in_window)::int AS active_in_window,
        COUNT(*) FILTER (WHERE active_prev_window)::int AS active_prev_window,
        COUNT(*) FILTER (WHERE created_at >= now() - ($1::int * interval '1 day') AND returned_after_day1)::int AS cohort_returned_after_day1,
        COUNT(*) FILTER (WHERE created_at >= now() - ($1::int * interval '1 day') AND total_minutes > 0)::int AS cohort_engaged_any_min,
        COUNT(*) FILTER (WHERE created_at >= now() - ($1::int * interval '1 day') AND sessions_completed > 0)::int AS cohort_completed_session,
        COALESCE(SUM(sessions_in_window), 0)::int AS sessions_in_window,
        ROUND(COALESCE(SUM(seconds_in_window), 0) / 60.0)::int AS minutes_in_window,
        COUNT(*) FILTER (WHERE NOT has_session)::int AS total_no_session_failed,
        COUNT(*) FILTER (WHERE returned_after_day1)::int AS total_returned_after_day1,
        COUNT(*) FILTER (WHERE total_minutes > 0)::int AS total_engaged_any_min,
        COUNT(*) FILTER (WHERE total_minutes >= 30)::int AS total_engaged_30plus_min,
        COUNT(*) FILTER (WHERE sessions_completed > 0)::int AS total_has_completed_session
      FROM enriched
    `,
      [days, prevDays],
    );
    const providers = await client.query(
      `
      WITH acc AS (
        SELECT "userId", string_agg(DISTINCT "providerId", ', ' ORDER BY "providerId") AS provider
        FROM account
        GROUP BY "userId"
      )
      SELECT
        COALESCE(acc.provider, 'magic-link') AS provider,
        COUNT(*) FILTER (WHERE u."createdAt" >= now() - ($1::int * interval '1 day'))::int AS in_window,
        COUNT(*)::int AS total
      FROM "user" u
      LEFT JOIN acc ON acc."userId" = u.id
      GROUP BY 1
      ORDER BY in_window DESC, total DESC
    `,
      [days],
    );
    return {
      status: "ok",
      role,
      days,
      headline: headline.rows[0] ?? null,
      providers: providers.rows ?? [],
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

function parseExperimentsFile(relativePath, kind) {
  const fullPath = path.join(REPO_ROOT, relativePath);
  if (!existsSync(fullPath)) return [];
  const text = readFileSync(fullPath, "utf8");
  const lines = text.split("\n");

  // Map heading slug -> measure-after date found inside that section.
  const measureDates = new Map();
  let currentSlug = null;
  for (const line of lines) {
    if (line.startsWith("### ")) {
      currentSlug = line
        .slice(4)
        .toLowerCase()
        .replace(/[^a-z0-9\s-]/g, "")
        .trim()
        .replace(/\s+/g, "-");
      continue;
    }
    if (currentSlug && !measureDates.has(currentSlug)) {
      const m = line.match(/measure[- ]after[^0-9]*(20\d{2}-\d{2}-\d{2})/i) ||
        line.match(/evaluate[^0-9]*(20\d{2}-\d{2}-\d{2})/i) ||
        line.match(/checkpoint[^0-9]*(20\d{2}-\d{2}-\d{2})/i);
      if (m) measureDates.set(currentSlug, m[1]);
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
      (anchor && measureDates.get(anchor)) ||
      status.match(/(20\d{2}-\d{2}-\d{2})/)?.[1] ||
      null;
    active.push({ kind, date, title, status, measureAfter });
  }
  return active;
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

  const [
    gscCurRes,
    gscPrevRes,
    gscDailyRes,
    gscCountriesRes,
    gscQueryRes,
    ga4TotalsCurRes,
    ga4TotalsPrevRes,
    ga4DailyRes,
    ga4ChannelsRes,
    ga4DeviceEventsCurRes,
    ga4SiteEventsPrevRes,
    ga4PageTrafficRes,
    ga4PageEventsRes,
    bingTrafficRes,
    bingPagesRes,
    youtubeRes,
    neonRes,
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
          startDate: windows.current.start,
          endDate: windows.current.end,
          dimensions: ["country"],
          rowLimit: 25,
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
    fetchYouTubeStats(days),
    fetchNeonCohort(days),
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

  // Countries (GSC)
  const countries = gscCountriesRes.ok
    ? gscCountriesRes.data
        .map((row) => ({
          country: (row.keys[0] ?? "").toUpperCase(),
          clicks: row.clicks ?? 0,
          impressions: row.impressions ?? 0,
          ctr: row.ctr ?? 0,
          position: row.position ?? 0,
        }))
        .sort((a, b) => b.clicks - a.clicks || b.impressions - a.impressions)
        .slice(0, 15)
    : [];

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
  const localeMatrix = [];
  for (const [baseRoute, localeMap] of byBaseRoute.entries()) {
    const entries = [...localeMap.values()];
    const totalClicks = entries.reduce((sum, item) => sum + item.gsc.clicks, 0);
    if (totalClicks < 5) continue;
    localeMatrix.push({
      baseRoute,
      totalClicks,
      byLocale: Object.fromEntries(
        allLocales.map((loc) => {
          const item = localeMap.get(loc);
          return [
            loc,
            item
              ? { clicks: item.gsc.clicks, impressions: item.gsc.impressions, position: item.gsc.position }
              : { clicks: 0, impressions: 0, position: 0 },
          ];
        }),
      ),
    });
  }
  localeMatrix.sort((a, b) => b.totalClicks - a.totalClicks);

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
    channels,
    countries,
    funnel: {
      byDevice: funnelByDevice,
      previousAll: prevEvents,
    },
    localeSummary,
    opportunities: {
      strikingDistance,
      lowStartUx,
      localeMatrix: localeMatrix.slice(0, 20),
      bingTopPages,
      risers,
      fallers,
    },
    youtube: youtubeRes,
    neon: neonRes,
    experiments,
  };
}

export async function collectApple({ days = 28 } = {}) {
  const windows = buildWindows(days, 90);
  const apple = await readApple({
    appleAppId: APPLE_APP_ID,
    startDate: windows.current.start,
    endDate: windows.current.end,
    appleRequestId: null,
    appleReportName: null,
  }).catch((e) => ({ provider: "apple", status: "error", reason: e.message }));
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

  const [gscQueriesRes, bingQueriesRes] = await Promise.all([
    googleAuth.token
      ? gscQuery(googleAuth.token, {
          startDate: windows.queryLookback.start,
          endDate: windows.queryLookback.end,
          dimensions: ["query"],
          dimensionFilterGroups: [
            {
              filters: [
                {
                  dimension: "page",
                  operator: "equals",
                  expression: normalized === "/" ? BING_SITE_URL : fullUrl,
                },
              ],
            },
          ],
          rowLimit: 25,
        }).catch(() => [])
      : Promise.resolve([]),
    bingApiKey
      ? bingQuery(bingApiKey, "GetPageQueryStats", { page: fullUrl }).catch(() => [])
      : Promise.resolve([]),
  ]);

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
    gscQueries,
    bingQueries,
  };
}
