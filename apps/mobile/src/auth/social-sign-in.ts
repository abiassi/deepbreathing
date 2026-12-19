import * as AppleAuthentication from 'expo-apple-authentication';
import { authClient } from './auth-client';

export async function canSignInWithApple() {
  if (process.env.EXPO_OS !== 'ios') return false;
  return AppleAuthentication.isAvailableAsync().catch(() => false);
}

export async function signInWithGoogle(): Promise<'authenticated' | 'dismissed' | 'failed'> {
  const result = await authClient.signIn.social({
    provider: 'google',
    callbackURL: '/',
  });
  if (result.error) return 'failed';

  // The Expo adapter also resolves the initial redirect when the browser is
  // dismissed. Only a session confirms that the callback installed a cookie.
  const session = await authClient.getSession();
  if (session.error) return 'failed';
  return session.data?.user.id ? 'authenticated' : 'dismissed';
}
