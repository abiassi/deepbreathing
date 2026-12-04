import assert from "node:assert/strict";
import { generateKeyPairSync } from "node:crypto";
import test from "node:test";
import { APP_ID } from "../appstore/asc-client.mjs";
import {
  fetchAppStoreStatus,
  formatAppStoreStatus,
  parseStatusArgs,
} from "../appstore/status.mjs";

const ORIGIN = "https://api.appstoreconnect.apple.com";
const { privateKey } = generateKeyPairSync("ec", { namedCurve: "prime256v1" });
const credentials = {
  ASC_KEY_ID: "test-key",
  ASC_ISSUER_ID: "test-issuer",
  ASC_PRIVATE_KEY: privateKey.export({ type: "pkcs8", format: "pem" }).replace(/\n/g, "\\n"),
};

function mockFetch(routes) {
  const seen = [];
  const fetchImpl = async (target, options = {}) => {
    const url = new URL(target);
    const key = `${options.method ?? "GET"} ${url.origin === ORIGIN ? url.pathname : `${url.origin}${url.pathname}`}`;
    seen.push({ key, method: options.method ?? "GET", url });
    const handler = routes[key];
    if (!handler) return new Response(`Unexpected route: ${key}`, { status: 501 });
    const payload = typeof handler === "function" ? await handler(url) : handler;
    if (payload instanceof Response) return payload;
    return Response.json(payload);
  };
  return { seen, fetchImpl };
}

test("parseStatusArgs defaults to us and validates 2-letter storefront codes", () => {
  assert.deepEqual(parseStatusArgs([]), { country: "us", json: false });
  assert.deepEqual(parseStatusArgs(["--country", "PT", "--json"]), { country: "pt", json: true });
  assert.throws(() => parseStatusArgs(["--country", "usa"]), /2-letter ISO storefront code/);
});

test("fetchAppStoreStatus aggregates ASC versions, review submissions, latest TestFlight build, and iTunes lookup using GET only", async () => {
  const { seen, fetchImpl } = mockFetch({
    [`GET /v1/apps/${APP_ID}`]: {
      data: { id: APP_ID, attributes: { name: "Deep Breathing", bundleId: "com.deepbreathing.app" } },
    },
    [`GET /v1/apps/${APP_ID}/appStoreVersions`]: {
      data: [
        { id: "v-105", attributes: { versionString: "1.0.5", appVersionState: "WAITING_FOR_REVIEW", createdDate: "2026-12-03T10:00:00Z" } },
        { id: "v-104", attributes: { versionString: "1.0.4", appVersionState: "READY_FOR_DISTRIBUTION", createdDate: "2026-11-20T10:00:00Z" } },
      ],
    },
    [`GET /v1/apps/${APP_ID}/reviewSubmissions`]: {
      data: [
        { id: "sub-1", attributes: { state: "WAITING_FOR_REVIEW", platform: "IOS", submittedDate: "2026-12-03T11:00:00Z" } },
      ],
    },
    "GET /v1/builds": {
      data: [
        {
          id: "build-25",
          attributes: { version: "25", processingState: "VALID", uploadedDate: "2026-12-03T09:30:00Z", expired: false },
          relationships: { preReleaseVersion: { data: { type: "preReleaseVersions", id: "prv-105" } } },
        },
      ],
      included: [
        { type: "preReleaseVersions", id: "prv-105", attributes: { version: "1.0.5" } },
      ],
    },
    "GET https://itunes.apple.com/lookup": {
      resultCount: 1,
      results: [
        {
          version: "1.0.3",
          currentVersionReleaseDate: "2026-11-10T00:00:00Z",
          trackName: "Deep Breathing",
          bundleId: "com.deepbreathing.app",
        },
      ],
    },
  });

  const status = await fetchAppStoreStatus({
    country: "us",
    clientOptions: { env: credentials, fetchImpl, wait: async () => {} },
    fetchImpl,
  });

  assert.ok(seen.length >= 5 && seen.every((call) => call.method === "GET"));
  assert.equal(status.app.id, APP_ID);
  assert.equal(status.versions.length, 2);
  assert.equal(status.publishedVersion?.version, "1.0.4");
  assert.equal(status.editableVersion, null);
  assert.equal(status.reviewSubmissions[0].state, "WAITING_FOR_REVIEW");
  assert.deepEqual(status.latestTestFlightBuild, {
    id: "build-25",
    version: "1.0.5",
    buildNumber: "25",
    processingState: "VALID",
    uploadedDate: "2026-12-03T09:30:00Z",
    expired: false,
  });
  assert.equal(status.itunes.version, "1.0.3");
  assert.equal(status.propagationMismatch, true);

  const formatted = formatAppStoreStatus(status);
  assert.match(formatted, /Public iTunes Lookup \(us\): v1\.0\.3 .*\[LAGS ASC published 1\.0\.4\]/);
  assert.match(formatted, /v1\.0\.5: WAITING_FOR_REVIEW/);
  assert.match(formatted, /v1\.0\.4: READY_FOR_DISTRIBUTION/);
  assert.match(formatted, /WAITING_FOR_REVIEW submitted 2026-12-03T11:00:00Z \(sub-1\)/);
  assert.match(formatted, /v1\.0\.5 \(25\): VALID uploaded 2026-12-03T09:30:00Z/);
});

test("formatAppStoreStatus handles empty submissions, missing builds, and iTunes lookup failures cleanly", () => {
  const formatted = formatAppStoreStatus({
    checkedAt: "2026-12-04T00:00:00Z",
    app: { id: APP_ID, name: "Deep Breathing", bundleId: "com.deepbreathing.app" },
    versions: [{ id: "v1", version: "1.0.6", state: "PREPARE_FOR_SUBMISSION", editable: true, createdDate: "" }],
    publishedVersion: null,
    editableVersion: { id: "v1", version: "1.0.6", state: "PREPARE_FOR_SUBMISSION", editable: true },
    reviewSubmissions: [],
    latestTestFlightBuild: null,
    itunes: { country: "pt", found: false, version: null, releaseDate: null, trackName: null, bundleId: null, error: "iTunes Lookup returned HTTP 503." },
    propagationMismatch: false,
  });

  assert.match(formatted, /Public iTunes Lookup \(pt\): error \(iTunes Lookup returned HTTP 503\.\)/);
  assert.match(formatted, /v1\.0\.6: PREPARE_FOR_SUBMISSION \[editable\]/);
  assert.match(formatted, /ASC Review Submissions:\n  none/);
  assert.match(formatted, /Latest TestFlight Build:\n  none/);
});
