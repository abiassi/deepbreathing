import {
  BREATHING_PATTERNS,
  BreathingPhase,
  ModeName,
  WIM_HOF_PROTOCOL,
  phaseDurationMs,
} from '@resonance/domain';

import type { CanvasSegment, CanvasTimeline } from '../../modules/breathing-canvas';

export type BreathStep = CanvasSegment & {
  phase: BreathingPhase;
  /** Set on Wim Hof steps only. */
  protocol?: { kind: 'power' | 'retention' | 'recoverIn' | 'recoverHold' | 'rest'; round: number; breath: number };
};

function standardSteps(mode: ModeName, speed: number): BreathStep[] {
  const pattern = BREATHING_PATTERNS[mode];
  const topUp = pattern.inhale2 ? 0.75 : 1;
  const step = (phase: BreathingPhase, from: number, to: number) =>
    ({ phase, durationMs: phaseDurationMs(phase, pattern, speed), from, to });
  return [
    step(BreathingPhase.Inhale, 0, topUp),
    step(BreathingPhase.Inhale2, topUp, 1),
    step(BreathingPhase.HoldIn, 1, 1),
    step(BreathingPhase.Exhale, 1, 0),
    step(BreathingPhase.HoldOut, 0, 0),
  ].filter(({ durationMs }) => durationMs > 0);
}

function wimHofSteps(speed: number): BreathStep[] {
  const { rounds, powerBreathCount, powerBreathTiming, recoveryTiming, retentionHoldMax, roundRestDuration } =
    WIM_HOF_PROTOCOL;
  const steps: BreathStep[] = [];
  for (let round = 1; round <= rounds; round += 1) {
    for (let breath = 1; breath <= powerBreathCount; breath += 1) {
      const protocol = { kind: 'power' as const, round, breath };
      steps.push(
        { phase: BreathingPhase.Inhale, durationMs: powerBreathTiming.inhale * speed * 1000, from: 0, to: 1, protocol },
        { phase: BreathingPhase.Exhale, durationMs: powerBreathTiming.exhale * speed * 1000, from: 1, to: 0, protocol },
      );
    }
    const at = { round, breath: powerBreathCount };
    steps.push(
      // The breath hold is a real-time limit, so pace never stretches it.
      { phase: BreathingPhase.HoldOut, durationMs: retentionHoldMax * 1000, from: 0, to: 0, protocol: { kind: 'retention', ...at } },
      { phase: BreathingPhase.Inhale, durationMs: recoveryTiming.inhale * speed * 1000, from: 0, to: 1, protocol: { kind: 'recoverIn', ...at } },
      { phase: BreathingPhase.HoldIn, durationMs: recoveryTiming.hold * speed * 1000, from: 1, to: 1, protocol: { kind: 'recoverHold', ...at } },
    );
    if (round < rounds) {
      steps.push({ phase: BreathingPhase.HoldIn, durationMs: roundRestDuration * 1000, from: 0.5, to: 0.5, protocol: { kind: 'rest', ...at } });
    }
  }
  return steps;
}

let lastId = 0;

export const breathSteps = (mode: ModeName, speed: number) =>
  mode === ModeName.WimHof ? wimHofSteps(speed) : standardSteps(mode, speed);

/** Hands the native canvas a schedule that begins `steps[index]` at `startMs`. */
export function scheduleBreath(
  mode: ModeName,
  steps: BreathStep[],
  { index = 0, startMs, deadlineMs, quiet = false }: {
    index?: number;
    startMs: number;
    deadlineMs: number | null;
    quiet?: boolean;
  },
): CanvasTimeline {
  const cyclic = mode !== ModeName.WimHof;
  const lastStepEndMs = cyclic
    ? Infinity
    : steps.slice(index).reduce((endMs, { durationMs }) => endMs + durationMs, startMs);
  const endMs = Math.min(deadlineMs ?? Infinity, lastStepEndMs);
  return {
    id: ++lastId,
    segments: steps.map(({ phase, durationMs, from, to }) => ({ phase, durationMs, from, to })),
    cyclic,
    index,
    startMs,
    deadlineMs: Number.isFinite(endMs) ? endMs : undefined,
    quietTail: mode === ModeName.Relax,
    quiet,
  };
}

/** Start time that keeps a step at the same fraction when its length changes, so the orb never jumps. */
export function rescaledStartMs(nowMs: number, startMs: number, previousMs: number, nextMs: number) {
  return nowMs - Math.min((nowMs - startMs) / previousMs, 1) * nextMs;
}
