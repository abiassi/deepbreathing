'use client';

import { supportsStudio, type StudioSoundscape } from '@resonance/audio';
import React, { useEffect, useState } from 'react';
import {
  Activity,
  Bell,
  ChevronDown,
  Gauge,
  Headphones,
  Monitor,
  Moon,
  Rabbit,
  Sun,
  Turtle,
  Volume1,
  Volume2,
  VolumeX,
  Waves,
  Wind,
  X,
} from 'lucide-react';
import { multiplierToSlider, sliderToMultiplier, speedOf } from '@resonance/domain';
import { Sheet, SheetClose, SheetContent, SheetHeader, SheetTitle } from '@/components/ui/sheet';
import { ConversionNudge } from '@/components/auth/conversion-nudge';
import { BREATHING_PATTERNS, WIM_HOF_PROTOCOL } from '../constants';
import { ModeName } from '../types';
import { type RuntimePhraseKey } from '../runtime-phrases';
import { resolveModeOptionLabel } from '../active-pattern-tag';
import { useRuntimePhraseBundle } from '../runtime-phrases-provider';
import {
  BreathCalibrator,
  type CalibrationResult,
  formatCadencePreview,
} from './BreathCalibrator';

export type SoundPreset = 'off' | 'chimes' | 'ambient' | 'deep';
export type ThemePreference = 'system' | 'light' | 'dark';
export type PacePresetId = 'easier' | 'standard' | 'deeper';

export const SOUND_PRESETS: ReadonlyArray<{
  id: SoundPreset;
  labelKey: RuntimePhraseKey;
  descKey: RuntimePhraseKey;
}> = [
  { id: 'off', labelKey: 'ui.sound_preset_off', descKey: 'ui.sound_desc_off' },
  { id: 'chimes', labelKey: 'ui.sound_preset_chimes', descKey: 'ui.sound_desc_chimes' },
  { id: 'ambient', labelKey: 'ui.sound_preset_ambient', descKey: 'ui.sound_desc_ambient' },
  { id: 'deep', labelKey: 'ui.sound_preset_deep', descKey: 'ui.sound_desc_deep' },
];

export const PACE_PRESETS: ReadonlyArray<{
  id: PacePresetId;
  multiplier: number;
  labelKey: RuntimePhraseKey;
}> = [
  { id: 'easier', multiplier: 0.8, labelKey: 'ui.pace_easier' },
  { id: 'standard', multiplier: 1.0, labelKey: 'ui.pace_standard' },
  { id: 'deeper', multiplier: 1.3, labelKey: 'ui.pace_deeper' },
];

const VALID_SOUND_PRESETS: ReadonlySet<string> = new Set(['off', 'chimes', 'ambient', 'deep']);

const HIDE_UNLESS_ACTIVE_MODES: ReadonlyArray<ModeName> = [
  ModeName.WimHof,
  ModeName.Tummo,
  ModeName.BreathOfFire,
  ModeName.NadiShodhana,
  ModeName.Ujjayi,
  ModeName.Buteyko,
];

export function isSoundPreset(value: unknown): value is SoundPreset {
  return typeof value === 'string' && VALID_SOUND_PRESETS.has(value);
}

/**
 * Resolve the active sound preset from persisted `resonance_settings` and URL overrides,
 * maintaining full backward compatibility with legacy `muted` and `binauralEnabled` booleans.
 */
export function resolveInitialSoundPreset(
  saved: Record<string, unknown> | null | undefined,
  binauralFromUrl?: boolean,
): SoundPreset {
  let preset: SoundPreset = 'ambient';

  if (saved) {
    if (isSoundPreset(saved.soundPreset)) {
      preset = saved.soundPreset;
    } else if (saved.muted === true) {
      preset = 'off';
    } else if (typeof saved.binauralEnabled === 'boolean') {
      preset = saved.binauralEnabled ? 'deep' : 'ambient';
    }
  }

  if (binauralFromUrl === true) {
    return 'deep';
  }
  if (binauralFromUrl === false && preset === 'deep') {
    return 'ambient';
  }

  return preset;
}

