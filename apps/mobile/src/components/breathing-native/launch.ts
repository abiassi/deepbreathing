import type { CanvasTrack } from '../../../modules/breathing-canvas';
import { LAUNCH_CURVES, LAUNCH_TIMING as T, scaleLaunchMs } from '../breathing-web/launch-choreography';

const track = (delayMs: number, durationMs: number, curve: readonly number[], from = 1): CanvasTrack => ({
  delayMs: scaleLaunchMs(delayMs),
  durationMs: scaleLaunchMs(durationMs),
  curve: [...curve],
  from,
});

/** Entrance of each native layer, on the clock the rest of the launch shares. */
export function launchTracks(dark: boolean, reduceMotion: boolean): Record<string, CanvasTrack> {
  if (reduceMotion) {
    const fade = track(0, T.REDUCED_MOTION_FADE_MS, LAUNCH_CURVES.CHROME_FADE);
    return { atmosphere: fade, glow: fade, body: fade, bodyScale: fade, ring: fade, play: fade };
  }
  return {
    atmosphere: track(T.ATMOSPHERE_DELAY_MS, T.ATMOSPHERE_DURATION_MS, LAUNCH_CURVES.BREATH, 0.92),
    glow: track(T.ORB_GLOW_DELAY_MS, T.ORB_GLOW_DURATION_MS, LAUNCH_CURVES.BREATH, 0.85),
    body: dark
      ? track(T.ORB_BODY_DARK_DELAY_MS, T.ORB_BODY_DARK_OPACITY_DURATION_MS, LAUNCH_CURVES.SOFT_FADE)
      : track(T.ORB_BODY_LIGHT_DELAY_MS, T.ORB_BODY_LIGHT_OPACITY_DURATION_MS, LAUNCH_CURVES.SOFT_FADE),
    bodyScale: dark
      ? track(T.ORB_BODY_DARK_DELAY_MS, T.ORB_BODY_DARK_SCALE_DURATION_MS, LAUNCH_CURVES.ORB_SWELL, 0.96)
      : track(T.ORB_BODY_LIGHT_DELAY_MS, T.ORB_BODY_LIGHT_SCALE_DURATION_MS, LAUNCH_CURVES.ORB_SWELL, 0.94),
    ring: track(T.ORB_RING_DELAY_MS, T.ORB_RING_DURATION_MS, LAUNCH_CURVES.BREATH),
    play: track(T.ORB_PLAY_DELAY_MS, T.ORB_PLAY_DURATION_MS, LAUNCH_CURVES.SOFT_FADE),
  };
}

/** Motes drift in one by one, or all together with reduced motion. */
export const launchMotes = (reduceMotion: boolean) => ({
  moteDelayMs: reduceMotion ? 0 : scaleLaunchMs(T.PARTICLE_BASE_DELAY_MS),
  moteJitterMs: reduceMotion ? 0 : scaleLaunchMs(T.PARTICLE_JITTER_MS),
  moteDurationMs: scaleLaunchMs(reduceMotion ? T.REDUCED_MOTION_FADE_MS : T.PARTICLE_FADE_DURATION_MS),
});

export const launchSettleMs = (reduceMotion: boolean) =>
  scaleLaunchMs(reduceMotion ? T.REDUCED_MOTION_FADE_MS + 60 : T.SETTLED_TIMEOUT_MS);
