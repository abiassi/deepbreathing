#!/usr/bin/env node
/**
 * Unified read-only growth health digest & opportunity brief for deepbreathingexercises.com.
 *
 * Reuses collectAnalytics() and readApple() from the local analytics dashboard so weekly
 * scheduled reviews and the local UI (http://127.0.0.1:3333) share one source of truth.
 *
 * Usage:
 *   pnpm analytics:digest
 *   node scripts/analytics-ui/digest.mjs --format json
 *   node scripts/analytics-ui/digest.mjs --format markdown --no-apple
 */
import { pathToFileURL } from "node:url";
import { collectAnalytics, ga4RunReport, getGoogleAccessToken } from "./collect.mjs";
import { readApple } from "../appstore/apple-reports.mjs";

const GA4_PROPERTY_ID = "527524722";
const APPLE_APP_ID = "6786431781";
const PROD_DOMAIN = "deepbreathingexercises.com";
const PROD_ORIGIN = `https://${PROD_DOMAIN}`;
const ORIGIN_HOST = `https://origin.${PROD_DOMAIN}`;
const EXPECTED_CAMPAIGN_QUERY = "pt=129077591&ct=dbe_website&mt=8";
const DASHBOARD_URL = "http://127.0.0.1:3333";
const REQUEST_TIMEOUT_MS = 20_000;

const PROD_HOST_FILTER = {
  filter: {
    fieldName: "hostName",
    inListFilter: { values: ["deepbreathingexercises.com", "www.deepbreathingexercises.com"] },
  },
};

const CORE_EVENTS = [
  "page_viewed_breathing",
  "breathing_session_start",
  "breathing_session_end",
  "conversion_prompt_shown",
  "conversion_signup_completed",
  "app_store_promotion_view",
  "app_store_click",
];

function formatDate(date) {
  return date.toISOString().slice(0, 10);
}

function shiftDays(date, delta) {
  const copy = new Date(date.getTime());
  copy.setUTCDate(copy.getUTCDate() + delta);
  return copy;
}

function buildApple7dWindows() {
  const nowUtc = new Date();
  const todayUtc = new Date(
    Date.UTC(nowUtc.getUTCFullYear(), nowUtc.getUTCMonth(), nowUtc.getUTCDate()),
  );
  // Apple Discovery & Engagement matures within 3 full days; clamp to today - 4 so both
  // Downloads and Discovery Standard are complete before the current day's processing finishes.
  const curEnd = shiftDays(todayUtc, -4);
  const curStart = shiftDays(curEnd, -6);
  const prevEnd = shiftDays(curStart, -1);
  const prevStart = shiftDays(prevEnd, -6);
  return {
    current: { start: formatDate(curStart), end: formatDate(curEnd) },
    previous: { start: formatDate(prevStart), end: formatDate(prevEnd) },
  };
}

function pct(num, den) {
  if (!den || den <= 0) return null;
  return num / den;
}

function fmtPct(v, digits = 1) {
  return v == null || !Number.isFinite(v) ? "—" : `${(v * 100).toFixed(digits)}%`;
}

function fmtRelDelta(cur, prev) {
  if (cur == null || prev == null || prev === 0) return "—";
  const d = ((cur - prev) / Math.abs(prev)) * 100;
  return `${d >= 0 ? "+" : ""}${d.toFixed(1)}%`;
}

function fmtInt(v) {
  return v == null || !Number.isFinite(v) ? "—" : Math.round(v).toLocaleString("en-US");
}

function wilson95(k, n) {
  if (!n || n <= 0) return null;
  const z = 1.959963984540054;
  const p = k / n;
  const denom = 1 + (z * z) / n;
  const center = (p + (z * z) / (2 * n)) / denom;
  const half = (z * Math.sqrt((p * (1 - p) + (z * z) / (4 * n)) / n)) / denom;
  return { low: Math.max(0, center - half), high: Math.min(1, center + half) };
}

function intervalsOverlap(a, b) {
  if (!a || !b) return true;
  return a.low <= b.high && b.low <= a.high;
}

