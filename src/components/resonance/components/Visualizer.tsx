'use client';

import React, { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { Play } from 'lucide-react';
import { BreathingPhase } from '../types';

const useIsomorphicLayoutEffect = typeof window !== 'undefined' ? useLayoutEffect : useEffect;
const CJK_RE = /[\u3040-\u30ff\u3400-\u9fff]/;

const getLabelLetterSpacing = (fontSize: number, isCjk: boolean): string => {
  if (isCjk) return 'normal';
  if (fontSize < 14) return '0.02em';
  if (fontSize < 18) return '0.04em';
  return '0.06em';
};

const estimateOrbFontSize = (
  text: string,
  orbWidth: number,
  maxRatio: number,
  minPx: number,
  boxWidthFraction: number,
  isCjk: boolean,
): number => {
  const maxPx = Math.max(minPx, Math.round(orbWidth * maxRatio * 2) / 2);
  const trimmed = text.trim();
  if (!trimmed) return maxPx;
  const maxBoxWidth = orbWidth * boxWidthFraction;
  const longestToken = isCjk
    ? trimmed
    : trimmed.split(/\s+/).reduce((longest, word) => (word.length > longest.length ? word : longest), '');
  const charFactor = isCjk ? 0.95 : 0.72;
  const widthCap = maxBoxWidth / Math.max(1, longestToken.length * charFactor);
  return Math.max(minPx, Math.min(maxPx, Math.floor(widthCap * 2) / 2));
};

const fitElementFontSize = (
  el: HTMLElement | null,
  opts: {
    minPx: number;
    maxPx: number;
    maxHeight: number;
    letterSpacingFor: (px: number) => string;
  },
): number | null => {
  if (!el || el.clientWidth <= 0) return null;
  const { minPx, maxPx, maxHeight, letterSpacingFor } = opts;
  const fits = (px: number): boolean => {
    el.style.fontSize = `${px}px`;
    el.style.letterSpacing = letterSpacingFor(px);
    return el.scrollWidth <= el.clientWidth + 0.5 && el.scrollHeight <= maxHeight + 0.5;
  };
  if (fits(maxPx)) return maxPx;

  let lo = minPx;
  let hi = maxPx;
  let best = minPx;
  while (hi - lo > 0.4) {
    const mid = Math.floor(((lo + hi) / 2) * 2) / 2;
    if (mid <= lo) break;
    if (fits(mid)) {
      best = mid;
      lo = mid;
    } else {
      hi = mid;
    }
  }
  el.style.fontSize = `${best}px`;
  el.style.letterSpacing = letterSpacingFor(best);
  return best;
};

export interface VisualizerTuning {
  accentColor?: string;
  edgeGlow?: number;
  hueShiftDegrees?: number;
  lightIntensity?: number;
  maxScale?: number;
  minScale?: number;
  morphAmount?: number;
}

export interface VisualizerProps {
  phase: BreathingPhase;
  progress: number;
  scale: number;
  color: string;
  label: string;
  instructions: string;
  isRunning: boolean;
  onClick: () => void;
  interactionLabel?: string;
  tuning?: VisualizerTuning;
}

const clamp01 = (value: number) => Math.max(0, Math.min(1, value));

const Visualizer: React.FC<VisualizerProps> = ({
  progress,
  scale,
  color,
  label,
  instructions,
  isRunning,
  onClick,
  interactionLabel,
  tuning,
}) => {
  const normalizedScale = clamp01(scale);
  const clampedProgress = clamp01(progress);
  const minScale = tuning?.minScale ?? 0.6;
  const maxScale = tuning?.maxScale ?? 1;
  const accentColor = tuning?.accentColor ?? color;
  const lightIntensity = clamp01(tuning?.lightIntensity ?? 1);
  const edgeGlow = clamp01(tuning?.edgeGlow ?? 1);
  const morphDuration = tuning?.morphAmount === undefined
    ? 16
    : 22 - clamp01(tuning.morphAmount) * 15;
  const blobScale = minScale + normalizedScale * (maxScale - minScale);
  const glowScale = 0.65 + normalizedScale * 0.5;
  const isCjkLabel = CJK_RE.test(label);
  const isCjkInstructions = CJK_RE.test(instructions);

  const containerRef = useRef<HTMLDivElement | null>(null);
  const labelRef = useRef<HTMLHeadingElement | null>(null);
  const instructionsRef = useRef<HTMLParagraphElement | null>(null);

  const [orbWidth, setOrbWidth] = useState(256);
  const [labelFontSize, setLabelFontSize] = useState(() =>
    estimateOrbFontSize(label, 256, 0.088, 10, 0.48, isCjkLabel),
  );
  const [instructionsFontSize, setInstructionsFontSize] = useState(() =>
    estimateOrbFontSize(instructions, 256, 0.052, 9, 0.44, isCjkInstructions),
  );

  const measureAndFit = useCallback((width: number) => {
    const safeWidth = width > 0 ? width : 256;
    const minLabelPx = Math.max(10, Math.round(safeWidth * 0.039));
    const maxLabelPx = Math.max(minLabelPx, Math.round(safeWidth * 0.088 * 2) / 2);
    const fittedLabel = fitElementFontSize(labelRef.current, {
      minPx: minLabelPx,
      maxPx: maxLabelPx,
      maxHeight: Math.round(safeWidth * (instructions ? 0.18 : 0.22)),
      letterSpacingFor: (px) => getLabelLetterSpacing(px, isCjkLabel),
    });
    setLabelFontSize(
      fittedLabel ?? estimateOrbFontSize(label, safeWidth, 0.088, minLabelPx, 0.48, isCjkLabel),
    );

    if (instructions) {
      const minInstPx = Math.max(9, Math.round(safeWidth * 0.035));
      const maxInstPx = Math.max(minInstPx, Math.round(safeWidth * 0.052 * 2) / 2);
      const fittedInst = fitElementFontSize(instructionsRef.current, {
        minPx: minInstPx,
        maxPx: maxInstPx,
        maxHeight: Math.round(safeWidth * 0.12),
        letterSpacingFor: () => 'normal',
      });
      setInstructionsFontSize(
        fittedInst ?? estimateOrbFontSize(instructions, safeWidth, 0.052, minInstPx, 0.44, isCjkInstructions),
      );
    }
  }, [instructions, isCjkInstructions, isCjkLabel, label]);

  useIsomorphicLayoutEffect(() => {
    const container = containerRef.current;
    const width = container?.clientWidth || orbWidth;
    if (width !== orbWidth && width > 0) {
      setOrbWidth(width);
    }
    measureAndFit(width);

    let cancelled = false;
    const fonts = typeof document !== 'undefined' ? document.fonts : undefined;
    if (fonts?.ready) {
      fonts.ready.then(() => {
        if (!cancelled) {
          measureAndFit(containerRef.current?.clientWidth || width);
        }
      });
    }

    if (!container || typeof ResizeObserver === 'undefined') {
      return () => {
        cancelled = true;
      };
    }

    const observer = new ResizeObserver((entries) => {
      const nextWidth = Math.round(entries[0]?.contentRect.width ?? container.clientWidth);
      if (nextWidth > 0) {
        setOrbWidth(nextWidth);
        measureAndFit(nextWidth);
      }
    });
    observer.observe(container);
    return () => {
      cancelled = true;
      observer.disconnect();
    };
  }, [isRunning, measureAndFit]);

  const orbStyle = useMemo(
    () => ({
      backgroundColor: color,
      boxShadow: `inset 0 0 40px ${accentColor}55`
    }),
    [accentColor, color]
  );

  const orbTransformStyle = {
    transform: `scale(${blobScale})`,
    animation: `morph ${morphDuration}s ease-in-out infinite, hue-rotate 20s linear infinite`
  };

  const glowStyle = useMemo(
    () =>
      ({
        '--visualizer-glow-color': accentColor,
        transform: `scale(${glowScale})`,
        width: '180%',
        height: '180%',
        borderRadius: '50%',
        opacity: 0.42 * lightIntensity,
        willChange: 'transform, opacity'
      }) as React.CSSProperties,
    [accentColor, glowScale, lightIntensity]
  );

  const ringTrackStyle = useMemo(
    () => ({
      transform: 'scale(1.08)',
    }),
    []
  );

  const ringBorderStyle = useMemo(
    () => ({
      borderColor: `${accentColor}55`,
      opacity: 0.3 * edgeGlow,
    }),
    [accentColor, edgeGlow]
  );

  const showDot = isRunning && clampedProgress > 0;
  const dotAngle = clampedProgress * 2 * Math.PI;
  const dotStyle = useMemo(
    () => ({
      left: `calc(50% + ${50 * Math.sin(dotAngle)}% - 3px)`,
      top: `calc(50% - ${50 * Math.cos(dotAngle)}% - 3px)`,
      width: '6px',
      height: '6px',
      backgroundColor: accentColor,
      boxShadow: `0 0 7px ${accentColor}, 0 0 16px ${accentColor}44`,
      opacity: showDot ? 0.75 : 0,
      transition:
        'opacity 300ms ease, background-color 450ms var(--dock-ease-out, cubic-bezier(0.23, 1, 0.32, 1)), box-shadow 450ms var(--dock-ease-out, cubic-bezier(0.23, 1, 0.32, 1))',
    }),
    [accentColor, dotAngle, showDot]
  );

  const rootStyle = tuning?.hueShiftDegrees === undefined
    ? undefined
    : { filter: `hue-rotate(${tuning.hueShiftDegrees}deg)` };

  return (
    <div
      ref={containerRef}
      className="relative z-10 flex h-64 w-64 flex-col items-center justify-center sm:h-80 sm:w-80 md:h-96 md:w-96"
      style={rootStyle}
    >
      <div className="absolute inset-0 z-0 flex items-center justify-center pointer-events-none">
        <span className="visualizer-glow-wash block shrink-0 rounded-full" aria-hidden style={glowStyle} />
      </div>

      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 z-10"
        style={ringTrackStyle}
      >
        <div
          className="visualizer-ring-wash absolute inset-0 rounded-full border"
          style={ringBorderStyle}
        />
        <span
          data-session-dot
          aria-hidden
          className="absolute rounded-full will-change-[left,top]"
          style={dotStyle}
        />
      </div>

      <button
        onClick={onClick}
        className="visualizer-orb-wash group absolute z-20 flex h-full w-full cursor-pointer items-center justify-center rounded-full outline-none hover:brightness-110 animate-blob animate-hue"
        style={{ ...orbStyle, ...orbTransformStyle }}
        aria-label={interactionLabel ?? (isRunning ? 'Pause Session' : 'Start Session')}
      />

      <div className="pointer-events-none absolute z-30 flex h-full w-full flex-col items-center justify-center">
        <div
          className={`absolute flex items-center justify-center transition-all duration-500 ${!isRunning ? 'scale-100 opacity-100' : 'scale-50 opacity-0'
            }`}
        >
          <Play size={64} className="ml-2 fill-white text-white opacity-90 drop-shadow-md" />
        </div>

        <div
          className={`absolute flex flex-col items-center justify-center transition-all duration-300 ${isRunning ? 'opacity-100' : 'opacity-0'
            }`}
          style={{ width: '48%' }}
        >
          <div className="flex w-full flex-col items-center transition-opacity duration-300">
            <h2
              ref={labelRef}
              className={`w-full font-bold ${isCjkLabel ? 'tracking-normal' : 'uppercase'} text-white opacity-90 drop-shadow-sm text-center`}
              style={{
                maxWidth: '100%',
                fontSize: `${labelFontSize}px`,
                lineHeight: 1.15,
                letterSpacing: getLabelLetterSpacing(labelFontSize, isCjkLabel),
                overflowWrap: 'normal',
                wordBreak: isCjkLabel ? 'keep-all' : 'normal',
                hyphens: 'none',
                WebkitHyphens: 'none',
                textWrap: 'balance',
              }}
            >
              {label}
            </h2>
            {instructions && (
              <p
                ref={instructionsRef}
                className="mt-1.5 w-full font-medium text-white/80 drop-shadow-sm text-center opacity-75"
                style={{
                  maxWidth: '94%',
                  fontSize: `${instructionsFontSize}px`,
                  lineHeight: 1.2,
                  overflowWrap: 'normal',
                  wordBreak: isCjkInstructions ? 'keep-all' : 'normal',
                  hyphens: 'none',
                  WebkitHyphens: 'none',
                  textWrap: 'balance',
                }}
              >
                {instructions}
              </p>
            )}
          </div>
        </div>

        <div
          className={`absolute flex items-center justify-center transition-all duration-300 ${isRunning ? 'opacity-0' : 'opacity-0'
            } pointer-events-none`}
        >
        </div>
      </div>
    </div>
  );
};

export default Visualizer;
