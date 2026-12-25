import { ModeName } from './modes';
import type { GuidePhaseKind } from './soundGuide';

export const STUDIO_ASSET_VERSION = '5';
export type StudioSoundscape = 'melodic' | 'ambient';
export type SoundEngine = 'studio' | 'guide' | 'classic';

// One piece of music for every mode. Three layers restart on unequal periods,
// each overlapping its own tail, so the combination does not audibly repeat.
// Nothing here depends on the breath: only the cues mark a phase change.
const BED = [
  { id: 'v2-bed-harmony', period: 31 },
  { id: 'v2-bed-melody', period: 37 },
  { id: 'v2-bed-answer', period: 23 },
] as const;

const CUES = {
  inhale: 'v2-cue-inhale',
  inhaleTopUp: 'v2-cue-hold', // the inhale note again, quieter
  holdIn: 'v2-cue-hold',
  exhale: 'v2-cue-exhale',
  holdOut: 'v2-cue-empty',
} as const satisfies Record<GuidePhaseKind, string>;

const SCORES = {
  melodic: { bed: BED, cues: CUES },
  ambient: {
    // The 40-second recording has complementary four-second fades.
    bed: [{ id: 'ambient-bed', period: 36 }],
    cues: {
      inhale: 'ambient-cue-inhale', inhaleTopUp: 'ambient-cue-hold',
      holdIn: 'ambient-cue-hold', exhale: 'ambient-cue-exhale', holdOut: 'ambient-cue-empty',
    },
  },
} as const;

type Score = (typeof SCORES)[StudioSoundscape];
export type StudioStemId = Score['bed'][number]['id'] | Score['cues'][GuidePhaseKind];

function stems(name: StudioSoundscape) {
  const { bed, cues } = SCORES[name];
  return [...new Set<StudioStemId>([...bed.map(layer => layer.id), ...Object.values(cues)])];
}

const MODES: ReadonlySet<ModeName> = new Set([
  ModeName.Box, ModeName.Relax, ModeName.Coherent, ModeName.Sigh,
  ModeName.Ujjayi, ModeName.Belly, ModeName.PursedLip,
]);

export function supportsStudio(mode: ModeName) {
  return MODES.has(mode);
}

/** Melodic is in D. */
export const STUDIO_ROOT_HZ = 146.83;

const BUS_GAIN = 0.7079; // -3 dB
const LOOKAHEAD = 30; // seconds; longer than the longest phase at the slowest pace
const RESUME_FADE = 0.4;
// A restored phase that is already under way has had its cue.
const LATE_CUE = 0.25;
// The music makes room for a cue: it falls, waits, then returns.
const DIP = { fall: 0.06, hold: 0.25, end: 1.25 };
const DIP_LEVEL: Record<GuidePhaseKind, number> = {
  inhale: 0.631, exhale: 0.631, // -4 dB
  inhaleTopUp: 0.759, holdIn: 0.759, holdOut: 0.759, // -2.4 dB
};

type Voice = { source: AudioBufferSourceNode; timer?: ReturnType<typeof setTimeout>; cleanup: () => void };
type Cue = Voice & { gain: GainNode; release?: { end: number; slope: number } };
type Bed = {
  context: BaseAudioContext;
  startedAt: number; // context time at which the music was at position 0
  next: number[]; // next repetition to schedule, per layer
  dip: GainNode;
  fade: GainNode;
  fadeInEnd: number;
  fadeOut?: { end: number; slope: number };
  dipFrom?: { at: number; level: number; low: number };
  voices: Set<Voice>;
};

const between = (from: number, to: number, amount: number) => from + (to - from) * Math.min(1, Math.max(0, amount));

function dipLevelAt(bed: Bed, now: number) {
  if (!bed.dipFrom) return 1;
  const { at, level, low } = bed.dipFrom;
  const t = now - at;
  if (t < DIP.fall) return between(level, low, t / DIP.fall);
  return between(low, 1, (t - DIP.hold) / (DIP.end - DIP.hold));
}

// Pace changes move the cues only; no recording is stretched or repitched.
export class StudioAudioPlayer {
  private selected: StudioSoundscape = 'melodic';
  private current: StudioSoundscape = 'melodic';

  get soundscape() { return this.current; }

  private buffers = new Map<StudioStemId, AudioBuffer>();
  private pending = new Map<StudioStemId, Promise<void>>();
  private cues = new Set<Cue>();
  private fading = new Set<Bed>();
  private bed?: Bed;
  private position = 0; // where the music resumes after a pause or mute
  private bus?: GainNode;
  private disposed = false;

  get activeVoiceCount(): number {
    let count = this.cues.size + (this.bed?.voices.size ?? 0);
    for (const bed of this.fading) count += bed.voices.size;
    return count;
  }

