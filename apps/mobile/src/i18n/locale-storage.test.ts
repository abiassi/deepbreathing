/// <reference types="node" />

import { readFileSync } from 'node:fs';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import appConfig from '../../app.json';
import sourceConfig from '../../../../src/i18n/locales.json';
import { RESONANCE_STORAGE_KEYS, mirrorPersist } from '../breathing/resonance-mirror';
import { createRuntimePhraseResolver, resolveRuntimeModeLabel } from '../components/breathing-web/runtime-phrases';
import { ModeName } from '../components/breathing-web/types';
import { MOBILE_LOCALES, formatMobilePlural } from './generated-translations';
import { readLocaleOverride, resolveDeviceLocale, writeLocaleOverride } from './locale-storage';

const mocks = vi.hoisted(() => ({
  storage: new Map<string, string>(),
  accountId: null as string | null,
}));

vi.mock('@react-native-async-storage/async-storage', () => ({
  default: {
    getItem: async (key: string) => mocks.storage.get(key) ?? null,
    setItem: async (key: string, value: string) => { mocks.storage.set(key, value); },
    removeItem: async (key: string) => { mocks.storage.delete(key); },
  },
}));
vi.mock('expo-constants', () => ({ default: {} }));
vi.mock('expo-crypto', () => ({ randomUUID: () => 'guest-id' }));
vi.mock('expo-network', () => ({ getNetworkStateAsync: async () => ({ isConnected: true }) }));
vi.mock('../auth/auth-client', () => ({
  AUTH_API_ORIGIN: 'https://sync.test',
  authClient: {
    getCookie: () => mocks.accountId ? 'test-session' : null,
    getSession: async () => ({ data: { user: { id: mocks.accountId } } }),
  },
}));

