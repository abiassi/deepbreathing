import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { GestureDetector, usePanGesture } from 'react-native-gesture-handler';
import {
  SLIDER_MAX,
  SLIDER_MIN,
  SLIDER_STEP,
  multiplierToSlider,
  sliderFillPercent,
  sliderToMultiplier,
  speedOf,
} from '@resonance/domain';

import { metrics, palette, type MobileTheme } from '../mobile-theme';
import { withAlpha } from './theme';

const THUMB = 24;

interface Props {
  value: number;
  accent: string;
  theme: MobileTheme;
  label: string;
  valueText: (speed: number) => string;
  onChange: (multiplier: number) => void;
  onTouch?: () => void;
}

export function PaceSlider({ value, accent, theme, label, valueText, onChange, onTouch }: Props) {
  const [width, setWidth] = useState(0);
  const position = multiplierToSlider(value);
  const travel = Math.max(1, width - THUMB);
  const thumbX = (sliderFillPercent(position) / 100) * travel;

  const moveTo = (next: number) => {
    const stepped = SLIDER_MIN + Math.round((next - SLIDER_MIN) / SLIDER_STEP) * SLIDER_STEP;
    const clamped = Math.min(SLIDER_MAX, Math.max(SLIDER_MIN, stepped));
    onTouch?.();
    if (Math.abs(clamped - position) > 1e-6) onChange(sliderToMultiplier(clamped));
  };

  const pan = usePanGesture({
    // Vertical drags belong to the settings page.
    activeOffsetX: [-4, 4],
    failOffsetY: [-12, 12],
    runOnJS: true,
    onBegin: () => onTouch?.(),
    onUpdate: ({ x }) => moveTo(SLIDER_MIN + ((x - THUMB / 2) / travel) * (SLIDER_MAX - SLIDER_MIN)),
  });

  return (
    <GestureDetector gesture={pan}>
      <View
        accessible
        accessibilityRole="adjustable"
        accessibilityLabel={label}
        accessibilityValue={{ text: valueText(speedOf(value)) }}
        accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
        onAccessibilityAction={({ nativeEvent }) =>
          moveTo(position + (nativeEvent.actionName === 'increment' ? SLIDER_STEP : -SLIDER_STEP))}
        onLayout={({ nativeEvent }) => setWidth(nativeEvent.layout.width)}
        style={styles.target}
      >
        <View style={[styles.track, { backgroundColor: withAlpha(accent, 0.12) }]}>
          <View style={[styles.fill, { width: `${sliderFillPercent(position)}%`, backgroundColor: withAlpha(accent, 0.5) }]} />
        </View>
        <View style={[styles.thumb, {
          borderColor: palette[theme].border,
          boxShadow: `0 2px 6px ${palette[theme].shadow}`,
          transform: [{ translateX: thumbX }],
        }]} />
      </View>
    </GestureDetector>
  );
}

const styles = StyleSheet.create({
  target: { height: metrics.target, justifyContent: 'center' },
  track: { height: 6, borderRadius: 3, overflow: 'hidden' },
  fill: { height: 6 },
  thumb: { position: 'absolute', width: THUMB, height: THUMB, borderRadius: THUMB / 2, borderWidth: 1, backgroundColor: '#fffaf5' },
});
