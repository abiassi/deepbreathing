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

const SLUG_MODE_LABEL_OVERRIDES: Readonly<Record<string, string>> = {
  '9d-breathwork': '9D Breathwork',
  'hope-cartel-9d-breathwork': '9D Breathwork',
};

export function resolveModeLabelOverride(slug: string): string | undefined {
  return SLUG_MODE_LABEL_OVERRIDES[slug];
}

export function formatActivePatternTag({
  mode,
  locale,
  bundle,
  modeLabelOverride,
}: {
  mode: ModeName;
  locale: string;
  bundle?: RuntimePhraseBundle;
  modeLabelOverride?: string;
}): string {
  if (modeLabelOverride) {
    return modeLabelOverride;
  }
  const baseLocale = locale.toLowerCase().split('-')[0];
  return baseLocale === 'en'
    ? CONCISE_EN_MODE_LABELS[mode]
    : resolveRuntimeModeLabel(locale, mode, bundle);
}

export function resolveModeOptionLabel({
  mode,
  defaultMode,
  locale,
  bundle,
  modeLabelOverride,
}: {
  mode: ModeName;
  defaultMode?: ModeName;
  locale: string;
  bundle?: RuntimePhraseBundle;
  modeLabelOverride?: string;
}): string {
  if (modeLabelOverride && mode === defaultMode) {
    return modeLabelOverride;
  }
  return resolveRuntimeModeLabel(locale, mode, bundle);
}
