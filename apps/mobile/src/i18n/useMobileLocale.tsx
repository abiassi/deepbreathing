import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { useLocales } from 'expo-localization';

import {
  formatMobilePlural,
  type MobileLocaleId,
  type MobileModeName,
  type MobilePluralKey,
  type MobileShellKey,
} from './generated-translations';
import { readLocaleOverride, resolveDeviceLocale, writeLocaleOverride } from './locale-storage';
import {
  createRuntimePhraseResolver,
  formatMobileMessage,
  type MobileMessageVariables,
  type RuntimePhraseKey,
} from '../components/breathing-web/runtime-phrases';

function createLocaleStrings(locale: MobileLocaleId) {
  const { code, direction, language, translations, resolve } = createRuntimePhraseResolver(locale);
  return {
    locale,
    bcp47: code,
    direction,
    tShell: (key: MobileShellKey, vars?: MobileMessageVariables) =>
      formatMobileMessage(translations.shell[key], vars),
    tRuntime: (key: RuntimePhraseKey, vars?: MobileMessageVariables) => resolve(key, vars).text,
    formatPlural: (key: MobilePluralKey, count: number) => formatMobilePlural(locale, key, count),
    modeInfo: (mode: MobileModeName) => translations.modes[mode],
    privacyPolicyUrl: (platform: string) => {
      const prefix = locale === 'en-us' ? '' : `/${language}`;
      const page = platform === 'ios' ? (prefix ? 'ios-privacy' : 'ios-privacy.html') : 'privacy';
      return `https://deepbreathingexercises.com${prefix}/${page}`;
    },
  };
}

type MobileLocaleContextValue = ReturnType<typeof createLocaleStrings> & {
  ready: boolean;
  override: MobileLocaleId | null;
  setOverride: (next: MobileLocaleId | null) => Promise<void>;
};

const MobileLocaleContext = createContext<MobileLocaleContextValue | null>(null);

export function MobileLocaleProvider({ children }: { children: ReactNode }) {
  const preferences = useLocales();
  const [storedOverride, setStoredOverride] = useState<MobileLocaleId | null>();

  useEffect(() => {
    let active = true;
    void readLocaleOverride().catch(() => null).then((saved) => {
      if (active) setStoredOverride((current) => current === undefined ? saved : current);
    });
    return () => { active = false; };
  }, []);

  const setOverride = useCallback(async (next: MobileLocaleId | null) => {
    setStoredOverride(next);
    await writeLocaleOverride(next).catch(() => {});
  }, []);

  const ready = storedOverride !== undefined;
  const override = storedOverride ?? null;
  const locale = resolveDeviceLocale(preferences, override);
  const strings = useMemo(() => createLocaleStrings(locale), [locale]);
  const value = useMemo(
    () => ({ ...strings, ready, override, setOverride }),
    [strings, ready, override, setOverride],
  );

  return <MobileLocaleContext.Provider value={value}>{children}</MobileLocaleContext.Provider>;
}

export function useMobileLocale() {
  const value = useContext(MobileLocaleContext);
  if (!value) throw new Error('useMobileLocale requires MobileLocaleProvider');
  return value;
}