export async function collectProdSmoke() {
  const cb = `${Date.now()}${Math.floor(Math.random() * 1000)}`;
  const probe = async (url, { expectBody, checkHtml = false } = {}) => {
    const started = Date.now();
    try {
      const res = await fetch(`${url}?cb=${cb}`, {
        signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
        headers: { "cache-control": "no-cache" },
      });
      const text = await res.text();
      const elapsedMs = Date.now() - started;
      const hsts = res.headers.get("strict-transport-security");
      const okStatus = res.status === 200;
      const okBody = expectBody == null ? true : text.trim() === expectBody;
      const hasCampaignLink = checkHtml
        ? text.includes(EXPECTED_CAMPAIGN_QUERY) ||
          text.includes(EXPECTED_CAMPAIGN_QUERY.replaceAll("&", "&amp;"))
        : null;
      return {
        url,
        status: res.status,
        elapsedMs,
        ok: okStatus && okBody && (checkHtml ? Boolean(hasCampaignLink) : true),
        hsts: Boolean(hsts),
        hasCampaignLink,
        bodyBytes: Buffer.byteLength(text, "utf8"),
      };
    } catch (err) {
      return {
        url,
        status: 0,
        elapsedMs: Date.now() - started,
        ok: false,
        error: err?.message || "fetch_failed",
      };
    }
  };

  const [home, breathingApp, apexAuth, originAuth] = await Promise.all([
    probe(`${PROD_ORIGIN}/`, { checkHtml: true }),
    probe(`${PROD_ORIGIN}/breathing-app`, { checkHtml: true }),
    probe(`${PROD_ORIGIN}/api/auth/get-session`, { expectBody: "null" }),
    probe(`${ORIGIN_HOST}/api/auth/get-session`, { expectBody: "null" }),
  ]);

  const checks = { home, breathingApp, apexAuth, originAuth };
  const ok = Object.values(checks).every((c) => c.ok) && Boolean(home.hsts);
  return {
    checkedAt: new Date().toISOString(),
    ok,
    hstsOk: Boolean(home.hsts),
    campaignLinkOk: Boolean(home.hasCampaignLink && breathingApp.hasCampaignLink),
    checks,
  };
}

export async function collectIntegrityScan({ startDate, endDate }) {
  const googleAuth = await getGoogleAccessToken().catch((err) => ({
    token: null,
    reason: err.message,
  }));
  if (!googleAuth.token) {
    return { status: "unavailable", reason: googleAuth.reason || "No Google SA token" };
  }
  const token = googleAuth.token;

  const [queryPaths, nonProdCore, promptCounts, sessionReceipt, metaRes] = await Promise.all([
    ga4RunReport(token, {
      dateRanges: [{ startDate, endDate }],
      dimensions: [{ name: "pagePath" }],
      metrics: [{ name: "totalUsers" }, { name: "eventCount" }],
      dimensionFilter: {
        andGroup: {
          expressions: [
            PROD_HOST_FILTER,
            { filter: { fieldName: "pagePath", stringFilter: { matchType: "CONTAINS", value: "?" } } },
          ],
        },
      },
      limit: 20,
    }).catch(() => []),
    ga4RunReport(token, {
      dateRanges: [{ startDate, endDate }],
      dimensions: [{ name: "hostName" }, { name: "eventName" }],
      metrics: [{ name: "totalUsers" }, { name: "eventCount" }],
      dimensionFilter: {
        andGroup: {
          expressions: [
            { notExpression: PROD_HOST_FILTER },
            { filter: { fieldName: "eventName", inListFilter: { values: CORE_EVENTS } } },
          ],
        },
      },
      limit: 20,
    }).catch(() => []),
    ga4RunReport(token, {
      dateRanges: [{ startDate, endDate }],
      dimensions: [{ name: "eventName" }],
      metrics: [{ name: "totalUsers" }, { name: "eventCount" }],
      dimensionFilter: {
        andGroup: {
          expressions: [
            PROD_HOST_FILTER,
            {
              filter: {
                fieldName: "eventName",
                inListFilter: { values: ["conversion_prompt_shown", "mode_switch"] },
              },
            },
          ],
        },
      },
      limit: 10,
    }).catch(() => []),
    ga4RunReport(token, {
      dateRanges: [{ startDate, endDate }],
      dimensions: [{ name: "eventName" }],
      metrics: [{ name: "totalUsers" }, { name: "eventCount" }],
      dimensionFilter: {
        andGroup: {
          expressions: [
            PROD_HOST_FILTER,
            {
              filter: {
                fieldName: "sessionSource",
                stringFilter: { matchType: "EXACT", value: "session_receipt" },
              },
            },
          ],
        },
      },
      limit: 20,
    }).catch(() => []),
    fetch(`https://analyticsdata.googleapis.com/v1beta/properties/${GA4_PROPERTY_ID}/metadata`, {
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
      headers: { Authorization: `Bearer ${token}` },
    })
      .then((r) => (r.ok ? r.json() : null))
      .catch(() => null),
  ]);

  const byEv = new Map();
  for (const r of promptCounts ?? []) {
    byEv.set(r.dimensionValues?.[0]?.value, {
      users: Number(r.metricValues?.[0]?.value ?? 0),
      events: Number(r.metricValues?.[1]?.value ?? 0),
    });
  }
  const prompt = byEv.get("conversion_prompt_shown") ?? { users: 0, events: 0 };
  const promptEventsPerUser = prompt.users > 0 ? prompt.events / prompt.users : 0;

  const customDims = (metaRes?.dimensions ?? []).filter((d) => d.customDefinition);
  const hasAppleCampaignDim = customDims.some((d) => /apple_campaign/i.test(d.apiName));

  const queryPathRows = (queryPaths ?? []).map((r) => ({
    pagePath: r.dimensionValues?.[0]?.value,
    users: Number(r.metricValues?.[0]?.value ?? 0),
  }));
  const nonProdRows = (nonProdCore ?? []).map((r) => ({
    hostName: r.dimensionValues?.[0]?.value,
    eventName: r.dimensionValues?.[1]?.value,
    users: Number(r.metricValues?.[0]?.value ?? 0),
  }));
  const sessionReceiptEvents = (sessionReceipt ?? []).reduce(
    (s, r) => s + Number(r.metricValues?.[1]?.value ?? 0),
    0,
  );

  const newDefects = [];
  if (queryPathRows.length > 0) {
    newDefects.push(`${queryPathRows.length} pagePath row(s) contain query strings`);
  }
  if (nonProdRows.length > 0) {
    newDefects.push(`${nonProdRows.length} non-production host core event row(s)`);
  }
  if (prompt.users >= 20 && promptEventsPerUser >= 3.5) {
    newDefects.push(
      `conversion_prompt_shown spiked to ${promptEventsPerUser.toFixed(2)} events/user (${prompt.events}/${prompt.users})`,
    );
  }

  return {
    status: "ok",
    window: { startDate, endDate },
    queryPathCount: queryPathRows.length,
    nonProdCoreCount: nonProdRows.length,
    promptShown: { ...prompt, eventsPerUser: Number(promptEventsPerUser.toFixed(2)) },
    knownSessionReceiptEvents: sessionReceiptEvents,
    hasAppleCampaignDim,
    newDefects,
  };
}

