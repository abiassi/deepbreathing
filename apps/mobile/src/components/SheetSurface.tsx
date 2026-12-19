import { StyleSheet, View } from 'react-native';
import type { BottomSheetBackgroundProps } from '@gorhom/bottom-sheet';
import { GlassView, isGlassEffectAPIAvailable, isLiquidGlassAvailable } from 'expo-glass-effect';

import { metrics, palette, type MobileTheme } from './mobile-theme';

const glass = isGlassEffectAPIAvailable() && isLiquidGlassAvailable();

// Keep material behind the content so gestures, text and accessibility stay identical.
export function SheetSurface({ theme }: { theme: MobileTheme }) {
  const colors = palette[theme];
  return (
    <View
      pointerEvents="none"
      aria-hidden
      style={[StyleSheet.absoluteFill, styles.surface, {
        borderColor: colors.border,
        boxShadow: `0 -4px 24px ${colors.shadow}`,
      }]}
    >
      {glass && (
        <GlassView
          colorScheme={theme}
          style={[StyleSheet.absoluteFill, styles.layer]}
        />
      )}
      {/* Glass may drop out during sheet transforms. Keep contrast independent of it. */}
      <View style={[StyleSheet.absoluteFill, styles.layer, { backgroundColor: `${colors.surface}f5` }]} />
    </View>
  );
}

export function sheetMaterial(theme: MobileTheme) {
  return {
    backgroundComponent: theme === 'dark' ? DarkBackground : LightBackground,
    handleIndicatorStyle: { backgroundColor: palette[theme].handle, width: metrics.handleWidth },
  };
}

function Background({ style, pointerEvents, theme }: Pick<BottomSheetBackgroundProps, 'style' | 'pointerEvents'> & { theme: MobileTheme }) {
  return (
    <View style={style} pointerEvents={pointerEvents} aria-hidden>
      <SheetSurface theme={theme} />
    </View>
  );
}

function LightBackground({ style, pointerEvents }: BottomSheetBackgroundProps) {
  return <Background style={style} pointerEvents={pointerEvents} theme="light" />;
}

function DarkBackground({ style, pointerEvents }: BottomSheetBackgroundProps) {
  return <Background style={style} pointerEvents={pointerEvents} theme="dark" />;
}

const styles = StyleSheet.create({
  surface: { borderRadius: metrics.sheetRadius, borderWidth: StyleSheet.hairlineWidth },
  layer: { borderRadius: metrics.sheetRadius },
});
