import React, { useState, useEffect, useEffectEvent, useRef, useCallback, useMemo } from 'react';
import { metrics, surfaceVariables } from '../mobile-theme';
import { Volume2, Activity, Waves, Wind, Sun, Moon, X, SettingsIcon } from './icons';
import { BreathingPhase, ModeName, ProtocolPhase, ProtocolState } from './types';
import { BREATHING_PATTERNS, DEFAULT_SPEED_MULTIPLIER, WIM_HOF_PROTOCOL } from './constants';
import { breathingFrame, sessionClock, startsQuietly } from '@resonance/domain';
import { AudioService, supportsStudio, type StudioSoundscape } from '@resonance/audio';
import {
  clampSpeed,
  phaseDurationMs,
  remapPhaseStartMs,
  sliderFillPercent,
  sliderToMultiplier,
  multiplierToSlider,
  speedOf,
  SLIDER_MIN,
  SLIDER_MAX,
  SLIDER_STEP,
} from './pacing';
import { type ModePreset, sanitizeModePresets } from './presets';
import { usePauseHint } from '../../breathing/usePauseHint';
import Visualizer, { type VisualizerHandle } from './components/Visualizer';
import ParticleBackground from './components/ParticleBackground';
import SnowBackground from './components/SnowBackground';
import {
  createRuntimePhraseResolver,
  type MobileMessageVariables,
  type RuntimePhraseKey,
} from './runtime-phrases';
import { MOBILE_LOCALES, type MobileLocaleId } from '../../i18n/generated-translations';
import {
  parsePersistedJson,
  resolvePersistedItem,
  restoreExperiencePreferences,
  serializeExperienceSettings,
  seedLocalStorageFromSnapshot,
  shouldMirrorPersist,
} from '../../breathing/persist-seed';
import {
  commitPracticeStats,
  hydrateTotalSeconds,
  type SessionEndReason,
} from '../../breathing/practice-stats';
import type { BreathingBackRequest } from '../../breathing/android-back';
import { getPhaseAudioCue } from '../../breathing/phase-feedback';
import { LAUNCH_PACE, LAUNCH_TIMING, scaleLaunchMs } from './launch-choreography';

const STORAGE_KEYS = {
  STATS: 'resonance_stats',
  SETTINGS: 'resonance_settings',
  THEME: 'resonance_theme',
  SOUND_OK: 'resonance_sound_ok'
};

interface BreathingExperienceProps {
  defaultMode?: ModeName;
  initialMode?: ModeName;
  initialDuration?: number | null;
  locale?: string;
  localeOverride?: MobileLocaleId | null;
  forcedTheme?: 'light' | 'dark';
  immersive?: boolean;
  snowMode?: boolean;
  backgroundVariant?: 'default' | 'winter-blue';
  appState?: 'active' | 'background';
  backRequest?: BreathingBackRequest;
  onSessionComplete?: (
    seconds: number,
    stats: { totalMinutes: number; sessionsCompleted: number; sessionMode: string },
  ) => void;
  onEvent?: (name: string, params?: Record<string, any>) => void;
  className?: string;
  noMobileBottomPad?: boolean;
  isNativeApp?: boolean;
  safeAreaInsets?: { top: number; right: number; bottom: number; left: number };
  reduceMotion?: boolean;
  largeText?: boolean;
  fontScale?: number;
  initialPersistedSnapshot?: Partial<Record<string, string | null>>;
}

const VALID_DURATIONS = [30, 60, 180, 300, 600] as const;
const MAX_DURATION = 600;
const DEFAULT_DURATION = 60;
const PACE_BAR_HIDE_DELAY_MS = 5000;
const FOCUSABLE_SELECTOR = [
  'a[href]',
  'area[href]',
  'button:not([disabled])',
  'input:not([disabled])',
  'select:not([disabled])',
  'textarea:not([disabled])',
  '[tabindex]:not([tabindex="-1"])',
].join(',');

const VALID_MODE_VALUES = Object.values(ModeName) as ModeName[];

const readStorageItem = (key: string): string | null => {
  try {
    if (typeof localStorage === 'undefined') return null;
    return localStorage.getItem(key);
  } catch {
    // WKWebView storage can be unavailable in private/evicted contexts. The
    // breathing surface should still boot with in-memory defaults.
    return null;
  }
};

const writeStorageItem = (key: string, value: string): void => {
  try {
    if (typeof localStorage !== 'undefined') localStorage.setItem(key, value);
  } catch {
    // Persistence is best-effort; never let a quota/security error blank the
    // DOM component.
  }
};

const isRecord = (value: unknown): value is Record<string, unknown> =>
  Boolean(value && typeof value === 'object' && !Array.isArray(value));

const resolvePersistedMode = (raw: unknown): ModeName | null => {
  if (typeof raw !== 'string') return null;
  if (VALID_MODE_VALUES.includes(raw as ModeName)) return raw as ModeName;

  // Older web/native builds persisted short ids while the current catalog
  // stores the display name. Keep those users on their chosen pattern.
  const normalized = raw.trim().toLowerCase().replace(/[\s_-]+/g, '');
  const aliases: Record<string, ModeName> = {
    box: ModeName.Box,
    boxbreathing: ModeName.Box,
    relax: ModeName.Relax,
    '478': ModeName.Relax,
    '478relax': ModeName.Relax,
    coherent: ModeName.Coherent,
    coherentbreathing: ModeName.Coherent,
    sigh: ModeName.Sigh,
    physiologicalsigh: ModeName.Sigh,
    wimhof: ModeName.WimHof,
    wimhofbreathing: ModeName.WimHof,
    pursedlip: ModeName.PursedLip,
    pursedlipbreathing: ModeName.PursedLip,
    nadishodhana: ModeName.NadiShodhana,
    ujjayi: ModeName.Ujjayi,
    belly: ModeName.Belly,
    bellybreathing: ModeName.Belly,
    buteyko: ModeName.Buteyko,
    tummo: ModeName.Tummo,
    breathoffire: ModeName.BreathOfFire,
  };
  return aliases[normalized] ?? null;
};

const finiteNumber = (raw: unknown): number | null => {
  const value = typeof raw === 'number' ? raw : typeof raw === 'string' ? Number(raw) : NaN;
  return Number.isFinite(value) ? value : null;
};

const resolvePersistedDuration = (raw: unknown): number | null | undefined => {
  if (raw === null) return null;
  const value = finiteNumber(raw);
  if (value == null || value <= 0) return undefined;
  return Math.min(value, MAX_DURATION);
};

const toRgba = (hex: string, alpha: number) => {
  const sanitized = hex.replace('#', '');
  const bigint = parseInt(sanitized, 16);
  const r = (bigint >> 16) & 255;
  const g = (bigint >> 8) & 255;
  const b = bigint & 255;
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
};

type RuntimeInstruction = { key: RuntimePhraseKey; vars?: MobileMessageVariables } | string;
type TranslateRuntime = (key: RuntimePhraseKey, vars?: MobileMessageVariables) => string;

function phasePhraseKey(phase: BreathingPhase): RuntimePhraseKey {
  switch (phase) {
    case BreathingPhase.Inhale: return 'phase.inhale';
    case BreathingPhase.Inhale2: return 'phase.inhale_again';
    case BreathingPhase.Exhale: return 'phase.exhale';
    case BreathingPhase.HoldIn:
    case BreathingPhase.HoldOut: return 'phase.hold';
    case BreathingPhase.Idle: return 'phase.ready';
  }
}

interface PaceSliderProps {
  t: TranslateRuntime;
  formatDecimal: (number: number) => string;
  value: number;
  onChange: (value: number) => void;
  accent: string;
  visible?: boolean;
  onInteract?: () => void;
  minimal?: boolean;
}

const PaceSlider: React.FC<PaceSliderProps> = ({
  t,
  formatDecimal,
  value,
  onChange,
  accent,
  visible = true,
  onInteract,
  minimal = false,
}) => {
  const sliderRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    // A timeout can hide the floating bar while the range still owns focus.
    // Blur it before aria-hidden/tabIndex take effect so the hidden control is
    // never left as an active accessibility target.
    if (!visible) sliderRef.current?.blur();
  }, [visible]);

  const speedLabel = formatDecimal(speedOf(value));
  const sliderValue = multiplierToSlider(value);
  const pct = sliderFillPercent(sliderValue);
  const track = `linear-gradient(to right, ${toRgba(accent, 0.5)} 0%, ${toRgba(accent, 0.5)} ${pct}%, ${toRgba(accent, 0.12)} ${pct}%, ${toRgba(accent, 0.12)} 100%)`;
  const slider = (
    <input
      ref={sliderRef}
      type="range"
      min={String(SLIDER_MIN)}
      max={String(SLIDER_MAX)}
      step={String(SLIDER_STEP)}
      value={sliderValue}
      onChange={(e) => {
        onInteract?.();
        onChange(sliderToMultiplier(parseFloat(e.target.value)));
      }}
      onPointerDown={onInteract}
      onFocus={onInteract}
      className={`pace-slider block h-1 w-full cursor-pointer appearance-none rounded-full ${
        visible ? 'pointer-events-auto' : 'pointer-events-none'
      }`}
      style={{
        '--pace-track': track,
        minHeight: metrics.target,
      } as React.CSSProperties}
      aria-label={t('ui.breath_speed')}
      aria-valuemin={speedOf(SLIDER_MAX)}
      aria-valuemax={speedOf(SLIDER_MIN)}
      aria-valuenow={speedOf(value)}
      aria-valuetext={t('ui.speed_valuetext', { n: speedLabel })}
      aria-hidden={visible ? undefined : true}
      tabIndex={visible ? 0 : -1}
    />
  );
  if (minimal) {
    return (
      <div className="space-y-1.5">
        <span className="block text-center text-[10px] font-semibold uppercase tracking-[0.3em] text-muted-foreground/70">
          {t('ui.speed')}
        </span>
        {slider}
      </div>
    );
  }
  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <span className="text-[11px] font-semibold uppercase tracking-[0.25em] text-muted-foreground/90">{t('ui.speed')}</span>
        <span className="text-sm font-semibold tabular-nums" style={{ color: 'var(--surface-text)' }}>
          {t('ui.speed_multiplier', { n: speedLabel })}
        </span>
      </div>
      {slider}
    </div>
  );
};

