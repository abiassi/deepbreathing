import { useEffect, useState } from 'react';
import {
  AccessibilityInfo,
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import * as AppleAuthentication from 'expo-apple-authentication';
import { Image } from 'expo-image';

import { authClient } from './auth-client';
import { useMobileLocale } from '../i18n/useMobileLocale';

type SignInError =
  | 'auth_apple_failed'
  | 'auth_apple_missing_token'
  | 'auth_apple_missing_code'
  | 'auth_google_failed';

const GOOGLE_G_ICON = 'data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCAyNCAyNCI+CiAgPHBhdGggZmlsbD0iIzQyODVGNCIgZD0iTTIyLjU2IDEyLjI1YzAtLjc4LS4wNy0xLjUzLS4yLTIuMjVIMTJ2NC4yNmg1LjkyYTUuMDYgNS4wNiAwIDAgMS0yLjIgMy4zMnYyLjc3aDMuNTdjMi4wOC0xLjkyIDMuMjgtNC43NCAzLjI4LTguMXoiLz4KICA8cGF0aCBmaWxsPSIjMzRBODUzIiBkPSJNMTIgMjNjMi45NyAwIDUuNDYtLjk4IDcuMjgtMi42NmwtMy41Ny0yLjc3Yy0uOTguNjYtMi4yMyAxLjA2LTMuNzEgMS4wNi0yLjg2IDAtNS4yOS0xLjkzLTYuMTYtNC41M0gyLjE4djIuODRDMy45OSAyMC41MyA3LjcgMjMgMTIgMjN6Ii8+CiAgPHBhdGggZmlsbD0iI0ZCQkMwNSIgZD0iTTUuODQgMTQuMDlBNi40IDYuNCAwIDAgMSA1LjQ5IDEyYzAtLjczLjEzLTEuNDMuMzUtMi4wOVY3LjA3SDIuMThBMTEgMTEgMCAwIDAgMSAxMmMwIDEuNzguNDMgMy40NSAxLjE4IDQuOTN6Ii8+CiAgPHBhdGggZmlsbD0iI0VBNDMzNSIgZD0iTTEyIDUuMzhjMS42MiAwIDMuMDYuNTYgNC4yMSAxLjY0bDMuMTUtMy4xNUMxNy40NSAyLjA5IDE0Ljk3IDEgMTIgMSA3LjcgMSAzLjk5IDMuNDcgMi4xOCA3LjA3bDMuNjYgMi44NGMuODctMi42IDMuMy00LjUzIDYuMTYtNC41M3oiLz4KPC9zdmc+Cg==';

interface Props {
  theme: 'light' | 'dark';
  onAuthenticated?: () => void;
}

export default function AuthActions({ theme, onAuthenticated }: Props) {
  const [appleAvailable, setAppleAvailable] = useState(process.env.EXPO_OS === 'ios');
  const [pending, setPending] = useState<'apple' | 'google' | null>(null);
  const { bcp47, tShell } = useMobileLocale();
  const [error, setError] = useState<SignInError | null>(null);
  const pendingLabel = pending ? tShell(pending === 'apple' ? 'signing_in_apple' : 'signing_in_google') : null;
  const errorLabel = error ? tShell(error) : null;

  useEffect(() => {
    AppleAuthentication.isAvailableAsync()
      .then(setAppleAvailable)
      .catch(() => setAppleAvailable(false));
  }, []);

  useEffect(() => {
    if (pendingLabel) {
      AccessibilityInfo.announceForAccessibility(pendingLabel);
    } else if (errorLabel) {
      AccessibilityInfo.announceForAccessibility(tShell('sign_in_failed_announcement', { error: errorLabel }));
    }
  }, [errorLabel, pendingLabel, tShell]);

  const continueWithApple = async () => {
    if (pending !== null) return;
    setPending('apple');
    setError(null);
    try {
      const credential = await AppleAuthentication.signInAsync({
        requestedScopes: [
          AppleAuthentication.AppleAuthenticationScope.FULL_NAME,
          AppleAuthentication.AppleAuthenticationScope.EMAIL,
        ],
      });
      if (!credential.identityToken) {
        setError('auth_apple_missing_token');
        return;
      }
      if (!credential.authorizationCode) {
        setError('auth_apple_missing_code');
        return;
      }
      const result = await authClient.signIn.social({
        provider: 'apple',
        idToken: { token: credential.identityToken },
        // The server exchanges this one-time code for an Apple refresh token
        // before Better Auth persists the account. Keeping the exchange on the
        // server means the Apple private key never reaches the app bundle.
        additionalData: { authorizationCode: credential.authorizationCode },
      });
      if (result.error) {
        setError('auth_apple_failed');
        return;
      }
      AccessibilityInfo.announceForAccessibility(tShell('signed_in_apple'));
      onAuthenticated?.();
    } catch (caught) {
      const canceled = caught && typeof caught === 'object' && 'code' in caught
        && caught.code === 'ERR_REQUEST_CANCELED';
      if (!canceled) setError('auth_apple_failed');
    } finally {
      setPending(null);
    }
  };

  const continueWithGoogle = async () => {
    if (pending !== null) return;
    setPending('google');
    setError(null);
    try {
      const result = await authClient.signIn.social({
        provider: 'google',
        callbackURL: '/',
      });
      if (result.error) {
        setError('auth_google_failed');
        return;
      }
      AccessibilityInfo.announceForAccessibility(tShell('signed_in_google'));
      onAuthenticated?.();
    } catch {
      setError('auth_google_failed');
    } finally {
      setPending(null);
    }
  };

  const dark = theme === 'dark';
  return (
    <View style={styles.stack}>
      {appleAvailable && (
        <View style={styles.buttonFrame}>
          <AppleAuthentication.AppleAuthenticationButton
            buttonType={AppleAuthentication.AppleAuthenticationButtonType.CONTINUE}
            buttonStyle={
              dark
                ? AppleAuthentication.AppleAuthenticationButtonStyle.WHITE
                : AppleAuthentication.AppleAuthenticationButtonStyle.BLACK
            }
            cornerRadius={13}
            style={styles.appleButton}
            onPress={continueWithApple}
            accessible
            accessibilityRole="button"
            accessibilityLanguage={bcp47}
            accessibilityLabel={tShell(pending === 'apple' ? 'signing_in_apple' : 'continue_with_apple')}
            accessibilityHint={tShell('sign_in_apple_hint')}
            accessibilityState={{ disabled: pending !== null, busy: pending === 'apple' }}
          />
          {pending === 'apple' && (
            <View pointerEvents="none" style={styles.spinnerOverlay}>
              <ActivityIndicator color={dark ? '#15100d' : '#fff'} accessibilityLabel={tShell('signing_in_apple')} />
            </View>
          )}
        </View>
      )}

      <Pressable
        disabled={pending !== null}
        onPress={continueWithGoogle}
        accessibilityRole="button"
        accessibilityLanguage={bcp47}
        accessibilityLabel={tShell(pending === 'google' ? 'signing_in_google' : 'continue_with_google')}
        accessibilityHint={tShell('sign_in_google_hint')}
        accessibilityState={{ disabled: pending !== null, busy: pending === 'google' }}
        style={({ pressed }) => [
          styles.googleButton,
          { borderColor: dark ? '#5a4538' : '#d8c0ad' },
          pressed && styles.pressed,
        ]}
      >
        {pending === 'google' ? (
          <ActivityIndicator color={dark ? '#f1dfce' : '#422a1c'} accessibilityLabel={tShell('signing_in_google')} />
        ) : (
          <>
            <Image
              source={GOOGLE_G_ICON}
              style={styles.googleIcon}
              contentFit="contain"
              accessible={false}
              alt=""
            />
            <Text style={[styles.googleLabel, { color: dark ? '#f1dfce' : '#422a1c' }]}>
              {tShell('continue_with_google')}
            </Text>
          </>
        )}
      </Pressable>
      {pendingLabel ? (
        <Text style={[styles.status, { color: dark ? '#b9957c' : '#8e6b53' }]} accessibilityLanguage={bcp47} accessibilityRole="alert" accessibilityLiveRegion="polite">
          {pendingLabel}
        </Text>
      ) : null}
      {errorLabel ? <Text style={[styles.error, { color: dark ? '#f0a08c' : '#9f352b' }]} accessibilityLanguage={bcp47} accessibilityRole="alert" accessibilityLiveRegion="polite">{errorLabel}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  stack: { gap: 10, width: '100%' },
  buttonFrame: { height: 50, position: 'relative' },
  appleButton: { width: '100%', height: 50 },
  spinnerOverlay: {
    ...StyleSheet.absoluteFill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  googleButton: {
    height: 50,
    borderRadius: 13,
    borderWidth: StyleSheet.hairlineWidth,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
  },
  pressed: { opacity: 0.72 },
  googleIcon: { width: 20, height: 20 },
  googleLabel: { fontSize: 16, fontWeight: '600' },
  status: { fontSize: 12, textAlign: 'center' },
  error: { fontSize: 12, textAlign: 'center' },
});
