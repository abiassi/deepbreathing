import { afterEach, describe, expect, it, vi } from 'vitest';
import { Platform } from 'react-native';
import * as Haptics from 'expo-haptics';
import { BreathingPhase } from '../components/breathing-web/types';
import { fireCompletionHaptic, firePhaseHaptic, fireSelectionHaptic } from './native-haptics';

vi.mock('react-native', () => ({ Platform: { OS: 'android' } }));
vi.mock('expo-haptics', () => ({
  AndroidHaptics: { Clock_Tick: 'tick', Long_Press: 'long-press', Confirm: 'confirm' },
  NotificationFeedbackType: { Success: 'success' },
  ImpactFeedbackStyle: { Heavy: 'heavy' },
  performAndroidHapticsAsync: vi.fn(async () => {}),
  selectionAsync: vi.fn(async () => {}),
  notificationAsync: vi.fn(async () => {}),
  impactAsync: vi.fn(async () => {}),
}));

describe('native breathing haptics', () => {
  afterEach(() => {
    vi.useRealTimers();
    vi.clearAllMocks();
    vi.restoreAllMocks();
  });

  it('uses Android clock ticks and preserves iOS selection feedback for pace changes', () => {
    fireSelectionHaptic();
    expect(Haptics.performAndroidHapticsAsync).toHaveBeenCalledExactlyOnceWith('tick');
    expect(Haptics.selectionAsync).not.toHaveBeenCalled();
    vi.spyOn(Platform, 'OS', 'get').mockReturnValue('ios');
    fireSelectionHaptic();
    expect(Haptics.selectionAsync).toHaveBeenCalledOnce();
  });

  it('uses two Android effects for exhale without a second vibration path', () => {
    vi.useFakeTimers();
    firePhaseHaptic(BreathingPhase.Exhale);
    expect(Haptics.performAndroidHapticsAsync).toHaveBeenCalledExactlyOnceWith('long-press');
    vi.advanceTimersByTime(220);
    expect(Haptics.performAndroidHapticsAsync).toHaveBeenCalledTimes(2);
    expect(Haptics.impactAsync).not.toHaveBeenCalled();
  });

  it('falls back when the Android confirmation effect is unavailable', async () => {
    vi.mocked(Haptics.performAndroidHapticsAsync).mockRejectedValueOnce(new Error('unsupported'));
    fireCompletionHaptic();
    await Promise.resolve();
    expect(Haptics.notificationAsync).toHaveBeenCalledExactlyOnceWith('success');
  });

  it('preserves iOS success feedback', () => {
    vi.spyOn(Platform, 'OS', 'get').mockReturnValue('ios');
    fireCompletionHaptic();
    expect(Haptics.notificationAsync).toHaveBeenCalledExactlyOnceWith('success');
    expect(Haptics.performAndroidHapticsAsync).not.toHaveBeenCalled();
  });
});
