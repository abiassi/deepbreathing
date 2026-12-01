import { createHash } from "node:crypto";
import { mkdir, readFile, rename, writeFile } from "node:fs/promises";
import { dirname, join, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";

export const root = fileURLToPath(new URL("../../../", import.meta.url));
export const i18nRoot = join(root, "src/i18n");
export const englishPath = join(i18nRoot, "source/en-us.json");
export const localeRoot = join(i18nRoot, "locales");

export const groups = {
  core: ["home", "breathe-index", "for-index", "timer-4-7-8", "about", "trust-pages", "privacy-support", "stats"],
  breathe: ["breathe"],
  "use-cases": ["use-cases"],
  guides: ["duration-exercises", "insomnia-4-7-8", "resonance-guides", "rw02-route-client", "holiday-breathing"],
  tools: ["breathing-visualizer", "embed", "rw03-app-pages"],
  "runtime-phrases": ["runtime-phrases"],
  "languages-page": ["languages-page"],
};

export function assert(condition, message) {
  if (!condition) throw new Error(message);
}

export function hash(text) {
  return createHash("sha256").update(text).digest("hex");
}

export function json(value) {
  return JSON.stringify(value, null, 2) + "\n";
}

export async function readJson(path, fallback) {
  try {
    return JSON.parse(await readFile(path, "utf8"));
  } catch (error) {
    if (error.code === "ENOENT" && fallback !== undefined) return fallback;
    throw new Error(`${relative(root, path)}: ${error.message}`, { cause: error });
  }
}

export async function readLocales() {
  const { locales } = await readJson(join(i18nRoot, "locales.json"));
  assert(Array.isArray(locales), "Expected locales.json to list locales");
  const ids = new Set();
  for (const locale of locales) {
    assert(typeof locale.id === "string" && /^[a-z]{2,3}(?:-[a-z0-9]{2,8})+$/.test(locale.id),
      `Invalid locale ID: ${locale.id}`);
    assert(!ids.has(locale.id), `Duplicate locale ID: ${locale.id}`);
    ids.add(locale.id);
  }
  return locales;
}

export function requireLocale(locales, id) {
  const locale = locales.find((entry) => entry.id === id);
  assert(locale, `Unknown locale ${id ?? "(missing)"}. Add its configuration to src/i18n/locales.json first.`);
  return locale;
}

export async function writeArtifact(path, expected, check = false) {
  const current = await readFile(path, "utf8").catch((error) => {
    if (error.code === "ENOENT") return null;
    throw error;
  });
  if (current === expected) return true;
  if (check) return false;
  await mkdir(dirname(path), { recursive: true });
  const temporary = `${path}.${process.pid}.tmp`;
  await writeFile(temporary, expected);
  await rename(temporary, path);
  return true;
}

export function pointer(parts) {
  return "/" + parts.map((part) => String(part).replaceAll("~", "~0").replaceAll("/", "~1")).join("/");
}

export function materialize(unit, entries, sharedChrome) {
  const template = structuredClone(unit.template);
  for (const key of Object.keys(unit.messages)) {
    const parts = key.slice(1).split("/").map((part) => part.replaceAll("~1", "/").replaceAll("~0", "~"));
    const target = parts.slice(0, -1).reduce((value, part) => value[part], template);
    target[parts.at(-1)] = entries[key].text;
  }
  if (unit.sharedChrome) {
    template.chrome = {
      ...Object.fromEntries(unit.sharedChrome.map((key) => [key, sharedChrome[key]])),
      ...template.chrome,
    };
  }
  return template;
}

export function routePaths(manifest) {
  return new Set(Object.values(manifest.families).flatMap((units) =>
    Object.values(units).flatMap(({ route }) => route ? [route] : []),
  ));
}

export function exactKeys(record, expected, label) {
  assert(record && typeof record === "object" && !Array.isArray(record), `${label}: expected an object`);
  const keys = new Set(expected);
  const missing = expected.filter((key) => !Object.hasOwn(record, key));
  const extra = Object.keys(record).filter((key) => !keys.has(key));
  assert(!missing.length && !extra.length, `${label}: missing [${missing.join(", ")}], extra [${extra.join(", ")}]`);
}

export function runCli(moduleUrl, main) {
  if (!process.argv[1] || resolve(process.argv[1]) !== fileURLToPath(moduleUrl)) return;
  main().catch((error) => {
    console.error(error.message);
    process.exitCode = 1;
  });
}
