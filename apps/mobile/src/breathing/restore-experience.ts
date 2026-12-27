import type { StudioSoundscape } from '@resonance/audio';
import { BREATHING_PATTERNS, ModeName, MIN_SPEED, MAX_SPEED, clampSpeed, sanitizeModePresets, type ModePreset } from '@resonance/domain';

import { parsePersistedJson, resolvePersistedItem, restoreExperiencePreferences } from './persist-seed';
import { hydrateTotalSeconds } from './practice-stats';
import { RESONANCE_STORAGE_KEYS, type ResonancePersistedSnapshot } from './resonance-mirror';

export const DEFAULT_DURATION = 60;
const MAX_DURATION = 600;

const MODE_VALUES = Object.values(ModeName) as ModeName[];

// Older builds persisted short ids, the current catalog stores the display name.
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

export function resolvePersistedMode(raw: unknown): ModeName | null {
  if (typeof raw !== 'string') return null;
  if (MODE_VALUES.includes(raw as ModeName)) return raw as ModeName;
  const normalized = raw.trim().toLowerCase().replace(/[\s_-]+/g, '');
  return LEGACY_MODE_ALIASES[normalized] ?? null;
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
  Boolean(value && typeof value === 'object' && !Array.isArray(value));

const finiteNumber = (raw: unknown): number | null => {
  const value = typeof raw === 'number' ? raw : typeof raw === 'string' ? Number(raw) : NaN;
  return Number.isFinite(value) ? value : null;
};

function restorePresets(raw: unknown): Record<string, ModePreset> {
  if (!isRecord(raw)) return {};
  const canonical = Object.entries(raw).flatMap(([name, value]) => {
    const mode = resolvePersistedMode(name);
    return mode ? [[mode, value]] : [];
  });
  return sanitizeModePresets(Object.fromEntries(canonical), Object.keys(BREATHING_PATTERNS));
}

function restoreSpeed(settings: Record<string, unknown>): number {
  if (isRecord(settings.phaseSpeeds)) {
    // Earlier builds stored one speed per phase.
    const speeds = [settings.phaseSpeeds.inhale, settings.phaseSpeeds.hold, settings.phaseSpeeds.exhale]
      .map(finiteNumber)
      .filter((value) => value !== null);
    return clampSpeed(speeds.length ? speeds.reduce((a, b) => a + b, 0) / speeds.length : 1);
  }
  return clampSpeed(finiteNumber(settings.speed ?? settings.speedMultiplier ?? settings.pace) ?? 1);
}

function restoreDuration(raw: unknown): number | null {
  if (raw === null) return null;
  const value = finiteNumber(raw);
  return value === null || value <= 0 ? DEFAULT_DURATION : Math.min(value, MAX_DURATION);
}

/** Everything the breathing screen remembers between launches, from the native mirror. */
export function restoreExperience(snapshot: ResonancePersistedSnapshot | undefined, chosenMode?: ModeName) {
  const read = (key: string) => resolvePersistedItem(key, null, snapshot);
  const settings = parsePersistedJson(read(RESONANCE_STORAGE_KEYS.SETTINGS));
  const stats = parsePersistedJson(read(RESONANCE_STORAGE_KEYS.STATS));
  const mode = chosenMode
    ?? resolvePersistedMode(settings?.mode ?? settings?.selectedMode ?? settings?.pattern)
    ?? ModeName.Box;
  const presets = restorePresets(settings?.modePresets);
  const preset: ModePreset = presets[mode] ?? {
    speed: settings ? restoreSpeed(settings) : 1,
    duration: restoreDuration(settings?.duration ?? settings?.selectedDuration ?? settings?.selectedDurationSec),
  };
  return {
    ...restoreExperiencePreferences(settings, read(RESONANCE_STORAGE_KEYS.THEME)),
    mode,
    presets,
    speed: preset.speed,
    duration: preset.duration,
    stats: {
      totalSeconds: hydrateTotalSeconds(
        finiteNumber(stats?.totalMinutes) ?? 0,
        finiteNumber(stats?.totalSeconds) ?? undefined,
      ),
      sessionsCompleted: Math.max(0, Math.floor(finiteNumber(stats?.sessionsCompleted) ?? 0)),
    },
  };
}

export interface PracticeSetup {
  mode: ModeName;
  duration: number | null;
  speed: number;
  muted: boolean;
  soundscape: StudioSoundscape;
}

export function parseReminderSetup(raw: string | null): PracticeSetup | null {
  if (!raw) return null;
  try {
    const { mode, duration, speed, muted, soundscape } = JSON.parse(raw);
    if (!Object.values(ModeName).includes(mode) ||
        !(duration === null || (Number.isFinite(duration) && duration > 0 && duration <= MAX_DURATION)) ||
        !Number.isFinite(speed) || speed < MIN_SPEED || speed > MAX_SPEED ||
        typeof muted !== 'boolean' || (soundscape !== 'ambient' && soundscape !== 'melodic')) return null;
    return { mode, duration, speed, muted, soundscape };
  } catch {
    return null;
  }
}
