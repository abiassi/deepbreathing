import { afterEach, describe, expect, it, vi } from 'vitest';

import { AudioService } from './audioService';
import { ModeName } from './modes';
import {
  GUIDE_REST,
  guideStateAt,
  ladderBaseHz,
  planGuidePhase,
  soundGuideProfileFor,
  type GuidePhaseKind,
  type GuidePhasePlan,
  type GuideState,
} from './soundGuide';

class FakeParam {
  value = 0;

  readonly timeline: Array<{ kind: string; value: number; time: number; constant?: number }> = [];

  private record(kind: string, value: number, time: number, constant?: number) {
    this.timeline.push({ kind, value, time, constant });
    this.value = value;
    return this;
  }

  setValueAtTime(value: number, time: number) { return this.record('set', value, time); }
  linearRampToValueAtTime(value: number, time: number) { return this.record('linear', value, time); }
  exponentialRampToValueAtTime(value: number, time: number) { return this.record('exponential', value, time); }
  setTargetAtTime(value: number, time: number, constant: number) { return this.record('target', value, time, constant); }
  cancelScheduledValues(time: number) { return this.record('cancel', this.value, time); }
}

class FakeNode {
  readonly disconnectCalls: unknown[] = [];
  readonly connections: unknown[] = [];

  constructor(readonly context: FakeContext) {}

  connect(destination: unknown) {
    this.connections.push(destination);
    return destination;
  }

  disconnect(destination?: unknown) {
    this.disconnectCalls.push(destination);
  }
}

class FakeSource extends FakeNode {
  // This is deliberately RNAA-shaped: no addEventListener, only onEnded.
  onEnded: ((event?: unknown) => void) | null = null;
  readonly stopCalls: number[] = [];
  started = false;
  buffer: unknown = null;
  loop = false;

  start(when = 0) {
    this.started = true;
    this.stopCalls.push(when);
  }

  stop(when = 0) {
    this.stopCalls.push(when);
  }
}

class FakeOscillator extends FakeSource {
  readonly frequency = new FakeParam();
  readonly detune = new FakeParam();
  type: OscillatorType = 'sine';
  setPeriodicWave() {}
}

class FakeGain extends FakeNode {
  readonly gain = new FakeParam();
}

class FakeFilter extends FakeNode {
  readonly frequency = new FakeParam();
  readonly Q = new FakeParam();
  type: BiquadFilterType = 'lowpass';
}

class FakePanner extends FakeNode {
  readonly pan = new FakeParam();
}

class FakeAnalyser extends FakeNode {
  fftSize = 1024;
  readonly frequencyBinCount = 512;
  getFloatFrequencyData() {}
  getFloatTimeDomainData() {}
}

class FakeWaveShaper extends FakeNode {
  curve: Float32Array | null = null;
  oversample: OverSampleType = 'none';
}

class FakeConvolver extends FakeNode {
  buffer: unknown = null;
}

class FakeBuffer {
  readonly numberOfChannels: number;

  constructor(
    readonly sampleRate: number,
    readonly length: number,
    numberOfChannels: number,
  ) {
    this.numberOfChannels = numberOfChannels;
  }

  getChannelData() {
    return new Float32Array(this.length);
  }
}

class FakeContext {
  state: AudioContextState | 'interrupted' = 'running';
  currentTime = 0;
  readonly sampleRate = 44100;
  readonly destination: FakeNode;
  readonly createdNodes: FakeNode[] = [];
  readonly sources: FakeSource[] = [];
  resolveResume: (() => void) | null = null;

  constructor() {
    this.destination = this.make(new FakeNode(this));
  }

  private make<T extends FakeNode>(node: T) {
    this.createdNodes.push(node);
    if (node instanceof FakeSource) this.sources.push(node);
    return node;
  }

  createGain() { return this.make(new FakeGain(this)); }
  createBiquadFilter() { return this.make(new FakeFilter(this)); }
  createOscillator() { return this.make(new FakeOscillator(this)); }
  createPeriodicWave() { return {}; }
  createStereoPanner() { return this.make(new FakePanner(this)); }
  createAnalyser() { return this.make(new FakeAnalyser(this)); }
  createWaveShaper() { return this.make(new FakeWaveShaper(this)); }
  createConvolver() { return this.make(new FakeConvolver(this)); }
  createBufferSource() { return this.make(new FakeSource(this)); }
  createBuffer(numberOfChannels: number, length: number, sampleRate: number) {
    return new FakeBuffer(sampleRate, length, numberOfChannels);
  }

  resume() {
    return new Promise<void>((resolve) => {
      this.resolveResume = () => {
        this.state = 'running';
        resolve();
      };
    });
  }

  suspend() {
    this.state = 'suspended';
    return Promise.resolve();
  }

  close() {
    this.state = 'closed';
    return Promise.resolve();
  }
}

function createService(context: FakeContext) {
  return new AudioService({
    platform: {
      createContext: () => context as unknown as AudioContext,
    },
  });
}