  private loadStem(id: StudioStemId, load: (id: StudioStemId) => Promise<AudioBuffer | null>) {
    if (this.buffers.has(id)) return Promise.resolve();
    const task = this.pending.get(id);
    if (task) return task;
    const request = (async () => load(id))().then(buffer => {
      if (buffer && buffer.length > 0 && !this.disposed && stems(this.selected).includes(id)) this.buffers.set(id, buffer);
    }).catch(() => {
      // Missing/offline stems leave the session on its fallback. Allow a retry.
    }).finally(() => this.pending.delete(id));
    this.pending.set(id, request);
    return request;
  }

  async preload(mode: ModeName, load: (id: StudioStemId) => Promise<AudioBuffer | null>, name: StudioSoundscape = this.selected) {
    if (!supportsStudio(mode) || this.disposed) return;
    this.selected = name;
    if (name === this.current) {
      // A cancelled or failed switch may have left a partial score.
      for (const id of this.buffers.keys()) if (!stems(name).includes(id)) this.buffers.delete(id);
    }
    const ids = stems(name);
    await Promise.all(ids.map(id => this.loadStem(id, load)));
    if (this.disposed || this.selected !== name || this.current === name) return;
    if (!ids.every(id => this.buffers.has(id))) return;

    // Keep playing the previous score during decoding. Only a complete, still
    // requested score can take over, without replaying the current phase cue.
    const bus = this.bed && this.bus;
    this.stop(RESUME_FADE);
    this.current = name;
    for (const id of this.buffers.keys()) if (!ids.includes(id)) this.buffers.delete(id);
    this.position = bus ? 4 : 0;
    if (bus) this.scheduleBed(this.startBed(bus.context, bus));
  }

  ready(mode: ModeName) {
    return supportsStudio(mode) && stems(this.current).every(id => this.buffers.has(id));
  }

  /** Stop, and begin the next session from the opening of the music. */
  reset() {
    this.stop();
    this.position = 0;
  }

  phase(mode: ModeName, kind: GuidePhaseKind, output: GainNode | null, offset = 0) {
    if (!output || this.disposed || !this.ready(mode)) return;
    const context = output.context;
    if (!this.bus || this.bus.context !== context) {
      this.disconnect();
      this.bus = context.createGain();
      this.bus.gain.value = BUS_GAIN;
      this.bus.connect(output);
    }
    const bed = this.bed ?? this.startBed(context, this.bus);
    this.scheduleBed(bed);
    // Sigh rests in silence after its long exhale.
    if (offset > LATE_CUE || (mode === ModeName.Sigh && kind === 'holdOut')) return;
    this.dipBed(bed, DIP_LEVEL[kind]);
    this.playCue(SCORES[this.current].cues[kind], this.bus);
  }

  private startBed(context: BaseAudioContext, bus: GainNode): Bed {
    const now = context.currentTime;
    const dip = context.createGain();
    const fade = context.createGain();
    dip.connect(fade);
    fade.connect(bus);
    // Skip the overlap lead-in on first play. Later repeats need both tails.
    if (this.current === 'ambient' && !this.position) this.position = 4;
    const resuming = this.position > 0;
    fade.gain.setValueAtTime(resuming ? 0 : 1, now);
    if (resuming) fade.gain.linearRampToValueAtTime(1, now + RESUME_FADE);
    const bed: Bed = {
      context, dip, fade, voices: new Set(),
      startedAt: now - this.position,
      fadeInEnd: resuming ? now + RESUME_FADE : now,
      // Begin one repetition early to pick up a tail that is still ringing.
      next: SCORES[this.current].bed.map(({ period }) => Math.max(0, Math.floor(this.position / period) - 1)),
    };
    this.bed = bed;
    return bed;
  }

  // Driven by phase changes, which keep arriving behind a locked screen.
  private scheduleBed(bed: Bed) {
    const now = bed.context.currentTime;
    SCORES[this.current].bed.forEach(({ id, period }, layer) => {
      const buffer = this.buffers.get(id);
      if (!buffer) return;
      for (;;) {
        const at = bed.startedAt + bed.next[layer] * period;
        if (at > now + LOOKAHEAD) return;
        bed.next[layer] += 1;
        const late = Math.max(0, now - at);
        if (late >= buffer.duration) continue;
        const source = bed.context.createBufferSource();
        source.buffer = buffer;
        source.connect(bed.dip);
        const voice: Voice = { source, cleanup: () => this.dropBedVoice(bed, voice) };
        bed.voices.add(voice);
        this.watch(voice, Math.max(now, at) + buffer.duration - late, () => {
          // The device paused the audio clock, so the schedule is stale.
          // Stop here; the next phase resumes the music from this point.
          if (this.bed === bed) this.stopBed(0.05);
        });
        source.start(Math.max(now, at), late);
      }
    });
  }

