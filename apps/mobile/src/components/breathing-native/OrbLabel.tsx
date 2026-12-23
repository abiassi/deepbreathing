import { StyleSheet, Text, View } from 'react-native';
import Animated from 'react-native-reanimated';

import { PAUSE_HINT_FADE_MS } from '../../breathing/usePauseHint';
import { textWidth } from '../../../modules/breathing-canvas';

const CJK = /[\u3040-\u30ff\u3400-\u9fff]/;

const labelSpacing = (size: number) => (size < 14 ? 0.02 : size < 18 ? 0.04 : 0.06);

interface FitOptions {
  width: number;
  maxHeight: number;
  min: number;
  max: number;
  weight: 'regular' | 'medium' | 'bold';
  lineHeight: number;
  /** Letter spacing in ems at a given size. */
  spacing: (size: number) => number;
  /** Space taken at the start of the first line. */
  indent?: number;
}

/** Breaks text between words only. Null when one word is wider than the box. */
function wrap(words: string[], joiner: string, width: number, indent: number, measure: (line: string) => number) {
  const lines: string[] = [];
  let line = '';
  for (const word of words) {
    const next = line ? line + joiner + word : word;
    const room = width - (lines.length === 0 ? indent : 0);
    if (measure(next) <= room) line = next;
    else {
      if (!line || measure(word) > width) return null;
      lines.push(line);
      line = word;
    }
  }
  return [...lines, line];
}

/** Largest size, in half points, at which whole words fit the box, with the lines evened out. */
function fit(text: string, options: FitOptions) {
  const { width, maxHeight, min, max, weight, lineHeight, spacing, indent = 0 } = options;
  const cjk = CJK.test(text);
  // Japanese has no spaces, so it only breaks after punctuation.
  const words = cjk ? text.split(/(?<=[、。！？…])|\s+/).filter(Boolean) : text.trim().split(/\s+/);
  const joiner = cjk ? '' : ' ';
  for (let size = max; ; size = Math.max(min, size - 0.5)) {
    const measure = (line: string) => textWidth(line, size, weight, cjk ? 0 : spacing(size) * size);
    const lines = wrap(words, joiner, width, indent, measure);
    if (lines && lines.length * size * lineHeight <= maxHeight) {
      let [low, high, balanced] = [width / 2, width, lines];
      while (lines.length > 1 && high - low > 1) {
        const middle = (low + high) / 2;
        const narrower = wrap(words, joiner, middle, indent, measure);
        if (narrower?.length === lines.length) [high, balanced] = [middle, narrower];
        else low = middle;
      }
      return { size, lines: balanced, spacing: cjk ? 0 : spacing(size) * size };
    }
    if (size <= min) return { size, lines: lines ?? words, spacing: cjk ? 0 : spacing(size) * size };
  }
}

interface Props {
  orbSize: number;
  running: boolean;
  reduceMotion: boolean;
  japanese: boolean;
  label: string;
  detail: string;
  pauseHint: string;
  pauseHintVisible: boolean;
}

/** Words inside the orb. They ride on the native layer, independent of the canvas frame rate. */
export function OrbLabel({ orbSize, running, reduceMotion, japanese, label, detail, pauseHint, pauseHintVisible }: Props) {
  const box = orbSize * 0.46;
  const caps = (text: string) => (japanese ? text : text.toUpperCase());
  const half = (value: number) => Math.round(value * 2) / 2;
  const title = fit(caps(label), {
    width: box, maxHeight: orbSize * (detail ? 0.165 : 0.2),
    min: Math.max(10, Math.round(orbSize * 0.039)), max: half(orbSize * 0.086),
    weight: 'bold', lineHeight: 1.15, spacing: labelSpacing,
  });
  const sub = detail ? fit(detail, {
    width: box * 0.96, maxHeight: orbSize * 0.115,
    min: Math.max(9, Math.round(orbSize * 0.035)), max: half(orbSize * 0.052),
    weight: 'medium', lineHeight: 1.2, spacing: () => 0,
  }) : null;
  const pauseMax = half(orbSize * 0.041);
  const hint = fit(caps(pauseHint), {
    width: box * 0.92, maxHeight: orbSize * 0.11,
    min: Math.max(8, Math.round(orbSize * 0.031)), max: pauseMax,
    weight: 'regular', lineHeight: 1.25, spacing: () => 0.04, indent: pauseMax * 1.3,
  });
  const icon = Math.max(8, Math.round(hint.size * 0.95));

  return (
    <Animated.View
      accessible={false}
      accessibilityElementsHidden
      style={[styles.column, {
        opacity: running ? 1 : 0,
        transitionProperty: 'opacity',
        // The other half of the hand-off with the play triangle, timed in BreathingCanvasView.swift.
        transitionDuration: reduceMotion ? 0 : running ? 260 : 180,
        transitionDelay: reduceMotion || !running ? 0 : 120,
      }]}
    >
      {title.lines.map((line, index) => (
        <Text key={index} allowFontScaling={false} numberOfLines={1} style={[styles.text, styles.title, {
          fontSize: title.size, lineHeight: title.size * 1.15, letterSpacing: title.spacing,
        }]}>{line}</Text>
      ))}
      {sub && (
        <View style={styles.detail}>
          {sub.lines.map((line, index) => (
            <Text key={index} allowFontScaling={false} numberOfLines={1} style={[styles.text, styles.sub, {
              fontSize: sub.size, lineHeight: sub.size * 1.2,
            }]}>{line}</Text>
          ))}
        </View>
      )}
      <Animated.View style={[styles.hint, {
        width: box,
        opacity: pauseHintVisible ? 0.95 : 0,
        transitionProperty: 'opacity',
        transitionDuration: reduceMotion ? 0 : PAUSE_HINT_FADE_MS,
      }]}>
        {hint.lines.map((line, index) => (
          <View key={index} style={styles.row}>
            {index === 0 && (
              <View style={[styles.pause, { width: icon, height: icon, gap: icon / 12, marginRight: hint.size * 0.35 }]}>
                <View style={[styles.bar, { width: icon * 0.29, height: icon * 0.83 }]} />
                <View style={[styles.bar, { width: icon * 0.29, height: icon * 0.83 }]} />
              </View>
            )}
            <Text allowFontScaling={false} numberOfLines={1} style={[styles.text, {
              fontSize: hint.size, lineHeight: hint.size * 1.25, letterSpacing: hint.spacing,
            }]}>{line}</Text>
          </View>
        ))}
      </Animated.View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  column: { position: 'absolute', alignItems: 'center' },
  text: { color: '#fff', textAlign: 'center' },
  title: { fontWeight: '700', opacity: 0.9 },
  detail: { marginTop: 6, alignItems: 'center' },
  sub: { fontWeight: '500', opacity: 0.6 },
  hint: { position: 'absolute', top: '100%', marginTop: 10, alignItems: 'center' },
  row: { flexDirection: 'row', alignItems: 'center' },
  pause: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center' },
  bar: { backgroundColor: '#fff', borderRadius: 0.5 },
});
