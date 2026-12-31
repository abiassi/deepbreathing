import { useCallback, useEffect, useEffectEvent, useRef, useState, type ReactNode } from 'react';
import { AccessibilityInfo, Alert, Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, { cubicBezier } from 'react-native-reanimated';
import { randomUUID } from 'expo-crypto';
import {
  BREATHING_PATTERNS,
  BREATH_DARK_LIFT,
  BREATH_RECIPES,
  BreathingPhase,
  ModeName,
  SLIDER_STEP,
  WIM_HOF_PROTOCOL,
  multiplierToSlider,
  startsQuietly,
} from '@resonance/domain';

import { BreathingCanvas, type CanvasTimeline } from '../../../modules/breathing-canvas';
import { breathSteps, rescaledStartMs, scheduleBreath, type BreathStep } from '../../breathing/breath-timeline';
import { serializeExperienceSettings } from '../../breathing/persist-seed';
import { practice } from '../../breathing/practice';
import { commitPracticeStats, practiceIntervals, type SessionEndReason } from '../../breathing/practice-stats';
import { RESONANCE_STORAGE_KEYS } from '../../breathing/resonance-mirror';
import { parseReminderSetup, restoreExperience } from '../../breathing/restore-experience';
import { useMobileLocale } from '../../i18n/useMobileLocale';
import type BreathingExperienceDom from '../breathing-web/BreathingExperience.dom';
import { LAUNCH_CURVES, LAUNCH_TIMING, scaleLaunchMs } from '../breathing-web/launch-choreography';
import type { RuntimePhraseKey } from '../breathing-web/runtime-phrases';
import { metrics, palette } from '../mobile-theme';
import { Icon } from './Icon';
import { usePauseHint } from '../../breathing/usePauseHint';
import { OrbLabel } from './OrbLabel';
import { PaceSlider } from './PaceSlider';
import { SettingsPanel } from './SettingsPanel';
import { launchMotes, launchSettleMs, launchTracks } from './launch';
import { tokens } from './theme';

const DURATIONS = [30, 60, 180, 300, 600];
const PACE_BAR_HIDE_DELAY_MS = 5000;
const PACE_HAPTIC_GAP_MS = 35;
const ORB_REM = 16;

const PHASE_KEYS: Record<BreathingPhase, RuntimePhraseKey> = {
  [BreathingPhase.Inhale]: 'phase.inhale',
  [BreathingPhase.Inhale2]: 'phase.inhale_again',
  [BreathingPhase.HoldIn]: 'phase.hold',
  [BreathingPhase.Exhale]: 'phase.exhale',
  [BreathingPhase.HoldOut]: 'phase.hold',
  [BreathingPhase.Idle]: 'phase.ready',
};

/** A practice from first tap to completion. It survives a pause. */
interface Session {
  id: string;
  elapsedMs: number;
  /** Seconds already credited to the practice total. */
  committed: number;
  intervals: number[][];
}

/** The stretch between a start, or a resume, and the next stop. */
interface Run {
  /** Tells this run from the ones before and after it, whatever the clock says. */
  id: number;
  steps: BreathStep[];
  timeline: CanvasTimeline;
  /** Current step, or -1 while resting out the end of a session. */
  index: number;
  startMs: number;
  clockStartMs: number;
  opening: boolean;
}

interface Activity {
  /** Chosen session length in seconds. Fixed while a run is under way. */
  duration: number | null;
  session: Session | null;
  run: Run | null;
}

// The launch plays once per app start, so a remount for a new account joins it in progress.
let launchedAt: number | null = null;

/** Whole seconds since `startMs`. A new `key` reads zero at once, never the previous count. */
function useSecondsSince(startMs: number | null, key: string) {
  const [counted, setCounted] = useState({ key, seconds: 0 });
  useEffect(() => {
    if (startMs === null) return;
    const update = () => {
      const seconds = Math.max(0, Math.floor((Date.now() - startMs) / 1000));
      setCounted((last) => (last.key === key && last.seconds === seconds ? last : { key, seconds }));
    };
    update();
    const timer = setInterval(update, 250);
    return () => clearInterval(timer);
  }, [startMs, key]);
  return startMs !== null && counted.key === key ? counted.seconds : 0;
}

/**
 * Native events and touches can arrive together, before React renders the first one's result.
 * Handlers read `latest()`, so the second sees what the first did.
 */
function useActivity(initialDuration: number | null) {
  const [rendered, setRendered] = useState<Activity>({ duration: initialDuration, session: null, run: null });
  const live = useRef(rendered);
  const latest = useCallback(() => live.current, []);
  const updateActivity = useCallback((next: Partial<Activity>) => {
    live.current = { ...live.current, ...next };
    setRendered(live.current);
  }, []);
  return { ...rendered, latest, updateActivity };
}

/** Same contract as the DOM experience, drawn by the native canvas instead of a web view. */
export default function BreathingExperience({
  forcedTheme = 'dark',
  initialMode,
  initialDuration,
  appState = 'active',
  reduceMotion = false,
  fontScale = 1,
  safeAreaInsets: insets = { top: 0, right: 0, bottom: 0, left: 0 },
  initialPersistedSnapshot,
  onSessionComplete,
  onEvent,
}: Omit<React.ComponentProps<typeof BreathingExperienceDom>, 'dom'>) {
  const { bcp47, locale, tShell, tRuntime: t } = useMobileLocale();
  const [restored] = useState(() => restoreExperience(initialPersistedSnapshot, initialMode));
  const [mode, setMode] = useState(restored.mode);
  const [speed, setSpeed] = useState(restored.speed);
  const [presets, setPresets] = useState(restored.presets);
  const [soundscape, setSoundscape] = useState(restored.soundscape ?? 'melodic');
  const [muted, setMuted] = useState(restored.muted);
  const [themeOverride, setThemeOverride] = useState(restored.themeOverride);
  const [stats, setStats] = useState(restored.stats);

  const { duration, session, run, latest, updateActivity } = useActivity(initialDuration ?? restored.duration);
  const [restLabel, setRestLabel] = useState('');
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [paceBarVisible, setPaceBarVisible] = useState(false);
  const paceBarTimer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const paceHaptic = useRef({ position: multiplierToSlider(1), at: 0 });
  const [orb, setOrb] = useState<{ x: number; y: number; size: number } | null>(null);
  const [launch, setLaunch] = useState(() => {
    const elapsedMs = launchedAt === null ? 0 : Date.now() - launchedAt;
    return { t0: launchedAt, elapsedMs, settled: elapsedMs > launchSettleMs(reduceMotion) };
  });

  const theme = themeOverride ?? forcedTheme;
  const colors = palette[theme];
  const { ink, muted: soft, control } = tokens[theme];
  const color = BREATHING_PATTERNS[mode].color;
  const scale = Math.min(2, Math.max(1, fontScale));
  const rem = (value: number) => value * 16 * scale;
  const orbSize = rem(ORB_REM);
  const formatDecimal = new Intl.NumberFormat(bcp47, { minimumFractionDigits: 1, maximumFractionDigits: 1 }).format;

  const running = run !== null;
  const { pauseHintVisible, revealPauseHint } = usePauseHint(running, mode);
  const quiet = running && run.index < 0;
  const step = run && run.index >= 0 ? run.steps[run.index] : null;
  const phase = step?.phase ?? BreathingPhase.Idle;
  const protocol = step?.protocol;
  const heldSeconds = useSecondsSince(
    run && protocol?.kind === 'retention' ? run.startMs : null,
    // Unlike startMs, this stays put when a pace change reschedules the hold.
    `${run?.id}:${run?.index}`,
  );
  const allPresets = { ...presets, [mode]: { speed, duration } };

  // --- Words in the orb ---

  const label = !run ? restLabel : ((): string => {
    switch (protocol?.kind) {
      case 'power': return t(PHASE_KEYS[phase]);
      case 'retention': return `${Math.floor(heldSeconds / 60)}:${String(heldSeconds % 60).padStart(2, '0')}`;
      case 'recoverIn': return t('instruction.deep_breath_in');
      case 'recoverHold': return t('instruction.hold');
      case 'rest': return t('protocol.round_complete', { round: protocol.round });
    }
    switch (phase) {
      case BreathingPhase.Inhale: return t(run.opening ? 'instruction.inhale_slowly' : 'instruction.inhale');
      case BreathingPhase.Inhale2: return t('instruction.inhale_again');
      case BreathingPhase.Exhale: return t('instruction.exhale');
      default: return t(PHASE_KEYS[phase]);
    }
  })();

  // --- Session ---

  const cue = (next: BreathingPhase) => {
    AccessibilityInfo.announceForAccessibility(t(PHASE_KEYS[next]));
    if (appState === 'active') void onEvent?.('phase_haptic', { phase: next, color });
  };

  const revealPaceBar = () => {
    clearTimeout(paceBarTimer.current);
    setPaceBarVisible(true);
    paceBarTimer.current = setTimeout(() => setPaceBarVisible(false), PACE_BAR_HIDE_DELAY_MS);
  };

  const settleLaunch = () => {
    if (launch.settled) return;
    setLaunch({ ...launch, settled: true });
    void onEvent?.('native_launch_settled');
  };

  const start = () => {
    settleLaunch();
    revealPaceBar();
    const now = Date.now();
    const { duration, session: resumed } = latest();
    const clockStartMs = now - (resumed?.elapsedMs ?? 0);
    const deadlineMs = duration === null ? null : clockStartMs + duration * 1000;
    const rests = resumed !== null && deadlineMs !== null
      && startsQuietly(BREATHING_PATTERNS[mode], speed, deadlineMs - now);
    const steps = breathSteps(mode, speed);
    const timeline = scheduleBreath(mode, steps, { startMs: now, deadlineMs, quiet: rests });
    updateActivity({
      session: resumed ?? { id: randomUUID(), elapsedMs: 0, committed: 0, intervals: [] },
      run: {
        id: timeline.id,
        steps,
        timeline,
        index: rests ? -1 : 0,
        startMs: now,
        clockStartMs,
        opening: true,
      },
    });
    if (!resumed) {
      void onEvent?.('breathing_session_start', { mode, duration: duration ?? 0 });
    }
    if (!rests) cue(BreathingPhase.Inhale);
  };

  /** Credits new practice time and reports the end. A pause keeps the session, anything else clears it. */
  const endSession = (reason: SessionEndReason, elapsedMs: number) => {
    const { duration, session, run } = latest();
    if (!session) return;
    if (duration !== null && elapsedMs >= duration * 1000) {
      elapsedMs = duration * 1000;
      reason = 'completed';
    }
    elapsedMs = Math.max(session.elapsedMs, elapsedMs);
    const intervals = practiceIntervals(session, run?.clockStartMs, elapsedMs);
    const seconds = Math.floor(elapsedMs / 1000);
    if (seconds > session.committed) {
      const { totalMinutes, ...next } = commitPracticeStats(stats, {
        sessionSeconds: seconds, sessionCommittedSeconds: session.committed, reason,
      });
      setStats(next);
      if (reason === 'completed') {
        void practice?.savePractice(session.id, intervals).catch(() => {
          if (practice?.healthStatus() === 'on') Alert.alert(tShell('health_title'), tShell('health_error'));
        });
        void onSessionComplete?.(seconds, {
          totalMinutes, sessionsCompleted: next.sessionsCompleted, sessionMode: mode,
        });
      }
    }
    void onEvent?.('breathing_session_end', { mode, reason, seconds_elapsed: seconds });
    updateActivity({
      session: reason === 'paused' ? { ...session, intervals, elapsedMs, committed: Math.max(seconds, session.committed) } : null,
    });
  };

  const stopRun = (nextLabel: string) => {
    clearTimeout(paceBarTimer.current);
    setPaceBarVisible(false);
    setRestLabel(nextLabel);
    updateActivity({ run: null });
  };

  const pressOrb = () => {
    const { run: current } = latest();
    // The press was meant for the orb on screen. If that run just ended or began, it has nothing left to do.
    if ((run === null) !== (current === null)) return;
    if (!current) return start();
    const livePhase = current.steps[current.index]?.phase;
    // With the pace bar tucked away, the first tap in a hold brings it back instead of pausing.
    if (!paceBarVisible && (livePhase === BreathingPhase.HoldIn || livePhase === BreathingPhase.HoldOut)) {
      revealPauseHint();
      return revealPaceBar();
    }
    endSession('paused', Date.now() - current.clockStartMs);
    // The words fade out as they are. Swapping them here would flash a new one on the way.
    stopRun(label);
  };

  const finish = () => {
    const { run } = latest();
    if (!run?.timeline.deadlineMs) return;
    // Credit up to the deadline, not up to now. A locked phone only reports it once it wakes.
    endSession('completed', run.timeline.deadlineMs - run.clockStartMs);
    stopRun(label);
  };

  const enterStep = (index: number, startMs: number) => {
    const { run } = latest();
    if (!run) return;
    updateActivity({ run: { ...run, index, startMs, opening: false } });
    const next = run.steps[index];
    if (!next || next.protocol?.kind === 'rest') return;
    // Power breaths come too fast to cue one by one.
    if (next.protocol?.kind !== 'power' || (next.protocol.breath === 1 && next.phase === BreathingPhase.Inhale)) cue(next.phase);
    else AccessibilityInfo.announceForAccessibility(t(PHASE_KEYS[next.phase]));
  };

  const endHold = () => {
    const { duration, run: current } = latest();
    // Only the hold this button was shown for can end here, and only once.
    if (!current || current.index !== run?.index) return;
    const now = Date.now();
    const index = current.index + 1;
    const deadlineMs = duration === null ? null : current.clockStartMs + duration * 1000;
    updateActivity({
      run: { ...current, index, startMs: now, timeline: scheduleBreath(mode, current.steps, { index, startMs: now, deadlineMs }) },
    });
    cue(BreathingPhase.Inhale);
  };

  const changeSpeed = (next: number) => {
    const { duration, run } = latest();
    const step = run?.steps[run.index];
    setSpeed(next);
    if (run && step) {
      const now = Date.now();
      const steps = breathSteps(mode, next);
      const startMs = rescaledStartMs(now, run.startMs, step.durationMs, steps[run.index].durationMs);
      const deadlineMs = duration === null ? null : run.clockStartMs + duration * 1000;
      updateActivity({
        run: { ...run, steps, startMs, timeline: scheduleBreath(mode, steps, { index: run.index, startMs, deadlineMs }) },
      });
    }
    const at = Date.now();
    const position = multiplierToSlider(next);
    if (Math.abs(position - paceHaptic.current.position) >= SLIDER_STEP && at - paceHaptic.current.at >= PACE_HAPTIC_GAP_MS) {
      paceHaptic.current = { position, at };
      void onEvent?.('pace_haptic', { value: next });
    }
  };

  const changeDuration = (next: number) => {
    const { duration, run } = latest();
    // A press that got in first has already started a session of the length shown.
    if (run) return;
    settleLaunch();
    // A new length restarts the clock of a paused session, whose time is already credited.
    if (next !== duration) updateActivity({ duration: next, session: null });
  };

  const switchMode = useEffectEvent((next: ModeName) => {
    const { session, run } = latest();
    if (session) {
      endSession('mode_switched', run ? Date.now() - run.clockStartMs : session.elapsedMs);
      stopRun('');
    }
    setPresets(allPresets);
    setMode(next);
    const preset = allPresets[next];
    if (preset) {
      setSpeed(preset.speed);
      updateActivity({ duration: preset.duration });
    }
  });
  const shownMode = useRef(initialMode);
  useEffect(() => {
    if (!initialMode || initialMode === shownMode.current) return;
    shownMode.current = initialMode;
    switchMode(initialMode);
  }, [initialMode]);

  const openReminder = useEffectEvent((raw: string | null) => {
    const setup = parseReminderSetup(raw);
    if (!setup || latest().session || latest().run) return;
    shownMode.current = setup.mode;
    setPresets(allPresets);
    setMode(setup.mode);
    setSpeed(setup.speed);
    updateActivity({ duration: setup.duration });
    setSoundscape(setup.soundscape);
    setMuted(setup.muted);
    setRestLabel('');
    setSettingsOpen(false);
    void onEvent?.('reminder_open', { mode: setup.mode });
  });
  useEffect(() => {
    if (!practice) return;
    const subscription = practice.addListener('onReminder', () => {
      void practice?.consumeTap().then(openReminder);
    });
    return () => subscription.remove();
  }, []);

  // --- What the host screen needs to know ---

  const emit = useEffectEvent((name: string, params?: Record<string, unknown>) => void onEvent?.(name, params));

  const savedSettings = serializeExperienceSettings({
    soundscape, muted, binauralEnabled: restored.binauralEnabled, themeOverride, mode, speed, color, duration, modePresets: allPresets,
  });
  const savedStats = JSON.stringify({ totalMinutes: Math.floor(stats.totalSeconds / 60), ...stats });
  useEffect(() => emit('persist', { key: RESONANCE_STORAGE_KEYS.SETTINGS, value: savedSettings }), [savedSettings]);
  useEffect(() => emit('persist', { key: RESONANCE_STORAGE_KEYS.STATS, value: savedStats }), [savedStats]);
  useEffect(() => emit('keep_awake', { active: running }), [running]);
  useEffect(() => emit('settings_open', { open: settingsOpen }), [settingsOpen]);

  const sessionId = session?.id ?? null;
  const emitAudio = useEffectEvent(() => emit('audio_state', {
    active: running, muted, soundscape, mode, phase, sessionId, duration,
    elapsedSeconds: Math.floor((run ? Date.now() - run.clockStartMs : session?.elapsedMs ?? 0) / 1000),
  }));
  useEffect(() => emitAudio(), [duration, mode, muted, soundscape, quiet, running, sessionId]);

  useEffect(() => emit('theme_change', { theme }), [theme]);
  const emitView = useEffectEvent(() => emit('page_viewed_breathing', { mode }));
  useEffect(() => emitView(), []);
  useEffect(() => () => clearTimeout(paceBarTimer.current), []);

  // --- Launch ---

  const handleReady = () => {
    launchedAt ??= Date.now();
    setLaunch({ ...launch, t0: launchedAt });
    void onEvent?.('native_launch_ready', { mode, theme, t0: launchedAt });
  };
  useEffect(() => {
    if (launch.t0 === null || launch.settled) return;
    const timer = setTimeout(
      () => setLaunch((current) => ({ ...current, settled: true })),
      launchSettleMs(reduceMotion) - launch.elapsedMs,
    );
    return () => clearTimeout(timer);
  }, [launch, reduceMotion]);

  const chrome = (delayMs: number, children: ReactNode) => (
    <Animated.View
      style={launch.settled ? styles.shown : launch.t0 === null ? styles.hidden : {
        animationName: { from: { opacity: 0 }, to: { opacity: 1 } },
        animationDuration: scaleLaunchMs(reduceMotion ? LAUNCH_TIMING.REDUCED_MOTION_FADE_MS : LAUNCH_TIMING.CHROME_DURATION_MS),
        animationDelay: (reduceMotion ? 0 : scaleLaunchMs(delayMs)) - launch.elapsedMs,
        animationTimingFunction: cubicBezier(...LAUNCH_CURVES.CHROME_FADE),
        animationFillMode: 'both',
      }}
    >
      {children}
    </Animated.View>
  );

  const slide = (shown: boolean, hiddenY: number, durationMs: number) => ({
    opacity: shown ? 1 : 0,
    transform: [{ translateY: shown ? 0 : hiddenY }],
    transitionProperty: ['opacity', 'transform'] as ('opacity' | 'transform')[],
    transitionDuration: reduceMotion ? 0 : durationMs,
    transitionTimingFunction: 'ease-out' as const,
  });

  const controlSurface = {
    backgroundColor: colors.control, borderColor: colors.border, boxShadow: `0 3px 12px ${colors.shadow}`,
  };

  return (
    <View style={styles.fill} accessibilityLanguage={bcp47}>
      <View style={styles.fill} accessibilityElementsHidden={settingsOpen} importantForAccessibility={settingsOpen ? 'no-hide-descendants' : 'auto'}>
        <BreathingCanvas
          style={styles.fill}
          color={color}
          canvasColor={colors.canvas}
          dark={theme === 'dark'}
          darkLift={BREATH_DARK_LIFT}
          reduceMotion={reduceMotion}
          mode={mode}
          recipe={BREATH_RECIPES[mode]}
          orb={orb}
          timeline={run?.timeline ?? null}
          progress={session && duration !== null ? {
            value: session.elapsedMs / (duration * 1000), startMs: run?.clockStartMs, durationMs: duration * 1000,
          } : null}
          launch={{ t0: launch.t0 ?? undefined, settled: launch.settled, tracks: launchTracks(theme === 'dark', reduceMotion), ...launchMotes(reduceMotion) }}
          onReady={handleReady}
          onLaunchTouch={settleLaunch}
          onOrbPress={pressOrb}
          onOrbDrag={({ nativeEvent }) => {
            revealPauseHint();
            if (appState === 'active') void onEvent?.('drag_haptic', { action: nativeEvent.action });
          }}
          onSegment={({ nativeEvent: { id, index, startMs } }) => {
            if (id === latest().run?.timeline.id) enterStep(index, startMs);
          }}
          onDeadline={({ nativeEvent }) => {
            if (nativeEvent.id === latest().run?.timeline.id) finish();
          }}
        >
          <View
            pointerEvents="box-none"
            style={[StyleSheet.absoluteFill, styles.center, { paddingBottom: insets.bottom + metrics.handleHeight + metrics.target }]}
          >
            <View
              pointerEvents="none"
              style={{ width: orbSize, height: orbSize }}
              onLayout={({ nativeEvent: { layout } }) => setOrb({
                x: layout.x + layout.width / 2, y: layout.y + layout.height / 2, size: layout.width,
              })}
            />
            <View style={styles.durations}>
              {chrome(LAUNCH_TIMING.CHROME_DURATIONS_DELAY_MS, (
                <Animated.View
                  pointerEvents={running ? 'none' : 'auto'}
                  accessibilityElementsHidden={running}
                  style={[styles.chips, { marginTop: rem(1.25), gap: rem(0.375), backgroundColor: colors.control, boxShadow: `0 4px 20px ${colors.shadow}` }, slide(!running, rem(0.5), 700)]}
                >
                  {DURATIONS.map((seconds) => {
                    const selected = duration === seconds;
                    const text = seconds < 60 ? t('ui.duration_sec', { n: seconds }) : t('ui.duration_min', { n: seconds / 60 });
                    return (
                      <Pressable
                        key={seconds}
                        onPress={() => changeDuration(seconds)}
                        accessibilityRole="button"
                        accessibilityLabel={t('ui.session_duration_aria', { label: text })}
                        accessibilityState={{ selected }}
                        style={[styles.chip, { paddingHorizontal: rem(0.75), paddingVertical: rem(0.25) }, selected && [styles.outlined, controlSurface]]}
                      >
                        <Text allowFontScaling={false} style={[styles.medium, { fontSize: rem(0.75), lineHeight: rem(1), color: selected ? colors.text : soft }]}>{text}</Text>
                      </Pressable>
                    );
                  })}
                </Animated.View>
              ))}
            </View>
          </View>

          <View
            pointerEvents="none"
            accessible
            accessibilityRole="button"
            accessibilityLabel={t(running ? 'ui.pause_session' : 'ui.start_session')}
            accessibilityValue={running ? { text: t(PHASE_KEYS[phase]) } : undefined}
            accessibilityState={{ selected: running }}
            onAccessibilityTap={pressOrb}
            style={orb ? [styles.orb, { left: orb.x - orb.size / 2, top: orb.y - orb.size / 2, width: orb.size, height: orb.size }] : styles.orb}
          >
            <OrbLabel
              orbSize={orbSize}
              running={running}
              reduceMotion={reduceMotion}
              japanese={locale === 'ja-jp'}
              label={label}
              detail={protocol?.kind === 'power' ? t('ui.power_breath') : ''}
              pauseHintVisible={pauseHintVisible}
              pauseHint={t('ui.tap_to_pause')}
            />
          </View>
        </BreathingCanvas>

        {protocol && (
          <View pointerEvents="none" style={[styles.protocol, { top: insets.top + 8, gap: rem(0.5) }]}>
            <View style={[styles.round, { backgroundColor: control, paddingHorizontal: rem(1), paddingVertical: rem(0.5) }]}>
              <Text allowFontScaling={false} style={[styles.medium, { fontSize: rem(0.875), lineHeight: rem(1.25), color: ink }]}>
                {t('ui.round_of', { current: protocol.round, total: WIM_HOF_PROTOCOL.rounds })}
              </Text>
            </View>
            {protocol.kind === 'power' && (
              <Text allowFontScaling={false} style={{ fontSize: rem(0.75), lineHeight: rem(1), color: soft }}>
                {t('ui.breath_of', { current: protocol.breath, total: WIM_HOF_PROTOCOL.powerBreathCount })}
              </Text>
            )}
          </View>
        )}

        {orb && protocol?.kind === 'retention' && heldSeconds >= WIM_HOF_PROTOCOL.retentionHoldMin && (
          <View pointerEvents="box-none" style={[styles.protocol, { top: orb.y + orb.size / 2 + rem(1.25) }]}>
            <Pressable
              onPress={endHold}
              accessibilityRole="button"
              style={[styles.endHold, { borderColor: color, backgroundColor: control, paddingHorizontal: rem(1.5), paddingVertical: rem(0.75) }]}
            >
              <Text allowFontScaling={false} style={[styles.semibold, { fontSize: rem(0.875), lineHeight: rem(1.25), color: ink }]}>{t('ui.end_hold_recovery')}</Text>
            </Pressable>
          </View>
        )}

        <Animated.View
          pointerEvents={running ? 'none' : 'box-none'}
          accessibilityElementsHidden={running}
          style={[styles.settings, { top: insets.top + metrics.gutter, right: insets.right + metrics.gutter }, slide(!running, -rem(0.5), 700)]}
        >
          {chrome(LAUNCH_TIMING.CHROME_TOP_DELAY_MS, (
            <Pressable
              onPress={() => {
                settleLaunch();
                setSettingsOpen(true);
              }}
              accessibilityRole="button"
              accessibilityLabel={t('ui.settings')}
              style={[styles.chip, styles.outlined, controlSurface, { padding: rem(0.75) }]}
            >
              <Icon name="settings" size={18} color={colors.text} />
            </Pressable>
          ))}
        </Animated.View>

        {running && (
          <Animated.View
            pointerEvents={paceBarVisible ? 'auto' : 'none'}
            accessibilityElementsHidden={!paceBarVisible}
            style={[styles.paceBar, { paddingBottom: insets.bottom + 14, paddingHorizontal: rem(3) }, slide(paceBarVisible, 140, 500)]}
          >
            <View style={{ width: '100%', maxWidth: rem(12), gap: rem(0.375) }}>
              <Text allowFontScaling={false} style={[styles.speed, { color: soft }]}>{t('ui.speed')}</Text>
              <PaceSlider
                value={speed}
                accent={color}
                theme={theme}
                label={t('ui.breath_speed')}
                valueText={(value) => t('ui.speed_valuetext', { n: formatDecimal(value) })}
                onChange={changeSpeed}
                onTouch={revealPaceBar}
              />
            </View>
          </Animated.View>
        )}
      </View>

      {settingsOpen && (
        <SettingsPanel
          theme={theme}
          scale={scale}
          insets={insets}
          mode={mode}
          speed={speed}
          soundscape={soundscape}
          onSoundscapeChange={setSoundscape}
          muted={muted}
          duration={duration}
          sessionSeconds={Math.floor((session?.elapsedMs ?? 0) / 1000)}
          reduceMotion={reduceMotion}
          formatDecimal={formatDecimal}
          onSpeed={changeSpeed}
          onHaptic={() => void onEvent?.('pace_haptic')}
          onToggleMute={() => setMuted(!muted)}
          onToggleTheme={() => setThemeOverride(theme === 'dark' ? 'light' : 'dark')}
          onClose={() => setSettingsOpen(false)}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  shown: { opacity: 1 },
  hidden: { opacity: 0 },
  center: { alignItems: 'center', justifyContent: 'center' },
  durations: { maxWidth: '100%', paddingHorizontal: 12 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'center', padding: 4, borderRadius: 28 },
  chip: { minWidth: metrics.target, minHeight: metrics.target, alignItems: 'center', justifyContent: 'center', borderRadius: 999 },
  outlined: { borderWidth: 1 },
  orb: { position: 'absolute', alignItems: 'center', justifyContent: 'center' },
  protocol: { position: 'absolute', left: 0, right: 0, alignItems: 'center' },
  round: { borderRadius: 999, opacity: 0.9 },
  endHold: { minHeight: metrics.target, borderRadius: 999, borderWidth: 2, boxShadow: '0 10px 15px rgba(0,0,0,0.1)' },
  settings: { position: 'absolute' },
  paceBar: { position: 'absolute', left: 0, right: 0, bottom: 0, alignItems: 'center' },
  speed: { fontSize: 10, lineHeight: 15, fontWeight: '600', letterSpacing: 3, textTransform: 'uppercase', textAlign: 'center', opacity: 0.7 },
  medium: { fontWeight: '500' },
  semibold: { fontWeight: '600' },
});
