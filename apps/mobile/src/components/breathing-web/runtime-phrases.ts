import {
  MOBILE_LOCALES,
  MOBILE_TRANSLATIONS,
  resolveMobileLocale,
  type MobileRuntimePhraseKey,
} from '../../i18n/generated-translations';
import type { ModeName } from './types';

export type RuntimePhraseKey = MobileRuntimePhraseKey;
export type MobileMessageVariables = Record<string, string | number>;

export interface ResolvedPhrase {
  text: string;
  source: 'locale' | 'fallback_en';
}

export function formatMobileMessage(template: string, vars?: MobileMessageVariables): string {
  if (!vars) return template;
  return template.replace(/\{(\w+)\}/g, (_match, key: string) => String(vars[key] ?? ''));
}

export function resolveRuntimeModeLabel(locale: string, mode: ModeName): string {
  return MOBILE_TRANSLATIONS[resolveMobileLocale([locale])].modeLabels[mode];
}

export function detectRuntimeLocale(): string {
  const preferredTags: string[] = [];
  if (typeof window !== 'undefined') {
    const config: unknown = Reflect.get(window, '__MT_CONFIG__');
    if (config && typeof config === 'object' && 'lang' in config && typeof config.lang === 'string') {
      preferredTags.push(config.lang);
    }
    const prefix = window.location.pathname.split('/')[1]?.toLowerCase();
    if (MOBILE_LOCALES.some(({ id, language }) => prefix === id || prefix === language)) {
      preferredTags.push(prefix);
    }
  }
  if (typeof document !== 'undefined') preferredTags.push(document.documentElement.lang);
  if (typeof navigator !== 'undefined') preferredTags.push(...(navigator.languages ?? []), navigator.language);
  return resolveMobileLocale(preferredTags);
}

export function createRuntimePhraseResolver(locale: string) {
  const id = resolveMobileLocale([locale]);
  const metadata = MOBILE_LOCALES.find((entry) => entry.id === id) ?? MOBILE_LOCALES[0];
  const translations = MOBILE_TRANSLATIONS[id];
  return {
    ...metadata,
    locale: id,
    translations,
    resolve: (key: RuntimePhraseKey, vars?: MobileMessageVariables): ResolvedPhrase => ({
      text: formatMobileMessage(translations.runtimePhrases[key], vars),
      source: 'locale',
    }),
    neutral: (_key: RuntimePhraseKey) => '...',
  };
}
