/**
 * Shared launch choreography timing constants (Fable v2 motion spec).
 *
 * Single source of truth for the native shell (`index.tsx`, `ModeLibrarySheet.tsx`)
 * and the DOM breathing surface (`BreathingExperience.tsx`, `ParticleBackground.tsx`).
 *
 * Adjust `LAUNCH_PACE` to scale every launch duration and delay proportionally.
 * The DOM surface also exposes `--launch-pace: ${LAUNCH_PACE}` as a CSS custom property.
 */
export const LAUNCH_PACE = 1;

export const LAUNCH_TIMING = {
  /** Native plain backdrop dissolve once DOM emits `native_launch_ready`. */
  BACKDROP_DISSOLVE_MS: 120,

  /** Atmosphere radial glow anchored to the orb center. */
  ATMOSPHERE_DELAY_MS: 0,
  ATMOSPHERE_DURATION_MS: 1400,

  /** Organic per-particle fade-in. */
  PARTICLE_BASE_DELAY_MS: 150,
  PARTICLE_JITTER_MS: 700,
  PARTICLE_FADE_DURATION_MS: 900,

  /** Orb glow wrapper. */
  ORB_GLOW_DELAY_MS: 200,
  ORB_GLOW_DURATION_MS: 1200,

  /** Orb body wrapper (light vs dark slightly offset for dark-mode luminescence). */
  ORB_BODY_LIGHT_DELAY_MS: 450,
  ORB_BODY_LIGHT_OPACITY_DURATION_MS: 900,
  ORB_BODY_LIGHT_SCALE_DURATION_MS: 1400,

  ORB_BODY_DARK_DELAY_MS: 550,
  ORB_BODY_DARK_OPACITY_DURATION_MS: 1000,
  ORB_BODY_DARK_SCALE_DURATION_MS: 1400,

  /** Outer ring wrapper. */
  ORB_RING_DELAY_MS: 700,
  ORB_RING_DURATION_MS: 800,

  /** Play triangle wrapper. */
  ORB_PLAY_DELAY_MS: 900,
  ORB_PLAY_DURATION_MS: 500,

  /** Chrome (opacity-only, unified across native + DOM on one shared `t0` clock). */
  CHROME_TOP_DELAY_MS: 1100, // Account, Privacy, Settings buttons
  CHROME_DURATIONS_DELAY_MS: 1180, // Duration chips
  CHROME_MODES_DELAY_MS: 1260, // Modes handle (ModeLibrarySheet)
  CHROME_DURATION_MS: 600,

  /** Reduced motion: gentle single group opacity fade with zero transforms. */
  REDUCED_MOTION_FADE_MS: 300,

  /**
   * Settled fallback timeout. Must exceed the slowest launch track:
   * - Dark orb body scale: 550 + 1400 = 1950ms
   * - Modes handle opacity: 1260 + 600 = 1860ms
   * - Particles tail: 150 + 700 + 900 = 1750ms
   */
  SETTLED_TIMEOUT_MS: 2100,
} as const;

export const LAUNCH_CURVES = {
  /** Sine-like breath curve for atmosphere, glow, ring. */
  BREATH: [0.37, 0, 0.63, 1] as const,
  /** Soft ease-in-out for orb body opacity & play triangle. */
  SOFT_FADE: [0.45, 0, 0.55, 1] as const,
  /** Long organic swell-out for orb body scale. */
  ORB_SWELL: [0.33, 0, 0.2, 1] as const,
  /** Quiet opacity-only curve for chrome. */
  CHROME_FADE: [0.4, 0, 0.6, 1] as const,
} as const;

/** Scale a base millisecond timing value by `LAUNCH_PACE`. */
export function scaleLaunchMs(baseMs: number, pace = LAUNCH_PACE): number {
  return Math.round(baseMs * pace);
}

/**
 * Compute remaining delay (ms) from a shared `t0` epoch timestamp so native
 * chrome and DOM chrome stay aligned across WebView bridge latency.
 */
export function remainingLaunchDelayMs(
  t0: number | null,
  targetDelayMs: number,
  now = Date.now(),
  pace = LAUNCH_PACE,
): number {
  const scaledTarget = scaleLaunchMs(targetDelayMs, pace);
  if (t0 == null || !Number.isFinite(t0)) return scaledTarget;
  const elapsed = Math.max(0, now - t0);
  return Math.max(0, scaledTarget - elapsed);
}
