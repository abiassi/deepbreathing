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
  const STEMS = ['v2-bed-harmony', 'v2-bed-melody', 'v2-bed-answer', 'v2-cue-inhale', 'v2-cue-hold', 'v2-cue-exhale', 'v2-cue-empty'];
  const seconds: Record<string, number> = { 'ambient-bed': 40, 'v2-bed-harmony': 36, 'v2-bed-melody': 42, 'v2-bed-answer': 28 };

  function setup(mode: ModeName, fail?: string) {
    const context = new FakeContext();
    const starts: Array<{ id: string; at: number; offset: number; source: FakeSource }> = [];
    const createSource = context.createBufferSource.bind(context);
    context.createBufferSource = () => {
      const source = createSource();
      const start = source.start.bind(source);
      source.start = (when = 0, offset = 0) => {
        const id = (source.buffer as { id?: string } | null)?.id;
        if (id) starts.push({ id, at: when, offset, source });
        start(when);
      };
      return source;
    };
    const load = vi.fn(async (id: string) => {
      if (id === fail) throw new Error('offline');
      const duration = seconds[id] ?? 2.2;
      return { id, length: duration * 48000, duration } as unknown as AudioBuffer;
    });
    const service = new AudioService({
      platform: {
        createContext: () => context as unknown as AudioContext,
        loadAudioBuffer: load,
        preferLinearRamps: true,
      },
    });
    service.setBreathingMode(mode);
    const start = async () => {
      await service.preloadStudio(mode);
      await service.resume();
      expect(service.beginSession()).toBe('studio');
    };
    const bed = () => starts.filter(({ id }) => id.startsWith('v2-bed'));
    const cues = () => starts.filter(({ id }) => id.startsWith('v2-cue'));
    const voices = () => (service as unknown as { studio: { activeVoiceCount: number } }).studio.activeVoiceCount;
    return { context, service, load, start, starts, bed, cues, voices };
  }

  it('switches complete scores without replaying a cue and ignores superseded loads', async () => {
    const { service, start, starts, load, context } = setup(ModeName.Box);
    await start();
    expect(load).toHaveBeenCalledTimes(7);
    service.playStudioPhase('inhale');
    const before = starts.length;
    await Promise.all([service.preloadStudio(ModeName.Box, 'ambient'), service.preloadStudio(ModeName.Box, 'melodic')]);
    expect(starts).toHaveLength(before);
    await service.preloadStudio(ModeName.Box, 'ambient');
    expect(starts.slice(before).map(v => v.id)).toEqual(['ambient-bed']);
    expect(service.studioSoundscape).toBe('ambient');
    expect(service.inKeyBinauralCarrierHz()).toBeCloseTo(195.65);
    context.currentTime = 4;
    service.playStudioPhase('inhaleTopUp');
    expect(starts.at(-1)?.id).toBe('ambient-cue-hold');
    await service.preloadStudio(ModeName.Box, 'melodic');
    service.playStudioPhase('exhale');
    expect(starts.at(-1)?.id).toBe('v2-cue-exhale');
    expect(service.studioSoundscape).toBe('melodic');
    await service.dispose();
  });

  it('reports the score that actually plays when the new bed fails to load', async () => {
    const { service, start, starts } = setup(ModeName.Box, 'ambient-bed');
    await start();
    await service.preloadStudio(ModeName.Box, 'ambient');
    expect(service.beginSession(null, 'guide', 'ambient')).toBe('studio');
    service.playStudioPhase('inhale');
    expect(starts.at(-1)?.id).toBe('v2-cue-inhale');
    expect(service.studioSoundscape).toBe('melodic');
    await service.dispose();
  });

  it.each([0.5, 1, 2])('moves only the cues at pace %s and leaves the music on its own clock', async pace => {
    const { context, service, start, bed, cues } = setup(ModeName.Box);
    await start();
    const kinds = ['inhale', 'holdIn', 'exhale', 'holdOut'] as const;
    for (let i = 0; i * 4 * pace <= 80; i++) {
      context.currentTime = i * 4 * pace;
      service.playStudioPhase(kinds[i % 4]);
    }
    expect(cues().slice(0, 4).map(({ id, at }) => [id, at])).toEqual([
      ['v2-cue-inhale', 0], ['v2-cue-hold', 4 * pace], ['v2-cue-exhale', 8 * pace], ['v2-cue-empty', 12 * pace],
    ]);
    const at = (id: string) => bed().filter(tile => tile.id === id && tile.at <= 80).map(tile => tile.at);
    expect(at('v2-bed-harmony')).toEqual([0, 31, 62]);
    expect(at('v2-bed-melody')).toEqual([0, 37, 74]);
    expect(at('v2-bed-answer')).toEqual([0, 23, 46, 69]);
    expect(bed().every(({ offset, source }) => offset === 0 && source.stopCalls.length === 1)).toBe(true);
    await service.dispose();
  });

  it('dips the music at each cue and continues from the level already reached', async () => {
    const { context, service, start, bed, cues } = setup(ModeName.Coherent);
    await start();
    service.playStudioPhase('inhale');
    const { gain } = bed()[0].source.connections[0] as FakeGain;
    expect(gain.timeline.slice(-4)).toMatchObject([
      { kind: 'set', value: 1, time: 0 }, { kind: 'linear', value: 0.631, time: 0.06 },
      { kind: 'set', value: 0.631, time: 0.25 }, { kind: 'linear', value: 1, time: 1.25 },
    ]);
    context.currentTime = 0.75;
    service.playStudioPhase('exhale');
    expect(gain.timeline.at(-4)?.value).toBeCloseTo(0.8155);
    expect(cues()[0].source.stopCalls).toHaveLength(1); // the first cue still rings
    await service.dispose();
  });

  it('gives Sigh a quieter second inhale and a silent rest', async () => {
    const { context, service, start, cues } = setup(ModeName.Sigh);
    await start();
    for (const kind of ['inhale', 'inhaleTopUp', 'exhale', 'holdOut'] as const) {
      service.playStudioPhase(kind);
      context.currentTime += 2;
    }
    expect(cues().map(({ id }) => id)).toEqual(['v2-cue-inhale', 'v2-cue-hold', 'v2-cue-exhale']);
    await service.dispose();
  });

  it('resumes the music where it stopped, without repeating a late cue', async () => {
    const { context, service, start, bed, cues } = setup(ModeName.Box);
    await start();
    service.playStudioPhase('inhale');
    context.currentTime = 10;
    service.toggleMute(true);
    service.playStudioPhase('exhale');
    expect(cues()).toHaveLength(1);
    context.currentTime = 50;
    service.toggleMute(false);
    const before = bed().length;
    service.playStudioPhase('exhale', 1);
    expect(cues()).toHaveLength(1);
    expect(bed().slice(before).filter(({ offset }) => offset > 0).map(({ id, at, offset }) => [id, at, offset]))
      .toEqual(['v2-bed-harmony', 'v2-bed-melody', 'v2-bed-answer'].map(id => [id, 50, 10]));
    service.beginSession();
    const restarted = bed().length;
    service.playStudioPhase('inhale');
    expect(bed().slice(restarted).find(({ id }) => id === 'v2-bed-harmony')).toMatchObject({ at: 50, offset: 0 });
    await service.dispose();
  });

  it('picks up a tail that was still ringing when the music resumes', async () => {
    const { context, service, start, bed } = setup(ModeName.Box);
    await start();
    service.playStudioPhase('inhale');
    context.currentTime = 33;
    service.stopAmbient();
    const before = bed().length;
    service.playStudioPhase('inhale');
    expect(bed().slice(before).filter(({ id, at }) => id === 'v2-bed-harmony' && at === 33).map(({ offset }) => offset)).toEqual([33, 2]);
    await service.dispose();
  });

  it('fades over three seconds at the end, and a stop during the fade shortens it from the level reached', async () => {
    const { context, service, start, bed } = setup(ModeName.Relax);
    await start();
    service.playStudioPhase('exhale');
    context.currentTime = 8;
    service.finishStudio();
    const fade = (bed()[0].source.connections[0] as FakeGain).connections[0] as FakeGain;
    expect(fade.gain.timeline.at(-1)).toMatchObject({ kind: 'linear', time: 11, value: 0 });
    context.currentTime = 9.5;
    service.stopAmbient();
    expect(fade.gain.timeline.at(-2)?.value).toBeCloseTo(0.5);
    expect(fade.gain.timeline.at(-1)?.time).toBeCloseTo(9.55);
    const count = context.sources.length;
    service.playCompletionCue();
    expect(context.sources).toHaveLength(count);
    await service.dispose();
  });

  it('restarts the music at the next phase after the device paused the audio clock', async () => {
    vi.useFakeTimers();
    const { context, service, start, bed } = setup(ModeName.Box);
    await start();
    service.playStudioPhase('inhale');
    context.currentTime = 5;
    await vi.advanceTimersByTimeAsync(60_000);
    const before = bed().length;
    service.playStudioPhase('inhale');
    expect(bed().slice(before)).toContainEqual(expect.objectContaining({ id: 'v2-bed-melody', at: 5, offset: 5 }));
    vi.useRealTimers();
    await service.dispose();
  });

  it('shares one set of recordings across modes and keeps an early start on Guide until the next run', async () => {
    const { service, load } = setup(ModeName.Sigh);
    const pending = service.preloadStudio(ModeName.Sigh);
    expect(service.beginSession()).toBe('guide');
    await Promise.all([pending, service.preloadStudio(ModeName.Sigh)]);
    expect(service.sound).toBe('guide');
    for (const option of ['classic', 'guide', 'studio']) {
      expect(service.beginSession(new URLSearchParams('?sound=' + option).get('sound'))).toBe(option);
    }
    for (const mode of [ModeName.Box, ModeName.Relax, ModeName.Coherent, ModeName.Ujjayi, ModeName.Belly, ModeName.PursedLip]) {
      service.setBreathingMode(mode);
      await service.preloadStudio(mode);
      expect(service.beginSession()).toBe('studio');
    }
    expect(load.mock.calls.map(([id]) => id).sort()).toEqual([...STEMS].sort());
  });

  it('plays fallback audio if one stem fails and retries only the missing file', async () => {
    const { service, context, load } = setup(ModeName.Box, 'v2-cue-empty');
    await service.preloadStudio(ModeName.Box);
    await service.resume();
    expect(service.beginSession()).toBe('guide');
    await service.startSoundGuide();
    service.playGuidePhase('inhale', 4);
    expect(context.sources.filter(node => node.started).length).toBeGreaterThan(1);
    expect(load).toHaveBeenCalledTimes(8);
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

  it('leaves no nodes behind across repeated start, pause and mode-switch cycles', async () => {
    vi.useFakeTimers();
    const { context, service, start, starts, voices } = setup(ModeName.Box);
    await start();
    for (const mode of [ModeName.Box, ModeName.Relax, ModeName.Sigh, ModeName.Belly]) {
      service.setBreathingMode(mode);
      expect(service.beginSession()).toBe('studio');
      service.playStudioPhase('inhale');
      context.currentTime += 1;
      service.playStudioPhase('exhale');
      context.currentTime += 1;
      service.stopAmbient();
      context.currentTime += 1;
      vi.advanceTimersByTime(1500);
    }
    expect(voices()).toBe(0);
    for (const { source } of starts) {
      expect(source.disconnectCalls.length).toBeGreaterThan(0);
      expect((source.connections[0] as FakeGain).disconnectCalls.length).toBeGreaterThan(0);
    }
    vi.useRealTimers();
    await service.dispose();
  });
});