afterEach(() => {
  vi.useRealTimers();
});
describe('AudioService lifecycle safety', () => {
  it('does not resurrect a drone after stop while context startup is awaited', async () => {
    const context = new FakeContext();
    context.state = 'suspended';
    const service = createService(context);

    const startup = service.startDrone('#e11d48');
    await Promise.resolve();
    service.stopDrone();
    context.resolveResume?.();

    await startup;

    expect((service as unknown as { droneNodes: unknown[] }).droneNodes).toHaveLength(0);
    expect(context.sources.filter((source) => source.started)).toHaveLength(0);
  });

  it('cleans every phase-cue source and graph edge through RNAA onEnded', async () => {
    const context = new FakeContext();
    const service = createService(context);
    await service.startDrone('#e11d48');

    const sourceStart = context.sources.length;
    const nodeStart = context.createdNodes.length;
    service.setBreathingMode(ModeName.Box);
    service.playCue('inhale', '#e11d48');

    const cueSources = context.sources.slice(sourceStart);
    const cueNodes = context.createdNodes.slice(nodeStart);
    expect(cueSources).toHaveLength(2);
    expect((service as unknown as { activeCueBuses: Set<unknown> }).activeCueBuses.size).toBe(1);

    cueSources[0].onEnded?.();
    expect((service as unknown as { activeCueBuses: Set<unknown> }).activeCueBuses.size).toBe(1);
    cueSources[1].onEnded?.();

    expect((service as unknown as { activeCueBuses: Set<unknown> }).activeCueBuses.size).toBe(0);
    expect(cueNodes.every((node) => node.disconnectCalls.length > 0)).toBe(true);
  });

  it('keeps cached reverb fan-out intact while removing each cue send', async () => {
    const context = new FakeContext();
    const service = createService(context);
    await service.startDrone('#e11d48');

    const firstCueSourceStart = context.sources.length;
    service.playCue('inhale', '#e11d48');
    const firstCueSources = context.sources.slice(firstCueSourceStart);

    const secondCueSourceStart = context.sources.length;
    service.playCue('inhale', '#e11d48');
    const secondCueSources = context.sources.slice(secondCueSourceStart);

    firstCueSources.forEach((source) => source.onEnded?.());
    secondCueSources.forEach((source) => source.onEnded?.());

    const reverb = [...(service as unknown as {
      cueReverbCache: Map<string, FakeConvolver>;
    }).cueReverbCache.values()][0];
    expect(reverb).toBeDefined();
    expect(reverb.disconnectCalls.length).toBeGreaterThan(0);
    expect(reverb.disconnectCalls.every((destination) => destination !== undefined)).toBe(true);
  });

  it('splits each phase cue only at nodes that write their own output buffer', async () => {
    // On react-native-audio-api 0.13.6 a gain or filter node processes in
    // place on its input's buffer, and the second node that reads its output
    // gets silence. A cue graph that splits at such a node loses a path.
    const context = new FakeContext();
    const service = createService(context);
    await service.startDrone('#e11d48');

    const nodeStart = context.createdNodes.length;
    service.setBreathingMode(ModeName.Box);
    service.playCue('inhale', '#e11d48');
    const cueNodes = new Set<unknown>(context.createdNodes.slice(nodeStart));
    const reverbs = [...(service as unknown as { cueReverbCache: Map<string, FakeConvolver> }).cueReverbCache.values()];
    reverbs.forEach((reverb) => cueNodes.add(reverb));

    const splits = [...cueNodes].filter(
      (node) => (node as FakeNode).connections.filter((destination) => cueNodes.has(destination)).length > 1,
    );
    expect(splits.length).toBeGreaterThan(0);
    expect(splits.every((node) => node instanceof FakePanner || node instanceof FakeConvolver)).toBe(true);
  });

  it('bounds completion-cue graph lifetime when ended is interrupted', async () => {
    vi.useFakeTimers();
    const context = new FakeContext();
    const service = createService(context);
    await service.startDrone('#e11d48');

    service.playCompletionCue();
    expect((service as unknown as { activeCueBuses: Set<unknown> }).activeCueBuses.size).toBe(1);

    vi.advanceTimersByTime(1200);

    expect((service as unknown as { activeCueBuses: Set<unknown> }).activeCueBuses.size).toBe(0);
  });

  it('scales masterGain cleanly with setMasterVolume without fighting toggleMute', async () => {
    const context = new FakeContext();
    const service = createService(context);

    // Pre-context volume should be applied when output chain builds.
    service.setMasterVolume(0.65);
    expect(service.getMasterVolume()).toBe(0.65);
    await service.startDrone('#e11d48');

    const masterGain = (service as unknown as { masterGain: FakeGain }).masterGain;
    expect(masterGain.gain.value).toBeCloseTo(0.65, 5);

    // Muting drops gain to 0; unmuting restores the saved volume, not 1.
    service.toggleMute(true);
    expect(masterGain.gain.value).toBe(0);
    service.setMasterVolume(0.4);
    expect(masterGain.gain.value).toBe(0);
    service.toggleMute(false);
    expect(masterGain.gain.value).toBeCloseTo(0.4, 5);

    // Clamping boundaries.
    service.setMasterVolume(1.5);
    expect(masterGain.gain.value).toBe(1);
    service.setMasterVolume(-0.2);
    expect(masterGain.gain.value).toBe(0);
  });
});

