import type { PracticeSetup } from '../breathing/restore-experience';
import { ReminderButton } from './breathing-native/ReminderButton';
import { SheetSurface } from './SheetSurface';
import { metrics, palette } from './mobile-theme';
import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Animated,
  AccessibilityInfo,
  PanResponder,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SymbolView } from 'expo-symbols';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import AuthActions from '../auth/AuthActions';
import { BREATHING_PATTERNS, ModeName } from './breathing-web/constants';
import { useMobileLocale } from '../i18n/useMobileLocale';

export interface CompletionSummaryData {
  sessionSeconds: number;
  sessionMode: string;
  setup?: PracticeSetup;
  totalMinutes: number | null;
  sessionsCompleted: number | null;
}

interface Props {
  data: CompletionSummaryData;
  theme: 'light' | 'dark';
  isAuthenticated: boolean;
  safeAreaTop: number;
  onDismiss: () => void;
}

export default function CompletionSummary({
  data,
  theme,
  isAuthenticated,
  safeAreaTop,
  onDismiss,
}: Props) {
  const { bcp47, formatPlural, modeInfo, tRuntime, tShell } = useMobileLocale();
  const [opacity] = useState(() => new Animated.Value(0));
  const [translateY] = useState(() => new Animated.Value(isAuthenticated ? -18 : 16));
  const insets = useSafeAreaInsets();
  const { surface: bg, text, subtle, border } = palette[theme];
  const mode = Object.values(ModeName).find((name) => name === data.sessionMode);
  const modeColor = mode ? BREATHING_PATTERNS[mode].color : '#e36c4c';
  const bannerCheckColor = (() => {
    const channels = modeColor.slice(1).match(/../g)?.map((value) => Number.parseInt(value, 16) / 255);
    if (!channels || channels.length !== 3) return '#fff';
    const luminance = channels.reduce((sum, channel, index) => {
      const linear = channel <= 0.03928 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
      return sum + linear * [0.2126, 0.7152, 0.0722][index];
    }, 0);
    return luminance > 0.179 ? '#2b1b15' : '#fff';
  })();

  const dismiss = useCallback(() => {
    Animated.parallel([
      Animated.timing(opacity, { toValue: 0, duration: 180, useNativeDriver: true }),
      Animated.timing(translateY, { toValue: -30, duration: 180, useNativeDriver: true }),
    ]).start(onDismiss);
  }, [onDismiss, opacity, translateY]);

  useEffect(() => {
    Animated.parallel([
      Animated.timing(opacity, { toValue: 1, duration: 260, useNativeDriver: true }),
      Animated.spring(translateY, {
        toValue: 0,
        damping: 18,
        stiffness: 180,
        mass: 0.8,
        useNativeDriver: true,
      }),
    ]).start();
  }, [opacity, translateY]);

  const panResponder = useMemo(
    () =>
      PanResponder.create({
        onMoveShouldSetPanResponder: (_, gesture) =>
          isAuthenticated && gesture.dy < -8,
        onPanResponderMove: (_, gesture) => {
          if (gesture.dy < 0) translateY.setValue(gesture.dy);
        },
        onPanResponderRelease: (_, gesture) => {
          if (gesture.dy < -32 || gesture.vy < -0.5) dismiss();
          else Animated.spring(translateY, { toValue: 0, useNativeDriver: true }).start();
        },
      }),
    [dismiss, isAuthenticated, translateY],
  );

  const minutes = Math.floor(data.sessionSeconds / 60);
  const sessionLabel = minutes < 1
    ? tShell('duration_seconds_short', { n: data.sessionSeconds })
    : tShell('duration_minutes_short', { n: minutes });
  const durationLabel = `${minutes}:${String(data.sessionSeconds % 60).padStart(2, '0')}`;
  const headline =
    data.sessionsCompleted != null && data.sessionsCompleted >= 2
      ? formatPlural('sessions_keep_headline', data.sessionsCompleted)
      : tShell('save_progress_question');
  const progressStats = [
    data.totalMinutes != null
      ? formatPlural('minutes_of_calm', Math.max(data.totalMinutes, 1))
      : null,
    data.sessionsCompleted != null && data.sessionsCompleted >= 2
      ? formatPlural('sessions_count', data.sessionsCompleted)
      : null,
  ].filter(Boolean).join(' · ');

  useEffect(() => {
    AccessibilityInfo.announceForAccessibility(
      isAuthenticated
        ? tShell('practice_saved_announcement', { duration: sessionLabel })
        : tShell('session_complete_announcement', { headline }),
    );
  }, [headline, isAuthenticated, sessionLabel, tShell]);

  const reminder = data.setup && <ReminderButton theme={theme} setup={data.setup} />;
  if (isAuthenticated) {
    return (
      <Animated.View
        {...panResponder.panHandlers}
        accessible={false}
        accessibilityViewIsModal
        style={[
          styles.banner,
          {
            top: safeAreaTop + 8,
            backgroundColor: bg,
            borderColor: border,
            opacity,
            transform: [{ translateY }],
          },
        ]}
      >
        <View style={[styles.bannerIcon, { backgroundColor: modeColor }]} accessible={false}><Text style={[styles.bannerCheck, { color: bannerCheckColor }]} accessible={false}>✓</Text></View>
        <View style={styles.bannerCopy}>
          <Text style={[styles.bannerTitle, { color: text }]}>{tShell('practice_saved')}</Text>
          <Text style={[styles.bannerSubtitle, { color: subtle }]}>{tShell('practice_synced', { duration: sessionLabel })}</Text>
          {reminder}
        </View>
        <Pressable
          onPress={dismiss}
          accessibilityRole="button"
          accessibilityLanguage={bcp47}
          accessibilityLabel={tShell('practice_saved_dismiss')}
          accessibilityHint={tShell('double_tap_dismiss')}
          onAccessibilityEscape={dismiss}
          style={styles.bannerDismiss}
        >
          <Text style={[styles.dismissX, { color: subtle }]} accessible={false}>×</Text>
        </Pressable>
      </Animated.View>
    );
  }

  return (
    <Animated.View
      style={[
        styles.overlay,
        {
          opacity,
          paddingTop: Math.max(safeAreaTop, insets.top) + 12,
          paddingBottom: Math.max(insets.bottom, 12),
        },
      ]}
      accessible={false}
      accessibilityViewIsModal
    >
      <ScrollView
        style={styles.receiptScroll}
        contentContainerStyle={styles.receiptScrollContent}
        showsVerticalScrollIndicator
        bounces
        alwaysBounceVertical
        accessible={false}
      >
        <Animated.View style={[styles.receipt, { transform: [{ translateY }] }]}>
          <SheetSurface theme={theme} />
          <Pressable
            style={styles.receiptClose}
            onPress={dismiss}
            accessibilityRole="button"
            accessibilityLanguage={bcp47}
            accessibilityLabel={tShell('keep_practice_dismiss')}
            accessibilityHint={tShell('double_tap_dismiss')}
            onAccessibilityEscape={dismiss}
          >
            <Text style={[styles.dismissX, { color: subtle }]} accessible={false}>×</Text>
          </Pressable>
          <View style={[styles.sessionCard, { borderColor: border, backgroundColor: palette[theme].card }]}>
            <View style={[styles.progressRing, { borderColor: modeColor }]} accessible={false}>
              <SymbolView name={{ ios: 'waveform.path.ecg', android: 'ecg' }} tintColor={modeColor} size={20} />
            </View>
            <View style={styles.sessionCopy}>
              <Text style={[styles.eyebrow, { color: subtle }]}>✓ {tShell('session_complete')}</Text>
              <Text style={[styles.sessionMode, { color: text }]}>{mode ? modeInfo(mode).name : tRuntime('ui.mode')}</Text>
              <Text style={[styles.sessionMeta, { color: subtle }]}>{tShell('session_meta', { duration: durationLabel, time: tShell('just_now') })}</Text>
            </View>
          </View>
          {reminder}
          <Text style={[styles.receiptTitle, { color: text }]}>{headline}</Text>
          {progressStats ? <Text style={[styles.progressStats, { color: text }]}>{progressStats}</Text> : null}
          <Text style={[styles.receiptBody, { color: subtle }]}>
            {tShell('practice_local_only')}
          </Text>
          <AuthActions theme={theme} />
        </Animated.View>
      </ScrollView>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  overlay: {
    ...StyleSheet.absoluteFill,
    zIndex: 110,
    backgroundColor: 'rgba(20,10,5,0.48)',
    paddingHorizontal: 12,
  },
  receiptScroll: { flex: 1, width: '100%' },
  receiptScrollContent: { flexGrow: 1, justifyContent: 'flex-end', width: '100%' },
  receipt: {
    paddingHorizontal: metrics.gutter,
    paddingTop: 50,
    paddingBottom: 22,
    alignItems: 'center',
  },
  receiptClose: { position: 'absolute', top: 8, right: 8, zIndex: 2, width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  dismissX: { fontSize: 29, lineHeight: 32, paddingHorizontal: 5 },
  sessionCard: { width: '100%', minHeight: 74, borderRadius: metrics.cardRadius, borderWidth: StyleSheet.hairlineWidth, paddingHorizontal: 15, flexDirection: 'row', alignItems: 'center' },
  progressRing: { width: 46, height: 46, borderRadius: 23, borderWidth: 3, alignItems: 'center', justifyContent: 'center' },
  sessionCopy: { flex: 1, minWidth: 0, marginLeft: 13 },
  eyebrow: { fontSize: 10, letterSpacing: 1.2, fontWeight: '800', textTransform: 'uppercase' },
  sessionMode: { fontSize: 15, lineHeight: 20, fontWeight: '700', marginTop: 2 },
  sessionMeta: { fontSize: 12, marginTop: 2, fontVariant: ['tabular-nums'] },
  receiptTitle: { width: '100%', fontSize: 24, lineHeight: 29, fontWeight: '700', marginTop: 20, letterSpacing: -0.35 },
  progressStats: { width: '100%', fontSize: 13, fontWeight: '700', marginTop: 8 },
  receiptBody: { width: '100%', fontSize: 14, lineHeight: 21, marginTop: 10, marginBottom: 20 },
  banner: {
    position: 'absolute',
    left: 12,
    right: 12,
    zIndex: 120,
    minHeight: 72,
    borderRadius: 20,
    borderWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: 14,
    flexDirection: 'row',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.16,
    shadowRadius: 18,
  },
  bannerIcon: { width: 38, height: 38, borderRadius: 19, alignItems: 'center', justifyContent: 'center' },
  bannerCheck: { fontSize: 21, fontWeight: '800' },
  bannerDismiss: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  bannerCopy: { flex: 1, marginLeft: 11 },
  bannerTitle: { fontSize: 16, fontWeight: '700' },
  bannerSubtitle: { fontSize: 12, marginTop: 2 },
});
