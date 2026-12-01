import localesConfig from "./locales.json" with { type: "json" };
import type { LocaleCode } from "./generated/locale-codes";

const ENGLISH_LOCALE: LocaleCode = "en-US";
const localeCodes: ReadonlySet<string> = new Set(localesConfig.locales.map((locale) => locale.code));

export type { LocaleCode };
export type LocaleDirection = "ltr" | "rtl";
const localeSources = ["english", "legacy-catalog", "legacy-pilot", "pipeline"] as const;
export type LocaleSource = (typeof localeSources)[number];

export interface LocaleDefinition {
  readonly code: LocaleCode;
  readonly language: string;
  readonly routePrefix: string;
  readonly nativePublicationDefault: boolean;
  readonly label: string;
  readonly nativeLabel: string;
  readonly shortLabel: string;
  readonly hreflang: string;
  readonly htmlLang: LocaleCode;
  readonly direction: LocaleDirection;
}

function isLocaleCodeLiteral(code: string): code is LocaleCode {
  return localeCodes.has(code);
}

function isLocaleSource(source: string): source is LocaleSource {
  return localeSources.some((candidate) => candidate === source);
}

const configuredLocales = localesConfig.locales.map((locale) => {
  const { code, hreflang, htmlLang, direction, source } = locale;
  if (
    !isLocaleCodeLiteral(code) ||
    !isLocaleCodeLiteral(htmlLang) ||
    typeof hreflang !== "string" ||
    !hreflang.trim()
  ) {
    throw new Error(`Invalid locale code or hreflang in locales.json: ${code}`);
  }
  if ((direction !== "ltr" && direction !== "rtl") || !isLocaleSource(source)) {
    throw new Error(`Invalid direction or source in locales.json: ${code}`);
  }
  return Object.freeze({ ...locale, code, hreflang, htmlLang, direction, source });
});
const localeConfigByCode = new Map(configuredLocales.map((locale) => [locale.code, locale]));

const { defaultLocale } = localesConfig;
if (
  defaultLocale !== ENGLISH_LOCALE ||
  localeConfigByCode.size !== localeCodes.size ||
  configuredLocales.length !== localeCodes.size
) {
  throw new Error("locales.json must define the supported locale codes and English default");
}

export const DEFAULT_LOCALE = defaultLocale;
export const SUPPORTED_LOCALES = Object.freeze(configuredLocales.map(({ code }) => code));

export function getLocaleConfig(code: LocaleCode) {
  const locale = localeConfigByCode.get(code);
  if (!locale) throw new RangeError(`Unsupported locale: ${code}`);
  return locale;
}

export const PIPELINE_LOCALE_IDS = Object.freeze(
  configuredLocales.filter(({ source }) => source === "pipeline").map(({ id }) => id)
);

export function isPipelineLocaleId(id: string): boolean {
  return PIPELINE_LOCALE_IDS.includes(id);
}

const HOME_LABELS = Object.freeze(
  Object.fromEntries(configuredLocales.map(({ code, homeLabel }) => [code, homeLabel]))
);

export function getLocalizedHomeLabel(locale: LocaleCode): string {
  return HOME_LABELS[locale];
}

export const LOCALES: readonly LocaleDefinition[] = Object.freeze(
  configuredLocales.map(({
    code, language, routePrefix, nativePublicationDefault, label, nativeLabel,
    shortLabel, hreflang, htmlLang, direction,
  }) => Object.freeze({
    code, language, routePrefix, nativePublicationDefault, label, nativeLabel,
    shortLabel, hreflang, htmlLang, direction,
  }))
);

type TranslatedLocaleDefinition = LocaleDefinition & {
  readonly code: Exclude<LocaleCode, typeof DEFAULT_LOCALE>;
};

export const TRANSLATED_LOCALES = Object.freeze(
  LOCALES.filter(
    (locale): locale is TranslatedLocaleDefinition =>
      locale.code !== DEFAULT_LOCALE
  )
);

const localeByCode = new Map<string, LocaleDefinition>(
  LOCALES.map((locale) => [locale.code, locale])
);
const localeByPrefix = new Map(
  LOCALES.filter((locale) => locale.routePrefix).map((locale) => [
    locale.routePrefix,
    locale,
  ])
);

const localeAliases: Readonly<Record<string, LocaleCode>> = Object.freeze(
  LOCALES.reduce<Record<string, LocaleCode>>((aliases, locale) => {
    aliases[locale.code.toLowerCase()] = locale.code;
    aliases[locale.language] = locale.code;
    if (locale.routePrefix) aliases[locale.routePrefix] = locale.code;
    return aliases;
  }, {})
);