describe('audio release timelines', () => {
  const masterOf = (service: AudioService) =>
    (service as unknown as { masterGain: FakeGain }).masterGain.gain;

  function expectRelease(param: FakeParam, now: number) {
    const [anchor, release] = param.timeline.slice(-2);
    expect(anchor).toMatchObject({ kind: 'set', time: now });
    expect(anchor.value).toBeGreaterThan(0);
    expect(release).toMatchObject({ kind: 'linear', value: 0 });
    expect(release.time).toBeGreaterThan(now);
    return release.time;
  }

  it('releases the guide bus before stopping its voices', async () => {
    vi.useFakeTimers();
    const context = new FakeContext();
    const service = createService(context);
    await service.startSoundGuide('#e11d48');
    const { soundGuide } = service as unknown as { soundGuide: { voiceBus: FakeGain } };
    context.currentTime = 3;
    service.stopSoundGuide();
    const end = expectRelease(soundGuide.voiceBus.gain, context.currentTime);
    expect(context.sources.length).toBeGreaterThan(0);
    for (const source of context.sources) expect(source.stopCalls.at(-1)).toBeGreaterThanOrEqual(end);
  });

  it('releases every drone partial before its oscillator stops', async () => {
    const context = new FakeContext();
    const service = createService(context);
    await service.startDrone('#e11d48');
    const { droneNodes } = service as unknown as { droneNodes: Array<{ gain: FakeGain; osc: FakeSource }> };
    context.currentTime = 3;
    service.stopDrone();
    expect(droneNodes.length).toBeGreaterThan(0);
    for (const { gain, osc } of droneNodes) {
      const end = expectRelease(gain.gain, context.currentTime);
      expect(osc.stopCalls.at(-1)).toBeGreaterThanOrEqual(end);
    }
  });

  it('leaves the context running until the master release can render on disposal', async () => {
    vi.useFakeTimers();
    const context = new FakeContext();
    const service = createService(context);
    await service.startDrone('#e11d48');
    context.currentTime = 3;
    const master = masterOf(service);
    const disposal = service.dispose();
    const end = expectRelease(master, context.currentTime);
    await vi.advanceTimersByTimeAsync(Math.floor((end - context.currentTime) * 1000) - 1);
    expect(context.state).toBe('running');
    await vi.advanceTimersByTimeAsync(100);
    await disposal;
    expect(context.state).toBe('closed');
  });

  it.each([0, 0.25])('finishes a %ss fade before suspension and eases back to the saved level', async (fadeSeconds) => {
    vi.useFakeTimers();
    const context = new FakeContext();
    const service = createService(context);
    service.setMasterVolume(0.65);
    await service.startDrone('#e11d48');
    context.currentTime = 3;
    const master = masterOf(service);
    const suspension = service.fadeOutAndSuspend({ fadeSeconds });
    const end = expectRelease(master, context.currentTime);
    expect(end - context.currentTime).toBeCloseTo(Math.max(0.05, fadeSeconds));
    await vi.advanceTimersByTimeAsync(Math.floor((end - context.currentTime) * 1000) - 1);
    expect(context.state).toBe('running');
    context.currentTime = end;
    await vi.advanceTimersByTimeAsync(100);
    await suspension;
    expect(context.state).toBe('suspended');
    expect(master.timeline.slice(-2)).toMatchObject([
      { kind: 'set', time: end, value: 0 },
      { kind: 'target', time: end, value: 0.65 },
    ]);
    expect(master.timeline.at(-1)?.constant).toBeGreaterThan(0);
  });

  it('does not suspend a session restarted during the fade', async () => {
    vi.useFakeTimers();
    const context = new FakeContext();
    const service = createService(context);
    await service.startDrone('#e11d48');
    const suspension = service.fadeOutAndSuspend();
    await vi.advanceTimersByTimeAsync(100);
    await service.resume();
    await vi.advanceTimersByTimeAsync(500);
    await suspension;
    expect(context.state).toBe('running');
    expect(masterOf(service).value).toBe(1);
  });

  it('keeps the output open for the completion cue after stopping layers and cues', async () => {
    vi.useFakeTimers();
    const context = new FakeContext();
    const service = createService(context);
    await service.startDrone('#e11d48');
    service.stopAmbient();
    service.stopCues();
    const before = context.sources.length;
    service.playCompletionCue();
    const notes = context.sources.slice(before);
    expect(notes).toHaveLength(2);
    expect(notes.every((note) => note.started)).toBe(true);
    await vi.advanceTimersByTimeAsync(750);
    expect(context.state).toBe('running');
    expect(masterOf(service).value).toBeGreaterThan(0);
  });

  it('resumes an interrupted context on demand', async () => {
    vi.useFakeTimers();
    const context = new FakeContext();
    const service = createService(context);
    await service.startDrone('#e11d48');
    context.state = 'interrupted';
    const resume = service.resume();
    context.resolveResume?.();
    expect(await resume).toBe(true);
    expect(context.state).toBe('running');
  });
});

