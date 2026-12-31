import { Pressable, StyleSheet, Text } from 'react-native';

import { textWidth } from '../../../modules/breathing-canvas';
import { metrics, palette, type MobileTheme } from '../mobile-theme';
import { Icon, type IconName } from './Icon';

interface Props {
  theme: MobileTheme;
  scale: number;
  label: string;
  /** Replaces the visible label for VoiceOver. */
  spoken?: string;
  icon?: IconName;
  filled?: boolean;
  selected?: boolean;
  /** Below this width the row wraps and the button takes a line of its own. */
  minWidth?: number | 'auto';
  onPress: () => void;
}

const LABEL_REM = 0.875;
const PADDING_REM = 0.75;
const BORDER = 1;

/**
 * Width at which every one of these labels, without an icon, stays on one line.
 * Measured in bold, because iOS Bold Text draws the medium label that heavy.
 */
export function panelButtonWidth(labels: string[], scale: number) {
  const rem = 16 * scale;
  const widest = Math.max(...labels.map((label) => textWidth(label, LABEL_REM * rem, 'bold')));
  // One spare point, because layout rounds to whole pixels.
  return Math.ceil(widest) + 1 + 2 * (PADDING_REM * rem + BORDER);
}

export function PanelButton({ theme, scale, label, spoken, icon, filled = false, selected, minWidth = 'auto', onPress }: Props) {
  const colors = palette[theme];
  const color = filled ? colors.surface : colors.text;
  const rem = (value: number) => value * 16 * scale;
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={spoken ?? label}
      accessibilityState={selected === undefined ? undefined : { selected }}
      style={[styles.button, {
        borderColor: colors.border, backgroundColor: filled ? colors.text : colors.surface,
        paddingHorizontal: rem(PADDING_REM), paddingVertical: rem(0.5), minWidth,
      }]}
    >
      {icon && <Icon name={icon} size={16} color={color} />}
      <Text allowFontScaling={false} style={[styles.label, { fontSize: rem(LABEL_REM), lineHeight: rem(1.25), color }]}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    flexGrow: 1, flexBasis: 0, minHeight: metrics.target, flexDirection: 'row', gap: 8,
    alignItems: 'center', justifyContent: 'center', borderWidth: BORDER, borderRadius: metrics.buttonRadius,
  },
  label: { flexShrink: 1, fontWeight: '500', textAlign: 'center' },
});
