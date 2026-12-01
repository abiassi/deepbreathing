import "server-only";

import { isPipelineLocale, loadPipelineContent, type PipelineLocaleId } from "@/i18n/generated/pipeline-loaders";

import type { ForIndexContent } from "../types";

import publication from "../publication.json";

export type ForIndexContentLocale = "de-de" | "es-es" | "fr-fr" | "ja-jp" | "pt-br" | PipelineLocaleId;

const contentLoaders = {
  "de-de": () => import("../messages/de-de.json").then((module) => module.default),
  "es-es": () => import("../messages/es-es.json").then((module) => module.default),
  "fr-fr": () => import("../messages/fr-fr.json").then((module) => module.default),
  "ja-jp": () => import("../messages/ja-jp.json").then((module) => module.default),
  "pt-br": () => import("../messages/pt-br.json").then((module) => module.default),
} as const;

type Coverage = {
  expectedMessages: number;
  locales: Record<Exclude<ForIndexContentLocale, PipelineLocaleId>, {
    publishable: boolean;
    resolvedMessages: number;
    sha256: string | null;
  }>;
};

export async function loadForIndexContent(
  locale: ForIndexContentLocale,
): Promise<ForIndexContent> {
  if (isPipelineLocale(locale)) return loadPipelineContent(locale, "for-index", "page");

  const coverage = publication as Coverage;
  const localeCoverage = coverage.locales[locale];
  if (
    !localeCoverage.publishable
      || !localeCoverage.sha256
      || localeCoverage.resolvedMessages !== coverage.expectedMessages
  ) {
    throw new Error(
      `Native i18n for-index content is incomplete for ${locale}; refusing English fallback`,
    );
  }

  return contentLoaders[locale]() as Promise<ForIndexContent>;
}
