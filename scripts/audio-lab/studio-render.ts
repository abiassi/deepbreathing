import { StudioAudioPlayer, type StudioSoundscape } from '../../packages/audio/src/studio';
import { BREATHING_PATTERNS, BreathingPhase, ModeName, phaseDurationMs } from '@resonance/domain';

const phases = [
  [BreathingPhase.Inhale, 'inhale'],
  [BreathingPhase.Inhale2, 'inhaleTopUp'],
  [BreathingPhase.HoldIn, 'holdIn'],
  [BreathingPhase.Exhale, 'exhale'],
  [BreathingPhase.HoldOut, 'holdOut'],
] as const;

// Render one cycle at the Studio bus, before the app's master chain.
export async function render({ mode, pace, soundscape, cycles = 1 }: { mode: 'Box' | 'Sigh' | 'Relax'; pace: number; soundscape?: StudioSoundscape; cycles?: number }) {
  const name = ModeName[mode];
  const pattern = BREATHING_PATTERNS[name];
  const events = [];
  let seconds = 0;
  for (const [phase, kind] of phases) {
    // The domain multiplier scales duration. The board displays breaths per minute relative to normal.
    const ms = phaseDurationMs(phase, pattern, 1 / pace);
    if (!ms) continue;
    events.push({ seconds, kind });
    seconds += ms / 1000;
  }
  const cycle = [...events];
  const duration = seconds;
  for (let i = 1; i < cycles; i++) {
    for (const event of cycle) events.push({ ...event, seconds: seconds + event.seconds });
    seconds += duration;
  }
  const context = new OfflineAudioContext(2, Math.ceil(seconds * 44100), 44100);
  const output = context.createGain();
  output.connect(context.destination);
  const player = new StudioAudioPlayer();
  await player.preload(name, async id => {
    const response = await fetch('/' + id);
    return context.decodeAudioData(await response.arrayBuffer());
  }, soundscape);
  if (!player.ready(name)) throw new Error('Studio stem missing or undecodable');
  player.phase(name, 'inhale', output);
  const steps = events.slice(1).map(async event => {
    await context.suspend(event.seconds);
    player.phase(name, event.kind, output);
    await context.resume();
  });
  const result = await context.startRendering();
  await Promise.all(steps);
  const pcm = new Float32Array(result.length * 2);
  for (let channel = 0; channel < 2; channel++) {
    result.getChannelData(channel).forEach((value, i) => { pcm[2 * i + channel] = value; });
  }
  const bytes = new Uint8Array(pcm.buffer);
  let binary = '';
  for (let i = 0; i < bytes.length; i += 8192) {
    binary += String.fromCharCode(...bytes.subarray(i, i + 8192));
  }
  return btoa(binary);
}