export function evaluateTriggers({ overview7d, overview28d, appleCur, applePrev, smoke, integrity }) {
  const triggers = [];
  const todayIso = formatDate(new Date());

  // 1. Production & auth smoke
  const smokeFired = Boolean(smoke && !smoke.ok);
  triggers.push({
    id: "prod_smoke",
    label: "Production & auth smoke",
    fired: smokeFired,
    severity: smokeFired ? "high" : "ok",
    detail: !smoke
      ? "Skipped"
      : smoke.ok
        ? `All 4 probes 200 OK (home ${smoke.checks.home.elapsedMs}ms, HSTS & ct=dbe_website verified)`
        : `Failed: ${Object.entries(smoke.checks)
            .filter(([, c]) => !c.ok)
            .map(([k, c]) => `${k}(${c.status || c.error})`)
            .join(", ")}`,
  });

  // 2. Data integrity
  const integrityDefects = integrity?.newDefects ?? [];
  const integrityFired = integrityDefects.length > 0;
  triggers.push({
    id: "data_integrity",
    label: "Analytics integrity",
    fired: integrityFired,
    severity: integrityFired ? "high" : "ok",
    detail: integrityFired
      ? integrityDefects.join("; ")
      : integrity?.status === "ok"
        ? `Clean (0 query-string paths, 0 non-prod core rows, prompt ${integrity.promptShown.eventsPerUser} ev/user)`
        : `Unavailable (${integrity?.reason || "skipped"})`,
  });

  // 3. Active experiment date gates
  const activeExperiments = (overview28d?.experiments ?? []).filter(
    (e) => e.status === "implemented" || e.status === "waiting",
  );
  const dueExperiments = activeExperiments.filter(
    (e) => e.measureAfter && e.measureAfter <= todayIso && e.status === "implemented",
  );
  const upcomingExperiments = activeExperiments
    .filter((e) => e.measureAfter && e.measureAfter > todayIso)
    .slice(0, 5);
  triggers.push({
    id: "experiment_gate",
    label: "Experiment gates",
    fired: dueExperiments.length > 0,
    severity: dueExperiments.length > 0 ? "medium" : "ok",
    detail:
      dueExperiments.length > 0
        ? `${dueExperiments.length} past measure-after date: ${dueExperiments
            .slice(0, 3)
            .map((e) => `${e.title} (${e.measureAfter})`)
            .join("; ")}`
        : upcomingExperiments.length > 0
          ? `None due; next: ${upcomingExperiments[0].title} (${upcomingExperiments[0].measureAfter})`
          : "No active experiment gates due",
    dueCount: dueExperiments.length,
  });

  // 4. Primary funnel ratios (7d vs prior 7d, >=20% relative move with adequate sample)
  const curEv = overview7d?.funnel?.byDevice?.all ?? {};
  const prevEv = overview7d?.funnel?.previousAll ?? {};
  const m28Ev = overview28d?.funnel?.byDevice?.all ?? {};
  const ratios = [
    {
      name: "viewed→start",
      curNum: curEv.breathing_session_start ?? 0,
      curDen: curEv.page_viewed_breathing ?? 0,
      prevNum: prevEv.breathing_session_start ?? 0,
      prevDen: prevEv.page_viewed_breathing ?? 0,
      m28Num: m28Ev.breathing_session_start ?? 0,
      m28Den: m28Ev.page_viewed_breathing ?? 0,
      minDen: 50,
    },
    {
      name: "start→end",
      curNum: curEv.breathing_session_end ?? 0,
      curDen: curEv.breathing_session_start ?? 0,
      prevNum: prevEv.breathing_session_end ?? 0,
      prevDen: prevEv.breathing_session_start ?? 0,
      m28Num: m28Ev.breathing_session_end ?? 0,
      m28Den: m28Ev.breathing_session_start ?? 0,
      minDen: 50,
    },
    {
      name: "prompt→signup",
      curNum: curEv.conversion_signup_completed ?? 0,
      curDen: curEv.conversion_prompt_shown ?? 0,
      prevNum: prevEv.conversion_signup_completed ?? 0,
      prevDen: prevEv.conversion_prompt_shown ?? 0,
      m28Num: m28Ev.conversion_signup_completed ?? 0,
      m28Den: m28Ev.conversion_prompt_shown ?? 0,
      minDen: 50,
    },
    {
      name: "promo→click",
      curNum: curEv.app_store_click ?? 0,
      curDen: curEv.app_store_promotion_view ?? 0,
      prevNum: prevEv.app_store_click ?? 0,
      prevDen: prevEv.app_store_promotion_view ?? 0,
      m28Num: m28Ev.app_store_click ?? 0,
      m28Den: m28Ev.app_store_promotion_view ?? 0,
      minDen: 50,
    },
  ];
  const funnelMoves = [];
  for (const r of ratios) {
    const curRate = pct(r.curNum, r.curDen);
    const prevRate = pct(r.prevNum, r.prevDen);
    const m28Rate = pct(r.m28Num, r.m28Den);
    if (curRate != null && prevRate != null && prevRate > 0 && r.curDen >= r.minDen && r.prevDen >= r.minDen) {
      const rel = (curRate - prevRate) / prevRate;
      const wCur = wilson95(r.curNum, r.curDen);
      const wPrev = wilson95(r.prevNum, r.prevDen);
      if (Math.abs(rel) >= 0.2) {
        funnelMoves.push({
          ...r,
          curRate,
          prevRate,
          m28Rate,
          rel,
          wilsonOverlap: intervalsOverlap(wCur, wPrev),
        });
      }
    }
  }
  triggers.push({
    id: "funnel_shift",
    label: "GA4 funnel shifts (≥20%)",
    fired: funnelMoves.length > 0,
    severity: funnelMoves.some((m) => !m.wilsonOverlap) ? "high" : funnelMoves.length > 0 ? "medium" : "ok",
    detail:
      funnelMoves.length > 0
        ? funnelMoves
            .map(
              (m) =>
                `${m.name} ${fmtPct(m.prevRate)}→${fmtPct(m.curRate)} (${fmtRelDelta(m.curRate, m.prevRate)}, 28d ${fmtPct(m.m28Rate)}${m.wilsonOverlap ? ", Wilson overlap" : ""})`,
            )
            .join("; ")
        : "All 4 primary ratios within ±20% WoW",
  });

  // 5. Top GSC page regressions (>=2 avg pos loss or >=30% CTR loss with broadly stable impressions)
  const fallers7d = [
    ...(overview7d?.opportunities?.fallers ?? []),
    ...(overview7d?.opportunities?.strikingDistance ?? []),
  ];
  const seenPages = new Set();
  const gscRegressions = [];
  for (const p of fallers7d) {
    if (seenPages.has(p.path)) continue;
    seenPages.add(p.path);
    const cur = p.gsc ?? {};
    const prev = p.gscPrev ?? {};
    if ((prev.impressions ?? 0) < 20 && (prev.clicks ?? 0) < 2) continue;
    const impRatio = prev.impressions > 0 ? cur.impressions / prev.impressions : 0;
    const stableImpr = impRatio >= 0.6 && impRatio <= 1.5;
    if (!stableImpr) continue;
    const posDelta = prev.impressions > 0 && cur.impressions > 0 ? cur.position - prev.position : 0;
    const ctrRel = prev.ctr > 0 ? (cur.ctr - prev.ctr) / prev.ctr : 0;
    if (posDelta >= 2.0 || (ctrRel <= -0.3 && (prev.clicks ?? 0) >= 2)) {
      gscRegressions.push({
        path: p.path,
        posDelta,
        ctrRel,
        clicks: cur.clicks,
        prevClicks: prev.clicks,
        impressions: cur.impressions,
        position: cur.position,
      });
    }
  }
  gscRegressions.sort((a, b) => (a.clicks - a.prevClicks) - (b.clicks - b.prevClicks));
  triggers.push({
    id: "gsc_regression",
    label: "GSC page pos/CTR regressions",
    fired: gscRegressions.length > 0,
    severity: gscRegressions.some((r) => r.prevClicks >= 5) ? "medium" : gscRegressions.length > 0 ? "low" : "ok",
    detail:
      gscRegressions.length > 0
        ? `${gscRegressions.length} page(s): ${gscRegressions
            .slice(0, 3)
            .map(
              (r) =>
                `${r.path} (${r.prevClicks}→${r.clicks} clicks, pos ${r.posDelta >= 0 ? "+" : ""}${r.posDelta.toFixed(1)})`,
            )
            .join("; ")}`
        : "No top-page pos/CTR regression with stable impressions",
  });

  // 6. Two-window signup decline (complete mature weeks in Neon)
  const matureCohorts = (overview28d?.neon?.weeklyCohorts ?? []).filter((c) => c.d7Mature);
  const twoWindowDecline =
    matureCohorts.length >= 3 &&
    matureCohorts[0].size < matureCohorts[1].size &&
    matureCohorts[1].size < matureCohorts[2].size;
  triggers.push({
    id: "signup_decline",
    label: "Signups (2-week trend)",
    fired: twoWindowDecline,
    severity: twoWindowDecline ? "high" : "ok",
    detail:
      matureCohorts.length >= 3
        ? `Matured weeks: ${matureCohorts
            .slice(0, 4)
            .map((c) => `${c.size}`)
            .join(" ← ")} (${twoWindowDecline ? "2 consecutive declines" : "no 2-week decline"})`
        : `Neon status: ${overview28d?.sources?.neon?.status || "unavailable"}`,
  });

  // Signal class gate: GSC + at least one of GA4 or Neon
  const gscOk = overview7d?.sources?.gsc?.status === "ok";
  const ga4Ok = overview7d?.sources?.ga4?.status === "ok";
  const neonOk = overview28d?.sources?.neon?.status === "ok";
  const signalGatePassed = gscOk && (ga4Ok || neonOk);

  const anyFired = triggers.some((t) => t.fired);
  const verdict = !signalGatePassed
    ? "PROPOSAL_ONLY"
    : anyFired
      ? "TRIGGER_FIRED"
      : "HEALTHY_NO_ACTION";

  // Synthesize top readable opportunities from dashboard buckets
  const topOpportunities = [];
  if (integrityFired) {
    topOpportunities.push({
      kind: "Integrity",
      path: null,
      title: "Fix live analytics-integrity defect",
      metric: integrityDefects[0],
      action: "Inspect and gate affected event before trusting weekly funnel ratios.",
    });
  }
  for (const exp of dueExperiments.slice(0, 2)) {
    topOpportunities.push({
      kind: "Experiment",
      path: null,
      title: `Grade due experiment: ${exp.title}`,
      metric: `Measure-after ${exp.measureAfter} (${exp.type})`,
      action: "Apply pre-committed criteria in docs/ and move out of active queue.",
    });
  }
  const topUx = (overview28d?.opportunities?.lowStartUx ?? []).find((p) => p.ga4.views >= 30);
  if (topUx) {
    topOpportunities.push({
      kind: "UX Funnel",
      path: topUx.path,
      title: `Lift start rate on ${topUx.path}`,
      metric: `${fmtPct(topUx.ga4.startRate)} start rate on ${topUx.ga4.views} views (~${topUx.missedStarts} missed starts/28d)`,
      action: "Inspect hero-to-orb friction and compare against site average.",
    });
  }
  const topSeo = (overview28d?.opportunities?.strikingDistance ?? [])[0];
  if (topSeo) {
    topOpportunities.push({
      kind: "SEO CTR",
      path: topSeo.path,
      title: `Capture striking-distance clicks on ${topSeo.path}`,
      metric: `Pos ${topSeo.gsc.position.toFixed(1)}, ${fmtInt(topSeo.gsc.impressions)} impr, ${fmtPct(topSeo.gsc.ctr)} CTR (~+${Math.round(topSeo.upsideClicks)} clicks upside)`,
      action: "Check SERP query intent and title/description match before rewriting.",
    });
  }
  const topGap = (overview28d?.opportunities?.localeGaps ?? [])[0];
  if (topGap) {
    topOpportunities.push({
      kind: "i18n Gap",
      path: topGap.baseRoute,
      title: `Expand ${topGap.baseRoute} visibility in missing locales`,
      metric: `${topGap.totalClicks} clicks across ${topGap.strongLocales.join("/")}, 0 impr in ${topGap.missingLocales.slice(0, 4).join("/")}`,
      action: "Monitor indexation of newly launched locales before editing copy.",
    });
  }

  return {
    verdict,
    signalGatePassed,
    triggers,
    dueExperiments,
    upcomingExperiments,
    topOpportunities: topOpportunities.slice(0, 5),
    appleCur,
    applePrev,
  };
}

