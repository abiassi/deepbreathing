import { Pressable, StyleSheet, Text } from 'react-native';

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
  onPress: () => void;
}

export function PanelButton({ theme, scale, label, spoken, icon, filled = false, selected, onPress }: Props) {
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
        paddingHorizontal: rem(0.75), paddingVertical: rem(0.5),
      }]}
    >
      {icon && <Icon name={icon} size={16} color={color} />}
      <Text allowFontScaling={false} style={[styles.label, { fontSize: rem(0.875), lineHeight: rem(1.25), color }]}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    flexGrow: 1, flexBasis: 0, minWidth: 'auto', minHeight: metrics.target, flexDirection: 'row', gap: 8,
    alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderRadius: metrics.buttonRadius,
  },
  label: { flexShrink: 1, fontWeight: '500', textAlign: 'center' },
});
