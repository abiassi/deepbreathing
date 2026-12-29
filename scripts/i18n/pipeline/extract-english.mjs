import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { runInNewContext } from "node:vm";

import ts from "typescript";

import { classifyLeaf } from "../audit-structured-i18n-mapping.mjs";
import { DURATION_CONTENT_ROUTES } from "../bespoke/compile-duration-content.mjs";
import { RESONANCE_GUIDE_ROUTES } from "../bespoke/compile-resonance-guide-content.mjs";
import { RW03_APP_ROUTES } from "../bespoke/compile-rw03-app-pages.mjs";
import { assert, englishPath, exactKeys, hash, i18nRoot, json, mobileEnglishPath, pointer, readJson, root, runCli, writeArtifact } from "./model.mjs";

const bespokeRoot = join(i18nRoot, "content/bespoke");

const singlePages = {
  about: "/about",
  "breathe-index": "/breathe",
  "breathing-visualizer": "/breathing-visualizer",
  embed: "/embed",
  "for-index": "/for",
  "holiday-breathing": "/holiday-breathing-exercises",
  home: "/",
  "insomnia-4-7-8": "/4-7-8-breathing-for-insomnia",
  stats: "/stats",
  "timer-4-7-8": "/4-7-8-breathing-timer",
};

const multiPages = {
  "duration-exercises": DURATION_CONTENT_ROUTES,
  "privacy-support": ["privacy", "support"],
  "resonance-guides": RESONANCE_GUIDE_ROUTES,
  "rw03-app-pages": RW03_APP_ROUTES,
};

const structuralFields = new Set([
  "@context", "@type", "@id", "type", "id", "color", "shadow", "href", "url", "baseUrl",
  "slug", "displaySlug", "mode", "creator", "dateModified", "datePublished", "uploadDate",
  "authorName", "publisherName", "contentUrl", "embedUrl", "imageUrl",
]);

async function sourceFile(path) {
  const file = ts.createSourceFile(path, await readFile(join(root, path), "utf8"), ts.ScriptTarget.Latest, true);
  assert(!file.parseDiagnostics.length, `Could not parse ${path}`);
  return file;
}

function declaration(file, name) {
  for (const statement of file.statements) {
    if ((ts.isFunctionDeclaration(statement) || ts.isEnumDeclaration(statement)) && statement.name?.text === name) {
      return statement;
    }
    if (!ts.isVariableStatement(statement)) continue;
    const match = statement.declarationList.declarations.find((item) => item.name.getText(file) === name);
    if (match) return match.initializer;
  }
  throw new Error(`Missing ${name} in ${file.fileName}`);
}

function literal(file, name) {
  const unwrap = (node) => ts.isAsExpression(node) || ts.isSatisfiesExpression(node) ? unwrap(node.expression) : node;
  return runInNewContext(`(${unwrap(declaration(file, name)).getText(file)})`, {}, { timeout: 1000 });
}

function extractPages(file, exportName, modeNames) {
  const source = ts.transpileModule(file.text, {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
  }).outputText;
  const exports = {};
  runInNewContext(source, {
    exports,
    require: (specifier) => {
      assert(specifier === "@/components/resonance/types", `Unexpected import in ${file.fileName}: ${specifier}`);
      return { ModeName: modeNames };
    },
  }, { timeout: 1000 });
  assert(Array.isArray(exports[exportName]), `Missing ${exportName} in ${file.fileName}`);
  return structuredClone(exports[exportName]);
}

function extractChrome(compiler, pages) {
  const base = literal(compiler, "BASE_CHROME");
  const sharedKeys = runInNewContext(declaration(compiler, "SHARED_NEW_CHROME").getText(compiler));
  const names = compiler.fileName.includes("structured-for") ? ["RELATED_TITLE_IDS"] : [];
  const variables = Object.fromEntries(names.map((name) => [name, literal(compiler, name)]));
  const getChrome = runInNewContext(`(${declaration(compiler, "chromeSources").getText(compiler)})`, {
    BASE_CHROME: base,
    ...variables,
  });
  const bySlug = Object.fromEntries(pages.map((page) => [page.slug, page]));
  const shared = { ...base };
  const routes = Object.fromEntries(pages.map((page) => {
    const chrome = getChrome(page, bySlug);
    for (const related of page.related ?? []) {
      chrome[`chrome.pattern.related-${related.slug}-title`] = bySlug[related.slug]?.hero.title ?? related.slug;
    }
    const routeShared = [];
    for (const [key, text] of Object.entries(chrome)) {
      if (!Object.hasOwn(base, key) && !sharedKeys.has(key)) continue;
      assert(!Object.hasOwn(shared, key) || shared[key] === text, `Shared chrome differs for ${page.slug}: ${key}`);
      shared[key] = text;
      routeShared.push(key);
      delete chrome[key];
    }
    return [page.slug, { chrome, routeShared }];
  }));
  return { shared, routes };
}

