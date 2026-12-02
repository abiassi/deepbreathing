import { existsSync, readdirSync, readFileSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";
import { setTimeout as sleep } from "node:timers/promises";
import { parseArgs } from "node:util";
import { importPKCS8, SignJWT } from "jose";

export const APP_ID = "6786431781";
export const metadataDirectory = new URL("../../docs/appstore/localizations/", import.meta.url);
const BUNDLE_ID = "com.deepbreathing.app";
const ORIGIN = "https://api.appstoreconnect.apple.com";
const EDITABLE_STATES = ["PREPARE_FOR_SUBMISSION", "DEVELOPER_REJECTED", "REJECTED"];
const PUBLISHED_STATES = ["READY_FOR_DISTRIBUTION", "READY_FOR_SALE"];
const RETRY_DELAYS = [500, 1500, 4000];

export function parseSyncArgs(args) {
  const { values } = parseArgs({
    args,
    options: {
      "dry-run": { type: "boolean" },
      apply: { type: "boolean" },
      "confirm-live-asc": { type: "boolean" },
      locales: { type: "string" },
      json: { type: "boolean" },
    },
  });
  if (Boolean(values.apply) !== Boolean(values["confirm-live-asc"])) {
    throw new Error("App Store Connect writes require both --apply and --confirm-live-asc.");
  }
  if (values["dry-run"] && values.apply) throw new Error("Choose either --dry-run or --apply.");
  return { apply: Boolean(values.apply), locales: values.locales?.split(",") };
}

export function selectLocales(directory, requested) {
  const available = readdirSync(directory).filter((name) => name.endsWith(".json") && name !== "listings.json")
    .map((name) => name.slice(0, -5)).sort();
  if (!available.length) throw new Error("No local storefront JSON files found.");
  if (!requested) return available;
  const selected = [...new Set(requested.map((locale) => locale.trim()))];
  if (selected.some((locale) => !available.includes(locale))) {
    throw new Error(`Unknown storefront in --locales. Choose from ${available.join(", ")}.`);
  }
  return selected;
}

function credentials(env) {
  const value = (...names) => names.map((name) => env[name]?.trim()).find(Boolean);
  const resolvePath = (path) => path?.replace(/^~/, homedir());
  let keyId = value("ASC_KEY_ID", "APPSTORE_CONNECT_API_KEY_ID");
  let issuerId = value("ASC_ISSUER_ID", "APPSTORE_CONNECT_ISSUER_ID");
  let privateKey = value("ASC_PRIVATE_KEY", "APPSTORE_CONNECT_PRIVATE_KEY");
  let privateKeyPath = resolvePath(value("ASC_PRIVATE_KEY_PATH", "APPSTORE_CONNECT_PRIVATE_KEY_PATH"));

  if (!keyId && !issuerId && !privateKey && !privateKeyPath && env.ASC_CONFIG_FILE !== "") {
    const path = resolvePath(value("ASC_CONFIG_FILE") ?? join(homedir(), ".config/dbe-asc-analytics.json"));
    if (existsSync(path)) {
      let config;
      try {
        config = JSON.parse(readFileSync(path, "utf8"));
      } catch {
        throw new Error("App Store Connect credential config is unreadable.");
      }
      const configValue = (name) => typeof config?.[name] === "string" ? config[name].trim() : undefined;
      keyId = configValue("keyId");
      issuerId = configValue("issuerId");
      privateKey = configValue("privateKey");
      privateKeyPath = resolvePath(configValue("privateKeyPath"));
    }
  }
  if (!privateKey && privateKeyPath) {
    try {
      privateKey = readFileSync(privateKeyPath, "utf8");
    } catch {
      throw new Error("App Store Connect private key file is unreadable.");
    }
  }
  if (!keyId || !issuerId || !privateKey) {
    throw new Error("App Store Connect credentials are missing. Configure the key ID, issuer ID, and private key.");
  }
  return { keyId, issuerId, privateKey };
}

function ascUrl(path, query = {}) {
  let url;
  try {
    url = new URL(path, ORIGIN);
  } catch {
    throw new Error("Invalid App Store Connect URL.");
  }
  if (url.origin !== ORIGIN || !url.pathname.startsWith("/v1/") || url.username || url.password) {
    throw new Error("Refusing a URL outside the App Store Connect v1 API.");
  }
  for (const [key, value] of Object.entries(query)) url.searchParams.set(key, String(value));
  return url;
}

function retryDelay(response, fallback) {
  const header = response?.headers.get("retry-after");
  if (!header) return fallback;
  const ms = /^\d+$/.test(header) ? Number(header) * 1000 : Date.parse(header) - Date.now();
  return Number.isFinite(ms) ? Math.min(30_000, Math.max(0, ms)) : fallback;
}

export function createAscClient({
  env = process.env,
  fetchImpl = globalThis.fetch,
  wait = sleep,
  allowWrites = false,
} = {}) {
  const { keyId, issuerId, privateKey } = credentials(env);
  let token;
  let refreshAt = 0;

  async function bearer() {
    if (Date.now() >= refreshAt) {
      try {
        const key = await importPKCS8(privateKey.replace(/\\n/g, "\n"), "ES256");
        token = await new SignJWT({})
          .setProtectedHeader({ alg: "ES256", kid: keyId, typ: "JWT" })
          .setIssuer(issuerId)
          .setAudience("appstoreconnect-v1")
          .setIssuedAt()
          .setExpirationTime("19m")
          .sign(key);
        refreshAt = Date.now() + 18 * 60_000;
      } catch {
        throw new Error("App Store Connect token signing failed. Check the ES256 private key.");
      }
    }
    return token;
  }

  async function send(url, options, retry, service) {
    for (let attempt = 0; ; attempt++) {
      let response;
      try {
        response = await fetchImpl(url, {
          ...options, redirect: "error", signal: AbortSignal.timeout(45_000),
        });
      } catch {
        if (!retry || attempt === RETRY_DELAYS.length) throw new Error(`${service} ${options.method} request failed.`);
      }
      if (response?.ok) return response;
      if (response && (!retry || attempt === RETRY_DELAYS.length || (response.status !== 429 && response.status < 500))) {
        throw new Error(`${service} ${options.method} returned HTTP ${response.status}.`);
      }
      await response?.body?.cancel().catch(() => {});
      await wait(retryDelay(response, RETRY_DELAYS[attempt]));
    }
  }

  async function request(method, url, body) {
    const headers = { Authorization: `Bearer ${await bearer()}`, Accept: "application/json" };
    if (body !== undefined) headers["Content-Type"] = "application/json";
    const response = await send(url, { method, headers, body: JSON.stringify(body) }, method === "GET", "App Store Connect");
    if (response.status === 204) return null;
    try {
      return await response.json();
    } catch {
      throw new Error("App Store Connect returned invalid JSON.");
    }
  }

  async function collection(path, query) {
    const seen = new Set();
    const records = new Map();
    let expectedTotal;
    let url = ascUrl(path, query);
    while (url) {
      if (seen.has(url.href) || seen.size >= 100) throw new Error("Invalid App Store Connect pagination.");
      seen.add(url.href);
      const body = await request("GET", url);
      if (!Array.isArray(body?.data)) throw new Error("Invalid App Store Connect collection.");
      const total = body.meta?.paging?.total;
      if (total !== undefined) {
        if (!Number.isSafeInteger(total) || total < 0 || (expectedTotal !== undefined && expectedTotal !== total)) {
          throw new Error("App Store Connect collection size changed while paging.");
        }
        expectedTotal = total;
      }
      for (const record of body.data) {
        if (typeof record?.id !== "string" || !record.id || records.has(record.id)) {
          throw new Error("Invalid or duplicate App Store Connect resource ID.");
        }
        records.set(record.id, record);
      }
      const next = body.links?.next;
      if (next != null && (typeof next !== "string" || !next)) throw new Error("Invalid App Store Connect pagination link.");
      url = next == null ? null : ascUrl(next);
    }
    if (expectedTotal !== undefined && records.size !== expectedTotal) throw new Error("Incomplete App Store Connect collection.");
    return [...records.values()];
  }

  return {
    get: (path, query) => request("GET", ascUrl(path, query)),
    collection,
    write(method, path, body) {
      if (!allowWrites || !["POST", "PATCH", "DELETE"].includes(method)) {
        throw new Error("App Store Connect write is not enabled.");
      }
      return request(method, ascUrl(path), body);
    },
    async uploadPart(operation, bytes) {
      if (!allowWrites) throw new Error("App Store Connect write is not enabled.");
      let url;
      let headers;
      try {
        url = new URL(operation.url);
        headers = new Headers((operation.requestHeaders ?? []).map(({ name, value }) => [name, value]));
      } catch {
        throw new Error("Invalid App Store Connect asset upload operation.");
      }
      if (url.protocol !== "https:" || url.username || url.password || operation.method !== "PUT") {
        throw new Error("Invalid App Store Connect asset upload operation.");
      }
      const response = await send(url, { method: "PUT", headers, body: bytes }, true, "App Store Connect asset upload");
      await response.body?.cancel().catch(() => {});
    },
  };
}

export function resourcePath(type, id, relation = "") {
  return `/v1/${type}/${encodeURIComponent(id)}${relation ? `/${relation}` : ""}`;
}

export async function readApp(client, appId) {
  const { data } = await client.get(resourcePath("apps", appId));
  if (data?.id !== appId || data.attributes?.bundleId !== BUNDLE_ID) {
    throw new Error("App Store Connect app ID or bundle ID does not match Deep Breathing.");
  }
  return { id: data.id, name: data.attributes.name, bundleId: data.attributes.bundleId };
}

function chooseTarget(records) {
  const editable = records.find(({ editable }) => editable);
  const published = records.find(({ state }) => PUBLISHED_STATES.includes(state)) ?? null;
  return { target: editable ?? published ?? records[0] ?? null, published, records };
}

export async function readAppInfos(client, appId) {
  const rows = await client.collection(resourcePath("apps", appId, "appInfos"), { limit: 200 });
  const records = rows.map(({ id, attributes }) => {
    const state = attributes?.state ?? attributes?.appStoreState ?? "UNKNOWN";
    return { id, state, editable: EDITABLE_STATES.includes(state) };
  });
  records.sort((a, b) => Number(b.state === EDITABLE_STATES[0]) - Number(a.state === EDITABLE_STATES[0]));
  return chooseTarget(records);
}

export async function readVersions(client, appId) {
  const rows = await client.collection(resourcePath("apps", appId, "appStoreVersions"), {
    "filter[platform]": "IOS", limit: 200,
  });
  const records = rows.map(({ id, attributes }) => {
    const state = attributes?.appVersionState ?? attributes?.appStoreState ?? "UNKNOWN";
    return { id, version: attributes?.versionString, createdDate: attributes?.createdDate ?? "", state, editable: EDITABLE_STATES.includes(state) };
  });
  records.sort((a, b) => b.createdDate.localeCompare(a.createdDate, "en"));
  return chooseTarget(records);
}

export async function readLocalizations(client, type, record, relation) {
  if (!record) return new Map();
  const rows = await client.collection(resourcePath(type, record.id, relation), { limit: 200 });
  const byLocale = new Map();
  for (const row of rows) {
    const locale = row.attributes?.locale;
    if (typeof locale !== "string" || !locale || byLocale.has(locale)) {
      throw new Error("App Store Connect returned a missing or duplicate locale.");
    }
    byLocale.set(locale, row);
  }
  return byLocale;
}

export function describeTarget(label, target) {
  if (!target) return `${label}: no record found (read-only).`;
  const version = target.version ? ` ${target.version}` : "";
  return `${label}${version}: ${target.state} (${target.editable ? "editable" : "read-only"}).`;
}
