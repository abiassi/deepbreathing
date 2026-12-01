import { stripLocalePrefix } from '@/i18n';
import { resolveRuntimeModeLabel, type RuntimePhraseBundle } from './runtime-phrases';
import { ModeName } from './types';

export const QUICK_CYCLE_MODES: readonly ModeName[] = [
  ModeName.Box,
  ModeName.Relax,
  ModeName.Coherent,
  ModeName.Sigh,
  ModeName.PursedLip,
  ModeName.Belly,
];

const CONCISE_EN_MODE_LABELS: Record<ModeName, string> = {
  [ModeName.Box]: 'Box Breathing',
  [ModeName.Relax]: '4-7-8 Relax',
  [ModeName.Coherent]: 'Coherent',
  [ModeName.Sigh]: 'Sigh',
  [ModeName.WimHof]: 'Wim Hof',
  [ModeName.PursedLip]: 'Pursed Lip',
  [ModeName.NadiShodhana]: 'Nadi Shodhana',
  [ModeName.Ujjayi]: 'Ujjayi',
  [ModeName.Belly]: 'Belly',
  [ModeName.Buteyko]: 'Buteyko',
  [ModeName.Tummo]: 'Tummo',
  [ModeName.BreathOfFire]: 'Breath of Fire',
};

const TECHNIQUE_LANDING_PATHS = new Set<string>([
  '/box-breathing-app',
  '/4-7-8-breathing-timer',
  '/coherent-breathing-app',
  '/4-7-8-breathing-for-insomnia',
  '/physiological-sigh-panic-attack',
  '/box-breathing-before-presentation',
]);

export function isTechniqueSpecificPath(pathname: string): boolean {
  const stripped = stripLocalePrefix(pathname).replace(/\/+$/, '') || '/';
  return (
    (stripped.startsWith('/breathe/') && stripped.length > '/breathe/'.length) ||
    TECHNIQUE_LANDING_PATHS.has(stripped)
  );
}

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
  locale,
  bundle,
}: {
  mode: ModeName;
  locale: string;
  bundle?: RuntimePhraseBundle;
}): string {
  const baseLocale = locale.toLowerCase().split('-')[0];
  return baseLocale === 'en'
    ? CONCISE_EN_MODE_LABELS[mode]
    : resolveRuntimeModeLabel(locale, mode, bundle);
}