describe('sound guide phase plan', () => {
  const profile = soundGuideProfileFor(ModeName.Box);
  const first = <T,>(items: T[]) => items[0];
  const last = <T,>(items: T[]) => items[items.length - 1];
  const endOf = (plan: GuidePhasePlan): GuideState => guideStateAt(plan, plan.duration);
  const play = (phases: Array<{ kind: GuidePhaseKind; seconds: number; topUpFollows?: boolean }>) => {
    let from = GUIDE_REST;
    return phases.map((phase) => {
      const plan = planGuidePhase({
        kind: phase.kind,
        durationSeconds: phase.seconds,
        from,
        profile,
        topUpFollows: phase.topUpFollows,
      });
      from = endOf(plan);
      return plan;
    });
  };

  it('rises through the inhale and falls through the exhale', () => {
    const [inhale, exhale] = play([
      { kind: 'inhale', seconds: 5.5 },
      { kind: 'exhale', seconds: 5.5 },
    ]);

    expect(first(inhale.states)).toMatchObject({ position: 0, level: 0 });
    expect(endOf(inhale).position).toBeCloseTo(1, 5);
    expect(endOf(inhale).level).toBeCloseTo(1, 5);
    expect(first(inhale.notes[1]).value).toBe(0);
    expect(last(inhale.notes[1]).value).toBeGreaterThan(0.05);
    expect(last(inhale.notes[0]).value).toBeGreaterThan(last(inhale.notes[1]).value);

    expect(endOf(exhale).position).toBeCloseTo(0, 5);
    expect(endOf(exhale).level).toBeLessThan(0.2);
    expect(last(exhale.notes[1]).value).toBeCloseTo(0, 6);
    expect(last(exhale.notes[0]).value).toBeGreaterThan(0);
  });

  it('fills to a peak at the end of the inhale and empties as its mirror', () => {
    const [, , inhale, exhale] = play([
      { kind: 'inhale', seconds: 5.5 },
      { kind: 'exhale', seconds: 5.5 },
      { kind: 'inhale', seconds: 5.5 },
      { kind: 'exhale', seconds: 5.5 },
    ]);
    const rises = (curve: Array<{ value: number }>) =>
      curve.every((point, index) => index === 0 || point.value >= curve[index - 1].value - 1e-9);
    const falls = (curve: Array<{ value: number }>) =>
      curve.every((point, index) => index === 0 || point.value <= curve[index - 1].value + 1e-9);
    const curvesOf = (plan: GuidePhasePlan) => [plan.notes[0], plan.notes[1], plan.toneLowpassHz];

    curvesOf(inhale).forEach((curve) => {
      expect(rises(curve)).toBe(true);
      expect(last(curve).value).toBeGreaterThan(curve[Math.floor(curve.length * 0.75)].value);
    });
    curvesOf(exhale).forEach((curve) => {
      expect(falls(curve)).toBe(true);
      expect(last(curve).value).toBeLessThan(curve[Math.floor(curve.length * 0.75)].value);
    });
    inhale.notes[0].forEach((point, index) => {
      const mirrored = exhale.notes[0][exhale.notes[0].length - 1 - index];
      expect(mirrored.value).toBeCloseTo(point.value, 2);
    });
  });

  it('holds still', () => {
    const [, holdIn, , holdOut] = play([
      { kind: 'inhale', seconds: 4 },
      { kind: 'holdIn', seconds: 4 },
      { kind: 'exhale', seconds: 4 },
      { kind: 'holdOut', seconds: 4 },
    ]);
    [holdIn, holdOut].forEach((hold) => {
      [...hold.notes, hold.toneLowpassHz].forEach((curve) => {
        const settled = curve.filter((point) => point.at >= 1.3).map((point) => point.value);
        expect(Math.max(...settled) - Math.min(...settled)).toBeCloseTo(0, 6);
      });
    });
  });

  it('stays warm: no noise by default, and a capped brightness', () => {
    Object.values(ModeName).forEach((mode) => {
      const modeProfile = soundGuideProfileFor(mode);
      const plan = planGuidePhase({ kind: 'inhale', durationSeconds: 4, from: GUIDE_REST, profile: modeProfile });
      expect(Math.max(...plan.toneLowpassHz.map((point) => point.value))).toBeLessThanOrEqual(1200);
      const air = Math.max(...plan.airGain.map((point) => point.value));
      expect(air).toBeLessThanOrEqual(mode === ModeName.Ujjayi ? 0.07 : 0);
    });
  });

  it('tells a full-lungs hold from an empty-lungs hold', () => {
    const [, holdIn, , holdOut] = play([
      { kind: 'inhale', seconds: 4 },
      { kind: 'holdIn', seconds: 4 },
      { kind: 'exhale', seconds: 4 },
      { kind: 'holdOut', seconds: 4 },
    ]);

    expect(endOf(holdIn).position).toBeCloseTo(1, 5);
    expect(endOf(holdOut).position).toBeCloseTo(0, 5);
    expect(endOf(holdIn).level).toBeGreaterThan(0.5);
    expect(endOf(holdOut).level).toBeLessThan(0.2);
    expect(endOf(holdIn).level).toBeGreaterThan(endOf(holdOut).level * 3);
  });

  it('plays the double inhale as two rising steps, then one fall', () => {
    const [inhale, topUp, exhale] = play([
      { kind: 'inhale', seconds: 2.5, topUpFollows: true },
      { kind: 'inhaleTopUp', seconds: 1.5 },
      { kind: 'exhale', seconds: 6 },
    ]);

    expect(endOf(inhale).position).toBeCloseTo(1, 5);
    expect(endOf(inhale).level).toBeLessThan(0.9);
    const dip = Math.min(...topUp.states.map((state) => state.level));
    expect(dip).toBeLessThan(endOf(inhale).level - 0.15);
    expect(endOf(topUp).position).toBeCloseTo(2, 5);
    expect(endOf(topUp).level).toBeCloseTo(1, 5);
    expect(last(inhale.notes[2]).value).toBe(0);
    expect(last(topUp.notes[2]).value).toBeGreaterThan(0.03);
    [inhale, topUp].forEach((sip) => expect(sip.marker.notes[1]).toBeGreaterThan(sip.marker.notes[0]));
    expect(topUp.marker.notes[1]).toBeGreaterThan(inhale.marker.notes[1]);
    expect(exhale.marker.notes[1]).toBeLessThan(exhale.marker.notes[0]);
    expect(first(exhale.states).position).toBeCloseTo(2, 5);
    expect(endOf(exhale).position).toBeCloseTo(0, 5);
  });

  it('never steps a curve at a phase boundary', () => {
    const plans = play([
      { kind: 'inhale', seconds: 2.5, topUpFollows: true },
      { kind: 'inhaleTopUp', seconds: 1.5 },
      { kind: 'holdIn', seconds: 4 },
      { kind: 'exhale', seconds: 6 },
      { kind: 'holdOut', seconds: 1 },
      { kind: 'inhale', seconds: 4 },
    ]);

    plans.slice(1).forEach((plan, index) => {
      const previous = plans[index];
      plan.notes.forEach((curve, note) => {
        expect(first(curve).value).toBeCloseTo(last(previous.notes[note]).value, 6);
      });
      expect(first(plan.airGain).value).toBeCloseTo(last(previous.airGain).value, 6);
      expect(first(plan.toneLowpassHz).value).toBeCloseTo(last(previous.toneLowpassHz).value, 6);
    });
  });

  it('continues from mid-curve when the next phase arrives early', () => {
    const inhale = planGuidePhase({ kind: 'inhale', durationSeconds: 4, from: GUIDE_REST, profile });
    const interrupted = guideStateAt(inhale, 2);
    const exhale = planGuidePhase({ kind: 'exhale', durationSeconds: 4, from: interrupted, profile });

    expect(interrupted.level).toBeGreaterThan(0);
    expect(interrupted.level).toBeLessThan(1);
    expect(first(exhale.states).level).toBeCloseTo(interrupted.level, 6);
    expect(first(exhale.states).position).toBeCloseTo(interrupted.position, 6);
  });

  it('keeps every mode inside one loudness budget', () => {
    const peaks = Object.values(ModeName).map((mode) => {
      const modeProfile = soundGuideProfileFor(mode);
      const plan = planGuidePhase({ kind: 'inhale', durationSeconds: 4, from: GUIDE_REST, profile: modeProfile });
      const tone = Math.max(...plan.notes.flatMap((curve) => curve.map((point) => point.value)));
      const air = Math.max(...plan.airGain.map((point) => point.value));
      return { tone, air };
    });

    peaks.forEach(({ tone, air }) => {
      expect(tone).toBeGreaterThan(0.05);
      expect(tone).toBeLessThanOrEqual(0.2);
      expect(air).toBeLessThanOrEqual(0.4);
    });
  });

  it('keeps the ladder low, with harmonics a phone speaker can play', () => {
    [87.31, 110, 130.81, 146.83, 164.81].forEach((root) => {
      const base = ladderBaseHz(root);
      expect(base).toBeGreaterThanOrEqual(123.5);
      expect(base).toBeLessThan(247);
      expect(base * 2).toBeGreaterThanOrEqual(247);
      expect(Math.log2(base / root) % 1).toBeCloseTo(0, 6);
    });
  });
});

