import { useCallback, useEffect, useState } from 'react';
import { AppState, StyleSheet, View } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { Stack } from 'expo-router';
import { useColorScheme } from 'react-native';
import { setAudioModeAsync } from 'expo-audio';

import BreathingExperienceDom from '../components/breathing-web/BreathingExperience.dom';
import { isMobileLocaleId } from '../i18n/locale-storage';
import { useMobileLocale } from '../i18n/useMobileLocale';

function toBreathingAppState(status: typeof AppState.currentState): 'active' | 'background' {
  return status === 'active' ? 'active' : 'background';
}

export default function BreatheWebScreen() {
  const colorScheme = useColorScheme();
  const theme: 'light' | 'dark' = colorScheme === 'light' ? 'light' : 'dark';
  const { locale, override, ready, setOverride } = useMobileLocale();
  const safeAreaInsets = useSafeAreaInsets();

  const handleEvent = useCallback(async (name: string, params?: Record<string, unknown>) => {
    const next = params?.locale;
    if (name === 'locale_change' && (next === null || isMobileLocaleId(next))) {
      await setOverride(next);
    }
  }, [setOverride]);

  const [appState, setAppState] = useState<'active' | 'background'>(
    toBreathingAppState(AppState.currentState),
  );

  useEffect(() => {
    (async () => {
      try {
        await setAudioModeAsync({
          playsInSilentMode: true,
          interruptionMode: 'mixWithOthers',
          allowsRecording: false,
          shouldPlayInBackground: false,
          shouldRouteThroughEarpiece: false,
        });
      } catch {
        // Non-fatal — audio cues degrade gracefully.
      }
    })();
  }, []);

  useEffect(() => {
    const sub = AppState.addEventListener('change', (next) => {
      setAppState(toBreathingAppState(next));
    });
    return () => sub.remove();
  }, []);

  return (
    <View style={styles.container}>
      <Stack.Screen options={{ headerShown: false }} />
      <SafeAreaView style={styles.safeArea} edges={[]}>
        {ready && (
          <BreathingExperienceDom
            dom={{
              style: { flex: 1 },
              contentInsetAdjustmentBehavior: 'never',
              automaticallyAdjustContentInsets: false,
              automaticallyAdjustsScrollIndicatorInsets: false,
              showsVerticalScrollIndicator: false,
              showsHorizontalScrollIndicator: false,
              contentInset: { top: 0, right: 0, bottom: 0, left: 0 },
            }}
            locale={locale}
            localeOverride={override}
            forcedTheme={theme}
            appState={appState}
            isNativeApp
            safeAreaInsets={safeAreaInsets}
            onEvent={handleEvent}
          />
        )}
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000',
  },
  safeArea: {
    flex: 1,
  },
});
