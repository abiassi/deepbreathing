import { ModeName } from './modes';
import type { GuidePhaseKind } from './soundGuide';

type Score = Partial<Record<GuidePhaseKind, string>>;
const scores = {
  [ModeName.Box]: {
    inhale: '01-box-aligned-inhale', holdIn: '01-box-aligned-hold',
    exhale: '01-box-aligned-exhale', holdOut: '01-box-aligned-empty',
  },
  [ModeName.Relax]: {
    inhale: '02-relax-478-inhale', holdIn: '02-relax-478-hold', exhale: '02-relax-478-exhale',
  },
  [ModeName.Coherent]: { inhale: '03-coherent-inhale', exhale: '03-coherent-exhale' },
  [ModeName.Sigh]: {
    inhale: '04-sigh-aligned-inhale', inhaleTopUp: '04-sigh-aligned-topup', exhale: '04-sigh-aligned-exhale',
  },
  [ModeName.Ujjayi]: { inhale: '05-ujjayi-inhale', exhale: '05-ujjayi-exhale' },
  [ModeName.Belly]: { inhale: '06-belly-inhale', exhale: '06-belly-exhale' },
  [ModeName.PursedLip]: { inhale: '07-pursed-lip-aligned-inhale', exhale: '07-pursed-lip-aligned-exhale' },
} as const satisfies Partial<Record<ModeName, Score>>;

const settledSigh = {
  inhale: '04-sigh-aligned-inhaleB', inhaleTopUp: '04-sigh-aligned-topupB', exhale: '04-sigh-aligned-exhaleB',
} as const satisfies Score;

type Values<T> = T extends unknown ? T[keyof T] : never;
export const STUDIO_ASSET_VERSION = '2';

export type StudioStemId = Values<Values<typeof scores> | typeof settledSigh>;
export type SoundEngine = 'studio' | 'guide' | 'classic';
type StudioScore = Partial<Record<GuidePhaseKind, StudioStemId>>;
const byMode: Partial<Record<ModeName, StudioScore>> = scores;

const DEFAULT_MAX_CACHED_MODES = 2;

function requiredStems(mode: ModeName): StudioStemId[] {
  return Object.values(byMode[mode] ?? {});
}

function deferredStems(mode: ModeName): StudioStemId[] {
  return mode === ModeName.Sigh ? Object.values(settledSigh) : [];
}

function allStems(mode: ModeName): StudioStemId[] {
  const deferred = deferredStems(mode);
  return deferred.length > 0 ? [...requiredStems(mode), ...deferred] : requiredStems(mode);
}

type Voice = {
  stemId: StudioStemId;
  source: AudioBufferSourceNode;
  gain: GainNode;
  attackEnd?: number;
  release?: { end: number; slope: number };
  timer?: ReturnType<typeof setTimeout>;
  cleanup: () => void;
};

// The recordings include attacks and room tails. Pace changes move phase
// boundaries only. The approved overlap and headroom are fixed at every pace.
export class StudioAudioPlayer {
  private buffers = new Map<StudioStemId, AudioBuffer>();
  private pending = new Map<StudioStemId, Promise<void>>();
  private modeOrder: ModeName[] = [];
  private voices = new Set<Voice>();
  private bus?: GainNode;
  private settled = false;
  private lastPhase?: GuidePhaseKind;
  private disposed = false;

  constructor(private readonly maxCachedModes = DEFAULT_MAX_CACHED_MODES) {}

  get cachedModes(): readonly ModeName[] {
    return this.modeOrder;
  }

  get cachedStemCount(): number {
    return this.buffers.size;
  }

  get activeVoiceCount(): number {
    return this.voices.size;
  }

  private touchMode(mode: ModeName) {
    if (requiredStems(mode).length === 0) return;
    const idx = this.modeOrder.indexOf(mode);
    if (idx !== -1) this.modeOrder.splice(idx, 1);
    this.modeOrder.push(mode);
    this.evictOverflow();
  }

  private evictOverflow() {
    if (this.modeOrder.length <= this.maxCachedModes) return;
    const activeStemIds = new Set<StudioStemId>();
    for (const voice of this.voices) activeStemIds.add(voice.stemId);

    // Only evict modes outside the MRU window (never evict a newer mode just
    // because an older mode still has a briefly fading voice).
    let i = 0;
    while (i < this.modeOrder.length - this.maxCachedModes) {
      const candidate = this.modeOrder[i];
      const stems = allStems(candidate);
      if (stems.some(id => activeStemIds.has(id))) {
        i += 1;
        continue;
      }
      this.modeOrder.splice(i, 1);
      for (const id of stems) this.buffers.delete(id);
    }
  }