export async function collectDigest({
  includeApple = true,
  includeSmoke = true,
  includeIntegrity = true,
} = {}) {
  const generatedAt = new Date().toISOString();
  const appleWin = buildApple7dWindows();

  // Run 7d and 28d collectAnalytics sequentially to stay well under GA4's 10-concurrent-request quota,
  // while Apple and production smoke checks run in parallel.
  const appleCurPromise = includeApple
    ? readApple({
        appleAppId: APPLE_APP_ID,
        startDate: appleWin.current.start,
        endDate: appleWin.current.end,
        appleRequestId: null,
        appleReportName: null,
      }).catch((e) => ({ status: "error", reason: e.message }))
    : Promise.resolve(null);
  const applePrevPromise = includeApple
    ? readApple({
        appleAppId: APPLE_APP_ID,
        startDate: appleWin.previous.start,
        endDate: appleWin.previous.end,
        appleRequestId: null,
        appleReportName: null,
      }).catch((e) => ({ status: "error", reason: e.message }))
    : Promise.resolve(null);
  const smokePromise = includeSmoke ? collectProdSmoke() : Promise.resolve(null);

  const overview7d = await collectAnalytics({ days: 7, queryDays: 90 });
  const overview28d = await collectAnalytics({ days: 28, queryDays: 90 });
  const [appleCur, applePrev, smoke] = await Promise.all([
    appleCurPromise,
    applePrevPromise,
    smokePromise,
  ]);

  const integrity = includeIntegrity
    ? await collectIntegrityScan({
        startDate: overview7d.windows.current.start,
        endDate: overview7d.windows.current.end,
      })
    : null;

  const evalRes = evaluateTriggers({
    overview7d,
    overview28d,
    appleCur,
    applePrev,
    smoke,
    integrity,
  });

  const curEv7 = overview7d.funnel?.byDevice?.all ?? {};
  const prevEv7 = overview7d.funnel?.previousAll ?? {};
  const curEv28 = overview28d.funnel?.byDevice?.all ?? {};

  const scoreboard = {
    windows: {
      w7Current: overview7d.windows.current,
      w7Previous: overview7d.windows.previous,
      w28Current: overview28d.windows.current,
      apple7Current: appleWin.current,
      apple7Previous: appleWin.previous,
    },
    gsc: {
      cur7: overview7d.topline?.gsc?.current ?? {},
      prev7: overview7d.topline?.gsc?.previous ?? {},
      cur28: overview28d.topline?.gsc?.current ?? {},
    },
    bing: overview7d.topline?.bing
      ? {
          cur7: overview7d.topline.bing.current,
          prev7: overview7d.topline.bing.previous,
          cur28: overview28d.topline?.bing?.current ?? null,
        }
      : null,
    ga4: {
      users7: overview7d.topline?.ga4?.current?.activeUsers ?? null,
      prevUsers7: overview7d.topline?.ga4?.previous?.activeUsers ?? null,
      users28: overview28d.topline?.ga4?.current?.activeUsers ?? null,
      viewedToStart7: pct(curEv7.breathing_session_start, curEv7.page_viewed_breathing),
      prevViewedToStart7: pct(prevEv7.breathing_session_start, prevEv7.page_viewed_breathing),
      viewedToStart28: pct(curEv28.breathing_session_start, curEv28.page_viewed_breathing),
      startToEnd7: pct(curEv7.breathing_session_end, curEv7.breathing_session_start),
      prevStartToEnd7: pct(prevEv7.breathing_session_end, prevEv7.breathing_session_start),
      promptToSignup7: pct(curEv7.conversion_signup_completed, curEv7.conversion_prompt_shown),
      prevPromptToSignup7: pct(prevEv7.conversion_signup_completed, prevEv7.conversion_prompt_shown),
      promptToSignup28: pct(curEv28.conversion_signup_completed, curEv28.conversion_prompt_shown),
    },
    neon: overview28d.neon?.status === "ok"
      ? {
          totalUsers: Number(overview28d.neon.headline?.total_users ?? 0),
          signups7: Number(overview7d.neon?.headline?.signed_up_in_window ?? 0),
          prevSignups7: Number(overview7d.neon?.headline?.signed_up_prev_window ?? 0),
          signups28: Number(overview28d.neon.headline?.signed_up_in_window ?? 0),
          maturedRepeat7d: overview28d.neon.maturedRepeat7d,
        }
      : null,
    acquisition: {
      webPromoViews7: curEv7.app_store_promotion_view ?? 0,
      webPromoClicks7: curEv7.app_store_click ?? 0,
      webPromoCtr7: pct(curEv7.app_store_click, curEv7.app_store_promotion_view),
      prevWebPromoCtr7: pct(prevEv7.app_store_click, prevEv7.app_store_promotion_view),
      webPromoViews28: curEv28.app_store_promotion_view ?? 0,
      webPromoClicks28: curEv28.app_store_click ?? 0,
      webPromoCtr28: pct(curEv28.app_store_click, curEv28.app_store_promotion_view),
      appleAllSource7: appleCur?.downloads?.metrics
        ? {
            status: appleCur.downloads.status,
            firstTime: appleCur.downloads.metrics.firstTimeDownloads?.value ?? null,
            redownloads: appleCur.downloads.metrics.redownloads?.value ?? null,
            discoveryImpressions: appleCur.discovery?.events?.Impression?.value ?? null,
            discoveryPageViews: appleCur.discovery?.events?.["Page view"]?.value ?? null,
            discoveryTaps: appleCur.discovery?.events?.Tap?.value ?? null,
            campaignStatus: appleCur.campaignAttribution?.status ?? "missing",
          }
        : { status: appleCur?.status || "unavailable" },
      appleAllSourcePrev7: applePrev?.downloads?.metrics
        ? {
            status: applePrev.downloads.status,
            firstTime: applePrev.downloads.metrics.firstTimeDownloads?.value ?? null,
            redownloads: applePrev.downloads.metrics.redownloads?.value ?? null,
          }
        : { status: applePrev?.status || "unavailable" },
      unverified: [
        "website_attributed_installs (dbe_website campaign rows missing/partial)",
        "native_first_launches (downloads do not prove first launch)",
        ...(integrity?.hasAppleCampaignDim ? [] : ["ga4_apple_campaign_dimension (not registered)"]),
      ],
    },
  };

  return {
    generatedAt,
    dashboardUrl: DASHBOARD_URL,
    verdict: evalRes.verdict,
    signalGatePassed: evalRes.signalGatePassed,
    triggers: evalRes.triggers,
    scoreboard,
    topOpportunities: evalRes.topOpportunities,
    experiments: {
      due: evalRes.dueExperiments.slice(0, 6),
      upcoming: evalRes.upcomingExperiments.slice(0, 6),
    },
    smoke,
    integrity,
    sources: {
      ...overview7d.sources,
      apple: { status: appleCur?.status || "unavailable", reason: appleCur?.reason ?? null },
    },
  };
}

