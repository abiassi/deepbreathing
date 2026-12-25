'use client';

import React, { useState, useEffect, useLayoutEffect, useRef, useCallback, useMemo } from 'react';
import dynamic from 'next/dynamic';
import { useRouter, usePathname, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { ChevronLeft, ChevronRight, Volume2, VolumeX, Settings as SettingsIcon, LogOut, Sprout } from 'lucide-react';
import { BreathingPhase, ModeName, AIRecommendation, ProtocolPhase, ProtocolState } from './types';
import { BREATHING_PATTERNS, DEFAULT_SPEED_MULTIPLIER, WIM_HOF_PROTOCOL, modeToSlug } from './constants';
import { AudioService, type StudioSoundscape, type GuidePhaseKind } from '@resonance/audio';
import { MAX_SPEED, MIN_SPEED, breathingFrame, phaseDurationMs, remapPhaseStartMs, sessionClock, startsQuietly } from '@resonance/domain';
import Visualizer, { type VisualizerHandle } from './components/Visualizer';
import {
  DEFAULT_VOLUME,
  QuickControlsSheet,
  resolveInitialSoundPreset,
  resolveInitialVolume,
  type SoundPreset,
  type ThemePreference,
} from './components/QuickControlsSheet';
import type { CalibrationResult } from './components/BreathCalibrator';
import { createRuntimePhraseResolver, detectRuntimeLocale, RuntimePhraseKey } from './runtime-phrases';
import { useRuntimePhraseBundle } from './runtime-phrases-provider';
import { LanguageSwitcherInline } from '@/components/language-switcher';
import { localizePathname, stripLocalePrefix } from '@/i18n';
import type { ResonanceRouteClientMessages } from '@/i18n/content/remaining-pages/rw02-route-client/types';
import { PRODUCTION_HOSTNAMES } from '@/lib/analytics/google-analytics';
import {
  AuthenticatedPracticeReceipt,
  trackAccountMenuStatsEntryClick,
} from './authenticated-practice-receipt';
import {
  formatActivePatternTag,
  getStepperModes,
  isTechniqueSpecificPath,
} from './active-pattern-tag';

function trackEvent(name: string, params?: Record<string, string | number | boolean> & { source?: never }) {
  if (typeof window !== 'undefined' && typeof (window as any).gtag === 'function') {
    (window as any).gtag('event', name, params);
  }
}

function getInternalPracticePath(href: string): string | null {
  if (typeof window === 'undefined') return null;

  const destination = new URL(href, window.location.origin);
  if (destination.origin !== window.location.origin) return null;
  if (!/(?:^|\/)breathe\/[^/]+\/?$/.test(destination.pathname)) return null;

  return destination.pathname;
}

function trackPracticeRouteClick(originPath: string, destinationPath: string) {
  if (typeof window === 'undefined') return;
  if (!PRODUCTION_HOSTNAMES.has(window.location.hostname)) return;

  trackEvent('practice_route_click', {
    origin_path: originPath,
    destination_path: destinationPath,
  });
}

// Lazy-load ParticleBackground to reduce initial bundle size
const ParticleBackground = dynamic(
  () => import('./components/ParticleBackground'),
  { ssr: false }
);
const SnowBackground = dynamic(
  () => import('./components/SnowBackground'),
  {
    ssr: false,
    loading: () => <div className="absolute inset-0 z-0" />
  }
);
// Lazy-load — ?debug=audio only; keeps the prod critical-path bundle clean.
const AudioDebugPanel = dynamic(
  () => import('./AudioDebugPanel'),
  { ssr: false }
);
import { useAuth } from '@/components/auth/auth-provider';
import { signOut } from '@/lib/auth-client';
import { useConversionTriggers } from '@/lib/conversion/use-conversion-triggers';
import { SessionCompletePrompt } from '@/components/auth/session-complete-prompt';
import { SignInSheet } from '@/components/auth/sign-in-sheet';
import {
  createWebSessionEvent,
  enqueueWebSessionEvent,
  flushWebSessionOutbox,
} from '@/lib/sync/web-session-events';

const STORAGE_KEYS = {
  STATS: 'resonance_stats',
  SETTINGS: 'resonance_settings',
  THEME: 'resonance_theme',
  SOUND_OK: 'resonance_sound_ok',
  ACTIVE_DAYS: 'resonance_active_days'
};

interface ResonanceProps {
  apiKey?: string;
  className?: string;
  defaultMode?: ModeName;
  immersive?: boolean;
  snowMode?: boolean;
  forcedTheme?: 'light' | 'dark';
  backgroundVariant?: 'default' | 'winter-blue';
  embedMode?: boolean;
  noMobileBottomPad?: boolean;
  /** Explicit native locale. Legacy proxy pages may omit it and use browser detection. */
  locale?: string;
  localizedRoutePaths?: readonly string[];
  modeDisplayName?: string;
  modeLabelOverride?: string;
  routeClientMessages?: ResonanceRouteClientMessages;
}

const VALID_DURATIONS = [30, 60, 180, 300, 600] as const;
const MAX_DURATION = 10 * 60;
const DEFAULT_DURATION = 60;

function parseAndClampDuration(value: string | null): number | undefined {
  if (!value) return undefined;
  const parsed = parseInt(value, 10);
  if (isNaN(parsed) || parsed <= 0) return undefined;
  return Math.min(parsed, MAX_DURATION);
}

function guidePhaseKind(phase: BreathingPhase): GuidePhaseKind | null {
  switch (phase) {
    case BreathingPhase.Inhale: return 'inhale';
    case BreathingPhase.Inhale2: return 'inhaleTopUp';
    case BreathingPhase.HoldIn: return 'holdIn';
    case BreathingPhase.Exhale: return 'exhale';
    case BreathingPhase.HoldOut: return 'holdOut';
    case BreathingPhase.Idle: return null;
    default: {
      const _exhaustive: never = phase;
      return _exhaustive;
    }
  }
}

function parseBoolParam(value: string | null): boolean | undefined {
  if (value === null) return undefined;
  const v = value.toLowerCase();
  if (v === '1' || v === 'true' || v === 'on' || v === 'yes') return true;
  if (v === '0' || v === 'false' || v === 'off' || v === 'no') return false;
  return undefined;
}

function durationLabel(seconds: number): string {
  return seconds < 60 ? `${seconds}s` : `${seconds / 60} min`;
}

type AuthenticatedReceiptState = {
  mode: ModeName;
  sessionSeconds: number;
  totalMinutes: number;
  sessionsCompleted: number;
};

const toRgba = (hex: string, alpha: number) => {
  const sanitized = hex.replace('#', '');
  const bigint = parseInt(sanitized, 16);
  const r = (bigint >> 16) & 255;
  const g = (bigint >> 8) & 255;
  const b = bigint & 255;
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
};

const useIsomorphicLayoutEffect =
  typeof window !== 'undefined' ? useLayoutEffect : useEffect;

type DurationChipMetric = {
  left: number;
  width: number;
};

type DurationMetrics = {
  chromeX: number;
  expandedTrackWidth: number;
  summaryWidth: number;
  chips: Record<number, DurationChipMetric>;
};



const Resonance: React.FC<ResonanceProps> = ({ apiKey, className = '', defaultMode, immersive, snowMode = false, forcedTheme, backgroundVariant = 'default', embedMode = false, noMobileBottomPad = false, locale, localizedRoutePaths, modeDisplayName, modeLabelOverride, routeClientMessages }) => {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const localizedRoutePathSet = useMemo(
    () => new Set(localizedRoutePaths ?? []),
    [localizedRoutePaths]
  );
  const resolveClientHref = useCallback((path: string) => {
    const englishPath = stripLocalePrefix(path);
    const queryIndex = englishPath.search(/[?#]/);
    const routePath = queryIndex === -1 ? englishPath : englishPath.slice(0, queryIndex);
    return locale && localizedRoutePathSet.has(routePath)
      ? localizePathname(englishPath, locale)
      : englishPath;
  }, [locale, localizedRoutePathSet]);

  // Parse duration from URL params client-side (keeps page static)
  const durationFromUrl = useMemo(
    () => parseAndClampDuration(searchParams.get('duration')),
    [searchParams]
  );
  // v2 audio toggles — also URL-driven so embeds + share links work.
  const binauralFromUrl = useMemo(
    () => parseBoolParam(searchParams.get('binaural')),
    [searchParams]
  );
  const eyesClosedFromUrl = useMemo(
    () => parseBoolParam(searchParams.get('eyesClosed')),
    [searchParams]
  );
  const requestedSound = searchParams.get('sound');
  const soundGuideEnabled = requestedSound !== 'classic';
  const soundGuideBed = useMemo(
    () => parseBoolParam(searchParams.get('bed')) ?? true,
    [searchParams]
  );
  const authenticatedReceiptPreview =
    process.env.NODE_ENV !== 'production' && searchParams.get('practiceui') === 'receipt';
  // Diagnostic audio panel gate. URL-only so it can run against deployed
  // previews; never shipped to ordinary users. Also flips __RESONANCE_DEBUG
  // so AudioService.log() starts emitting context-lifecycle traces.
  const audioDebugEnabled = useMemo(
    () => searchParams.get('debug') === 'audio',
    [searchParams]
  );

  const initialMode = defaultMode ?? ModeName.Box;
  const [selectedDuration, setSelectedDuration] = useState<number | null>(() => durationFromUrl ?? DEFAULT_DURATION);
  const [activeMode, setActiveMode] = useState<ModeName>(initialMode);
  const [speedMultiplier, setSpeedMultiplier] = useState(DEFAULT_SPEED_MULTIPLIER);
  const [themeColor, setThemeColor] = useState(BREATHING_PATTERNS[initialMode].color);
  const [soundscape, setSoundscape] = useState<StudioSoundscape>('melodic');
  const [soundPreset, setSoundPreset] = useState<SoundPreset>(() =>
    resolveInitialSoundPreset(null, binauralFromUrl)
  );
  const [volume, setVolume] = useState<number>(DEFAULT_VOLUME);
  const [eyesClosed, setEyesClosed] = useState<boolean>(() => eyesClosedFromUrl ?? false);
  const [totalMinutes, setTotalMinutes] = useState(0);
  const [sessionsCompleted, setSessionsCompleted] = useState(0);
  const [currentStreak, setCurrentStreak] = useState(0);
  const [lastSessionDate, setLastSessionDate] = useState<string | null>(null);
  // Identity of the in-progress session. Set on first start, kept across
  // pause/resume, cleared on hard-end (complete/mode-switch). committed
  // tracks how many seconds of THIS session have already been credited
  // to totalMinutes — so resume → next pause only commits the new delta.
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [sessionCommittedSeconds, setSessionCommittedSeconds] = useState(0);
  const [themePreference, setThemePreference] = useState<ThemePreference>('system');
  const [systemPrefersDark, setSystemPrefersDark] = useState(false);
  const [themeReady, setThemeReady] = useState(false);
  const isIOS = useMemo(
    () => (typeof navigator !== 'undefined' ? /iP(hone|od|ad)/i.test(navigator.userAgent) : false),
    []
  );

  const { isAuthenticated, user, syncSettings, syncStats, currentStreak: serverStreak } = useAuth();
  const [controlsOpen, setControlsOpen] = useState(false);
  const {
    variant: conversionVariant,
    showSessionPrompt,
    showSettingsNudge,
    onSessionComplete,
    onSettingsChange,
    dismissSession,
    dismissSettings,
    markConverted,
    setShowSessionPrompt,
  } = useConversionTriggers(isAuthenticated, controlsOpen && !embedMode);
  const [showSignInSheet, setShowSignInSheet] = useState(false);
  const [showUserMenu, setShowUserMenu] = useState(false);
  const [authenticatedReceipt, setAuthenticatedReceipt] = useState<AuthenticatedReceiptState | null>(null);
  const [authenticatedReceiptPreviewDismissed, setAuthenticatedReceiptPreviewDismissed] = useState(false);

  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);

    const savedSettings = localStorage.getItem(STORAGE_KEYS.SETTINGS);
    const override = new URLSearchParams(window.location.search).get('soundscape');
    const parsed = savedSettings && JSON.parse(savedSettings);
    // The UI calls the stored 'ambient' soundscape "Drone".
    setSoundscape(override === 'drone' ? 'ambient' : override === 'ambient' || override === 'melodic'
      ? override : parsed?.soundscape === 'ambient' ? 'ambient' : 'melodic');
    if (parsed) {
      if (!defaultMode && parsed.mode) setActiveMode(parsed.mode);
      if (parsed.speed) setSpeedMultiplier(parsed.speed);
      if (!defaultMode && parsed.color) setThemeColor(parsed.color);
      const initialVolume = resolveInitialVolume(parsed);
      const initialPreset =
        initialVolume === 0 && binauralFromUrl !== true
          ? 'off'
          : resolveInitialSoundPreset(parsed, binauralFromUrl);
      const resolvedVolume =
        initialPreset !== 'off' && initialVolume === 0 ? DEFAULT_VOLUME : initialVolume;
      setSoundPreset(initialPreset);
      setVolume(resolvedVolume);
      volumeRef.current = resolvedVolume;
      if (resolvedVolume >= 0.15) {
        lastAudibleVolumeRef.current = resolvedVolume;
      }
      const audio = getAudioService();
      audio.setMasterVolume(resolvedVolume);
      audio.toggleMute(initialPreset === 'off');
      if (eyesClosedFromUrl === undefined && typeof parsed.eyesClosed === 'boolean') {
        setEyesClosed(parsed.eyesClosed);
      }
    } else if (!defaultMode) {
      const hour = new Date().getHours();
      if (hour >= 5 && hour < 11) setThemeColor("#0d9488");
      else if (hour >= 18 || hour < 5) setThemeColor("#ea580c");
    }

    if (defaultMode) {
      setActiveMode(defaultMode);
      setThemeColor(BREATHING_PATTERNS[defaultMode].color);
    }

    const savedStats = localStorage.getItem(STORAGE_KEYS.STATS);
    if (savedStats) {
      const parsed = JSON.parse(savedStats);
      setTotalMinutes(parsed.totalMinutes || 0);
      setSessionsCompleted(parsed.sessionsCompleted || 0);
      setCurrentStreak(parsed.currentStreak || 0);
      setLastSessionDate(parsed.lastSessionDate ?? null);
    }
    presenceTokenRef.current =
      typeof crypto !== "undefined" && "randomUUID" in crypto
        ? crypto.randomUUID()
        : `${Date.now()}-${Math.random().toString(36).slice(2)}`;

    const soundFlag = localStorage.getItem(STORAGE_KEYS.SOUND_OK);
    if (soundFlag === 'true') {
      setSoundStatus('confirmed');
    }

    const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');
    setSystemPrefersDark(mediaQuery.matches);

    const savedTheme = localStorage.getItem(STORAGE_KEYS.THEME);
    if (savedTheme === 'dark' || savedTheme === 'light') {
      setThemePreference(savedTheme);
    } else {
      setThemePreference('system');
    }

    setThemeReady(true);
    // binauralFromUrl/eyesClosedFromUrl intentionally NOT in deps — they're
    // captured at mount, and dedicated effects below handle live URL changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [defaultMode]);

  useEffect(() => {
    setRuntimeLocale(locale ?? detectRuntimeLocale());
  }, [locale]);

  useEffect(() => {
    if (durationFromUrl === undefined) return;
    setSelectedDuration(durationFromUrl);
  }, [durationFromUrl]);

  useEffect(() => {
    if (binauralFromUrl === undefined) return;
    setSoundPreset((prev) => {
      if (binauralFromUrl) return 'deep';
      return prev === 'deep' ? 'ambient' : prev;
    });
  }, [binauralFromUrl]);
  useEffect(() => {
    if (eyesClosedFromUrl === undefined) return;
    setEyesClosed(eyesClosedFromUrl);
  }, [eyesClosedFromUrl]);

  useEffect(() => {
    if (!mounted || durationFromUrl !== undefined) return;
    const savedSettings = localStorage.getItem(STORAGE_KEYS.SETTINGS);
    if (!savedSettings) return;
    try {
      const parsed = JSON.parse(savedSettings);
      if (parsed.duration === null) {
        setSelectedDuration(null);
      } else if (typeof parsed.duration === 'number') {
        setSelectedDuration(Math.min(parsed.duration, MAX_DURATION));
      }
    } catch (_err) {
    }
  }, [mounted, durationFromUrl]);

  const [phase, setPhase] = useState<BreathingPhase>(BreathingPhase.Idle);
  const [isRunning, setIsRunning] = useState(false);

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
  const muted = soundPreset === 'off';
  const activeModeRef = useRef<ModeName>(activeMode);
  const soundPresetRef = useRef<SoundPreset>(soundPreset);
  const lastActiveSoundPresetRef = useRef<Exclude<SoundPreset, 'off'>>(
    soundPreset === 'off' ? 'ambient' : soundPreset
  );
  const volumeRef = useRef<number>(volume);
  const lastAudibleVolumeRef = useRef<number>(DEFAULT_VOLUME);
  const isRunningRef = useRef<boolean>(isRunning);
  activeModeRef.current = activeMode;
  soundPresetRef.current = soundPreset;
  volumeRef.current = volume;
  if (soundPreset !== 'off') {
    lastActiveSoundPresetRef.current = soundPreset;
  }
  if (volume >= 0.15) {
    lastAudibleVolumeRef.current = volume;
  }
  isRunningRef.current = isRunning;
  const [durationExpanded, setDurationExpanded] = useState(false);
  const durationPillRef = useRef<HTMLDivElement | null>(null);
  const durationTrackRef = useRef<HTMLDivElement | null>(null);
  const durationSummaryRef = useRef<HTMLButtonElement | null>(null);
  const durationChipRefs = useRef<Record<number, HTMLButtonElement | null>>({});
  const durationHoverOpenedAtRef = useRef<number>(0);
  const durationCloseTimeoutRef = useRef<number | null>(null);
  const [durationMetrics, setDurationMetrics] = useState<DurationMetrics | null>(null);
  const [dockTransitionsReady, setDockTransitionsReady] = useState(false);
  const modeStepDirectionRef = useRef<-1 | 1>(1);
  const lastPatternTagRef = useRef<string | null>(null);
  const modeLabelExitTimeoutRef = useRef<number | null>(null);
  const [modeLabelState, setModeLabelState] = useState<{
    key: number;
    current: string;
    previous: string | null;
    direction: -1 | 1;
  }>({
    key: 0,
    current: '',
    previous: null,
    direction: 1,
  });

  const clearDurationCloseTimeout = useCallback(() => {
    if (durationCloseTimeoutRef.current !== null) {
      window.clearTimeout(durationCloseTimeoutRef.current);
      durationCloseTimeoutRef.current = null;
    }
  }, []);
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
    visualizerRef.current?.setFrame(next, sessionProgressRef.current);
  }, []);
  const [runtimeLocale, setRuntimeLocale] = useState(() => locale ?? 'en');
  const runtimePhraseBundle = useRuntimePhraseBundle();
  const runtimePhrases = useMemo(
    () => createRuntimePhraseResolver(runtimeLocale, runtimePhraseBundle),
    [runtimeLocale, runtimePhraseBundle],
  );
  const [instruction, setInstruction] = useState(() => runtimePhrases.resolve('session.ready_to_start').text);
  const [runtimeFallbackCount, setRuntimeFallbackCount] = useState(0);
  const [sessionSeconds, setSessionSeconds] = useState(0);
  const [sessionProgress, setSessionProgress] = useState(0);
  // Duration of the just-completed session, frozen at completion. The live
  // `sessionSeconds` is reset to 0 in endSession, but the conversion prompt opens
  // ~1.5s later, so it needs this stable value to show the real session time
  // (the loss_aversion card's "M:SS · just now"; also the control headline).
  const [lastSessionSeconds, setLastSessionSeconds] = useState(0);
  const [aiReasoning, setAiReasoning] = useState<string | null>(null);

  // Per-tab presence token — generated once on mount, no PII.
  const presenceTokenRef = useRef<string | null>(null);

  const audioServiceRef = useRef<AudioService | null>(null);
  const sessionSoundRef = useRef<AudioService['sound']>('classic');
  const soundHintTimeoutRef = useRef<number | null>(null);
  const soundHintUnmountRef = useRef<number | null>(null);
  const lastSafeRuntimeTextRef = useRef<Partial<Record<RuntimePhraseKey, string>>>({
    'session.ready_to_start': runtimePhrases.resolve('session.ready_to_start').text
  });

  const getAudioService = useCallback(() => {
    if (!audioServiceRef.current) {
      const debugEnabled =
        typeof window !== 'undefined' &&
        ((window as any).__RESONANCE_DEBUG === true || audioDebugEnabled);
      audioServiceRef.current = new AudioService({ debug: debugEnabled });
    }
    return audioServiceRef.current;
  }, [audioDebugEnabled]);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    if (audioDebugEnabled) {
      (window as any).__RESONANCE_DEBUG = true;
    }
  }, [audioDebugEnabled]);

  const requestRef = useRef<number | null>(null);
  const scheduledPhaseRef = useRef(BreathingPhase.Idle);
  const phaseStartRef = useRef<number>(0);
  // Mirror sessionSeconds into a ref so the rAF loop can read it without
  // re-creating the animate callback on every tick.
  const sessionSecondsRef = useRef<number>(0);
  const sessionClockStartRef = useRef<number>(0);
  const selectedDurationRef = useRef<number | null>(selectedDuration);
  selectedDurationRef.current = selectedDuration;
  // Guards the signed-out conversion prompt to fire at most once per physical
  // session. endSession can run several times for one session (a manual
  // pause, an iOS background pause, then a timer auto-complete), and each such
  // commit crosses the same >=60s threshold. Without this, onSessionComplete
  // would be called on every commit and double-count conversion_prompt_shown.
  // Reset to false only on a true start (not a pause→resume).
  const sessionPromptFiredRef = useRef<boolean>(false);
  const authenticatedReceiptFiredRef = useRef<boolean>(false);
  // Lets the background/pagehide effect (defined above endSession) call the
  // latest endSession without a TDZ reference in its dependency array.
  const endSessionRef = useRef<
    ((reason: 'paused' | 'completed' | 'mode_switched', seconds: number, hard: boolean) => void) | null
  >(null);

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

  const resolvePhrase = useCallback((key: RuntimePhraseKey, vars?: Record<string, string | number>) => {
    const resolved = runtimePhrases.resolve(key, vars);
    if (resolved.source === 'fallback_en' && runtimePhrases.locale !== 'en') {
      setRuntimeFallbackCount(prev => prev + 1);
      trackEvent('runtime_translation_miss', { key, locale: runtimePhrases.locale });
    }
    return resolved;
  }, [runtimePhrases]);

  const getSafePhrase = useCallback((key: RuntimePhraseKey, vars?: Record<string, string | number>) => {
    const resolved = resolvePhrase(key, vars);
    if (resolved.source === 'fallback_en' && runtimePhrases.locale !== 'en') {
      return lastSafeRuntimeTextRef.current[key] || runtimePhrases.neutral(key);
    }
    lastSafeRuntimeTextRef.current[key] = resolved.text;
    return resolved.text;
  }, [resolvePhrase, runtimePhrases]);

  const durationOptions = useMemo(() => {
    const labelFor = (seconds: number) =>
      seconds < 60
        ? getSafePhrase('ui.duration_sec', { n: seconds })
        : getSafePhrase('ui.duration_min', { n: seconds / 60 });
    return [
      { label: getSafePhrase('ui.open'), value: null as number | null },
      ...VALID_DURATIONS.map((duration) => ({
        label: labelFor(duration),
        value: duration
      }))
    ];
  }, [getSafePhrase]);

  const setInstructionKey = useCallback((key: RuntimePhraseKey, vars?: Record<string, string | number>) => {
    setInstruction(getSafePhrase(key, vars));
  }, [getSafePhrase]);

  useEffect(() => {
    getAudioService().setThemeColor(themeColor);
  }, [getAudioService, themeColor]);

  const studioInitialPreloadDoneRef = useRef(false);

  useEffect(() => {
    const audio = getAudioService();
    audio.setBreathingMode(activeMode);
    if (
      !mounted ||
      requestedSound === 'classic' ||
      requestedSound === 'guide' ||
      soundPreset === 'off' ||
      soundPreset === 'chimes'
    ) {
      return;
    }

    // After first paint has completed, mode switches preload immediately so
    // Start stays instant without delaying initial LCP.
    if (studioInitialPreloadDoneRef.current) {
      void audio.preloadStudio(activeMode, soundscape);
      return;
    }

    let cancelled = false;
    let raf1 = 0;
    let raf2 = 0;
    let idleHandle: number | null = null;
    let timerHandle: ReturnType<typeof setTimeout> | null = null;

    const triggerPreload = () => {
      if (cancelled) return;
      cancelled = true;
      studioInitialPreloadDoneRef.current = true;
      cleanupListeners();
      void audio.preloadStudio(activeMode, soundscape);
    };

    const cleanupListeners = () => {
      window.removeEventListener('pointerdown', triggerPreload);
      window.removeEventListener('keydown', triggerPreload);
    };

    window.addEventListener('pointerdown', triggerPreload, { passive: true, once: true });
    window.addEventListener('keydown', triggerPreload, { passive: true, once: true });

    // Defer initial audio transfer past first paint / LCP so 0 .m4a bytes
    // compete with hero rendering, fonts, or hydration.
    raf1 = window.requestAnimationFrame(() => {
      raf2 = window.requestAnimationFrame(() => {
        if (cancelled) return;
        const win = window as Window & {
          requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number;
          cancelIdleCallback?: (id: number) => void;
        };
        if (typeof win.requestIdleCallback === 'function') {
          idleHandle = win.requestIdleCallback(triggerPreload, { timeout: 1500 });
        } else {
          timerHandle = setTimeout(triggerPreload, 350);
        }
      });
    });

    return () => {
      cancelled = true;
      cleanupListeners();
      window.cancelAnimationFrame(raf1);
      window.cancelAnimationFrame(raf2);
      const win = window as Window & { cancelIdleCallback?: (id: number) => void };
      if (idleHandle !== null && typeof win.cancelIdleCallback === 'function') {
        win.cancelIdleCallback(idleHandle);
      }
      if (timerHandle !== null) clearTimeout(timerHandle);
    };
  }, [getAudioService, activeMode, requestedSound, soundPreset, soundscape, mounted]);

  useEffect(() => () => {
    void audioServiceRef.current?.dispose();
    audioServiceRef.current = null;
  }, []);

  useEffect(() => {
    if (typeof document === 'undefined') return;
    if (typeof window === 'undefined') return;

    const audio = getAudioService();

    const handleBackground = () => {
      if (!isRunning) return;
      scheduledPhaseRef.current = BreathingPhase.Idle;
      setIsRunning(false);
      setInstructionKey('session.paused');
      // Soft-commit the elapsed time. iOS Safari fires visibilitychange/
      // pagehide aggressively (screen dim/lock, Control Center, audio
      // interruption) and throttles background timers, so the auto-complete
      // effect may never reach selectedDuration. Committing here credits the
      // minutes AND, past ~60s, triggers the signed-out sign-up prompt — which
      // it silently never did before. sessionSecondsRef holds the live count
      // (this effect's closure only re-binds on isRunning). hard=false keeps
      // sessionId/committedSeconds so a resume doesn't double-count. Called via
      // endSessionRef because endSession is declared further down the body.
      endSessionRef.current?.('paused', sessionSecondsRef.current, false);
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
  }, [getAudioService, isRunning, setInstructionKey]);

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
    };
  }, []);

  const settingsChangeCountRef = useRef(0);
  useEffect(() => {
    if (!mounted) return;
    localStorage.setItem(STORAGE_KEYS.SETTINGS, JSON.stringify({
      mode: activeMode,
      speed: speedMultiplier,
      color: themeColor,
      duration: selectedDuration,
      soundPreset,
      soundscape,
      volume,
      muted: soundPreset === 'off',
      binauralEnabled: soundPreset === 'deep',
      eyesClosed,
    }));
    settingsChangeCountRef.current++;
    if (settingsChangeCountRef.current > 1) {
      onSettingsChange();
      syncSettings({ mode: activeMode, speed: speedMultiplier, duration: selectedDuration });
    }
  }, [activeMode, speedMultiplier, themeColor, selectedDuration, soundPreset, soundscape, volume, eyesClosed, mounted, onSettingsChange, syncSettings]);

  useEffect(() => {
    if (serverStreak > 0) setCurrentStreak(serverStreak);
  }, [serverStreak]);

  useEffect(() => {
    if (!mounted) return;
    const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');
    const handleChange = (event: MediaQueryListEvent) => setSystemPrefersDark(event.matches);
    mediaQuery.addEventListener('change', handleChange);
    return () => mediaQuery.removeEventListener('change', handleChange);
  }, [mounted]);

  useEffect(() => {
    if (!mounted) return;
    localStorage.setItem(STORAGE_KEYS.STATS, JSON.stringify({
      totalMinutes,
      sessionsCompleted,
      currentStreak,
      lastSessionDate,
    }));
  }, [totalMinutes, sessionsCompleted, currentStreak, lastSessionDate, mounted]);

  useEffect(() => {
    if (!mounted || !themeReady) return;
    if (themePreference === 'system') {
      localStorage.removeItem(STORAGE_KEYS.THEME);
    } else {
      localStorage.setItem(STORAGE_KEYS.THEME, themePreference);
    }
  }, [themePreference, mounted, themeReady]);

  useEffect(() => {
    if (!isRunning || typeof navigator === 'undefined' || typeof navigator.vibrate !== 'function') return;

    switch (phase) {
      case BreathingPhase.Inhale:
      case BreathingPhase.Inhale2:
        navigator.vibrate(100);
        break;
      case BreathingPhase.HoldIn:
      case BreathingPhase.HoldOut:
        navigator.vibrate([50, 100, 50]);
        break;
      case BreathingPhase.Exhale:
        navigator.vibrate(200);
        break;
    }
  }, [phase, isRunning]);

  const activeTheme = forcedTheme ?? (themePreference === 'system'
    ? (systemPrefersDark ? 'dark' : 'light')
    : themePreference);

  useEffect(() => {
    if (!themeReady) return;
    applyThemePreference(activeTheme);
  }, [activeTheme, applyThemePreference, themeReady]);

  const updateDurationParam = useCallback((value: number | null) => {
    const params = new URLSearchParams(searchParams.toString());
    if (value === null) {
      params.delete('duration');
    } else {
      params.set('duration', String(value));
    }
    const queryString = params.toString();
    router.replace(queryString ? `${pathname}?${queryString}` : pathname, { scroll: false });
  }, [pathname, router, searchParams]);

  const handleDurationSelect = useCallback((value: number | null) => {
    setSelectedDuration(value);
    if (!isRunningRef.current) {
      sessionClockStartRef.current = 0;
      setSessionProgress(0);
    }
    updateDurationParam(value);
  }, [updateDurationParam]);

  const startBinauralForActiveMode = useCallback(async (audio: AudioService) => {
    if (activeMode === ModeName.WimHof) {
      await audio.startBinaural(15);
      return;
    }
    const hz = activeMode === ModeName.Relax ? 2 : 10;
    if (soundGuideEnabled) {
      await audio.startBinaural(hz, audio.inKeyBinauralCarrierHz(themeColor));
    } else {
      await audio.startBinaural(hz);
    }
  }, [activeMode, soundGuideEnabled, themeColor]);

  const startAmbientLayers = useCallback(async (audio: AudioService, preset: 'ambient' | 'deep') => {
    const withBinaural = preset === 'deep';
    if (activeMode === ModeName.WimHof) {
      await audio.startDrone(themeColor);
      await audio.startSubBass(themeColor);
      if (withBinaural) {
        await audio.startBinaural(15);
      }
      if (eyesClosed) {
        await audio.startPhaseEnvelope(themeColor);
      }
      return;
    }

    if (audio.sound === 'studio') {
      if (withBinaural) await startBinauralForActiveMode(audio);
      return;
    }
    if (soundGuideEnabled) {
      await audio.startSoundGuide(themeColor);
      if (soundGuideBed) {
        const noiseBed = activeMode === ModeName.Relax || activeMode === ModeName.Coherent;
        if (noiseBed) await audio.startPinkNoise();
        else await audio.startDrone(themeColor);
        if (withBinaural) {
          const hz = activeMode === ModeName.Relax ? 2 : 10;
          await audio.startBinaural(hz, audio.inKeyBinauralCarrierHz(themeColor));
        }
        await audio.startSubBass(themeColor);
      }
      return;
    }

    if (activeMode === ModeName.Relax || activeMode === ModeName.Coherent) {
      await audio.startPinkNoise();
    } else {
      await audio.startDrone(themeColor);
    }
    if (withBinaural) {
      const hz = activeMode === ModeName.Relax ? 2 : 10;
      await audio.startBinaural(hz);
    }
    await audio.startSubBass(themeColor);
    if (eyesClosed) {
      await audio.startPhaseEnvelope(themeColor);
    }
  }, [activeMode, eyesClosed, soundGuideBed, soundGuideEnabled, startBinauralForActiveMode, themeColor]);

  const handleSoundPresetChange = useCallback((nextPreset: SoundPreset, source: 'player_pill' | 'settings_drawer' = 'settings_drawer') => {
    if (nextPreset === soundPreset) return;
    const prevPreset = soundPreset;
    if (nextPreset !== 'off') {
      lastActiveSoundPresetRef.current = nextPreset;
    }
    soundPresetRef.current = nextPreset;
    setSoundPreset(nextPreset);
    trackEvent('sound_preset_selected', {
      preset: nextPreset,
      previous_preset: prevPreset,
      mode: activeMode,
      is_running: isRunning,
    });
    if ((prevPreset === 'off') !== (nextPreset === 'off')) {
      trackEvent('player_mute_toggled', {
        muted: nextPreset === 'off',
        ui_source: source,
        mode: activeMode,
        running: isRunning,
      });
    }

    const audio = getAudioService();
    if (nextPreset !== 'off' && volumeRef.current <= 0) {
      const restoredVolume =
        lastAudibleVolumeRef.current > 0 ? lastAudibleVolumeRef.current : DEFAULT_VOLUME;
      volumeRef.current = restoredVolume;
      setVolume(restoredVolume);
      audio.setMasterVolume(restoredVolume);
    }

    if (!isRunning) {
      audio.toggleMute(nextPreset === 'off');
      return;
    }

    if (nextPreset === 'off') {
      audio.toggleMute(true);
      audio.stopCues();
      audio.stopAmbient();
      return;
    }

    audio.toggleMute(false);

    if (nextPreset === 'chimes') {
      audio.stopAmbient();
      void audio.resume();
      return;
    }

    if (prevPreset === 'deep' && nextPreset === 'ambient') {
      audio.stopBinaural();
      return;
    }

    if (prevPreset === 'ambient' && nextPreset === 'deep') {
      void (async () => {
        const ready = await audio.resume();
        if (!ready || !isRunningRef.current || soundPresetRef.current !== 'deep') return;
        await startBinauralForActiveMode(audio);
      })();
      return;
    }

    void (async () => {
      const ready = await audio.resume();
      if (!ready || !isRunningRef.current || soundPresetRef.current !== nextPreset) return;
      const kind = guidePhaseKind(scheduledPhaseRef.current);
      if (kind && audio.sound === 'studio') {
        audio.playStudioPhase(kind, Math.max(0, (Date.now() - phaseStartRef.current) / 1000));
      }
      await startAmbientLayers(audio, nextPreset);
    })();
  }, [activeMode, getAudioService, isRunning, soundPreset, startAmbientLayers, startBinauralForActiveMode]);

  const handleVolumeChange = useCallback((nextValue: number) => {
    const clamped = Number.isFinite(nextValue)
      ? Math.min(1, Math.max(0, Math.round(nextValue * 100) / 100))
      : DEFAULT_VOLUME;
    volumeRef.current = clamped;
    setVolume(clamped);
    if (clamped >= 0.15) {
      lastAudibleVolumeRef.current = clamped;
    }
    const audio = getAudioService();
    audio.setMasterVolume(clamped);
    if (clamped <= 0) {
      if (soundPresetRef.current !== 'off') {
        handleSoundPresetChange('off', 'settings_drawer');
      }
    } else if (soundPresetRef.current === 'off') {
      handleSoundPresetChange(lastActiveSoundPresetRef.current, 'settings_drawer');
    }
  }, [getAudioService, handleSoundPresetChange]);

  const handleSpeedChange = useCallback((nextSpeed: number) => {
    const clamped = Math.min(
      MAX_SPEED,
      Math.max(MIN_SPEED, Number(nextSpeed) || DEFAULT_SPEED_MULTIPLIER)
    );
    if (isRunning && !isProtocolMode && phase !== BreathingPhase.Idle) {
      const now = Date.now();
      const pattern = BREATHING_PATTERNS[activeMode];
      const prevDurationMs = phaseDurationMs(phase, pattern, speedMultiplier);
      phaseStartRef.current = remapPhaseStartMs(
        now,
        phaseStartRef.current,
        prevDurationMs,
        clamped,
        phase,
        pattern,
      );
    }
    setSpeedMultiplier(clamped);
  }, [activeMode, isProtocolMode, isRunning, phase, speedMultiplier]);

  const handleCalibrateApply = useCallback((result: CalibrationResult) => {
    handleSpeedChange(result.multiplier);
    trackEvent('breath_pace_calibrated', {
      mode: activeMode,
      exhale_seconds: result.exhaleSeconds,
      multiplier: result.multiplier,
    });
  }, [activeMode, handleSpeedChange]);

  useEffect(() => {
    if (!isRunning) return;
    const audio = getAudioService();
    if (eyesClosed && !soundGuideEnabled && (soundPreset === 'ambient' || soundPreset === 'deep')) {
      void audio.startPhaseEnvelope(themeColor);
    } else {
      audio.stopPhaseEnvelope();
    }
  }, [eyesClosed, isRunning, getAudioService, themeColor, soundGuideEnabled, soundPreset]);

  // End the in-progress session. `hard` resets seconds + sessionId so a
  // future togglePlay starts fresh; soft (pause) keeps seconds + id so
  // resume picks up where the user left off, and a later commit only
  // credits the new delta (no double-count).
  const endSession = useCallback(
    (
      reason: 'paused' | 'completed' | 'mode_switched',
      seconds: number,
      hard: boolean
    ) => {
      const delta = seconds - sessionCommittedSeconds;
      let newMinutes = totalMinutes;
      let newSessions = sessionsCompleted;
      if (delta > 0) {
        newMinutes = totalMinutes + Math.floor(delta / 60);
        if (sessionCommittedSeconds === 0) newSessions = sessionsCompleted + 1;
        setTotalMinutes(newMinutes);
        if (newSessions !== sessionsCompleted) setSessionsCompleted(newSessions);
        setSessionCommittedSeconds(seconds);

        // Persist the immutable delta before any network attempt. A pause keeps
        // the same practiceId; a hard end clears it after this commit.
        const practiceId = sessionId ?? crypto.randomUUID();
        const event = createWebSessionEvent({
          eventId: crypto.randomUUID(),
          practiceId: sessionId ?? practiceId,
          mode: activeMode,
          reason,
          elapsedSeconds: seconds,
          previouslyCommittedSeconds: sessionCommittedSeconds,
          endedAt: new Date(),
        });
        if (event) {
          enqueueWebSessionEvent(event);
          if (isAuthenticated) void flushWebSessionOutbox();
        }

        // Compute streak locally (mirrors the SQL CASE in /api/v1/sync/stats).
        // Server is the authoritative store; this keeps the UI in sync immediately.
        const sessionDate = new Date().toISOString().slice(0, 10);
        let newStreak = currentStreak;
        if (!lastSessionDate) {
          newStreak = 1;
        } else if (lastSessionDate !== sessionDate) {
          const last = new Date(lastSessionDate);
          const curr = new Date(sessionDate);
          const diffDays = Math.round((curr.getTime() - last.getTime()) / 86_400_000);
          newStreak = diffDays === 1 ? currentStreak + 1 : 1;
        }
        setCurrentStreak(newStreak);
        setLastSessionDate(sessionDate);

        try {
          const stored = localStorage.getItem(STORAGE_KEYS.ACTIVE_DAYS);
          const parsed: unknown = stored ? JSON.parse(stored) : [];
          const activeDays = Array.isArray(parsed)
            ? parsed.filter((day): day is string => typeof day === 'string')
            : [];
          if (!activeDays.includes(sessionDate)) activeDays.push(sessionDate);
          localStorage.setItem(
            STORAGE_KEYS.ACTIVE_DAYS,
            JSON.stringify(activeDays.slice(-400))
          );
        } catch {
          // Activity history is best-effort local persistence.
        }

        if (seconds >= 60 && !sessionPromptFiredRef.current) {
          sessionPromptFiredRef.current = true;
          setLastSessionSeconds(seconds);
          onSessionComplete(seconds);
        }
        if (isAuthenticated && seconds >= 60 && !authenticatedReceiptFiredRef.current) {
          authenticatedReceiptFiredRef.current = true;
          setAuthenticatedReceipt({
            mode: activeMode,
            sessionSeconds: seconds,
            totalMinutes: newMinutes,
            sessionsCompleted: newSessions,
          });
        }
        syncStats(newMinutes, newSessions, sessionDate);
      }
      trackEvent('breathing_session_end', {
        mode: activeMode,
        reason,
        seconds_elapsed: seconds,
        sound: sessionSoundRef.current,
        sound_preset: soundPresetRef.current,
        soundscape,
      });
      if (hard) {
        sessionClockStartRef.current = 0;
        setSessionSeconds(0);
        setSessionProgress(0);
        setSessionId(null);
        setSessionCommittedSeconds(0);
      }
    },
    [
      activeMode,
      currentStreak,
      soundscape,
      lastSessionDate,
      isAuthenticated,
      onSessionComplete,
      sessionId,
      sessionCommittedSeconds,
      sessionsCompleted,
      syncStats,
      totalMinutes,
    ]
  );

  useEffect(() => {
    endSessionRef.current = endSession;
  }, [endSession]);

  const handleTogglePlay = useCallback(async () => {
    const audio = getAudioService();
    if (!isRunning) {
      setAuthenticatedReceipt(null);
      if (soundPreset === 'off') {
        audio.toggleMute(true);
      } else {
        audio.toggleMute(false);
        // Resume audio context first (critical for mobile)
        const resumed = await audio.resume();
        if (!resumed) {
          setInstructionKey('session.tap_enable_sound');
          return;
        }
      }

      const startedAt = Date.now();
      sessionSecondsRef.current = sessionSeconds;
      sessionClockStartRef.current = startedAt - sessionSeconds * 1000;
      if (typeof selectedDuration === 'number' && selectedDuration > 0) {
        setSessionProgress(Math.min(Math.max(sessionSeconds / selectedDuration, 0), 1));
      } else {
        setSessionProgress(0);
      }

      setIsRunning(true);
      // Only emit a fresh "start" + assign a new sessionId when this is a
      // true start (not a resume from pause). Resume keeps the same id so
      // the next end-commit credits only the new delta.
      const isResume = sessionId !== null && sessionSeconds > 0;
      if (!isResume) {
        setSessionId(
          typeof crypto !== 'undefined' && 'randomUUID' in crypto
            ? crypto.randomUUID()
            : `${Date.now()}-${Math.random().toString(36).slice(2)}`
        );
        setSessionCommittedSeconds(0);
        sessionPromptFiredRef.current = false;
        authenticatedReceiptFiredRef.current = false;
        const engine = audio.beginSession(requestedSound, 'guide', soundscape);
        sessionSoundRef.current = soundPreset === 'chimes' ? 'classic' : engine;
        trackEvent('breathing_session_start', {
          mode: activeMode,
          duration: selectedDuration ?? 0,
          sound: sessionSoundRef.current,
          sound_preset: soundPreset,
          soundscape,
        });
      }

      if (activeMode === ModeName.WimHof) {
        setIsProtocolMode(true);
        setProtocolState({
          currentRound: 1,
          currentBreathIndex: 0,
          phase: ProtocolPhase.PowerBreathe,
          retentionTime: 0,
          isUserControlledHold: false
        });
        protocolPhaseStartRef.current = performance.now();
        setInstructionKey('protocol.power_breathe');

        if (soundPreset === 'ambient' || soundPreset === 'deep') {
          await startAmbientLayers(audio, soundPreset);
        }
        if (soundPreset !== 'off') {
          audio.playCue('inhale', themeColor);
        }
      } else if (isResume && selectedDuration !== null &&
        startsQuietly(BREATHING_PATTERNS[activeMode], speedMultiplier, (selectedDuration - sessionSeconds) * 1000)) {
        // Resuming in the quiet tail must not restart the inhale cue.
        scheduledPhaseRef.current = BreathingPhase.Idle;
        setPhase(BreathingPhase.Idle);
        settleOrb(0);
        setInstruction('');
        if (soundPreset === 'ambient' || soundPreset === 'deep') {
          await startAmbientLayers(audio, soundPreset);
        }
      } else {
        setIsProtocolMode(false);
        setPhase(BreathingPhase.Inhale);
        scheduledPhaseRef.current = BreathingPhase.Inhale;
        phaseStartRef.current = startedAt;
        setInstructionKey('instruction.inhale_slowly');
        const ambient = soundPreset === 'ambient' || soundPreset === 'deep';
        // A classic cue can start immediately, independently of the ambient bed.
        if (soundPreset === 'chimes' || (ambient && !soundGuideEnabled)) {
          audio.playCue('inhale', themeColor);
        }
        if (ambient) {
          if (audio.sound === 'studio') audio.playStudioPhase('inhale');
          await startAmbientLayers(audio, soundPreset);
          if (audio.sound === 'guide' && soundPresetRef.current === soundPreset && phaseStartRef.current === startedAt &&
              sessionClockStartRef.current !== 0 &&
              scheduledPhaseRef.current === BreathingPhase.Inhale) {
            const pattern = BREATHING_PATTERNS[activeMode];
            const remaining = pattern.inhale * speedMultiplier - (Date.now() - startedAt) / 1000;
            if (remaining > 0) audio.playGuidePhase('inhale', remaining, {
              topUpFollows: (pattern.inhale2 ?? 0) > 0,
            });
          }
        }
      }

      if (isIOS && soundStatus !== 'confirmed') {
        setSoundHintVisible(true);
        setSoundHintMounted(true);
        if (soundHintTimeoutRef.current) window.clearTimeout(soundHintTimeoutRef.current);
        soundHintTimeoutRef.current = window.setTimeout(() => setSoundHintVisible(false), 4200);
      }
    } else {
      scheduledPhaseRef.current = BreathingPhase.Idle;
      setIsRunning(false);
      setIsProtocolMode(false);
      setPhase(BreathingPhase.Idle);
      setInstructionKey('session.paused');
      // Soft end: commit elapsed time so a pause-and-walk-away still credits
      // minutes. Resume keeps sessionId + sessionSeconds, and the next commit
      // only credits the new delta — server's GREATEST guards against
      // double-counting if both fire.
      endSession('paused', sessionSeconds, false);
      audio.stopDrone();
      audio.stopSubBass();
      audio.stopPhaseEnvelope();
      audio.stopPinkNoise();
      audio.stopBinaural();
      audio.stopSoundGuide();
      settleOrb(0);
    }
  }, [isRunning, activeMode, themeColor, getAudioService, isIOS, soundStatus, sessionSeconds, selectedDuration, setInstructionKey, sessionId, endSession, soundPreset, soundscape, startAmbientLayers, soundGuideEnabled, requestedSound, speedMultiplier, settleOrb]);

  const handleStop = () => {
    const audio = getAudioService();
    setIsRunning(false);
    setIsProtocolMode(false);
    setPhase(BreathingPhase.Idle);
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
    audio.stopSubBass();
    audio.stopPhaseEnvelope();
    audio.stopPinkNoise();
    audio.stopBinaural();
    audio.stopSoundGuide();
  };

  const handleModeSelect = useCallback(
    (mode: ModeName, options: { navigate?: boolean } = {}) => {
      if (mode === activeMode && mode === initialMode && modeLabelOverride) {
        return;
      }
      const shouldNavigate = options.navigate ?? true;
      const slug = shouldNavigate ? modeToSlug[mode] : undefined;
      const destinationPath = slug ? resolveClientHref(`/breathe/${slug}`) : pathname;

      trackEvent('mode_switch', {
        from: activeMode,
        to: mode,
        origin_path: pathname,
        destination_path: destinationPath,
      });
      setActiveMode(mode);
      setAiReasoning(null);

      if (!isRunning) {
        setThemeColor(BREATHING_PATTERNS[mode].color);
      }

      if (shouldNavigate) {
        if (slug) {
          if (pathname !== destinationPath) {
            router.push(destinationPath);
          }
        }
      }
    },
    [activeMode, initialMode, isRunning, modeLabelOverride, pathname, resolveClientHref, router]
  );

  const handleAIRecommendation = (rec: AIRecommendation) => {
    handleModeSelect(rec.recommendedMode);
    setThemeColor(rec.suggestedColor);
    setSpeedMultiplier(rec.suggestedSpeedMultiplier);
    setAiReasoning(rec.explanation);
    handleStop();
  };

  const isTechniqueSpecificRoute = useMemo(
    () => isTechniqueSpecificPath(pathname),
    [pathname]
  );

  const handleStepMode = useCallback((direction: -1 | 1) => {
    if (isRunning || isProtocolMode) return;
    const currentMode = activeModeRef.current;
    const modes = getStepperModes(initialMode, currentMode);
    const currentIndex = modes.indexOf(currentMode);
    const nextIndex = (currentIndex + direction + modes.length) % modes.length;
    const nextMode = modes[nextIndex];
    if (!nextMode || nextMode === currentMode) return;
    activeModeRef.current = nextMode;
    modeStepDirectionRef.current = direction;

    const slug = isTechniqueSpecificRoute ? modeToSlug[nextMode] : undefined;
    const destinationPath = slug ? resolveClientHref(`/breathe/${slug}`) : pathname;
    const shouldNavigate = Boolean(slug && destinationPath !== pathname);

    trackEvent('mode_switch', {
      from_mode: currentMode,
      to_mode: nextMode,
      from: currentMode,
      to: nextMode,
      ui_source: 'pattern_stepper',
      origin_path: pathname,
      destination_path: destinationPath,
    });
    setActiveMode(nextMode);
    setAiReasoning(null);
    setThemeColor(BREATHING_PATTERNS[nextMode].color);

    if (shouldNavigate) {
      const durationParam = searchParams.get('duration');
      const destinationUrl = durationParam
        ? `${destinationPath}?${new URLSearchParams({ duration: durationParam }).toString()}`
        : destinationPath;
      router.push(destinationUrl, { scroll: false });
    }
  }, [initialMode, isProtocolMode, isRunning, isTechniqueSpecificRoute, pathname, resolveClientHref, router, searchParams]);

  useEffect(() => {
    if (!mounted || embedMode || isRunning || isProtocolMode || !isTechniqueSpecificRoute) return;
    const modes = getStepperModes(initialMode, activeMode);
    const currentIndex = modes.indexOf(activeMode);
    if (currentIndex === -1 || modes.length < 2) return;
    const adjacentModes = [
      modes[(currentIndex - 1 + modes.length) % modes.length],
      modes[(currentIndex + 1) % modes.length],
    ];
    const seen = new Set<string>();
    for (const mode of adjacentModes) {
      if (!mode || mode === activeMode) continue;
      const slug = modeToSlug[mode];
      if (!slug) continue;
      const href = resolveClientHref(`/breathe/${slug}`);
      if (href === pathname || seen.has(href)) continue;
      seen.add(href);
      router.prefetch(href);
    }
  }, [activeMode, embedMode, initialMode, isProtocolMode, isRunning, isTechniqueSpecificRoute, mounted, pathname, resolveClientHref, router]);

  const toggleMute = useCallback((source: 'player_pill' | 'settings_drawer' = 'player_pill') => {
    const nextPreset: SoundPreset = soundPreset === 'off' ? lastActiveSoundPresetRef.current : 'off';
    handleSoundPresetChange(nextPreset, source);
  }, [handleSoundPresetChange, soundPreset]);
  const syncSessionClock = useCallback((now: number) => {
    const clock = sessionClock(now, sessionClockStartRef.current, selectedDurationRef.current);
    if (clock.seconds !== sessionSecondsRef.current) {
      sessionSecondsRef.current = clock.seconds;
      setSessionSeconds(clock.seconds);
    }
    sessionProgressRef.current = clock.progress;
    return clock;
  }, []);

  const animate = useCallback((time: number) => {
    if (!isRunning) return;
    const now = Date.now();
    const clock = syncSessionClock(now);
    if (clock.complete) return;

    const audio = getAudioService();
    audio.updateSpatial(time);
    audio.tickSessionArc(clock.seconds);

    const pattern = BREATHING_PATTERNS[activeMode];
    const frame = breathingFrame(pattern, speedMultiplier, scheduledPhaseRef.current,
      phaseStartRef.current, now, clock.deadlineMs);
    const nextPhase = frame.phase;
    scaleRef.current = frame.scale;
    const dur = selectedDurationRef.current;
    visualizerRef.current?.setFrame(
      frame.scale,
      typeof dur === 'number' && dur > 0 ? clock.progress : 0,
    );
    const breathPhase = nextPhase === BreathingPhase.Inhale || nextPhase === BreathingPhase.Inhale2
      ? 'inhale' : nextPhase === BreathingPhase.Exhale ? 'exhale' : 'hold';
    audio.updatePinkNoisePhase(breathPhase, frame.progress);
    audio.updatePhaseEnvelope(breathPhase, frame.progress);

    if (frame.changed) {
      scheduledPhaseRef.current = nextPhase;
      phaseStartRef.current = frame.startMs;
      setPhase(nextPhase);
      if (nextPhase === BreathingPhase.Inhale) setInstructionKey('instruction.inhale');
      else if (nextPhase === BreathingPhase.Inhale2) setInstructionKey('instruction.inhale_again');
      else if (nextPhase === BreathingPhase.Exhale) {
        setInstructionKey(pattern.inhale2 ? 'instruction.exhale_fully' : 'instruction.exhale');
      } else setInstruction('');

      const useGuide = soundGuideEnabled && (soundPreset === 'ambient' || soundPreset === 'deep');
      const guideKind = useGuide ? guidePhaseKind(nextPhase) : null;
      if (audio.sound === 'studio' && nextPhase === BreathingPhase.Idle) {
        audio.finishStudio();
      } else if (audio.sound === 'studio' && soundPreset !== 'chimes') {
        const kind = guidePhaseKind(nextPhase);
        if (kind) audio.playStudioPhase(kind);
      } else if (guideKind) {
        audio.playGuidePhase(guideKind, frame.remainingMs / 1000, {
          topUpFollows: guideKind === 'inhale' && (pattern.inhale2 ?? 0) > 0,
        });
      } else if (soundPreset !== 'off' && nextPhase !== BreathingPhase.Idle) {
        if (nextPhase === BreathingPhase.Inhale || nextPhase === BreathingPhase.Inhale2) audio.playCue('inhale', themeColor);
        else if (nextPhase === BreathingPhase.Exhale) audio.playCue('exhale', themeColor);
        else audio.playCue('hold', themeColor);
      }
    }

    requestRef.current = requestAnimationFrame(animate);
  }, [activeMode, getAudioService, isRunning, setInstructionKey, soundGuideEnabled, soundPreset, speedMultiplier, syncSessionClock, themeColor]);

  const animateProtocol = useCallback((time: number) => {
    if (!isRunning || !isProtocolMode) return;

    if (syncSessionClock(Date.now()).complete) return;

    const audio = getAudioService();
    audio.updateSpatial(time);
    audio.tickSessionArc(sessionSecondsRef.current);
    if (phase === BreathingPhase.Inhale || phase === BreathingPhase.Inhale2) {
      audio.updatePhaseEnvelope('inhale', Math.min(1, (time - protocolPhaseStartRef.current) / 1500));
    } else if (phase === BreathingPhase.Exhale) {
      audio.updatePhaseEnvelope('exhale', Math.min(1, (time - protocolPhaseStartRef.current) / 1500));
    } else {
      audio.updatePhaseEnvelope('hold', 0);
    }

    const protocol = WIM_HOF_PROTOCOL;
    const { inhale, exhale } = protocol.powerBreathTiming;
    const inhaleDur = inhale * 1000;
    const exhaleDur = exhale * 1000;
    const breathCycleDur = inhaleDur + exhaleDur;
    const recoveryInhaleDur = protocol.recoveryTiming.inhale * 1000;
    const recoveryHoldDur = protocol.recoveryTiming.hold * 1000;

    const timeSincePhaseStart = time - protocolPhaseStartRef.current;

    setProtocolState(prev => {
      let next = { ...prev };

      if (prev.phase === ProtocolPhase.PowerBreathe) {
        const breathIndex = Math.floor(timeSincePhaseStart / breathCycleDur);
        const withinBreathTime = timeSincePhaseStart % breathCycleDur;

        if (breathIndex >= protocol.powerBreathCount) {
          next.phase = ProtocolPhase.RetentionHold;
          next.retentionTime = 0;
          next.isUserControlledHold = true;
          retentionStartRef.current = time;
          protocolPhaseStartRef.current = time;
          setInstructionKey('instruction.hold_your_breath');
          audio.playCue('hold', themeColor);
          scaleRef.current = 0;
          visualizerRef.current?.setFrame(0, typeof selectedDurationRef.current === 'number' && selectedDurationRef.current > 0 ? sessionProgressRef.current : 0);
        } else {
          next.currentBreathIndex = breathIndex + 1;

          if (withinBreathTime < inhaleDur) {
            const progress = withinBreathTime / inhaleDur;
            scaleRef.current = progress;
            visualizerRef.current?.setFrame(progress, typeof selectedDurationRef.current === 'number' && selectedDurationRef.current > 0 ? sessionProgressRef.current : 0);
          } else {
            const progress = (withinBreathTime - inhaleDur) / exhaleDur;
            const nextScale = 1 - progress;
            scaleRef.current = nextScale;
            visualizerRef.current?.setFrame(nextScale, typeof selectedDurationRef.current === 'number' && selectedDurationRef.current > 0 ? sessionProgressRef.current : 0);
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
          protocolPhaseStartRef.current = time;
          setInstructionKey('instruction.deep_breath_in');
          audio.playCue('inhale', themeColor);
        }
      }
      else if (prev.phase === ProtocolPhase.RecoveryInhale) {
        const progress = Math.min(timeSincePhaseStart / recoveryInhaleDur, 1);
        scaleRef.current = progress;
        visualizerRef.current?.setFrame(progress, typeof selectedDurationRef.current === 'number' && selectedDurationRef.current > 0 ? sessionProgressRef.current : 0);

        if (timeSincePhaseStart >= recoveryInhaleDur) {
          next.phase = ProtocolPhase.RecoveryHold;
          protocolPhaseStartRef.current = time;
          setInstructionKey('instruction.hold');
          audio.playCue('hold', themeColor);
        }
      }
      else if (prev.phase === ProtocolPhase.RecoveryHold) {
        scaleRef.current = 1;
        visualizerRef.current?.setFrame(1, typeof selectedDurationRef.current === 'number' && selectedDurationRef.current > 0 ? sessionProgressRef.current : 0);
        const holdProgress = timeSincePhaseStart / recoveryHoldDur;

        if (timeSincePhaseStart >= recoveryHoldDur) {
          if (prev.currentRound < protocol.rounds) {
            next.currentRound = prev.currentRound + 1;
            next.currentBreathIndex = 0;
            next.phase = ProtocolPhase.RoundComplete;
            protocolPhaseStartRef.current = time;
            setInstructionKey('protocol.round_complete', { round: prev.currentRound });
            settleOrb(0.5);
          } else {
            next.phase = ProtocolPhase.ProtocolComplete;
            setInstructionKey('protocol.complete');
            settleOrb(0.5);
            setIsRunning(false);
            audio.stopDrone();
            audio.stopSubBass();
            audio.stopPhaseEnvelope();
            audio.stopBinaural();
          }
        }
      }
      else if (prev.phase === ProtocolPhase.RoundComplete) {
        if (timeSincePhaseStart >= protocol.roundRestDuration * 1000) {
          next.phase = ProtocolPhase.PowerBreathe;
          protocolPhaseStartRef.current = time;
          // Clean instruction to allow getLabel() to show Inhale/Exhale
          setInstruction('');
          audio.playCue('inhale', themeColor);
        }
      }

      let nextVisualPhase = phase;
      if (next.phase === ProtocolPhase.PowerBreathe) {
        const { inhale } = protocol.powerBreathTiming;
        const inhaleDur = inhale * 1000;
        const breathCycleDur = (inhale * 1000) + (protocol.powerBreathTiming.exhale * 1000);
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

      if (nextVisualPhase !== phase) {
        setPhase(nextVisualPhase);
      }

      return next;
    });

    requestRef.current = requestAnimationFrame(animateProtocol);
  }, [isRunning, isProtocolMode, getAudioService, phase, setInstructionKey, syncSessionClock, themeColor, settleOrb]);

  const handleEndHold = useCallback(() => {
    if (!isProtocolMode || protocolState.phase !== ProtocolPhase.RetentionHold) return;

    const audio = getAudioService();
    setProtocolState(prev => ({
      ...prev,
      phase: ProtocolPhase.RecoveryInhale,
      isUserControlledHold: false
    }));
    protocolPhaseStartRef.current = performance.now();
    setInstructionKey('instruction.deep_breath_in');
    audio.playCue('inhale', themeColor);
  }, [isProtocolMode, protocolState.phase, getAudioService, setInstructionKey, themeColor]);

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
    if (!isRunning) return;
    // Timers can still run when animation frames are throttled.
    const interval = setInterval(() => syncSessionClock(Date.now()), 1000);
    return () => clearInterval(interval);
  }, [isRunning, syncSessionClock]);

  useEffect(() => {
    if (typeof selectedDuration === 'number' && isRunning && sessionSeconds >= selectedDuration) {
      const audio = getAudioService();
      setIsRunning(false);
      setPhase(BreathingPhase.Idle);
      setInstructionKey('session.complete');
      endSession('completed', selectedDuration, true);
      audio.stopDrone();
      audio.stopSubBass();
      audio.stopPhaseEnvelope();
      audio.stopPinkNoise();
      audio.stopBinaural();
      if (soundPreset === 'chimes') {
        audio.playCompletionCue();
      } else if (audio.sound === 'studio') {
        audio.finishStudio();
      } else {
        audio.stopSoundGuide({ seconds: 1.6, closing: soundPreset !== 'off' });
      }
    }
  }, [selectedDuration, isRunning, sessionSeconds, getAudioService, setInstructionKey, endSession, soundPreset]);

  useEffect(() => {
    if (!isRunning && !aiReasoning) {
      setThemeColor(BREATHING_PATTERNS[activeMode].color);
    }
  }, [activeMode, isRunning, aiReasoning]);

  useEffect(() => {
    if (typeof document === 'undefined') return;
    const root = document.documentElement;
    root.style.setProperty('--resonance-accent', themeColor);
    root.style.setProperty('--resonance-accent-shadow', `0 20px 45px ${toRgba(themeColor, 0.35)}`);
    root.style.setProperty('--resonance-accent-border', toRgba(themeColor, 0.25));
    root.style.setProperty('--resonance-accent-bg', toRgba(themeColor, 0.08));
  }, [themeColor]);

  useEffect(() => {
    return () => {
      if (typeof document === 'undefined') return;
      const root = document.documentElement;
      root.style.removeProperty('--resonance-accent');
      root.style.removeProperty('--resonance-accent-shadow');
      root.style.removeProperty('--resonance-accent-border');
      root.style.removeProperty('--resonance-accent-bg');
    };
  }, []);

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
  }, [immersive, isRunning, themeColor]);

  useEffect(() => {
    return () => {
      if (typeof document === 'undefined') return;
      delete document.body.dataset.resonanceImmersive;
      document.documentElement.style.removeProperty('--immersive-color');
    };
  }, []);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const event = new CustomEvent('resonance:run-state', { detail: { running: isRunning } });
    window.dispatchEvent(event);
    // Also expose run-state as a body attribute so the hero can fade via pure CSS
    // (body[data-resonance-running] .resonance-hero-fade) instead of shipping a
    // client-side run-state listener component in each route's first-load JS.
    if (isRunning) {
      document.body.dataset.resonanceRunning = 'true';
    } else {
      delete document.body.dataset.resonanceRunning;
    }
    return () => {
      delete document.body.dataset.resonanceRunning;
    };
  }, [isRunning]);

  useEffect(() => {
    if (!isRunning) return;
    const token = presenceTokenRef.current;
    if (!token) return;

    const beat = () => {
      fetch('/api/v1/presence/heartbeat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token }),
      }).catch(() => {});
    };

    beat();
    const id = setInterval(beat, 60_000);
    return () => clearInterval(id);
  }, [isRunning]);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    (window as any).__resonanceRuntimeTranslation = {
      locale: runtimePhrases.locale,
      fallbackCount: runtimeFallbackCount
    };
  }, [runtimeFallbackCount, runtimePhrases.locale]);

  useEffect(() => {
    trackEvent('page_viewed_breathing', { mode: activeMode, page: pathname });
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const handleStartRequest = () => {
      if (!isRunning) {
        handleTogglePlay();
      }
    };
    // Start buttons outside this component opt in with `data-resonance-start`.
    // The delegation must live here rather than in an inline <script>: React
    // renders script tags by setting innerHTML, which the browser never
    // executes, so a script-based listener is silently never registered.
    // Running inside the real click keeps the user-activation needed for audio.
    const handleDelegatedClick = (event: MouseEvent) => {
      const target = event.target as Element | null;
      const practiceLink = target?.closest?.('a[href]');
      if (practiceLink instanceof HTMLAnchorElement) {
        const destinationPath = getInternalPracticePath(practiceLink.href);
        if (destinationPath) {
          trackPracticeRouteClick(window.location.pathname, destinationPath);
          const destinationSlug = stripLocalePrefix(destinationPath).replace(/\/$/, '').split('/').pop();
          const destinationMode = destinationSlug === '9d-breathwork' || destinationSlug === 'hope-cartel-9d-breathwork'
            ? ModeName.WimHof
            : (Object.entries(modeToSlug).find(([, slug]) => slug === destinationSlug)?.[0] as ModeName | undefined);
          if (
            destinationMode && destinationMode !== activeMode && event.button === 0 &&
            !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey &&
            (!practiceLink.target || practiceLink.target === '_self') && !practiceLink.hasAttribute('download')
          ) {
            trackEvent('mode_switch', {
              from: activeMode,
              to: destinationMode,
              origin_path: window.location.pathname,
              destination_path: destinationPath,
            });
          }
        }
      }
      if (target?.closest?.('[data-resonance-start]')) {
        event.preventDefault();
        handleStartRequest();
      }
    };
    window.addEventListener('resonance:start', handleStartRequest);
    document.addEventListener('click', handleDelegatedClick);
    return () => {
      window.removeEventListener('resonance:start', handleStartRequest);
      document.removeEventListener('click', handleDelegatedClick);
    };
  }, [activeMode, isRunning, handleTogglePlay]);

  useEffect(() => {
    if (isAuthenticated) return;
    authenticatedReceiptFiredRef.current = false;
    setAuthenticatedReceipt(null);
  }, [isAuthenticated]);

  useEffect(() => {
    if (isRunning) {
      clearDurationCloseTimeout();
      setDurationExpanded(false);
    }
  }, [clearDurationCloseTimeout, isRunning]);

  useEffect(() => {
    if (!durationExpanded) return;
    const handlePointerDownOutside = (event: PointerEvent) => {
      if (
        durationPillRef.current &&
        event.target instanceof Node &&
        !durationPillRef.current.contains(event.target)
      ) {
        clearDurationCloseTimeout();
        setDurationExpanded(false);
      }
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        clearDurationCloseTimeout();
        setDurationExpanded(false);
      }
    };
    document.addEventListener('pointerdown', handlePointerDownOutside);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('pointerdown', handlePointerDownOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [clearDurationCloseTimeout, durationExpanded]);

  useEffect(() => {
    return () => {
      clearDurationCloseTimeout();
      if (modeLabelExitTimeoutRef.current !== null) {
        window.clearTimeout(modeLabelExitTimeoutRef.current);
      }
    };
  }, [clearDurationCloseTimeout]);

  const getPhaseLabel = (p: BreathingPhase) => {
    if (p === BreathingPhase.Idle) return isRunning ? '' : getSafePhrase('phase.ready');
    if (p === BreathingPhase.HoldIn || p === BreathingPhase.HoldOut) return getSafePhrase('phase.hold');
    if (p === BreathingPhase.Inhale2) return getSafePhrase('phase.inhale_again');
    if (p === BreathingPhase.Inhale) return getSafePhrase('phase.inhale');
    if (p === BreathingPhase.Exhale) return getSafePhrase('phase.exhale');
    return getSafePhrase('phase.ready');
  };

  const activePatternTag = useMemo(
    () =>
      formatActivePatternTag({
        mode: activeMode,
        locale: runtimePhrases.locale,
        bundle: runtimePhraseBundle,
        modeLabelOverride: activeMode === initialMode ? modeLabelOverride : undefined,
      }),
    [activeMode, initialMode, modeLabelOverride, runtimePhrases.locale, runtimePhraseBundle]
  );

  const durationSummary = useMemo(() => {
    if (selectedDuration === null) return getSafePhrase('ui.open');
    if (selectedDuration % 60 === 0) {
      return getSafePhrase('ui.duration_min', { n: selectedDuration / 60 });
    }
    return getSafePhrase('ui.duration_sec', { n: selectedDuration });
  }, [selectedDuration, getSafePhrase]);

  const timedDurationOptions = useMemo(
    () =>
      durationOptions.filter(
        (option): option is { label: string; value: number } => option.value !== null
      ),
    [durationOptions]
  );

  const hasCustomDuration =
    selectedDuration === null ||
    !timedDurationOptions.some((option) => option.value === selectedDuration);

  useIsomorphicLayoutEffect(() => {
    if (!mounted) return;
    if (lastPatternTagRef.current === null) {
      lastPatternTagRef.current = activePatternTag;
      setModeLabelState({
        key: 0,
        current: activePatternTag,
        previous: null,
        direction: 1,
      });
      return;
    }
    if (lastPatternTagRef.current === activePatternTag) return;
    const prevTag = lastPatternTagRef.current;
    lastPatternTagRef.current = activePatternTag;
    const direction = modeStepDirectionRef.current;
    setModeLabelState((prev) => ({
      key: prev.key + 1,
      current: activePatternTag,
      previous: prevTag,
      direction,
    }));
    if (modeLabelExitTimeoutRef.current !== null) {
      window.clearTimeout(modeLabelExitTimeoutRef.current);
    }
    modeLabelExitTimeoutRef.current = window.setTimeout(() => {
      modeLabelExitTimeoutRef.current = null;
      setModeLabelState((prev) =>
        prev.previous === null ? prev : { ...prev, previous: null }
      );
    }, 200);
  }, [activePatternTag, mounted]);

  useIsomorphicLayoutEffect(() => {
    if (!mounted) return;

    const measure = () => {
      const pillEl = durationPillRef.current;
      const trackEl = durationTrackRef.current;
      if (pillEl && trackEl) {
        const pillStyle = window.getComputedStyle(pillEl);
        const chromeX = Math.ceil(
          (parseFloat(pillStyle.paddingLeft) || 0) +
          (parseFloat(pillStyle.paddingRight) || 0) +
          (parseFloat(pillStyle.borderLeftWidth) || 0) +
          (parseFloat(pillStyle.borderRightWidth) || 0)
        );
        const expandedTrackWidth = Math.ceil(trackEl.getBoundingClientRect().width);
        const chips: Record<number, DurationChipMetric> = {};
        for (const option of timedDurationOptions) {
          const chipEl = durationChipRefs.current[option.value];
          if (!chipEl) continue;
          chips[option.value] = {
            left: chipEl.offsetLeft,
            width: chipEl.offsetWidth,
          };
        }
        const summaryEl = durationSummaryRef.current;
        const summaryWidth = summaryEl ? summaryEl.offsetWidth : 0;

        if (expandedTrackWidth > 0) {
          setDurationMetrics((prev) => {
            if (
              prev &&
              prev.chromeX === chromeX &&
              prev.expandedTrackWidth === expandedTrackWidth &&
              prev.summaryWidth === summaryWidth &&
              Object.keys(chips).length === Object.keys(prev.chips).length &&
              Object.entries(chips).every(
                ([key, metric]) =>
                  prev.chips[Number(key)]?.left === metric.left &&
                  prev.chips[Number(key)]?.width === metric.width
              )
            ) {
              return prev;
            }
            return { chromeX, expandedTrackWidth, summaryWidth, chips };
          });
        }
      }
    };

    measure();

    let observer: ResizeObserver | null = null;
    if (typeof ResizeObserver !== 'undefined') {
      observer = new ResizeObserver(measure);
      if (durationTrackRef.current) observer.observe(durationTrackRef.current);
      if (durationSummaryRef.current) observer.observe(durationSummaryRef.current);
    }

    let cancelled = false;
    if (typeof document !== 'undefined' && 'fonts' in document) {
      void document.fonts.ready.then(() => {
        if (!cancelled) measure();
      });
    }

    return () => {
      cancelled = true;
      observer?.disconnect();
    };
  }, [mounted, timedDurationOptions, durationSummary, hasCustomDuration]);

  useEffect(() => {
    if (!mounted || dockTransitionsReady) return;
    if (durationMetrics === null) return;
    let raf2 = 0;
    const raf1 = window.requestAnimationFrame(() => {
      raf2 = window.requestAnimationFrame(() => {
        setDockTransitionsReady(true);
      });
    });
    return () => {
      window.cancelAnimationFrame(raf1);
      if (raf2) window.cancelAnimationFrame(raf2);
    };
  }, [mounted, dockTransitionsReady, durationMetrics]);

  const activeDurationChip =
    selectedDuration !== null && durationMetrics
      ? durationMetrics.chips[selectedDuration] ?? null
      : null;

  const durationCapsuleWidth = useMemo(() => {
    if (!durationMetrics) return null;
    if (durationExpanded) {
      return durationMetrics.expandedTrackWidth + durationMetrics.chromeX;
    }
    if (hasCustomDuration) {
      return durationMetrics.summaryWidth > 0
        ? durationMetrics.summaryWidth + durationMetrics.chromeX
        : null;
    }
    return activeDurationChip
      ? activeDurationChip.width + durationMetrics.chromeX
      : null;
  }, [durationMetrics, durationExpanded, hasCustomDuration, activeDurationChip]);

  const durationTrackOffsetX =
    !durationExpanded && !hasCustomDuration && activeDurationChip
      ? -activeDurationChip.left
      : 0;
  const showDurationIndicator =
    durationExpanded && !hasCustomDuration && activeDurationChip !== null;

  const dockPillBase = 'h-9 rounded-full border shadow-sm backdrop-blur';
  const dockPillSurface = `${dockPillBase} border-border/60 bg-card/80 dark:border-border/40 dark:bg-card/50`;

  if (!mounted) return null;

  const winterBlueBase = '#0c1929';
  const winterBlueActive = '#0f1f33';

  const getBackgroundColor = () => {
    if (backgroundVariant === 'winter-blue') {
      return isRunning ? winterBlueActive : winterBlueBase;
    }
    return isRunning ? `${themeColor}1a` : undefined;
  };

  // Eyes-closed mode: fade visuals during an active session so the audio
  // carries the experience. Settings gear stays at full opacity so users
  // can always toggle back without hunting for a button.
  const dimVisuals = eyesClosed && isRunning;
  const dimmedStyle = dimVisuals
    ? { opacity: 0.18, transition: 'opacity 1800ms ease-in-out' }
    : { opacity: 1, transition: 'opacity 1200ms ease-in-out' };

  return (
    <div
      className={`relative flex h-full w-full flex-col overflow-hidden ${backgroundVariant === 'winter-blue' ? '' : 'bg-background'} transition-colors duration-1000 ${className}`}
      style={{ backgroundColor: getBackgroundColor() }}
      data-runtime-locale={runtimePhrases.locale}
      data-runtime-fallback-count={runtimeFallbackCount}
    >

      <div style={dimmedStyle} className="absolute inset-0 z-0">
        {snowMode ? (
          <SnowBackground
            tone={activeTheme}
            speedMultiplier={speedMultiplier}
            phase={phase}
          />
        ) : (
          <ParticleBackground
            phase={phase}
            color={themeColor}
            speedMultiplier={speedMultiplier}
            mode={activeMode}
            volumeRef={scaleRef}
          />
        )}
        {!embedMode && !snowMode && <div className="particle-text-vignette" />}
      </div>

      <header className="fixed inset-x-0 top-0 z-30 flex items-center justify-end gap-2 p-6">
        {!embedMode && (
          <LanguageSwitcherInline
            basePath={stripLocalePrefix(pathname)}
            locale={locale}
          />
        )}
        {!embedMode && (
          <>
            {isAuthenticated && user ? (
              <div className="relative">
                <button
                  onClick={() => setShowUserMenu(prev => !prev)}
                  className="inline-flex h-10 w-10 items-center justify-center overflow-hidden rounded-full border border-border/60 bg-card/80 shadow-sm backdrop-blur transition-colors hover:bg-card dark:border-border/40 dark:bg-card/40"
                  aria-label={getSafePhrase('ui.account_menu')}
                >
                  {user.image ? (
                    <img src={user.image} alt="" className="h-[calc(100%-8px)] w-[calc(100%-8px)] rounded-full object-cover" />
                  ) : (
                    <span className="flex h-[calc(100%-8px)] w-[calc(100%-8px)] items-center justify-center rounded-full text-xs font-medium text-card-foreground">
                      {(user.name || user.email)?.[0]?.toUpperCase() || '?'}
                    </span>
                  )}
                </button>
                {showUserMenu && (
                  <div className="absolute right-0 top-10 z-50 min-w-[200px] rounded-2xl border border-border/70 bg-background/95 p-3 shadow-lg backdrop-blur-2xl">
                    <p className="truncate px-2 text-sm font-medium text-card-foreground">{user.name || getSafePhrase('ui.account')}</p>
                    <p className="truncate px-2 text-xs text-muted-foreground">{user.email}</p>
                    <div className="my-2 h-px bg-border/60" />
                    <Link
                      href={resolveClientHref("/stats")}
                      onClick={() => {
                        trackAccountMenuStatsEntryClick({
                          mode: activeMode,
                          sessionSeconds: 0,
                        });
                        setShowUserMenu(false);
                      }}
                      className="flex w-full items-center gap-2 rounded-xl px-2 py-2 text-sm text-card-foreground transition-colors hover:bg-card"
                    >
                      <Sprout size={14} />
                      {getSafePhrase('ui.your_practice')}
                    </Link>
                    <button
                      onClick={() => { setShowUserMenu(false); signOut(); }}
                      className="flex w-full items-center gap-2 rounded-xl px-2 py-2 text-sm text-muted-foreground transition-colors hover:bg-card hover:text-card-foreground"
                    >
                      <LogOut size={14} />
                      {getSafePhrase('ui.sign_out')}
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <button
                onClick={() => setShowSignInSheet(true)}
                className="inline-flex h-10 items-center justify-center rounded-full border border-border/60 bg-card/80 px-4 text-sm font-medium text-card-foreground shadow-sm backdrop-blur transition-colors hover:bg-card dark:border-border/40 dark:bg-card/40"
                aria-label={getSafePhrase('ui.sign_up')}
              >
                {getSafePhrase('ui.sign_up')}
              </button>
            )}
            <button
              onClick={() => setControlsOpen(true)}
              className="inline-flex items-center justify-center rounded-full border border-border/60 bg-card/80 p-2.5 text-muted-foreground shadow-sm backdrop-blur transition-colors hover:bg-card dark:border-border/40 dark:bg-card/40 dark:text-card-foreground"
              aria-label={getSafePhrase('ui.settings')}
            >
              <SettingsIcon size={16} />
            </button>
          </>
        )}
      </header>

      <main
        className={`relative z-10 flex flex-1 flex-col items-center justify-center sm:pb-0 ${noMobileBottomPad ? 'pb-24' : embedMode ? 'pb-36' : 'pb-48'}`}
        style={dimmedStyle}
      >
        {isProtocolMode && isRunning && (
          <div className="absolute top-8 left-0 right-0 z-20 flex flex-col items-center gap-2">
            <div className="rounded-full bg-card/80 px-4 py-2 text-sm font-medium text-card-foreground backdrop-blur">
              {getSafePhrase('ui.round_of', { current: protocolState.currentRound, total: WIM_HOF_PROTOCOL.rounds })}
            </div>
            {protocolState.phase === ProtocolPhase.PowerBreathe && (
              <div className="text-xs text-muted-foreground">
                {getSafePhrase('ui.breath_of', { current: protocolState.currentBreathIndex, total: WIM_HOF_PROTOCOL.powerBreathCount })}
              </div>
            )}
          </div>
        )}

        <div className="sr-only" role="status" aria-live="polite" aria-atomic="true" data-phase-announcement>
          {isRunning ? getPhaseLabel(phase) : ''}
        </div>

        <Visualizer
          ref={visualizerRef}
          phase={phase}
          scale={scale}
          color={themeColor}
          label={
            isProtocolMode && protocolState.phase === ProtocolPhase.PowerBreathe
              ? getPhaseLabel(phase)
              : instruction || getPhaseLabel(phase)
          }
          instructions={
            isProtocolMode && isRunning && protocolState.phase === ProtocolPhase.PowerBreathe
              ? getSafePhrase('ui.power_breath')
              : ''
          }
          progress={
            isRunning && typeof selectedDuration === 'number' && selectedDuration > 0
              ? sessionProgress
              : 0
          }
          isRunning={isRunning}
          onClick={handleTogglePlay}
          interactionLabel={getSafePhrase(isRunning ? 'ui.pause_session' : 'ui.start_session')}
        />

        {!embedMode && (
          <AuthenticatedPracticeReceipt
            open={
              isAuthenticated &&
              (authenticatedReceipt !== null ||
                (authenticatedReceiptPreview && !authenticatedReceiptPreviewDismissed))
            }
            labels={{
              sessionComplete: getSafePhrase('session.complete'),
              yourPractice: getSafePhrase('ui.your_practice'),
              close: getSafePhrase('ui.close'),
            }}
            summary={`${getSafePhrase('auth.total_minutes', {
              n: authenticatedReceipt?.totalMinutes ?? (authenticatedReceiptPreview ? 24 : totalMinutes),
            })} · ${getSafePhrase(
              (authenticatedReceipt?.sessionsCompleted ?? (authenticatedReceiptPreview ? 7 : sessionsCompleted)) === 1
                ? 'auth.session_count'
                : 'auth.sessions_count',
              {
                n:
                  authenticatedReceipt?.sessionsCompleted ??
                  (authenticatedReceiptPreview ? 7 : sessionsCompleted),
              },
            )}`}
            statsHref={resolveClientHref('/stats')}
            onDismiss={() => {
              setAuthenticatedReceipt(null);
              setAuthenticatedReceiptPreviewDismissed(true);
            }}
            sessionMode={
              authenticatedReceipt?.mode === initialMode && modeDisplayName
                ? modeDisplayName
                : BREATHING_PATTERNS[authenticatedReceipt?.mode ?? activeMode].name
            }
            sessionSeconds={authenticatedReceipt?.sessionSeconds ?? 300}
          />
        )}

        <div
          data-player-dock
          className="relative mt-5 flex max-w-full flex-col items-center gap-2 px-3 sm:mt-6 sm:px-4"
        >
          {!embedMode && (
            <div
              data-active-pattern-controls
              data-step-direction={modeLabelState.direction}
              aria-hidden={isRunning || isProtocolMode}
              className={`dock-line-transition inline-flex w-[208px] max-w-[calc(100vw-2rem)] items-center justify-between overflow-hidden p-1 ${dockPillSurface} ${
                isRunning || isProtocolMode ? 'dock-line-hidden' : ''
              }`}
            >
              <button
                type="button"
                data-mode-prev
                onClick={() => handleStepMode(-1)}
                disabled={isRunning || isProtocolMode}
                tabIndex={isRunning || isProtocolMode ? -1 : 0}
                aria-label={getSafePhrase('ui.previous_mode')}
                title={getSafePhrase('ui.previous_mode')}
                className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-muted-foreground transition-[color,background-color,transform] duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] hover:bg-foreground/10 hover:text-card-foreground active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring motion-reduce:active:scale-100 dark:hover:bg-white/10"
              >
                <ChevronLeft size={14} aria-hidden="true" />
              </button>

              <div
                data-active-pattern-tag
                aria-live="polite"
                className="inline-flex min-w-0 flex-1 items-center justify-center gap-2 overflow-hidden px-1.5 text-xs font-medium tracking-wide text-card-foreground/90"
              >
                <span
                  aria-hidden="true"
                  className="h-2 w-2 shrink-0 rounded-full transition-[background-color] duration-[450ms] ease-[cubic-bezier(0.23,1,0.32,1)] motion-reduce:duration-200"
                  style={{ backgroundColor: themeColor }}
                />
                <span className="relative inline-flex min-w-0 items-center">
                  {modeLabelState.previous !== null && (
                    <span
                      key={`exit-${modeLabelState.key}`}
                      aria-hidden="true"
                      className={`pointer-events-none absolute inset-0 flex items-center justify-center whitespace-nowrap ${
                        modeLabelState.direction > 0 ? 'dock-label-exit-next' : 'dock-label-exit-prev'
                      }`}
                    >
                      {modeLabelState.previous}
                    </span>
                  )}
                  <span
                    key={`enter-${modeLabelState.key}`}
                    className={`block truncate whitespace-nowrap ${
                      modeLabelState.key > 0
                        ? modeLabelState.direction > 0
                          ? 'dock-label-enter-next'
                          : 'dock-label-enter-prev'
                        : ''
                    }`}
                  >
                    {modeLabelState.current || activePatternTag}
                  </span>
                </span>
              </div>

              <button
                type="button"
                data-mode-next
                onClick={() => handleStepMode(1)}
                disabled={isRunning || isProtocolMode}
                tabIndex={isRunning || isProtocolMode ? -1 : 0}
                aria-label={getSafePhrase('ui.next_mode')}
                title={getSafePhrase('ui.next_mode')}
                className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-muted-foreground transition-[color,background-color,transform] duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] hover:bg-foreground/10 hover:text-card-foreground active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring motion-reduce:active:scale-100 dark:hover:bg-white/10"
              >
                <ChevronRight size={14} aria-hidden="true" />
              </button>
            </div>
          )}

          <div
            data-dock-secondary-row
            aria-hidden={isRunning}
            className={`dock-line-transition flex max-w-full items-center justify-center gap-2 ${
              isRunning ? 'dock-line-hidden' : ''
            }`}
          >
            <div
              ref={durationPillRef}
              data-duration-controls
              data-expanded={durationExpanded ? 'true' : 'false'}
              role="group"
              aria-label={getSafePhrase('ui.session_length')}
              aria-hidden={isRunning}
              onPointerEnter={(event) => {
                if (event.pointerType === 'mouse' && !isRunning) {
                  clearDurationCloseTimeout();
                  if (!durationExpanded) {
                    durationHoverOpenedAtRef.current = performance.now();
                  }
                  setDurationExpanded(true);
                }
              }}
              onPointerLeave={(event) => {
                if (event.pointerType === 'mouse') {
                  clearDurationCloseTimeout();
                  durationCloseTimeoutRef.current = window.setTimeout(() => {
                    durationCloseTimeoutRef.current = null;
                    setDurationExpanded(false);
                  }, 90);
                }
              }}
              onFocus={(event) => {
                if (
                  !isRunning &&
                  event.target instanceof HTMLElement &&
                  event.target.matches(':focus-visible')
                ) {
                  clearDurationCloseTimeout();
                  setDurationExpanded(true);
                }
              }}
              onBlur={(event) => {
                if (!event.currentTarget.contains(event.relatedTarget as Node | null)) {
                  clearDurationCloseTimeout();
                  setDurationExpanded(false);
                }
              }}
              onKeyDown={(event) => {
                if (event.key === 'Escape' && durationExpanded) {
                  event.stopPropagation();
                  clearDurationCloseTimeout();
                  setDurationExpanded(false);
                }
              }}
              style={
                durationCapsuleWidth !== null
                  ? { width: `${durationCapsuleWidth}px`, maxWidth: 'calc(100vw - 4.25rem)' }
                  : { maxWidth: 'calc(100vw - 4.25rem)' }
              }
              className={`relative flex shrink-0 items-center overflow-hidden p-1 ${
                dockTransitionsReady ? 'dock-duration-capsule-animated' : ''
              } ${dockPillSurface}`}
            >
              {hasCustomDuration && (
                <button
                  ref={durationSummaryRef}
                  type="button"
                  data-duration-summary
                  disabled={isRunning}
                  aria-expanded={durationExpanded}
                  aria-hidden={durationExpanded}
                  tabIndex={isRunning || durationExpanded ? -1 : 0}
                  onClick={() => {
                    clearDurationCloseTimeout();
                    setDurationExpanded(true);
                  }}
                  className={`dock-duration-chip absolute left-1 top-1 z-20 inline-flex h-7 items-center justify-center whitespace-nowrap rounded-full px-2.5 text-xs font-medium tabular-nums text-card-foreground/90 hover:text-card-foreground active:scale-[0.97] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring motion-reduce:active:scale-100 ${
                    !durationExpanded
                      ? 'scale-100 opacity-100 blur-0'
                      : 'pointer-events-none scale-[0.96] opacity-0 blur-[2px] motion-reduce:scale-100 motion-reduce:blur-0'
                  }`}
                >
                  {durationSummary}
                </button>
              )}

              <div
                ref={durationTrackRef}
                data-duration-track
                style={{ transform: `translateX(${durationTrackOffsetX}px)` }}
                className={`relative inline-flex shrink-0 items-center gap-0.5 ${
                  dockTransitionsReady ? 'dock-duration-track-animated' : ''
                } ${
                  hasCustomDuration && !durationExpanded
                    ? 'pointer-events-none opacity-0'
                    : 'opacity-100'
                }`}
              >
                <span
                  data-duration-indicator
                  aria-hidden="true"
                  style={
                    activeDurationChip
                      ? {
                          transform: `translateX(${activeDurationChip.left}px)`,
                          width: `${activeDurationChip.width}px`,
                        }
                      : undefined
                  }
                  className={`pointer-events-none absolute bottom-0 left-0 top-0 z-0 rounded-full bg-foreground/[0.11] dark:bg-white/15 ${
                    dockTransitionsReady ? 'dock-duration-indicator-animated' : ''
                  } ${showDurationIndicator ? 'opacity-100' : 'opacity-0'}`}
                />

                {timedDurationOptions.map((option) => {
                  const isSelected = selectedDuration === option.value;
                  const isVisible = durationExpanded || isSelected;
                  return (
                    <button
                      key={option.value}
                      ref={(el) => {
                        durationChipRefs.current[option.value] = el;
                      }}
                      type="button"
                      data-duration-option={option.value}
                      disabled={isRunning}
                      aria-pressed={isSelected}
                      aria-expanded={isSelected && !durationExpanded ? false : undefined}
                      aria-hidden={!isVisible}
                      tabIndex={isRunning || !isVisible ? -1 : 0}
                      onClick={() => {
                        clearDurationCloseTimeout();
                        if (!durationExpanded) {
                          setDurationExpanded(true);
                          return;
                        }
                        if (
                          isSelected &&
                          performance.now() - durationHoverOpenedAtRef.current < 250
                        ) {
                          return;
                        }
                        handleDurationSelect(option.value);
                        setDurationExpanded(false);
                      }}
                      className={`dock-duration-chip relative z-10 inline-flex h-7 shrink-0 items-center justify-center whitespace-nowrap rounded-full px-2 text-xs font-medium tabular-nums active:scale-[0.97] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring motion-reduce:active:scale-100 sm:px-2.5 ${
                        isVisible
                          ? 'scale-100 opacity-100 blur-0'
                          : 'pointer-events-none scale-[0.96] opacity-0 blur-[2px] motion-reduce:scale-100 motion-reduce:blur-0'
                      } ${
                        durationExpanded
                          ? isSelected
                            ? 'text-card-foreground'
                            : 'text-muted-foreground hover:bg-foreground/[0.04] hover:text-card-foreground dark:hover:bg-white/[0.06]'
                          : 'text-card-foreground/90 hover:text-card-foreground'
                      }`}
                    >
                      {option.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <button
              type="button"
              onClick={() => toggleMute('player_pill')}
              data-sound-pill
              data-muted={muted ? 'true' : 'false'}
              disabled={isRunning}
              tabIndex={isRunning ? -1 : 0}
              aria-label={muted ? getSafePhrase('ui.sound_visual_only') : getSafePhrase('ui.sound_pill_on')}
              title={muted ? getSafePhrase('ui.sound_visual_only') : getSafePhrase('ui.sound_pill_on')}
              className={`inline-flex w-9 shrink-0 items-center justify-center transition-[color,background-color,border-color,transform] duration-[180ms] ease-[cubic-bezier(0.23,1,0.32,1)] active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring motion-reduce:transition-[color,background-color,border-color] motion-reduce:active:scale-100 ${dockPillBase} ${
                muted
                  ? 'border-border/80 bg-card/95 text-card-foreground hover:bg-card dark:border-border/60 dark:bg-card/70 dark:hover:bg-card/85'
                  : 'border-border/60 bg-card/80 text-muted-foreground hover:bg-card/95 hover:text-card-foreground dark:border-border/40 dark:bg-card/50 dark:hover:bg-card/70'
              }`}
            >
              <span
                className="relative inline-flex h-[15px] w-[15px] shrink-0 items-center justify-center"
                aria-hidden="true"
              >
                <Volume2
                  size={15}
                  aria-hidden="true"
                  className={`dock-mute-icon absolute inset-0 ${
                    muted
                      ? 'scale-[0.82] opacity-0 blur-[1.5px] motion-reduce:scale-100 motion-reduce:blur-0'
                      : 'scale-100 opacity-100 blur-0'
                  }`}
                />
                <VolumeX
                  size={15}
                  aria-hidden="true"
                  className={`dock-mute-icon absolute inset-0 ${
                    muted
                      ? 'scale-100 opacity-100 blur-0'
                      : 'scale-[0.82] opacity-0 blur-[1.5px] motion-reduce:scale-100 motion-reduce:blur-0'
                  }`}
                />
              </span>
            </button>
          </div>
        </div>

        {isProtocolMode && protocolState.phase === ProtocolPhase.RetentionHold && protocolState.retentionTime >= WIM_HOF_PROTOCOL.retentionHoldMin && (
          <button
            onClick={handleEndHold}
            className="mt-6 rounded-full bg-card/90 px-6 py-3 text-sm font-semibold text-card-foreground shadow-lg backdrop-blur transition-all hover:bg-card hover:scale-105 active:scale-95"
            style={{ borderColor: themeColor, borderWidth: 2 }}
          >
            {getSafePhrase('ui.end_hold_recovery')}
          </button>
        )}
      </main>

      {soundHintMounted && (
        <div className="pointer-events-none fixed bottom-6 left-0 right-0 z-30 flex justify-center px-4 transition-all duration-500 ease-out">
          <div
            className={`pointer-events-auto max-w-md rounded-2xl bg-card/90 px-4 py-3 text-sm text-card-foreground shadow-lg backdrop-blur supports-[backdrop-filter]:bg-card/70 transition-all duration-500 ease-out ${soundHintVisible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-2'
              }`}
          >
            <div className="flex items-center gap-2">
              <Volume2 size={18} className="shrink-0" style={{ color: themeColor }} />
              <span>{getSafePhrase('ui.sound_hint_no_audio')}</span>
            </div>
          </div>
        </div>
      )}

      <QuickControlsSheet
        open={controlsOpen}
        onOpenChange={setControlsOpen}
        isRunning={isRunning}
        sessionSeconds={sessionSeconds}
        activeMode={activeMode}
        defaultMode={defaultMode}
        modeLabelOverride={modeLabelOverride}
        locale={locale}
        runtimeLocale={runtimePhrases.locale}
        themeColor={themeColor}
        soundscape={soundscape}
        onSoundscapeChange={setSoundscape}
        soundPreset={soundPreset}
        onSoundPresetChange={handleSoundPresetChange}
        volume={volume}
        onVolumeChange={handleVolumeChange}
        speedMultiplier={speedMultiplier}
        onSpeedChange={handleSpeedChange}
        onCalibrateApply={handleCalibrateApply}
        onModeSelect={handleModeSelect}
        themePreference={themePreference}
        onThemePreferenceChange={setThemePreference}
        aiReasoning={aiReasoning}
        onDismissAiReasoning={() => setAiReasoning(null)}
        showSettingsNudge={showSettingsNudge}
        isAuthenticated={isAuthenticated}
        onSignInFromNudge={() => {
          dismissSettings();
          setShowSignInSheet(true);
        }}
        onDismissNudge={dismissSettings}
        getSafePhrase={getSafePhrase}
      />

      {!embedMode && (
        <SessionCompletePrompt
          open={showSessionPrompt}
          onOpenChange={setShowSessionPrompt}
          onDismiss={dismissSession}
          onSuccess={() => markConverted(currentStreak)}
          totalMinutes={totalMinutes}
          sessionSeconds={lastSessionSeconds}
          sessionsCompleted={sessionsCompleted}
          dayStreak={currentStreak}
          variant={conversionVariant}
          activeMode={activeMode}
          locale={runtimeLocale}
          modeDisplayName={modeDisplayName}
          routeClientMessages={routeClientMessages}
        />
      )}

      {!embedMode && (
        <SignInSheet
          open={showSignInSheet}
          onOpenChange={setShowSignInSheet}
          onSuccess={markConverted}
          locale={runtimeLocale}
        />
      )}

      {audioDebugEnabled && <AudioDebugPanel audio={getAudioService()} />}
    </div>
  );
};

export default Resonance;
