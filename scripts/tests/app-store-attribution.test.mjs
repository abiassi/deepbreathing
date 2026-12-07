import assert from "node:assert/strict";
import test from "node:test";
import { createHash, generateKeyPairSync } from "node:crypto";
import { gzipSync } from "node:zlib";

import { readApple } from "../appstore/apple-reports.mjs";
import { summarizeAppleObserved } from "../analytics-ui/collect.mjs";
import { buildNormalizedReport, renderMarkdown, summarizeLocaleBreakdown } from "../appstore/funnel-report.mjs";

import { SUPPORTED_LOCALES } from "../../src/i18n/index.ts";
import {
  APP_STORE_URL,
  LIVE_LOCALIZED_APP_STORE_LOCALES,
  createAppleCampaignToken,
  createAppStoreAnalyticsParams,
  createAppStoreDestination,
  getAppStoreBadgeUrl,
  isAppStorePromotionEnabledForLocale,
} from "../../src/lib/app-store-attribution.ts";

test("enables App Store promotion banners for all 10 supported web locales", () => {
  const expectedLiveLocales = [
    "en-US",
    "de-DE",
    "es-ES",
    "fr-FR",
    "it-IT",
    "ja-JP",
    "nl-NL",
    "pl-PL",
    "pt-BR",
    "sv-SE",
  ];

  assert.equal(SUPPORTED_LOCALES.length, 10);
  assert.deepEqual(
    [...LIVE_LOCALIZED_APP_STORE_LOCALES].sort(),
    [...expectedLiveLocales].sort(),
  );
  assert.deepEqual(
    [...LIVE_LOCALIZED_APP_STORE_LOCALES].sort(),
    [...SUPPORTED_LOCALES].sort(),
  );

  for (const locale of SUPPORTED_LOCALES) {
    assert.equal(isAppStorePromotionEnabledForLocale(locale), true, locale);
  }
});

test("builds localized Apple badges and attributed store links for Wave 2 locales", () => {
  const wave2Cases = [
    { locale: "nl-NL", badgeLocale: "nl-nl", path: "/nl" },
    { locale: "pl-PL", badgeLocale: "pl-pl", path: "/pl" },
    { locale: "sv-SE", badgeLocale: "sv-se", path: "/sv" },
  ];

  for (const { locale, badgeLocale, path } of wave2Cases) {
    assert.equal(isAppStorePromotionEnabledForLocale(locale), true, locale);
    assert.equal(
      getAppStoreBadgeUrl(locale),
      `https://toolbox.marketingtools.apple.com/api/badges/download-on-the-app-store/black/${badgeLocale}?size=250x83`,
    );

    const currentUrl = new URL(`https://deepbreathingexercises.com${path}`);
    const destination = new URL(createAppStoreDestination({ currentUrl }));
    assert.equal(`${destination.origin}${destination.pathname}`, APP_STORE_URL);
    assert.equal(destination.searchParams.get("pt"), "129077591");
    assert.equal(destination.searchParams.get("ct"), "dbe_website");
    assert.equal(destination.searchParams.get("mt"), "8");
  }
});

test("captures allowlisted campaign context without copying arbitrary values", () => {
  const currentUrl = new URL(
    "https://deepbreathingexercises.com/breathe/box?utm_source=newsletter&utm_campaign=launch&gclid=private-click-id&email=person%40example.com",
  );
  const params = createAppStoreAnalyticsParams({
    currentUrl,
    destination: APP_STORE_URL,
    variant: "strip",
  });

  assert.equal(params.origin_path, "/breathe/box");
  assert.equal(params.app_store_placement, "strip");
  assert.equal(params.utm_source, "newsletter");
  assert.equal(params.utm_campaign, "launch");
  assert.equal(params.has_gclid, true);
  assert.equal("apple_campaign" in params, false);
  assert.equal("gclid" in params, false);
  assert.equal("email" in params, false);
});

test("uses the verified provider by default and rejects invalid overrides", () => {
  const currentUrl = new URL("https://deepbreathingexercises.com/");

  const destination = new URL(createAppStoreDestination({ currentUrl }));
  assert.equal(destination.searchParams.get("pt"), "129077591");
  assert.equal(destination.searchParams.get("ct"), "dbe_website");
  assert.equal(
    createAppStoreDestination({ currentUrl, providerToken: "not-a-token" }),
    APP_STORE_URL,
  );
});

test("builds a stable website Apple campaign link with a provider token", () => {
  const currentUrl = new URL(
    "https://deepbreathingexercises.com/box-breathing-before-presentation",
  );
  const destination = new URL(
    createAppStoreDestination({ currentUrl, providerToken: "123456" }),
  );
  const campaignToken = destination.searchParams.get("ct");

  assert.equal(destination.searchParams.get("pt"), "123456");
  assert.equal(destination.searchParams.get("mt"), "8");
  assert.equal(campaignToken, "dbe_website");
  assert.ok(campaignToken);
  assert.ok(campaignToken.length <= 30);
  assert.notEqual(campaignToken, createAppleCampaignToken(currentUrl.pathname));

  const params = createAppStoreAnalyticsParams({
    currentUrl,
    destination: destination.toString(),
    variant: "landing",
  });
  assert.equal(params.apple_campaign, "dbe_website");
});

