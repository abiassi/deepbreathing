import { buildHreflangAlternates, DEFAULT_LOCALE } from "@/i18n";
import {
  getNativeAvailableLocales,
  getNativeRouteByPath,
} from "@/i18n/route-manifest";
import { resolveNativeI18nMode } from "@/i18n/serving-mode";

export function buildNativeAlternates(siteUrl: string, canonicalPath: string) {
  const canonical = new URL(canonicalPath, siteUrl).toString();
  const route = getNativeRouteByPath(canonicalPath);
  if (!route?.indexable) return { canonical };

  const locales = getNativeAvailableLocales(route, resolveNativeI18nMode());
  if (!locales.some((locale) => locale !== DEFAULT_LOCALE)) {
    return { canonical };
  }

  return {
    canonical,
    languages: buildHreflangAlternates(siteUrl, route.path, locales),
  };
}