const BreathingExperience: React.FC<BreathingExperienceProps> = ({
  className = '',
  defaultMode,
  initialMode,
  initialDuration,
  locale = 'en',
  localeOverride,
  forcedTheme = 'dark',
  immersive = false,
  snowMode = false,
  backgroundVariant = 'default',
  appState = 'active',
  backRequest,
  onSessionComplete,
  onEvent,
  noMobileBottomPad = false,
  isNativeApp = false,
  safeAreaInsets = { top: 0, right: 0, bottom: 0, left: 0 },
  reduceMotion: reduceMotionOverride,
  largeText = false,
  fontScale,
  initialPersistedSnapshot,
}) => {
  const effectiveDefaultMode = defaultMode ?? initialMode;

  const resolvedInitialMode = effectiveDefaultMode ?? ModeName.Box;
  const [selectedDuration, setSelectedDuration] = useState<number | null>(() => initialDuration ?? DEFAULT_DURATION);
  const [activeMode, setActiveMode] = useState<ModeName>(resolvedInitialMode);
  const [speedMultiplier, setSpeedMultiplier] = useState(DEFAULT_SPEED_MULTIPLIER);
  const [modePresets, setModePresets] = useState<Record<string, ModePreset>>({});
  const [themeColor, setThemeColor] = useState(BREATHING_PATTERNS[resolvedInitialMode].color);
  const [totalMinutes, setTotalMinutes] = useState(0);
  const [totalSeconds, setTotalSeconds] = useState(0);
  const [sessionsCompleted, setSessionsCompleted] = useState(0);
  // Identity of the in-progress session. Set on first start, kept across
  // pause/resume, cleared on hard-end (complete/mode-switch). committed
  // tracks how many seconds of THIS session have already been credited
  // to totalMinutes — so resume → next pause only commits the new delta.
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [sessionCommittedSeconds, setSessionCommittedSeconds] = useState(0);
  const sessionClockStartRef = useRef<number>(0);
  const pausedElapsedMsRef = useRef(0);
  const pendingStartRef = useRef<symbol | null>(null);
  const isIOS = useMemo(
    () => (typeof navigator !== 'undefined' ? /iP(hone|od|ad)/i.test(navigator.userAgent) : false),
    []
  );

  const [soundscape, setSoundscape] = useState<StudioSoundscape>('melodic');
  const [mounted, setMounted] = useState(false);
  const storageHydratedRef = useRef(false);
  const durationHydratedRef = useRef(false);

  useEffect(() => {
    // Hydrate once. Prop updates after the DOM has committed (native mode
    // changes, mirror refreshes) are handled by their dedicated effects and
    // must not reapply the initial snapshot over live user state.
    if (storageHydratedRef.current) return;
    setMounted(true);

    if (isNativeApp && initialPersistedSnapshot) {
      seedLocalStorageFromSnapshot(
        Object.values(STORAGE_KEYS),
        initialPersistedSnapshot,
        { getItem: readStorageItem, setItem: writeStorageItem },
      );
    }

    const savedSettings = resolvePersistedItem(
      STORAGE_KEYS.SETTINGS,
      readStorageItem(STORAGE_KEYS.SETTINGS),
      initialPersistedSnapshot,
    );
    const parsedSettings = parsePersistedJson(savedSettings);
    const preferences = restoreExperiencePreferences(
      parsedSettings,
      resolvePersistedItem(STORAGE_KEYS.THEME, readStorageItem(STORAGE_KEYS.THEME), initialPersistedSnapshot),
    );
    setSoundscape(preferences.soundscape ?? 'melodic');
    setMuted(preferences.muted);
    setBinauralEnabled(preferences.binauralEnabled);
    setThemeOverride(preferences.themeOverride);
    if (parsedSettings) {
      const savedMode = resolvePersistedMode(
        parsedSettings.mode ?? parsedSettings.selectedMode ?? parsedSettings.pattern,
      );
      if (!effectiveDefaultMode && savedMode) setActiveMode(savedMode);

      const rawPresets = isRecord(parsedSettings.modePresets)
        ? Object.fromEntries(
            Object.entries(parsedSettings.modePresets).flatMap(([mode, value]) => {
              const canonicalMode = resolvePersistedMode(mode);
              return canonicalMode ? [[canonicalMode, value]] : [];
            }),
          )
        : parsedSettings.modePresets;
      const presets = sanitizeModePresets(rawPresets, Object.keys(BREATHING_PATTERNS));
      setModePresets(presets);
      const resolvedMode = effectiveDefaultMode ?? savedMode ?? ModeName.Box;
      const preset = presets[resolvedMode];
      if (preset) {
        setSpeedMultiplier(preset.speed);
      } else if (isRecord(parsedSettings.phaseSpeeds)) {
        // One-time migration: earlier builds stored per-phase speeds; fold
        // them into the single measure by averaging.
        const vals = [parsedSettings.phaseSpeeds.inhale, parsedSettings.phaseSpeeds.hold, parsedSettings.phaseSpeeds.exhale]
          .map(finiteNumber)
          .filter((v): v is number => v != null);
        setSpeedMultiplier(clampSpeed(vals.length ? vals.reduce((a, b) => a + b, 0) / vals.length : 1));
      } else {
        const flatSpeed = finiteNumber(
          parsedSettings.speed ?? parsedSettings.speedMultiplier ?? parsedSettings.pace,
        );
        if (flatSpeed != null) setSpeedMultiplier(clampSpeed(flatSpeed));
      }

      const persistedColor = parsedSettings.color ?? parsedSettings.themeColor;
      if (!effectiveDefaultMode && typeof persistedColor === 'string' && /^#[0-9a-f]{3,8}$/i.test(persistedColor)) {
        setThemeColor(persistedColor);
      }
    } else if (!effectiveDefaultMode) {
      const hour = new Date().getHours();
      if (hour >= 5 && hour < 11) setThemeColor("#0d9488");
      else if (hour >= 18 || hour < 5) setThemeColor("#ea580c");
    }

    if (effectiveDefaultMode && BREATHING_PATTERNS[effectiveDefaultMode]) {
      setActiveMode(effectiveDefaultMode);
      setThemeColor(BREATHING_PATTERNS[effectiveDefaultMode].color);
    }

    const savedStats = resolvePersistedItem(
      STORAGE_KEYS.STATS,
      readStorageItem(STORAGE_KEYS.STATS),
      initialPersistedSnapshot,
    );
    const parsedStats = parsePersistedJson(savedStats);
    if (parsedStats) {
      const totalMinutesValue = finiteNumber(parsedStats.totalMinutes) ?? 0;
      const totalSecondsValue = finiteNumber(parsedStats.totalSeconds) ?? undefined;
      const sessionsValue = finiteNumber(parsedStats.sessionsCompleted) ?? 0;
      const hydratedSeconds = hydrateTotalSeconds(totalMinutesValue, totalSecondsValue);
      setTotalSeconds(hydratedSeconds);
      setTotalMinutes(Math.floor(hydratedSeconds / 60));
      setSessionsCompleted(Math.max(0, Math.floor(sessionsValue)));
    }

    const soundFlag = readStorageItem(STORAGE_KEYS.SOUND_OK);
    if (soundFlag === 'true') {
      setSoundStatus('confirmed');
    }

  }, [effectiveDefaultMode, isNativeApp, initialPersistedSnapshot]);

  useEffect(() => {
    if (!mounted || durationHydratedRef.current) return;
    // Hydrate this one time only. The mode/snapshot props can legitimately
    // change later (for example when the native sheet changes mode), but a
    // later prop bridge update must never overwrite a duration the user has
    // already selected in this DOM instance.
    durationHydratedRef.current = true;
    if (initialDuration != null) return;
    const savedSettings = resolvePersistedItem(
      STORAGE_KEYS.SETTINGS,
      readStorageItem(STORAGE_KEYS.SETTINGS),
      initialPersistedSnapshot,
    );
    const parsed = parsePersistedJson(savedSettings);
    if (!parsed) return;

    const savedMode = resolvePersistedMode(parsed.mode ?? parsed.selectedMode ?? parsed.pattern);
    const presetMode = effectiveDefaultMode ?? savedMode ?? activeMode;
    const rawPresets = isRecord(parsed.modePresets)
      ? Object.fromEntries(
          Object.entries(parsed.modePresets).flatMap(([mode, value]) => {
            const canonicalMode = resolvePersistedMode(mode);
            return canonicalMode ? [[canonicalMode, value]] : [];
          }),
        )
      : parsed.modePresets;
    const preset = sanitizeModePresets(rawPresets, Object.keys(BREATHING_PATTERNS))[presetMode];
    if (preset) {
      setSelectedDuration(preset.duration === null ? null : Math.min(preset.duration, MAX_DURATION));
      return;
    }

    const persistedDuration = resolvePersistedDuration(
      parsed.duration ?? parsed.selectedDuration ?? parsed.selectedDurationSec,
    );
    if (persistedDuration !== undefined) setSelectedDuration(persistedDuration);
  }, [activeMode, effectiveDefaultMode, initialDuration, initialPersistedSnapshot, mounted]);

  // Mark hydration complete only on the render after the state setters above
  // have committed. This keeps the mode-preset persistence effect from seeing
  // the initial Box/default values and overwriting a saved Box preset.
  useEffect(() => {
    if (mounted) storageHydratedRef.current = true;
  }, [mounted]);

  // Changing the session length while a session is PAUSED restarts the clock:
  // the timer returns to 0:00, the ring dot returns to the top, and the next
  // start begins a fresh session (the paused session's elapsed time was
  // already committed). Without this, a shorter new duration could even make
  // the session auto-complete instantly on resume.
  useEffect(() => {
    if (!mounted || sessionId === null || isRunning) return;
    setSessionSeconds(0);
    sessionClockStartRef.current = 0;
    setSessionProgress(0);
    setSessionId(null);
    setSessionCommittedSeconds(0);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedDuration]);

  const [phase, setPhase] = useState<BreathingPhase>(BreathingPhase.Idle);
  const phaseRef = useRef<BreathingPhase>(BreathingPhase.Idle);
  const [isRunning, setIsRunning] = useState(false);
  const { pauseHintVisible, revealPauseHint } = usePauseHint(isRunning, activeMode);
  const [paceBarVisible, setPaceBarVisible] = useState(false);

  const [isProtocolMode, setIsProtocolMode] = useState(false);
  const [protocolState, setProtocolState] = useState<ProtocolState>({
    currentRound: 1,
    currentBreathIndex: 0,
    phase: ProtocolPhase.Idle,
    retentionTime: 0,
    isUserControlledHold: false
  });
  const protocolPhaseStartRef = useRef<number>(0);
  const retentionStartRef = useRef<number>(0);
  const protocolStateRef = useRef(protocolState);
  protocolStateRef.current = protocolState;
  // A completion frame can be delivered more than once while React batches
  // the protocol state update. Keep the terminal session commit idempotent.
  const protocolCompletionHandledRef = useRef(false);
  const [muted, setMuted] = useState(false);
  const [binauralEnabled, setBinauralEnabled] = useState(true);
  const [controlsOpen, setControlsOpen] = useState(false);
  const settingsTriggerRef = useRef<HTMLButtonElement | null>(null);
  const settingsDialogRef = useRef<HTMLDivElement | null>(null);
  const settingsCloseRef = useRef<HTMLButtonElement | null>(null);
  const settingsBackgroundRef = useRef<HTMLDivElement | null>(null);
  const settingsPreviouslyFocusedRef = useRef<HTMLElement | null>(null);
  const settingsWasOpenRef = useRef(false);
  const [themeOverride, setThemeOverride] = useState<'light' | 'dark' | null>(null);
  const [soundStatus, setSoundStatus] = useState<'unknown' | 'confirmed'>('unknown');
  const [soundHintVisible, setSoundHintVisible] = useState(false);
  const [soundHintMounted, setSoundHintMounted] = useState(false);

  const [scale, setScale] = useState(0);
  const scaleRef = useRef(0);
  const visualizerRef = useRef<VisualizerHandle | null>(null);
  const sessionProgressRef = useRef(0);
  // Frames bypass React state, so setScale alone is a no-op when the state already holds the resting value.
  const settleOrb = useCallback((next: number) => {
    scaleRef.current = next;
    setScale(next);
    visualizerRef.current?.setFrame(next, typeof selectedDuration === 'number' ? sessionProgressRef.current : null);
  }, [selectedDuration]);
  useEffect(() => {
    scaleRef.current = scale;
  }, [scale]);
  const [sessionProgress, setSessionProgress] = useState(0);
  const runtimePhrases = useMemo(() => createRuntimePhraseResolver(locale), [locale]);
  const { code, direction, translations } = runtimePhrases;
  const t = useCallback<TranslateRuntime>((key, vars) => runtimePhrases.resolve(key, vars).text, [runtimePhrases]);
  const formatDecimal = useMemo(() => new Intl.NumberFormat(code, {
    minimumFractionDigits: 1,
    maximumFractionDigits: 1,
  }).format, [code]);
  const [instruction, setInstruction] = useState<RuntimeInstruction>({ key: 'session.ready_to_start' });
  const [phaseAnnouncement, setPhaseAnnouncement] = useState<RuntimePhraseKey | null>(null);
  const [phaseAnnouncementSequence, setPhaseAnnouncementSequence] = useState(0);
  const [sessionSeconds, setSessionSeconds] = useState(0);
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(Boolean(reduceMotionOverride));
  const [nativeLaunchStage, setNativeLaunchStage] = useState<'waiting' | 'entering' | 'settled'>(() =>
    isNativeApp ? 'waiting' : 'settled',
  );
  const [nativeLaunchT0, setNativeLaunchT0] = useState<number | null>(null);
  const nativeLaunchReadySentRef = useRef(false);
  const nativeLaunchSettledSentRef = useRef(false);

  const audioServiceRef = useRef<AudioService | null>(null);
  const soundHintTimeoutRef = useRef<number | null>(null);
  const soundHintUnmountRef = useRef<number | null>(null);
  const paceBarHideTimeoutRef = useRef<number | null>(null);
  useEffect(() => {
    if (typeof document === 'undefined') return;
    document.documentElement.lang = code;
    document.documentElement.dir = direction;
  }, [code, direction]);

  const clearPaceBarHideTimer = useCallback(() => {
    if (paceBarHideTimeoutRef.current !== null) {
      window.clearTimeout(paceBarHideTimeoutRef.current);
      paceBarHideTimeoutRef.current = null;
    }
  }, []);

  const revealPaceBar = useCallback((autoHide: boolean) => {
    clearPaceBarHideTimer();
    setPaceBarVisible(true);
    if (autoHide) {
      paceBarHideTimeoutRef.current = window.setTimeout(() => {
        paceBarHideTimeoutRef.current = null;
        setPaceBarVisible(false);
      }, PACE_BAR_HIDE_DELAY_MS);
    }
  }, [clearPaceBarHideTimer]);

  const handlePaceBarInteraction = useCallback(() => {
    if (isRunning) revealPaceBar(true);
  }, [isRunning, revealPaceBar]);

  const orbBallRef = useRef<HTMLDivElement>(null);
  const orbDragRef = useRef({ dragging: false, startX: 0, startY: 0, moved: 0 });
  const suppressClickRef = useRef(false);
  const orbPointerDownRef = useRef(false);

  // Ball spring, two tunings sharing one state (velocity is continuous):
  // drag-follow is stiff with a touch of rubber; return is soft with
  // near-critical damping (ζ ≈ 0.81) — a calm glide home, no bounce.
  const ORB_DRAG_K = 220;          // stiffness — px/s² per px of error
  const ORB_DRAG_C = 12;           // damping — ~0.40 of critical (rubbery)
  const ORB_RETURN_K = 55;         // stiffness — calm glide home
  const ORB_RETURN_C = 12;         // damping — ~0.81 of critical
  const orbSpringRef = useRef<number | null>(null);
  const orbSpringStateRef = useRef({ x: 0, y: 0, vx: 0, vy: 0 });
  const orbTargetRef = useRef({ x: 0, y: 0 });
  const orbSpringLastTsRef = useRef(0);
  const orbReturningRef = useRef(false);
  const reduceMotionRef = useRef(false);

  const orbRippleRef = useRef<{ t: number } | null>(null);

  const ringLayerRef = useRef<HTMLDivElement>(null);
  const ringOffsetRef = useRef({ x: 0, y: 0 });
  const ringTargetRef = useRef({ x: 0, y: 0 });
  const ringChaseRef = useRef<number | null>(null);
  const ringLastTsRef = useRef(0);

  const chaseRing = useCallback((now: number) => {
    const el = ringLayerRef.current;
    if (!el) {
      ringChaseRef.current = null;
      return;
    }
    const dt = ringLastTsRef.current
      ? Math.min(Math.max((now - ringLastTsRef.current) / 1000, 0.001), 0.05)
      : 0.016;
    ringLastTsRef.current = now;
    const cur = ringOffsetRef.current;
    const target = ringTargetRef.current;
    const rate = target.x === 0 && target.y === 0 ? 2.2 : 4.5;
    const k = 1 - Math.exp(-rate * dt);
    cur.x += (target.x - cur.x) * k;
    cur.y += (target.y - cur.y) * k;
    el.style.transform = `translate3d(${cur.x.toFixed(2)}px, ${cur.y.toFixed(2)}px, 0)`;
    if (Math.abs(target.x - cur.x) > 0.4 || Math.abs(target.y - cur.y) > 0.4) {
      ringChaseRef.current = requestAnimationFrame(chaseRing);
    } else {
      cur.x = target.x;
      cur.y = target.y;
      el.style.transform = `translate3d(${target.x}px, ${target.y}px, 0)`;
      ringChaseRef.current = null;
    }
  }, []);

  const ensureRingChase = useCallback(() => {
    if (ringChaseRef.current === null) {
      ringLastTsRef.current = 0;
      ringChaseRef.current = requestAnimationFrame(chaseRing);
    }
  }, [chaseRing]);

  const glowRef = useRef<HTMLDivElement>(null);
  const glowStateRef = useRef({ x: 0, y: 0, vx: 0, vy: 0, s: 0, vs: 0 });
  const glowLoopRef = useRef<number | null>(null);
  const glowLastTsRef = useRef(0);
  const GLOW_LAG_K = 90;           // lag spring stiffness
  const GLOW_LAG_C = 14;           // lag damping — ~0.74 of critical
  const GLOW_LAG_VEL = 0.035;      // lag px per (px/s) of ball velocity
  const GLOW_LAG_MAX = 22;         // hard cap on lag offset (px)
  const GLOW_STRETCH_MAX = 0.18;   // max aura stretch (18% of radius)
  const GLOW_STRETCH_RATE = 4500;  // px/s of velocity → full stretch
  const GLOW_SETTLE_SPEED = 32;    // px/s — below this, the motion reads calm
  const GLOW_OPACITY_BASE = 0.32;
  const GLOW_OPACITY_PEAK = 0.45;

  const stepGlowAura = useCallback((now: number) => {
    const el = glowRef.current;
    if (!el) {
      glowLoopRef.current = null;
      return;
    }
    const dt = glowLastTsRef.current
      ? Math.min(Math.max((now - glowLastTsRef.current) / 1000, 0.001), 0.05)
      : 0.016;
    glowLastTsRef.current = now;
    const g = glowStateRef.current;
    const ball = orbSpringStateRef.current;
    const speed = Math.hypot(ball.vx, ball.vy);

    const lagAmount = Math.min(speed * GLOW_LAG_VEL, GLOW_LAG_MAX);
    const tx = -lagAmount;
    const ty = 0;
    g.vx += (GLOW_LAG_K * (tx - g.x) - GLOW_LAG_C * g.vx) * dt;
    g.vy += (GLOW_LAG_K * (ty - g.y) - GLOW_LAG_C * g.vy) * dt;
    g.x += g.vx * dt;
    g.y += g.vy * dt;

    const moving = speed >= GLOW_SETTLE_SPEED;
    const target = moving
      ? Math.min(speed / GLOW_STRETCH_RATE, GLOW_STRETCH_MAX)
      : 0;
    g.vs += (GLOW_LAG_K * (target - g.s) - GLOW_LAG_C * g.vs) * dt;
    g.s += g.vs * dt;
    if (g.s < 0) {
      g.s = 0;
      g.vs = 0;
    }

    const opacity =
      GLOW_OPACITY_BASE +
      (GLOW_OPACITY_PEAK - GLOW_OPACITY_BASE) * Math.min(1, g.s / GLOW_STRETCH_MAX);

    if (
      Math.abs(g.x) < 0.3 &&
      Math.abs(g.y) < 0.3 &&
      Math.hypot(g.vx, g.vy) < 1 &&
      g.s < 0.003 &&
      target < 0.005
    ) {
      g.x = 0;
      g.y = 0;
      g.vx = 0;
      g.vy = 0;
      g.s = 0;
      g.vs = 0;
      el.style.transform = '';
      // Restore the base opacity explicitly — clearing to '' would leave the
      // element fully opaque until React happens to re-render.
      el.style.opacity = GLOW_OPACITY_BASE.toFixed(3);
      glowLoopRef.current = null;
      return;
    }
    el.style.transform =
      `translate3d(${g.x.toFixed(2)}px, ${g.y.toFixed(2)}px, 0) ` +
      `scale(${(1 + g.s).toFixed(4)}, ${(1 - g.s).toFixed(4)})`;
    el.style.opacity = opacity.toFixed(3);
    glowLoopRef.current = requestAnimationFrame(stepGlowAura);
  }, []);

  const ensureGlowAura = useCallback(() => {
    if (glowLoopRef.current === null) {
      glowLastTsRef.current = 0;
      glowLoopRef.current = requestAnimationFrame(stepGlowAura);
    }
  }, [stepGlowAura]);

  // The ball's spring: chases the target (finger while dragging, home after
  // release) with semi-implicit Euler — stable even on a dropped frame.
  // Settles (snaps + releases the loop) once error and velocity are ~zero.
  const stepOrbSpring = useCallback((now: number) => {
    const el = orbBallRef.current;
    if (!el) {
      orbSpringRef.current = null;
      return;
    }
    const dt = orbSpringLastTsRef.current
      ? Math.min(Math.max((now - orbSpringLastTsRef.current) / 1000, 0.001), 0.05)
      : 0.016;
    orbSpringLastTsRef.current = now;
    const s = orbSpringStateRef.current;
    const target = orbTargetRef.current;
    const dragging = orbDragRef.current.dragging;
    const k = dragging ? ORB_DRAG_K : ORB_RETURN_K;
    const c = dragging ? ORB_DRAG_C : ORB_RETURN_C;
    s.vx += (k * (target.x - s.x) - c * s.vx) * dt;
    s.vy += (k * (target.y - s.y) - c * s.vy) * dt;
    s.x += s.vx * dt;
    s.y += s.vy * dt;
    el.style.transform = `translate3d(${s.x.toFixed(2)}px, ${s.y.toFixed(2)}px, 0)`;
    // Keep the ring chasing the BALL (not the finger): while dragging the
    // ball lags behind the pointer on its spring, and the ring must trail
    // the ball — never overtake it. On release the pointer handler retargets
    // the ring home.
    if (dragging) ringTargetRef.current = { x: s.x, y: s.y };
    if (
      Math.abs(target.x - s.x) < 0.5 &&
      Math.abs(target.y - s.y) < 0.5 &&
      Math.hypot(s.vx, s.vy) < 2
    ) {
      s.x = target.x;
      s.y = target.y;
      s.vx = 0;
      s.vy = 0;
      el.style.transform = `translate3d(${target.x}px, ${target.y}px, 0)`;
      el.style.transition = '';
      orbSpringRef.current = null;
      if (orbReturningRef.current) {
        orbReturningRef.current = false;
        if (!reduceMotionRef.current && orbRippleRef.current === null) {
          orbRippleRef.current = { t: performance.now() };
        }
      }
      return;
    }
    orbSpringRef.current = requestAnimationFrame(stepOrbSpring);
  }, []);

  useEffect(() => {
    return () => {
      if (ringChaseRef.current !== null) cancelAnimationFrame(ringChaseRef.current);
      if (orbSpringRef.current !== null) cancelAnimationFrame(orbSpringRef.current);
      if (glowLoopRef.current !== null) cancelAnimationFrame(glowLoopRef.current);
    };
  }, []);

  const orbPointerDown = useCallback((e: PointerEvent) => {
    const el = orbBallRef.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    const dx = e.clientX - (r.left + r.width / 2);
    const dy = e.clientY - (r.top + r.height / 2);
    if (Math.hypot(dx, dy) > r.width / 2 + 12) return;
    orbDragRef.current = { dragging: true, startX: e.clientX, startY: e.clientY, moved: 0 };
    revealPauseHint();
    orbPointerDownRef.current = true;
    // A press on the ball: light selection tick. The ball keeps gliding if
    // it was mid-return — a plain tap shouldn't snatch it; the pull takes
    // over on the first real move.
    if (appState === 'active') {
      onEvent?.('drag_haptic', { action: 'grab' });
      if (!isNativeApp && typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
        navigator.vibrate(5);
      }
    }
  }, [appState, isNativeApp, onEvent, revealPauseHint]);

  const orbPointerMove = useCallback((e: PointerEvent) => {
    const drag = orbDragRef.current;
    const el = orbBallRef.current;
    if (!drag.dragging || !el) return;
    const dx = e.clientX - drag.startX;
    const dy = e.clientY - drag.startY;
    drag.moved = Math.max(drag.moved, Math.hypot(dx, dy));
    if (drag.moved > 4) {
      if (reduceMotionRef.current) {
        el.style.transition = 'none';
        el.style.transform = `translate3d(${dx}px, ${dy}px, 0)`;
        ringTargetRef.current = { x: dx, y: dy };
        ensureRingChase();
        return;
      }
      // A real pull starts: the ball eases toward the finger on its drag
      // spring. Re-grab mid-return: anchor the target to the ball's live
      // position so the handoff doesn't snap back to the grab point.
      if (orbReturningRef.current) {
        const s = orbSpringStateRef.current;
        drag.startX = e.clientX - s.x;
        drag.startY = e.clientY - s.y;
      }
      orbReturningRef.current = false;
      orbTargetRef.current = { x: e.clientX - drag.startX, y: e.clientY - drag.startY };
      el.style.transition = 'none';
      if (orbSpringRef.current === null) {
        orbSpringLastTsRef.current = 0;
        orbSpringRef.current = requestAnimationFrame(stepOrbSpring);
      }
      ensureGlowAura();
      ringTargetRef.current = {
        x: orbSpringStateRef.current.x,
        y: orbSpringStateRef.current.y
      };
      ensureRingChase();
    }
  }, [ensureGlowAura, ensureRingChase, stepOrbSpring]);

  const orbPointerUp = useCallback(() => {
    const drag = orbDragRef.current;
    const el = orbBallRef.current;
    if (!drag.dragging) return;
    drag.dragging = false;
    orbPointerDownRef.current = false;
    if (drag.moved > 10) suppressClickRef.current = true;
    if (el && drag.moved > 4) {
      revealPauseHint();
      if (reduceMotionRef.current) {
        el.style.transition = 'transform 300ms ease-out';
        el.style.transform = 'translate3d(0, 0, 0)';
      } else {
        orbReturningRef.current = true;
        orbTargetRef.current = { x: 0, y: 0 };
        if (orbSpringRef.current === null) {
          orbSpringLastTsRef.current = 0;
          orbSpringRef.current = requestAnimationFrame(stepOrbSpring);
        }
        ensureGlowAura();
      }
      ringTargetRef.current = { x: 0, y: 0 };
      ensureRingChase();
      if (appState === 'active') {
        onEvent?.('drag_haptic', { action: 'release' });
        if (!isNativeApp && typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
          navigator.vibrate(12);
        }
      }
    }
  }, [appState, ensureGlowAura, ensureRingChase, isNativeApp, onEvent, revealPauseHint, stepOrbSpring]);

  useEffect(() => {
    window.addEventListener('pointerdown', orbPointerDown, { passive: true });
    window.addEventListener('pointermove', orbPointerMove, { passive: true });
    window.addEventListener('pointerup', orbPointerUp, { passive: true });
    window.addEventListener('pointercancel', orbPointerUp, { passive: true });
    return () => {
      window.removeEventListener('pointerdown', orbPointerDown);
      window.removeEventListener('pointermove', orbPointerMove);
      window.removeEventListener('pointerup', orbPointerUp);
      window.removeEventListener('pointercancel', orbPointerUp);
    };
  }, [orbPointerDown, orbPointerMove, orbPointerUp]);

  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
      reduceMotionRef.current = Boolean(reduceMotionOverride);
      setPrefersReducedMotion(Boolean(reduceMotionOverride));
      return;
    }
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const read = () => {
      const reduced = reduceMotionOverride ?? mq.matches;
      reduceMotionRef.current = reduced;
      setPrefersReducedMotion(reduced);
    };
    read();
    const onChange = () => read();
    mq.addEventListener?.('change', onChange);
    return () => mq.removeEventListener?.('change', onChange);
  }, [reduceMotionOverride]);

  useEffect(() => {
    phaseRef.current = phase;
  }, [phase]);

  const getAudioService = useCallback(() => {
    if (!audioServiceRef.current) {
      const debugEnabled =
        typeof window !== 'undefined' &&
        (window as any).__RESONANCE_DEBUG === true;
      audioServiceRef.current = new AudioService({ debug: debugEnabled });
    }
    return audioServiceRef.current;
  }, []);

  useEffect(() => {
    if (mounted && !isNativeApp) getAudioService().toggleMute(muted);
  }, [getAudioService, isNativeApp, mounted, muted]);

  const startSoundscape = useCallback(async (mode: ModeName, color: string) => {
    if (isNativeApp) return;
    const audio = getAudioService();
    if (mode === ModeName.WimHof) {
      await audio.startDrone(color);
      if (binauralEnabled) await audio.startBinaural(15);
      return;
    }
    if (mode === ModeName.Relax || mode === ModeName.Coherent) {
      await audio.startPinkNoise();
      if (binauralEnabled) await audio.startBinaural(mode === ModeName.Relax ? 2 : 10);
      return;
    }
    await audio.startDrone(color);
    if (binauralEnabled) await audio.startBinaural(10);
  }, [binauralEnabled, getAudioService, isNativeApp]);

  const playPhaseCue = useCallback((nextPhase: BreathingPhase) => {
    const cue = getPhaseAudioCue(nextPhase);
    if (!cue) return;

    // Keep the audio cue and native haptic dispatch in the same JS turn. The
    // native host uses a single selection tick, while supported web browsers get
    // a minimal 10 ms vibration. Do not fire feedback while backgrounded.
    if (!isNativeApp) getAudioService().playCue(cue, themeColor);
    if (appState !== 'active') return;
    onEvent?.('phase_haptic', { phase: nextPhase, color: themeColor });
    if (!isNativeApp && typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
      navigator.vibrate(10);
    }
  }, [appState, getAudioService, isNativeApp, onEvent, themeColor]);

  const requestRef = useRef<number | null>(null);
  const phaseStartRef = useRef<number>(0);
  const sessionSecondsRef = useRef(0);
  const lastExternalModeRef = useRef<ModeName | undefined>(effectiveDefaultMode);
  const previousAppStateRef = useRef(appState);
  sessionSecondsRef.current = sessionSeconds;

  const syncSessionClock = useCallback((wallNow = Date.now()) => {
    const start = sessionClockStartRef.current;
    if (start <= 0) return;
    const clock = sessionClock(wallNow, start, selectedDuration);
    if (sessionSecondsRef.current !== clock.seconds) {
      sessionSecondsRef.current = clock.seconds;
      setSessionSeconds(clock.seconds);
    }
    sessionProgressRef.current = clock.progress;
    return clock;
  }, [selectedDuration]);

  const applyThemePreference = useCallback((mode: 'dark' | 'light') => {
    if (typeof document === 'undefined') return;
    const root = document.documentElement;
    root.dataset.theme = mode;
    if (mode === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, []);

  const durationOptions = useMemo(() => {
    const labelFor = (seconds: number) =>
      seconds < 60
        ? t('ui.duration_sec', { n: seconds })
        : t('ui.duration_min', { n: seconds / 60 });
    return [
      { label: t('ui.open'), value: null as number | null },
      ...VALID_DURATIONS.map((duration) => ({
        label: labelFor(duration),
        value: duration
      }))
    ];
  }, [t]);

  const setInstructionKey = useCallback((key: RuntimePhraseKey, vars?: MobileMessageVariables) => {
    setInstruction({ key, vars });
  }, []);

  const announcePhase = useCallback((nextPhase: BreathingPhase) => {
    setPhaseAnnouncement(phasePhraseKey(nextPhase));
    setPhaseAnnouncementSequence((sequence) => sequence + 1);
  }, []);

  useEffect(() => {
    getAudioService().setThemeColor(themeColor);
  }, [getAudioService, themeColor]);

  useEffect(() => {
    getAudioService().setBreathingMode(activeMode);
  }, [getAudioService, activeMode]);

  useEffect(() => {
    if (typeof document === 'undefined') return;
    if (typeof window === 'undefined') return;
    if (isNativeApp) return;

    const audio = getAudioService();

    const handleBackground = () => {
      if (!isRunning) return;
      setIsRunning(false);
      setInstructionKey('session.paused');
      void audio.fadeOutAndSuspend({ fadeSeconds: 0.25 });
    };

    const handleVisibility = () => {
      if (document.visibilityState === 'hidden') {
        handleBackground();
      }
    };

    const handlePageHide = () => {
      handleBackground();
    };

    document.addEventListener('visibilitychange', handleVisibility);
    window.addEventListener('pagehide', handlePageHide);

    return () => {
      document.removeEventListener('visibilitychange', handleVisibility);
      window.removeEventListener('pagehide', handlePageHide);
    };
  }, [getAudioService, isNativeApp, isRunning, setInstructionKey]);

  // The native app keeps the logical session running while the screen is
  // locked. WebKit suspends Web Audio in the background, so the host takes over
  // with a native ambient loop until foregrounding, when we rebuild the web
  // soundscape at the wall-clock-correct phase. Browser tabs still pause.
  useEffect(() => {
    if (previousAppStateRef.current === appState) return;
    previousAppStateRef.current = appState;

    if (appState === 'background') {
      const audio = getAudioService();
      if (isRunning) {
        if (!isNativeApp) {
          setIsRunning(false);
          setInstructionKey('session.paused');
        }
        void audio.fadeOutAndSuspend({ fadeSeconds: 0.25 });
      }
    } else if (appState === 'active') {
      // WebKit may have suspended both rAF and setInterval. Reconcile the
      // elapsed wall clock immediately on foreground before rebuilding audio.
      if (isRunning) syncSessionClock();
      const audio = getAudioService();
      void audio.resume().then((ready) => {
        if (ready && isNativeApp && isRunning) {
          void startSoundscape(activeMode, themeColor);
        }
      });
    }
  }, [
    activeMode,
    appState,
    getAudioService,
    isNativeApp,
    isRunning,
    setInstructionKey,
    syncSessionClock,
    startSoundscape,
    themeColor,
  ]);

  // Proactively unlock mobile audio on the first user interaction
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const audio = getAudioService();
    let unlocked = false;

    const unlock = () => {
      if (unlocked) return;
      unlocked = true;
      void audio.resume();
    };
    const handleVisibility = () => {
      if (document.visibilityState === 'visible') {
        void audio.resume();
      }
    };

    window.addEventListener('pointerdown', unlock, { once: true, passive: true });
    window.addEventListener('touchstart', unlock, { once: true, passive: true });
    document.addEventListener('visibilitychange', handleVisibility);

    return () => {
      window.removeEventListener('pointerdown', unlock);
      window.removeEventListener('touchstart', unlock);
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, [getAudioService]);

  useEffect(() => {
    if (soundHintVisible) {
      setSoundHintMounted(true);
      if (soundHintUnmountRef.current) window.clearTimeout(soundHintUnmountRef.current);
    } else if (soundHintMounted) {
      soundHintUnmountRef.current = window.setTimeout(() => setSoundHintMounted(false), 400);
    }
  }, [soundHintVisible, soundHintMounted]);

  useEffect(() => {
    return () => {
      if (soundHintTimeoutRef.current) window.clearTimeout(soundHintTimeoutRef.current);
      if (soundHintUnmountRef.current) window.clearTimeout(soundHintUnmountRef.current);
      clearPaceBarHideTimer();
    };
  }, [clearPaceBarHideTimer]);

  useEffect(() => {
    if (!isRunning) clearPaceBarHideTimer();
  }, [clearPaceBarHideTimer, isRunning]);

  // Keep the active mode's preset current: whatever speed/duration the user
  // last had for THIS mode is remembered per mode. Gated on hydration so the
  // first commit's defaults can't clobber a stored preset before load.
  useEffect(() => {
    if (!storageHydratedRef.current) return;
    setModePresets((prev) => ({
      ...prev,
      [activeMode]: { speed: speedMultiplier, duration: selectedDuration },
    }));
  }, [activeMode, speedMultiplier, selectedDuration]);

  const mirrorPersist = useCallback(
    (key: string, value: string) => {
      if (!shouldMirrorPersist(isNativeApp, storageHydratedRef.current)) return;
      onEvent?.('persist', { key, value });
    },
    [isNativeApp, onEvent],
  );

  useEffect(() => {
    if (!mounted) return;
    const value = serializeExperienceSettings({
      muted,
      soundscape,
      binauralEnabled,
      themeOverride,
      mode: activeMode,
      speed: speedMultiplier,
      color: themeColor,
      duration: selectedDuration,
      modePresets
    });
    writeStorageItem(STORAGE_KEYS.SETTINGS, value);
    mirrorPersist(STORAGE_KEYS.SETTINGS, value);
  }, [activeMode, speedMultiplier, themeColor, selectedDuration, modePresets, muted, soundscape, binauralEnabled, themeOverride, mounted, mirrorPersist]);

  useEffect(() => {
    if (!mounted) return;
    const value = JSON.stringify({
      totalMinutes,
      totalSeconds,
      sessionsCompleted
    });
    writeStorageItem(STORAGE_KEYS.STATS, value);
    mirrorPersist(STORAGE_KEYS.STATS, value);
  }, [totalMinutes, totalSeconds, sessionsCompleted, mounted, mirrorPersist]);

  // --- Keep-awake bridge ---
  // Tell the native host whether a session is actively running so it can keep the
  // screen awake while breathing and let it sleep when paused/stopped. Keyed off
  // isRunning (not the session_start/end analytics events) because a resume from
  // pause does NOT re-fire 'breathing_session_start' — keying off those would let
  // the screen sleep after the first pause→resume. Harmless on web (host no-ops).
  useEffect(() => {
    onEvent?.('keep_awake', { active: isRunning });
  }, [isRunning, onEvent]);

  // Settings visibility bridge: the native host layers its own overlays (mode
  // drawer, account button) above this webview, so it must know when the
  // full-page settings covers the screen to get them out of the way.
  useEffect(() => {
    onEvent?.('settings_open', { open: controlsOpen });
  }, [controlsOpen, onEvent]);

  useEffect(() => {
    if (!controlsOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setControlsOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [controlsOpen]);

  useEffect(() => {
    const background = settingsBackgroundRef.current;
    if (!controlsOpen || !background) return;

    settingsWasOpenRef.current = true;
    background.setAttribute('inert', '');
    background.setAttribute('aria-hidden', 'true');

    const focusDialog = () => {
      const dialog = settingsDialogRef.current;
      if (!dialog) return;
      const focusables = Array.from(dialog.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR));
      (settingsCloseRef.current ?? focusables[0] ?? dialog).focus();
    };
    const frame = window.requestAnimationFrame(focusDialog);

    const onDialogKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        setControlsOpen(false);
        return;
      }
      if (event.key !== 'Tab') return;
      const dialog = settingsDialogRef.current;
      if (!dialog) return;
      const focusables = Array.from(dialog.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR));
      if (focusables.length === 0) {
        event.preventDefault();
        dialog.focus();
        return;
      }
      const first = focusables[0];
      const last = focusables[focusables.length - 1];
      const active = document.activeElement;
      if (event.shiftKey && (active === first || active === dialog)) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && active === last) {
        event.preventDefault();
        first.focus();
      }
    };

    window.addEventListener('keydown', onDialogKeyDown);
    return () => {
      window.cancelAnimationFrame(frame);
      window.removeEventListener('keydown', onDialogKeyDown);
      background.removeAttribute('inert');
      background.removeAttribute('aria-hidden');
    };
  }, [controlsOpen]);

  useEffect(() => {
    if (controlsOpen || !settingsWasOpenRef.current) return;
    settingsWasOpenRef.current = false;
    const trigger = settingsPreviouslyFocusedRef.current ?? settingsTriggerRef.current;
    settingsPreviouslyFocusedRef.current = null;
    if (!trigger) return;
    window.requestAnimationFrame(() => {
      if (trigger.isConnected && !trigger.hasAttribute('disabled')) trigger.focus();
    });
  }, [controlsOpen]);

  // The opening haptic can precede this effect. Include the current phase
  // so native playback always has an attack after its context resumes.
  const quietTail = phase === BreathingPhase.Idle && isRunning;
  // Native background-audio handoff. sessionSeconds is intentionally read from
  // a ref so this only crosses the DOM bridge when playback state/config changes,
  // not once per second.
  useEffect(() => {
    if (!isNativeApp || !mounted) return;
    onEvent?.('audio_state', {
      active: isRunning,
      muted,
      soundscape,
      mode: activeMode,
      phase: phaseRef.current,
      sessionId,
      elapsedSeconds: sessionSecondsRef.current,
      duration: selectedDuration,
    });
  }, [activeMode, isNativeApp, isRunning, mounted, muted, soundscape, onEvent, quietTail, selectedDuration, sessionId]);

  const activeTheme = themeOverride ?? forcedTheme;
  const resolvedFontScale = Math.min(2, Math.max(1, finiteNumber(fontScale) ?? (largeText ? 1.2 : 1)));

  useEffect(() => {
    if (!mounted) return;
    applyThemePreference(activeTheme);
    onEvent?.('theme_change', { theme: activeTheme });
  }, [activeTheme, applyThemePreference, mounted, onEvent]);

  useEffect(() => {
    if (!isNativeApp || !mounted || nativeLaunchReadySentRef.current) return;
    let frame1 = 0;
    let frame2 = 0;
    frame1 = window.requestAnimationFrame(() => {
      frame2 = window.requestAnimationFrame(() => {
        if (nativeLaunchReadySentRef.current) return;
        nativeLaunchReadySentRef.current = true;
        const t0 = Date.now();
        setNativeLaunchT0(t0);
        setNativeLaunchStage((current) => (current === 'settled' ? current : 'entering'));
        onEvent?.('native_launch_ready', { mode: activeMode, theme: activeTheme, t0 });
      });
    });
    return () => {
      window.cancelAnimationFrame(frame1);
      window.cancelAnimationFrame(frame2);
    };
  }, [activeMode, activeTheme, isNativeApp, mounted, onEvent]);

  const settleNativeLaunch = useCallback(() => {
    if (!isNativeApp || nativeLaunchStage === 'settled') return;
    setNativeLaunchStage('settled');
    if (!nativeLaunchSettledSentRef.current) {
      nativeLaunchSettledSentRef.current = true;
      onEvent?.('native_launch_settled');
    }
  }, [isNativeApp, nativeLaunchStage, onEvent]);

  useEffect(() => {
    if (!isNativeApp || nativeLaunchStage === 'settled' || typeof window === 'undefined') return;
    const handlePointerDown = () => {
      settleNativeLaunch();
    };
    window.addEventListener('pointerdown', handlePointerDown, { passive: true });
    return () => {
      window.removeEventListener('pointerdown', handlePointerDown);
    };
  }, [isNativeApp, nativeLaunchStage, settleNativeLaunch]);

  const handleRootAnimationEnd = useCallback(
    (event: React.AnimationEvent<HTMLDivElement>) => {
      if (!isNativeApp || nativeLaunchStage !== 'entering') return;
      if (
        event.animationName === 'native-launch-orb-body-scale-light' ||
        event.animationName === 'native-launch-orb-body-scale-dark' ||
        event.animationName === 'native-launch-reduced-fade'
      ) {
        setNativeLaunchStage('settled');
      }
    },
    [isNativeApp, nativeLaunchStage],
  );

  useEffect(() => {
    if (!isNativeApp || nativeLaunchStage !== 'entering') return;
    const timeout = window.setTimeout(() => {
      setNativeLaunchStage('settled');
    }, scaleLaunchMs(prefersReducedMotion ? LAUNCH_TIMING.REDUCED_MOTION_FADE_MS + 60 : LAUNCH_TIMING.SETTLED_TIMEOUT_MS));
    return () => window.clearTimeout(timeout);
  }, [isNativeApp, nativeLaunchStage, prefersReducedMotion]);

  // Tailwind's rem-based classes resolve against the document root, so a
  // font-size on the experience descendant does not scale Dynamic Type. Apply
  // the clamped native scale to this DOM document's html element and restore
  // any previous host value on cleanup (important when rendered on the web).
  useEffect(() => {
    if (typeof document === 'undefined' || resolvedFontScale <= 1) return;
    const root = document.documentElement;
    const previousFontSize = root.style.fontSize;
    const previousScale = root.style.getPropertyValue('--resonance-font-scale');
    const previousMarker = root.dataset.resonanceLargeText;

    root.style.fontSize = `${resolvedFontScale * 100}%`;
    root.style.setProperty('--resonance-font-scale', String(resolvedFontScale));
    root.dataset.resonanceLargeText = 'true';

    return () => {
      root.style.fontSize = previousFontSize;
      if (previousScale) root.style.setProperty('--resonance-font-scale', previousScale);
      else root.style.removeProperty('--resonance-font-scale');
      if (previousMarker == null) delete root.dataset.resonanceLargeText;
      else root.dataset.resonanceLargeText = previousMarker;
    };
  }, [resolvedFontScale]);

  useEffect(() => () => {
    pendingStartRef.current = null;
  }, [activeMode, selectedDuration]);

  const handleDurationSelect = useCallback((value: number | null) => {
    settleNativeLaunch();
    setSelectedDuration(value);
  }, [settleNativeLaunch]);

  // End the in-progress session. `hard` resets seconds + sessionId so a
  // future togglePlay starts fresh; soft (pause) keeps seconds + id so
  // resume picks up where the user left off, and a later commit only
  // credits the new delta (no double-count).
  const endSession = useCallback(
    (
      reason: SessionEndReason,
      seconds: number,
      hard: boolean
    ) => {
      if (reason === 'mode_switched' && sessionClockStartRef.current > 0) {
        const clock = sessionClock(Date.now(), sessionClockStartRef.current, selectedDuration);
        seconds = Math.max(seconds, clock.seconds);
        if (clock.complete) reason = 'completed';
      }
      const delta = seconds - sessionCommittedSeconds;
      if (delta > 0) {
        const nextStats = commitPracticeStats(
          { totalSeconds, sessionsCompleted },
          {
            sessionSeconds: seconds,
            sessionCommittedSeconds,
            reason,
          },
        );
        setTotalSeconds(nextStats.totalSeconds);
        setTotalMinutes(nextStats.totalMinutes);
        setSessionsCompleted(nextStats.sessionsCompleted);
        setSessionCommittedSeconds(seconds);
        if (reason === 'completed') {
          onSessionComplete?.(seconds, {
            totalMinutes: nextStats.totalMinutes,
            sessionsCompleted: nextStats.sessionsCompleted,
            sessionMode: activeMode,
          });
        }
      }
      onEvent?.('breathing_session_end', {
        mode: activeMode,
        reason,
        seconds_elapsed: seconds,
      });
      if (hard) {
        setSessionSeconds(0);
        sessionClockStartRef.current = 0;
        setSessionId(null);
        setSessionCommittedSeconds(0);
      }
    },
    [
      activeMode,
      onSessionComplete,
      onEvent,
      selectedDuration,
      sessionCommittedSeconds,
      sessionsCompleted,
      totalSeconds,
    ]
  );

  useEffect(() => {
    if (!mounted || !effectiveDefaultMode) return;
    if (lastExternalModeRef.current === effectiveDefaultMode) return;
    lastExternalModeRef.current = effectiveDefaultMode;

    if (sessionId !== null) {
      const audio = getAudioService();
      setIsRunning(false);
      setIsProtocolMode(false);
      setPhase(BreathingPhase.Idle);
      setInstructionKey('session.ready_to_start');
      endSession('mode_switched', sessionSeconds, true);
      settleOrb(0);
      setSessionProgress(0);
      audio.stopDrone();
      audio.stopPinkNoise();
      audio.stopBinaural();
    }

    setActiveMode(effectiveDefaultMode);
    setThemeColor(BREATHING_PATTERNS[effectiveDefaultMode].color);
    const preset = modePresets[effectiveDefaultMode];
    if (preset) {
      setSpeedMultiplier(preset.speed);
      setSelectedDuration(preset.duration);
    }
  }, [
    effectiveDefaultMode,
    endSession,
    getAudioService,
    mounted,
    sessionId,
    sessionSeconds,
    setInstructionKey,
    modePresets,
    settleOrb,
  ]);

  const pauseSession = useCallback((audio = getAudioService()) => {
    if (sessionClockStartRef.current === 0) return;
    const elapsedMs = Math.max(sessionSeconds * 1000, Date.now() - sessionClockStartRef.current);
    const clock = sessionClock(elapsedMs, 0, selectedDuration);
    pausedElapsedMsRef.current = elapsedMs;
    sessionClockStartRef.current = 0;
    setIsRunning(false);
    clearPaceBarHideTimer();
    setIsProtocolMode(false);
    setPhase(BreathingPhase.Idle);
    phaseRef.current = BreathingPhase.Idle;
    setInstructionKey('session.paused');
    // Soft end: commit elapsed time so a pause-and-walk-away still credits
    // practice time. Resume keeps sessionId + sessionSeconds, and the next
    // commit only credits the new delta.
    setSessionSeconds(clock.seconds);
    endSession(clock.complete ? 'completed' : 'paused', clock.seconds, clock.complete);
    audio.stopDrone();
    audio.stopPinkNoise();
    audio.stopBinaural();
    settleOrb(0);
  }, [clearPaceBarHideTimer, endSession, getAudioService, selectedDuration, sessionSeconds, setInstructionKey, setIsRunning, setSessionSeconds, settleOrb]);

  // Expo serializes all props again on updates. Never replay a previous Back
  // request on a new owner mount, a locale change, or a later resume.
  const handleBackRequest = useEffectEvent((action: BreathingBackRequest['action']) => {
    if (action === 'close-settings') setControlsOpen(false);
    else if (isRunning) pauseSession();
  });
  const handledBackId = useRef(backRequest?.id);
  useEffect(() => {
    if (!backRequest || backRequest.id === handledBackId.current) return;
    handledBackId.current = backRequest.id;
    handleBackRequest(backRequest.action);
  }, [backRequest]);

  const handleTogglePlay = useCallback(async () => {
    if (suppressClickRef.current) {
      suppressClickRef.current = false;
      return;
    }
    settleNativeLaunch();
    // Once the pace bar has tucked away, the first tap in a hold phase is a
    // discoverability cue: reveal it without changing the running state. The
    // drag-suppression flag above is intentionally consumed before this
    // branch so a drag release can never accidentally reveal or pause.
    if (
      isRunning &&
      !paceBarVisible &&
      (phase === BreathingPhase.HoldIn || phase === BreathingPhase.HoldOut)
    ) {
      revealPauseHint();
      revealPaceBar(true);
      return;
    }
    const audio = getAudioService();
    if (!isRunning) {
      if (pendingStartRef.current || sessionClockStartRef.current !== 0) return;
      const request = Symbol();
      pendingStartRef.current = request;
      const resumed = await audio.resume().catch(() => false);
      if (pendingStartRef.current !== request) return;
      pendingStartRef.current = null;
      if (!resumed) {
        setInstructionKey('session.tap_enable_sound');
        return;
      }

      revealPaceBar(true);
      setIsRunning(true);
      // Only emit a fresh "start" + assign a new sessionId when this is a
      // true start (not a resume from pause). Resume keeps the same id so
      // the next end-commit credits only the new delta.
      const isResume = sessionId !== null;
      const startedAt = Date.now();
      sessionClockStartRef.current = startedAt - (isResume ? pausedElapsedMsRef.current : 0);
      if (!isResume) {
        setSessionId(
          typeof crypto !== 'undefined' && 'randomUUID' in crypto
            ? crypto.randomUUID()
            : `${Date.now()}-${Math.random().toString(36).slice(2)}`
        );
        setSessionCommittedSeconds(0);
        onEvent?.('breathing_session_start', { mode: activeMode, duration: selectedDuration ?? 0 });
      }

      if (activeMode === ModeName.WimHof) {
        protocolCompletionHandledRef.current = false;
        setIsProtocolMode(true);
        setPhase(BreathingPhase.Inhale);
        phaseRef.current = BreathingPhase.Inhale;
        setProtocolState({
          currentRound: 1,
          currentBreathIndex: 0,
          phase: ProtocolPhase.PowerBreathe,
          retentionTime: 0,
          isUserControlledHold: false
        });
        protocolPhaseStartRef.current = performance.now();
        setInstructionKey('protocol.power_breathe');

        await startSoundscape(activeMode, themeColor);
        playPhaseCue(BreathingPhase.Inhale);
        announcePhase(BreathingPhase.Inhale);
      } else {
        setIsProtocolMode(false);
        const quiet = isResume && selectedDuration !== null &&
          startsQuietly(BREATHING_PATTERNS[activeMode], speedMultiplier, (selectedDuration - sessionSeconds) * 1000);
        const initialPhase = quiet ? BreathingPhase.Idle : BreathingPhase.Inhale;
        setPhase(initialPhase);
        phaseRef.current = initialPhase;
        phaseStartRef.current = startedAt;
        lastPhaseDurationRef.current = 0;
        if (quiet) {
          settleOrb(0);
          setInstruction('');
          setPhaseAnnouncement(null);
        } else {
          playPhaseCue(initialPhase);
          announcePhase(initialPhase);
          setInstructionKey('instruction.inhale_slowly');
        }
        await startSoundscape(activeMode, themeColor);
      }

      if (isIOS && soundStatus !== 'confirmed') {
        setSoundHintVisible(true);
        setSoundHintMounted(true);
        if (soundHintTimeoutRef.current) window.clearTimeout(soundHintTimeoutRef.current);
        soundHintTimeoutRef.current = window.setTimeout(() => setSoundHintVisible(false), 4200);
      }
    } else {
      pauseSession(audio);
    }
  }, [
    isRunning,
    activeMode,
    pauseSession,
    setIsRunning,
    getAudioService,
    isIOS,
    onEvent,
    paceBarVisible,
    phase,
    revealPaceBar,
    revealPauseHint,
    selectedDuration,
    sessionId,
    sessionSeconds,
    setInstructionKey,
    soundStatus,
    speedMultiplier,
    startSoundscape,
    playPhaseCue,
    announcePhase,
    settleNativeLaunch,
    themeColor,
    settleOrb,
  ]);

  const handleStop = () => {
    const audio = getAudioService();
    setIsRunning(false);
    clearPaceBarHideTimer();
    setSessionProgress(0);
    setIsProtocolMode(false);
    setPhase(BreathingPhase.Idle);
    phaseRef.current = BreathingPhase.Idle;
    setProtocolState({
      currentRound: 1,
      currentBreathIndex: 0,
      phase: ProtocolPhase.Idle,
      retentionTime: 0,
      isUserControlledHold: false
    });
    setInstructionKey('session.ready_to_start');
    endSession('mode_switched', sessionSeconds, true);
    settleOrb(0);
    audio.stopDrone();
    audio.stopPinkNoise();
    audio.stopBinaural();
  };

  const toggleMute = () => {
    setMuted((current) => !current);
  };

  const lastPhaseDurationRef = useRef(0);

  const paceHapticLastPosRef = useRef<number>(multiplierToSlider(DEFAULT_SPEED_MULTIPLIER));
  const paceHapticLastTimeRef = useRef<number>(0);

  const handlePaceSliderChange = useCallback(
    (newMultiplier: number) => {
      setSpeedMultiplier(newMultiplier);
      const pos = multiplierToSlider(newMultiplier);
      const now = performance.now();
      if (
        Math.abs(pos - paceHapticLastPosRef.current) >= SLIDER_STEP &&
        now - paceHapticLastTimeRef.current >= 35
      ) {
        paceHapticLastPosRef.current = pos;
        paceHapticLastTimeRef.current = now;
        if (typeof __DEV__ !== 'undefined' && __DEV__) {
          console.log('[pace_haptic] tick at pos', pos.toFixed(2), 'mult', newMultiplier.toFixed(2));
        }
        onEvent?.('pace_haptic', { value: newMultiplier });
        if (!isNativeApp) {
          navigator.vibrate?.(5);
        }
      }
    },
    [isNativeApp, onEvent],
  );

  const animate = useCallback((time: number) => {
    if (!isRunning) return;

    const now = Date.now();
    const clock = syncSessionClock(now);
    if (!clock || clock.complete) return;
    getAudioService().updateSpatial(time);

    const frame = breathingFrame(BREATHING_PATTERNS[activeMode], speedMultiplier,
      phaseRef.current, phaseStartRef.current, now, clock.deadlineMs);
    const currentPhase = frame.phase;
    phaseStartRef.current = frame.startMs;
    phaseRef.current = currentPhase;
    scaleRef.current = frame.scale;
    visualizerRef.current?.setFrame(
      frame.scale,
      typeof selectedDuration === 'number' ? clock.progress : null,
    );

    if (frame.changed) {
      setPhase(currentPhase);
      if (currentPhase === BreathingPhase.Inhale2) {
        setInstructionKey('instruction.inhale_again');
      } else if (currentPhase === BreathingPhase.Inhale) {
        setInstructionKey('instruction.inhale');
      } else if (currentPhase === BreathingPhase.Exhale) {
        setInstructionKey('instruction.exhale');
      } else {
        setInstruction('');
      }
      if (currentPhase === BreathingPhase.Idle) {
        setPhaseAnnouncement(null);
      } else {
        announcePhase(currentPhase);
        playPhaseCue(currentPhase);
      }
    }

    lastPhaseDurationRef.current = frame.durationMs;

    requestRef.current = requestAnimationFrame(animate);
  }, [activeMode, announcePhase, getAudioService, isRunning, playPhaseCue, selectedDuration, setInstructionKey, speedMultiplier, syncSessionClock]);

  const animateProtocol = useCallback((time: number) => {
    if (!isRunning || !isProtocolMode || protocolCompletionHandledRef.current) return;

    syncSessionClock();

    const audio = getAudioService();
    audio.updateSpatial(time);

    const protocol = WIM_HOF_PROTOCOL;
    const { inhale, exhale } = protocol.powerBreathTiming;
    const inhaleDur = inhale * speedMultiplier * 1000;
    const exhaleDur = exhale * speedMultiplier * 1000;
    const breathCycleDur = inhaleDur + exhaleDur;
    const recoveryInhaleDur = protocol.recoveryTiming.inhale * speedMultiplier * 1000;
    const recoveryHoldDur = protocol.recoveryTiming.hold * speedMultiplier * 1000;

    const timeSincePhaseStart = time - protocolPhaseStartRef.current;

    // Resolve completion from the latest committed protocol snapshot before
    // enqueueing the visual state update. This keeps endSession, the native
    // session_end bridge event, and stats commit exactly once even if a
    // batched state updater is evaluated more than once in development.
    const protocolCompletes =
      protocolStateRef.current.phase === ProtocolPhase.RecoveryHold &&
      protocolStateRef.current.currentRound >= protocol.rounds &&
      timeSincePhaseStart >= recoveryHoldDur;
    if (protocolCompletes) {
      protocolCompletionHandledRef.current = true;
      const completedSeconds = Math.max(
        sessionSecondsRef.current,
        sessionClockStartRef.current > 0
          ? Math.floor((Date.now() - sessionClockStartRef.current) / 1000)
          : sessionSecondsRef.current,
      );
      endSession('completed', completedSeconds, true);
      setIsRunning(false);
      setSessionProgress(0);
      setInstructionKey('protocol.complete');
      settleOrb(0.5);
      audio.stopDrone();
      audio.stopBinaural();
    }

    setProtocolState(prev => {
      let next = { ...prev };

      if (prev.phase === ProtocolPhase.PowerBreathe) {
        const breathIndex = Math.floor(timeSincePhaseStart / breathCycleDur);
        const withinBreathTime = timeSincePhaseStart % breathCycleDur;

        if (breathIndex >= protocol.powerBreathCount) {
          next.phase = ProtocolPhase.RetentionHold;
          const retentionStart = protocolPhaseStartRef.current + protocol.powerBreathCount * breathCycleDur;
          next.retentionTime = Math.max(0, Math.floor((time - retentionStart) / 1000));
          next.isUserControlledHold = true;
          retentionStartRef.current = retentionStart;
          protocolPhaseStartRef.current = retentionStart;
          setInstructionKey('instruction.hold_your_breath');
          playPhaseCue(BreathingPhase.HoldOut);
          announcePhase(BreathingPhase.HoldOut);
          scaleRef.current = 0;
          visualizerRef.current?.setFrame(0, typeof selectedDuration === 'number' ? sessionProgressRef.current : null);
        } else {
          next.currentBreathIndex = breathIndex + 1;

          if (withinBreathTime < inhaleDur) {
            const progress = withinBreathTime / inhaleDur;
            scaleRef.current = progress;
            visualizerRef.current?.setFrame(progress, typeof selectedDuration === 'number' ? sessionProgressRef.current : null);
          } else {
            const progress = (withinBreathTime - inhaleDur) / exhaleDur;
            const nextScale = 1 - progress;
            scaleRef.current = nextScale;
            visualizerRef.current?.setFrame(nextScale, typeof selectedDuration === 'number' ? sessionProgressRef.current : null);
          }
        }
      }
      else if (prev.phase === ProtocolPhase.RetentionHold) {
        const holdSeconds = Math.floor((time - retentionStartRef.current) / 1000);
        next.retentionTime = holdSeconds;

        const mins = Math.floor(holdSeconds / 60);
        const secs = holdSeconds % 60;
        setInstruction(`${mins}:${String(secs).padStart(2, '0')}`);

        if (holdSeconds >= protocol.retentionHoldMax) {
          next.phase = ProtocolPhase.RecoveryInhale;
          protocolPhaseStartRef.current = retentionStartRef.current + protocol.retentionHoldMax * 1000;
          setInstructionKey('instruction.deep_breath_in');
          playPhaseCue(BreathingPhase.Inhale);
          announcePhase(BreathingPhase.Inhale);
        }
      }
      else if (prev.phase === ProtocolPhase.RecoveryInhale) {
        const progress = Math.min(timeSincePhaseStart / recoveryInhaleDur, 1);
        scaleRef.current = progress;
        visualizerRef.current?.setFrame(progress, typeof selectedDuration === 'number' ? sessionProgressRef.current : null);

        if (timeSincePhaseStart >= recoveryInhaleDur) {
          next.phase = ProtocolPhase.RecoveryHold;
          protocolPhaseStartRef.current += recoveryInhaleDur;
          setInstructionKey('instruction.hold');
          playPhaseCue(BreathingPhase.HoldIn);
          announcePhase(BreathingPhase.HoldIn);
        }
      }
      else if (prev.phase === ProtocolPhase.RecoveryHold) {
        scaleRef.current = 1;
        visualizerRef.current?.setFrame(1, typeof selectedDuration === 'number' ? sessionProgressRef.current : null);
        const holdProgress = timeSincePhaseStart / recoveryHoldDur;

        if (timeSincePhaseStart >= recoveryHoldDur) {
          if (prev.currentRound < protocol.rounds) {
            next.currentRound = prev.currentRound + 1;
            next.currentBreathIndex = 0;
            next.phase = ProtocolPhase.RoundComplete;
            protocolPhaseStartRef.current += recoveryHoldDur;
            setInstructionKey('protocol.round_complete', { round: prev.currentRound });
            settleOrb(0.5);
          } else {
            next.phase = ProtocolPhase.ProtocolComplete;
          }
        }
      }
      else if (prev.phase === ProtocolPhase.RoundComplete) {
        if (timeSincePhaseStart >= protocol.roundRestDuration * 1000) {
          next.phase = ProtocolPhase.PowerBreathe;
          protocolPhaseStartRef.current += protocol.roundRestDuration * 1000;
          setInstruction('');
          playPhaseCue(BreathingPhase.Inhale);
          announcePhase(BreathingPhase.Inhale);
        }
      }

      let nextVisualPhase = phase;
      if (next.phase === ProtocolPhase.PowerBreathe) {
        const { inhale } = protocol.powerBreathTiming;
        const inhaleDur = inhale * speedMultiplier * 1000;
        const breathCycleDur = (inhale * speedMultiplier * 1000) + (protocol.powerBreathTiming.exhale * speedMultiplier * 1000);
        const withinBreathTime = (time - protocolPhaseStartRef.current) % breathCycleDur;

        if (withinBreathTime < inhaleDur) nextVisualPhase = BreathingPhase.Inhale;
        else nextVisualPhase = BreathingPhase.Exhale;
      }
      else if (next.phase === ProtocolPhase.RetentionHold) {
        nextVisualPhase = BreathingPhase.HoldOut;
      }
      else if (next.phase === ProtocolPhase.RecoveryInhale) {
        nextVisualPhase = BreathingPhase.Inhale;
      }
      else if (next.phase === ProtocolPhase.RecoveryHold) {
        nextVisualPhase = BreathingPhase.HoldIn;
      }

      if (nextVisualPhase !== phaseRef.current) {
        setPhase(nextVisualPhase);
        phaseRef.current = nextVisualPhase;
        announcePhase(nextVisualPhase);
      }

      return next;
    });

    if (!protocolCompletionHandledRef.current) {
      requestRef.current = requestAnimationFrame(animateProtocol);
    }
  }, [announcePhase, endSession, getAudioService, isProtocolMode, isRunning, phase, playPhaseCue, selectedDuration, setInstructionKey, speedMultiplier, syncSessionClock, settleOrb]);

  const handleEndHold = useCallback(() => {
    if (!isProtocolMode || protocolState.phase !== ProtocolPhase.RetentionHold) return;

    setProtocolState(prev => ({
      ...prev,
      phase: ProtocolPhase.RecoveryInhale,
      isUserControlledHold: false
    }));
    protocolPhaseStartRef.current = performance.now();
    phaseRef.current = BreathingPhase.Inhale;
    setPhase(BreathingPhase.Inhale);
    setInstructionKey('instruction.deep_breath_in');
    announcePhase(BreathingPhase.Inhale);
    playPhaseCue(BreathingPhase.Inhale);
  }, [announcePhase, isProtocolMode, protocolState.phase, playPhaseCue, setInstructionKey]);

  useEffect(() => {
    if (isRunning) {
      if (isProtocolMode) {
        requestRef.current = requestAnimationFrame(animateProtocol);
      } else {
        requestRef.current = requestAnimationFrame(animate);
      }
    } else {
      if (requestRef.current) cancelAnimationFrame(requestRef.current);
    }
    return () => {
      if (requestRef.current) cancelAnimationFrame(requestRef.current);
    };
  }, [isRunning, animate, animateProtocol, isProtocolMode]);

  useEffect(() => {
    if (!isRunning || isProtocolMode || phase === BreathingPhase.Idle) return;
    const prevDur = lastPhaseDurationRef.current;
    if (prevDur <= 0) return;
    const now = Date.now();
    const newDur = phaseDurationMs(phase, BREATHING_PATTERNS[activeMode], speedMultiplier);
    if (prevDur === newDur) return;
    phaseStartRef.current = remapPhaseStartMs(now, phaseStartRef.current, prevDur, speedMultiplier, phase, BREATHING_PATTERNS[activeMode]);
    lastPhaseDurationRef.current = newDur;
  }, [activeMode, isProtocolMode, isRunning, phase, speedMultiplier]);

  useEffect(() => {
    let interval: ReturnType<typeof setInterval>;
    if (isRunning) {
      interval = setInterval(() => {
        syncSessionClock();
      }, 1000);
    }
    return () => clearInterval(interval);
  }, [isRunning, syncSessionClock]);

  useEffect(() => {
    if (protocolCompletionHandledRef.current && isProtocolMode) return;
    if (typeof selectedDuration === 'number' && isRunning && sessionSeconds >= selectedDuration) {
      const audio = getAudioService();
      setIsRunning(false);
      setSessionProgress(0);
      setPhase(BreathingPhase.Idle);
      // Native app shows its own summary card — suppress the webview overlay text.
      if (!isNativeApp) setInstructionKey('session.complete');
      endSession('completed', selectedDuration, true);
      settleOrb(0);
      audio.stopDrone();
      audio.stopPinkNoise();
      audio.stopBinaural();
    }
  }, [selectedDuration, isRunning, isProtocolMode, sessionSeconds, getAudioService, setInstructionKey, endSession, isNativeApp, settleOrb]);

  useEffect(() => {
    if (!isRunning) {
      setThemeColor(BREATHING_PATTERNS[activeMode].color);
    }
  }, [activeMode, isRunning]);

  useEffect(() => {
    if (!immersive || typeof document === 'undefined') return;
    const body = document.body;
    if (isRunning) {
      body.dataset.resonanceImmersive = 'true';
      document.documentElement.style.setProperty('--immersive-color', toRgba(themeColor, 0.3));
    } else {
      delete body.dataset.resonanceImmersive;
      document.documentElement.style.removeProperty('--immersive-color');
    }
    return () => {
      delete body.dataset.resonanceImmersive;
      document.documentElement.style.removeProperty('--immersive-color');
    };
  }, [immersive, isRunning, themeColor]);

  useEffect(() => {
    onEvent?.('page_viewed_breathing', { mode: activeMode });
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const phaseLabel = t(phasePhraseKey(phase));
  const instructionText = typeof instruction === 'string' ? instruction : t(instruction.key, instruction.vars);

  const renderStats = () => {
    const p = BREATHING_PATTERNS[activeMode];
    const isRelax = activeMode === ModeName.Relax;
    const isWimHof = activeMode === ModeName.WimHof;
    const phaseDuration = (seconds: number) =>
      t('ui.duration_sec', { n: formatDecimal(seconds * speedMultiplier) });

    if (isWimHof) {
      return (
        <div className="space-y-3 p-4 text-xs text-muted-foreground">
          <div className="grid grid-cols-3 gap-2 text-center divide-x divide-border/60">
            <div>
              <span className="block font-bold text-card-foreground">{WIM_HOF_PROTOCOL.rounds}</span>
              <span className="text-[10px] uppercase tracking-wide">{t('ui.rounds')}</span>
            </div>
            <div>
              <span className="block font-bold text-card-foreground">{WIM_HOF_PROTOCOL.powerBreathCount}</span>
              <span className="text-[10px] uppercase tracking-wide">{t('ui.breaths')}</span>
            </div>
            <div>
              <span className="block font-bold text-card-foreground">~{t('ui.duration_min', { n: 15 })}</span>
              <span className="text-[10px] uppercase tracking-wide">{t('ui.duration')}</span>
            </div>
          </div>
          <div className="border-t border-border/60 pt-2 space-y-1">
            <div className="flex items-center gap-2">
              <Activity size={12} className="text-primary" />
              <span className="font-semibold text-card-foreground">{t('ui.beta_waves', { n: 15 })}</span>
              <span className="ml-auto text-muted-foreground">{t('ui.alertness')}</span>
            </div>
            <div className="flex items-center gap-2">
              <Waves size={12} className="text-primary" />
              <span className="font-medium text-card-foreground">{t('ui.drone_synth')}</span>
              <span className="ml-auto text-muted-foreground">{t('ui.audio_8d')}</span>
            </div>
          </div>
        </div>
      );
    }

    const waveType = isRelax ? t('ui.delta_waves', { n: 2 }) : t('ui.alpha_waves');
    const waveDesc = t(isRelax ? 'ui.deep_sleep' : 'ui.flow_state');
    const hasRain = isRelax || activeMode === ModeName.Coherent;
    const ambienceType = t(hasRain ? 'ui.pink_noise_rain' : 'ui.drone_synth');

    return (
      <div className="space-y-3 p-4 text-xs text-muted-foreground">
        <div className="phase-durations grid gap-2 text-center divide-x divide-border/60">
          <div>
            <span className="block font-bold text-card-foreground">{phaseDuration(p.inhale)}</span>
            <span className="text-[10px] uppercase tracking-wide">{t('phase.inhale')}</span>
          </div>
          {p.holdIn > 0 && (
            <div>
              <span className="block font-bold text-card-foreground">{phaseDuration(p.holdIn)}</span>
              <span className="text-[10px] uppercase tracking-wide">{t('phase.hold')}</span>
            </div>
          )}
          <div>
            <span className="block font-bold text-card-foreground">{phaseDuration(p.exhale)}</span>
            <span className="text-[10px] uppercase tracking-wide">{t('phase.exhale')}</span>
          </div>
          {p.holdOut > 0 && (
            <div>
              <span className="block font-bold text-card-foreground">{phaseDuration(p.holdOut)}</span>
              <span className="text-[10px] uppercase tracking-wide">{t('phase.hold')}</span>
            </div>
          )}
        </div>

        <div className="border-t border-border/60 pt-2 space-y-1">
          <div className="flex items-center gap-2">
            <Activity size={12} className="text-primary" />
            <span className="font-semibold text-card-foreground">{waveType}</span>
            <span className="ml-auto text-muted-foreground">{waveDesc}</span>
          </div>
          <div className="flex items-center gap-2">
            {hasRain ? <Wind size={12} className="text-primary" /> : <Waves size={12} className="text-primary" />}
            <span className="font-medium text-card-foreground">{ambienceType}</span>
            <span className="ml-auto text-muted-foreground">{t('ui.audio_8d')}</span>
          </div>
        </div>
      </div>
    )
  }

  if (!mounted) return null;

  const winterBlueBase = '#0c1929';
  const winterBlueActive = '#0f1f33';

  const getBackgroundColor = () => {
    if (backgroundVariant === 'winter-blue') {
      return isRunning ? winterBlueActive : winterBlueBase;
    }
    return isRunning ? `${themeColor}1a` : undefined;
  };

  const paceBarIsVisible = isRunning && paceBarVisible;

  const particleBackgroundNode = (
    <ParticleBackground
      phase={phase}
      color={themeColor}
      mode={activeMode}
      volumeRef={scaleRef}
      orbRef={orbBallRef}
      orbSpringStateRef={orbSpringStateRef}
      rippleRef={orbRippleRef}
      nativeLaunchStage={isNativeApp ? nativeLaunchStage : undefined}
      nativeLaunchT0={isNativeApp ? nativeLaunchT0 : null}
      reduceMotion={prefersReducedMotion}
    />
  );

  const settingsButtonNode = (
    <button
      ref={settingsTriggerRef}
      onClick={(event) => {
        settleNativeLaunch();
        settingsPreviouslyFocusedRef.current = event.currentTarget;
        setControlsOpen(true);
      }}
      type="button"
      tabIndex={isRunning ? -1 : 0}
      className="settings-trigger inline-flex items-center justify-center rounded-full p-3 backdrop-blur"
      style={{ minWidth: metrics.target, minHeight: metrics.target }}
      aria-label={t('ui.settings')}
    >
      <SettingsIcon size={18} />
    </button>
  );

  const visualizerNode = (
    <Visualizer
      ref={visualizerRef}
      dragRef={orbBallRef}
      glowRef={glowRef}
      ringRef={ringLayerRef}
      phase={phase}
      locale={runtimePhrases.locale}
      scale={scale}
      color={themeColor}
      label={
        isProtocolMode && protocolState.phase === ProtocolPhase.PowerBreathe
          ? phaseLabel
          : instructionText || phaseLabel
      }
      instructions={
        isProtocolMode && isRunning && protocolState.phase === ProtocolPhase.PowerBreathe
          ? t('ui.power_breath')
          : ''
      }
      progress={0}
      sessionProgress={sessionId !== null && typeof selectedDuration === 'number' ? sessionProgress : null}
      isRunning={isRunning}
      pauseHintVisible={pauseHintVisible}
      reduceMotion={prefersReducedMotion}
      isNativeLaunch={isNativeApp}
      statusId="breathing-phase-status"
      onClick={handleTogglePlay}
    />
  );

  const durationControlsNode = (
    <div
      className={`mt-5 flex items-center gap-1.5 transition-all duration-700 ease-out ${
        isRunning ? 'pointer-events-none translate-y-2 opacity-0' : 'translate-y-0 opacity-100'
      }`}
      aria-hidden={isRunning}
      data-duration-controls
    >
      {durationOptions.filter(o => o.value !== null).map((option) => {
        const isSelected = selectedDuration === option.value;
        return (
          <button
            key={option.value ?? 'open'}
            onClick={() => handleDurationSelect(option.value)}
            type="button"
            tabIndex={isRunning ? -1 : 0}
            aria-pressed={isSelected}
            aria-label={t('ui.session_duration_aria', { label: option.label })}
            style={{ minWidth: metrics.target, minHeight: metrics.target }}
            className={`rounded-full px-3 py-1 text-xs font-medium transition-all ${
              isSelected
                ? 'bg-card/80 text-card-foreground shadow-sm backdrop-blur'
                : 'text-muted-foreground hover:text-card-foreground'
            }`}
          >
            {option.label}
          </button>
        );
      })}
    </div>
  );

  return (
    <div
      className={`relative flex h-full w-full flex-col overflow-hidden ${backgroundVariant === 'winter-blue' ? '' : 'bg-background'} transition-colors duration-1000 ${className}`}
      style={{
        backgroundColor: getBackgroundColor(),
        '--resonance-font-scale': resolvedFontScale,
        ...surfaceVariables(activeTheme),
        ...(isNativeApp ? { '--launch-pace': LAUNCH_PACE } : {}),
      } as React.CSSProperties}
      data-runtime-locale={runtimePhrases.locale}
      data-runtime-fallback-count={0}
      lang={code}
      dir={direction}
      data-reduced-motion={prefersReducedMotion ? 'true' : 'false'}
      data-large-text={resolvedFontScale > 1 ? 'true' : undefined}
      data-native-launch={isNativeApp ? nativeLaunchStage : undefined}
      data-native-theme={isNativeApp ? activeTheme : undefined}
      onAnimationEnd={isNativeApp ? handleRootAnimationEnd : undefined}
    >

      <div
        ref={settingsBackgroundRef}
        data-settings-background
        className="flex h-full w-full flex-col"
      >
      <div
        id="breathing-phase-status"
        role="status"
        aria-live="polite"
        aria-atomic="true"
        data-phase-announcement
        style={{
          position: 'absolute',
          width: 1,
          height: 1,
          padding: 0,
          margin: -1,
          overflow: 'hidden',
          clip: 'rect(0, 0, 0, 0)',
          whiteSpace: 'nowrap',
          border: 0,
        }}
      >
        <span key={phaseAnnouncementSequence}>{phaseAnnouncement ? t(phaseAnnouncement) : ''}</span>
      </div>

      {snowMode ? (
        <SnowBackground
          tone={activeTheme}
          speedMultiplier={speedMultiplier}
          phase={phase}
        />
      ) : (
        particleBackgroundNode
      )}

      <header
        className={`fixed inset-x-0 top-0 z-30 flex items-center justify-end gap-2 p-6 transition-all duration-700 ease-out ${
          isRunning ? 'pointer-events-none -translate-y-2 opacity-0' : 'translate-y-0 opacity-100'
        }`}
        aria-hidden={isRunning ? true : undefined}
        style={{
          paddingTop: safeAreaInsets.top + metrics.gutter,
          paddingRight: safeAreaInsets.right + metrics.gutter,
          paddingLeft: safeAreaInsets.left + metrics.gutter,
        }}
      >
          {isNativeApp ? (
            <div data-launch-chrome="top" className="inline-flex">
              {settingsButtonNode}
            </div>
          ) : (
            settingsButtonNode
          )}
        </header>

      <main
        className={`relative z-10 flex flex-1 flex-col items-center justify-center sm:pb-0 ${noMobileBottomPad ? 'pb-24' : 'pb-44'}`}
        style={{
          touchAction: 'none',
          paddingBottom: isNativeApp ? safeAreaInsets.bottom + metrics.handleHeight + metrics.target : undefined,
        }}
      >
        {isProtocolMode && isRunning && (
          <div className="absolute top-8 left-0 right-0 z-20 flex flex-col items-center gap-2">
            <div className="rounded-full bg-card/80 px-4 py-2 text-sm font-medium text-card-foreground backdrop-blur">
              {t('ui.round_of', { current: protocolState.currentRound, total: WIM_HOF_PROTOCOL.rounds })}
            </div>
            {protocolState.phase === ProtocolPhase.PowerBreathe && (
              <div className="text-xs text-muted-foreground">
                {t('ui.breath_of', { current: protocolState.currentBreathIndex, total: WIM_HOF_PROTOCOL.powerBreathCount })}
              </div>
            )}
          </div>
        )}

        {isNativeApp ? (
          <div className="relative z-10 flex items-center justify-center">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute left-1/2 top-1/2 z-0 -translate-x-1/2 -translate-y-1/2"
              style={{
                width: 'min(200vw, 115vh)',
                height: 'min(200vw, 115vh)',
              }}
            >
              <div
                data-launch-atmosphere
                className="h-full w-full rounded-full"
                style={{
                  background:
                    activeTheme === 'dark'
                      ? `radial-gradient(circle at center, ${toRgba(themeColor, 0.16)} 0%, ${toRgba(themeColor, 0.13)} 14%, ${toRgba(themeColor, 0.09)} 28%, ${toRgba(themeColor, 0.055)} 42%, ${toRgba(themeColor, 0.028)} 56%, ${toRgba(themeColor, 0.01)} 70%, transparent 84%)`
                      : `radial-gradient(circle at center, ${toRgba(themeColor, 0.09)} 0%, ${toRgba(themeColor, 0.075)} 14%, ${toRgba(themeColor, 0.052)} 28%, ${toRgba(themeColor, 0.032)} 42%, ${toRgba(themeColor, 0.016)} 56%, ${toRgba(themeColor, 0.006)} 70%, transparent 84%)`,
                }}
              />
            </div>
            {visualizerNode}
          </div>
        ) : (
          visualizerNode
        )}

        {/* Duration chips — fade out on session start. Stays mounted so the
            layout doesn't reflow and shift the visualizer mid-transition. */}
        {isNativeApp ? (
          <div data-launch-chrome="durations">
            {durationControlsNode}
          </div>
        ) : (
          durationControlsNode
        )}

        {isProtocolMode && protocolState.phase === ProtocolPhase.RetentionHold && protocolState.retentionTime >= WIM_HOF_PROTOCOL.retentionHoldMin && (
          <button
            onClick={handleEndHold}
            type="button"
            className="mt-6 rounded-full bg-card/90 px-6 py-3 text-sm font-semibold text-card-foreground shadow-lg backdrop-blur transition-all hover:bg-card hover:scale-105 active:scale-95"
            style={{ borderColor: themeColor, borderWidth: 2, minHeight: metrics.target }}
          >
            {t('ui.end_hold_recovery')}
          </button>
        )}
      </main>

      {soundHintMounted && !isNativeApp && (
        <div
          className="pointer-events-none fixed bottom-6 left-0 right-0 z-30 flex justify-center px-4 transition-all duration-500 ease-out"
          style={{
            bottom: safeAreaInsets.bottom + 24,
            paddingRight: safeAreaInsets.right + 16,
            paddingLeft: safeAreaInsets.left + 16,
          }}
        >
          <div
            className={`pointer-events-auto max-w-md rounded-2xl bg-card/90 px-4 py-3 text-sm text-card-foreground shadow-lg backdrop-blur supports-[backdrop-filter]:bg-card/70 transition-all duration-500 ease-out ${soundHintVisible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-2'
              }`}
          >
            <div className="flex items-center gap-2">
              <Volume2 size={18} className="shrink-0" style={{ color: themeColor }} />
              <span>{t('ui.sound_hint_no_audio')}</span>
            </div>
          </div>
        </div>
      )}

      {isRunning && (
        <div
          data-pace-bar
          aria-hidden={!paceBarIsVisible}
          className={`pace-bar fixed inset-x-0 bottom-0 z-40 flex justify-center px-12 ${
            paceBarIsVisible
              ? 'pointer-events-auto translate-y-0 opacity-100'
              : 'pointer-events-none translate-y-full opacity-0'
          }`}
          style={{ paddingBottom: safeAreaInsets.bottom + 14 }}
        >
          <div className={`${paceBarIsVisible ? 'pointer-events-auto' : 'pointer-events-none'} w-full max-w-[12rem]`}>
            <PaceSlider
              t={t}
              formatDecimal={formatDecimal}
              value={speedMultiplier}
              onChange={handlePaceSliderChange}
              accent={themeColor}
              visible={paceBarIsVisible}
              onInteract={handlePaceBarInteraction}
              minimal
            />
          </div>
        </div>
      )}

      </div>

      {controlsOpen && (
        <div
          ref={settingsDialogRef}
          role="dialog"
          aria-modal="true"
          aria-labelledby="breathing-settings-title"
          tabIndex={-1}
          data-settings-dialog
          className="fixed inset-0 z-50 flex flex-col overflow-hidden bg-background text-foreground"
        >
          <div
            data-settings-scroll
            className={`settings-scroll flex-1 min-h-0 overflow-y-auto${isNativeApp ? ' settings-scroll-native' : ''}`}
          >
            <div
              data-settings-header
              className="settings-header sticky top-0 z-20 flex items-center justify-between gap-3"
              style={{
                paddingTop: safeAreaInsets.top + 16,
                paddingBottom: 12,
                paddingLeft: safeAreaInsets.left + metrics.gutter,
                paddingRight: safeAreaInsets.right + metrics.gutter,
              }}
            >
              <h2 id="breathing-settings-title" className="min-w-0 text-xl font-semibold text-card-foreground">{t('ui.settings')}</h2>
              <button
                ref={settingsCloseRef}
                onClick={() => setControlsOpen(false)}
                type="button"
                className="inline-flex shrink-0 items-center justify-center rounded-full p-1.5 text-muted-foreground hover:bg-card hover:text-card-foreground transition-colors"
                style={{ minWidth: metrics.target, minHeight: metrics.target }}
                aria-label={t('ui.close_settings')}
              >
                <X size={20} />
              </button>
              <div
                aria-hidden="true"
                className="settings-header-fade pointer-events-none absolute inset-x-0 top-full"
              />
            </div>
            <div
              className="settings-panels"
              style={{
                paddingTop: 12,
                paddingBottom: safeAreaInsets.bottom + 40,
                paddingLeft: safeAreaInsets.left + metrics.gutter,
                paddingRight: safeAreaInsets.right + metrics.gutter,
              }}
            >
              <div className="flex flex-col gap-4 p-4">
                <div>
                  <p className="text-xs uppercase tracking-[0.35em] text-muted-foreground">{t('ui.session')}</p>
                  <p className="text-3xl font-semibold text-card-foreground tabular-nums">
                    {Math.floor(sessionSeconds / 60)}:{String(sessionSeconds % 60).padStart(2, '0')}
                  </p>
                </div>
                <div className="settings-actions flex flex-wrap gap-2">
                  <button
                    onClick={toggleMute}
                    type="button"
                    aria-pressed={muted}
                    style={{ minHeight: metrics.target }}
                    className="flex flex-1 items-center justify-center px-3 py-2 text-sm font-medium transition"
                  >
                    <Volume2 size={16} aria-hidden />
                    {muted ? t('ui.sound_off') : t('ui.sound_on')}
                  </button>
                  <button
                    onClick={() => setThemeOverride(activeTheme === 'dark' ? 'light' : 'dark')}
                    type="button"
                    aria-pressed={themeOverride !== null}
                    style={{ minHeight: metrics.target }}
                    className="flex flex-1 items-center justify-center px-3 py-2 text-sm font-medium transition"
                    aria-label={t('ui.toggle_theme')}
                  >
                    {activeTheme === 'dark' ? <Sun size={16} /> : <Moon size={16} />}
                    {t(activeTheme === 'dark' ? 'ui.light' : 'ui.dark')}
                  </button>
                </div>
                {supportsStudio(activeMode) && (
                  <div role="group" aria-label="Studio" className="space-y-2">
                    <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Studio</p>
                    <div className="settings-actions flex gap-2">
                      {(['melodic', 'ambient'] as const).map(value => (
                        <button key={value} type="button" aria-pressed={soundscape === value}
                          style={{ minHeight: metrics.target }} className="flex-1 px-3 py-2 text-sm font-medium"
                          onClick={() => setSoundscape(value)}>
                          {value === 'ambient' ? 'Drone' : 'Melodic'}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              <div className="space-y-4 p-4">
                <div className="space-y-1">
                  <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">{t('ui.pattern')}</p>
                  <p className="text-base text-card-foreground">{translations.modes[activeMode].description}</p>
                </div>
                <PaceSlider
                  t={t}
                  formatDecimal={formatDecimal}
                  value={speedMultiplier}
                  onChange={handlePaceSliderChange}
                  accent={themeColor}
                />
              </div>

              {localeOverride !== undefined && (
                <div className="space-y-2 p-4">
                  <label htmlFor="breathing-language" className="block text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                    {t('ui.language')}
                  </label>
                  <select
                    id="breathing-language"
                    className="w-full px-3 py-2 text-base text-card-foreground"
                    style={{ minHeight: metrics.target }}
                    value={localeOverride ?? ''}
                    onChange={(event) => {
                      const option = MOBILE_LOCALES.find(({ id }) => id === event.currentTarget.value);
                      onEvent?.('locale_change', { locale: option?.id ?? null });
                    }}
                  >
                    <option value="">{t('ui.use_device_language')}</option>
                    {MOBILE_LOCALES.map(({ id, code: optionLanguage, nativeLabel }) => (
                      <option key={id} lang={optionLanguage} value={id}>{nativeLabel}</option>
                    ))}
                  </select>
                </div>
              )}

              {renderStats()}

              <div className="p-4 text-sm text-muted-foreground">
                <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-card-foreground">{t('ui.safety')}</p>
                <p>
                  {t('ui.safety_disclaimer')}
                </p>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default BreathingExperience;
