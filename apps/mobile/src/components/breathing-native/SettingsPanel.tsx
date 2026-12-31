import { supportsStudio, type StudioSoundscape } from '@resonance/audio';
import { useRef, useState } from 'react';
import { ActionSheetIOS, Pressable, ScrollView, StyleSheet, Text, View, findNodeHandle, type ViewInstance } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { BREATHING_PATTERNS, CALIBRATION_MIN_EXHALE_SECONDS, ModeName, WIM_HOF_PROTOCOL } from '@resonance/domain';

import { practice } from '../../breathing/practice';
import { MOBILE_LOCALES } from '../../i18n/generated-translations';
import { useMobileLocale } from '../../i18n/useMobileLocale';
import { metrics, palette, type MobileTheme } from '../mobile-theme';
import { BreathCalibrator } from './BreathCalibrator';
import { HealthSetting } from './HealthSetting';
import { Icon } from './Icon';
import { PaceSlider } from './PaceSlider';
import { PanelButton, panelButtonWidth } from './PanelButton';
import { ReminderButton } from './ReminderButton';
import { tokens } from './theme';

const STUDIO_CHOICES = [
  { value: 'melodic', label: 'Melodic' },
  { value: 'ambient', label: 'Drone' },
] as const;

interface Props {
  theme: MobileTheme;
  scale: number;
  insets: { top: number; right: number; bottom: number; left: number };
  mode: ModeName;
  speed: number;
  soundscape: StudioSoundscape;
  onSoundscapeChange: (value: StudioSoundscape) => void;
  muted: boolean;
  duration: number | null;
  sessionSeconds: number;
  reduceMotion: boolean;
  formatDecimal: (value: number) => string;
  onSpeed: (multiplier: number) => void;
  onHaptic: () => void;
  onToggleMute: () => void;
  onToggleTheme: () => void;
  onClose: () => void;
}