export const DEFAULT_VOLUME = 1;

export function resolveInitialVolume(
  saved: Record<string, unknown> | null | undefined,
): number {
  if (saved && typeof saved.volume === 'number' && Number.isFinite(saved.volume)) {
    return Math.min(1, Math.max(0, Math.round(saved.volume * 100) / 100));
  }
  return DEFAULT_VOLUME;
}

interface QuickControlsSheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  isRunning: boolean;
  sessionSeconds: number;
  activeMode: ModeName;
  defaultMode?: ModeName;
  modeLabelOverride?: string;
  locale?: string;
  runtimeLocale: string;
  themeColor: string;
  soundscape: StudioSoundscape;
  onSoundscapeChange: (value: StudioSoundscape) => void;
  soundPreset: SoundPreset;
  onSoundPresetChange: (preset: SoundPreset) => void;
  volume: number;
  onVolumeChange: (volume: number) => void;
  speedMultiplier: number;
  onSpeedChange: (multiplier: number) => void;
  onCalibrateApply: (result: CalibrationResult) => void;
  onModeSelect: (mode: ModeName) => void;
  themePreference: ThemePreference;
  onThemePreferenceChange: (pref: ThemePreference) => void;
  aiReasoning: string | null;
  onDismissAiReasoning: () => void;
  showSettingsNudge: boolean;
  isAuthenticated: boolean;
  onSignInFromNudge: () => void;
  onDismissNudge: () => void;
  getSafePhrase: (key: RuntimePhraseKey, vars?: Record<string, string | number>) => string;
}

const SOUND_ICON_MAP: Record<SoundPreset, React.ReactNode> = {
  off: <VolumeX size={14} aria-hidden />,
  chimes: <Bell size={14} aria-hidden />,
  ambient: <Waves size={14} aria-hidden />,
  deep: <Headphones size={14} aria-hidden />,
};

