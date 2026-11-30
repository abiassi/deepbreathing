'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowLeft, Check, RotateCcw, Wind } from 'lucide-react';
import { MAX_SPEED, MIN_SPEED } from '@resonance/domain';
import type { BreathingPattern } from '../types';
import type { RuntimePhraseKey } from '../runtime-phrases';

export const CALIBRATION_MIN_HOLD_SECONDS = 1.5;
export const CALIBRATION_MIN_EXHALE_SECONDS = 2.0;
export const CALIBRATION_MAX_EXHALE_SECONDS = 12.0;

export interface CalibrationResult {
  exhaleSeconds: number;
  multiplier: number;
}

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

export function formatCadencePreview(
  modeLabel: string,
  pattern: Pick<BreathingPattern, 'inhale' | 'inhale2' | 'holdIn' | 'exhale' | 'holdOut'>,
  multiplier: number,
): string {
  const fmt = (seconds: number) => `${(seconds * multiplier).toFixed(1)}s`;
  const phases: string[] = [];

  if (pattern.inhale2 && pattern.inhale2 > 0) {
    phases.push(`${fmt(pattern.inhale)}+${fmt(pattern.inhale2)}`);
  } else {
    phases.push(fmt(pattern.inhale));
  }
  if (pattern.holdIn > 0) phases.push(fmt(pattern.holdIn));
  phases.push(fmt(pattern.exhale));
  if (pattern.holdOut > 0) phases.push(fmt(pattern.holdOut));

  return `${modeLabel}: ${phases.join(' – ')}`;
}

interface BreathCalibratorProps {
  pattern: BreathingPattern;
  modeLabel: string;
  themeColor: string;
  getSafePhrase: (key: RuntimePhraseKey, vars?: Record<string, string | number>) => string;
  onApply: (result: CalibrationResult) => void;
  onCancel: () => void;
}

const RING_RADIUS = 56;
const RING_CIRCUMFERENCE = 2 * Math.PI * RING_RADIUS;