export function SettingsPanel({
  theme, scale, insets, mode, speed, soundscape, onSoundscapeChange, muted, duration, sessionSeconds, reduceMotion, formatDecimal, onSpeed, onHaptic, onToggleMute,
  onToggleTheme, onClose,
}: Props) {
  const { bcp47, tRuntime: t, tShell, modeInfo, override, setOverride } = useMobileLocale();
  const [calibrating, setCalibrating] = useState(false);
  const languageRef = useRef<ViewInstance>(null);
  const colors = palette[theme];
  const { ink, muted: soft, line, primary } = tokens[theme];
  const rem = (value: number) => value * 16 * scale;
  const font = (size: number, lineHeight: number) => ({ fontSize: rem(size), lineHeight: rem(lineHeight) });
  const card = [styles.card, {
    padding: rem(1), backgroundColor: colors.card, borderColor: colors.border, boxShadow: `0 3px 14px ${colors.shadow}`,
  }];
  const heading = [font(0.75, 1), styles.heading, { color: soft }];

  const chooseLanguage = () => {
    const mark = (selected: boolean, label: string) => (selected ? `✓ ${label}` : label);
    const options = [
      mark(override === null, t('ui.use_device_language')),
      ...MOBILE_LOCALES.map(({ id, nativeLabel }) => mark(override === id, nativeLabel)),
      tShell('cancel'),
    ];
    ActionSheetIOS.showActionSheetWithOptions({
      options,
      cancelButtonIndex: options.length - 1,
      userInterfaceStyle: theme,
      anchor: findNodeHandle(languageRef.current) ?? undefined,
    }, (index) => {
      if (index < options.length - 1) void setOverride(index === 0 ? null : MOBILE_LOCALES[index - 1].id);
    });
  };

  const pattern = BREATHING_PATTERNS[mode];
  const wimHof = mode === ModeName.WimHof;
  const relax = mode === ModeName.Relax;
  const rain = relax || mode === ModeName.Coherent;
  const seconds = (value: number) => t('ui.duration_sec', { n: formatDecimal(value * speed) });
  const figures = wimHof
    ? [
        [String(WIM_HOF_PROTOCOL.rounds), t('ui.rounds')],
        [String(WIM_HOF_PROTOCOL.powerBreathCount), t('ui.breaths')],
        [`~${t('ui.duration_min', { n: 15 })}`, t('ui.duration')],
      ]
    : [
        [seconds(pattern.inhale), t('phase.inhale')],
        ...(pattern.holdIn > 0 ? [[seconds(pattern.holdIn), t('phase.hold')]] : []),
        [seconds(pattern.exhale), t('phase.exhale')],
        ...(pattern.holdOut > 0 ? [[seconds(pattern.holdOut), t('phase.hold')]] : []),
      ];
  const wave = wimHof ? t('ui.beta_waves', { n: 15 }) : relax ? t('ui.delta_waves', { n: 2 }) : t('ui.alpha_waves');
  const waveUse = t(wimHof ? 'ui.alertness' : relax ? 'ui.deep_sleep' : 'ui.flow_state');
  const small = font(0.75, 1);
  // Shared by both choices, so they sit in equal columns or stack together.
  const studioWidth = panelButtonWidth(STUDIO_CHOICES.map(({ label }) => label), scale);
  const speedText = (value: number) => formatDecimal(value);

  return (
    <View accessibilityViewIsModal accessibilityLanguage={bcp47} style={[StyleSheet.absoluteFill, styles.page, { backgroundColor: colors.canvas }]}>
      <ScrollView
        stickyHeaderIndices={[0]}
        showsVerticalScrollIndicator={false}
        contentInsetAdjustmentBehavior="never"
        contentContainerStyle={{ paddingBottom: insets.bottom + 40 }}
      >
        <View>
          <View style={[styles.header, {
            backgroundColor: `${colors.canvas}f5`,
            paddingTop: insets.top + 16, paddingLeft: insets.left + metrics.gutter, paddingRight: insets.right + metrics.gutter,
          }]}>
            <Text accessibilityRole="header" allowFontScaling={false} style={[font(1.25, 1.75), styles.title, { color: ink }]}>{t('ui.settings')}</Text>
            <Pressable onPress={onClose} accessibilityRole="button" accessibilityLabel={t('ui.close_settings')} style={styles.close}>
              <Icon name="x" size={20} color={soft} />
            </Pressable>
          </View>
          <LinearGradient
            pointerEvents="none"
            colors={[`${colors.canvas}f5`, `${colors.canvas}b8`, `${colors.canvas}40`, `${colors.canvas}00`]}
            locations={[0, 0.38, 0.72, 1]}
            style={styles.headerFade}
          />
        </View>

        <View style={[styles.panels, { paddingLeft: insets.left + metrics.gutter, paddingRight: insets.right + metrics.gutter }]}>
          <View style={[card, { gap: rem(1) }]}>
            <View>
              <Text allowFontScaling={false} style={[small, styles.upper, { color: soft, letterSpacing: rem(0.75) * 0.35 }]}>{t('ui.session')}</Text>
              <Text allowFontScaling={false} style={[font(1.875, 2.25), styles.title, styles.tabular, { color: ink }]}>
                {Math.floor(sessionSeconds / 60)}:{String(sessionSeconds % 60).padStart(2, '0')}
              </Text>
            </View>
            <View style={[styles.wrap, { gap: rem(0.5) }]}>
              <PanelButton theme={theme} scale={scale} label={t(muted ? 'ui.sound_off' : 'ui.sound_on')} icon="volume" filled={muted} selected={muted} onPress={onToggleMute} />
              <PanelButton theme={theme} scale={scale} label={t(theme === 'dark' ? 'ui.light' : 'ui.dark')} spoken={t('ui.toggle_theme')} icon={theme === 'dark' ? 'sun' : 'moon'} onPress={onToggleTheme} />
            </View>
            {supportsStudio(mode) && (
              <View style={{ gap: rem(0.5) }}>
                <Text allowFontScaling={false} style={heading}>Studio</Text>
                <View style={[styles.wrap, { gap: rem(0.5) }]}>
                  {STUDIO_CHOICES.map(({ value, label }) => (
                    <PanelButton key={value} theme={theme} scale={scale} label={label} minWidth={studioWidth}
                      filled={soundscape === value} selected={soundscape === value} onPress={() => onSoundscapeChange(value)} />
                  ))}
                </View>
              </View>
            )}
          </View>

          <View style={[card, { gap: rem(1) }]}>
            <View style={{ gap: rem(0.25) }}>
              <Text allowFontScaling={false} style={heading}>{t('ui.pattern')}</Text>
              <Text allowFontScaling={false} style={[font(1, 1.5), { color: ink }]}>{modeInfo(mode).description}</Text>
            </View>
            {calibrating ? (
              <BreathCalibrator
                theme={theme}
                scale={scale}
                mode={mode}
                reduceMotion={reduceMotion}
                formatDecimal={formatDecimal}
                onHaptic={onHaptic}
                onApply={(next) => {
                  onSpeed(next);
                  setCalibrating(false);
                }}
                onCancel={() => setCalibrating(false)}
              />
            ) : (
              <>
                <View style={{ gap: rem(0.5) }}>
                  <View style={styles.between}>
                    <Text allowFontScaling={false} style={[styles.speed, { color: soft }]}>{t('ui.speed')}</Text>
                    <Text allowFontScaling={false} style={[font(0.875, 1.25), styles.title, styles.tabular, { color: colors.text }]}>
                      {t('ui.speed_multiplier', { n: speedText(1 / speed) })}
                    </Text>
                  </View>
                  <PaceSlider
                    value={speed}
                    accent={pattern.color}
                    theme={theme}
                    label={t('ui.breath_speed')}
                    valueText={(value) => t('ui.speed_valuetext', { n: speedText(value) })}
                    onChange={onSpeed}
                  />
                </View>
                {pattern.exhale >= CALIBRATION_MIN_EXHALE_SECONDS && (
                  <View style={styles.row}>
                    <PanelButton theme={theme} scale={scale} label={t('ui.calibrate_breath')} icon="gauge" onPress={() => setCalibrating(true)} />
                  </View>
                )}
              </>
            )}
          </View>

          {practice && (
            <View style={[card, { gap: rem(1) }]}>
              <HealthSetting theme={theme} />
              <ReminderButton theme={theme} setup={{ mode, speed, duration, muted, soundscape }} />
            </View>
          )}

          <View style={[card, { gap: rem(0.5) }]}>
            <Text allowFontScaling={false} style={heading}>{t('ui.language')}</Text>
            <Pressable
              ref={languageRef}
              onPress={chooseLanguage}
              accessibilityRole="button"
              accessibilityLabel={t('ui.language')}
              accessibilityValue={{ text: MOBILE_LOCALES.find(({ id }) => id === override)?.nativeLabel ?? t('ui.use_device_language') }}
              style={[styles.select, { borderColor: colors.border, backgroundColor: colors.surface, paddingLeft: rem(0.75) }]}
            >
              <Text allowFontScaling={false} style={[font(1, 1.5), styles.flex, { color: colors.text }]}>
                {MOBILE_LOCALES.find(({ id }) => id === override)?.nativeLabel ?? t('ui.use_device_language')}
              </Text>
              <View style={[styles.caret, { borderTopColor: colors.subtle }]} />
            </Pressable>
          </View>

          <View style={[card, { gap: rem(0.75) }]}>
            <View style={styles.row}>
              {figures.map(([value, label], index) => (
                <View key={index} style={[styles.figure, { paddingHorizontal: rem(0.25), borderLeftWidth: index ? 1 : 0, borderColor: line }]}>
                  <Text allowFontScaling={false} style={[small, styles.bold, { color: ink }]}>{value}</Text>
                  <Text allowFontScaling={false} style={[styles.caption, styles.upper, { color: soft }]}>{label}</Text>
                </View>
              ))}
            </View>
            <View style={{ gap: rem(0.25), paddingTop: rem(0.5), borderTopWidth: 1, borderColor: line }}>
              {([
                ['activity', wave, waveUse, styles.semibold],
                [rain && !wimHof ? 'wind' : 'waves', t(rain ? 'ui.pink_noise_rain' : 'ui.drone_synth'), t('ui.audio_8d'), styles.medium],
              ] as const).map(([icon, name, note, weight]) => (
                <View key={icon} style={[styles.row, { gap: rem(0.5) }]}>
                  <Icon name={icon} size={12} color={primary} />
                  <Text allowFontScaling={false} style={[small, weight, styles.flex, { color: ink }]}>{name}</Text>
                  <Text allowFontScaling={false} style={[small, { color: soft }]}>{note}</Text>
                </View>
              ))}
            </View>
          </View>

          <View style={[card, { gap: rem(0.5) }]}>
            <Text allowFontScaling={false} style={[heading, { color: ink }]}>{t('ui.safety')}</Text>
            <Text allowFontScaling={false} style={[font(0.875, 1.25), { color: soft }]}>{t('ui.safety_disclaimer')}</Text>
          </View>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  page: { zIndex: 50 },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12, paddingBottom: 12 },
  headerFade: { position: 'absolute', left: 0, right: 0, top: '100%', height: 22 },
  close: { width: metrics.target, height: metrics.target, alignItems: 'center', justifyContent: 'center' },
  panels: { paddingTop: 12, gap: 14 },
  card: { borderRadius: metrics.cardRadius, borderWidth: 1 },
  heading: { fontWeight: '600', textTransform: 'uppercase', letterSpacing: 0.6 },
  title: { fontWeight: '600' },
  bold: { fontWeight: '700' },
  semibold: { fontWeight: '600' },
  medium: { fontWeight: '500' },
  upper: { textTransform: 'uppercase' },
  tabular: { fontVariant: ['tabular-nums'] },
  speed: { fontSize: 11, fontWeight: '600', letterSpacing: 2.75, textTransform: 'uppercase' },
  caption: { fontSize: 10, lineHeight: 15, letterSpacing: 0.25, textAlign: 'center' },
  wrap: { flexDirection: 'row', flexWrap: 'wrap' },
  row: { flexDirection: 'row', alignItems: 'center' },
  between: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  flex: { flex: 1 },
  figure: { flex: 1, alignItems: 'center' },
  select: { minHeight: metrics.target, flexDirection: 'row', alignItems: 'center', paddingRight: 14, borderWidth: 1, borderRadius: metrics.buttonRadius },
  caret: { width: 0, height: 0, borderLeftWidth: 5, borderRightWidth: 5, borderTopWidth: 5, borderLeftColor: 'transparent', borderRightColor: 'transparent' },
});
