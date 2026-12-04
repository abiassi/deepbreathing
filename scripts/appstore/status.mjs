#!/usr/bin/env node
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";
import {
  APP_ID,
  createAscClient,
  readApp,
  readVersions,
  resourcePath,
} from "./asc-client.mjs";

const ITUNES_LOOKUP_ORIGIN = "https://itunes.apple.com/lookup";

export function parseStatusArgs(args = []) {
  const { values } = parseArgs({
    args,
    options: {
      country: { type: "string", default: "us" },
      json: { type: "boolean", default: false },
    },
  });
  const country = values.country.trim().toLowerCase();
  if (!/^[a-z]{2}$/.test(country)) {
    throw new Error(`Invalid --country "${values.country}". Use a 2-letter ISO storefront code (e.g. us, pt, jp).`);
  }
  return { country, json: Boolean(values.json) };
}

async function readReviewSubmissions(client, appId) {
  const rows = await client.collection(resourcePath("apps", appId, "reviewSubmissions"), {
    "filter[platform]": "IOS",
    limit: 20,
  });
  return rows
    .map(({ id, attributes }) => ({
      id,
      state: attributes?.state ?? "UNKNOWN",
      platform: attributes?.platform ?? "IOS",
      submittedDate: attributes?.submittedDate ?? null,
    }))
    .sort((a, b) => (b.submittedDate ?? "").localeCompare(a.submittedDate ?? "", "en"));
}

async function readLatestTestFlightBuild(client, appId) {
  const response = await client.get("/v1/builds", {
    "filter[app]": appId,
    sort: "-uploadedDate",
    limit: 5,
    include: "preReleaseVersion",
  });
  const rows = Array.isArray(response?.data) ? response.data : [];
  if (!rows.length) return null;
  const preReleaseById = new Map(
    (Array.isArray(response?.included) ? response.included : [])
      .filter((item) => item?.type === "preReleaseVersions" && item?.id)
      .map((item) => [item.id, item.attributes?.version ?? null]),
  );
  const [latest] = rows;
  const preReleaseId = latest.relationships?.preReleaseVersion?.data?.id ?? null;
  return {
    id: latest.id,
    version: preReleaseId ? (preReleaseById.get(preReleaseId) ?? null) : null,
    buildNumber: latest.attributes?.version ?? null,
    processingState: latest.attributes?.processingState ?? "UNKNOWN",
    uploadedDate: latest.attributes?.uploadedDate ?? null,
    expired: Boolean(latest.attributes?.expired),
  };
}

async function readItunesLookup(appId, country, fetchImpl = globalThis.fetch) {
  const url = `${ITUNES_LOOKUP_ORIGIN}?id=${encodeURIComponent(appId)}&country=${encodeURIComponent(country)}`;
  let response;
  try {
    response = await fetchImpl(url, {
      method: "GET",
      headers: { Accept: "application/json" },
      signal: AbortSignal.timeout(15_000),
    });
  } catch (error) {
    return {
      country,
      found: false,
      version: null,
      releaseDate: null,
      trackName: null,
      bundleId: null,
      error: error instanceof Error ? error.message : "iTunes Lookup request failed.",
    };
  }
  if (!response.ok) {
    return {
      country,
      found: false,
      version: null,
      releaseDate: null,
      trackName: null,
      bundleId: null,
      error: `iTunes Lookup returned HTTP ${response.status}.`,
    };
  }
  const payload = await response.json();
  const match = Array.isArray(payload?.results) ? payload.results[0] : null;
  if (!match) {
    return {
      country,
      found: false,
      version: null,
      releaseDate: null,
      trackName: null,
      bundleId: null,
      error: null,
    };
  }
  return {
    country,
    found: true,
    version: match.version ?? null,
    releaseDate: match.currentVersionReleaseDate ?? null,
    trackName: match.trackName ?? null,
    bundleId: match.bundleId ?? null,
    error: null,
  };
}

export async function fetchAppStoreStatus({
  appId = APP_ID,
  country = "us",
  clientOptions,
  fetchImpl = clientOptions?.fetchImpl ?? globalThis.fetch,
} = {}) {
  const client = createAscClient({ ...clientOptions, allowWrites: false });
  const [app, versionSelection, reviewSubmissions, latestTestFlightBuild, itunes] = await Promise.all([
    readApp(client, appId),
    readVersions(client, appId),
    readReviewSubmissions(client, appId),
    readLatestTestFlightBuild(client, appId),
    readItunesLookup(appId, country, fetchImpl),
  ]);

  const liveAscVersion = versionSelection.published?.version ?? null;
  const propagationMismatch = Boolean(
    liveAscVersion && itunes.found && itunes.version && itunes.version !== liveAscVersion,
  );

  return {
    checkedAt: new Date().toISOString(),
    app,
    versions: versionSelection.records,
    publishedVersion: versionSelection.published,
    editableVersion: versionSelection.target?.editable ? versionSelection.target : null,
    reviewSubmissions,
    latestTestFlightBuild,
    itunes,
    propagationMismatch,
  };
}

export function formatAppStoreStatus(status) {
  const lines = [
    `App Store Status — ${status.app.name} (${status.app.id}, ${status.app.bundleId})`,
  ];

  if (status.itunes.error) {
    lines.push(`Public iTunes Lookup (${status.itunes.country}): error (${status.itunes.error})`);
  } else if (!status.itunes.found) {
    lines.push(`Public iTunes Lookup (${status.itunes.country}): not found`);
  } else {
    const release = status.itunes.releaseDate ? ` (released ${status.itunes.releaseDate})` : "";
    const lagNote = status.propagationMismatch
      ? ` [LAGS ASC published ${status.publishedVersion?.version}]`
      : "";
    lines.push(`Public iTunes Lookup (${status.itunes.country}): v${status.itunes.version}${release}${lagNote}`);
  }

  lines.push("ASC iOS Versions:");
  if (!status.versions.length) {
    lines.push("  none");
  } else {
    for (const version of status.versions) {
      const editFlag = version.editable ? " [editable]" : "";
      const created = version.createdDate ? ` created ${version.createdDate}` : "";
      lines.push(`  - v${version.version ?? "?"}: ${version.state}${editFlag}${created}`);
    }
  }

  lines.push("ASC Review Submissions:");
  if (!status.reviewSubmissions.length) {
    lines.push("  none");
  } else {
    for (const submission of status.reviewSubmissions.slice(0, 5)) {
      const submitted = submission.submittedDate ? ` submitted ${submission.submittedDate}` : "";
      lines.push(`  - ${submission.state}${submitted} (${submission.id})`);
    }
  }

  lines.push("Latest TestFlight Build:");
  if (!status.latestTestFlightBuild) {
    lines.push("  none");
  } else {
    const build = status.latestTestFlightBuild;
    const versionLabel = build.version ? `v${build.version} (${build.buildNumber ?? "?"})` : `build ${build.buildNumber ?? "?"}`;
    const expired = build.expired ? " [expired]" : "";
    const uploaded = build.uploadedDate ? ` uploaded ${build.uploadedDate}` : "";
    lines.push(`  - ${versionLabel}: ${build.processingState}${expired}${uploaded}`);
  }

  return lines.join("\n");
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const options = parseStatusArgs(process.argv.slice(2));
  fetchAppStoreStatus({ country: options.country }).then((status) => {
    console.log(options.json ? JSON.stringify(status, null, 2) : formatAppStoreStatus(status));
  }).catch((error) => {
    console.error(error.message);
    process.exitCode = 1;
  });
}
