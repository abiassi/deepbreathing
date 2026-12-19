import * as Haptics from 'expo-haptics';
import { Platform } from 'react-native';

import { BreathingPhase } from '../components/breathing-web/types';

function feedback(android: Haptics.AndroidHaptics, fallback: () => Promise<void>) {
  // Native Android effects respect system touch feedback preferences. Older
  // API levels can reject individual effects, e.g. Confirm before Android 11.
  const result = Platform.OS === 'android'
    ? Haptics.performAndroidHapticsAsync(android).catch(fallback)
    : fallback();
  void result.catch(() => {});
}

export function fireSelectionHaptic() {
  feedback(Haptics.AndroidHaptics.Clock_Tick, Haptics.selectionAsync);
}

export function fireCompletionHaptic() {
  feedback(Haptics.AndroidHaptics.Confirm, () =>
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success));
}

export function firePhaseHaptic(phase: unknown) {
  if (phase === BreathingPhase.HoldIn || phase === BreathingPhase.HoldOut) {
    const tap = () => feedback(Haptics.AndroidHaptics.Keyboard_Tap, () =>
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium));
    for (let i = 0; i < 5; i += 1) setTimeout(tap, i * 80);
  } else if (phase === BreathingPhase.Exhale) {
    const tap = () => feedback(Haptics.AndroidHaptics.Long_Press, () =>
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy));
    tap();
    setTimeout(tap, 220);
  } else {
    fireSelectionHaptic();
  }
}