function normalizeLocaleAlias(value: string): string {
  return value
    .trim()
    .replace(/^\/+|\/+$/g, "")
    .replaceAll("_", "-")
    .toLowerCase();
}

export function isLocaleCode(value: unknown): value is LocaleCode {
  return typeof value === "string" && localeByCode.has(value);
}

export function resolveLocaleCode(value: string | null | undefined): LocaleCode | null {
  if (!value) return null;
  return localeAliases[normalizeLocaleAlias(value)] ?? null;
}

export function getLocale(value: LocaleCode | string): LocaleDefinition {
  const code = resolveLocaleCode(value);
  const locale = code ? localeByCode.get(code) : undefined;
  if (!locale) throw new RangeError(`Unsupported locale: ${value}`);
  return locale;
}

export function getLocaleByPrefix(prefix: string): LocaleDefinition | null {
  const normalized = normalizeLocaleAlias(prefix);
  if (!normalized) return getLocale(DEFAULT_LOCALE);
  return localeByPrefix.get(normalized) ?? null;
}

export function getLocalePathPrefix(locale: LocaleCode | string): string {
  const prefix = getLocale(locale).routePrefix;
  return prefix ? `/${prefix}` : "";
}

interface PathParts {
  pathname: string;
  suffix: string;
}

function splitPath(value: string): PathParts {
  if (/^[a-z][a-z\d+.-]*:\/\//i.test(value)) {
    throw new TypeError("Expected a pathname, not an absolute URL");
  }

  const suffixIndex = value.search(/[?#]/);
  const rawPathname = suffixIndex === -1 ? value : value.slice(0, suffixIndex);
  const suffix = suffixIndex === -1 ? "" : value.slice(suffixIndex);
  const pathname = `/${rawPathname}`.replace(/^\/+/, "/") || "/";

  return { pathname, suffix };
}

function findPrefixedLocale(pathname: string): LocaleDefinition | null {
  const firstSegment = pathname.split("/", 3)[1] ?? "";
  return localeByPrefix.get(firstSegment.toLowerCase()) ?? null;
}

export function getLocaleFromPathname(path: string): LocaleDefinition {
  const { pathname } = splitPath(path);
  return findPrefixedLocale(pathname) ?? getLocale(DEFAULT_LOCALE);
}

/**
 * Remove every recognized leading locale segment and preserve query/hash data.
 * Removing repeats makes locale replacement idempotent and repairs malformed
 * inputs such as `/de/es/breathe/box` instead of producing another double prefix.
 */
export function stripLocalePrefix(path: string): string {
  const { suffix, ...parts } = splitPath(path);
  let pathname = parts.pathname;

  while (true) {
    const locale = findPrefixedLocale(pathname);
    if (!locale) break;

    const prefix = `/${locale.routePrefix}`;
    pathname = pathname.slice(prefix.length);
    if (!pathname || pathname === "/") pathname = "/";
  }

  return `${pathname}${suffix}`;
}

export function localizePathname(path: string, locale: LocaleCode | string): string {
  const basePath = stripLocalePrefix(path);
  const { pathname, suffix } = splitPath(basePath);
  const prefix = getLocalePathPrefix(locale);

  if (!prefix) return `${pathname}${suffix}`;
  if (pathname === "/") return `${prefix}${suffix}`;
  return `${prefix}${pathname}${suffix}`;
}

export function buildLocalizedUrl(
  siteUrl: string,
  path: string,
  locale: LocaleCode | string
): string {
  const baseUrl = new URL(siteUrl);
  const origin = `${baseUrl.protocol}//${baseUrl.host}`;
  return new URL(localizePathname(path, locale), origin).toString();
}

/**
 * Build Next.js-compatible language alternates for a canonical page path.
 * English and x-default are always present even when a route is available in
 * only a subset of translated locales.
 */
export function buildHreflangAlternates(
  siteUrl: string,
  path: string,
  availableLocales: readonly LocaleCode[] = SUPPORTED_LOCALES
): Record<string, string> {
  const basePath = stripLocalePrefix(path);
  const englishUrl = buildLocalizedUrl(siteUrl, basePath, DEFAULT_LOCALE);
  const alternates: Record<string, string> = {
    [getLocale(DEFAULT_LOCALE).hreflang]: englishUrl,
    "x-default": englishUrl,
  };

  for (const localeCode of new Set(availableLocales)) {
    if (localeCode === DEFAULT_LOCALE) continue;
    const locale = getLocale(localeCode);
    alternates[locale.hreflang] = buildLocalizedUrl(siteUrl, basePath, localeCode);
  }

  return alternates;
}
