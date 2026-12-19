// The app's main screen IS the web-parity breathing experience, rendered as an
// Expo DOM component (WebView on native, plain DOM on web) so it is 1:1 with the
// branded website by construction. This native host bridges device locale, theme,
// app-background -> audio-suspend, and sets up the audio session.
//

import { useCallback, useEffect, useEffectEvent, useRef, useState } from 'react';
import {
  Alert,
  Animated,
  useAnimatedValue,
  AccessibilityInfo,
  AppState,
  BackHandler,
  Easing,
  Linking,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
  useColorScheme,
  useWindowDimensions,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { Image } from 'expo-image';
import { Stack, useFocusEffect } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { activateKeepAwakeAsync, deactivateKeepAwake } from 'expo-keep-awake';

import BreathingExperienceDom from '../components/breathing-web/BreathingExperience.dom';
import { parsePersistedJson } from '../breathing/persist-seed';
import {
  beginMirrorOwnerTransition,
  loadPersistedSnapshot,
  mirrorPersist,
  type ResonancePersistedSnapshot,
  RESONANCE_STORAGE_KEYS,
} from '../breathing/resonance-mirror';
import {
  USAGE_ANALYTICS_AVAILABLE,
  GA4_FORWARDED_EVENTS,
  fireGA4Event,
  getAnalyticsConsent,
  setAnalyticsConsent,
  warmClientId,
  type AnalyticsConsent,
} from '../breathing/ga4-mp';
import { useNativeSoundscape } from '../breathing/native-soundscape';
import CompletionSummary, { type CompletionSummaryData } from '../components/CompletionSummary';
import { androidBackAction, type BreathingBackRequest } from '../breathing/android-back';
import ModeLibrarySheet, { type ModeLibraryHandle } from '../components/ModeLibrarySheet';
import { BREATHING_PATTERNS, ModeName } from '../components/breathing-web/constants';
import {
  LAUNCH_CURVES,
  LAUNCH_TIMING,
  remainingLaunchDelayMs,
  scaleLaunchMs,
} from '../components/breathing-web/launch-choreography';
import { fireCompletionHaptic, firePhaseHaptic, fireSelectionHaptic } from '../breathing/native-haptics';
import type { BreathingMode, SessionEndReason } from '@resonance/domain';
import { randomUUID } from 'expo-crypto';
import { accountDeletionFetchOptions, authClient, useSession } from '../auth/auth-client';
import { isMobileLocaleId } from '../i18n/locale-storage';
import { useMobileLocale } from '../i18n/useMobileLocale';
import {
  claimAccountDeletionPrompt,
  parseAccountDeletionDeepLink,
  releaseAccountDeletionPrompt,
} from '../auth/account-deletion-deeplink';
import {
  enqueueSessionEvent,
  enqueueSettingsSync,
  flushSessionOutbox,
  getClientVersion,
  getOrCreateGuestId,
  hydrateAccountState,
  loadAccountPracticeSummary,
  prepareStorageOwner,
  type AccountPracticeSummary,
  type SyncOwner,
} from '../sync/session-sync-client';
import { createSessionSegment, localCalendarDate } from '../sync/session-sync';
import AccountSheet from '../auth/AccountSheet';
import { accountAvatarUri } from '../auth/account-avatar';

const KEEP_AWAKE_TAG = 'breathing-session';

const toBreathingAppState = (status: typeof AppState.currentState): 'active' | 'background' =>
  status === 'active' ? 'active' : 'background';

const MODE_VALUES = Object.values(ModeName) as ModeName[];

const LEGACY_MODE_ALIASES: Record<string, ModeName> = {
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

function resolvePersistedMode(raw: unknown): ModeName | null {
  if (typeof raw !== 'string') return null;
  if (MODE_VALUES.includes(raw as ModeName)) return raw as ModeName;
  const normalized = raw.trim().toLowerCase().replace(/[\s_-]+/g, '');
  return LEGACY_MODE_ALIASES[normalized] ?? null;
}

function normalizeHexColor(raw: unknown): string | null {
  if (typeof raw !== 'string') return null;
  const trimmed = raw.trim();
  if (/^#[0-9a-f]{6}$/i.test(trimmed)) return trimmed;
  if (/^#[0-9a-f]{3}$/i.test(trimmed)) {
    return `#${trimmed[1]}${trimmed[1]}${trimmed[2]}${trimmed[2]}${trimmed[3]}${trimmed[3]}`;
  }
  return null;
}

function resolveSnapshotAppearance(snapshot: ResonancePersistedSnapshot): {
  mode: ModeName | null;
  tintColor: string | null;
} {
  const parsed = parsePersistedJson(snapshot[RESONANCE_STORAGE_KEYS.SETTINGS]);
  if (!parsed) return { mode: null, tintColor: null };
  const mode = resolvePersistedMode(
    parsed.mode ?? parsed.selectedMode ?? parsed.pattern,
  );
  const persistedColor = normalizeHexColor(parsed.color ?? parsed.themeColor);
  return {
    mode,
    tintColor: persistedColor ?? (mode ? BREATHING_PATTERNS[mode].color : null),
  };
}

function blendHex(base: string, tint: string, amount: number) {
  const channel = (hex: string, offset: number) => Number.parseInt(hex.slice(offset, offset + 2), 16);
  const mixed = [1, 3, 5].map((offset) =>
    Math.round(channel(base, offset) * (1 - amount) + channel(tint, offset) * amount)
      .toString(16)
      .padStart(2, '0'),
  );
  return `#${mixed.join('')}`;
}

export default function HomeScreen() {
  const { data: authSession } = useSession();
  const colorScheme = useColorScheme();
  const { fontScale } = useWindowDimensions();
  const theme: 'light' | 'dark' = colorScheme === 'dark' ? 'dark' : 'light';
  const [experienceTheme, setExperienceTheme] = useState<'light' | 'dark'>(theme);
  const { locale, bcp47, override, ready, setOverride, tShell } = useMobileLocale();
  const safeAreaInsets = useSafeAreaInsets();

  const [appState, setAppState] = useState<'active' | 'background'>(
    toBreathingAppState(AppState.currentState),
  );
  const [snapshotReady, setSnapshotReady] = useState(false);
  const [persistedSnapshot, setPersistedSnapshot] = useState<ResonancePersistedSnapshot>({});
  const [snapshotVersion, setSnapshotVersion] = useState(0);
  const [domOwnerGeneration, setDomOwnerGeneration] = useState(0);
  const guestIdRef = useRef<string | null>(null);
  const practiceIdRef = useRef<string | null>(null);
  const committedSecondsRef = useRef(0);
  const hydratedUserIdRef = useRef<string | null>(null);
  const ownerIntentUserIdRef = useRef<string | null>(null);
  const pendingGuestRemountRef = useRef(false);
  const ownerTransitionTokenRef = useRef(0);
  const acceptedDomOwnerGenerationRef = useRef<number | null>(null);
  const committedDomOwnerRef = useRef<SyncOwner | null>(null);

  const beginOwnerTransition = useCallback(() => {
    acceptedDomOwnerGenerationRef.current = null;
    return beginMirrorOwnerTransition();
  }, []);

  const commitDomOwnerGeneration = useCallback((generation: number, owner: SyncOwner) => {
    acceptedDomOwnerGenerationRef.current = generation;
    committedDomOwnerRef.current = owner;
    setDomOwnerGeneration(generation);
  }, []);
  const edgeGlowOpacity = useAnimatedValue(0);
  const accountButtonOpacity = useAnimatedValue(0);
  const launchBackdropOpacity = useAnimatedValue(1);
  const initialChromeSettledRef = useRef(false);
  const splashHiddenRef = useRef(false);
  const launchT0Ref = useRef<number | null>(null);
  const launchSnappedRef = useRef(false);
  const launchReadyFallbackTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const topChromeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const modesTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const {
    onAppState,
    onAudioState,
    onBinauralEnabled,
    onPhase,
    onSessionComplete,
    onSpeedMultiplier,
  } = useNativeSoundscape();

  const [summaryData, setSummaryData] = useState<CompletionSummaryData | null>(null);
  const [accountOpen, setAccountOpen] = useState(false);
  const [practiceSummary, setPracticeSummary] = useState<AccountPracticeSummary | null>(null);
  const pendingDeletionTokensRef = useRef(new Set<string>());
  const handledDeletionTokensRef = useRef(new Set<string>());
  const deletionInFlightRef = useRef(false);

  // MOB-5: Mode library state.
  // selectedMode starts as undefined so the webview loads from saved settings.
  // It is only set (non-undefined) after the user picks a mode from the sheet;
  // that value is passed as initialMode and causes the webview to switch.
  // IMPORTANT: we never persist this on the host — the webview's own persist
  // effect writes resonance_settings.mode which mirrors via the MOB-4a bridge.
  const [selectedMode, setSelectedMode] = useState<ModeName | undefined>(undefined);

  // Running-state detection: derived from keep_awake events (active=true while
  // running, active=false on pause/stop/complete). The tab is hidden while running.
  const [isSessionRunning, setIsSessionRunning] = useState(false);
  const isSessionRunningRef = useRef(false);
  isSessionRunningRef.current = isSessionRunning;
  const isCommittedOwnerForAuth = useCallback((userId: string | null): boolean => {
    const owner = committedDomOwnerRef.current;
    if (
      isSessionRunningRef.current ||
      acceptedDomOwnerGenerationRef.current !== domOwnerGeneration ||
      ownerIntentUserIdRef.current !== null ||
      pendingGuestRemountRef.current
    ) {
      return false;
    }
    if (userId) {
      return (
        hydratedUserIdRef.current === userId &&
        owner?.kind === 'account' &&
        owner.id === userId
      );
    }
    return hydratedUserIdRef.current === null && owner?.kind === 'guest';
  }, [domOwnerGeneration]);

  // True while the webview's full-page settings covers the screen. Native
  // overlays (mode drawer, account button) hide so they don't float above it.
  const [settingsOpen, setSettingsOpen] = useState(false);

  // Keep the native-to-WebView handoff seamless on one shared launch t0 clock.
  // The DOM experience emits native_launch_ready on its first painted frame (with
  // page_viewed_breathing as a fallback), then native dissolves its identical
  // plain backdrop and schedules native chrome from t0.
  const [experienceReady, setExperienceReady] = useState(false);
  const experienceReadyRef = useRef(false);
  experienceReadyRef.current = experienceReady;
  const [launchBackdropDone, setLaunchBackdropDone] = useState(false);
  const launchBackdropDoneRef = useRef(false);
  launchBackdropDoneRef.current = launchBackdropDone;
  const [topChromeRevealed, setTopChromeRevealed] = useState(false);
  const topChromeRevealedRef = useRef(false);
  topChromeRevealedRef.current = topChromeRevealed;
  const [modesRevealed, setModesRevealed] = useState(false);
  const modesRevealedRef = useRef(false);
  modesRevealedRef.current = modesRevealed;
  const [reduceMotion, setReduceMotion] = useState(false);

  // Analytics is opt-in. `undefined` means the persisted choice is still
  // loading; null means first launch (or a storage failure) and keeps the
  // consent sheet visible. No analytics ID is warmed until this is granted.
  const [analyticsConsent, setAnalyticsConsentState] = useState<
    AnalyticsConsent | null | undefined
  >(undefined);
  const [privacyChoicesOpen, setPrivacyChoicesOpen] = useState(false);

  const [activeModeName, setActiveModeName] = useState<string | null>(null);
  const [launchTintColor, setLaunchTintColor] = useState<string | null>(null);

  const confirmAccountDeletion = useCallback(
    async (token: string) => {
      releaseAccountDeletionPrompt(token, pendingDeletionTokensRef.current);
      if (deletionInFlightRef.current) return;
      handledDeletionTokensRef.current.add(token);
      deletionInFlightRef.current = true;
      try {
        const result = await authClient.deleteUser({ token }, accountDeletionFetchOptions(bcp47));
        if (result.error) throw new Error('auth_delete_confirm_failed');
        Alert.alert(tShell('delete_account_done_title'), tShell('delete_account_done_body'));
      } catch {
        // Keep a failed/cancelled token retryable without ever showing the
        // bearer token in an error message or log.
        handledDeletionTokensRef.current.delete(token);
        Alert.alert(
          tShell('delete_account_failed_title'),
          tShell('auth_delete_confirm_failed'),
        );
      } finally {
        deletionInFlightRef.current = false;
      }
    },
    [bcp47, tShell],
  );

  const handleAccountDeletionURL = useEffectEvent(
    (rawURL: string | null) => {
      const request = parseAccountDeletionDeepLink(rawURL);
      if (!request || deletionInFlightRef.current) return;
      if (
        !claimAccountDeletionPrompt(
          request.token,
          pendingDeletionTokensRef.current,
          handledDeletionTokensRef.current,
        )
      ) {
        return;
      }
      Alert.alert(
        tShell('delete_account_confirm_title'),
        tShell('delete_account_body'),
        [
          {
            text: tShell('cancel'),
            style: 'cancel',
            onPress: () =>
              releaseAccountDeletionPrompt(
                request.token,
                pendingDeletionTokensRef.current,
              ),
          },
          {
            text: tShell('delete_account'),
            style: 'destructive',
            onPress: () => void confirmAccountDeletion(request.token),
          },
        ],
      );
    },
  );

  // Account deletion emails opened in Safari hand off to this app-root URL.
  // GET/listener handling never mutates state; only the explicit Alert action
  // calls Better Auth's existing token-confirmation branch.
  useEffect(() => {
    if (!ready) return;
    let disposed = false;
    const receive = (url: string | null | undefined) => {
      if (!disposed) handleAccountDeletionURL(url ?? null);
    };
    void Linking.getInitialURL().then(receive).catch(() => {});
    const subscription = Linking.addEventListener('url', ({ url }) => receive(url));
    return () => {
      disposed = true;
      subscription.remove();
    };
  }, [ready]);

  useEffect(() => {
    onAppState(appState);
  }, [appState, onAppState]);

  useEffect(() => {
    if (!experienceReady) {
      setExperienceTheme(theme);
    }
  }, [experienceReady, theme]);

  useEffect(() => {
    if (!experienceReadyRef.current && launchReadyFallbackTimerRef.current) {
      clearTimeout(launchReadyFallbackTimerRef.current);
      launchReadyFallbackTimerRef.current = null;
    }
  }, [snapshotVersion]);

  useEffect(() => {
    return () => {
      if (launchReadyFallbackTimerRef.current) {
        clearTimeout(launchReadyFallbackTimerRef.current);
        launchReadyFallbackTimerRef.current = null;
      }
      if (topChromeTimerRef.current) {
        clearTimeout(topChromeTimerRef.current);
        topChromeTimerRef.current = null;
      }
      if (modesTimerRef.current) {
        clearTimeout(modesTimerRef.current);
        modesTimerRef.current = null;
      }
    };
  }, []);

  const hideNativeSplash = useCallback(() => {
    if (splashHiddenRef.current) return;
    splashHiddenRef.current = true;
    SplashScreen.hideAsync().catch(() => {});
  }, []);

  useEffect(() => {
    if (!snapshotReady || !ready || splashHiddenRef.current) return;
    const frameId = requestAnimationFrame(() => {
      hideNativeSplash();
    });
    return () => cancelAnimationFrame(frameId);
  }, [hideNativeSplash, ready, snapshotReady]);

  useEffect(() => {
    const timer = setTimeout(() => {
      hideNativeSplash();
    }, 2500);
    return () => clearTimeout(timer);
  }, [hideNativeSplash]);

  useEffect(() => {
    if (!experienceReady) return;
    if (reduceMotion) {
      launchBackdropOpacity.setValue(0);
      setLaunchBackdropDone(true);
      if (!topChromeRevealedRef.current) {
        topChromeRevealedRef.current = true;
        setTopChromeRevealed(true);
      }
      if (!modesRevealedRef.current) {
        modesRevealedRef.current = true;
        setModesRevealed(true);
      }
      return;
    }

    let backdropAnim: Animated.CompositeAnimation | null = null;
    if (!launchBackdropDoneRef.current) {
      backdropAnim = Animated.timing(launchBackdropOpacity, {
        toValue: 0,
        duration: scaleLaunchMs(LAUNCH_TIMING.BACKDROP_DISSOLVE_MS),
        easing: Easing.linear,
        useNativeDriver: true,
      });
      backdropAnim.start(({ finished }) => {
        if (finished) setLaunchBackdropDone(true);
      });
    }

    if (!topChromeRevealedRef.current) {
      topChromeTimerRef.current = setTimeout(() => {
        topChromeTimerRef.current = null;
        topChromeRevealedRef.current = true;
        setTopChromeRevealed(true);
      }, remainingLaunchDelayMs(launchT0Ref.current, LAUNCH_TIMING.CHROME_TOP_DELAY_MS));
    }

    if (!modesRevealedRef.current) {
      modesTimerRef.current = setTimeout(() => {
        modesTimerRef.current = null;
        modesRevealedRef.current = true;
        setModesRevealed(true);
      }, remainingLaunchDelayMs(launchT0Ref.current, LAUNCH_TIMING.CHROME_MODES_DELAY_MS));
    }

    return () => {
      backdropAnim?.stop();
      if (topChromeTimerRef.current) {
        clearTimeout(topChromeTimerRef.current);
        topChromeTimerRef.current = null;
      }
      if (modesTimerRef.current) {
        clearTimeout(modesTimerRef.current);
        modesTimerRef.current = null;
      }
    };
  }, [experienceReady, launchBackdropOpacity, reduceMotion]);

  useEffect(() => {
    Animated.timing(edgeGlowOpacity, {
      toValue: isSessionRunning ? 0.18 : 0,
      duration: 420,
      useNativeDriver: true,
    }).start();
  }, [edgeGlowOpacity, isSessionRunning]);

  // Native chrome enters on opacity only from the shared launch t0 clock, then
  // fades smoothly when a session starts or the full-page settings covers the screen.
  const topChromeVisible =
    experienceReady && topChromeRevealed && !isSessionRunning && !settingsOpen;
  useEffect(() => {
    if (!initialChromeSettledRef.current) {
      if (!topChromeVisible) return;
      initialChromeSettledRef.current = true;
      if (launchSnappedRef.current) {
        accountButtonOpacity.setValue(1);
        return;
      }
      const anim = Animated.timing(accountButtonOpacity, {
        toValue: 1,
        duration: scaleLaunchMs(
          reduceMotion
            ? LAUNCH_TIMING.REDUCED_MOTION_FADE_MS
            : LAUNCH_TIMING.CHROME_DURATION_MS,
        ),
        easing: Easing.bezier(...LAUNCH_CURVES.CHROME_FADE),
        useNativeDriver: true,
      });
      anim.start();
      return () => anim.stop();
    }

    if (reduceMotion) {
      accountButtonOpacity.setValue(topChromeVisible ? 1 : 0);
      return;
    }
    const anim = Animated.timing(accountButtonOpacity, {
      toValue: topChromeVisible ? 1 : 0,
      duration: 420,
      useNativeDriver: true,
    });
    anim.start();
    return () => anim.stop();
  }, [accountButtonOpacity, reduceMotion, topChromeVisible]);

  // Load analytics choice before any event can be forwarded. The GA4 module
  // also fails closed, so this remains safe if storage is unavailable.
  useEffect(() => {
    getAnalyticsConsent().then(setAnalyticsConsentState);
  }, []);

  useEffect(() => {
    let mounted = true;
    AccessibilityInfo.isReduceMotionEnabled()
      .then((enabled) => {
        if (mounted) setReduceMotion(enabled);
      })
      .catch(() => {});
    const subscription = AccessibilityInfo.addEventListener(
      'reduceMotionChanged',
      setReduceMotion,
    );
    return () => {
      mounted = false;
      subscription.remove();
    };
  }, []);

  // Warm the GA4 client_id cache only after explicit opt-in. Declining or
  // withdrawing consent never creates a persistent analytics identifier.
  useEffect(() => {
    if (analyticsConsent === 'granted') warmClientId();
  }, [analyticsConsent]);

  // Load the native mirror before mounting the DOM component so the webview's
  // first commit never sees an empty snapshot and clobber the AsyncStorage mirror.
  useEffect(() => {
    const transitionToken = ++ownerTransitionTokenRef.current;
    const transitionGeneration = beginOwnerTransition();
    void getOrCreateGuestId().then(async (guestId) => {
      if (transitionToken !== ownerTransitionTokenRef.current) return;
      guestIdRef.current = guestId;
      // Establish the guest namespace before the DOM mirror is read. This is
      // also the cold-start fallback when auth has not resolved yet.
      await prepareStorageOwner({ kind: 'guest', id: guestId });
      if (transitionToken !== ownerTransitionTokenRef.current) return;
      const snapshot = await loadPersistedSnapshot();
      if (transitionToken !== ownerTransitionTokenRef.current) return;
      const { mode, tintColor } = resolveSnapshotAppearance(snapshot);
      setPersistedSnapshot(snapshot);
      if (mode) setActiveModeName(mode);
      if (tintColor) setLaunchTintColor(tintColor);
      commitDomOwnerGeneration(transitionGeneration, { kind: 'guest', id: guestId });
      setSnapshotReady(true);
    }).catch(() => {
      if (transitionToken !== ownerTransitionTokenRef.current) return;
      // A storage failure must not block the breathing surface; the existing
      // mirror loader remains best-effort and will supply an empty snapshot.
      void Promise.all([
        loadPersistedSnapshot().catch(() => ({} as ResonancePersistedSnapshot)),
        getOrCreateGuestId().catch(() => null),
      ]).then(([snapshot, guestId]) => {
        if (transitionToken !== ownerTransitionTokenRef.current) return;
        const { mode, tintColor } = resolveSnapshotAppearance(snapshot);
        if (guestId) {
          guestIdRef.current = guestId;
          commitDomOwnerGeneration(transitionGeneration, { kind: 'guest', id: guestId });
        }
        setPersistedSnapshot(snapshot);
        setActiveModeName(mode);
        setLaunchTintColor(tintColor);
        setSnapshotReady(true);
      });
    });
  }, [beginOwnerTransition, commitDomOwnerGeneration]);

  // A successful account bootstrap refreshes the DOM mirror while idle. This
  // is what makes web practice appear on phone (and vice versa) without ever
  // making the breathing runtime depend on the network.
  useEffect(() => {
    const userId = authSession?.user.id;
    if (!userId) {
      const previousUserId = hydratedUserIdRef.current;
      const hadAccountOwner = Boolean(previousUserId || ownerIntentUserIdRef.current);
      if (!hadAccountOwner && !pendingGuestRemountRef.current) return;
      // Keep the mounted owner's storage and callbacks intact while a session
      // is active. The guest transition is replayed from this intent once the
      // keep-awake bridge reports idle.
      if (isSessionRunningRef.current) {
        if (acceptedDomOwnerGenerationRef.current === null) {
          ownerTransitionTokenRef.current += 1;
        }
        pendingGuestRemountRef.current = true;
        ownerIntentUserIdRef.current = null;
        return;
      }

      const transitionToken = ++ownerTransitionTokenRef.current;
      ownerIntentUserIdRef.current = null;
      pendingGuestRemountRef.current = true;
      const transitionGeneration = beginOwnerTransition();
      void getOrCreateGuestId()
        .then((guestId) =>
          prepareStorageOwner({ kind: 'guest', id: guestId }).then(() => guestId),
        )
        .then(async (guestId) => {
          if (transitionToken !== ownerTransitionTokenRef.current) return;
          const snapshot = await loadPersistedSnapshot();
          if (transitionToken !== ownerTransitionTokenRef.current) return;
          if (isSessionRunningRef.current) return;
          const { mode, tintColor } = resolveSnapshotAppearance(snapshot);
          setPersistedSnapshot(snapshot);
          setActiveModeName(mode);
          setLaunchTintColor(tintColor);
          commitDomOwnerGeneration(transitionGeneration, { kind: 'guest', id: guestId });
          setSnapshotReady(true);
          setSnapshotVersion((version) => version + 1);
          hydratedUserIdRef.current = null;
          pendingGuestRemountRef.current = false;
          setPracticeSummary(null);
        })
        .catch(() => {});
      return;
    }
    // Auth can change while the current breathing session is still running.
    // Record only the newest intent; owner preparation, bootstrap, and DOM
    // remount wait until idle so no in-flight session callback can resolve the
    // new account as its owner.
    if (isSessionRunningRef.current) {
      if (acceptedDomOwnerGenerationRef.current === null) {
        ownerTransitionTokenRef.current += 1;
      }
      if (
        hydratedUserIdRef.current === userId &&
        ownerIntentUserIdRef.current !== null
      ) {
        ownerIntentUserIdRef.current = null;
        pendingGuestRemountRef.current = false;
      } else if (hydratedUserIdRef.current !== userId) {
        ownerIntentUserIdRef.current = userId;
        pendingGuestRemountRef.current = false;
      }
      return;
    }
    if (
      hydratedUserIdRef.current === userId &&
      ownerIntentUserIdRef.current === null &&
      !pendingGuestRemountRef.current
    ) return;
    ownerIntentUserIdRef.current = userId;
    pendingGuestRemountRef.current = false;
    const transitionToken = ++ownerTransitionTokenRef.current;
    const transitionGeneration = beginOwnerTransition();

    void prepareStorageOwner({ kind: 'account', id: userId })
      .then(async () => {
        // Switch the DOM mirror to the account namespace before any network
        // request. Offline/bootstrap failure must never leave guest or another
        // account's settings visible.
        const isolatedSnapshot = await loadPersistedSnapshot();
        if (transitionToken !== ownerTransitionTokenRef.current) return false;
        const { mode, tintColor } = resolveSnapshotAppearance(isolatedSnapshot);
        setPersistedSnapshot(isolatedSnapshot);
        setActiveModeName(mode);
        setLaunchTintColor(tintColor);
        setSnapshotReady(true);
        if (!isSessionRunningRef.current) {
          commitDomOwnerGeneration(transitionGeneration, { kind: 'account', id: userId });
          setSnapshotVersion((version) => version + 1);
        }
        if (isSessionRunningRef.current) return false;
        return hydrateAccountState();
      })
      .then(async () => {
        if (transitionToken !== ownerTransitionTokenRef.current || isSessionRunningRef.current) return;
        const snapshot = await loadPersistedSnapshot();
        if (transitionToken !== ownerTransitionTokenRef.current) return;
        const { mode, tintColor } = resolveSnapshotAppearance(snapshot);
        setPersistedSnapshot(snapshot);
        setActiveModeName(mode);
        setLaunchTintColor(tintColor);
        commitDomOwnerGeneration(transitionGeneration, { kind: 'account', id: userId });
        setSnapshotVersion((version) => version + 1);
        setSnapshotReady(true);
        // This is deliberately set only after the owner has been remounted.
        // If auth changed during an active session, the next idle effect gets a
        // chance to remount instead of treating the transition as complete.
        hydratedUserIdRef.current = userId;
        ownerIntentUserIdRef.current = null;
        setPracticeSummary(await loadAccountPracticeSummary());
      })
      .catch(() => {});
  }, [authSession?.user.id, beginOwnerTransition, commitDomOwnerGeneration, isSessionRunning]);

  useEffect(() => {
    if (
      appState === 'active' &&
      authSession?.user.id &&
      isCommittedOwnerForAuth(authSession.user.id)
    ) {
      void flushSessionOutbox();
    }
  }, [appState, authSession?.user.id, isCommittedOwnerForAuth, isSessionRunning]);

  // AVAudioSession config now lives in useNativeSoundscape (react-native-audio-api
  // AudioManager, category 'playback') — a second library configuring the session
  // here would fight it.

  useEffect(() => {
    const sub = AppState.addEventListener('change', (next) => {
      setAppState(toBreathingAppState(next));
    });
    return () => sub.remove();
  }, []);

  useEffect(() => {
    return () => {
      deactivateKeepAwake(KEEP_AWAKE_TAG).catch(() => {});
    };
  }, []);

  const completionOwnerGeneration = domOwnerGeneration;

  // Stable handler identities so the DOM component's effects don't re-fire (and
  // double-tap haptics) on unrelated host re-renders. The DOM bridge requires
  // async callbacks.
  const handleSessionComplete = useCallback(async (
    seconds: number,
    stats: { totalMinutes: number; sessionsCompleted: number; sessionMode: string },
  ) => {
    // The native hook queues this until the webview's audio_state {active:false}
    // stop has completed, so the stop path cannot cut off or duplicate it.
    onSessionComplete();
    // A completion callback may arrive from the old WebView while auth is
    // switching. Stop native audio, but never show that old owner's receipt in
    // the newly selected account until its DOM instance has remounted.
    if (completionOwnerGeneration !== acceptedDomOwnerGenerationRef.current) return;
    const completionOwner = committedDomOwnerRef.current;
    const completionOwnerMatchesAuth = authSession?.user.id
      ? completionOwner?.kind === 'account' && completionOwner.id === authSession.user.id
      : completionOwner?.kind === 'guest';
    if (!completionOwnerMatchesAuth) return;
    fireCompletionHaptic();
    if (__DEV__) {
      console.log('[MOB-4b] handleSessionComplete fired — completion haptic');
    }

    setSummaryData({
      sessionSeconds: seconds,
      sessionMode: stats.sessionMode,
      totalMinutes: stats.totalMinutes,
      sessionsCompleted: stats.sessionsCompleted,
    });
  }, [authSession?.user.id, completionOwnerGeneration, onSessionComplete]);

  // Each DOM instance captures the mirror owner generation at render time.
  // Persist events arriving from an unmounted/old instance are ignored after an
  // owner transition, even if the old bridge callback fires late.
  const eventOwnerGeneration = domOwnerGeneration;
  const handleEvent = useCallback(async (name: string, params?: Record<string, any>) => {
    if (name === 'locale_change') {
      const next: unknown = params?.locale;
      if (next === null || isMobileLocaleId(next)) await setOverride(next);
      return;
    }
    const eventOwnerGenerationAccepted =
      eventOwnerGeneration === acceptedDomOwnerGenerationRef.current;
    const ownerTransitionPending = acceptedDomOwnerGenerationRef.current === null;
    const eventOwner = committedDomOwnerRef.current;
    const eventOwnerMatchesAuth = authSession?.user.id
      ? eventOwner?.kind === 'account' && eventOwner.id === authSession.user.id
      : eventOwner?.kind === 'guest';
    if (
      name === 'persist' &&
      !eventOwnerGenerationAccepted
    ) {
      return;
    }
    if (name === 'native_launch_ready') {
      if (!eventOwnerGenerationAccepted) return;
      const t0 =
        typeof params?.t0 === 'number' && Number.isFinite(params.t0)
          ? params.t0
          : Date.now();
      if (launchT0Ref.current === null) {
        launchT0Ref.current = t0;
      }
      if (launchReadyFallbackTimerRef.current) {
        clearTimeout(launchReadyFallbackTimerRef.current);
        launchReadyFallbackTimerRef.current = null;
      }
      setExperienceReady(true);
      return;
    }
    if (name === 'native_launch_settled') {
      if (!eventOwnerGenerationAccepted) return;
      if (launchReadyFallbackTimerRef.current) {
        clearTimeout(launchReadyFallbackTimerRef.current);
        launchReadyFallbackTimerRef.current = null;
      }
      if (topChromeTimerRef.current) {
        clearTimeout(topChromeTimerRef.current);
        topChromeTimerRef.current = null;
      }
      if (modesTimerRef.current) {
        clearTimeout(modesTimerRef.current);
        modesTimerRef.current = null;
      }
      if (launchT0Ref.current === null) {
        launchT0Ref.current = Date.now();
      }
      launchBackdropOpacity.stopAnimation();
      launchBackdropOpacity.setValue(0);
      setLaunchBackdropDone(true);
      if (!experienceReadyRef.current) {
        setExperienceReady(true);
      }
      launchSnappedRef.current = true;
      if (!topChromeRevealedRef.current) {
        topChromeRevealedRef.current = true;
        setTopChromeRevealed(true);
      } else if (!isSessionRunningRef.current) {
        accountButtonOpacity.stopAnimation();
        accountButtonOpacity.setValue(1);
      }
      if (!modesRevealedRef.current) {
        modesRevealedRef.current = true;
        setModesRevealed(true);
      }
      return;
    }
    if (name === 'page_viewed_breathing') {
      if (!experienceReadyRef.current && !launchReadyFallbackTimerRef.current) {
        launchReadyFallbackTimerRef.current = setTimeout(() => {
          launchReadyFallbackTimerRef.current = null;
          if (launchT0Ref.current === null) {
            launchT0Ref.current = Date.now();
          }
          setExperienceReady(true);
        }, 500);
      }
    }
    if (name === 'theme_change' && (params?.theme === 'light' || params?.theme === 'dark')) {
      setExperienceTheme(params.theme);
      return;
    }
    if (
      eventOwnerGenerationAccepted &&
      eventOwnerMatchesAuth &&
      (name === 'breathing_session_start' || name === 'mode_switch')
    ) {
      setSummaryData(null);
    }
    if (name === 'phase_haptic') {
      onPhase(params?.phase, params?.color);
      edgeGlowOpacity.stopAnimation();
      edgeGlowOpacity.setValue(0.32);
      Animated.timing(edgeGlowOpacity, {
        toValue: 0.18,
        duration: 380,
        useNativeDriver: true,
      }).start();
      firePhaseHaptic(params?.phase);
      return;
    }
    if (name === 'pace_haptic') {
      fireSelectionHaptic();
      return;
    }
    if (name === 'settings_open') {
      setSettingsOpen(params?.open === true);
      return;
    }
    if (name === 'keep_awake') {
      // Derive session running state from keep_awake so the mode tab hides
      // while a session is active. active=true on start/resume, false on
      // pause/stop/complete — confirmed via BreathingExperience.tsx:422-424.
      if (params?.active === true) {
        initialChromeSettledRef.current = true;
      }
      setIsSessionRunning(params?.active === true);
      try {
        if (params?.active) await activateKeepAwakeAsync(KEEP_AWAKE_TAG);
        else await deactivateKeepAwake(KEEP_AWAKE_TAG);
      } catch {
        // Non-fatal — keep-awake is best-effort.
      }
      return;
    }
    if (name === 'audio_state') {
      onAudioState(params ?? {});
      return;
    }
    if (name === 'breathing_session_start') {
      practiceIdRef.current = randomUUID();
      committedSecondsRef.current = 0;
    }
    if (name === 'breathing_session_end') {
      // The old DOM instance may finish the session after auth changed but
      // before the idle remount. Keep that event with the mounted owner; once
      // the new generation is accepted, late old callbacks are ignored.
      if (!eventOwnerGenerationAccepted && !ownerTransitionPending) return;
      const elapsedSeconds =
        typeof params?.seconds_elapsed === 'number'
          ? Math.max(0, Math.floor(params.seconds_elapsed))
          : 0;
      const reason = params?.reason as SessionEndReason | undefined;
      const mode = params?.mode as BreathingMode | undefined;
      const guestId = guestIdRef.current ?? (await getOrCreateGuestId());
      guestIdRef.current = guestId;
      const practiceId = practiceIdRef.current ?? randomUUID();
      practiceIdRef.current = practiceId;
      if (reason && mode) {
        const endedAt = new Date();
        const event = createSessionSegment({
          eventId: randomUUID(),
          practiceId,
          guestId,
          mode,
          reason,
          elapsedSeconds,
          previouslyCommittedSeconds: committedSecondsRef.current,
          endedAt,
          localDate: localCalendarDate(endedAt),
          clientVersion: getClientVersion(),
        });
        if (event) {
          await enqueueSessionEvent(event, eventOwner ?? undefined);
          committedSecondsRef.current = elapsedSeconds;
          if (
            authSession?.user.id &&
            eventOwner?.kind === 'account' &&
            eventOwner.id === authSession.user.id &&
            eventOwnerGenerationAccepted
          ) {
            void flushSessionOutbox();
          }
        }
      }
      if (reason === 'completed' || reason === 'mode_switched') {
        practiceIdRef.current = null;
        committedSecondsRef.current = 0;
      }
    }
    if (name === 'persist' && typeof params?.key === 'string') {
      const value = typeof params.value === 'string' ? params.value : null;
      if (
        params.key === RESONANCE_STORAGE_KEYS.SETTINGS &&
        value != null &&
        eventOwnerGenerationAccepted &&
        eventOwnerMatchesAuth
      ) {
        const parsed = parsePersistedJson(value);
        if (parsed) {
          const resolvedMode = resolvePersistedMode(
            parsed.mode ?? parsed.selectedMode ?? parsed.pattern,
          );
          if (resolvedMode) {
            setActiveModeName(resolvedMode);
          } else if (typeof parsed.mode === 'string') {
            setActiveModeName(parsed.mode);
          }
          const persistedColor = normalizeHexColor(parsed.color ?? parsed.themeColor);
          if (persistedColor) {
            setLaunchTintColor(persistedColor);
          } else if (resolvedMode) {
            setLaunchTintColor(BREATHING_PATTERNS[resolvedMode].color);
          }
          if (typeof parsed.speed === 'number') {
            onSpeedMultiplier(parsed.speed);
          }
          if (typeof parsed.binauralEnabled === 'boolean') {
            onBinauralEnabled(parsed.binauralEnabled);
          }
        }
      }
      await mirrorPersist(params.key, value, eventOwnerGeneration);
      if (
        params.key === RESONANCE_STORAGE_KEYS.SETTINGS &&
        value != null &&
        eventOwnerGenerationAccepted &&
        eventOwnerMatchesAuth &&
        authSession?.user.id
      ) {
        void enqueueSettingsSync(value).then((queued) => {
          if (queued) void flushSessionOutbox();
        });
      }
      return;
    }
    if (GA4_FORWARDED_EVENTS.has(name)) {
      fireGA4Event(name, params ?? {});
    }
  }, [
    accountButtonOpacity,
    authSession?.user.id,
    edgeGlowOpacity,
    eventOwnerGeneration,
    launchBackdropOpacity,
    onAudioState,
    onBinauralEnabled,
    onPhase,
    onSpeedMultiplier,
    setOverride,
  ]);

  // Match the native safe-area backdrop to the experience's --background token
  // (light: cream 32 72% 97%, dark: warm 20 34% 10%) so there's no black strip.
  const baseBackdrop = experienceTheme === 'light' ? '#fdf8f2' : '#221711';
  const resolvedActiveMode = resolvePersistedMode(activeModeName) ?? ModeName.Box;
  const modeColor = launchTintColor ?? BREATHING_PATTERNS[resolvedActiveMode].color;
  const backdrop = isSessionRunning ? blendHex(baseBackdrop, modeColor, 0.16) : baseBackdrop;
  const screenBackdrop = backdrop;
  const statusBarStyle: 'light' | 'dark' = experienceTheme === 'light' ? 'dark' : 'light';
  const analyticsConsentSheetVisible =
    ready &&
    experienceReady &&
    USAGE_ANALYTICS_AVAILABLE &&
    (analyticsConsent === null || privacyChoicesOpen);

  const handleDismissSummary = useCallback(() => {
    setSummaryData(null);
  }, []);

  const modesRef = useRef<ModeLibraryHandle>(null);
  const [backRequest, setBackRequest] = useState<BreathingBackRequest>();
  useFocusEffect(useCallback(() => {
    if (Platform.OS !== 'android') return;
    const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
      const action = androidBackAction({
        consentVisible: analyticsConsentSheetVisible,
        canDismissConsent: analyticsConsent != null,
        accountOpen,
        modesExpanded: modesRef.current?.expanded ?? false,
        summaryVisible: summaryData != null,
        settingsOpen,
        running: isSessionRunning,
      });
      switch (action) {
        case 'system': return false;
        case 'close-privacy': setPrivacyChoicesOpen(false); break;
        case 'close-account': setAccountOpen(false); break;
        case 'collapse-modes': modesRef.current?.collapse(); break;
        case 'dismiss-summary': handleDismissSummary(); break;
        case 'close-settings':
        case 'pause':
          setBackRequest(previous => ({ id: (previous?.id ?? 0) + 1, action }));
          break;
      }
      return true;
    });
    return () => subscription.remove();
  }, [accountOpen, analyticsConsent, analyticsConsentSheetVisible, handleDismissSummary,
    isSessionRunning, settingsOpen, summaryData]));

  const handleOpenAccount = useCallback(() => {
    // Opening account controls is a deliberate next action. Registered users'
    // saved-practice banner should not reappear after the sheet closes.
    const userId = authSession?.user.id ?? null;
    const ownerReady = isCommittedOwnerForAuth(userId);
    if (userId) setSummaryData(null);
    setAccountOpen(true);
    // Do not read the previous account's summary while the DOM owner is still
    // active or an auth transition is pending. The owner effect will populate
    // it after the idle remount commits the current account.
    if (ownerReady) {
      void loadAccountPracticeSummary().then(setPracticeSummary);
    }
    if (userId && ownerReady) {
      void hydrateAccountState().then(async (hydrated) => {
        if (hydrated) setPracticeSummary(await loadAccountPracticeSummary());
      });
    }
  }, [authSession?.user.id, isCommittedOwnerForAuth]);

  const handleAnalyticsConsent = useCallback(async (next: AnalyticsConsent) => {
    setAnalyticsConsentState(next);
    setPrivacyChoicesOpen(false);
    await setAnalyticsConsent(next);
  }, []);

  const handleSelectMode = useCallback((mode: ModeName) => {
    const from = activeModeName ?? ModeName.Box;
    fireGA4Event('mode_switch', { from, to: mode });
    setSelectedMode(mode);
    // Update local checkmark immediately so the sheet reflects the choice
    // before the webview's next persist flush.
    setActiveModeName(mode);
    setLaunchTintColor(BREATHING_PATTERNS[mode].color);
  }, [activeModeName]);

  return (
    <View style={[styles.container, { backgroundColor: screenBackdrop }]}>
      <Stack.Screen options={{ headerShown: false }} />
      <StatusBar style={statusBarStyle} animated />
      <Animated.View
        pointerEvents="none"
        style={[StyleSheet.absoluteFill, { backgroundColor: modeColor, opacity: edgeGlowOpacity }]}
      />
      <SafeAreaView style={styles.safeArea} edges={[]}>
        {snapshotReady && ready ? (
          <BreathingExperienceDom
            key={snapshotVersion}
            backRequest={backRequest}
            dom={{
              style: { flex: 1, backgroundColor: baseBackdrop },
              contentInsetAdjustmentBehavior: 'never',
              automaticallyAdjustContentInsets: false,
              automaticallyAdjustsScrollIndicatorInsets: false,
              showsVerticalScrollIndicator: false,
              showsHorizontalScrollIndicator: false,
              contentInset: { top: 0, right: 0, bottom: 0, left: 0 },
            }}
            locale={locale}
            localeOverride={override}
            forcedTheme={theme}
            reduceMotion={reduceMotion}
            fontScale={fontScale}
            appState={appState}
            isNativeApp
            safeAreaInsets={safeAreaInsets}
            initialPersistedSnapshot={persistedSnapshot}
            // MOB-5: Only pass initialMode when the user explicitly selected one
            // from the sheet. On launch this is undefined so the webview loads
            // from saved resonance_settings (mode choice survives relaunch).
            initialMode={selectedMode}
            onSessionComplete={handleSessionComplete}
            onEvent={handleEvent}
          />
        ) : null}
        {!launchBackdropDone && (
          <Animated.View
            pointerEvents="none"
            style={[
              StyleSheet.absoluteFill,
              styles.launchBackdrop,
              { backgroundColor: baseBackdrop, opacity: launchBackdropOpacity },
            ]}
          />
        )}
        {summaryData != null && (
          <CompletionSummary
            data={summaryData}
            theme={experienceTheme}
            isAuthenticated={Boolean(authSession?.user.id)}
            safeAreaTop={safeAreaInsets.top}
            onDismiss={handleDismissSummary}
          />
        )}
        <Animated.View
          pointerEvents={topChromeVisible ? 'auto' : 'none'}
          style={[
            styles.accountButtonWrap,
            // Mirror the webview header geometry (paddingTop: safeArea.top + 24,
            // horizontal inset 24) so this native button aligns with the
            // webview-rendered settings button in the opposite corner.
            {
              top: safeAreaInsets.top + 24,
              opacity: accountButtonOpacity,
            },
          ]}
        >
          <Pressable
            onPress={handleOpenAccount}
            accessibilityRole="button"
            accessibilityLanguage={bcp47}
            accessibilityLabel={tShell(authSession?.user ? 'account_open' : 'sign_in_to_sync')}
            accessibilityElementsHidden={!topChromeVisible}
            style={[
              styles.accountButton,
              {
                backgroundColor: experienceTheme === 'dark' ? 'rgba(49,31,24,0.78)' : 'rgba(255,249,243,0.82)',
                borderColor: experienceTheme === 'dark' ? '#604536' : '#e3cdbb',
              },
            ]}
          >
            {authSession?.user ? (
              <Image
                source={accountAvatarUri(authSession.user)}
                style={styles.accountImage}
                contentFit="cover"
                alt={tShell('account_portrait')}
              />
            ) : (
              <View style={styles.guestPortrait}>
                <View style={[styles.guestHead, { borderColor: experienceTheme === 'dark' ? '#f0dac8' : '#5a3826' }]} />
                <View style={[styles.guestShoulders, { borderColor: experienceTheme === 'dark' ? '#f0dac8' : '#5a3826' }]} />
              </View>
            )}
          </Pressable>
        </Animated.View>
        {USAGE_ANALYTICS_AVAILABLE && (
          <Animated.View
            pointerEvents={topChromeVisible ? 'auto' : 'none'}
            style={[
              styles.privacyButtonWrap,
              {
                top: safeAreaInsets.top + 78,
                opacity: accountButtonOpacity,
              },
            ]}
          >
            <Pressable
              onPress={() => setPrivacyChoicesOpen(true)}
              accessibilityRole="button"
              accessibilityLanguage={bcp47}
              accessibilityLabel={tShell('privacy_choices_open')}
              accessibilityElementsHidden={!topChromeVisible}
              style={[
                styles.privacyButton,
                {
                  backgroundColor:
                    experienceTheme === 'dark'
                      ? 'rgba(49,31,24,0.78)'
                      : 'rgba(255,249,243,0.82)',
                  borderColor: experienceTheme === 'dark' ? '#604536' : '#e3cdbb',
                },
              ]}
            >
              <Text
                style={[
                  styles.privacyButtonLabel,
                  { color: experienceTheme === 'dark' ? '#f0dac8' : '#5a3826' },
                ]}
              >
                {tShell('privacy')}
              </Text>
            </Pressable>
          </Animated.View>
        )}
        <ModeLibrarySheet
          ref={modesRef}
          theme={experienceTheme}
          hidden={isSessionRunning || settingsOpen}
          launchRevealed={experienceReady && modesRevealed}
          launchFadeDurationMs={
            launchSnappedRef.current
              ? 0
              : scaleLaunchMs(
                  reduceMotion
                    ? LAUNCH_TIMING.REDUCED_MOTION_FADE_MS
                    : LAUNCH_TIMING.CHROME_DURATION_MS,
                )
          }
          activeModeName={activeModeName}
          onSelectMode={handleSelectMode}
        />
        {/* A closed Android backdrop can intercept the WebView's first tap. */}
        <View
          style={[StyleSheet.absoluteFill, styles.accountLayer]}
          pointerEvents={accountOpen ? 'box-none' : 'none'}
          accessibilityElementsHidden={!accountOpen}
          importantForAccessibility={accountOpen ? 'auto' : 'no-hide-descendants'}
        >
          <AccountSheet
            open={accountOpen}
            theme={experienceTheme}
            user={authSession?.user ?? null}
            practice={practiceSummary}
            onClose={() => setAccountOpen(false)}
          />
        </View>
        {analyticsConsentSheetVisible && (
          <View
            style={styles.analyticsConsentBackdrop}
            accessibilityViewIsModal
          >
            <View
              style={[
                styles.analyticsConsentCard,
                {
                  backgroundColor: experienceTheme === 'dark' ? '#311f18' : '#fff9f3',
                  borderColor: experienceTheme === 'dark' ? '#604536' : '#e3cdbb',
                },
              ]}
            >
              <Text
                accessibilityRole="header"
                style={[
                  styles.analyticsConsentTitle,
                  { color: experienceTheme === 'dark' ? '#f0dac8' : '#3b2418' },
                ]}
              >
                {tShell('privacy_choices')}
              </Text>
              <Text
                style={[
                  styles.analyticsConsentBody,
                  { color: experienceTheme === 'dark' ? '#e5cfc1' : '#654b3b' },
                ]}
              >
                {tShell('analytics_consent_body')}
              </Text>
              <Pressable
                onPress={() => void handleAnalyticsConsent('granted')}
                accessibilityRole="button"
                accessibilityLanguage={bcp47}
                accessibilityLabel={tShell(analyticsConsent === 'granted' ? 'analytics_keep_on' : 'analytics_allow_usage')}
                style={[
                  styles.analyticsConsentPrimary,
                  { backgroundColor: experienceTheme === 'dark' ? '#e58f6e' : '#b85d3c' },
                ]}
              >
                <Text style={styles.analyticsConsentPrimaryLabel}>
                  {tShell(analyticsConsent === 'granted' ? 'analytics_keep_on' : 'analytics_allow')}
                </Text>
              </Pressable>
              <Pressable
                onPress={() => void handleAnalyticsConsent('denied')}
                accessibilityRole="button"
                accessibilityLanguage={bcp47}
                accessibilityLabel={
                  tShell(analyticsConsent === 'granted' ? 'analytics_turn_off' : 'analytics_keep_off')
                }
                style={styles.analyticsConsentSecondary}
              >
                <Text
                  style={[
                    styles.analyticsConsentSecondaryLabel,
                    { color: experienceTheme === 'dark' ? '#f0dac8' : '#5a3826' },
                  ]}
                >
                  {tShell(analyticsConsent === 'granted' ? 'analytics_turn_off' : 'analytics_keep_off')}
                </Text>
              </Pressable>
            </View>
          </View>
        )}
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  accountLayer: { zIndex: 100 },
  container: { flex: 1, backgroundColor: '#000' },
  safeArea: { flex: 1 },
  launchBackdrop: {
    zIndex: 200,
  },
  accountButtonWrap: {
    position: 'absolute',
    left: 24,
    zIndex: 95,
  },
  privacyButtonWrap: {
    position: 'absolute',
    right: 24,
    zIndex: 95,
  },
  privacyButton: {
    minHeight: 34,
    paddingHorizontal: 12,
    borderRadius: 17,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: 'center',
    justifyContent: 'center',
  },
  privacyButtonLabel: { fontSize: 12, fontWeight: '600' },
  analyticsConsentBackdrop: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    zIndex: 300,
    backgroundColor: 'rgba(20, 10, 6, 0.58)',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 24,
  },
  analyticsConsentCard: {
    width: '100%',
    maxWidth: 420,
    borderRadius: 28,
    borderWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: 24,
    paddingVertical: 26,
    shadowColor: '#000',
    shadowOpacity: 0.2,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 8 },
    elevation: 8,
  },
  analyticsConsentTitle: {
    fontSize: 23,
    fontWeight: '700',
    letterSpacing: -0.3,
  },
  analyticsConsentBody: {
    marginTop: 12,
    fontSize: 15,
    lineHeight: 22,
  },
  analyticsConsentPrimary: {
    minHeight: 48,
    marginTop: 22,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 16,
  },
  analyticsConsentPrimaryLabel: {
    color: '#fff9f3',
    fontSize: 15,
    fontWeight: '700',
  },
  analyticsConsentSecondary: {
    minHeight: 44,
    marginTop: 8,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 16,
  },
  analyticsConsentSecondaryLabel: {
    fontSize: 15,
    fontWeight: '600',
    textDecorationLine: 'underline',
  },
  accountButton: {
    width: 42,
    height: 42,
    borderRadius: 21,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: 'center',
    justifyContent: 'center',
  },
  accountImage: { width: 38, height: 38, borderRadius: 19 },
  guestPortrait: { width: 24, height: 24, alignItems: 'center' },
  guestHead: { width: 8, height: 8, borderRadius: 4, borderWidth: 1.5 },
  guestShoulders: { width: 17, height: 9, marginTop: 3, borderTopLeftRadius: 9, borderTopRightRadius: 9, borderWidth: 1.5, borderBottomWidth: 0 },
});
