import { expoClient } from '@better-auth/expo/client';
import { createAuthClient } from 'better-auth/react';
import * as SecureStore from 'expo-secure-store';
import type { MOBILE_LOCALES } from '../i18n/generated-translations';

export const AUTH_API_ORIGIN = 'https://origin.deepbreathingexercises.com';

export const authClient = createAuthClient({
  baseURL: AUTH_API_ORIGIN,
  plugins: [
    expoClient({
      scheme: 'deepbreathing',
      storagePrefix: 'deepbreathing',
      storage: SecureStore,
    }),
  ],
});

export const { signOut, useSession } = authClient;

export function accountDeletionFetchOptions(locale: (typeof MOBILE_LOCALES)[number]['code']) {
  return { headers: { 'x-dbe-locale': locale } } satisfies NonNullable<
    Parameters<typeof authClient.deleteUser>[1]
  >;
}
