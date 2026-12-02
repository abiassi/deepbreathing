import { readFile } from "node:fs/promises";
import { registerHooks } from "node:module";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";

import { buildSitemapEntries } from "../src/lib/seo/sitemap-routes.mjs";
import { INDEXNOW_BATCH_LIMIT } from "./ping-sitemap-lib.mjs";

const siteUrl = "https://deepbreathingexercises.com";
const endpoint = "https://api.indexnow.org/indexnow";
const defaultKeyFile = new URL("../public/a3713189855e4e2983f434ab249fcea1.txt", import.meta.url);
const appDir = fileURLToPath(new URL("../src/app/", import.meta.url));

async function main() {
  const { values } = parseArgs({
    options: {
      locales: { type: "string" },
      urls: { type: "string" },
      "include-languages": { type: "boolean" },
      "key-file": { type: "string" },
      "dry-run": { type: "boolean" },
      live: { type: "boolean" },
      help: { type: "boolean", short: "h" },
    },
  });

  if (values.help) {
    console.log(
      "Usage: node scripts/indexnow-submit.mjs [--locales <csv> | --urls <file>] " +
      "[--include-languages] [--key-file <path>] [--dry-run | --live]\n" +
      "Select locales by route prefix (en for English). Dry run is the default.",
    );
    return;
  }
  if (values.locales !== undefined && values.urls !== undefined) {
    throw new Error("Choose either --locales or --urls.");
  }
  if (values.live && values["dry-run"]) {
    throw new Error("Choose either --dry-run or --live.");
  }
  if (values.locales === undefined && values.urls === undefined && !values["include-languages"]) {
    throw new Error("Select URLs with --locales, --urls, or --include-languages.");
  }

  // Load the app's TypeScript modules as ESM and resolve the manifest's extensionless import.
  const manifestUrl = new URL("../src/i18n/route-manifest.ts", import.meta.url).href;
  const indexUrl = new URL("../src/i18n/index.ts", import.meta.url).href;
  const hooks = registerHooks({
    resolve(specifier, context, nextResolve) {
      const target = specifier === "./index" && context.parentURL === manifestUrl ? indexUrl : specifier;
      const result = nextResolve(target, context);
      if (result.url === manifestUrl || result.url === indexUrl) {
        return { ...result, format: "module-typescript" };
      }
      return result;
    },
  });
  const [{ isNativeRoutePublished }, { DEFAULT_LOCALE, TRANSLATED_LOCALES }] = await Promise.all([
    import(manifestUrl),
    import(indexUrl),
  ]).finally(() => hooks.deregister());
  const localeByPrefix = new Map(TRANSLATED_LOCALES.map(({ routePrefix, code }) => [routePrefix, code]));
  const entries = buildSitemapEntries({
    appDir,
    siteUrl,
    localePrefixes: [...localeByPrefix.keys()],
    localeAvailability: (route, prefix) => isNativeRoutePublished(route, localeByPrefix.get(prefix)),
  });
  const canonicalUrls = new Set(entries.map(({ url }) => new URL(url).href));
  const languagesUrl = `${siteUrl}/languages`;

  let selected = [];
  if (values.urls !== undefined) {
    selected = (await readFile(values.urls, "utf8")).split(/\r?\n/).map((line) => line.trim()).filter(Boolean);
  } else if (values.locales !== undefined) {
    const english = DEFAULT_LOCALE.split("-")[0];
    const prefixes = new Set(values.locales.split(",").map((prefix) => prefix.trim()));
    for (const prefix of prefixes) {
      if (prefix !== english && !localeByPrefix.has(prefix)) {
        throw new Error(`Unknown locale prefix: ${JSON.stringify(prefix)}`);
      }
    }
    selected = [...canonicalUrls].filter((url) => {
      const firstSegment = new URL(url).pathname.split("/")[1];
      return url !== languagesUrl && prefixes.has(localeByPrefix.has(firstSegment) ? firstSegment : english);
    });
  }
  if (values["include-languages"]) selected.push(languagesUrl);

  const urls = new Set();
  for (const url of selected) {
    const canonical = url === siteUrl ? `${siteUrl}/` : url;
    if (!canonicalUrls.has(canonical)) {
      throw new Error(`URL is outside the canonical sitemap: ${JSON.stringify(url)}`);
    }
    urls.add(canonical);
  }
  const urlList = [...urls];
  if (urlList.length === 0) throw new Error("The selection contains no canonical URLs.");

  const key = (await readFile(values["key-file"] ?? defaultKeyFile, "utf8")).trim();
  if (!/^[a-zA-Z0-9-]{8,128}$/.test(key)) throw new Error("Invalid IndexNow key format.");

  if (!values.live) {
    console.log(`IndexNow dry run: ${urlList.length} canonical URLs. No request sent.`);
    const sample = urlList.slice(0, 5);
    if (values["include-languages"] && !sample.includes(languagesUrl)) sample.push(languagesUrl);
    for (const url of sample) console.log(`  ${url}`);
    return;
  }

  const host = new URL(siteUrl).hostname;
  const keyLocation = `${siteUrl}/${key}.txt`;
  for (let start = 0; start < urlList.length; start += INDEXNOW_BATCH_LIMIT) {
    const batch = urlList.slice(start, start + INDEXNOW_BATCH_LIMIT);
    const response = await fetch(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json; charset=utf-8" },
      body: JSON.stringify({ host, key, keyLocation, urlList: batch }),
      redirect: "error",
      signal: AbortSignal.timeout(30_000),
    });
    if (!response.ok) throw new Error(`IndexNow returned HTTP ${response.status} after accepting ${start} URLs.`);
    console.log(`IndexNow: Submitted ${batch.length} canonical URLs (HTTP ${response.status}).`);
  }
}

main().catch((error) => {
  console.error(`IndexNow: ${error.message}`);
  process.exitCode = 1;
});
