import "server-only";

import { isPipelineLocale, loadPipelineContent, type PipelineLocaleId } from "@/i18n/generated/pipeline-loaders";

import type { HolidayBreathingContent, HolidayContentLocale } from "../types";

import publication from "../publication.json";

const contentLoaders = {
  "de-de": () =>
    import("../messages/de-de.json").then((module) => module.default),
  "es-es": () =>
    import("../messages/es-es.json").then((module) => module.default),
  "fr-fr": () =>
    import("../messages/fr-fr.json").then((module) => module.default),
  "ja-jp": () =>
    import("../messages/ja-jp.json").then((module) => module.default),
  "pt-br": () =>
    import("../messages/pt-br.json").then((module) => module.default),
} as const;

type Coverage = {
  expectedMessages: number;
  locales: Record<
    Exclude<HolidayContentLocale, PipelineLocaleId>,
    {
      publishable: boolean;
      resolvedMessages: number;
      sha256: string | null;
    }
  >;
};

export async function loadHolidayContent(
  locale: HolidayContentLocale,
): Promise<HolidayBreathingContent> {
  if (isPipelineLocale(locale)) return loadPipelineContent(locale, "holiday-breathing", "page");

  const coverage = publication as Coverage;
  const localeCoverage = coverage.locales[locale];
  if (
    !localeCoverage?.publishable ||
    !localeCoverage.sha256 ||
    localeCoverage.resolvedMessages !== coverage.expectedMessages
  ) {
    throw new Error(
      `Native i18n holiday content is incomplete for ${locale}; refusing English fallback`,
    );
  }

  return contentLoaders[locale]() as Promise<HolidayBreathingContent>;
}
