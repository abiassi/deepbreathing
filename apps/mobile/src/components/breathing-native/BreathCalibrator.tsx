import { useEffect, useEffectEvent, useState } from 'react';
import { AccessibilityInfo, StyleSheet, Text, View } from 'react-native';
import { GestureDetector, useLongPressGesture } from 'react-native-gesture-handler';
import Animated from 'react-native-reanimated';
import {
  BREATHING_PATTERNS,
  CALIBRATION_MAX_EXHALE_SECONDS,
  CALIBRATION_MIN_HOLD_SECONDS,
  calculateCalibratedPace,
  clampSpeed,
  type ModeName,
} from '@resonance/domain';

import { useMobileLocale } from '../../i18n/useMobileLocale';
import type { MobileTheme } from '../mobile-theme';
import { Icon } from './Icon';
import { PanelButton } from './PanelButton';
import { tokens, withAlpha } from './theme';

const MAX_HOLD_MS = CALIBRATION_MAX_EXHALE_SECONDS * 1000;
/** Size of the inner disc before a hold, as a share of the pad. It fills the pad at the longest exhale. */
const RESTING_DISC = 0.72;

type Stage =
  | { kind: 'ready' | 'tooShort' }
  | { kind: 'holding'; startMs: number }
  | { kind: 'result'; exhaleSeconds: number; speed: number };

interface Props {
  theme: MobileTheme;
  scale: number;
  mode: ModeName;
  reduceMotion: boolean;
  formatDecimal: (value: number) => string;
  onHaptic: () => void;
  onApply: (speed: number) => void;
  onCancel: () => void;
}