describe('sound guide lifecycle', () => {
  const guideOf = (service: AudioService) =>
    (service as unknown as { soundGuide: unknown }).soundGuide;

  it('does not resurrect the guide after stop while context startup is awaited', async () => {
    const context = new FakeContext();
    context.state = 'suspended';
    const service = createService(context);

    const startup = service.startSoundGuide('#e11d48');
    await Promise.resolve();
    service.stopSoundGuide();
    context.resolveResume?.();
    await startup;

    expect(guideOf(service)).toBeNull();
    expect(context.sources.filter((source) => source.started)).toHaveLength(0);
  });

  it('stops every source and disconnects every node after the release tail', async () => {
    vi.useFakeTimers();
    const context = new FakeContext();
    const service = createService(context);
    service.setBreathingMode(ModeName.Sigh);

    const nodeStart = context.createdNodes.length;
    await service.startSoundGuide('#0ea5e9');
    service.playGuidePhase('inhale', 2.5, { topUpFollows: true });
    const guideSources = context.sources.filter((source) => source.started);
    expect(guideSources).toHaveLength(11);

    service.stopSoundGuide({ seconds: 1.6, closing: true });
    expect(guideOf(service)).toBeNull();
    vi.advanceTimersByTime(8000);

    const guideNodes = context.createdNodes
      .slice(nodeStart)
      .filter((node) => !(node instanceof FakeSource) && !(node instanceof FakeConvolver));
    expect(guideSources.every((source) => source.stopCalls.length > 1)).toBe(true);
    expect(guideNodes.filter((node) => node instanceof FakeFilter).every((node) => node.disconnectCalls.length > 0)).toBe(true);
    const reverb = [...(service as unknown as {
      cueReverbCache: Map<string, FakeConvolver>;
    }).cueReverbCache.values()][0];
    expect(reverb.disconnectCalls.every((destination) => destination !== undefined)).toBe(true);
  });

  it('plays nothing while the guide is off', async () => {
    const context = new FakeContext();
    const service = createService(context);
    await service.startDrone('#e11d48');

    const sourceStart = context.sources.length;
    service.playGuidePhase('inhale', 4);

    expect(context.sources.slice(sourceStart)).toHaveLength(0);
  });
});