export const QuickControlsSheet: React.FC<QuickControlsSheetProps> = ({
  open,
  onOpenChange,
  isRunning,
  sessionSeconds,
  activeMode,
  defaultMode,
  modeLabelOverride,
  locale,
  runtimeLocale,
  themeColor,
  soundscape,
  onSoundscapeChange,
  soundPreset,
  onSoundPresetChange,
  volume,
  onVolumeChange,
  speedMultiplier,
  onSpeedChange,
  onCalibrateApply,
  onModeSelect,
  themePreference,
  onThemePreferenceChange,
  aiReasoning,
  onDismissAiReasoning,
  showSettingsNudge,
  isAuthenticated,
  onSignInFromNudge,
  onDismissNudge,
  getSafePhrase,
}) => {
  const [fineTuneOpen, setFineTuneOpen] = useState(false);
  const [isCalibrating, setIsCalibrating] = useState(false);

  useEffect(() => {
    if (!open || isRunning) {
      setIsCalibrating(false);
    }
  }, [open, isRunning]);

  const currentPattern = BREATHING_PATTERNS[activeMode];
  const runtimePhraseBundle = useRuntimePhraseBundle();
  const activeModeLabel = resolveModeOptionLabel({
    mode: activeMode,
    defaultMode,
    locale: runtimeLocale,
    bundle: runtimePhraseBundle,
    modeLabelOverride,
  });
  const activeSoundMeta = SOUND_PRESETS.find((item) => item.id === soundPreset) ?? SOUND_PRESETS[2];
  const displayedVolume = soundPreset === 'off' ? 0 : Math.min(1, Math.max(0, volume));
  const displayedVolumePercent = Math.round(displayedVolume * 100);
  const isWimHof = activeMode === ModeName.WimHof;
  const isRelax = activeMode === ModeName.Relax;
  const isRainBed = activeMode === ModeName.Relax || activeMode === ModeName.Coherent;

  const waveType = isWimHof
    ? getSafePhrase('ui.beta_waves', { n: 15 })
    : isRelax
      ? getSafePhrase('ui.delta_waves', { n: 2 })
      : getSafePhrase('ui.alpha_waves');
  const ambienceType = isRainBed
    ? getSafePhrase('ui.pink_noise_rain')
    : getSafePhrase('ui.drone_synth');

  const cadenceText = isWimHof
    ? `${WIM_HOF_PROTOCOL.powerBreathCount} × ${WIM_HOF_PROTOCOL.rounds}`
    : formatCadencePreview(activeModeLabel, currentPattern, speedMultiplier);

  const visibleModes = Object.values(BREATHING_PATTERNS).filter((mode) => {
    if (HIDE_UNLESS_ACTIVE_MODES.includes(mode.name)) {
      return activeMode === mode.name || defaultMode === mode.name;
    }
    return true;
  });

  const handleCalibrationComplete = (result: CalibrationResult) => {
    onCalibrateApply(result);
    setIsCalibrating(false);
  };

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        side="right"
        className="pointer-events-none border-0 bg-transparent p-0 shadow-none outline-none"
      >
        <div
          data-quick-controls-sheet="true"
          className="pointer-events-auto fixed inset-x-3 bottom-3 z-50 flex max-h-[88dvh] flex-col overflow-hidden rounded-[28px] border border-border/70 bg-background/95 p-4 text-foreground shadow-[0_24px_70px_rgba(15,23,42,0.28)] backdrop-blur-2xl sm:inset-x-auto sm:bottom-auto sm:right-6 sm:top-20 sm:w-[368px] sm:max-h-[calc(100vh-6rem)] sm:p-5"
        >
          <SheetHeader className="mb-3 text-left">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <SheetTitle className="text-base font-semibold tracking-tight text-card-foreground">
                  {getSafePhrase('ui.quick_controls')}
                </SheetTitle>
                {(isRunning || sessionSeconds > 0) && (
                  <span className="rounded-full bg-card px-2.5 py-0.5 text-xs font-semibold tabular-nums text-muted-foreground shadow-sm">
                    {Math.floor(sessionSeconds / 60)}:{String(sessionSeconds % 60).padStart(2, '0')}
                  </span>
                )}
              </div>
              <SheetClose asChild>
                <button
                  type="button"
                  aria-label={getSafePhrase('ui.close')}
                  className="rounded-full p-1.5 text-muted-foreground transition-colors hover:bg-card hover:text-card-foreground"
                >
                  <X size={18} />
                </button>
              </SheetClose>
            </div>
          </SheetHeader>

          <div className="min-h-0 flex-1 overflow-y-auto pr-0.5">
            {isCalibrating ? (
              <BreathCalibrator
                pattern={currentPattern}
                modeLabel={activeModeLabel}
                themeColor={themeColor}
                getSafePhrase={getSafePhrase}
                onApply={handleCalibrationComplete}
                onCancel={() => setIsCalibrating(false)}
              />
            ) : (
              <div className="space-y-3.5">
                {/* Section 1 — Sound */}
                <section aria-labelledby="quick-controls-sound-label" className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span
                      id="quick-controls-sound-label"
                      className="text-[11px] font-semibold uppercase tracking-[0.22em] text-muted-foreground"
                    >
                      {getSafePhrase('ui.sound')}
                    </span>
                  </div>
                  <div
                    role="radiogroup"
                    aria-labelledby="quick-controls-sound-label"
                    className="grid grid-cols-4 gap-1 rounded-2xl bg-muted/60 p-1 dark:bg-muted/30"
                  >
                    {SOUND_PRESETS.map((preset) => {
                      const active = soundPreset === preset.id;
                      return (
                        <button
                          key={preset.id}
                          type="button"
                          role="radio"
                          aria-checked={active}
                          data-sound-preset={preset.id}
                          onClick={() => onSoundPresetChange(preset.id)}
                          className={`flex flex-col items-center justify-center gap-1 rounded-xl px-1.5 py-2 text-[11px] font-medium transition-all ${
                            active
                              ? 'bg-background text-foreground shadow-sm ring-1 ring-border/70 dark:bg-card'
                              : 'text-muted-foreground hover:text-card-foreground'
                          }`}
                        >
                          <span style={active ? { color: themeColor } : undefined}>
                            {SOUND_ICON_MAP[preset.id]}
                          </span>
                          <span className="truncate">{getSafePhrase(preset.labelKey)}</span>
                        </button>
                      );
                    })}
                  </div>
                  {supportsStudio(activeMode) && (soundPreset === 'ambient' || soundPreset === 'deep') && (
                    <div role="group" aria-label="Studio" className="flex items-center gap-1 rounded-xl bg-muted/45 p-1 dark:bg-muted/25">
                      <span className="px-2 text-[11px] font-medium text-muted-foreground">Studio</span>
                      {(['melodic', 'ambient'] as const).map(value => (
                        <button key={value} type="button" aria-pressed={soundscape === value}
                          onClick={() => onSoundscapeChange(value)}
                          className={`flex-1 rounded-lg py-2 text-xs font-medium transition-colors ${
                            soundscape === value ? 'bg-background text-foreground shadow-sm dark:bg-card' : 'text-muted-foreground hover:text-foreground'
                          }`}>
                          {value === 'ambient' ? 'Ambient' : 'Melodic'}
                        </button>
                      ))}
                    </div>
                  )}
                  <p className="px-0.5 text-xs text-muted-foreground">
                    {getSafePhrase(activeSoundMeta.descKey)}
                  </p>
                  <div
                    data-volume-control="true"
                    className="flex items-center gap-2 rounded-xl bg-muted/45 px-2.5 py-1.5 dark:bg-muted/25"
                  >
                    <label
                      htmlFor="quick-controls-volume"
                      className="inline-flex shrink-0 items-center gap-1.5 text-[11px] font-medium text-muted-foreground"
                    >
                      {displayedVolume === 0 ? (
                        <VolumeX size={14} className="shrink-0" aria-hidden="true" />
                      ) : displayedVolume <= 0.5 ? (
                        <Volume1 size={14} className="shrink-0" aria-hidden="true" />
                      ) : (
                        <Volume2 size={14} className="shrink-0" aria-hidden="true" />
                      )}
                      <span>{getSafePhrase('ui.volume')}</span>
                    </label>
                    <input
                      id="quick-controls-volume"
                      type="range"
                      min="0"
                      max="1"
                      step="0.05"
                      value={displayedVolume}
                      data-volume-slider="true"
                      aria-label={getSafePhrase('ui.volume')}
                      aria-valuetext={`${displayedVolumePercent}%`}
                      onChange={(e) => onVolumeChange(parseFloat(e.target.value))}
                      className="h-1.5 w-full cursor-pointer appearance-none rounded-full bg-muted accent-primary"
                    />
                    <span
                      data-volume-percent="true"
                      className="w-8 shrink-0 text-right text-[11px] font-medium tabular-nums text-muted-foreground"
                    >
                      {displayedVolumePercent}%
                    </span>
                  </div>
                </section>

                {/* Section 2 — Pace */}
                <section aria-labelledby="quick-controls-pace-label" className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span
                      id="quick-controls-pace-label"
                      className="text-[11px] font-semibold uppercase tracking-[0.22em] text-muted-foreground"
                    >
                      {getSafePhrase('ui.pace')}
                    </span>
                    <span
                      data-pace-cadence="true"
                      className="truncate text-xs font-medium tabular-nums text-muted-foreground"
                    >
                      {cadenceText}
                    </span>
                  </div>

                  <div className="grid grid-cols-3 gap-1.5 rounded-2xl bg-muted/60 p-1 dark:bg-muted/30">
                    {PACE_PRESETS.map((preset) => {
                      const active = Math.abs(speedMultiplier - preset.multiplier) < 0.05;
                      return (
                        <button
                          key={preset.id}
                          type="button"
                          aria-pressed={active}
                          data-pace-preset={preset.id}
                          onClick={() => onSpeedChange(preset.multiplier)}
                          className={`rounded-xl px-2 py-2 text-xs font-medium transition-all ${
                            active
                              ? 'bg-background text-foreground shadow-sm ring-1 ring-border/70 dark:bg-card'
                              : 'text-muted-foreground hover:text-card-foreground'
                          }`}
                        >
                          {getSafePhrase(preset.labelKey)}
                        </button>
                      );
                    })}
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      disabled={isRunning}
                      data-open-calibrator="true"
                      onClick={() => setIsCalibrating(true)}
                      title={isRunning ? getSafePhrase('ui.calibrate_pause_first') : undefined}
                      className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-border/70 bg-card/80 px-3 py-2 text-xs font-medium text-card-foreground transition-colors hover:bg-card disabled:cursor-not-allowed disabled:opacity-50 dark:bg-card/40"
                    >
                      <Gauge size={14} style={{ color: themeColor }} aria-hidden />
                      <span>
                        {isRunning
                          ? getSafePhrase('ui.calibrate_pause_first')
                          : getSafePhrase('ui.calibrate_breath')}
                      </span>
                    </button>

                    <button
                      type="button"
                      aria-expanded={fineTuneOpen}
                      data-fine-tune-toggle="true"
                      onClick={() => setFineTuneOpen((prev) => !prev)}
                      className="inline-flex items-center gap-1 rounded-xl border border-border/60 bg-background/70 px-2.5 py-2 text-xs font-medium text-muted-foreground transition-colors hover:bg-card hover:text-card-foreground"
                    >
                      <span>{getSafePhrase('ui.fine_tune')}</span>
                      <span className="tabular-nums text-card-foreground">
                        {getSafePhrase('ui.speed_multiplier', { n: speedOf(speedMultiplier).toFixed(1) })}
                      </span>
                      <ChevronDown
                        size={13}
                        className={`transition-transform duration-200 ${fineTuneOpen ? 'rotate-180' : ''}`}
                        aria-hidden
                      />
                    </button>
                  </div>

                  {fineTuneOpen && (
                    <div
                      data-fine-tune-panel="true"
                      className="rounded-2xl bg-card/70 px-3.5 py-3 shadow-inner dark:bg-card/30"
                    >
                      <div className="mb-1.5 flex items-center justify-between text-[11px] font-medium text-muted-foreground">
                        <span>{getSafePhrase('ui.speed')}</span>
                        <span className="tabular-nums text-card-foreground">
                          {getSafePhrase('ui.speed_multiplier', { n: speedOf(speedMultiplier).toFixed(1) })}
                        </span>
                      </div>
                      <div className="flex items-center gap-3">
                        <Turtle className="h-4 w-4 shrink-0 text-muted-foreground" aria-hidden />
                        <input
                          type="range"
                          min="0.5"
                          max="2.0"
                          step="0.05"
                          value={multiplierToSlider(speedMultiplier)}
                          onChange={(e) => onSpeedChange(sliderToMultiplier(parseFloat(e.target.value)))}
                          className="h-2 w-full cursor-pointer appearance-none rounded-full bg-muted accent-primary"
                          aria-label={getSafePhrase('ui.breath_speed')}
                        />
                        <Rabbit className="h-4 w-4 shrink-0 text-muted-foreground" aria-hidden />
                      </div>
                    </div>
                  )}
                </section>

                {aiReasoning && (
                  <div className="rounded-2xl border border-border/70 bg-card/70 p-3 text-xs text-card-foreground shadow-sm dark:bg-card/30">
                    <div className="mb-1 flex items-center justify-between text-[11px] font-semibold uppercase tracking-wide text-primary">
                      <span>{getSafePhrase('ui.ai_suggestion')}</span>
                      <button
                        type="button"
                        onClick={onDismissAiReasoning}
                        className="text-muted-foreground underline hover:text-primary"
                      >
                        {getSafePhrase('ui.dismiss')}
                      </button>
                    </div>
                    {aiReasoning}
                  </div>
                )}

                {/* Section 3 — Mode & Appearance (compact) */}
                <section className="space-y-2.5 border-t border-border/60 pt-3">
                  {!isRunning ? (
                    !locale && (
                      <div className="space-y-1.5">
                        <span className="text-[11px] font-semibold uppercase tracking-[0.22em] text-muted-foreground">
                          {getSafePhrase('ui.mode')}
                        </span>
                        <div className="flex flex-wrap gap-1.5">
                          {visibleModes.map((mode) => {
                            const label = resolveModeOptionLabel({
                              mode: mode.name,
                              defaultMode,
                              locale: runtimeLocale,
                              bundle: runtimePhraseBundle,
                              modeLabelOverride,
                            });
                            const active = activeMode === mode.name;
                            return (
                              <button
                                key={mode.name}
                                type="button"
                                onClick={() => onModeSelect(mode.name)}
                                className={`rounded-xl px-2.5 py-1.5 text-xs font-medium transition-all ${
                                  active
                                    ? 'bg-card text-card-foreground shadow-sm ring-1 ring-border/80'
                                    : 'bg-muted/50 text-muted-foreground hover:bg-card/70 hover:text-card-foreground dark:bg-muted/25'
                                }`}
                              >
                                {label}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    )
                  ) : (
                    <p className="text-xs text-muted-foreground">
                      {getSafePhrase('ui.pause_session_to_switch')}
                    </p>
                  )}

                  <div className="flex items-center justify-between gap-2">
                    <span className="shrink-0 text-[11px] font-semibold uppercase tracking-[0.14em] text-muted-foreground sm:tracking-[0.22em]">
                      {getSafePhrase('ui.appearance')}
                    </span>
                    <div
                      role="radiogroup"
                      aria-label={getSafePhrase('ui.appearance')}
                      className="inline-flex shrink-0 items-center gap-0.5 rounded-xl bg-muted/60 p-1 dark:bg-muted/30"
                    >
                      {(
                        [
                          { id: 'light', icon: <Sun size={12} className="shrink-0" aria-hidden />, labelKey: 'ui.light' },
                          { id: 'dark', icon: <Moon size={12} className="shrink-0" aria-hidden />, labelKey: 'ui.dark' },
                          { id: 'system', icon: <Monitor size={12} className="shrink-0" aria-hidden />, labelKey: 'ui.system' },
                        ] as const
                      ).map((option) => {
                        const active = themePreference === option.id;
                        return (
                          <button
                            key={option.id}
                            type="button"
                            role="radio"
                            aria-checked={active}
                            data-appearance-option={option.id}
                            onClick={() => onThemePreferenceChange(option.id)}
                            className={`inline-flex items-center gap-1 whitespace-nowrap rounded-lg px-2 py-1 text-[11px] font-medium transition-all sm:px-2.5 ${
                              active
                                ? 'bg-background text-foreground shadow-sm dark:bg-card'
                                : 'text-muted-foreground hover:text-card-foreground'
                            }`}
                          >
                            {option.icon}
                            <span>{getSafePhrase(option.labelKey)}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </section>

                {showSettingsNudge && !isAuthenticated && (
                  <ConversionNudge
                    dismissLabel={getSafePhrase('ui.dismiss')}
                    onSignIn={onSignInFromNudge}
                    onDismiss={onDismissNudge}
                    signInLabel={getSafePhrase('auth.sign_in_to_save')}
                    title={getSafePhrase('auth.save_settings')}
                  />
                )}

                {/* Compact stats summary */}
                <div className="rounded-2xl bg-card/70 px-3 py-2 text-xs text-muted-foreground shadow-inner dark:bg-card/30">
                  {isWimHof ? (
                    <div className="grid grid-cols-3 gap-2 divide-x divide-border/60 text-center">
                      <div>
                        <span className="block font-semibold text-card-foreground">
                          {WIM_HOF_PROTOCOL.rounds}
                        </span>
                        <span className="text-[10px] uppercase tracking-wide">
                          {getSafePhrase('ui.rounds')}
                        </span>
                      </div>
                      <div>
                        <span className="block font-semibold text-card-foreground">
                          {WIM_HOF_PROTOCOL.powerBreathCount}
                        </span>
                        <span className="text-[10px] uppercase tracking-wide">
                          {getSafePhrase('ui.breaths')}
                        </span>
                      </div>
                      <div>
                        <span className="block font-semibold text-card-foreground">
                          {getSafePhrase('ui.duration_min', { n: '~15' })}
                        </span>
                        <span className="text-[10px] uppercase tracking-wide">
                          {getSafePhrase('ui.duration')}
                        </span>
                      </div>
                    </div>
                  ) : (
                    <div className="flex items-center justify-around divide-x divide-border/60 text-center">
                      <div className="flex-1">
                        <span className="block font-semibold tabular-nums text-card-foreground">
                          {(currentPattern.inhale * speedMultiplier).toFixed(1)}s
                        </span>
                        <span className="text-[10px] uppercase tracking-wide">
                          {getSafePhrase('phase.inhale')}
                        </span>
                      </div>
                      {currentPattern.holdIn > 0 && (
                        <div className="flex-1">
                          <span className="block font-semibold tabular-nums text-card-foreground">
                            {(currentPattern.holdIn * speedMultiplier).toFixed(1)}s
                          </span>
                          <span className="text-[10px] uppercase tracking-wide">
                            {getSafePhrase('phase.hold')}
                          </span>
                        </div>
                      )}
                      <div className="flex-1">
                        <span className="block font-semibold tabular-nums text-card-foreground">
                          {(currentPattern.exhale * speedMultiplier).toFixed(1)}s
                        </span>
                        <span className="text-[10px] uppercase tracking-wide">
                          {getSafePhrase('phase.exhale')}
                        </span>
                      </div>
                      {currentPattern.holdOut > 0 && (
                        <div className="flex-1">
                          <span className="block font-semibold tabular-nums text-card-foreground">
                            {(currentPattern.holdOut * speedMultiplier).toFixed(1)}s
                          </span>
                          <span className="text-[10px] uppercase tracking-wide">
                            {getSafePhrase('phase.hold')}
                          </span>
                        </div>
                      )}
                    </div>
                  )}

                  {(soundPreset === 'ambient' || soundPreset === 'deep') && (
                    <div className="mt-2 flex items-center justify-between gap-2 border-t border-border/50 pt-2 text-[11px]">
                      <span className="inline-flex items-center gap-1.5 truncate text-card-foreground">
                        {isRainBed ? (
                          <Wind size={11} className="shrink-0 text-primary" aria-hidden />
                        ) : (
                          <Waves size={11} className="shrink-0 text-primary" aria-hidden />
                        )}
                        <span className="truncate">{ambienceType}</span>
                      </span>
                      {soundPreset === 'deep' && (
                        <span className="inline-flex shrink-0 items-center gap-1 text-muted-foreground">
                          <Activity size={11} className="text-primary" aria-hidden />
                          <span>{waveType}</span>
                        </span>
                      )}
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      </SheetContent>
    </Sheet>
  );
};

export default QuickControlsSheet;