/** Hold the pad for one comfortable exhale to set the pace. With VoiceOver, one double tap starts and the next one ends. */
export function BreathCalibrator({ theme, scale, mode, reduceMotion, formatDecimal, onHaptic, onApply, onCancel }: Props) {
  const { tRuntime: t } = useMobileLocale();
  const [stage, setStage] = useState<Stage>({ kind: 'ready' });
  const [elapsedMs, setElapsedMs] = useState(0);
  const { ink, muted: soft } = tokens[theme];
  const pattern = BREATHING_PATTERNS[mode];
  const rem = (value: number) => value * 16 * scale;
  const font = (size: number, lineHeight: number) => ({ fontSize: rem(size), lineHeight: rem(lineHeight) });
  const seconds = (value: number) => t('ui.duration_sec', { n: formatDecimal(value) });
  const holding = stage.kind === 'holding';

  const begin = () => {
    setElapsedMs(0);
    setStage({ kind: 'holding', startMs: performance.now() });
    onHaptic();
  };

  const finish = () => {
    if (stage.kind !== 'holding') return;
    const held = Math.min(CALIBRATION_MAX_EXHALE_SECONDS, (performance.now() - stage.startMs) / 1000);
    onHaptic();
    if (held < CALIBRATION_MIN_HOLD_SECONDS) {
      setStage({ kind: 'tooShort' });
      AccessibilityInfo.announceForAccessibility(t('ui.calibrate_too_short'));
      return;
    }
    const { exhaleSeconds, multiplier } = calculateCalibratedPace(held, pattern);
    setElapsedMs(exhaleSeconds * 1000);
    // Saved paces have one decimal, so preview the pace that will still be there after a restart.
    setStage({ kind: 'result', exhaleSeconds, speed: clampSpeed(multiplier) });
    AccessibilityInfo.announceForAccessibility(t('ui.calibrate_result_label', { n: formatDecimal(exhaleSeconds) }));
  };

  const reset = () => {
    setElapsedMs(0);
    setStage({ kind: 'ready' });
  };

  // A native recogniser keeps the touch from the page's scrolling when the finger drifts during a long exhale.
  const hold = useLongPressGesture({
    minDuration: 0,
    maxDistance: 10_000,
    shouldCancelWhenOutside: false,
    runOnJS: true,
    onActivate: begin,
    onDeactivate: ({ canceled }) => {
      if (!canceled) finish();
      else if (holding) reset();
    },
  });

  const finishAtLimit = useEffectEvent(finish);
  const startMs = stage.kind === 'holding' ? stage.startMs : null;
  useEffect(() => {
    if (startMs === null) return;
    const clock = setInterval(() => setElapsedMs(Math.min(MAX_HOLD_MS, performance.now() - startMs)), 100);
    const limit = setTimeout(() => finishAtLimit(), MAX_HOLD_MS);
    return () => {
      clearInterval(clock);
      clearTimeout(limit);
    };
  }, [startMs]);

  const filled = stage.kind === 'holding' ? 1 : stage.kind === 'result' ? elapsedMs / MAX_HOLD_MS : 0;
  const pad = rem(9.5);
  const phases = stage.kind === 'result'
    ? [pattern.inhale, pattern.inhale2 ?? 0, pattern.holdIn, pattern.exhale, pattern.holdOut]
        .filter((value) => value > 0).map((value) => seconds(value * stage.speed)).join(' – ')
    : '';

  return (
    <View style={{ gap: rem(1) }}>
      <View style={{ gap: rem(0.25) }}>
        <Text accessibilityRole="header" allowFontScaling={false} style={[font(1, 1.5), styles.semibold, { color: ink }]}>{t('ui.calibrate_title')}</Text>
        <Text allowFontScaling={false} style={[font(0.875, 1.25), { color: soft }]}>{t('ui.calibrate_instruction')}</Text>
      </View>

      <GestureDetector gesture={hold}>
        <View
          accessible
          accessibilityRole="button"
          accessibilityLabel={t(holding ? 'ui.calibrate_holding' : 'ui.calibrate_hold_cta')}
          onAccessibilityTap={holding ? finish : begin}
          style={[styles.pad, { width: pad, height: pad, borderRadius: pad / 2, borderColor: withAlpha(pattern.color, 0.45) }]}
        >
          <Animated.View
            pointerEvents="none"
            style={[StyleSheet.absoluteFill, {
              borderRadius: pad / 2,
              backgroundColor: withAlpha(pattern.color, holding ? 0.3 : 0.18),
              transform: [{ scale: RESTING_DISC + (1 - RESTING_DISC) * (reduceMotion ? 0 : filled) }],
              transitionProperty: 'transform',
              transitionDuration: reduceMotion ? 0 : holding ? MAX_HOLD_MS : 300,
              transitionTimingFunction: holding ? 'linear' : 'ease-out',
            }]}
          />
          {holding || stage.kind === 'result' ? (
            <>
              {stage.kind === 'result' && <Icon name="check" size={rem(1.25)} color={ink} />}
              <Text allowFontScaling={false} style={[font(1.875, 2.25), styles.semibold, styles.tabular, { color: ink }]}>{seconds(elapsedMs / 1000)}</Text>
            </>
          ) : (
            <Text allowFontScaling={false} style={[font(0.875, 1.25), styles.semibold, styles.centered, { color: ink, paddingHorizontal: rem(1.5) }]}>{t('ui.calibrate_hold_cta')}</Text>
          )}
        </View>
      </GestureDetector>

      <View style={{ minHeight: rem(2.5), justifyContent: 'center' }}>
        {stage.kind === 'result' ? (
          <>
            <Text allowFontScaling={false} style={[font(0.75, 1), styles.centered, { color: soft }]}>{t('ui.calibrate_result_label', { n: formatDecimal(stage.exhaleSeconds) })}</Text>
            <Text allowFontScaling={false} style={[font(0.875, 1.25), styles.semibold, styles.tabular, styles.centered, { color: ink }]}>{phases}</Text>
          </>
        ) : (
          <Text allowFontScaling={false} style={[font(0.875, 1.25), styles.centered, { color: ink }]}>
            {holding ? t('ui.calibrate_holding') : stage.kind === 'tooShort' ? t('ui.calibrate_too_short') : ''}
          </Text>
        )}
      </View>

      <View style={[styles.actions, { gap: rem(0.5) }]}>
        {stage.kind === 'result' ? (
          <>
            <PanelButton theme={theme} scale={scale} label={t('ui.calibrate_try_again')} onPress={reset} />
            <PanelButton theme={theme} scale={scale} label={t('ui.calibrate_apply')} filled onPress={() => onApply(stage.speed)} />
          </>
        ) : (
          <PanelButton theme={theme} scale={scale} label={t('ui.back')} onPress={onCancel} />
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  semibold: { fontWeight: '600' },
  tabular: { fontVariant: ['tabular-nums'] },
  centered: { textAlign: 'center' },
  pad: { alignSelf: 'center', alignItems: 'center', justifyContent: 'center', borderWidth: 2 },
  actions: { flexDirection: 'row', flexWrap: 'wrap' },
});
