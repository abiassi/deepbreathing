import assert from "node:assert/strict";
import { createHash, generateKeyPairSync } from "node:crypto";
import { cpSync, mkdtempSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import test from "node:test";
import { jwtVerify } from "jose";
import { APP_ID, createAscClient, metadataDirectory } from "../appstore/asc-client.mjs";
import { syncMetadata } from "../appstore/sync-asc-metadata.mjs";
import { inspectScreenshot, syncScreenshots } from "../appstore/sync-asc-screenshots.mjs";

const ORIGIN = "https://api.appstoreconnect.apple.com";
const appPath = `/v1/apps/${APP_ID}`;
const versionLocales = "/v1/appStoreVersions/version/appStoreVersionLocalizations";
const infoLocales = "/v1/appInfos/info/appInfoLocalizations";
const setPath = "/v1/appStoreVersionLocalizations/en-version/appScreenshotSets";
const screenshots = "/v1/appScreenshotSets/set/appScreenshots";
const screenshotOrder = "/v1/appScreenshotSets/set/relationships/appScreenshots";
const applyFlags = ["--apply", "--confirm-live-asc"];
const usOnly = ["--locales", "en-US"];
const { publicKey, privateKey } = generateKeyPairSync("ec", { namedCurve: "prime256v1" });
const credentials = {
  ASC_KEY_ID: "test-key",
  ASC_ISSUER_ID: "test-issuer",
  ASC_PRIVATE_KEY: privateKey.export({ type: "pkcs8", format: "pem" }).replace(/\n/g, "\\n"),
};
const english = JSON.parse(readFileSync(new URL("en-US.json", metadataDirectory), "utf8"));
const flatFolder = new URL("../../docs/appstore/screenshots/marketing/asc-upload/", import.meta.url);
const fixtureFiles = readdirSync(flatFolder).filter((file) => file.endsWith(".png")).sort();
const md5 = (bytes) => createHash("md5").update(bytes).digest("hex");
const files = fixtureFiles.map((name) => {
  const bytes = readFileSync(new URL(name, flatFolder));
  return { name, bytes, md5: md5(bytes) };
});

function tempFolder(t) {
  const directory = mkdtempSync(join(tmpdir(), "dbe-asc-sync-"));
  t.after(() => rmSync(directory, { recursive: true, force: true }));
  return directory;
}

function screenshotFolder(t) {
  const directory = tempFolder(t);
  const localized = join(directory, "en-US");
  mkdirSync(localized);
  for (const file of files) writeFileSync(join(localized, file.name), file.bytes);
  return directory;
}

function resource(id, attributes) {
  return { id, attributes };
}

function mockApi(routes) {
  const seen = [];
  const fetchImpl = async (target, options) => {
    const url = new URL(target);
    const path = url.origin === ORIGIN ? url.pathname : url.href;
    const { method, headers, body } = options;
    const key = `${method} ${path}`;
    const call = { key, method, url, headers: new Headers(headers), body };
    seen.push(call);
    const route = routes[key];
    if (!route) return new Response("Unexpected mock route", { status: 501 });
    const data = typeof route === "function" ? await route(call) : route;
    if (data instanceof Response) return data;
    if (data === 204) return new Response(null, { status: data });
    return Response.json({ data });
  };
  return { seen, clientOptions: { env: credentials, fetchImpl, wait: async () => {} } };
}

function metadataRoutes({ published = false } = {}) {
  const infoState = published ? "READY_FOR_DISTRIBUTION" : "PREPARE_FOR_SUBMISSION";
  const versionState = published ? "READY_FOR_SALE" : "DEVELOPER_REJECTED";
  return {
    [`GET ${appPath}`]: resource(APP_ID, { name: "Deep Breathing", bundleId: "com.deepbreathing.app" }),
    [`GET ${appPath}/appInfos`]: [resource("info", { state: infoState })],
    [`GET ${appPath}/appStoreVersions`]: ({ url }) => {
      assert.equal(url.searchParams.get("filter[platform]"), "IOS");
      return [resource("version", { appStoreState: versionState, versionString: "1.2.0" })];
    },
    [`GET ${infoLocales}`]: [resource("en-info", { locale: "en-US", ...english.appInfo, privacyPolicyUrl: null })],
    [`GET ${versionLocales}`]: [resource("en-version", { locale: "en-US", ...english.version, description: "Current description" })],
  };
}

test("metadata default dry-run compares both groups, reports all remote locales, and uses only GET", async () => {
  const routes = metadataRoutes();
  routes[`GET ${infoLocales}`].push(resource("pt-info", { locale: "pt-PT" }));
  const { seen, clientOptions } = mockApi(routes);
  const report = await syncMetadata(["--locales", "en-US,ja", "--json"], { clientOptions });
  assert.equal(report.mode, "dry-run");
  assert.equal(report.app.id, APP_ID);
  assert.equal(report.version.target.state, "DEVELOPER_REJECTED");
  assert.deepEqual(report.appInfo.existingLocales, ["en-US", "pt-PT"]);
  assert.deepEqual(report.appInfo.localizations[0], {
    locale: "en-US", id: "en-info", action: "update",
    changes: { privacyPolicyUrl: { current: null, desired: english.appInfo.privacyPolicyUrl } },
  });
  assert.equal(report.appInfo.localizations[1].action, "create");
  assert.deepEqual(report.version.localizations[0].changes, {
    description: { current: "Current description", desired: english.version.description },
  });
  assert.equal(report.version.localizations[1].action, "create");
  assert.ok(seen.length && seen.every(({ method }) => method === "GET"));
});

test("metadata validates the complete directory before any fetch even when selecting a different locale", async (t) => {
  const directory = tempFolder(t);
  cpSync(fileURLToPath(metadataDirectory), directory, { recursive: true });
  const japaneseFile = join(directory, "ja.json");
  const invalid = JSON.parse(readFileSync(japaneseFile, "utf8"));
  invalid.appInfo.name = "";
  writeFileSync(japaneseFile, JSON.stringify(invalid));
  const { seen, clientOptions } = mockApi(metadataRoutes());
  await assert.rejects(syncMetadata([...usOnly, ...applyFlags], { directory, clientOptions }), /Store metadata validation failed[\s\S]*ja\.json appInfo\.name/);
  assert.deepEqual(seen, []);
});

test("both sync CLIs require the two write flags together", async () => {
  const { seen, clientOptions } = mockApi({});
  for (const sync of [syncMetadata, syncScreenshots]) {
    for (const args of [["--apply"], ["--confirm-live-asc"]]) {
      await assert.rejects(sync(args, { clientOptions }), /require both --apply and --confirm-live-asc/);
    }
    await assert.rejects(sync(["--dry-run", ...applyFlags], { clientOptions }), /Choose either/);
  }
  assert.deepEqual(seen, []);
});

test("metadata reports published records and refuses apply without both editable targets", async () => {
  const { seen, clientOptions } = mockApi(metadataRoutes({ published: true }));
  const report = await syncMetadata(usOnly, { clientOptions });
  assert.equal(report.appInfo.target.editable, false);
  assert.equal(report.version.target.state, "READY_FOR_SALE");
  assert.deepEqual(report.version.publishedLocales, ["en-US"]);
  await assert.rejects(syncMetadata([...usOnly, ...applyFlags], { clientOptions }), /requires editable app info and iOS version/);
  assert.ok(seen.length && seen.every(({ method }) => method === "GET"));
});

test("metadata apply patches changed fields and creates missing locales on their respective editable records", async () => {
  const { seen, clientOptions } = mockApi({
    ...metadataRoutes(),
    "PATCH /v1/appInfoLocalizations/en-info": 204,
    "PATCH /v1/appStoreVersionLocalizations/en-version": 204,
    "POST /v1/appInfoLocalizations": 204,
    "POST /v1/appStoreVersionLocalizations": 204,
  });
  await syncMetadata(["--locales", "en-US,ja", ...applyFlags], { clientOptions });
  const writes = seen.filter(({ method }) => method !== "GET");
  assert.deepEqual(writes.map(({ key }) => key), [
    "PATCH /v1/appInfoLocalizations/en-info", "POST /v1/appInfoLocalizations",
    "PATCH /v1/appStoreVersionLocalizations/en-version", "POST /v1/appStoreVersionLocalizations",
  ]);
  assert.deepEqual(JSON.parse(writes[0].body).data.attributes, { privacyPolicyUrl: english.appInfo.privacyPolicyUrl });
  assert.deepEqual(JSON.parse(writes[2].body).data.attributes, { description: english.version.description });
  for (const [index, relation, type, id] of [[1, "appInfo", "appInfos", "info"], [3, "appStoreVersion", "appStoreVersions", "version"]]) {
    const { data } = JSON.parse(writes[index].body);
    assert.equal(data.attributes.locale, "ja");
    assert.deepEqual(data.relationships, { [relation]: { data: { type, id } } });
  }
});

test("metadata apply re-fetches version localizations after creating appInfoLocalizations so auto-created ASC stubs are patched instead of 409", async () => {
  const remoteVersionLocales = [
    resource("en-version", { locale: "en-US", ...english.version }),
  ];
  const routes = {
    ...metadataRoutes(),
    [`GET ${infoLocales}`]: [resource("en-info", { locale: "en-US", ...english.appInfo })],
    [`GET ${versionLocales}`]: () => [...remoteVersionLocales],
    "POST /v1/appInfoLocalizations": ({ body }) => {
      const { data } = JSON.parse(body);
      const locale = data.attributes.locale;
      remoteVersionLocales.push(resource(`${locale}-version-stub`, { locale }));
      return 204;
    },
    "POST /v1/appStoreVersionLocalizations": ({ body }) => {
      const { data } = JSON.parse(body);
      if (remoteVersionLocales.some((row) => row.attributes.locale === data.attributes.locale)) {
        return new Response("Conflict: stub localization already exists", { status: 409 });
      }
      return 204;
    },
    "PATCH /v1/appStoreVersionLocalizations/ja-version-stub": 204,
  };
  const { seen, clientOptions } = mockApi(routes);
  const report = await syncMetadata(["--locales", "en-US,ja", ...applyFlags], { clientOptions });
  const writes = seen.filter(({ method }) => method !== "GET");
  assert.deepEqual(writes.map(({ key }) => key), [
    "POST /v1/appInfoLocalizations",
    "PATCH /v1/appStoreVersionLocalizations/ja-version-stub",
  ]);
  assert.equal(report.version.localizations.find((item) => item.locale === "ja")?.action, "update");
  assert.equal(report.version.localizations.find((item) => item.locale === "ja")?.id, "ja-version-stub");
});

test("ASC client verifies the JWT contract, retries GETs, and rejects off-origin pagination without following it", async () => {
  let attempts = 0;
  let verifiedJwt = false;
  const { seen, clientOptions } = mockApi({
    "GET /v1/page": async ({ headers, url }) => {
      if (++attempts === 1) return new Response(null, { status: 429, headers: { "Retry-After": "0" } });
      if (attempts === 2) return new Response(null, { status: 503 });
      const { payload, protectedHeader } = await jwtVerify(headers.get("authorization").slice(7), publicKey, {
        issuer: "test-issuer", audience: "appstoreconnect-v1", algorithms: ["ES256"],
      });
      verifiedJwt = true;
      assert.equal(protectedHeader.kid, "test-key");
      assert.equal(payload.exp - payload.iat, 19 * 60);
      if (url.searchParams.has("cursor")) return Response.json({
        data: [resource("two")], links: { next: "https://other.invalid/v1/page" },
      });
      return Response.json({ data: [resource("one")], links: { next: `${ORIGIN}/v1/page?cursor=two` } });
    },
  });
  const client = createAscClient(clientOptions);
  await assert.rejects(client.collection("/v1/page"), /outside the App Store Connect v1 API/);
  assert.equal(verifiedJwt, true);
  assert.equal(attempts, 4);
  assert.ok(seen.every(({ url }) => url.origin === ORIGIN));
  assert.throws(() => client.write("POST", "/v1/appScreenshots", {}), /write is not enabled/);
});

test("screenshot PNG checks reject incorrect dimensions, alpha, and truncated input", () => {
  const [file] = files;
  assert.equal(inspectScreenshot(file.bytes, file.name), file.md5);
  assert.match(file.md5, /^[a-f0-9]{32}$/);
  const wrongSize = Buffer.from(file.bytes);
  wrongSize.writeUInt32BE(1290, 16);
  assert.throws(() => inspectScreenshot(wrongSize, file.name), /1284×2778/);
  const alpha = Buffer.from(file.bytes);
  alpha[25] = 6;
  assert.throws(() => inspectScreenshot(alpha, file.name), /24-bit RGB/);
  assert.throws(() => inspectScreenshot(file.bytes.subarray(0, -4), file.name), /incomplete PNG/);
});

function liveScreenshot(id, index, state = "COMPLETE") {
  return resource(id, { fileName: files[index].name, sourceFileChecksum: files[index].md5, assetDeliveryState: { state } });
}

function screenshotRoutes() {
  const old = resource("old", { fileName: "old.png", sourceFileChecksum: "f".repeat(32), assetDeliveryState: { state: "COMPLETE" } });
  return {
    ...metadataRoutes(),
    [`GET ${setPath}`]: ({ url }) => {
      assert.equal(url.searchParams.get("filter[screenshotDisplayType]"), "APP_IPHONE_65");
      return [resource("set", { screenshotDisplayType: "APP_IPHONE_65" })];
    },
    [`GET ${screenshots}`]: [liveScreenshot("f2", 1), liveScreenshot("f3", 2), old, liveScreenshot("f4", 3), liveScreenshot("f5", 4)],
    [`GET ${screenshotOrder}`]: ["old", "f3", "f2", "f4", "f5"].map((id) => resource(id)),
  };
}

test("screenshot dry-run uses the remote relationship order, reuses matching MD5s, and does not write", async (t) => {
  const directory = screenshotFolder(t);
  const { seen, clientOptions } = mockApi(screenshotRoutes());
  const { plans: [plan] } = await syncScreenshots(usOnly, { directory, clientOptions });
  assert.equal(plan.liveCount, 5);
  assert.equal(plan.desiredCount, 6);
  assert.equal(plan.updateOrder, true);
  assert.deepEqual(plan.frames.map(({ action }) => action), ["replace", "skip", "skip", "skip", "skip", "create"]);
  assert.deepEqual(plan.frames.map(({ existing }) => existing?.position), [1, 3, 2, 4, 5, undefined]);
  assert.ok(seen.length && seen.every(({ method }) => method === "GET"));
});

test("bad local PNGs fail before ASC requests", async (t) => {
  const directory = screenshotFolder(t);
  const invalid = Buffer.from(files[0].bytes);
  invalid[25] = 6;
  writeFileSync(join(directory, "en-US", files[0].name), invalid);
  const { seen, clientOptions } = mockApi({});
  await assert.rejects(syncScreenshots([...usOnly, ...applyFlags], { directory, clientOptions }), /24-bit RGB/);
  assert.deepEqual(seen, []);
});

function uploadRoutes({ fail = false } = {}) {
  const routes = screenshotRoutes();
  const bySize = new Map([0, 5].map((index) => [files[index].name, index]));
  routes["POST /v1/appScreenshots"] = ({ body }) => {
    const { data } = JSON.parse(body);
    const index = bySize.get(data.attributes.fileName);
    assert.equal(data.attributes.fileSize, files[index].bytes.length);
    assert.deepEqual(data.relationships.appScreenshotSet.data, { type: "appScreenshotSets", id: "set" });
    const middle = Math.floor(data.attributes.fileSize / 2);
    return resource(`new${index + 1}`, {
      uploadOperations: [[0, middle], [middle, data.attributes.fileSize]].map(([offset, end], part) => ({
        method: "PUT", url: `https://upload.invalid/frame-${index + 1}/part-${part + 1}`, offset, length: end - offset,
        requestHeaders: [{ name: "Content-Type", value: "application/octet-stream" }],
      })),
    });
  };
  for (const index of [0, 5]) {
    const id = `new${index + 1}`;
    const { bytes } = files[index];
    const middle = Math.floor(bytes.length / 2);
    for (const [part, expected] of [bytes.subarray(0, middle), bytes.subarray(middle)].entries()) {
      routes[`PUT https://upload.invalid/frame-${index + 1}/part-${part + 1}`] = ({ headers, body }) => {
        assert.equal(headers.get("authorization"), null);
        assert.equal(headers.get("content-type"), "application/octet-stream");
        assert.ok(body.equals(expected));
        return 204;
      };
    }
    routes[`PATCH /v1/appScreenshots/${id}`] = ({ body }) => {
      assert.deepEqual(JSON.parse(body).data.attributes, { sourceFileChecksum: files[index].md5, uploaded: true });
      return liveScreenshot(id, index, "UPLOAD_COMPLETE");
    };
    let polls = 0;
    routes[`GET /v1/appScreenshots/${id}`] = () => liveScreenshot(id, index,
      fail ? "FAILED" : ++polls === 1 ? "UPLOAD_COMPLETE" : "COMPLETE");
  }
  routes["DELETE /v1/appScreenshots/old"] = 204;
  routes[`PATCH ${screenshotOrder}`] = ({ body }) => {
    assert.deepEqual(JSON.parse(body).data,
      ["new1", "f2", "f3", "f4", "f5", "new6"].map((id) => ({ type: "appScreenshots", id })));
    return 204;
  };
  return routes;
}

test("screenshot apply reserves, uploads exactly the byte ranges, commits, then polls before deletion and reorder", async (t) => {
  const directory = screenshotFolder(t);
  const { seen, clientOptions } = mockApi(uploadRoutes());
  await syncScreenshots([...usOnly, ...applyFlags], { directory, clientOptions, wait: async () => {} });
  const calls = seen.map(({ key }) => key);
  assert.deepEqual(calls.slice(calls.indexOf("POST /v1/appScreenshots")), [
    "POST /v1/appScreenshots",
    "PUT https://upload.invalid/frame-1/part-1", "PUT https://upload.invalid/frame-1/part-2",
    "PATCH /v1/appScreenshots/new1", "GET /v1/appScreenshots/new1", "GET /v1/appScreenshots/new1",
    "DELETE /v1/appScreenshots/old",
    "POST /v1/appScreenshots",
    "PUT https://upload.invalid/frame-6/part-1", "PUT https://upload.invalid/frame-6/part-2",
    "PATCH /v1/appScreenshots/new6", "GET /v1/appScreenshots/new6", "GET /v1/appScreenshots/new6",
    `PATCH ${screenshotOrder}`,
  ]);
});

test("a failed replacement keeps the old screenshot and leaves order untouched", async (t) => {
  const directory = screenshotFolder(t);
  const { seen, clientOptions } = mockApi(uploadRoutes({ fail: true }));
  await assert.rejects(syncScreenshots([...usOnly, ...applyFlags], { directory, clientOptions }), /failed to process/);
  assert.ok(!seen.some(({ method, key }) => method === "DELETE" || key === `PATCH ${screenshotOrder}`));
});