  // An interrupted native context can drop the ended notification.
  private watch(voice: Voice, end: number, stalled?: () => void) {
    const { source, cleanup } = voice;
    if ('onEnded' in source) source.onEnded = cleanup;
    else source.onended = cleanup;
    clearTimeout(voice.timer);
    voice.timer = setTimeout(() => {
      if (stalled && source.context.currentTime < end - 0.5) stalled();
      else cleanup();
    }, (end - source.context.currentTime + 0.25) * 1000);
  }

  private detach(voice: Voice) {
    const { source } = voice;
    clearTimeout(voice.timer);
    if ('onEnded' in source) source.onEnded = null;
    else source.onended = null;
    source.disconnect();
  }

  private dropBedVoice(bed: Bed, voice: Voice) {
    if (!bed.voices.delete(voice)) return;
    this.detach(voice);
    if (bed.voices.size > 0 || !this.fading.delete(bed)) return;
    bed.dip.disconnect();
    bed.fade.disconnect();
  }

  private dipBed(bed: Bed, low: number) {
    const now = bed.context.currentTime;
    const level = dipLevelAt(bed, now);
    const { gain } = bed.dip;
    gain.cancelScheduledValues(now);
    gain.setValueAtTime(level, now);
    gain.linearRampToValueAtTime(low, now + DIP.fall);
    gain.setValueAtTime(low, now + DIP.hold);
    gain.linearRampToValueAtTime(1, now + DIP.end);
    bed.dipFrom = { at: now, level, low };
  }

  // Cues ring out over the next phase; a fast pace never cuts them short.
  private playCue(id: StudioStemId, bus: GainNode) {
    const buffer = this.buffers.get(id);
    if (!buffer) return;
    const { context } = bus;
    const now = context.currentTime;
    const source = context.createBufferSource();
    const gain = context.createGain();
    source.buffer = buffer;
    source.connect(gain);
    gain.connect(bus);
    gain.gain.setValueAtTime(1, now);
    const cue: Cue = {
      source, gain,
      cleanup: () => {
        if (!this.cues.delete(cue)) return;
        this.detach(cue);
        gain.disconnect();
      },
    };
    this.cues.add(cue);
    this.watch(cue, now + buffer.duration);
    source.start(now);
  }

  private stopBed(seconds: number) {
    const bed = this.bed;
    if (!bed) return;
    const now = bed.context.currentTime;
    this.position = Math.max(0, now - bed.startedAt);
    this.bed = undefined;
    this.fading.add(bed);
    this.fadeBed(bed, now, seconds, between(0, 1, 1 - (bed.fadeInEnd - now) / RESUME_FADE));
  }

  private fadeBed(bed: Bed, now: number, seconds: number, level: number) {
    bed.fade.gain.cancelScheduledValues(now);
    bed.fade.gain.setValueAtTime(level, now);
    bed.fade.gain.linearRampToValueAtTime(0, now + seconds);
    bed.fadeOut = { end: now + seconds, slope: level / seconds };
    for (const voice of [...bed.voices]) {
      voice.source.stop(now + seconds + 0.05);
      this.watch(voice, now + seconds + 0.05);
    }
  }

  stop(seconds = 0.05) {
    // A quick stop during a long fade shortens it from the level it has reached.
    for (const bed of this.fading) {
      const now = bed.context.currentTime;
      if (bed.fadeOut && bed.fadeOut.end > now + seconds) {
        this.fadeBed(bed, now, seconds, (bed.fadeOut.end - now) * bed.fadeOut.slope);
      }
    }
    this.stopBed(seconds);
    for (const cue of this.cues) {
      const now = cue.source.context.currentTime;
      const end = now + seconds;
      if (cue.release && cue.release.end <= end) continue;
      const level = cue.release ? (cue.release.end - now) * cue.release.slope : 1;
      cue.gain.gain.cancelScheduledValues(now);
      cue.gain.gain.setValueAtTime(level, now);
      cue.gain.gain.linearRampToValueAtTime(0, end);
      cue.release = { end, slope: level / seconds };
      cue.source.stop(end + 0.05);
      this.watch(cue, end + 0.05);
    }
  }

  private disconnect() {
    this.stopBed(0.05);
    for (const bed of [...this.fading]) for (const voice of [...bed.voices]) voice.cleanup();
    this.fading.clear();
    for (const cue of [...this.cues]) cue.cleanup();
    this.bus?.disconnect();
    this.bus = undefined;
  }

  dispose() {
    this.disposed = true;
    this.disconnect();
    this.buffers.clear();
  }
}
