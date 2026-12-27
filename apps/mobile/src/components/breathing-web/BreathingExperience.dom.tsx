"use dom";
import type { PracticeSetup } from '../../breathing/restore-experience';
import './breathing-web.css';

import BreathingExperience from './BreathingExperience';
import type { ModeName } from './types';
import type { ResonancePersistedSnapshot } from '../../breathing/resonance-mirror';
import type { MobileLocaleId } from '../../i18n/generated-translations';
import type { BreathingBackRequest } from '../../breathing/android-back';

interface BreathingExperienceDomProps {
  dom: import('expo/dom').DOMProps;
  locale?: string;
  localeOverride?: MobileLocaleId | null;
  forcedTheme?: 'light' | 'dark';
  initialMode?: ModeName;
  initialDuration?: number | null;
  appState?: 'active' | 'background';
  backRequest?: BreathingBackRequest;
  isNativeApp?: boolean;
  reduceMotion?: boolean;
  largeText?: boolean;
  fontScale?: number;
  safeAreaInsets?: { top: number; right: number; bottom: number; left: number };
  initialPersistedSnapshot?: ResonancePersistedSnapshot;
  onSessionComplete?: (
    seconds: number,
    stats: { totalMinutes: number; sessionsCompleted: number; sessionMode: string; setup?: PracticeSetup },
  ) => Promise<void>;
  onEvent?: (name: string, params?: Record<string, any>) => Promise<void>;
}

export default function BreathingExperienceDom({
  locale,
  localeOverride,
  forcedTheme,
  initialMode,
  initialDuration,
  appState,
  backRequest,
  reduceMotion,
  largeText,
  fontScale,
  safeAreaInsets,
  initialPersistedSnapshot,
  onSessionComplete,
  onEvent,
}: BreathingExperienceDomProps) {
  return (
    <div
      style={{
        width: '100%',
        height: '100dvh',
        backgroundColor: forcedTheme === 'dark' ? '#221711' : '#fdf8f2',
      }}
    >
      <BreathingExperience
        locale={locale}
        localeOverride={localeOverride}
        forcedTheme={forcedTheme}
        initialMode={initialMode}
        initialDuration={initialDuration}
        appState={appState}
        backRequest={backRequest}
        isNativeApp
        reduceMotion={reduceMotion}
        largeText={largeText}
        fontScale={fontScale}
        safeAreaInsets={safeAreaInsets}
        initialPersistedSnapshot={initialPersistedSnapshot}
        onSessionComplete={onSessionComplete}
        onEvent={onEvent}
      />
    </div>
  );
}