describe('Studio session playback', () => {
  function setup(mode: ModeName, fail?: string) {
    const context = new FakeContext();
    const load = vi.fn(async (id: string) => {
      if (id === fail) throw new Error('offline');
      return { id, length: 480000, duration: 10 } as unknown as AudioBuffer;
    });
    const service = new AudioService({
      platform: {
        createContext: () => context as unknown as AudioContext,
        loadAudioBuffer: load,
        preferLinearRamps: true,
      },
    });
    service.setBreathingMode(mode);
    const played = () => context.sources.filter(source => source.buffer && 'id' in (source.buffer as object));
    const ids = () => played().map(source => (source.buffer as { id: string }).id);
    return { context, service, load, played, ids };
  }

  it.each([0.5, 1, 2])('keeps pitch and a one-second linear overlap at pace %s', async pace => {
    const { context, service, played, ids } = setup(ModeName.Box);
    await service.preloadStudio(ModeName.Box);
    await service.resume();
    expect(service.beginSession()).toBe('studio');
    service.playStudioPhase('inhale');
    context.currentTime = 4 * pace;
    service.playStudioPhase('holdIn');
    const [first, next] = played();
    const gain = first.connections[0] as FakeGain;
    const bus = gain.connections[0] as FakeGain;
    expect(bus.gain.value).toBe(0.7079);
    expect((next.connections[0] as FakeGain).connections[0]).toBe(bus);
    expect(gain.gain.timeline.slice(-2)).toMatchObject([
      { kind: 'set', value: 1, time: 4 * pace },
      { kind: 'linear', value: 0, time: 4 * pace + 1 },
    ]);
    expect(first.stopCalls.at(-1)).toBeCloseTo(4 * pace + 1.05);
    expect(first.disconnectCalls).toHaveLength(0);
    first.onEnded?.();
    expect(first.disconnectCalls).toHaveLength(1);
    expect(gain.disconnectCalls).toHaveLength(1);
    context.currentTime += 4 * pace;
    service.playStudioPhase('exhale');
    context.currentTime += 4 * pace;
    service.playStudioPhase('holdOut');
    expect(ids()).toEqual(['inhale', 'hold', 'exhale', 'empty'].map(name => '01-box-aligned-' + name));
    await service.dispose();
    expect(bus.disconnectCalls).toHaveLength(1);
    expect(played().every(source => source.onEnded === null)).toBe(true);
  });

  it('uses the opening Sigh once, rests silently, then settles until the next session', async () => {
    const { context, service, ids } = setup(ModeName.Sigh);
    await service.preloadStudio(ModeName.Sigh);
    await service.resume();
    service.beginSession();
    const cycle = () => {
      for (const kind of ['inhale', 'inhaleTopUp', 'exhale', 'holdOut'] as const) {
        service.playStudioPhase(kind);
        context.currentTime += 1;
      }
    };
    cycle();
    service.stopAmbient();
    cycle();
    cycle();
    service.beginSession();
    cycle();
    const first = ['inhale', 'topup', 'exhale'];
    const later = first.map(id => id + 'B');
    expect(ids()).toEqual([...first, ...later, ...later, ...first].map(id => '04-sigh-aligned-' + id));
    await service.dispose();
  });

  it('fades Relax over three seconds and suppresses completion cues including classic', async () => {
    const { context, service, played } = setup(ModeName.Relax);
    await service.preloadStudio(ModeName.Relax);
    await service.resume();
    service.beginSession();
    service.playStudioPhase('exhale');
    context.currentTime = 8;
    service.finishStudio();
    const [source] = played();
    expect((source.connections[0] as FakeGain).gain.timeline.at(-1)).toMatchObject({ kind: 'linear', time: 11, value: 0 });
    const count = context.sources.length;
    service.playCompletionCue();
    service.beginSession('classic');
    service.playCompletionCue();
    expect(context.sources).toHaveLength(count);
    await service.dispose();
  });

  it('shortens overlapping releases on mute without jumping back to full gain, then cleans up on pause and mode change', async () => {
    const { context, service, played } = setup(ModeName.Box);
    await service.preloadStudio(ModeName.Box);
    await service.resume();
    service.beginSession();
    service.playStudioPhase('inhale');
    context.currentTime = 4;
    service.playStudioPhase('holdIn');
    context.currentTime = 4.5;
    service.toggleMute(true);
    const [first, second] = played();
    expect((first.connections[0] as FakeGain).gain.timeline.at(-2)?.value).toBeCloseTo(0.5);
    expect(second.stopCalls.at(-1)).toBeCloseTo(4.6);
    service.playStudioPhase('exhale');
    expect(played()).toHaveLength(2);
    service.toggleMute(false);
    service.playStudioPhase('exhale', 1);
    context.currentTime = 6;
    service.stopAmbient();
    expect(played()[2].stopCalls.at(-1)).toBeCloseTo(6.1);
    service.playStudioPhase('inhale');
    service.setBreathingMode(ModeName.Belly);
    expect(played()[3].stopCalls.at(-1)).toBeCloseTo(6.1);
    service.playStudioPhase('inhale');
    expect(played()).toHaveLength(4);
    await service.dispose();
  });

  it('deduplicates in-flight loads and keeps an early start on Guide until the next run', async () => {
    const { service, load } = setup(ModeName.Sigh);
    const pending = service.preloadStudio(ModeName.Sigh);
    expect(service.beginSession()).toBe('guide');
    await Promise.all([pending, service.preloadStudio(ModeName.Sigh)]);
    expect(load).toHaveBeenCalledTimes(6);
    expect(service.sound).toBe('guide');
    for (const option of ['classic', 'guide', 'studio']) {
      expect(service.beginSession(new URLSearchParams('?sound=' + option).get('sound'))).toBe(option);
    }
    await service.preloadStudio(ModeName.Sigh);
    expect(load).toHaveBeenCalledTimes(6);
  });

  it('plays fallback audio if even one required stem fails and retries only missing files', async () => {
    const { service, context, load } = setup(ModeName.Box, '01-box-aligned-empty');
    await service.preloadStudio(ModeName.Box);
    await service.resume();
    expect(service.beginSession()).toBe('guide');
    await service.startSoundGuide();
    service.playGuidePhase('inhale', 4);
    expect(context.sources.filter(node => node.started).length).toBeGreaterThan(1);
    expect(load).toHaveBeenCalledTimes(5);
    service.stopAmbient();
    expect(service.beginSession(null, 'classic')).toBe('classic');
    await service.dispose();
  });

  it.each([ModeName.WimHof, ModeName.Tummo, ModeName.Buteyko, ModeName.NadiShodhana, ModeName.BreathOfFire])(
    'does not fetch recordings for %s', async mode => {
      const { service, load } = setup(mode);
      await service.preloadStudio(mode);
      expect(service.beginSession()).toBe(mode === ModeName.WimHof ? 'classic' : 'guide');
      expect(load).not.toHaveBeenCalled();
    },
  );

  it('resolves Sigh cycle-0 readiness before cycle-1+ stems finish and prefetches settled stems in the background', async () => {
    const context = new FakeContext();
    const deferred = new Map<string, (buf: AudioBuffer) => void>();
    const load = vi.fn((id: string) => {
      if (id.endsWith('B')) {
        return new Promise<AudioBuffer | null>(resolve => {
          deferred.set(id, resolve);
        });
      }
      return Promise.resolve({ id, length: 480000, duration: 10 } as unknown as AudioBuffer);
    });
    const service = new AudioService({
      platform: {
        createContext: () => context as unknown as AudioContext,
        loadAudioBuffer: load,
        preferLinearRamps: true,
      },
    });
    service.setBreathingMode(ModeName.Sigh);

    // Preload resolves as soon as the 3 cycle-0 stems finish; 3 settled stems are kicked off in background.
    await service.preloadStudio(ModeName.Sigh);
    await service.resume();
    expect(service.beginSession()).toBe('studio');
    expect(deferred.size).toBe(3);

    const playedIds = () =>
      context.sources
        .filter(source => source.buffer && 'id' in (source.buffer as object))
        .map(source => (source.buffer as { id: string }).id);

    // Cycle 0 plays opening stems.
    service.playStudioPhase('inhale');
    context.currentTime += 2.5;
    service.playStudioPhase('inhaleTopUp');
    context.currentTime += 1.5;
    service.playStudioPhase('exhale');
    context.currentTime += 6;

    // Cycle 1 arrives before settled stems resolve: falls back cleanly to cycle-0 inhale (never silence).
    service.playStudioPhase('inhale');
    expect(playedIds().at(-1)).toBe('04-sigh-aligned-inhale');

    // Once background prefetch resolves, settled stems play automatically.
    for (const [id, resolve] of deferred) {
      resolve({ id, length: 480000, duration: 10 } as unknown as AudioBuffer);
    }
    await Promise.resolve();
    await Promise.resolve();
    context.currentTime += 2.5;
    service.playStudioPhase('inhaleTopUp');
    expect(playedIds().at(-1)).toBe('04-sigh-aligned-topupB');
    await service.dispose();
  });

  it('bounds decoded AudioBuffer cache via mode LRU without evicting an actively fading voice', async () => {
    const { context, service, load } = setup(ModeName.Box);
    const studio = (service as unknown as {
      studio: { cachedModes: readonly ModeName[]; cachedStemCount: number; activeVoiceCount: number };
    }).studio;

    await service.preloadStudio(ModeName.Box);
    await service.resume();
    expect(service.beginSession()).toBe('studio');
    service.playStudioPhase('inhale');
    expect(studio.activeVoiceCount).toBe(1);

    // Switch through Relax and Coherent while Box's inhale voice is still fading out.
    service.setBreathingMode(ModeName.Relax);
    await service.preloadStudio(ModeName.Relax);
    service.setBreathingMode(ModeName.Coherent);
    await service.preloadStudio(ModeName.Coherent);

    // Box must stay protected while its voice is still active/fading.
    expect(studio.cachedModes).toContain(ModeName.Box);

    // Once the fading Box voice ends, LRU immediately evicts Box down to 2 cached modes.
    const boxSource = context.sources.find(s => (s.buffer as { id?: string } | null)?.id === '01-box-aligned-inhale');
    expect(boxSource).toBeDefined();
    boxSource?.onEnded?.();
    expect(studio.cachedModes).toEqual([ModeName.Relax, ModeName.Coherent]);
    expect(studio.cachedStemCount).toBe(5); // 3 Relax + 2 Coherent

    // Cycling through all remaining studio modes keeps cache bounded to 2 modes (never all 21 stems).
    for (const mode of [ModeName.Sigh, ModeName.Ujjayi, ModeName.Belly, ModeName.PursedLip]) {
      service.setBreathingMode(mode);
      await service.preloadStudio(mode);
      expect(studio.cachedModes.length).toBeLessThanOrEqual(2);
    }
    expect(studio.cachedModes).toEqual([ModeName.Belly, ModeName.PursedLip]);
    expect(studio.cachedStemCount).toBe(4);

    // Returning to an evicted mode cleanly reloads it.
    const callsBefore = load.mock.calls.length;
    service.setBreathingMode(ModeName.Box);
    await service.preloadStudio(ModeName.Box);
    expect(load.mock.calls.length).toBe(callsBefore + 4);
    expect(service.beginSession()).toBe('studio');
    await service.dispose();
  });

  it('leaks zero source or gain nodes across repeated start, pause, and mode-switch cycles', async () => {
    vi.useFakeTimers();
    const { context, service } = setup(ModeName.Box);
    const studio = (service as unknown as {
      studio: { activeVoiceCount: number };
    }).studio;

    const modes = [ModeName.Box, ModeName.Relax, ModeName.Coherent, ModeName.Ujjayi, ModeName.Belly, ModeName.PursedLip];
    await service.resume();
    for (const mode of modes) {
      service.setBreathingMode(mode);
      await service.preloadStudio(mode);
      expect(service.beginSession()).toBe('studio');
      service.playStudioPhase('inhale');
      context.currentTime += 1;
      service.playStudioPhase('exhale');
      context.currentTime += 1;
      service.stopAmbient();
      vi.advanceTimersByTime(1500);
    }

    expect(studio.activeVoiceCount).toBe(0);
    const studioSources = context.sources.filter(s => s.buffer && 'id' in (s.buffer as object));
    expect(studioSources.length).toBe(modes.length * 2);
    for (const source of studioSources) {
      expect(source.disconnectCalls.length).toBeGreaterThan(0);
      const gain = source.connections[0] as FakeGain;
      expect(gain.disconnectCalls.length).toBeGreaterThan(0);
    }
    vi.useRealTimers();
    await service.dispose();
  });
});
