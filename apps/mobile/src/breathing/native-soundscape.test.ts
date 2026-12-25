import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ModeName } from '@resonance/domain';

import { useNativeSoundscape } from './native-soundscape';

const native = vi.hoisted(() => ({
  platform: { OS: 'ios' },
  session: vi.fn(),
  focus: vi.fn((update: (silent: boolean) => void) => {
    update(false);
    return vi.fn();
  }),
  cleanup: () => {},
  engine: {
    sound: 'studio',
    preloadStudio: vi.fn(),
    setBreathingMode: vi.fn(),
    setThemeColor: vi.fn(),
    beginSession: vi.fn(),
    resume: vi.fn(async () => true),
    toggleMute: vi.fn(),
    playStudioPhase: vi.fn(),
    finishStudio: vi.fn(),
    playCompletionCue: vi.fn(),
    startBinaural: vi.fn(),
    stopBinaural: vi.fn(),
    inKeyBinauralCarrierHz: () => 196,
    stopAmbient: vi.fn(),
    stopCues: vi.fn(),
    dispose: vi.fn(),
  },
}));

vi.mock('react', () => ({
  useCallback: (callback: unknown) => callback,
  useRef: (current: unknown) => ({ current }),
  useEffect: (mount: () => () => void) => { native.cleanup = mount(); },
}));
vi.mock('react-native', () => ({ Platform: native.platform }));
vi.mock('react-native-audio-api', () => ({ AudioManager: { setAudioSessionOptions: native.session } }));
vi.mock('./android-playback', () => ({ beginAndroidPlayback: native.focus }));
vi.mock('./studio-assets', () => ({ loadStudioBuffer: vi.fn() }));
vi.mock('@resonance/audio', async () => ({
  ModeName: (await import('@resonance/domain')).ModeName,
  AudioService: class { constructor() { return native.engine; } },
}));

describe('native Studio handoff', () => {
  const { engine } = native;
  beforeEach(() => {
    vi.stubGlobal('__DEV__', false);
    vi.clearAllMocks();
    native.platform.OS = 'ios';
  });
  afterEach(() => {
    native.cleanup();
    vi.unstubAllGlobals();
    vi.useRealTimers();
  });

  it.each(['ios', 'android'])('starts once despite the early haptic and retains five phase kinds on %s', async os => {
    native.platform.OS = os;
    const player = useNativeSoundscape();
    const state = { mode: ModeName.Sigh, sessionId: 'one', phase: 'Inhale' };
    player.onAudioState({ mode: state.mode, active: false });
    expect(engine.preloadStudio).toHaveBeenCalledWith(state.mode, 'melodic');
    player.onPhase('Inhale');
    player.onAudioState({ ...state, active: true });
    await Promise.resolve();
    if (os === 'ios') expect(native.session).toHaveBeenCalledWith(expect.objectContaining({ iosCategory: 'playback' }));
    else expect(native.focus).toHaveBeenCalledOnce();
    player.onAudioState({ ...state, active: true, soundscape: 'ambient' });
    expect(engine.preloadStudio).toHaveBeenLastCalledWith(state.mode, 'ambient');
    expect(engine.beginSession).toHaveBeenCalledOnce();
    player.onSpeedMultiplier(0.5);
    for (const phase of ['Inhale (Top up)', 'Exhale', 'Hold Out', 'Inhale', 'Hold In']) player.onPhase(phase);
    expect(engine.playStudioPhase.mock.calls.map(([kind]) => kind)).toEqual([
      'inhale', 'inhaleTopUp', 'exhale', 'holdOut', 'inhale', 'holdIn',
    ]);
    player.onBinauralEnabled(false);
    expect(engine.stopBinaural).toHaveBeenCalledOnce();
    player.onAudioState({ ...state, active: false });
    player.onAudioState({ ...state, active: true });
    await Promise.resolve();
    expect(engine.beginSession).toHaveBeenCalledExactlyOnceWith(null, 'classic');
    expect(engine.playStudioPhase).toHaveBeenCalledTimes(7);
    player.onAudioState({ ...state, active: true, mode: ModeName.Box });
    expect(engine.beginSession).toHaveBeenCalledTimes(2);
  });

  it('keeps phase timing while locked, resynchronizes once and stops at the deadline', async () => {
    vi.useFakeTimers();
    const player = useNativeSoundscape();
    player.onAudioState({ active: true, mode: ModeName.Box, phase: 'Inhale', duration: 7 });
    await Promise.resolve();
    vi.advanceTimersByTime(2000);
    player.onSpeedMultiplier(0.5);
    player.onAppState('background');
    vi.advanceTimersByTime(1000);
    expect(engine.playStudioPhase).toHaveBeenLastCalledWith('holdIn');
    player.onAppState('active');
    player.onPhase('Hold In');
    expect(engine.playStudioPhase).toHaveBeenCalledTimes(2);
    player.onAppState('background');
    vi.advanceTimersByTime(5000);
    expect(engine.playStudioPhase).toHaveBeenLastCalledWith('exhale');
    expect(engine.finishStudio).toHaveBeenCalledOnce();
    expect(vi.getTimerCount()).toBe(0);
  });

  it('does not resurrect a phase after pause during context unlock', async () => {
    const player = useNativeSoundscape();
    player.onAudioState({ active: true, mode: ModeName.Box, phase: 'Inhale' });
    player.onAudioState({ active: false, mode: ModeName.Box });
    await Promise.resolve();
    expect(engine.playStudioPhase).not.toHaveBeenCalled();
    expect(engine.stopCues).toHaveBeenCalledOnce();
  });

  it('restores a muted phase without restarting the session and finishes Relax quietly', async () => {
    const player = useNativeSoundscape();
    const state = { mode: ModeName.Relax, sessionId: 'one', active: true, phase: 'Inhale' };
    player.onBinauralEnabled(false);
    player.onAudioState(state);
    await Promise.resolve();
    player.onPhase('Exhale');
    player.onAudioState({ ...state, phase: 'Exhale', muted: true });
    expect(engine.toggleMute).toHaveBeenLastCalledWith(true);
    player.onAudioState({ ...state, phase: 'Exhale', muted: false });
    await Promise.resolve();
    expect(engine.beginSession).toHaveBeenCalledOnce();
    expect(engine.playStudioPhase).toHaveBeenLastCalledWith('exhale', expect.any(Number));
    expect(engine.startBinaural).not.toHaveBeenCalled();
    player.onSessionComplete();
    player.onAudioState({ ...state, active: false });
    expect(engine.finishStudio).toHaveBeenCalledOnce();
    expect(engine.playCompletionCue).not.toHaveBeenCalled();
  });
});
