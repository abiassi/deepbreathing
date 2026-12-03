import { readdir, unlink } from "node:fs/promises";
import { join, relative } from "node:path";

import { readLegacyRuntimePhrases } from "./extract-english.mjs";
import { generatedModules } from "./generate-modules.mjs";
import { domainTerms } from "./init-locale.mjs";
import { assert, englishPath, exactKeys, familyUnits, json, localeGroups, localeRoot, materialize, readJson, readLocales, root, routePaths, runCli, writeArtifact } from "./model.mjs";
import { validateTranslation } from "./validate.mjs";

function localeFile(record, locale, field, label) {
  exactKeys(record, ["schemaVersion", "locale", field], label);
  assert(record.schemaVersion === 1 && record.locale === locale.id, `${label}: incorrect schemaVersion or locale`);
  return record[field];
}

function optionalText(value) {
  return value === null || (typeof value === "string" && value.trim().length > 0);
}

async function validateEditorialFiles(directory, manifest, locale) {
  const glossary = localeFile(await readJson(join(directory, "glossary.json")), locale, "terms", "glossary.json");
  exactKeys(glossary, domainTerms, "glossary.json");
  for (const [term, entry] of Object.entries(glossary)) {
    const label = `glossary.json:${term}`;
    exactKeys(entry, ["preferredTranslation"], label);
    assert(optionalText(entry.preferredTranslation), `${label}: expected preferredTranslation text or null`);
  }
  const keywords = localeFile(await readJson(join(directory, "keywords.json")), locale, "routes", "keywords.json");
  exactKeys(keywords, [...routePaths(manifest)], "keywords.json");
  for (const [route, entry] of Object.entries(keywords)) {
    const label = `keywords.json:${route}`;
    exactKeys(entry, ["primaryKeyword", "secondaryKeywords", "notes"], label);
    assert(optionalText(entry.primaryKeyword) && typeof entry.notes === "string" &&
      Array.isArray(entry.secondaryKeywords) &&
      entry.secondaryKeywords.every((keyword) => typeof keyword === "string" && keyword.trim().length > 0),
    `${label}: invalid keyword record`);
  }
}

export async function compileLocale(locale, manifest, warn = console.warn) {
  const directory = join(localeRoot, locale.id);
  if (locale.source === "pipeline") await validateEditorialFiles(directory, manifest, locale);
  const compiled = {};
  const errors = [];
  let invalidCount = 0;
  for (const [group, families] of Object.entries(localeGroups(locale))) {
    const file = `${group}.json`;
    const source = localeFile(await readJson(join(directory, file)), locale, "families", file);
    exactKeys(source, families, file);
    for (const family of families) {
      const sourceUnits = familyUnits(manifest, family, locale);
      exactKeys(source[family], Object.keys(sourceUnits), `${file}:${family}`);
      const units = {};
      let sharedChrome;
      for (const [key, unit] of Object.entries(sourceUnits)) {
        const entries = source[family][key];
        const label = `${locale.id}/${file}:${family}/${key}`;
        exactKeys(entries, Object.keys(unit.messages), label);
        const previousInvalidCount = invalidCount;
        for (const [path, message] of Object.entries(unit.messages)) {
          try {
            const entry = entries[path];
            const isJapanesePerPhase = locale.id === "ja-jp" && locale.source === "legacy-catalog"
              && family === "runtime-phrases" && key === "phrases" && path === "/ui.seconds_per_phase";
            const normalizedEntry = isJapanesePerPhase && typeof entry?.text === "string"
              ? { ...entry, text: entry.text.replace(/^1(?=フェーズあたり)/u, "") }
              : entry;
            validateTranslation(message, normalizedEntry, locale, label + path, warn);
          } catch (error) {
            invalidCount++;
            if (errors.length < 25) errors.push(error.message);
          }
        }
        if (previousInvalidCount !== invalidCount || (unit.sharedChrome && !sharedChrome)) continue;
        const bundle = materialize(unit, entries, sharedChrome);
        if (key === "_shared") sharedChrome = bundle;
        else units[key] = bundle;
      }
      compiled[family] = units;
    }
  }
  assert(!invalidCount, `${locale.id}: ${invalidCount} invalid translations\n${errors.join("\n")}`);
  assert(compiled.mobile.infoPlist.CFBundleDisplayName === "Deep Breathing", `${locale.id}/mobile.json: app name must be Deep Breathing`);
  if (locale.source === "legacy-catalog") {
    const legacy = (await readLegacyRuntimePhrases())[locale.language];
    for (const [unit, entries] of Object.entries(compiled["runtime-phrases"])) {
      exactKeys(legacy[unit], Object.keys(entries), `${locale.id}: legacy runtime ${unit}`);
      assert(Object.entries(entries).every(([key, text]) => legacy[unit][key] === text),
        `${locale.id}/runtime-phrases.json differs from the web catalog. Run pnpm i18n:init ${locale.id}.`);
    }
  }
  return compiled;
}

async function compiledFiles(directory) {
  const children = await readdir(directory, { withFileTypes: true }).catch((error) => {
    if (error.code === "ENOENT") return [];
    throw error;
  });
  return (await Promise.all(children.map((child) => {
    const path = join(directory, child.name);
    return child.isDirectory() ? compiledFiles(path) : [path];
  }))).flat();
}

runCli(import.meta.url, async () => {
  const args = process.argv.slice(2);
  assert(args.length === 0 || (args.length === 1 && args[0] === "--check"), "Usage: compile-locales.mjs [--check]");
  const check = args.includes("--check");
  const [allLocales, manifest] = await Promise.all([readLocales(), readJson(englishPath)]);
  const compiled = new Map();
  for (const locale of allLocales.filter(({ source }) => source !== "english")) {
    compiled.set(locale.id, await compileLocale(locale, manifest));
  }
  const artifacts = generatedModules(allLocales, compiled, manifest);

  let bundles = 0;
  const obsolete = [];
  for (const { id } of allLocales.filter(({ source }) => source === "pipeline")) {
    const directory = join(localeRoot, id, "compiled");
    for (const [family, units] of Object.entries(compiled.get(id))) {
      for (const [key, content] of Object.entries(units)) {
        if (!manifest.families[family][key].route) continue;
        artifacts.set(join(directory, family, `${key}.json`), json(content));
        bundles++;
      }
    }
    obsolete.push(...(await compiledFiles(directory)).filter((path) => path.endsWith(".json") && !artifacts.has(path)));
  }

  const stale = [];
  for (const [path, content] of artifacts) {
    if (!await writeArtifact(path, content, check)) stale.push(relative(root, path));
  }
  if (check) stale.push(...obsolete.map((path) => relative(root, path)));
  else for (const path of obsolete) await unlink(path);
  assert(!stale.length, `Stale artifacts. Run pnpm i18n:compile.\n${stale.join("\n")}`);
  console.log(`Pipeline: ${allLocales.length} mobile locales, ${bundles} web runtime bundles, ${artifacts.size - bundles} shared and mobile artifacts.`);
});
