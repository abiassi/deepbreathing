import AsyncStorage from '@react-native-async-storage/async-storage';

import {
  SUPPORTED_MOBILE_LOCALE_IDS,
  resolveMobileLocale,
  type MobileLocaleId,
} from './generated-translations';

const LOCALE_OVERRIDE_KEY = 'deepbreathing.locale-override.v1';
let pendingWrite = Promise.resolve();

export function isMobileLocaleId(value: unknown): value is MobileLocaleId {
  return SUPPORTED_MOBILE_LOCALE_IDS.some((id) => id === value);
}

export async function readLocaleOverride(): Promise<MobileLocaleId | null> {
  await pendingWrite;
  const value = await AsyncStorage.getItem(LOCALE_OVERRIDE_KEY);
  return isMobileLocaleId(value) ? value : null;
}

export function writeLocaleOverride(next: MobileLocaleId | null): Promise<void> {
  const write = pendingWrite.then(() =>
    next === null
      ? AsyncStorage.removeItem(LOCALE_OVERRIDE_KEY)
      : AsyncStorage.setItem(LOCALE_OVERRIDE_KEY, next),
  );
  pendingWrite = write.catch(() => {});
  return write;
}

export function resolveDeviceLocale(
  preferences: readonly { languageTag?: string | null; languageCode?: string | null }[],
  override: MobileLocaleId | null,
): MobileLocaleId {
  return resolveMobileLocale(
    preferences.map(({ languageTag, languageCode }) => languageTag?.trim() || languageCode || ''),
    override,
  );
}
