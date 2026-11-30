import { BREATHING_PATTERNS } from './constants';
import { resolveRuntimeModeLabel } from './runtime-phrases';
import { ModeName } from './types';

export const QUICK_CYCLE_MODES: readonly ModeName[] = [
  ModeName.Box,
  ModeName.Relax,
  ModeName.Coherent,
  ModeName.Sigh,
  ModeName.PursedLip,
  ModeName.Belly,
];

export function getStepperModes(initialMode: ModeName, activeMode: ModeName): ModeName[] {
  const modes: ModeName[] = [...QUICK_CYCLE_MODES];
  if (!modes.includes(initialMode)) {
    modes.unshift(initialMode);
  }
  if (!modes.includes(activeMode)) {
    modes.unshift(activeMode);
  }
  return modes;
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
  if (mode === initialMode && modeDisplayName) {
    return modeDisplayName;
  }
  return locale === 'en'
    ? BREATHING_PATTERNS[mode].name
    : resolveRuntimeModeLabel(locale, mode);
}
