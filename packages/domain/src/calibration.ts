import { MAX_SPEED, MIN_SPEED, type BreathingPattern } from "./pacing";

export const CALIBRATION_MIN_HOLD_SECONDS = 1.5;
export const CALIBRATION_MIN_EXHALE_SECONDS = 2.0;
export const CALIBRATION_MAX_EXHALE_SECONDS = 12.0;

export interface CalibrationResult {
  exhaleSeconds: number;
  multiplier: number;
}

/** Turns one comfortable exhale into the pace that makes the pattern's exhale last as long. */
export function calculateCalibratedPace(
  heldSeconds: number,
  pattern: Pick<BreathingPattern, 'exhale'>,
): CalibrationResult {
  const clampedExhale = Math.min(
    CALIBRATION_MAX_EXHALE_SECONDS,
    Math.max(CALIBRATION_MIN_EXHALE_SECONDS, heldSeconds),
  );
  const baseExhale = pattern.exhale > 0 ? pattern.exhale : 4;
  const rawMultiplier = clampedExhale / baseExhale;
  const clampedMultiplier = Math.min(MAX_SPEED, Math.max(MIN_SPEED, rawMultiplier));
  const multiplier = Math.round(clampedMultiplier * 100) / 100;

  return {
    exhaleSeconds: Math.round(clampedExhale * 10) / 10,
    multiplier,
  };
}