export const BreathCalibrator: React.FC<BreathCalibratorProps> = ({
  pattern,
  modeLabel,
  themeColor,
  getSafePhrase,
  onApply,
  onCancel,
}) => {
  const [isHolding, setIsHolding] = useState(false);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [tooShort, setTooShort] = useState(false);
  const [result, setResult] = useState<CalibrationResult | null>(null);

  const holdStartRef = useRef<number | null>(null);
  const holdingSourceRef = useRef<'pointer' | 'keyboard' | null>(null);
  const rafRef = useRef<number | null>(null);
  const holdButtonRef = useRef<HTMLButtonElement | null>(null);

  const stopRaf = useCallback(() => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
  }, []);

  const finishHold = useCallback(
    (source: 'pointer' | 'keyboard' | 'auto') => {
      if (holdStartRef.current === null) return;
      if (source !== 'auto' && holdingSourceRef.current !== source) return;

      const durationSeconds = (performance.now() - holdStartRef.current) / 1000;
      holdStartRef.current = null;
      holdingSourceRef.current = null;
      stopRaf();
      setIsHolding(false);

      if (durationSeconds < CALIBRATION_MIN_HOLD_SECONDS) {
        setElapsedSeconds(0);
        setResult(null);
        setTooShort(true);
        return;
      }

      const calculated = calculateCalibratedPace(durationSeconds, pattern);
      setElapsedSeconds(calculated.exhaleSeconds);
      setTooShort(false);
      setResult(calculated);
    },
    [pattern, stopRaf],
  );

  const cancelHold = useCallback(() => {
    if (holdStartRef.current === null) return;
    holdStartRef.current = null;
    holdingSourceRef.current = null;
    stopRaf();
    setIsHolding(false);
    setElapsedSeconds(0);
  }, [stopRaf]);

  const startHold = useCallback(
    (source: 'pointer' | 'keyboard') => {
      if (holdStartRef.current !== null) return;
      setTooShort(false);
      setResult(null);
      setElapsedSeconds(0);
      setIsHolding(true);
      holdingSourceRef.current = source;
      holdStartRef.current = performance.now();

      const tick = () => {
        if (holdStartRef.current === null) return;
        const elapsed = (performance.now() - holdStartRef.current) / 1000;
        if (elapsed >= CALIBRATION_MAX_EXHALE_SECONDS) {
          setElapsedSeconds(CALIBRATION_MAX_EXHALE_SECONDS);
          finishHold('auto');
          return;
        }
        setElapsedSeconds(elapsed);
        rafRef.current = requestAnimationFrame(tick);
      };

      rafRef.current = requestAnimationFrame(tick);
    },
    [finishHold],
  );

  useEffect(() => {
    holdButtonRef.current?.focus();
    return () => {
      stopRaf();
    };
  }, [stopRaf]);

  const handlePointerDown = (event: React.PointerEvent<HTMLButtonElement>) => {
    if (event.pointerType === 'mouse' && event.button !== 0) return;
    event.preventDefault();
    event.currentTarget.focus();
    try {
      event.currentTarget.setPointerCapture(event.pointerId);
    } catch {
      // Synthetic pointer events in automated browsers may not have an active pointerId.
    }
    startHold('pointer');
  };

  const handlePointerUp = (event: React.PointerEvent<HTMLButtonElement>) => {
    try {
      if (event.currentTarget.hasPointerCapture?.(event.pointerId)) {
        event.currentTarget.releasePointerCapture(event.pointerId);
      }
    } catch {
      // Ignore synthetic pointer capture cleanup errors.
    }
    finishHold('pointer');
  };

  const handlePointerCancel = () => {
    cancelHold();
  };

  const handleKeyDown = (event: React.KeyboardEvent<HTMLButtonElement>) => {
    if (event.code === 'Space' || event.key === ' ') {
      event.preventDefault();
      event.stopPropagation();
      if (!event.repeat) {
        startHold('keyboard');
      }
    }
  };

  const handleKeyUp = (event: React.KeyboardEvent<HTMLButtonElement>) => {
    if (event.code === 'Space' || event.key === ' ') {
      event.preventDefault();
      event.stopPropagation();
      finishHold('keyboard');
    }
  };

  const handleBlur = () => {
    if (holdingSourceRef.current === 'keyboard') {
      cancelHold();
    }
  };

  const handleRetry = () => {
    setResult(null);
    setTooShort(false);
    setElapsedSeconds(0);
    requestAnimationFrame(() => holdButtonRef.current?.focus());
  };

  const progressFraction = Math.min(
    1,
    Math.max(0, elapsedSeconds / CALIBRATION_MAX_EXHALE_SECONDS),
  );
  const strokeDashoffset = RING_CIRCUMFERENCE * (1 - progressFraction);
  const cadencePreview = result
    ? formatCadencePreview(modeLabel, pattern, result.multiplier)
    : null;

  return (
    <div className="flex flex-col gap-4" data-breath-calibrator="true">
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={onCancel}
          className="inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-medium text-muted-foreground transition-colors hover:bg-card hover:text-card-foreground"
        >
          <ArrowLeft size={14} />
          <span>{getSafePhrase('ui.back')}</span>
        </button>
        <span className="text-xs font-semibold uppercase tracking-[0.2em] text-muted-foreground">
          {getSafePhrase('ui.calibrate_title')}
        </span>
      </div>

      <p className="text-sm leading-relaxed text-muted-foreground">
        {getSafePhrase('ui.calibrate_instruction')}
      </p>

      <div className="flex flex-col items-center justify-center py-2">
        <button
          ref={holdButtonRef}
          type="button"
          onPointerDown={handlePointerDown}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerCancel}
          onKeyDown={handleKeyDown}
          onKeyUp={handleKeyUp}
          onBlur={handleBlur}
          onContextMenu={(event) => event.preventDefault()}
          aria-label={getSafePhrase('ui.calibrate_hold_cta')}
          data-calibrate-hold-pad="true"
          data-calibrating-active={isHolding ? 'true' : 'false'}
          className="group relative flex h-36 w-36 select-none touch-none items-center justify-center rounded-full focus:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
        >
          <span
            aria-hidden
            className="pointer-events-none absolute inset-2 rounded-full transition-transform duration-150"
            style={{
              backgroundColor: themeColor,
              opacity: isHolding ? 0.22 : result ? 0.16 : 0.1,
              transform: `scale(${isHolding ? 1 + progressFraction * 0.14 : 1})`,
            }}
          />

          <svg
            aria-hidden
            viewBox="0 0 136 136"
            className="pointer-events-none absolute inset-0 h-full w-full -rotate-90"
          >
            <circle
              cx="68"
              cy="68"
              r={RING_RADIUS}
              fill="none"
              stroke="currentColor"
              strokeWidth="5"
              className="text-muted/60"
            />
            <circle
              cx="68"
              cy="68"
              r={RING_RADIUS}
              fill="none"
              stroke={themeColor}
              strokeWidth="5.5"
              strokeLinecap="round"
              strokeDasharray={RING_CIRCUMFERENCE}
              strokeDashoffset={strokeDashoffset}
            />
          </svg>

          <div className="relative z-10 flex flex-col items-center justify-center px-4 text-center">
            {isHolding ? (
              <>
                <span
                  className="text-3xl font-semibold tabular-nums text-card-foreground"
                  data-calibrate-elapsed="true"
                >
                  {elapsedSeconds.toFixed(1)}s
                </span>
                <span className="mt-1 text-[11px] font-medium leading-tight text-muted-foreground">
                  {getSafePhrase('ui.calibrate_holding')}
                </span>
              </>
            ) : result ? (
              <>
                <Check size={20} style={{ color: themeColor }} className="mb-0.5" />
                <span
                  className="text-2xl font-semibold tabular-nums text-card-foreground"
                  data-calibrate-elapsed="true"
                >
                  {result.exhaleSeconds.toFixed(1)}s
                </span>
              </>
            ) : (
              <>
                <Wind size={20} style={{ color: themeColor }} className="mb-1 transition-transform group-hover:scale-110" />
                <span className="text-xs font-semibold leading-snug text-card-foreground">
                  {getSafePhrase('ui.calibrate_hold_cta')}
                </span>
                <span className="mt-1 text-[10px] text-muted-foreground">
                  {getSafePhrase('ui.calibrate_space_hint')}
                </span>
              </>
            )}
          </div>
        </button>

        {tooShort && (
          <p
            role="status"
            data-calibrate-too-short="true"
            className="mt-3 text-center text-xs font-medium text-amber-600 dark:text-amber-400"
          >
            {getSafePhrase('ui.calibrate_too_short')}
          </p>
        )}
      </div>

      {result && cadencePreview && (
        <div
          data-calibrate-result="true"
          className="space-y-3 rounded-2xl border border-border/70 bg-card/70 p-3.5 shadow-inner dark:bg-card/30"
        >
          <div className="space-y-1 text-center">
            <p className="text-xs text-muted-foreground">
              {getSafePhrase('ui.calibrate_result_label', {
                n: result.exhaleSeconds.toFixed(1),
              })}
            </p>
            <p
              data-calibrate-cadence-preview="true"
              className="text-sm font-semibold tabular-nums text-card-foreground"
            >
              {cadencePreview}
            </p>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={handleRetry}
              className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-border/70 bg-background/80 px-3 py-2 text-xs font-medium text-card-foreground transition-colors hover:bg-card"
            >
              <RotateCcw size={13} />
              <span>{getSafePhrase('ui.calibrate_try_again')}</span>
            </button>
            <button
              type="button"
              onClick={() => onApply(result)}
              data-calibrate-apply="true"
              className="inline-flex items-center justify-center gap-1.5 rounded-xl px-3 py-2 text-xs font-semibold text-white shadow-sm transition-opacity hover:opacity-90"
              style={{ backgroundColor: themeColor }}
            >
              <Check size={14} />
              <span>{getSafePhrase('ui.calibrate_apply')}</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default BreathCalibrator;