  private loadStem(mode: ModeName, id: StudioStemId, load: (id: StudioStemId) => Promise<AudioBuffer | null>) {
    if (this.buffers.has(id)) return Promise.resolve();
    const task = this.pending.get(id);
    if (task) return task;
    let promise: Promise<AudioBuffer | null>;
    try {
      promise = this.disposed ? Promise.resolve(null) : Promise.resolve(load(id));
    } catch (error) {
      promise = Promise.reject(error);
    }
    const request = promise.then(buffer => {
      if (buffer && buffer.length > 0 && !this.disposed && this.modeOrder.includes(mode)) {
        this.buffers.set(id, buffer);
        this.evictOverflow();
      }
    }).catch(() => {
      // Missing/offline stems leave this mode on its fallback. Allow a retry.
    }).finally(() => this.pending.delete(id));
    this.pending.set(id, request);
    return request;
  }

  async preload(mode: ModeName, load: (id: StudioStemId) => Promise<AudioBuffer | null>) {
    const required = requiredStems(mode);
    if (required.length === 0 || this.disposed) return;
    this.touchMode(mode);
    await Promise.all(required.map(id => this.loadStem(mode, id, load)));
    if (this.disposed || !this.modeOrder.includes(mode)) return;
    const deferred = deferredStems(mode);
    if (deferred.length > 0) {
      void Promise.all(deferred.map(id => this.loadStem(mode, id, load)));
    }
  }

  ready(mode: ModeName) {
    const ids = requiredStems(mode);
    return ids.length > 0 && ids.every(id => this.buffers.has(id));
  }

  reset() {
    this.stop();
    this.settled = false;
    this.lastPhase = undefined;
  }

  phase(mode: ModeName, kind: GuidePhaseKind, output: GainNode | null, offset = 0) {
    if (kind === 'inhale' && this.lastPhase && this.lastPhase !== 'inhale') this.settled = true;
    this.lastPhase = kind;
    if (!output || this.disposed) return;
    this.touchMode(mode);
    const context = output.context;
    const now = context.currentTime;
    for (const voice of this.voices) {
      if (!voice.release) this.release(voice, now, 1);
    }
    const primaryScore: StudioScore | undefined = mode === ModeName.Sigh && this.settled ? settledSigh : byMode[mode];
    let id = primaryScore?.[kind];
    let buffer = id ? this.buffers.get(id) : undefined;
    // If Sigh settled stems are still prefetching on a slow connection, fall
    // back to the already-decoded cycle-0 stem rather than playing silence.
    if (!buffer && mode === ModeName.Sigh && this.settled) {
      id = byMode[mode]?.[kind];
      buffer = id ? this.buffers.get(id) : undefined;
    }
    if (!id || !buffer || offset >= buffer.duration) return; // Sigh's empty hold is silent.

    if (!this.bus || this.bus.context !== context) {
      this.disconnect();
      this.bus = context.createGain();
      this.bus.gain.value = 0.7079;
      this.bus.connect(output);
    }
    const source = context.createBufferSource();
    const gain = context.createGain();
    source.buffer = buffer;
    source.connect(gain);
    gain.connect(this.bus);
    if (offset > 0) {
      gain.gain.setValueAtTime(0, now);
      gain.gain.linearRampToValueAtTime(1, now + 0.02);
    } else {
      gain.gain.setValueAtTime(1, now);
    }
    const voice: Voice = {
      stemId: id, source, gain, attackEnd: offset > 0 ? now + 0.02 : undefined,
      cleanup: () => {
        if (!this.voices.delete(voice)) return;
        clearTimeout(voice.timer);
        if ('onEnded' in source) source.onEnded = null;
        else source.onended = null;
        source.disconnect();
        gain.disconnect();
        this.evictOverflow();
      },
    };
    this.voices.add(voice);
    if ('onEnded' in source) source.onEnded = voice.cleanup;
    else source.onended = voice.cleanup;
    source.start(now, offset);
    // An interrupted native context can drop the ended notification.
    voice.timer = setTimeout(voice.cleanup, (buffer.duration - offset + 0.25) * 1000);
  }

  private release(voice: Voice, now: number, seconds: number) {
    const { gain, source, release, attackEnd } = voice;
    const end = now + seconds;
    if (release && release.end <= end) return;
    // During a rapid stop, anchor the new ramp at the level already reached.
    const level = release ? Math.max(0, (release.end - now) * release.slope)
      : attackEnd && now < attackEnd ? Math.max(0, 1 - (attackEnd - now) / 0.02) : 1;
    gain.gain.cancelScheduledValues(now);
    gain.gain.setValueAtTime(level, now);
    gain.gain.linearRampToValueAtTime(0, end);
    voice.release = { end, slope: level / seconds };
    source.stop(end + 0.05);
    clearTimeout(voice.timer);
    voice.timer = setTimeout(voice.cleanup, (seconds + 0.25) * 1000);
  }

  stop(seconds = 0.05) {
    for (const voice of this.voices) this.release(voice, voice.source.context.currentTime, seconds);
  }

  private disconnect() {
    for (const voice of this.voices) voice.cleanup();
    this.bus?.disconnect();
    this.bus = undefined;
  }

  dispose() {
    this.disposed = true;
    this.disconnect();
    this.buffers.clear();
    this.modeOrder.length = 0;
  }
}
