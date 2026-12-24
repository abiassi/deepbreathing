import { access } from "node:fs/promises";
import { parseArgs } from "node:util";
import { join } from "node:path";

import { extractEnglish } from "./extract-english.mjs";
import { englishPath, familyUnits, i18nRoot, json, localeGroups, localeRoot, readJson, readLocales, requireLocale, root, runCli, writeArtifact } from "./model.mjs";

function sourceEntries(manifest, locale) {
  const families = locale ? Object.values(localeGroups(locale)).flat() : Object.keys(manifest.families);
  return new Map(families.flatMap((family) => {
    const units = locale ? familyUnits(manifest, family, locale) : manifest.families[family];
    return Object.entries(units).flatMap(([unit, { route, messages }]) =>
      Object.entries(messages).map(([path, message]) => [`${family}/${unit}${path}`, { family, unit, route, ...message }]),
    );
  }));
}

function compareSources(before, after) {
  const added = [];
  const modified = [];
  const removed = [];
  for (const [key, source] of after) {
    if (!before.has(key)) added.push({ key, source });
    else if (json(before.get(key)) !== json(source)) modified.push({ key, source, previous: before.get(key) });
  }
  for (const [key, previous] of before) {
    if (!after.has(key)) removed.push({ key, previous });
  }
  return { added, modified, removed };
}

async function localeEntries(locale) {
  const entries = new Map();
  for (const [group, families] of Object.entries(localeGroups(locale))) {
    const file = await readJson(join(localeRoot, locale.id, `${group}.json`), { families: {} });
    for (const [family, units] of Object.entries(file.families)) {
      if (!families.includes(family)) continue;
      for (const [unit, messages] of Object.entries(units)) {
        for (const [path, entry] of Object.entries(messages)) entries.set(`${family}/${unit}${path}`, entry);
      }
    }
  }
  return entries;
}

function compareLocale(entries, live) {
  const added = [];
  const modified = [];
  const removed = [];
  const untranslated = [];
  for (const [key, source] of live) {
    const entry = entries.get(key);
    if (!entry) added.push({ key, source });
    else if (entry.sourceHash !== source.sha256) modified.push({ key, source, entry });
    else if (typeof entry.text !== "string" || !entry.text.trim()) untranslated.push({ key, source });
  }
  for (const [key, entry] of entries) {
    if (!live.has(key)) removed.push({ key, entry });
  }
  return { added, modified, removed, untranslated };
}

function legacyBundlePaths(family, key, id) {
  if (family === "breathe" || family === "use-cases") {
    return [`${family}/routes/${id}/${key}.json`, `${family}/chrome/${id}/${key}.json`];
  }
  if (family === "rw02-route-client") return [`remaining-pages/${family}/messages/${key}/${id}.json`];

  const path = `bespoke/${family}`;
  if (family === "privacy-support") return [`${path}/messages/${key}/${id}.json`];
  if (family === "breathing-visualizer") {
    return [`${path}/messages/${id}.json`, `${path}/route-client/messages/${id}.json`];
  }
  if (key === "page") return [`${path}/messages/${id}.json`];
  return [`${path}/messages/${id}/${key}.json`];
}

async function legacyCoverage(id, manifest) {
  const coverage = new Map();
  const units = Object.entries(manifest.families).flatMap(([family, entries]) =>
    Object.entries(entries).flatMap(([key, unit]) => unit.route ? [[family, key, unit.route]] : []),
  );
  for (const [family, key, route] of units) {
    const paths = legacyBundlePaths(family, key, id);
    const available = await Promise.all(paths.map((path) =>
      access(join(i18nRoot, "content", path)).then(() => true, (error) => {
        if (error.code === "ENOENT") return false;
        throw error;
      }),
    ));
    const complete = available.every(Boolean);
    coverage.set(route, complete && (coverage.get(route) ?? true));
  }
  return coverage;
}

function printChanges(label, changes, showKeys = true) {
  console.log(`${label}: ${Object.entries(changes).map(([kind, entries]) => `${kind} ${entries.length}`).join(", ")}`);
  if (!showKeys) return;
  for (const [kind, entries] of Object.entries(changes)) {
    if (kind === "untranslated") continue;
    for (const { key } of entries) console.log(`  ${kind} ${key}`);
  }
}

runCli(import.meta.url, async () => {
  const { values } = parseArgs({ options: { write: { type: "boolean" }, locale: { type: "string" } } });
  const [checked, live, locales] = await Promise.all([readJson(englishPath), extractEnglish(), readLocales()]);
  const before = sourceEntries(checked);
  const after = sourceEntries(live);
  const english = compareSources(before, after);
  printChanges("English copy", english);
  const manifestCurrent = json(checked) === json(live);
  console.log(`English manifest: ${manifestCurrent ? "current" : "stale"}`);
  const selection = values.locale ? [requireLocale(locales, values.locale)] : locales;
  for (const locale of selection) {
    if (locale.source === "english") continue;
    const sources = sourceEntries(live, locale);
    const translations = compareLocale(await localeEntries(locale), sources);
    const currentCount = sources.size - translations.added.length - translations.modified.length - translations.untranslated.length;
    printChanges(`${locale.id} (${currentCount}/${sources.size} current translations)`, translations);
    let delta;
    if (locale.source === "pipeline") {
      delta = translations;
    } else {
      const current = await legacyCoverage(locale.id, live);
      const previous = manifestCurrent ? current : await legacyCoverage(locale.id, checked);
      const sharedFamilies = new Set(
        Object.entries(live.families).filter(([, units]) => Object.values(units).some((unit) => unit.route && current.get(unit.route)))
          .map(([family]) => family),
      );
      delta = Object.fromEntries(Object.entries(english).map(([kind, entries]) => [
        kind, entries.filter(({ source, previous: oldSource }) => {
          const { route, family, unit } = source ?? oldSource;
          return route ? current.get(route) || previous.get(route) : unit === "_shared" && sharedFamilies.has(family);
        }),
      ]));
      const coverage = [...current.values()].filter(Boolean).length;
      printChanges(`${locale.id} (${coverage}/${live.routeCount} routes with legacy bundles, English drift on covered routes)`, delta, false);
      delta.shared = translations;
    }
    if (values.write) {
      await writeArtifact(join(root, "tmp/i18n-diff", `${locale.id}.json`), json({ locale: locale.id, ...delta }));
    }
  }
});
