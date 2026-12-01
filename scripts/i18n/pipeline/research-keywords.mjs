import { parseArgs } from "node:util";
import { join, resolve } from "node:path";
import { setTimeout as delay } from "node:timers/promises";

import { assert, englishPath, json, localeRoot, readJson, readLocales, requireLocale, root, routePaths, runCli, writeArtifact } from "./model.mjs";

const autocompleteEndpoint = "https://suggestqueries.google.com/complete/search";
const volumeEndpoint = "https://api.dataforseo.com/v3/keywords_data/google_ads/search_volume/live";

function deduplicate(values) {
  const terms = new Map();
  for (const value of values) {
    const term = value.trim().normalize("NFC");
    if (term && !terms.has(term.toLowerCase())) terms.set(term.toLowerCase(), term);
  }
  return [...terms.values()];
}

async function getSeeds(locale, manifest, seedsPath) {
  const source = await readJson(seedsPath ?? join(localeRoot, locale.id, "keywords.json"));
  const routes = routePaths(manifest);
  const seeds = new Map();
  for (const [route, value] of Object.entries(source.routes ?? source)) {
    assert(routes.has(route), `Unknown seed route: ${route}`);
    const words = Array.isArray(value) ? value : [
      value.primaryKeyword, ...(value.secondaryKeywords ?? []),
    ].filter((keyword) => keyword !== null);
    assert(words.every((word) => typeof word === "string"), `${route}: invalid seed terms`);
    const terms = deduplicate(words);
    if (terms.length) seeds.set(route, terms);
  }
  assert(seeds.size, "No localized seeds. Fill in keywords.json or pass --seeds with a route-to-keyword-array JSON file.");
  return seeds;
}

async function autocomplete(keyword, language, country) {
  const params = new URLSearchParams({ client: "firefox", hl: language, gl: country, q: keyword });
  const response = await fetch(`${autocompleteEndpoint}?${params}`, { signal: AbortSignal.timeout(12000) });
  assert(response.ok, `Autocomplete HTTP ${response.status} for ${JSON.stringify(keyword)}`);
  const [, suggestions] = await response.json();
  assert(Array.isArray(suggestions) && suggestions.every((suggestion) => typeof suggestion === "string"),
    `Invalid autocomplete response for ${JSON.stringify(keyword)}`);
  return suggestions;
}

async function suggestionsFor(terms, locale, country) {
  const cache = new Map();
  // Small batches cap concurrent requests and leave at least 500 ms between batches.
  for (let index = 0; index < terms.length; index += 2) {
    if (index) await delay(500);
    const pairs = await Promise.all(terms.slice(index, index + 2).map(async (keyword) => [
      keyword.toLowerCase(), await autocomplete(keyword, locale.language, country),
    ]));
    for (const [key, found] of pairs) cache.set(key, found);
  }
  return cache;
}

async function monthlyVolumes(keywords, locale, country, authorization) {
  const locationName = new Intl.DisplayNames(["en"], { type: "region" }).of(country);
  const volumes = new Map();
  for (let index = 0; index < keywords.length; index += 1000) {
    const response = await fetch(volumeEndpoint, {
      method: "POST",
      headers: { Authorization: authorization, "Content-Type": "application/json" },
      body: JSON.stringify([{
        keywords: keywords.slice(index, index + 1000),
        location_name: locationName,
        language_code: locale.language,
      }]),
      signal: AbortSignal.timeout(30000),
    });
    assert(response.ok, `DataForSEO HTTP ${response.status}`);
    const result = await response.json();
    const [task] = result.tasks ?? [];
    assert(result.status_code === 20000 && task?.status_code === 20000,
      `DataForSEO rejected a search-volume batch (${task?.status_code ?? result.status_code})`);
    for (const item of task.result ?? []) {
      if (!item || typeof item.keyword !== "string") continue;
      volumes.set(item.keyword.toLowerCase(), {
        searchVolume: item.search_volume ?? null,
        monthlySearches: Array.isArray(item.monthly_searches) ? item.monthly_searches.map(({ year, month, search_volume }) => ({
          year, month, searchVolume: search_volume,
        })) : [],
      });
    }
  }
  return volumes;
}

runCli(import.meta.url, async () => {
  const { values, positionals } = parseArgs({
    allowPositionals: true,
    options: {
      seeds: { type: "string" },
      dataforseo: { type: "boolean" },
      out: { type: "string" },
    },
  });
  assert(positionals.length === 1,
    "Usage: research-keywords.mjs <locale-id> [--seeds path] [--dataforseo] [--out path]");
  const [locales, manifest] = await Promise.all([readLocales(), readJson(englishPath)]);
  const locale = requireLocale(locales, positionals[0]);
  const country = locale.regionalSafety?.country ?? new Intl.Locale(locale.code).region;
  assert(/^[A-Z]{2}$/.test(country ?? ""), `${locale.id}: no country code`);
  let authorization;
  if (values.dataforseo) {
    const { DATAFORSEO_LOGIN: login, DATAFORSEO_PASSWORD: password } = process.env;
    assert(login && password, "--dataforseo requires DATAFORSEO_LOGIN and DATAFORSEO_PASSWORD");
    authorization = "Basic " + Buffer.from(`${login}:${password}`).toString("base64");
  }

  const seeds = await getSeeds(locale, manifest, values.seeds);
  const cache = await suggestionsFor(deduplicate([...seeds.values()].flat()), locale, country);
  const researched = new Map([...seeds].map(([route, terms]) => [
    route, { seeds: terms, suggestions: deduplicate(terms.flatMap((term) => cache.get(term.toLowerCase()))) },
  ]));
  const volumes = authorization ? await monthlyVolumes(
    deduplicate([...researched.values()].flatMap(({ seeds: terms, suggestions }) => [...terms, ...suggestions])),
    locale, country, authorization,
  ) : null;
  const routes = Object.fromEntries([...researched].map(([route, entry]) => [
    route, {
      ...entry,
      ...(volumes && {
        volumes: Object.fromEntries(deduplicate([...entry.seeds, ...entry.suggestions]).map((term) => [
          term, volumes.get(term.toLowerCase()) ?? null,
        ])),
      }),
    },
  ]));

  const out = values.out ? resolve(values.out) : join(root, "tmp/i18n-keywords", `${locale.id}.json`);
  await writeArtifact(out, json({
    schemaVersion: 1,
    locale: locale.id,
    language: locale.language,
    country,
    source: "google-autocomplete",
    ...(volumes && { volumeSource: "dataforseo-google-ads" }),
    routes,
  }));
  console.log(`Keyword research for ${researched.size} routes written to ${out}`);
});