export function formatDigestMarkdown(d) {
  const sb = d.scoreboard;
  const fired = d.triggers.filter((t) => t.fired);
  const verdictLabel =
    d.verdict === "HEALTHY_NO_ACTION"
      ? "HEALTHY / NO ACTION"
      : d.verdict === "TRIGGER_FIRED"
        ? `TRIGGER FIRED (${fired.length})`
        : "PROPOSAL ONLY (insufficient signal classes)";

  const lines = [
    `# Deepbreathing Growth Digest — ${d.generatedAt.slice(0, 10)}`,
    `**Verdict:** \`${verdictLabel}\` · Dashboard: ${d.dashboardUrl}`,
    "",
    "## 1. Health & Triggers",
  ];

  if (fired.length === 0) {
    lines.push("- All 6 automated health checks are green (no action needed).");
  } else {
    for (const t of fired) {
      lines.push(`- **[${t.severity.toUpperCase()}] ${t.label}:** ${t.detail}`);
    }
  }
  const green = d.triggers.filter((t) => !t.fired);
  if (green.length > 0 && fired.length > 0) {
    lines.push(`- **Green:** ${green.map((t) => t.label).join(", ")}.`);
  }

  lines.push(
    "",
    `## 2. Weekly Scoreboard (${sb.windows.w7Current.start} → ${sb.windows.w7Current.end} vs prior 7d · 28d context)`,
    "",
    "| Area | 7d | WoW | 28d |",
    "|---|---:|---:|---:|",
    `| Google Search clicks (impr) | ${fmtInt(sb.gsc.cur7.clicks)} (${fmtInt(sb.gsc.cur7.impressions)}) | ${fmtRelDelta(sb.gsc.cur7.clicks, sb.gsc.prev7.clicks)} | ${fmtInt(sb.gsc.cur28.clicks)} |`,
  );

  if (sb.bing) {
    lines.push(
      `| Bing Search clicks | ${fmtInt(sb.bing.cur7.clicks)} | ${fmtRelDelta(sb.bing.cur7.clicks, sb.bing.prev7.clicks)} | ${fmtInt(sb.bing.cur28?.clicks)} |`,
    );
  }
  lines.push(
    `| GA4 active users | ${fmtInt(sb.ga4.users7)} | ${fmtRelDelta(sb.ga4.users7, sb.ga4.prevUsers7)} | ${fmtInt(sb.ga4.users28)} |`,
    `| Viewed → Start | ${fmtPct(sb.ga4.viewedToStart7)} | ${fmtRelDelta(sb.ga4.viewedToStart7, sb.ga4.prevViewedToStart7)} | ${fmtPct(sb.ga4.viewedToStart28)} |`,
    `| Prompt → Signup | ${fmtPct(sb.ga4.promptToSignup7)} | ${fmtRelDelta(sb.ga4.promptToSignup7, sb.ga4.prevPromptToSignup7)} | ${fmtPct(sb.ga4.promptToSignup28)} |`,
  );
  if (sb.neon) {
    lines.push(
      `| Neon signups (total ${fmtInt(sb.neon.totalUsers)}) | ${fmtInt(sb.neon.signups7)} | ${fmtRelDelta(sb.neon.signups7, sb.neon.prevSignups7)} | ${fmtInt(sb.neon.signups28)} |`,
    );
  }
  lines.push(
    `| Web App Store promo CTR | ${fmtPct(sb.acquisition.webPromoCtr7)} (${sb.acquisition.webPromoClicks7}/${sb.acquisition.webPromoViews7}) | ${fmtRelDelta(sb.acquisition.webPromoCtr7, sb.acquisition.prevWebPromoCtr7)} | ${fmtPct(sb.acquisition.webPromoCtr28)} |`,
  );
  if (sb.acquisition.appleAllSource7?.firstTime != null) {
    const a7 = sb.acquisition.appleAllSource7;
    const ap7 = sb.acquisition.appleAllSourcePrev7;
    lines.push(
      `| Apple all-source downloads (${sb.windows.apple7Current.start}..${sb.windows.apple7Current.end} UTC, separate from GA4) | ${a7.firstTime} 1st + ${a7.redownloads ?? "—"} redl | ${fmtRelDelta(a7.firstTime, ap7?.firstTime)} | Impr ${fmtInt(a7.discoveryImpressions)} / PV ${fmtInt(a7.discoveryPageViews)} |`,
    );
  }

  lines.push("", "## 3. Top Opportunities");
  if (d.topOpportunities.length === 0) {
    lines.push("- No high-confidence opportunities surfaced this week.");
  } else {
    d.topOpportunities.forEach((op, idx) => {
      lines.push(`${idx + 1}. **[${op.kind}] ${op.title}** — ${op.metric}. *Next:* ${op.action}`);
    });
  }

  if (d.experiments.due.length > 0 || d.experiments.upcoming.length > 0) {
    lines.push("", "## 4. Experiments Watchlist");
    for (const e of d.experiments.due.slice(0, 3)) {
      lines.push(`- **Due (${e.measureAfter}):** ${e.title} [${e.type}]`);
    }
    for (const e of d.experiments.upcoming.slice(0, 4)) {
      lines.push(`- Upcoming (${e.measureAfter}): ${e.title} [${e.type}]`);
    }
  }

  lines.push(
    "",
    "---",
    `**Freshness & Boundary:** Retrieved ${d.generatedAt} · GA4/GSC matured through ${sb.windows.w7Current.end} (today − 2d) · Apple Discovery/Downloads UTC ${sb.windows.apple7Current.start}..${sb.windows.apple7Current.end} (all-source only; updates/restores excluded; never divided by GA4 clicks). **Still unverified:** ${sb.acquisition.unverified.join("; ")}.`,
  );
  return lines.join("\n");
}

function parseCliArgs(argv) {
  const opts = { format: "markdown", includeApple: true, includeSmoke: true, includeIntegrity: true };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === "--format") opts.format = argv[++i] || "markdown";
    else if (a === "--no-apple") opts.includeApple = false;
    else if (a === "--no-smoke") opts.includeSmoke = false;
    else if (a === "--no-integrity") opts.includeIntegrity = false;
    else if (a === "--help" || a === "-h") {
      console.log("Usage: node scripts/analytics-ui/digest.mjs [--format markdown|json] [--no-apple] [--no-smoke] [--no-integrity]");
      process.exit(0);
    }
  }
  return opts;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const opts = parseCliArgs(process.argv.slice(2));
  const digest = await collectDigest(opts);
  if (opts.format === "json") {
    console.log(JSON.stringify(digest, null, 2));
  } else {
    console.log(formatDigestMarkdown(digest));
  }
}