function bindingTexts(bindings) {
  return Object.fromEntries(Object.entries(bindings).map(([field, binding]) => [field, binding.sourceText]));
}

function unit(source, { route, sharedChrome, structured = false, allStrings = false } = {}) {
  const messages = {};
  function visit(value, parts) {
    if (Array.isArray(value)) return value.map((child, index) => visit(child, [...parts, index]));
    if (value && typeof value === "object") {
      return Object.fromEntries(Object.entries(value).map(([key, child]) => [key, visit(child, [...parts, key])]));
    }
    if (typeof value !== "string" || !value.trim()) {
      assert(!allStrings, `${pointer(parts)}: expected non-empty text`);
      return value;
    }

    const field = String(parts.at(-1));
    const semanticParts = field.split(".");
    const leaf = semanticParts.at(-1);
    if (structured && parts[0] === "content" && !["content", "keyword"].includes(classifyLeaf(parts.slice(1), value))) {
      return value;
    }
    if (!allStrings && (structuralFields.has(leaf)
      || /^(?:(?:https?:\/\/|mailto:|\/)[^\s]+|#[\da-f]{3,8}|[\w.%+-]+@[\w.-]+\.[a-z]{2,})$/i.test(value))) {
      return value;
    }

    const record = { text: value, sha256: hash(value) };
    if (!allStrings) {
      const parent = semanticParts.length > 1 ? semanticParts.at(-2) : parts.at(-2);
      if ((parent === "meta" || parent === "metadata") && leaf === "title") {
        Object.assign(record, { isSeoTitle: true, maxLength: 70 });
      }
      if ((parent === "meta" || parent === "metadata") && leaf === "description") {
        Object.assign(record, { isSeoDescription: true, maxLength: 165 });
      }
    }
    if (leaf === "disclaimer" && route === "/for/anxiety") record.regionalSafety = "crisis";
    if (leaf === "disclaimer" && route === "/for/panic-attacks") record.regionalSafety = "emergency";
    messages[pointer(parts)] = record;
    return null;
  }

  return {
    ...(route !== undefined && { route }),
    ...(sharedChrome && { sharedChrome }),
    template: visit(source, []),
    messages,
  };
}

function mobileUnits(source, modeNames) {
  exactKeys(source, ["modes", "shell", "plurals", "infoPlist"], "mobile-en-us.json");
  exactKeys(source.modes, Object.values(modeNames), "mobile-en-us.json:modes");
  for (const [mode, entry] of Object.entries(source.modes)) {
    const label = `mobile-en-us.json:modes:${mode}`;
    exactKeys(entry, ["name", "phaseLabel", "use", "description"], label);
    assert(Object.values(entry).every((text) => typeof text === "string"), `${label}: expected text fields`);
  }
  exactKeys(source.plurals, ["minutes_of_calm", "sessions_count", "sessions_keep_headline"], "mobile-en-us.json:plurals");
  for (const [key, variants] of Object.entries(source.plurals)) {
    exactKeys(variants, ["one", "other"], `mobile-en-us.json:plurals:${key}`);
    assert(Object.values(variants).every((text) => typeof text === "string" && text.includes("{n}")),
      `mobile-en-us.json:plurals:${key}: expected a {n} placeholder in every variant`);
  }
  exactKeys(source.infoPlist, ["CFBundleDisplayName", "NSHealthShareUsageDescription", "NSHealthUpdateUsageDescription", "NSMicrophoneUsageDescription"], "mobile-en-us.json:infoPlist");
  assert(source.infoPlist.CFBundleDisplayName === "Deep Breathing", "mobile-en-us.json: app name must be Deep Breathing");
  assert(typeof source.infoPlist.NSMicrophoneUsageDescription === "string",
    "mobile-en-us.json: microphone explanation must be text");
  assert(source.shell && typeof source.shell === "object" && !Array.isArray(source.shell)
    && Object.keys(source.shell).length > 0 && Object.values(source.shell).every((text) => typeof text === "string"),
  "mobile-en-us.json:shell must map message keys to text");

  return Object.fromEntries(Object.entries(source).map(([name, value]) => [name, unit(value, { allStrings: true })]));
}

export async function readLegacyRuntimePhrases() {
  const runtime = await sourceFile("src/components/resonance/runtime-phrases.ts");
  const runtimeServer = await sourceFile("src/components/resonance/runtime-phrases-server.ts");
  const labelSource = declaration(runtimeServer, "MODE_LABELS").getText(runtimeServer);
  const labels = runInNewContext(`(${labelSource})`, {
    PIPELINE_MODE_LABELS: {},
    DEFAULT_MODE_LABELS: literal(runtime, "DEFAULT_MODE_LABELS"),
    ITALIAN_MODE_LABELS: literal(runtimeServer, "ITALIAN_MODE_LABELS"),
  }, { timeout: 1000 });
  return Object.fromEntries(["es", "pt", "fr", "de", "ja"].map((language) => [
    language, { phrases: literal(runtimeServer, language.toUpperCase()), modeLabels: labels[language] },
  ]));
}

export async function extractEnglish() {
  const modes = await sourceFile("packages/domain/src/modes.ts");
  const modeNames = Object.fromEntries(declaration(modes, "ModeName").members.map((member) => [
    member.name.getText(modes), member.initializer.text,
  ]));
  const families = {};

  for (const [family, routePrefix, dataset, compiler, exportName] of [
    ["breathe", "/breathe", "breathing-pages", "structured-breathe/compile-breathe-content", "breathingPages"],
    ["use-cases", "/for", "use-case-pages", "structured-for/compile-for-content", "useCasePages"],
  ]) {
    const pageData = extractPages(await sourceFile(`src/data/${dataset}.ts`), exportName, modeNames);
    const { shared, routes } = extractChrome(await sourceFile(`scripts/i18n/${compiler}.mjs`), pageData);
    families[family] = {
      _shared: unit(shared),
      ...Object.fromEntries(pageData.map((content) => {
        const { chrome, routeShared } = routes[content.slug];
        return [content.slug, unit({ content, chrome }, {
          route: `${routePrefix}/${content.slug}`, sharedChrome: routeShared, structured: true,
        })];
      })),
    };
  }

  for (const [family, route] of Object.entries(singlePages)) {
    let source = await readJson(join(bespokeRoot, family, "source.json"));
    if (family === "breathing-visualizer") {
      const { messages } = await readJson(join(bespokeRoot, family, "route-client-bindings.json"));
      source = { content: source, routeClientMessages: bindingTexts(messages) };
    }
    families[family] = { page: unit(source, { route }) };
  }

  for (const [family, routes] of Object.entries(multiPages)) {
    families[family] = Object.fromEntries(await Promise.all(routes.map(async (key) => [
      key, unit(await readJson(join(bespokeRoot, family, "source", `${key}.json`)), { route: `/${key}` }),
    ])));
  }

  const trust = await readJson(join(bespokeRoot, "trust-pages/source.json"));
  families["trust-pages"] = {
    abi: unit(trust.abi, { route: "/about/abi" }),
    editorialPolicy: unit(trust.editorialPolicy, { route: "/about/editorial-policy" }),
  };

  const { routes } = await readJson(join(i18nRoot, "content/remaining-pages/rw02-route-client/bindings.json"));
  families["rw02-route-client"] = Object.fromEntries(Object.entries(routes).map(([route, bindings]) => [
    route.slice(1), unit(bindingTexts(bindings), { route }),
  ]));

  const runtime = await sourceFile("src/components/resonance/runtime-phrases.ts");
  families["runtime-phrases"] = {
    phrases: unit(literal(runtime, "EN"), { allStrings: true }),
    modeLabels: unit(literal(runtime, "DEFAULT_MODE_LABELS"), { allStrings: true }),
  };
  families.mobile = mobileUnits(await readJson(mobileEnglishPath), modeNames);

  const languages = await sourceFile("src/app/(site-en)/languages/page.tsx");
  families["languages-page"] = {
    labels: unit(Object.fromEntries(literal(languages, "KEY_PAGES").map(({ path, labels }) => [path, labels.en]))),
  };

  const units = Object.values(families).flatMap(Object.values);
  const routeCount = new Set(units.flatMap(({ route }) => route ? [route] : [])).size;
  const stringCount = units.reduce((total, entry) => total + Object.keys(entry.messages).length, 0);
  return { schemaVersion: 1, locale: "en-us", routeCount, stringCount, families };
}

runCli(import.meta.url, async () => {
  const args = process.argv.slice(2);
  assert(args.length === 0 || (args.length === 1 && args[0] === "--check"), "Usage: extract-english.mjs [--check]");
  const manifest = await extractEnglish();
  const matches = await writeArtifact(englishPath, json(manifest), args.includes("--check"));
  assert(matches, "src/i18n/source/en-us.json is stale. Run pnpm i18n:extract.");
  console.log(`English source: ${manifest.routeCount} routes, ${manifest.stringCount} translatable strings.`);
});
