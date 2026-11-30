import { BREATHING_PATTERNS, WIM_HOF_PROTOCOL } from './constants';
import { resolveRuntimeModeLabel } from './runtime-phrases';
import { ModeName } from './types';

export const RESONANCE_SELECT_MODE_EVENT = 'resonance:select-mode';
export const RESONANCE_STATE_EVENT = 'resonance:state';

export interface ResonanceSelectModeDetail {
  mode: ModeName;
  duration?: number;
  source?: string;
}

export interface ResonanceStateDetail {
  mode: ModeName;
  duration: number | null;
  running: boolean;
}

declare global {
  interface Window {
    __resonancePendingMode?: ResonanceSelectModeDetail | null;
  }
}

export function isModeName(value: unknown): value is ModeName {
  return typeof value === 'string' && value in BREATHING_PATTERNS;
}

export function formatPatternCadence(mode: ModeName): string {
  if (mode === ModeName.WimHof) {
    return `${WIM_HOF_PROTOCOL.powerBreathCount}×${WIM_HOF_PROTOCOL.rounds}`;
  }
  const pattern = BREATHING_PATTERNS[mode];
  const inhale = pattern.inhale2 ? `${pattern.inhale}+${pattern.inhale2}` : `${pattern.inhale}`;
  if (pattern.holdIn > 0 && pattern.holdOut > 0) {
    return `${inhale}-${pattern.holdIn}-${pattern.exhale}-${pattern.holdOut}`;
  }
  if (pattern.holdIn > 0) {
    return `${inhale}-${pattern.holdIn}-${pattern.exhale}`;
  }
  if (pattern.holdOut > 0) {
    return pattern.inhale2
      ? `${inhale}-${pattern.exhale}-${pattern.holdOut}`
      : `${inhale}-0-${pattern.exhale}-${pattern.holdOut}`;
  }
  return `${inhale}-${pattern.exhale}`;
}

export function formatActivePatternTag({
  mode,
  initialMode,
  locale,
  modeDisplayName,
}: {
  mode: ModeName;
  initialMode: ModeName;
  locale: string;
  modeDisplayName?: string;
}): string {
  const name =
    mode === initialMode && modeDisplayName
      ? modeDisplayName
      : locale === 'en'
        ? BREATHING_PATTERNS[mode].name
        : resolveRuntimeModeLabel(locale, mode);
  const cadence = formatPatternCadence(mode);
  return name.includes(cadence) ? name : `${name} · ${cadence}`;
}

export function requestResonanceMode(detail: ResonanceSelectModeDetail): void {
  if (typeof window === 'undefined') return;
  window.__resonancePendingMode = detail;
  window.dispatchEvent(new CustomEvent<ResonanceSelectModeDetail>(RESONANCE_SELECT_MODE_EVENT, { detail }));
}

export function consumePendingResonanceMode(): ResonanceSelectModeDetail | null {
  if (typeof window === 'undefined') return null;
  const pending = window.__resonancePendingMode ?? null;
  window.__resonancePendingMode = null;
  return pending;
}

export function readCurrentResonanceMode(): ModeName | null {
  if (typeof document === 'undefined') return null;
  const mode = document.body.dataset.resonanceMode;
  return isModeName(mode) ? mode : null;
}
