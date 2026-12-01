import { readdir, unlink } from "node:fs/promises";
import { join, relative } from "node:path";

import { generatedModules } from "./generate-modules.mjs";
import { domainTerms } from "./init-locale.mjs";
import { assert, englishPath, exactKeys, groups, json, localeRoot, materialize, readJson, readLocales, root, routePaths, runCli, writeArtifact } from "./model.mjs";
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
  await validateEditorialFiles(directory, manifest, locale);
  const compiled = {};
  const errors = [];
  let invalidCount = 0;
  for (const [group, families] of Object.entries(groups)) {
    const file = `${group}.json`;
    const source = localeFile(await readJson(join(directory, file)), locale, "families", file);
    exactKeys(source, families, file);
    for (const family of families) {
      const sourceUnits = manifest.families[family];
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
            validateTranslation(message, entries[path], locale, label + path, warn);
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
  const locales = allLocales.filter(({ source }) => source === "pipeline");
  const compiled = new Map();
  for (const locale of locales) compiled.set(locale.id, await compileLocale(locale, manifest));
  const artifacts = generatedModules(allLocales, compiled, manifest);

  let bundles = 0;
  const obsolete = [];
  for (const [id, families] of compiled) {
    const directory = join(localeRoot, id, "compiled");
    for (const [family, units] of Object.entries(families)) {
      if (family === "runtime-phrases" || family === "languages-page") continue;
      for (const [key, content] of Object.entries(units)) {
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
  console.log(`Pipeline: ${locales.length} locales, ${bundles} runtime bundles, 5 TypeScript modules.`);
});
