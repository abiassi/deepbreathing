import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { textWidth } from '../../../modules/breathing-canvas';
import { metrics, palette, type MobileTheme } from '../mobile-theme';
import { Icon, type IconName } from './Icon';

interface Look {
  theme: MobileTheme;
  scale: number;
}

interface Button {
  label: string;
  /** Replaces the visible label for VoiceOver. */
  spoken?: string;
  icon?: IconName;
  filled?: boolean;
  selected?: boolean;
  onPress: () => void;
}

const LABEL_REM = 0.875;
const MIN_LABEL = 11;
const PADDING_REM = 0.75;
const BORDER = 1;
const ICON = 16;
const ICON_GAP = 8;

/** Room a button takes up beside its label. */
const chrome = (icon: IconName | undefined, rem: number) => (icon ? ICON + ICON_GAP : 0) + 2 * (PADDING_REM * rem + BORDER);

/**
 * Widest piece of a label that must stay whole. Japanese has no spaces, so there it is the full label.
 * Measured in bold, because iOS Bold Text draws the medium label that heavy. The spare point covers
 * layout rounding to whole pixels.
 */
const widestWord = (label: string, size: number) =>
  Math.ceil(Math.max(...label.trim().split(/\s+/).map((word) => textWidth(word, size, 'bold')))) + 1;

/** Buttons in equal columns, or one per line once a word no longer fits its column. */
export function PanelButtons({ theme, scale, buttons }: Look & { buttons: Button[] }) {
  const [lineWidth, setLineWidth] = useState(Infinity);
  const rem = 16 * scale;
  // Sharing one starting width keeps the columns equal and makes the row wrap as a whole.
  const width = Math.max(...buttons.map(({ label, icon }) => widestWord(label, LABEL_REM * rem) + chrome(icon, rem)));
  return (
    <View onLayout={({ nativeEvent }) => setLineWidth(nativeEvent.layout.width)} style={[styles.group, { gap: rem / 2 }]}>
      {buttons.map((button, index) => (
        <PanelButton key={index} theme={theme} scale={scale} width={width} lineWidth={lineWidth} {...button} />
      ))}
    </View>
  );
}

function PanelButton({
  theme, scale, width, lineWidth, label, spoken, icon, filled = false, selected, onPress,
}: Look & Button & { width: number; lineWidth: number }) {
  const colors = palette[theme];
  const color = filled ? colors.surface : colors.text;
  const rem = (value: number) => value * 16 * scale;
  let size = rem(LABEL_REM);
  // On a narrow screen a long word can be wider than a whole line. Shrink it rather than break it.
  while (size > MIN_LABEL && widestWord(label, size) + chrome(icon, rem(1)) > lineWidth) size -= 0.5;
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={spoken ?? label}
      accessibilityState={selected === undefined ? undefined : { selected }}
      style={[styles.button, {
        borderColor: colors.border, backgroundColor: filled ? colors.text : colors.surface,
        paddingHorizontal: rem(PADDING_REM), paddingVertical: rem(0.5), flexBasis: width,
      }]}
    >
      {icon && <Icon name={icon} size={ICON} color={color} />}
      <Text allowFontScaling={false} style={[styles.label, { fontSize: size, lineHeight: rem(1.25), color }]}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  group: { flexDirection: 'row', flexWrap: 'wrap' },
  button: {
    flexGrow: 1, flexShrink: 1, minHeight: metrics.target, flexDirection: 'row', gap: ICON_GAP,
    alignItems: 'center', justifyContent: 'center', borderWidth: BORDER, borderRadius: metrics.buttonRadius,
  },
  label: { flexShrink: 1, fontWeight: '500', textAlign: 'center' },
});
