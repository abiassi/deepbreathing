import type { AudioService, StudioSoundscape } from '@resonance/audio';
import type { BreathingMode, PracticeSegment } from '@resonance/domain';
import type { SoundPreset } from './components/QuickControlsSheet';

type PracticeStart = {
  mode: BreathingMode;
  duration: number | null;
  startedAt: number;
  audio: Pick<AudioService, 'sound' | 'studioSoundscape'>;
  soundPreset: SoundPreset;
  soundscape: StudioSoundscape;
};

/** Reuse the initial exposure on every cumulative end, including after a pause or midnight. */
export function trackPracticeStart(
  track: (name: string, params: Record<string, string | number> & { source?: never }) => void,
  { mode, duration, startedAt, audio, soundPreset, soundscape }: PracticeStart,
) {
  const sound = soundPreset === 'chimes' ? 'classic' : audio.sound;
  const start = {
    mode,
    duration: duration ?? 0,
    practice_day: new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Lisbon' }).format(startedAt),
    sound,
    sound_preset: soundPreset,
    soundscape: sound === 'studio' ? audio.studioSoundscape : soundscape,
  };
  track('breathing_session_start', start);
  return ({ reason, elapsedSeconds }: PracticeSegment) => {
    track('breathing_session_end', { ...start, reason, seconds_elapsed: elapsedSeconds });
  };
}
