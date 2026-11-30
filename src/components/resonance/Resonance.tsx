'use client';

import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import dynamic from 'next/dynamic';
import { useRouter, usePathname, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { Volume2, VolumeX, Eye, EyeOff, Activity, Waves, Wind, Sun, Moon, Turtle, Rabbit, X, Settings as SettingsIcon, LogOut, Sprout } from 'lucide-react';
import { BreathingPhase, ModeName, AIRecommendation, ProtocolPhase, ProtocolState } from './types';
import { BREATHING_PATTERNS, DEFAULT_SPEED_MULTIPLIER, WIM_HOF_PROTOCOL, modeToSlug } from './constants';
import { AudioService, type GuidePhaseKind } from '@resonance/audio';
import { multiplierToSlider, sliderToMultiplier, speedOf } from '@resonance/domain';
import Visualizer from './components/Visualizer';
import { createRuntimePhraseResolver, detectRuntimeLocale, resolveRuntimeModeLabel, RuntimePhraseKey } from './runtime-phrases';
import { LanguageSwitcherInline } from '@/components/language-switcher';
import { localizePathname, stripLocalePrefix } from '@/i18n';
import type { ResonanceRouteClientMessages } from '@/i18n/content/remaining-pages/rw02-route-client/types';
import { PRODUCTION_HOSTNAMES } from '@/lib/analytics/google-analytics';
import {
  AuthenticatedPracticeReceipt,
  trackAccountMenuStatsEntryClick,
} from './authenticated-practice-receipt';
import {
  RESONANCE_SELECT_MODE_EVENT,
  RESONANCE_STATE_EVENT,
  consumePendingResonanceMode,
  formatActivePatternTag,
  isModeName,
  type ResonanceSelectModeDetail,
  type ResonanceStateDetail,
} from './active-pattern-tag';

function trackEvent(name: string, params?: Record<string, string | number | boolean>) {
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
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetClose } from '@/components/ui/sheet';
import { useAuth } from '@/components/auth/auth-provider';
import { signOut } from '@/lib/auth-client';
import { useConversionTriggers } from '@/lib/conversion/use-conversion-triggers';
import { SessionCompletePrompt } from '@/components/auth/session-complete-prompt';
import { ConversionNudge } from '@/components/auth/conversion-nudge';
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

type ThemePreference = 'system' | 'light' | 'dark';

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



const Resonance: React.FC<ResonanceProps> = ({ apiKey, className = '', defaultMode, immersive, snowMode = false, forcedTheme, backgroundVariant = 'default', embedMode = false, noMobileBottomPad = false, locale, localizedRoutePaths, modeDisplayName, routeClientMessages }) => {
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
  const soundGuideEnabled = useMemo(
    () => searchParams.get('sound') !== 'classic',
    [searchParams]
  );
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
  const [binauralEnabled, setBinauralEnabled] = useState<boolean>(() => binauralFromUrl ?? true);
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
  } = useConversionTriggers(isAuthenticated);
  const [showSignInSheet, setShowSignInSheet] = useState(false);
  const [showUserMenu, setShowUserMenu] = useState(false);
  const [authenticatedReceipt, setAuthenticatedReceipt] = useState<AuthenticatedReceiptState | null>(null);
  const [authenticatedReceiptPreviewDismissed, setAuthenticatedReceiptPreviewDismissed] = useState(false);

  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);

    const savedSettings = localStorage.getItem(STORAGE_KEYS.SETTINGS);
    if (savedSettings) {
      const parsed = JSON.parse(savedSettings);
      if (!defaultMode && parsed.mode) setActiveMode(parsed.mode);
      if (parsed.speed) setSpeedMultiplier(parsed.speed);
      if (!defaultMode && parsed.color) setThemeColor(parsed.color);
      if (binauralFromUrl === undefined && typeof parsed.binauralEnabled === 'boolean') {
        setBinauralEnabled(parsed.binauralEnabled);
      }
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
    setBinauralEnabled(binauralFromUrl);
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
  const [muted, setMuted] = useState(false);
  const [controlsOpen, setControlsOpen] = useState(false);
  const [soundStatus, setSoundStatus] = useState<'unknown' | 'confirmed'>('unknown');
  const [soundHintVisible, setSoundHintVisible] = useState(false);
  const [soundHintMounted, setSoundHintMounted] = useState(false);

  const [scale, setScale] = useState(0);
  const [runtimeLocale, setRuntimeLocale] = useState(() => locale ?? 'en');
  const runtimePhrases = useMemo(() => createRuntimePhraseResolver(runtimeLocale), [runtimeLocale]);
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

  useEffect(() => {
    getAudioService().setBreathingMode(activeMode);
  }, [getAudioService, activeMode]);

  useEffect(() => {
    if (typeof document === 'undefined') return;
    if (typeof window === 'undefined') return;

    const audio = getAudioService();

    const handleBackground = () => {
      if (!isRunning) return;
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
      binauralEnabled,
      eyesClosed,
    }));
    settingsChangeCountRef.current++;
    if (settingsChangeCountRef.current > 1) {
      onSettingsChange();
      syncSettings({ mode: activeMode, speed: speedMultiplier, duration: selectedDuration });
    }
  }, [activeMode, speedMultiplier, themeColor, selectedDuration, binauralEnabled, eyesClosed, mounted, onSettingsChange, syncSettings]);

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

  const currentPattern = BREATHING_PATTERNS[activeMode];
  const isDarkTheme = activeTheme === 'dark';
  const appearanceLabel = themePreference === 'system'
    ? getSafePhrase(systemPrefersDark ? 'ui.auto_dark' : 'ui.auto_light')
    : getSafePhrase(themePreference === 'dark' ? 'ui.dark' : 'ui.light');

  const handleThemeToggle = useCallback(() => {
    setThemePreference(prev => {
      const current = prev === 'system' ? (systemPrefersDark ? 'dark' : 'light') : prev;
      return current === 'dark' ? 'light' : 'dark';
    });
  }, [systemPrefersDark]);

  const handleThemeReset = useCallback(() => {
    setThemePreference('system');
  }, []);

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
    sessionClockStartRef.current = 0;
    setSessionProgress(0);
    updateDurationParam(value);
  }, [updateDurationParam]);

  // Set/clear a URL param. Used for v2 toggle round-trip — only writes the
  // param when the value differs from the default, so share links stay clean.
  const updateBoolParam = useCallback((name: string, value: boolean, defaultValue: boolean) => {
    const params = new URLSearchParams(searchParams.toString());
    if (value === defaultValue) {
      params.delete(name);
    } else {
      params.set(name, value ? '1' : '0');
    }
    const queryString = params.toString();
    router.replace(queryString ? `${pathname}?${queryString}` : pathname, { scroll: false });
  }, [pathname, router, searchParams]);

  const handleBinauralToggle = useCallback(() => {
    const next = !binauralEnabled;
    setBinauralEnabled(next);
    updateBoolParam('binaural', next, true);
    trackEvent('binaural_toggled', { enabled: next, mode: activeMode });
    // Live response: stop binaural mid-session if user disables; if they
    // re-enable mid-session it picks up at the next phase transition.
    if (!next) {
      getAudioService().stopBinaural();
    }
  }, [binauralEnabled, updateBoolParam, getAudioService, activeMode]);

  const handleEyesClosedToggle = useCallback(() => {
    const next = !eyesClosed;
    setEyesClosed(next);
    updateBoolParam('eyesClosed', next, false);
    trackEvent('eyes_closed_toggled', { enabled: next, mode: activeMode });
  }, [eyesClosed, updateBoolParam, activeMode]);

  useEffect(() => {
    if (!isRunning) return;
    const audio = getAudioService();
    if (eyesClosed && !soundGuideEnabled) {
      void audio.startPhaseEnvelope(themeColor);
    } else {
      audio.stopPhaseEnvelope();
    }
  }, [eyesClosed, isRunning, getAudioService, themeColor, soundGuideEnabled]);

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
        ...(soundGuideEnabled ? { sound: 'guide' } : {}),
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
      lastSessionDate,
      isAuthenticated,
      onSessionComplete,
      sessionId,
      sessionCommittedSeconds,
      sessionsCompleted,
      soundGuideEnabled,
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
      // Resume audio context first (critical for mobile). When muted for a
      // visual-only session, allow playback even if autoplay blocks audio.
      const resumed = await audio.resume();
      if (!resumed && !muted) {
        setInstructionKey('session.tap_enable_sound');
        return;
      }

      sessionClockStartRef.current = Date.now() - (sessionSeconds * 1000);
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
        trackEvent('breathing_session_start', {
          mode: activeMode,
          duration: selectedDuration ?? 0,
          ...(soundGuideEnabled ? { sound: 'guide' } : {}),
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

        await audio.startDrone(themeColor);
        await audio.startSubBass(themeColor);
        if (binauralEnabled) {
          await audio.startBinaural(15);
        }
        if (eyesClosed) {
          await audio.startPhaseEnvelope(themeColor);
        }
        audio.playCue('inhale', themeColor);
      } else {
        setIsProtocolMode(false);
        setPhase(BreathingPhase.Inhale);
        phaseStartRef.current = performance.now();

        if (soundGuideEnabled) {
          // Sound guide: the voice carries every phase. It starts first so the
          // beds below ramp in at their under-the-guide level.
          const pattern = BREATHING_PATTERNS[activeMode];
          await audio.startSoundGuide(themeColor);
          if (soundGuideBed) {
            const noiseBed = activeMode === ModeName.Relax || activeMode === ModeName.Coherent;
            if (noiseBed) await audio.startPinkNoise();
            else await audio.startDrone(themeColor);
            if (binauralEnabled) {
              const hz = activeMode === ModeName.Relax ? 2 : 10;
              await audio.startBinaural(hz, audio.inKeyBinauralCarrierHz(themeColor));
            }
            await audio.startSubBass(themeColor);
          }
          // The awaits above take a few frames. Restart the phase clock so the
          // first inhale's sound and its orb begin together.
          phaseStartRef.current = performance.now();
          audio.playGuidePhase('inhale', pattern.inhale * speedMultiplier, {
            topUpFollows: (pattern.inhale2 ?? 0) > 0,
          });
          setInstructionKey('instruction.inhale_slowly');
        } else {
          if (activeMode === ModeName.Relax || activeMode === ModeName.Coherent) {
            await audio.startPinkNoise();
            if (binauralEnabled) {
              const hz = activeMode === ModeName.Relax ? 2 : 10;
              await audio.startBinaural(hz);
            }
          } else {
            await audio.startDrone(themeColor);
            if (binauralEnabled) {
              await audio.startBinaural(10);
            }
          }
          await audio.startSubBass(themeColor);
          if (eyesClosed) {
            await audio.startPhaseEnvelope(themeColor);
          }

          audio.playCue('inhale', themeColor);
          setInstructionKey('instruction.inhale_slowly');
        }
      }

      if (isIOS && soundStatus !== 'confirmed') {
        setSoundHintVisible(true);
        setSoundHintMounted(true);
        if (soundHintTimeoutRef.current) window.clearTimeout(soundHintTimeoutRef.current);
        soundHintTimeoutRef.current = window.setTimeout(() => setSoundHintVisible(false), 4200);
      }
    } else {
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
      setScale(0);
    }
  }, [isRunning, activeMode, themeColor, getAudioService, isIOS, soundStatus, sessionSeconds, selectedDuration, setInstructionKey, sessionId, endSession, binauralEnabled, eyesClosed, soundGuideEnabled, soundGuideBed, speedMultiplier, muted]);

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
    setScale(0);
    audio.stopDrone();
    audio.stopSubBass();
    audio.stopPhaseEnvelope();
    audio.stopPinkNoise();
    audio.stopBinaural();
    audio.stopSoundGuide();
  };

  const handleModeSelect = useCallback(
    (mode: ModeName, options: { navigate?: boolean } = {}) => {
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
    [activeMode, isRunning, pathname, resolveClientHref, router]
  );

  const handleAIRecommendation = (rec: AIRecommendation) => {
    handleModeSelect(rec.recommendedMode);
    setThemeColor(rec.suggestedColor);
    setSpeedMultiplier(rec.suggestedSpeedMultiplier);
    setAiReasoning(rec.explanation);
    handleStop();
  };

  const toggleMute = useCallback((source: 'player_pill' | 'settings_drawer' = 'settings_drawer') => {
    const newMute = !muted;
    setMuted(newMute);
    getAudioService().toggleMute(newMute);
    trackEvent('player_mute_toggled', {
      muted: newMute,
      source,
      mode: activeMode,
      running: isRunning,
    });
  }, [activeMode, getAudioService, isRunning, muted]);

  const animate = useCallback((time: number) => {
    if (!isRunning) return;

    const activeDuration = selectedDurationRef.current;
    if (typeof activeDuration === 'number' && activeDuration > 0 && sessionClockStartRef.current > 0) {
      setSessionProgress(
        Math.min(Math.max((Date.now() - sessionClockStartRef.current) / 1000 / activeDuration, 0), 1)
      );
    }

    const audio = getAudioService();
    audio.updateSpatial(time);
    audio.tickSessionArc(sessionSecondsRef.current);

    const pattern = BREATHING_PATTERNS[activeMode];
    const inhaleDur = pattern.inhale * speedMultiplier * 1000;
    const inhale2Dur = (pattern.inhale2 || 0) * speedMultiplier * 1000;
    const holdInDur = pattern.holdIn * speedMultiplier * 1000;
    const exhaleDur = pattern.exhale * speedMultiplier * 1000;
    const holdOutDur = pattern.holdOut * speedMultiplier * 1000;

    const timeSincePhaseStart = time - phaseStartRef.current;

    let currentPhaseDuration = 0;
    let progress = 0;
    let nextPhase = phase;

    if (phase === BreathingPhase.Inhale) {
      currentPhaseDuration = inhaleDur;
      progress = Math.min(timeSincePhaseStart / currentPhaseDuration, 1);

      const maxScale = inhale2Dur > 0 ? 0.75 : 1.0;
      setScale(progress * maxScale);

      if (timeSincePhaseStart >= currentPhaseDuration) {
        if (inhale2Dur > 0) {
          nextPhase = BreathingPhase.Inhale2;
          setInstructionKey('instruction.inhale_again');
        } else {
          nextPhase = holdInDur > 0 ? BreathingPhase.HoldIn : BreathingPhase.Exhale;
          setInstruction(holdInDur > 0 ? '' : getSafePhrase('instruction.exhale'));
          setScale(1);
        }
      }
    }
    else if (phase === BreathingPhase.Inhale2) {
      currentPhaseDuration = inhale2Dur;
      progress = Math.min(timeSincePhaseStart / currentPhaseDuration, 1);
      setScale(0.75 + (progress * 0.25));

      if (timeSincePhaseStart >= currentPhaseDuration) {
        nextPhase = holdInDur > 0 ? BreathingPhase.HoldIn : BreathingPhase.Exhale;
        setInstruction(holdInDur > 0 ? '' : getSafePhrase('instruction.exhale_fully'));
        setScale(1);
      }
    }
    else if (phase === BreathingPhase.HoldIn) {
      currentPhaseDuration = holdInDur;
      progress = Math.min(timeSincePhaseStart / currentPhaseDuration, 1);
      setScale(1);

      if (timeSincePhaseStart >= currentPhaseDuration) {
        nextPhase = BreathingPhase.Exhale;
        setInstructionKey('instruction.exhale');
      }
    } else if (phase === BreathingPhase.Exhale) {
      currentPhaseDuration = exhaleDur;
      progress = Math.min(timeSincePhaseStart / currentPhaseDuration, 1);
      setScale(1 - progress);

      if (timeSincePhaseStart >= currentPhaseDuration) {
        nextPhase = holdOutDur > 0 ? BreathingPhase.HoldOut : BreathingPhase.Inhale;
        setInstruction(holdOutDur > 0 ? '' : getSafePhrase('instruction.inhale'));
        setScale(0);
      }
    } else if (phase === BreathingPhase.HoldOut) {
      currentPhaseDuration = holdOutDur;
      progress = Math.min(timeSincePhaseStart / currentPhaseDuration, 1);
      setScale(0);

      if (timeSincePhaseStart >= currentPhaseDuration) {
        nextPhase = BreathingPhase.Inhale;
        setInstructionKey('instruction.inhale');
      }
    }

    // Couple the pink-noise bed (Relax + Coherent) AND the phase-length
    // envelope (eyes-closed mode) to breath progress. Both are no-ops when
    // their respective layers aren't running.
    const breathPhase: 'inhale' | 'exhale' | 'hold' =
      phase === BreathingPhase.Inhale || phase === BreathingPhase.Inhale2
        ? 'inhale'
        : phase === BreathingPhase.Exhale
          ? 'exhale'
          : 'hold';
    audio.updatePinkNoisePhase(breathPhase, progress);
    audio.updatePhaseEnvelope(breathPhase, progress);

    if (nextPhase !== phase) {
      setPhase(nextPhase);
      phaseStartRef.current = time;

      const guideKind = soundGuideEnabled ? guidePhaseKind(nextPhase) : null;
      if (guideKind) {
        const guideSeconds: Record<GuidePhaseKind, number> = {
          inhale: inhaleDur,
          inhaleTopUp: inhale2Dur,
          holdIn: holdInDur,
          exhale: exhaleDur,
          holdOut: holdOutDur,
        };
        audio.playGuidePhase(guideKind, guideSeconds[guideKind] / 1000, {
          topUpFollows: guideKind === 'inhale' && inhale2Dur > 0,
        });
      } else if (nextPhase === BreathingPhase.Inhale || nextPhase === BreathingPhase.Inhale2) audio.playCue('inhale', themeColor);
      else if (nextPhase === BreathingPhase.Exhale) audio.playCue('exhale', themeColor);
      else audio.playCue('hold', themeColor);
    }

    requestRef.current = requestAnimationFrame(animate);
  }, [activeMode, getAudioService, getSafePhrase, isRunning, phase, setInstructionKey, soundGuideEnabled, speedMultiplier, themeColor]);

  const animateProtocol = useCallback((time: number) => {
    if (!isRunning || !isProtocolMode) return;

    const activeDuration = selectedDurationRef.current;
    if (typeof activeDuration === 'number' && activeDuration > 0 && sessionClockStartRef.current > 0) {
      setSessionProgress(
        Math.min(Math.max((Date.now() - sessionClockStartRef.current) / 1000 / activeDuration, 0), 1)
      );
    }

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
          setScale(0);
        } else {
          next.currentBreathIndex = breathIndex + 1;

          if (withinBreathTime < inhaleDur) {
            const progress = withinBreathTime / inhaleDur;
            setScale(progress);
          } else {
            const progress = (withinBreathTime - inhaleDur) / exhaleDur;
            setScale(1 - progress);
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
        setScale(progress);

        if (timeSincePhaseStart >= recoveryInhaleDur) {
          next.phase = ProtocolPhase.RecoveryHold;
          protocolPhaseStartRef.current = time;
          setInstructionKey('instruction.hold');
          audio.playCue('hold', themeColor);
        }
      }
      else if (prev.phase === ProtocolPhase.RecoveryHold) {
        setScale(1);
        const holdProgress = timeSincePhaseStart / recoveryHoldDur;

        if (timeSincePhaseStart >= recoveryHoldDur) {
          if (prev.currentRound < protocol.rounds) {
            next.currentRound = prev.currentRound + 1;
            next.currentBreathIndex = 0;
            next.phase = ProtocolPhase.RoundComplete;
            protocolPhaseStartRef.current = time;
            setInstructionKey('protocol.round_complete', { round: prev.currentRound });
            setScale(0.5);
          } else {
            next.phase = ProtocolPhase.ProtocolComplete;
            setInstructionKey('protocol.complete');
            setScale(0.5);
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
  }, [isRunning, isProtocolMode, getAudioService, phase, setInstructionKey, themeColor]);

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
    let interval: ReturnType<typeof setInterval>;
    if (isRunning) {
      interval = setInterval(() => {
        setSessionSeconds(s => {
          const next = s + 1;
          sessionSecondsRef.current = next;
          return next;
        });
      }, 1000);
    } else if (!isRunning && sessionSeconds === 0) {
      sessionSecondsRef.current = 0;
    }
    return () => clearInterval(interval);
  }, [isRunning, sessionSeconds]);

  useEffect(() => {
    if (typeof selectedDuration === 'number' && isRunning && sessionSeconds >= selectedDuration) {
      const audio = getAudioService();
      setIsRunning(false);
      setPhase(BreathingPhase.Idle);
      setInstructionKey('session.complete');
      endSession('completed', sessionSeconds, true);
      audio.stopDrone();
      audio.stopSubBass();
      audio.stopPhaseEnvelope();
      audio.stopPinkNoise();
      audio.stopBinaural();
      audio.stopSoundGuide({ seconds: 1.6, closing: true });
    }
  }, [selectedDuration, isRunning, sessionSeconds, getAudioService, setInstructionKey, endSession]);

  useEffect(() => {
    if (!isRunning && !aiReasoning) {
      setThemeColor(BREATHING_PATTERNS[activeMode].color);
    }
  }, [activeMode, isRunning, aiReasoning]);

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
          const destinationMode = destinationSlug === 'wim-hof' || destinationSlug === '9d-breathwork'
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
    if (typeof window === 'undefined' || !mounted) return;
    document.body.dataset.resonanceMode = activeMode;
    window.dispatchEvent(
      new CustomEvent<ResonanceStateDetail>(RESONANCE_STATE_EVENT, {
        detail: { mode: activeMode, duration: selectedDuration, running: isRunning },
      })
    );
    return () => {
      delete document.body.dataset.resonanceMode;
    };
  }, [activeMode, selectedDuration, isRunning, mounted]);

  useEffect(() => {
    if (typeof window === 'undefined' || !mounted) return;
    const applyModeSelection = (detail: ResonanceSelectModeDetail | null | undefined) => {
      if (!detail || !isModeName(detail.mode) || isRunning) return;
      const nextMode = detail.mode;
      if (nextMode !== activeMode) {
        trackEvent('mode_switch', {
          from_mode: activeMode,
          to_mode: nextMode,
          from: activeMode,
          to: nextMode,
          source: detail.source ?? 'hero_intent_pill',
          origin_path: pathname,
          destination_path: pathname,
        });
        setActiveMode(nextMode);
        setAiReasoning(null);
        setThemeColor(BREATHING_PATTERNS[nextMode].color);
      }
      if (typeof detail.duration === 'number' && selectedDuration !== detail.duration) {
        handleDurationSelect(detail.duration);
      }
    };

    const pending = consumePendingResonanceMode();
    if (pending) {
      applyModeSelection(pending);
    }

    const handleSelectModeEvent = (event: Event) => {
      applyModeSelection((event as CustomEvent<ResonanceSelectModeDetail>).detail);
      consumePendingResonanceMode();
    };

    window.addEventListener(RESONANCE_SELECT_MODE_EVENT, handleSelectModeEvent);
    return () => {
      window.removeEventListener(RESONANCE_SELECT_MODE_EVENT, handleSelectModeEvent);
    };
  }, [activeMode, handleDurationSelect, isRunning, mounted, pathname, selectedDuration]);

  useEffect(() => {
    if (isAuthenticated) return;
    authenticatedReceiptFiredRef.current = false;
    setAuthenticatedReceipt(null);
  }, [isAuthenticated]);

  const getPhaseLabel = (p: BreathingPhase) => {
    if (p === BreathingPhase.Idle) return getSafePhrase('phase.ready');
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
        initialMode,
        locale: runtimePhrases.locale,
        modeDisplayName,
      }),
    [activeMode, initialMode, runtimePhrases.locale, modeDisplayName]
  );

  const durationSummary = useMemo(() => {
    if (selectedDuration === null) return getSafePhrase('ui.open');
    if (selectedDuration % 60 === 0) {
      return getSafePhrase('ui.duration_min', { n: selectedDuration / 60 });
    }
    return getSafePhrase('ui.duration_sec', { n: selectedDuration });
  }, [selectedDuration, getSafePhrase]);

  const renderStats = () => {
    const p = BREATHING_PATTERNS[activeMode];
    const isRelax = activeMode === ModeName.Relax;
    const isWimHof = activeMode === ModeName.WimHof;

    if (isWimHof) {
      return (
        <div className="mt-4 rounded-lg bg-card/70 p-3 text-xs text-muted-foreground shadow-inner backdrop-blur supports-[backdrop-filter]:bg-card/60 dark:bg-card/30">
          <div className="grid grid-cols-3 gap-2 text-center divide-x divide-border/60">
            <div>
              <span className="block font-bold text-card-foreground">{WIM_HOF_PROTOCOL.rounds}</span>
              <span className="text-[10px] uppercase tracking-wide">{getSafePhrase('ui.rounds')}</span>
            </div>
            <div>
              <span className="block font-bold text-card-foreground">{WIM_HOF_PROTOCOL.powerBreathCount}</span>
              <span className="text-[10px] uppercase tracking-wide">{getSafePhrase('ui.breaths')}</span>
            </div>
            <div>
              <span className="block font-bold text-card-foreground">{getSafePhrase('ui.duration_min', { n: '~15' })}</span>
              <span className="text-[10px] uppercase tracking-wide">{getSafePhrase('ui.duration')}</span>
            </div>
          </div>
          <div className="border-t border-border/60 pt-2 space-y-1">
            <div className="flex items-center gap-2">
              <Activity size={12} className="text-primary" />
              <span className="font-semibold text-card-foreground">{getSafePhrase('ui.beta_waves', { n: 15 })}</span>
              <span className="ml-auto text-muted-foreground">{getSafePhrase('ui.alertness')}</span>
            </div>
            <div className="flex items-center gap-2">
              <Waves size={12} className="text-primary" />
              <span className="font-medium text-card-foreground">{getSafePhrase('ui.drone_synth')}</span>
              <span className="ml-auto text-muted-foreground">{getSafePhrase('ui.audio_8d')}</span>
            </div>
          </div>
        </div>
      );
    }

    const waveType = isRelax ? getSafePhrase('ui.delta_waves', { n: 2 }) : getSafePhrase('ui.alpha_waves');
    const waveDesc = isRelax ? getSafePhrase('ui.deep_sleep') : getSafePhrase('ui.flow_state');
    const isRainBed = activeMode === ModeName.Relax || activeMode === ModeName.Coherent;
    const ambienceType = isRainBed ? getSafePhrase('ui.pink_noise_rain') : getSafePhrase('ui.drone_synth');

    return (
      <div className="mt-4 rounded-lg bg-card/70 p-3 text-xs text-muted-foreground shadow-inner backdrop-blur supports-[backdrop-filter]:bg-card/60 dark:bg-card/30">
        <div className="grid grid-cols-4 gap-2 text-center divide-x divide-border/60">
          <div>
            <span className="block font-bold text-card-foreground">{(p.inhale * speedMultiplier).toFixed(1)}s</span>
            <span className="text-[10px] uppercase tracking-wide">{getSafePhrase('phase.inhale')}</span>
          </div>
          {p.holdIn > 0 && (
            <div>
              <span className="block font-bold text-card-foreground">{(p.holdIn * speedMultiplier).toFixed(1)}s</span>
              <span className="text-[10px] uppercase tracking-wide">{getSafePhrase('phase.hold')}</span>
            </div>
          )}
          <div>
            <span className="block font-bold text-card-foreground">{(p.exhale * speedMultiplier).toFixed(1)}s</span>
            <span className="text-[10px] uppercase tracking-wide">{getSafePhrase('phase.exhale')}</span>
          </div>
          {p.holdOut > 0 && (
            <div>
              <span className="block font-bold text-card-foreground">{(p.holdOut * speedMultiplier).toFixed(1)}s</span>
              <span className="text-[10px] uppercase tracking-wide">{getSafePhrase('phase.hold')}</span>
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
            {isRainBed ? <Wind size={12} className="text-primary" /> : <Waves size={12} className="text-primary" />}
            <span className="font-medium text-card-foreground">{ambienceType}</span>
            <span className="ml-auto text-muted-foreground">{getSafePhrase('ui.audio_8d')}</span>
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
          <ParticleBackground phase={phase} color={themeColor} speedMultiplier={speedMultiplier} />
        )}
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
        className={`relative z-10 flex flex-1 flex-col items-center justify-center sm:pb-0 ${noMobileBottomPad ? 'pb-24' : embedMode ? 'pb-44' : 'pb-52'}`}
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

        {!embedMode && (
          <div
            data-active-pattern-tag
            aria-live="polite"
            aria-hidden={isRunning}
            className={`mb-4 inline-flex items-center gap-2 rounded-full border border-border/50 bg-card/70 px-3.5 py-1 text-xs font-medium tracking-wide text-muted-foreground backdrop-blur transition-all duration-500 dark:border-border/40 dark:bg-card/40 ${
              isRunning ? 'pointer-events-none -translate-y-1 opacity-0' : 'translate-y-0 opacity-100'
            }`}
          >
            <span
              aria-hidden="true"
              className="h-2 w-2 rounded-full transition-colors duration-500"
              style={{ backgroundColor: themeColor }}
            />
            <span>{activePatternTag}</span>
          </div>
        )}

        <Visualizer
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

        <div className="mt-5 flex flex-col items-center gap-2">
          <div
            className={`flex items-center gap-1.5 transition-all duration-500 ease-out ${
              isRunning ? 'pointer-events-none translate-y-1 opacity-0' : 'translate-y-0 opacity-100'
            }`}
            aria-hidden={isRunning}
            data-duration-controls
          >
            {durationOptions.filter(o => o.value !== null).map((option) => {
              const isSelected = selectedDuration === option.value;
              return (
                <button
                  key={option.value ?? 'open'}
                  type="button"
                  tabIndex={isRunning ? -1 : 0}
                  onClick={() => handleDurationSelect(option.value)}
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

          <button
            type="button"
            onClick={() => toggleMute('player_pill')}
            data-sound-pill
            data-muted={muted ? 'true' : 'false'}
            className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium shadow-sm backdrop-blur transition-all duration-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
              muted
                ? 'border-border/80 bg-card/95 text-card-foreground hover:bg-card'
                : 'border-border/50 bg-card/65 text-muted-foreground hover:bg-card/90 hover:text-card-foreground'
            } ${
              isRunning ? 'opacity-45 hover:opacity-100 focus-visible:opacity-100' : 'opacity-100'
            }`}
          >
            {muted ? (
              <VolumeX size={13} className="shrink-0 opacity-90" aria-hidden="true" />
            ) : (
              <Volume2 size={13} className="shrink-0 opacity-80" aria-hidden="true" />
            )}
            <span>{muted ? getSafePhrase('ui.sound_visual_only') : getSafePhrase('ui.sound_pill_on')}</span>
          </button>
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

      <Sheet open={controlsOpen} onOpenChange={setControlsOpen}>
        <SheetContent side="right" className="bg-transparent shadow-none outline-none border-0 p-0">
          <div className="fixed right-4 top-4 z-50 w-[360px] max-h-[calc(100vh-2rem)] max-w-[calc(100vw-2rem)] rounded-[32px] border border-border/70 bg-background/95 p-7 text-foreground shadow-[0_35px_90px_rgba(15,23,42,0.25)] backdrop-blur-2xl flex flex-col overflow-hidden sm:right-6 sm:top-20 sm:max-h-[calc(100vh-5rem)]">
            <SheetHeader className="mb-6 text-left">
              <div className="flex items-start justify-between">
                <div>
                  <SheetTitle className="text-xl font-semibold text-card-foreground">{getSafePhrase('ui.settings')}</SheetTitle>
                  <p className="text-sm text-muted-foreground">{getSafePhrase('ui.settings_description')}</p>
                </div>
                <SheetClose asChild>
                  <button aria-label={getSafePhrase('ui.close')} className="rounded-full p-1.5 text-muted-foreground hover:bg-card hover:text-card-foreground transition-colors">
                    <X size={20} />
                  </button>
                </SheetClose>
              </div>
            </SheetHeader>
            <div className="flex-1 space-y-6 overflow-y-auto pb-12 min-h-0">
              <div className="flex flex-col gap-4 rounded-2xl bg-card/70 p-4 shadow-inner dark:bg-card/30">
                <div>
                  <p className="text-xs uppercase tracking-[0.35em] text-muted-foreground">{getSafePhrase('ui.session')}</p>
                  <p className="text-3xl font-semibold text-card-foreground tabular-nums">
                    {Math.floor(sessionSeconds / 60)}:{String(sessionSeconds % 60).padStart(2, '0')}
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <button
                    onClick={() => toggleMute('settings_drawer')}
                    className={`flex flex-1 items-center justify-center rounded-xl px-3 py-2 text-sm font-medium transition ${muted ? 'bg-foreground text-background' : 'bg-card text-card-foreground'
                      }`}
                  >
                    {muted ? getSafePhrase('ui.sound_off') : getSafePhrase('ui.sound_on')}
                  </button>
                </div>
                {/*
                  Eyes-closed toggle parked — feature needs voice narration in
                  each locale to be useful on its own (visual cues are removed,
                  so users need an audio guide). Code paths (URL param, state,
                  phase envelope, mid-session toggle) are intentionally kept so
                  ?eyesClosed=1 still works for internal testing.
                */}

                <div className="rounded-2xl bg-background/50 p-3 text-sm text-muted-foreground shadow-inner dark:bg-background/20">
                  <div className="flex items-center justify-between gap-3">
                    <div>
                      <p className="text-xs uppercase tracking-[0.35em] text-muted-foreground">{getSafePhrase('ui.binaural_beats')}</p>
                      <p className="text-base font-semibold text-card-foreground">{getSafePhrase(binauralEnabled ? 'ui.on' : 'ui.off')}</p>
                    </div>
                    <button
                      type="button"
                      role="switch"
                      aria-checked={binauralEnabled}
                      onClick={handleBinauralToggle}
                      className={`relative inline-flex h-9 w-16 items-center rounded-full border border-border/60 px-1 transition focus:outline-none focus-visible:ring-2 focus-visible:ring-ring dark:border-border/40 ${binauralEnabled ? 'bg-primary/80 text-primary-foreground' : 'bg-muted'}`}
                    >
                      <span
                        className={`flex h-7 w-7 items-center justify-center rounded-full bg-card text-foreground shadow-sm transition-transform ${binauralEnabled ? 'translate-x-6' : 'translate-x-0'}`}
                      >
                        <Activity size={16} />
                      </span>
                    </button>
                  </div>
                  <p className="mt-2 text-xs text-muted-foreground">
                    {getSafePhrase('ui.binaural_help')}
                  </p>
                </div>

                <div className="rounded-2xl bg-background/50 p-3 text-sm text-muted-foreground shadow-inner dark:bg-background/20">
                  <div className="flex items-center justify-between gap-3">
                    <div>
                      <p className="text-xs uppercase tracking-[0.35em] text-muted-foreground">{getSafePhrase('ui.appearance')}</p>
                      <p className="text-base font-semibold text-card-foreground">{appearanceLabel}</p>
                    </div>
                    <button
                      type="button"
                      role="switch"
                      aria-checked={isDarkTheme}
                      onClick={handleThemeToggle}
                      className={`relative inline-flex h-9 w-16 items-center rounded-full border border-border/60 px-1 transition focus:outline-none focus-visible:ring-2 focus-visible:ring-ring dark:border-border/40 ${isDarkTheme ? 'bg-primary/80 text-primary-foreground' : 'bg-muted'}`}
                    >
                      <span
                        className={`flex h-7 w-7 items-center justify-center rounded-full bg-card text-foreground shadow-sm transition-transform ${isDarkTheme ? 'translate-x-6' : 'translate-x-0'}`}
                      >
                        {isDarkTheme ? <Moon size={16} /> : <Sun size={16} />}
                      </span>
                    </button>
                  </div>
                  {themePreference !== 'system' ? (
                    <button
                      type="button"
                      onClick={handleThemeReset}
                      className="mt-2 text-left text-xs font-medium text-muted-foreground underline decoration-dotted underline-offset-2 transition hover:text-card-foreground"
                    >
                      {getSafePhrase('ui.match_system_default')}
                    </button>
                  ) : (
                    <p className="mt-2 text-xs text-muted-foreground">{getSafePhrase('ui.following_device')}</p>
                  )}
                </div>

              </div>
              {aiReasoning && (
                <div className="rounded-xl border border-border/70 bg-card/70 p-4 text-sm text-card-foreground shadow-sm dark:bg-card/30">
                  <div className="mb-1 flex items-center justify-between text-xs font-semibold uppercase tracking-wide text-primary">
                    {getSafePhrase('ui.ai_suggestion')}
                    <button onClick={() => setAiReasoning(null)} className="text-muted-foreground underline hover:text-primary">
                      {getSafePhrase('ui.dismiss')}
                    </button>
                  </div>
                  {aiReasoning}
                </div>
              )}

              {!isRunning ? (
                <>
                  {!locale && <div className="glass-panel flex flex-wrap justify-between gap-1 rounded-2xl p-2">
                    {Object.values(BREATHING_PATTERNS)
                      .filter(m => {
                        const hideUnlessActive = [
                          ModeName.WimHof,
                          ModeName.Tummo,
                          ModeName.BreathOfFire,
                          ModeName.NadiShodhana,
                          ModeName.Ujjayi,
                          ModeName.Buteyko,
                        ];
                        if (hideUnlessActive.includes(m.name)) {
                          return activeMode === m.name || defaultMode === m.name;
                        }
                        return true;
                      })
                      .map((m) => {
                        const label = resolveRuntimeModeLabel(runtimePhrases.locale, m.name);

                        return (
                          <button
                            key={m.name}
                            onClick={() => handleModeSelect(m.name)}
                            className={`flex-1 py-2 px-3 text-xs font-medium rounded-xl transition-all whitespace-nowrap ${activeMode === m.name
                              ? 'bg-card text-card-foreground shadow-sm'
                              : 'text-muted-foreground hover:bg-card/60 dark:hover:bg-card/30'
                              }`}
                          >
                            {label}
                          </button>
                        );
                      })}
                  </div>}

                  <div className="space-y-4 rounded-2xl bg-card/70 p-4 shadow-inner dark:bg-card/30">
                    <div className="space-y-1">
                      <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">{getSafePhrase('ui.pattern')}</p>
                      <p className="text-base text-card-foreground">{locale ? (modeDisplayName ?? currentPattern.name) : currentPattern.description}</p>
                    </div>
                    <div className="space-y-2">
                      <div className="flex items-center justify-between text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                        <span>{getSafePhrase('ui.speed')}</span>
                        <span className="text-sm text-card-foreground">{getSafePhrase('ui.speed_multiplier', { n: speedOf(speedMultiplier).toFixed(1) })}</span>
                      </div>
                      <div className="flex items-center gap-3">
                        <Turtle className="h-4 w-4 text-muted-foreground" aria-hidden />
                        <input
                          type="range"
                          min="0.5"
                          max="2.0"
                          step="0.05"
                          value={multiplierToSlider(speedMultiplier)}
                          onChange={(e) => setSpeedMultiplier(sliderToMultiplier(parseFloat(e.target.value)))}
                          className="h-2 w-full cursor-pointer appearance-none rounded-full bg-muted accent-primary"
                          aria-label={getSafePhrase('ui.breath_speed')}
                        />
                        <Rabbit className="h-4 w-4 text-muted-foreground" aria-hidden />
                      </div>
                    </div>
                  </div>
                </>
              ) : (
                <div className="rounded-2xl bg-muted/60 p-4 text-sm text-muted-foreground dark:bg-muted/30">
                  {getSafePhrase('ui.pause_session_to_switch')}
                </div>
              )}

              {showSettingsNudge && !isAuthenticated && (
                <ConversionNudge
                  dismissLabel={getSafePhrase('ui.dismiss')}
                  onSignIn={() => {
                    dismissSettings();
                    setShowSignInSheet(true);
                  }}
                  onDismiss={dismissSettings}
                  signInLabel={getSafePhrase('auth.sign_in_to_save')}
                  title={getSafePhrase('auth.save_settings')}
                />
              )}

              {renderStats()}
            </div>
          </div>
        </SheetContent>
      </Sheet>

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