test("Apple acquisition requires complete verified segments", async (t) => {
  const args = { startDate: "2026-09-15", endDate: "2026-09-18", appleAppId: "6786431781" };
  const key = generateKeyPairSync("ec", { namedCurve: "prime256v1" }).privateKey.export({ type: "pkcs8", format: "pem" });
  const credentials = { ASC_KEY_ID: "test-key", ASC_ISSUER_ID: "test-issuer", ASC_PRIVATE_KEY: key };
  const savedEnv = Object.fromEntries(Object.keys(credentials).map((name) => [name, process.env[name]]));
  Object.assign(process.env, credentials);
  t.after(() => {
    for (const [name, value] of Object.entries(savedEnv)) {
      if (value === undefined) delete process.env[name];
      else process.env[name] = value;
    }
  });
  t.mock.timers.enable({ apis: ["Date"], now: new Date("2026-09-21T12:00:00Z") });

  function source(context, options = {}) {
    const calls = new Map();
    const reports = [
      { id: "downloads", attributes: { name: "App Downloads Standard" } },
      { id: "detailed", attributes: { name: "App Downloads Detailed" } },
      { id: "discovery", attributes: { name: "App Store Discovery and Engagement Standard" } },
    ];
    const headers = ["Date", "App Name", "App Apple Identifier", "Download Type", "App Version", "Device", "Platform Version", "Source Type", "Page Type", "Pre-Order", "Territory", "Counts"];
    const json = (body) => new Response(JSON.stringify(body), { headers: { "Content-Type": "application/json" } });
    function segment(report, day, part) {
      const date = `2026-09-${15 + day}`;
      const row = [date, "Test app", "6786431781", "First-time Download", "1.0", "iPhone", "26.0", "App Store Search", "Product Page", "false", "PT", "1"];
      const fields = [...headers];
      const rows = [row];
      if (options.zero) row[11] = "0";
      if (report === "detailed") {
        fields.push("Source Info", "Campaign", "Page Title");
        row.push("", "dbe_website", "");
      }
      if (report === "discovery") {
        fields[3] = "Event";
        fields[4] = "Engagement Type";
        fields[9] = "Unique Counts";
        row[3] = "Impression";
        row[4] = "";
        row[9] = "1";
      } else if (day === 0 && part === 0 && !options.noRedownloads) {
        for (const [type, count] of [["Redownload", "2"], ["Auto-update", "40"], ["Manual update", "30"], ["Restore", "20"]]) {
          const extra = [...row];
          extra[3] = type;
          extra[11] = count;
          rows.push(extra);
        }
      }
      if (options.territories && day === 0 && part === 0) {
        row[10] = " PT ";
        if (report === "discovery") {
          for (const [territory, event, count] of [["PT", "Impression", "4"], ["PT", "Page view", "3"], [" PT ", "Tap", "0"], ["JP", "Impression", "7"], [" ", "Impression", "99"]]) {
            const extra = [...row];
            extra[3] = event;
            extra[5] = "iPad";
            extra[10] = territory;
            extra[11] = count;
            rows.push(extra);
          }
        } else {
          for (const [territory, type, count] of [["JP", "First-time Download", "5"], [" ", "First-time Download", "99"]]) {
            const extra = [...row];
            extra[3] = type;
            extra[10] = territory;
            extra[11] = count;
            rows.push(extra);
          }
          if (options.withheldRedownload) rows.find((values) => values[3] === "Redownload")[11] = "";
        }
      }
      if (options.correction && day === 1 && part === 0) {
        const corrected = [...row];
        corrected[0] = "2026-09-15";
        corrected[11] = "3";
        rows.push(corrected);
      }
      if (options.withheld && day === 0 && part === 1) row[11] = "";
      if (options.failure === "app_id" && day === 0 && part === 1) row[2] = "other-app";
      if (options.failure === "row" && day === 0 && part === 1) row[11] = "not-a-count";
      if (options.failure === "date" && day === 0 && part === 1) row[0] = "2026-09-99";
      if (options.failure === "schema" && day === 0 && part === 1) fields[0] = "Unexpected";
      let bytes = gzipSync([fields.join("\t"), ...rows.map((values) => values.join("\t")), ""].join("\n"));
      if (options.failure === "gzip" && day === 0 && part === 1) bytes = Buffer.from("invalid gzip");
      const attributes = { url: `https://segments.example/${report}/${day}/${part}?signed=DO_NOT_PRINT`, sizeInBytes: bytes.length, checksum: createHash("md5").update(bytes).digest("hex") };
      if (options.failure === "size" && day === 0 && part === 1) attributes.sizeInBytes += 1;
      if (options.failure === "checksum" && day === 0 && part === 1) attributes.checksum = "0".repeat(32);
      return { bytes, metadata: { id: `${report}-${day}-${part}`, attributes } };
    }
    context.mock.method(globalThis, "fetch", async (input, init = {}) => {
      const url = new URL(input);
      const attempt = (calls.get(url.pathname) ?? 0) + 1;
      calls.set(url.pathname, attempt);
      assert.equal(init.method ?? "GET", "GET", "the Apple reader must remain read-only");
      if (url.hostname === "segments.example") {
        assert.equal(init.headers?.Authorization, undefined, "signed downloads must not receive the ASC bearer token");
        const [, report, day, part] = url.pathname.split("/");
        const failing = day === String(options.failDay ?? 0) && part === "1";
        if (failing && options.http && attempt <= (options.failures ?? Infinity)) return new Response("untrusted DO_NOT_PRINT", { status: options.http });
        if (failing && options.timeout) {
          const pending = () => new Promise((resolve, reject) => init.signal.addEventListener("abort", () => reject(new DOMException("DO_NOT_PRINT", "AbortError")), { once: true }));
          return options.timeout === "headers" ? pending() : { ok: true, arrayBuffer: pending };
        }
        if (failing && options.network && attempt <= (options.failures ?? Infinity)) {
          throw new TypeError("fetch failed DO_NOT_PRINT", { cause: Object.assign(new Error("signed URL DO_NOT_PRINT"), { code: "ECONNRESET" }) });
        }
        return new Response(segment(report, Number(day), Number(part)).bytes);
      }
      if (url.pathname.endsWith("/analyticsReportRequests")) return json({ data: [{ id: "request", attributes: { accessType: "ONGOING" } }] });
      if (url.pathname.endsWith("/reports")) return json({ data: reports });
      const instances = url.pathname.match(/\/analyticsReports\/([^/]+)\/instances$/);
      if (instances) {
        const report = instances[1];
        const data = Array.from({ length: 4 }, (_, day) => ({ id: `${report}-${day}`, attributes: { granularity: "DAILY", processingDate: `2026-09-${(report === "discovery" ? 18 : 17) + day}` } }));
        if (options.missingInstance) data.splice(1, 1);
        if (options.reversed) data.reverse();
        return json({ data });
      }
      const segments = url.pathname.match(/\/analyticsReportInstances\/(downloads|detailed|discovery)-(\d)\/segments$/);
      if (segments) {
        const [, report, day] = segments;
        if (options.collection === "schema") return json({ unexpected: [] });
        if (options.collection === "json") return new Response("{invalid DO_NOT_PRINT");
        const data = [0, 1].map((part) => segment(report, Number(day), part).metadata);
        if (options.collection === "pages") return json({ data: [data[url.searchParams.has("page") ? 1 : 0]], links: { next: url.searchParams.has("page") ? null : `${url.href}&page=2` }, meta: { paging: { total: 2 } } });
        if (options.collection === "duplicate") return json({ data: [data[0], data[0]] });
        if (options.collection === "cycle") return json({ data, links: { next: url.href } });
        if (options.collection === "truncated") return json({ data, meta: { paging: { total: 3 } } });
        if (options.collection === "origin") return json({ data, links: { next: "https://untrusted.example/v1/?signed=DO_NOT_PRINT" } });
        if (options.reversed) data.reverse();
        return json({ data, meta: { paging: { total: 2 } } });
      }
      assert.fail(`Unexpected mocked Apple path: ${url.pathname}`);
    });
    return calls;
  }

  await t.test("identical mature reads return eight first-time downloads and exclude updates/restores", async (context) => {
    source(context);
    const first = await readApple(args);
    source(context, { reversed: true });
    const second = await readApple(args);
    assert.deepEqual(first.downloads.metrics, second.downloads.metrics);
    assert.deepEqual(first.downloads.metrics.firstTimeDownloads, { value: 8, observedValue: 8, status: "observed" });
    assert.equal(first.downloads.metrics.totalDownloads.value, 10);
    assert.equal(first.downloads.ingestion.instances.verifiedSegmentCount, 8);
    assert.equal(first.downloads.ingestion.instances.allRequiredSegmentsVerified, true);
  });

  for (const options of [{ http: 429 }, { http: 503 }, { network: true }]) {
    await t.test(`recovers a transient ${options.http ?? "network reset"} within three attempts`, async (context) => {
      const calls = source(context, { ...options, failures: 2 });
      const report = await readApple(args);
      assert.equal(report.downloads.metrics.firstTimeDownloads.value, 8);
      assert.equal(report.downloads.ingestion.instances.allRequiredSegmentsVerified, true);
      assert.equal(calls.get("/downloads/0/1"), 3);
    });
  }

  await t.test("exhausted fetches produce deterministic null totals throughout the report", async (context) => {
    const calls = source(context, { network: true });
    const first = await readApple(args);
    const second = await readApple(args);
    assert.deepEqual(first.downloads.metrics, second.downloads.metrics);
    for (const value of Object.values(first.downloads.metrics)) assert.deepEqual({ value: value.value, status: value.status }, { value: null, status: "partial" });
    assert.equal(first.downloads.ingestion.instances.allRequiredSegmentsVerified, false);
    assert.equal(first.downloads.ingestion.instances.verifiedSegmentCount, 7);
    assert.equal(calls.get("/downloads/0/1"), 6);
    assert.equal(first.campaignAttribution.status, "partial");
    assert.equal(first.campaignAttribution.rows[0].totalDownloads.value, null);
    assert.equal(first.discovery.events.Impression.value, null);
    assert.match(JSON.stringify(first), /network_connection_reset/);
    assert.doesNotMatch(JSON.stringify(first), /DO_NOT_PRINT/);
    const normalized = buildNormalizedReport(args, { provider: "ga4", status: "unavailable" }, first);
    assert.equal(normalized.funnel.steps.find((step) => step.id === "apple_first_time_download").count.value, null);
    const markdown = renderMarkdown(normalized);
    assert.match(markdown, /App Store first-time download \(all sources\) \| apple \| n\/a \(partial\)/);
    assert.match(markdown, /network_connection_reset/);
    assert.match(markdown, /verified segments: 7\/8; all required verified: false/);
    assert.doesNotMatch(markdown, /DO_NOT_PRINT/);
  });

  for (const [failure, reason] of [["size", "segment_size_mismatch"], ["checksum", "segment_checksum_mismatch"], ["gzip", "segment_gzip_invalid"], ["schema", "schema_missing"], ["app_id", "report_app_id_mismatch"], ["row", "row_count_invalid"], ["date", "row_date_invalid"]]) {
    await t.test(`${failure} validation fails closed without retry`, async (context) => {
      const calls = source(context, { failure });
      const report = await readApple(args);
      assert.equal(report.downloads.metrics.firstTimeDownloads.value, null);
      assert.equal(report.downloads.metrics.firstTimeDownloads.status, "partial");
      assert.equal(report.downloads.ingestion.instances.verifiedSegmentCount, 7);
      assert.equal(calls.get("/downloads/0/1"), 1);
      assert.match(JSON.stringify(report.downloads.ingestion.issues), new RegExp(reason));
    });
  }

  for (const http of [401, 403, 404]) {
    await t.test(`HTTP ${http} is not retried and exposes no signed URL`, async (context) => {
      const calls = source(context, { http });
      const report = await readApple(args);
      assert.equal(calls.get("/downloads/0/1"), 1);
      assert.equal(report.downloads.metrics.totalDownloads.value, null);
      assert.match(JSON.stringify(report), new RegExp(`http_${http}`));
      assert.doesNotMatch(JSON.stringify(report), /DO_NOT_PRINT/);
    });
  }

  for (const collection of ["schema", "json", "cycle", "truncated", "origin", "duplicate"]) {
    await t.test(`a ${collection} collection cannot become a complete numeric report`, async (context) => {
      source(context, { collection });
      const report = await readApple(args);
      assert.equal(report.downloads.metrics.totalDownloads.value, null);
      assert.equal(report.downloads.ingestion.instances.allRequiredSegmentsVerified, false);
      assert.doesNotMatch(JSON.stringify(report), /DO_NOT_PRINT/);
    });
  }

  await t.test("mixed privacy-withheld counts never become a numeric lower total", async (context) => {
    source(context, { withheld: true });
    const report = await readApple(args);
    assert.equal(report.downloads.metrics.firstTimeDownloads.value, null);
    assert.equal(report.downloads.metrics.firstTimeDownloads.status, "partial");
    assert.equal(report.campaignAttribution.rows[0].totalDownloads.value, null);
  });

  await t.test("an absent daily instance leaves the requested window partial", async (context) => {
    source(context, { missingInstance: true });
    const report = await readApple(args);
    assert.equal(report.downloads.metrics.totalDownloads.value, null);
    assert.equal(report.downloads.status, "partial");
    assert.equal(report.downloads.ingestion.instances.allRequiredSegmentsVerified, false);
  });

  for (const timeout of ["headers", "body"]) {
    await t.test(`timeouts cover ${timeout} and stop after three attempts`, async (context) => {
      const originalTimeout = globalThis.setTimeout;
      context.mock.method(globalThis, "setTimeout", (callback, delay, ...values) => originalTimeout(callback, Math.min(delay, 5), ...values));
      const calls = source(context, { timeout });
      const report = await readApple(args);
      assert.equal(calls.get("/downloads/0/1"), 3);
      assert.equal(report.downloads.metrics.firstTimeDownloads.value, null);
      assert.match(JSON.stringify(report), /request_timeout/);
      assert.doesNotMatch(JSON.stringify(report), /DO_NOT_PRINT/);
    });
  }

  await t.test("all paginated physical segments are required and combined once", async (context) => {
    source(context, { collection: "pages" });
    const report = await readApple(args);
    assert.equal(report.downloads.metrics.firstTimeDownloads.value, 8);
    assert.equal(report.downloads.ingestion.instances.verifiedSegmentCount, 8);
    assert.equal(report.downloads.ingestion.instances.allRequiredSegmentsVerified, true);
  });

  await t.test("newer processing dates replace entire older row sets", async (context) => {
    source(context, { correction: true });
    const report = await readApple(args);
    assert.equal(report.downloads.metrics.firstTimeDownloads.value, 9);
    assert.equal(report.downloads.ingestion.coverage.processingDateByDate["2026-09-15"], "2026-09-18");
    assert.equal(report.downloads.metrics.redownloads.value, null);
    assert.equal(report.downloads.metrics.totalDownloads.value, null);
  });

  await t.test("a failed newer correction never exposes older rows as a complete total", async (context) => {
    source(context, { correction: true, failDay: 1, http: 403 });
    const report = await readApple(args);
    assert.equal(report.downloads.metrics.firstTimeDownloads.value, null);
    assert.equal(report.downloads.ingestion.instances.allRequiredSegmentsVerified, false);
    assert.deepEqual(report.downloads.ingestion.coverage.completeDates, []);
  });

  await t.test("explicit zero stays zero but absent redownloads cannot imply a combined total", async (context) => {
    source(context, { zero: true, noRedownloads: true });
    const report = await readApple(args);
    assert.deepEqual(report.downloads.metrics.firstTimeDownloads, { value: 0, observedValue: 0, status: "zero" });
    assert.equal(report.downloads.metrics.redownloads.status, "missing");
    assert.equal(report.downloads.metrics.totalDownloads.value, null);
    assert.equal(report.downloads.metrics.totalDownloads.status, "partial");
  });

  await t.test("territory rows group trimmed codes and sum download and discovery event counts", async (context) => {
    source(context, { territories: true });
    const apple = await readApple(args);
    const { downloads, discovery } = apple.territoryBreakdown;
    assert.equal(downloads.status, "ok");
    assert.equal(discovery.status, "ok");
    assert.deepEqual(downloads.rows.map((row) => row.territory), ["JP", "PT"]);
    assert.deepEqual(discovery.rows.map((row) => row.territory), ["JP", "PT"]);
    const [jp, pt] = downloads.rows;
    assert.deepEqual(jp.firstTimeDownloads, { value: 5, observedValue: 5, status: "observed" });
    assert.equal(jp.redownloads.status, "missing");
    assert.equal(jp.redownloads.value, null);
    assert.equal(jp.totalDownloads.status, "partial");
    assert.equal(jp.totalDownloads.value, null);
    assert.equal(jp.totalDownloads.observedValue, 5);
    assert.deepEqual(pt.firstTimeDownloads, { value: 8, observedValue: 8, status: "observed" });
    assert.deepEqual(pt.redownloads, { value: 2, observedValue: 2, status: "observed" });
    assert.deepEqual(pt.totalDownloads, { value: 10, observedValue: 10, status: "observed" });
    assert.deepEqual(discovery.rows[1].events, {
      Impression: { value: 12, observedValue: 12, status: "observed" },
      "Page view": { value: 3, observedValue: 3, status: "observed" },
      Tap: { value: 0, observedValue: 0, status: "zero" },
    });
    assert.equal(discovery.rows[0].events.Tap.status, "missing");
    const report = buildNormalizedReport(args, { status: "unavailable" }, apple);
    assert.deepEqual(report.territoryAttribution, apple.territoryBreakdown);
    const markdown = renderMarkdown(report);
    assert.match(markdown, /## Apple downloads by territory/);
    assert.match(markdown, /\| JP \| 5 \| n\/a \(missing\) \| n\/a \(partial\) \|/);
    assert.match(markdown, /\| PT \| 8 \| 2 \| 10 \|/);
    assert.match(markdown, /## Apple discovery by territory/);
    assert.match(markdown, /\| PT \| 12 \| 3 \| 0 \|/);
  });

  await t.test("a withheld redownload prevents numeric territory totals for the incomplete window", async (context) => {
    source(context, { territories: true, withheldRedownload: true });
    const { downloads, discovery } = (await readApple(args)).territoryBreakdown;
    assert.equal(downloads.status, "partial");
    assert.equal(downloads.missingReason, "partial_daily_data_or_withheld_counts");
    for (const { redownloads, totalDownloads } of downloads.rows) {
      assert.equal(redownloads.status, "partial");
      assert.equal(redownloads.value, null);
      assert.equal(totalDownloads.status, "partial");
      assert.equal(totalDownloads.value, null);
    }
    assert.equal(discovery.status, "ok");
  });
});

test("Apple 7-day partial and complete windows expose observedValue, day counts, and sorted territories", async (t) => {
  const args = { startDate: "2026-11-29", endDate: "2026-12-05", appleAppId: "6786431781" };
  const dates = [
    "2026-11-29",
    "2026-11-30",
    "2026-12-01",
    "2026-12-02",
    "2026-12-03",
    "2026-12-04",
    "2026-12-05",
  ];
  const key = generateKeyPairSync("ec", { namedCurve: "prime256v1" }).privateKey.export({ type: "pkcs8", format: "pem" });
  const credentials = { ASC_KEY_ID: "test-key", ASC_ISSUER_ID: "test-issuer", ASC_PRIVATE_KEY: key };
  const savedEnv = Object.fromEntries(Object.keys(credentials).map((name) => [name, process.env[name]]));
  Object.assign(process.env, credentials);
  t.after(() => {
    for (const [name, value] of Object.entries(savedEnv)) {
      if (value === undefined) delete process.env[name];
      else process.env[name] = value;
    }
  });
  t.mock.timers.enable({ apis: ["Date"], now: new Date("2026-12-09T12:00:00Z") });

  const dlHeaders = ["Date", "App Name", "App Apple Identifier", "Download Type", "App Version", "Device", "Platform Version", "Source Type", "Page Type", "Pre-Order", "Territory", "Counts"];
  const discHeaders = ["Date", "App Name", "App Apple Identifier", "Event", "Engagement Type", "Device", "Platform Version", "Source Type", "Page Type", "Unique Counts", "Territory", "Counts"];

  function mockSevenDaySource(context, { omitDate = null } = {}) {
    const reports = [
      { id: "downloads", attributes: { name: "App Downloads Standard" } },
      { id: "discovery", attributes: { name: "App Store Discovery and Engagement Standard" } },
    ];
    const json = (body) => new Response(JSON.stringify(body), { headers: { "Content-Type": "application/json" } });

    function makeSegment(report, dayIndex) {
      const date = dates[dayIndex];
      const fields = report === "downloads" ? dlHeaders : discHeaders;
      const rows = [];
      if (date !== omitDate) {
        if (report === "downloads") {
          rows.push([date, "Test app", "6786431781", "First-time Download", "1.0", "iPhone", "26.0", "App Store Search", "Product Page", "false", "US", "2"]);
          rows.push([date, "Test app", "6786431781", "First-time Download", "1.0", "iPhone", "26.0", "App Store Search", "Product Page", "false", "GB", "1"]);
          rows.push([date, "Test app", "6786431781", "Auto-update", "1.0", "iPhone", "26.0", "App Store Search", "Product Page", "false", "US", "10"]);
          if (dayIndex === 0) {
            rows.push([date, "Test app", "6786431781", "Redownload", "1.0", "iPhone", "26.0", "App Store Search", "Product Page", "false", "US", "2"]);
            rows.push([date, "Test app", "6786431781", "First-time Download", "1.0", "iPhone", "26.0", "App Store Search", "Product Page", "false", "PT", "3"]);
            rows.push([date, "Test app", "6786431781", "Redownload", "1.0", "iPhone", "26.0", "App Store Search", "Product Page", "false", "PT", "1"]);
          }
        } else {
          rows.push([date, "Test app", "6786431781", "Impression", "", "iPhone", "26.0", "App Store Search", "Product Page", "5", "US", "7"]);
          rows.push([date, "Test app", "6786431781", "Page view", "", "iPhone", "26.0", "App Store Search", "Product Page", "2", "US", "3"]);
          rows.push([date, "Test app", "6786431781", "Impression", "", "iPhone", "26.0", "App Store Search", "Product Page", "2", "GB", "4"]);
          rows.push([date, "Test app", "6786431781", "Page view", "", "iPhone", "26.0", "App Store Search", "Product Page", "1", "GB", "1"]);
          if (dayIndex === 0) {
            rows.push([date, "Test app", "6786431781", "Impression", "", "iPhone", "26.0", "App Store Search", "Product Page", "8", "PT", "10"]);
            rows.push([date, "Test app", "6786431781", "Page view", "", "iPhone", "26.0", "App Store Search", "Product Page", "3", "PT", "4"]);
            rows.push([date, "Test app", "6786431781", "Tap", "", "iPhone", "26.0", "App Store Search", "Product Page", "2", "US", "2"]);
          }
        }
      }
      const bytes = gzipSync([fields.join("\t"), ...rows.map((values) => values.join("\t")), ""].join("\n"));
      return {
        bytes,
        metadata: {
          id: `${report}-${dayIndex}-0`,
          attributes: {
            url: `https://segments.example/${report}/${dayIndex}/0`,
            sizeInBytes: bytes.length,
            checksum: createHash("md5").update(bytes).digest("hex"),
          },
        },
      };
    }

    context.mock.method(globalThis, "fetch", async (input) => {
      const url = new URL(input);
      if (url.hostname === "segments.example") {
        const [, report, dayIndex] = url.pathname.split("/");
        return new Response(makeSegment(report, Number(dayIndex)).bytes);
      }
      if (url.pathname.endsWith("/analyticsReportRequests")) return json({ data: [{ id: "request", attributes: { accessType: "ONGOING" } }] });
      if (url.pathname.endsWith("/reports")) return json({ data: reports });
      const instances = url.pathname.match(/\/analyticsReports\/([^/]+)\/instances$/);
      if (instances) {
        const report = instances[1];
        const lag = report === "discovery" ? 3 : 2;
        const data = dates.map((date, dayIndex) => {
          const proc = new Date(`${date}T00:00:00.000Z`);
          proc.setUTCDate(proc.getUTCDate() + lag);
          return { id: `${report}-${dayIndex}`, attributes: { granularity: "DAILY", processingDate: proc.toISOString().slice(0, 10) } };
        });
        return json({ data });
      }
      const segments = url.pathname.match(/\/analyticsReportInstances\/(downloads|discovery)-(\d+)\/segments$/);
      if (segments) {
        const [, report, dayIndex] = segments;
        return json({ data: [makeSegment(report, Number(dayIndex)).metadata], meta: { paging: { total: 1 } } });
      }
      assert.fail(`Unexpected mocked Apple path: ${url.pathname}`);
    });
  }

  await t.test("7-day report missing 2026-12-02 keeps status partial and value null while exposing observed totals and sorted territories", async (context) => {
    mockSevenDaySource(context, { omitDate: "2026-12-02" });
    const report = await readApple(args);

    assert.equal(report.status, "partial");
    assert.equal(report.downloads.status, "partial");
    assert.equal(report.downloads.observedDays, 6);
    assert.equal(report.downloads.requestedDays, 7);
    assert.equal(report.downloads.ingestion.coverage.observedDays, 6);
    assert.equal(report.downloads.ingestion.coverage.requestedDays, 7);
    assert.deepEqual(report.downloads.ingestion.coverage.missingDates, ["2026-12-02"]);

    assert.equal(report.downloads.metrics.firstTimeDownloads.status, "partial");
    assert.equal(report.downloads.metrics.firstTimeDownloads.value, null);
    assert.equal(report.downloads.metrics.firstTimeDownloads.observedValue, 21);
    assert.equal(report.downloads.metrics.redownloads.status, "partial");
    assert.equal(report.downloads.metrics.redownloads.value, null);
    assert.equal(report.downloads.metrics.redownloads.observedValue, 3);
    assert.equal(report.downloads.metrics.totalDownloads.status, "partial");
    assert.equal(report.downloads.metrics.totalDownloads.value, null);
    assert.equal(report.downloads.metrics.totalDownloads.observedValue, 24);

    assert.deepEqual(report.downloads.territories, [
      { territory: "US", firstTimeDownloads: 12, redownloads: 2, totalDownloads: 14 },
      { territory: "GB", firstTimeDownloads: 6, redownloads: null, totalDownloads: 6 },
      { territory: "PT", firstTimeDownloads: 3, redownloads: 1, totalDownloads: 4 },
    ]);

    assert.equal(report.discovery.status, "partial");
    assert.equal(report.discovery.observedDays, 6);
    assert.equal(report.discovery.requestedDays, 7);
    assert.equal(report.discovery.metrics.impressions.value, null);
    assert.equal(report.discovery.metrics.impressions.observedValue, 76);
    assert.equal(report.discovery.metrics.pageViews.value, null);
    assert.equal(report.discovery.metrics.pageViews.observedValue, 28);
    assert.equal(report.discovery.metrics.taps.value, null);
    assert.equal(report.discovery.metrics.taps.observedValue, 2);

    assert.deepEqual(report.discovery.territories, [
      { territory: "US", impressions: 42, pageViews: 18, taps: 2 },
      { territory: "GB", impressions: 24, pageViews: 6, taps: null },
      { territory: "PT", impressions: 10, pageViews: 4, taps: null },
    ]);

    const summary = summarizeAppleObserved(report, { maxTerritories: 2 });
    assert.equal(summary.hasObservedData, true);
    assert.equal(summary.observedDays, 6);
    assert.equal(summary.requestedDays, 7);
    assert.equal(summary.totalTerritoryCount, 3);
    assert.deepEqual(summary.territories, [
      { territory: "US", firstTimeDownloads: 12, redownloads: 2, totalDownloads: 14, impressions: 42, pageViews: 18, taps: 2 },
      { territory: "GB", firstTimeDownloads: 6, redownloads: null, totalDownloads: 6, impressions: 24, pageViews: 6, taps: null },
    ]);
  });

  await t.test("complete 7-day report returns both value and observedValue cleanly", async (context) => {
    mockSevenDaySource(context, { omitDate: null });
    const report = await readApple(args);

    assert.equal(report.status, "ok");
    assert.equal(report.downloads.status, "ok");
    assert.equal(report.downloads.observedDays, 7);
    assert.equal(report.downloads.requestedDays, 7);
    assert.deepEqual(report.downloads.metrics.firstTimeDownloads, { value: 24, observedValue: 24, status: "observed" });
    assert.deepEqual(report.downloads.metrics.redownloads, { value: 3, observedValue: 3, status: "observed" });
    assert.deepEqual(report.downloads.metrics.totalDownloads, { value: 27, observedValue: 27, status: "observed" });
    assert.deepEqual(report.downloads.territories.map((row) => [row.territory, row.totalDownloads]), [
      ["US", 16],
      ["GB", 7],
      ["PT", 4],
    ]);

    assert.equal(report.discovery.status, "ok");
    assert.equal(report.discovery.observedDays, 7);
    assert.equal(report.discovery.requestedDays, 7);
    assert.deepEqual(report.discovery.metrics.impressions, { value: 87, observedValue: 87, status: "observed" });
    assert.deepEqual(report.discovery.metrics.pageViews, { value: 32, observedValue: 32, status: "observed" });
    assert.deepEqual(report.discovery.metrics.taps, { value: 2, observedValue: 2, status: "observed" });
  });
});

test("GA4 locale rows sum events and count distinct returned paths", () => {
  const views = "app_store_promotion_view";
  const clicks = "app_store_click";
  const pageBreakdown = { status: "ok", rows: [
    [views, "/ja/a", 7], [views, "/ja/b", 3], [clicks, "/ja/a", 2],
    [views, "/es", 4], [clicks, "/es/a", 1], [views, "/de/a", 5],
    [views, "/", 2], [views, "/japan", 3], [clicks, "/", 0], [views, "(not set)", 1],
  ].map(([eventName, pagePath, value]) => ({
    eventName, pagePath, users: { value: 1, status: "observed" }, events: { value, status: value === 0 ? "zero" : "observed" },
  })) };
  const localeBreakdown = summarizeLocaleBreakdown(pageBreakdown, false);
  assert.equal(localeBreakdown.status, "ok");
  assert.deepEqual(localeBreakdown.rows.map(({ locale, pageCount, events }) => [locale, pageCount, events[views].value, events[clicks].value]), [
    ["de", 1, 5, null], ["en", 2, 6, 0], ["es", 2, 4, 1], ["ja", 2, 10, 2],
  ]);
  assert.equal(localeBreakdown.rows[0].events[clicks].status, "missing");
  assert.equal(localeBreakdown.rows[1].events[clicks].status, "zero");
  assert.equal(localeBreakdown.rows.some((row) => "users" in row), false);
  const args = { startDate: "2026-09-15", endDate: "2026-09-18" };
  const ga4 = { status: "ok", events: {}, campaignAttribution: { status: "missing", rows: [] }, localeBreakdown };
  const report = buildNormalizedReport(args, ga4, { status: "unavailable" });
  assert.deepEqual(report.webLocaleBreakdown, localeBreakdown);
  const markdown = renderMarkdown(report);
  assert.match(markdown, /## GA4 website events by locale/);
  assert.match(markdown, /\| ja \| 10 \| 2 \| 2 \|/);
  assert.match(markdown, /\| en \| 6 \| 0 \| 2 \|/);
  assert.match(markdown, /\| de \| 5 \| n\/a \(missing\) \| 1 \|/);
});

test("GA4 locale event totals stay unknown for truncated or incomplete rows", () => {
  const eventName = "app_store_promotion_view";
  const pageBreakdown = { status: "ok", rows: [
    { eventName, pagePath: "/ja/a", events: { value: 4, status: "observed" } },
    { eventName, pagePath: "/ja/b", events: { value: null, status: "missing" } },
  ] };
  const incomplete = summarizeLocaleBreakdown(pageBreakdown, false);
  assert.equal(incomplete.rows[0].events[eventName].status, "partial");
  assert.equal(incomplete.rows[0].events[eventName].value, null);

  const truncated = summarizeLocaleBreakdown(pageBreakdown, true);
  assert.equal(truncated.status, "partial");
  assert.equal(truncated.missingReason, "ga4_rows_truncated");
  assert.equal(truncated.rows[0].pageCount, 2);
  for (const count of Object.values(truncated.rows[0].events)) {
    assert.deepEqual(count, { value: null, status: "partial", missingReason: "ga4_rows_truncated" });
  }
});

test("normalized output surfaces truncation and never computes ratios from partial metrics", () => {
  const observed = (value) => ({ value, status: "observed" });
  const ga4 = {
    status: "ok",
    websiteUsers: observed(100),
    events: { app_store_promotion_view: { users: observed(50), events: observed(60) }, app_store_click: { users: observed(5), events: observed(8) } },
    dataQuality: { totals: { truncated: true, returnedRows: 1, rowCount: 2 }, website: { truncated: true, returnedRows: 1, rowCount: 2 } },
    campaignAttribution: { status: "missing", rows: [] },
  };
  const report = buildNormalizedReport({ startDate: "2026-09-15", endDate: "2026-09-18" }, ga4, { status: "unavailable" });
  assert.equal(report.funnel.steps[0].users.value, null);
  assert.equal(report.funnel.steps[1].users.value, null);
  assert.equal(report.funnel.conversionRates.promotionViewToClickUsers.value, null);
  const markdown = renderMarkdown(report);
  assert.match(markdown, /ga4_rows_truncated/);
  assert.match(markdown, /returned rows: 1\/2/);
  assert.match(markdown, /n\/a \(partial\)/);
});