beforeEach(() => {
  mocks.storage.clear();
  mocks.accountId = null;
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('device language override', () => {
  it('stores and clears the choice using its own device key', async () => {
    expect(await readLocaleOverride()).toBeNull();
    await writeLocaleOverride('ja-jp');
    expect(await AsyncStorage.getItem('deepbreathing.locale-override.v1')).toBe('ja-jp');
    expect(await readLocaleOverride()).toBe('ja-jp');
    expect(await AsyncStorage.getItem(RESONANCE_STORAGE_KEYS.SETTINGS)).toBeNull();
    await writeLocaleOverride(null);
    expect(await AsyncStorage.getItem('deepbreathing.locale-override.v1')).toBeNull();
    expect(await readLocaleOverride()).toBeNull();
  });

  it('ignores a stored value outside the locale registry', async () => {
    await AsyncStorage.setItem('deepbreathing.locale-override.v1', 'unavailable');
    expect(await readLocaleOverride()).toBeNull();
  });

  it('persists the latest selection when updates overlap', async () => {
    await Promise.all([writeLocaleOverride('pl-pl'), writeLocaleOverride(null), writeLocaleOverride('de-de')]);
    expect(await readLocaleOverride()).toBe('de-de');
  });

  it('survives account owner changes and practice settings writes without entering sync', async () => {
    const fetchSync = vi.fn(async (_url: string, _request?: RequestInit) => Response.json({}));
    vi.stubGlobal('fetch', fetchSync);
    const { getOrCreateGuestId, hydrateAccountState, prepareStorageOwner } =
      await import('../sync/session-sync-client');
    const guest = { kind: 'guest', id: await getOrCreateGuestId() } as const;
    await prepareStorageOwner(guest);
    await writeLocaleOverride('sv-se');
    const settings = { mode: ModeName.Coherent, speed: 1.2 };
    await mirrorPersist(RESONANCE_STORAGE_KEYS.SETTINGS, JSON.stringify(settings));

    mocks.accountId = 'account-a';
    expect(await hydrateAccountState()).toBe(true);
    expect(await readLocaleOverride()).toBe('sv-se');
    expect(await AsyncStorage.getItem(RESONANCE_STORAGE_KEYS.SETTINGS)).toBeNull();
    const mergeRequest = fetchSync.mock.calls.find(([url]) => url.endsWith('/sync/merge'))?.[1];
    expect(JSON.parse(String(mergeRequest?.body))).toEqual({ stats: null, settings });

    mocks.accountId = 'account-b';
    expect(await hydrateAccountState()).toBe(true);
    expect(await readLocaleOverride()).toBe('sv-se');

    mocks.accountId = null;
    await prepareStorageOwner(guest);
    expect(await readLocaleOverride()).toBe('sv-se');
  });
});

describe('mobile locale resolution', () => {
  it('walks the device preference list in order and falls back to language codes', () => {
    expect(resolveDeviceLocale([
      { languageTag: 'zh-Hant-TW', languageCode: 'zh' },
      { languageTag: 'fr-CA', languageCode: 'fr' },
      { languageTag: 'ja-JP', languageCode: 'ja' },
    ], null)).toBe('fr-fr');
    expect(resolveDeviceLocale([{ languageTag: '', languageCode: 'pt' }], null)).toBe('pt-br');
    expect(resolveDeviceLocale([{ languageTag: 'ko-KR' }], null)).toBe('en-us');
  });

  it('resolves new preferences and selections without holding onto the previous locale', () => {
    const original = [{ languageTag: 'en-US' }];
    const changed = [{ languageTag: 'nl-NL' }];
    expect(resolveDeviceLocale(original, null)).toBe('en-us');
    expect(resolveDeviceLocale(changed, null)).toBe('nl-nl');
    expect(resolveDeviceLocale(changed, 'ja-jp')).toBe('ja-jp');
    expect(resolveDeviceLocale(original, 'ja-jp')).toBe('ja-jp');
    expect(resolveDeviceLocale(original, null)).toBe('en-us');
  });

  it('resolves accented runtime phrases and localized mode labels from the selected locale', () => {
    expect(createRuntimePhraseResolver('ja').code).toBe('ja-JP');
    expect(createRuntimePhraseResolver('es-ES').resolve('session.ready_to_start').text).toBe('¿Listo para comenzar?');
    expect(resolveRuntimeModeLabel('pl', ModeName.Box)).toBe('Oddychanie kwadratowe');
  });

  it('formats Polish singular, few, and many forms for practice receipts', () => {
    expect(formatMobilePlural('pl-pl', 'sessions_count', 1)).toBe('1 sesja');
    expect(formatMobilePlural('pl-pl', 'sessions_count', 22)).toBe('22 sesje');
    expect(formatMobilePlural('pl-pl', 'sessions_count', 12)).toBe('12 sesji');
    expect(formatMobilePlural('pl-pl', 'minutes_of_calm', 2)).toBe('2 minuty spokoju');
    expect(formatMobilePlural('pl-pl', 'sessions_keep_headline', 5)).toContain('5 sesji');
  });
});

it('declares every source locale and the corresponding native resource file in Expo', () => {
  const locales = sourceConfig.locales.filter(({ nativePublicationDefault }) => nativePublicationDefault);
  const tags = locales.map(({ code, language }) => language === 'pt' ? code : language);
  const sources = Object.fromEntries(locales.map(({ language }) => [language, `./locales/${language}.json`]));
  expect(MOBILE_LOCALES).toEqual(locales.map(({ id, code, language, direction, nativeLabel }) =>
    ({ id, code, language, direction, nativeLabel })));
  expect(appConfig.expo.plugins).toContainEqual(['expo-localization', {
    supportedLocales: { ios: tags, android: tags },
  }]);
  expect(appConfig.expo.locales).toEqual(sources);
  for (const source of Object.values(sources)) {
    const { ios: messages } = JSON.parse(readFileSync(new URL(`../../${source}`, import.meta.url), 'utf8'));
    expect(messages.CFBundleDisplayName).toBe('Deep Breathing');
    expect(messages.NSMicrophoneUsageDescription).toEqual(expect.any(String));
    expect(messages.NSMicrophoneUsageDescription.trim()).not.toBe('');
  }
});
