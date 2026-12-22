'use client';

import React, { forwardRef, useCallback, useEffect, useImperativeHandle, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { Pause } from '../icons';
import { BreathingPhase } from '../types';
import { createRuntimePhraseResolver } from '../runtime-phrases';

const useIsomorphicLayoutEffect = typeof window !== 'undefined' ? useLayoutEffect : useEffect;
const CJK_RE = /[\u3040-\u30ff\u3400-\u9fff]/;

const getLabelLetterSpacing = (fontSize: number, isCjk: boolean): string => {
  if (isCjk) return 'normal';
  if (fontSize < 14) return '0.02em';
  if (fontSize < 18) return '0.04em';
  return '0.06em';
};

const getPauseLetterSpacing = (isCjk: boolean): string => (isCjk ? 'normal' : '0.04em');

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

// Play triangle matching the desktop site's lucide 0.471 `Play` polygon
// (points "6 3 20 12 6 21 6 3"), with a SMALL corner radius (stroke round
// join at strokeWidth 2 → ~1 unit ≈ 2.7px at 64px). lucide-react 1.x replaced
// the icon with a 2-unit-radius path, which reads as a blobby triangle on the
// mobile orb — the "triangle radius" regression. Kept as raw SVG so a future
// lucide bump can't silently re-round it.
const PlayTriangle: React.FC<{ size?: number; className?: string }> = ({ size = 64, className = '' }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 24 24"
    className={className}
    aria-hidden="true"
    focusable="false"
  >
    <polygon
      points="6 3 20 12 6 21 6 3"
      fill="currentColor"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinejoin="round"
    />
  </svg>
);

interface VisualizerProps {
  phase: BreathingPhase;
  progress: number;
  scale: number;
  color: string;
  label: string;
  locale: string;
  instructions: string;
  isRunning: boolean;
  onClick: () => void;
  dragRef?: React.RefObject<HTMLDivElement | null>;
  glowRef?: React.RefObject<HTMLDivElement | null>;
  ringRef?: React.RefObject<HTMLDivElement | null>;
  sessionProgress?: number | null;
  reduceMotion?: boolean;
  statusId?: string;
  isNativeLaunch?: boolean;
}

export interface VisualizerHandle {
  setFrame(scale: number, sessionProgress: number | null): void;
}

const Visualizer = forwardRef<VisualizerHandle, VisualizerProps>(({ scale, color, label, locale, instructions, isRunning, onClick, dragRef, ringRef, glowRef, sessionProgress = null, reduceMotion = false, statusId, isNativeLaunch = false }, ref) => {
  const orbButtonRef = useRef<HTMLButtonElement | null>(null);
  const glowSpanRef = useRef<HTMLSpanElement | null>(null);
  const dotSpanRef = useRef<HTMLSpanElement | null>(null);

  const { language, resolve } = useMemo(() => createRuntimePhraseResolver(locale), [locale]);
  const japanese = language === 'ja';
  const isCjkLabel = japanese || CJK_RE.test(label);
  const pauseText = resolve('ui.tap_to_pause').text;
  const isCjkPause = japanese || CJK_RE.test(pauseText);

  const containerRef = useRef<HTMLDivElement | null>(null);
  const labelRef = useRef<HTMLHeadingElement | null>(null);
  const instructionsRef = useRef<HTMLParagraphElement | null>(null);
  const pauseRef = useRef<HTMLDivElement | null>(null);

  const [orbWidth, setOrbWidth] = useState(256);
  const orbWidthRef = useRef(256);
  const liveScaleRef = useRef(scale);
  const liveSessionProgressRef = useRef(sessionProgress);

  const applyFrame = useCallback((nextScale: number, nextSessionProgress: number | null, widthPx: number) => {
    const bs = 0.6 + nextScale * 0.4;
    const gs = 0.65 + nextScale * 0.5;
    if (orbButtonRef.current) {
      orbButtonRef.current.style.transform = `scale(${bs})`;
    }
    if (glowSpanRef.current) {
      glowSpanRef.current.style.transform = `scale(${gs})`;
    }
    if (dotSpanRef.current) {
      const showDot = nextSessionProgress != null;
      const half = widthPx * 0.5;
      const dotAngle = (nextSessionProgress ?? 0) * 2 * Math.PI;
      dotSpanRef.current.style.transform = `translate3d(${half * Math.sin(dotAngle)}px, ${-half * Math.cos(dotAngle)}px, 0)`;
      dotSpanRef.current.style.opacity = showDot ? '0.7' : '0';
    }
  }, []);

  useIsomorphicLayoutEffect(() => {
    orbWidthRef.current = orbWidth;
    applyFrame(liveScaleRef.current, liveSessionProgressRef.current, orbWidth);
  }, [applyFrame, orbWidth]);

  useIsomorphicLayoutEffect(() => {
    liveScaleRef.current = scale;
    liveSessionProgressRef.current = sessionProgress;
    applyFrame(scale, sessionProgress, orbWidthRef.current);
  }, [applyFrame, scale, sessionProgress]);

  useImperativeHandle(ref, () => ({
    setFrame(nextScale: number, nextSessionProgress: number | null) {
      liveScaleRef.current = nextScale;
      liveSessionProgressRef.current = nextSessionProgress;
      applyFrame(nextScale, nextSessionProgress, orbWidthRef.current);
    },
  }), [applyFrame]);
  const [labelFontSize, setLabelFontSize] = useState(() =>
    estimateOrbFontSize(label, 256, 0.086, 10, 0.46, isCjkLabel),
  );
  const [instructionsFontSize, setInstructionsFontSize] = useState(() =>
    estimateOrbFontSize(instructions, 256, 0.052, 9, 0.44, japanese || CJK_RE.test(instructions)),
  );
  const [pauseFontSize, setPauseFontSize] = useState(() =>
    estimateOrbFontSize(pauseText, 256, 0.041, 8, 0.42, isCjkPause),
  );

  const measureAndFit = useCallback((width: number) => {
    const safeWidth = width > 0 ? width : 256;
    const minLabelPx = Math.max(10, Math.round(safeWidth * 0.039));
    const maxLabelPx = Math.max(minLabelPx, Math.round(safeWidth * 0.086 * 2) / 2);
    const fittedLabel = fitElementFontSize(labelRef.current, {
      minPx: minLabelPx,
      maxPx: maxLabelPx,
      maxHeight: Math.round(safeWidth * (instructions ? 0.165 : 0.2)),
      letterSpacingFor: (px) => getLabelLetterSpacing(px, isCjkLabel),
    });
    setLabelFontSize(
      fittedLabel ?? estimateOrbFontSize(label, safeWidth, 0.086, minLabelPx, 0.46, isCjkLabel),
    );

    if (instructions) {
      const isCjkInstructions = japanese || CJK_RE.test(instructions);
      const minInstPx = Math.max(9, Math.round(safeWidth * 0.035));
      const maxInstPx = Math.max(minInstPx, Math.round(safeWidth * 0.052 * 2) / 2);
      const fittedInst = fitElementFontSize(instructionsRef.current, {
        minPx: minInstPx,
        maxPx: maxInstPx,
        maxHeight: Math.round(safeWidth * 0.115),
        letterSpacingFor: () => 'normal',
      });
      setInstructionsFontSize(
        fittedInst ?? estimateOrbFontSize(instructions, safeWidth, 0.052, minInstPx, 0.44, isCjkInstructions),
      );
    }

    const minPausePx = Math.max(8, Math.round(safeWidth * 0.031));
    const maxPausePx = Math.max(minPausePx, Math.round(safeWidth * 0.041 * 2) / 2);
    const fittedPause = fitElementFontSize(pauseRef.current, {
      minPx: minPausePx,
      maxPx: maxPausePx,
      maxHeight: Math.round(safeWidth * 0.11),
      letterSpacingFor: () => getPauseLetterSpacing(isCjkPause),
    });
    setPauseFontSize(
      fittedPause ?? estimateOrbFontSize(pauseText, safeWidth, 0.041, minPausePx, 0.42, isCjkPause),
    );
  }, [instructions, isCjkLabel, isCjkPause, japanese, label, pauseText]);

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

  const pauseIconSize = Math.max(8, Math.round(pauseFontSize * 0.95));

  const orbStyle = useMemo(
    () => ({
      backgroundColor: color,
      boxShadow: `inset 0 0 40px ${color}55`
    }),
    [color]
  );

  const orbTransformStyle = useMemo(
    () => ({
      animation: reduceMotion ? 'none' : 'morph 16s ease-in-out infinite, hue-rotate 20s linear infinite',
    }),
    [reduceMotion],
  );

  const glowStyle = useMemo(
    () => ({
      backgroundColor: color,
      filter: 'blur(50px)',
      width: '180%',
      height: '180%',
      borderRadius: '50%',
      willChange: 'transform',
    }),
    [color],
  );

  const ringStyle = useMemo(
    () => ({
      borderColor: `${color}55`,
      transform: 'scale(1.08)',
    }),
    [color],
  );

  const dotStyle = useMemo(
    () => ({
      left: '50%',
      top: '50%',
      marginLeft: '-3px',
      marginTop: '-3px',
      width: '6px',
      height: '6px',
      backgroundColor: color,
      boxShadow: `0 0 7px ${color}, 0 0 16px ${color}44`,
      transition: 'opacity 300ms',
    }),
    [color],
  );

  return (
    <div
      ref={containerRef}
      className="group relative z-10 flex h-64 w-64 flex-col items-center justify-center sm:h-80 sm:w-80 md:h-96 md:w-96"
    >
      <div
        data-launch-orb-ring={isNativeLaunch ? '' : undefined}
        className="pointer-events-none absolute inset-0 z-10"
      >
        <div
          ref={ringRef}
          aria-hidden
          className="pointer-events-none absolute inset-0 will-change-transform"
          style={{ touchAction: 'none' }}
        >
          <div
            className="absolute inset-0 rounded-full border opacity-30"
            style={ringStyle}
          >
            {/* Session-progress dot — travels clockwise along the ring border.
                Hidden for open-ended (no-duration) sessions. */}
            <span ref={dotSpanRef} data-session-dot aria-hidden className="absolute rounded-full will-change-transform" style={dotStyle} />
          </div>
        </div>
      </div>

      {/* Draggable ball assembly: glow + orb + overlay content move together.
          pointer-events-none so the ring/background still get touches; the
          orb button re-enables them for itself. The orb keeps its morphing
          blob shape at all times — no deformation on drag. The glow wrapper
          is a secondary-action layer: the host lags/stretches it with
          velocity while the inner span keeps the breathing scale. */}
      <div
        ref={dragRef}
        className="absolute inset-0 z-20 pointer-events-none will-change-transform"
        style={{ touchAction: 'none' }}
      >
        <div
          data-launch-orb-glow={isNativeLaunch ? '' : undefined}
          className="pointer-events-none absolute inset-0 z-0"
        >
          <div
            ref={glowRef}
            className="absolute inset-0 flex items-center justify-center pointer-events-none will-change-transform"
            data-orb-glow
            aria-hidden
            style={{ opacity: 0.32 }}
          >
            <span ref={glowSpanRef} className="block rounded-full" style={glowStyle} />
          </div>
        </div>

        <div
          data-launch-orb-body={isNativeLaunch ? '' : undefined}
          className="pointer-events-none absolute inset-0 z-20"
        >
          <button
            ref={orbButtonRef}
            type="button"
            onClick={onClick}
            className="pointer-events-auto absolute inset-0 flex h-full w-full cursor-pointer items-center justify-center rounded-full outline-none hover:brightness-110 animate-blob animate-hue"
            style={{ ...orbStyle, ...orbTransformStyle }}
            aria-label={resolve(isRunning ? 'ui.pause_session' : 'ui.start_session').text}
            aria-pressed={isRunning}
            aria-describedby={statusId}
          />
        </div>

        <div className="pointer-events-none absolute z-30 flex h-full w-full flex-col items-center justify-center">
        <div
          className={`absolute flex items-center justify-center transition-all duration-500 ${!isRunning ? 'scale-100 opacity-100' : 'scale-50 opacity-0'
            }`}
        >
          <div
            data-launch-orb-play={isNativeLaunch ? '' : undefined}
            className="flex items-center justify-center"
          >
            <PlayTriangle size={64} className="ml-2 fill-white text-white opacity-90 drop-shadow-md" />
          </div>
        </div>

        <div
          className={`absolute flex flex-col items-center justify-center transition-all duration-300 ${isRunning ? 'opacity-100' : 'opacity-0'
            }`}
          style={{ width: '46%' }}
        >
          <div className="flex w-full flex-col items-center transition-opacity duration-300">
            <h2
              ref={labelRef}
              className={`w-full font-bold ${japanese ? 'tracking-normal' : 'uppercase'} text-white opacity-90 drop-shadow-sm text-center`}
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
                  maxWidth: '96%',
                  fontSize: `${instructionsFontSize}px`,
                  lineHeight: 1.2,
                  overflowWrap: 'normal',
                  wordBreak: japanese || CJK_RE.test(instructions) ? 'keep-all' : 'normal',
                  hyphens: 'none',
                  WebkitHyphens: 'none',
                  textWrap: 'balance',
                }}
              >
                {instructions}
              </p>
            )}
            {/* Tap-to-pause hint: subtle on mobile (always visible at low opacity),
                brightens on hover for desktop. Addresses UX-BACKLOG P0 #1 — users
                were abandoning because the orb had no visual cue it's clickable. */}
            <div
              ref={pauseRef}
              className={`mt-2.5 w-full text-center text-white opacity-60 group-hover:opacity-95 transition-opacity ${japanese ? 'tracking-normal' : 'uppercase'}`}
              style={{
                maxWidth: '92%',
                fontSize: `${pauseFontSize}px`,
                lineHeight: 1.25,
                letterSpacing: getPauseLetterSpacing(isCjkPause),
                overflowWrap: 'normal',
                wordBreak: isCjkPause ? 'keep-all' : 'normal',
                hyphens: 'none',
                WebkitHyphens: 'none',
                textWrap: 'balance',
              }}
            >
              <Pause
                size={pauseIconSize}
                className="fill-current"
                style={{ display: 'inline-block', verticalAlign: '-0.12em', marginRight: '0.35em' }}
                aria-hidden="true"
              />
              <span>{pauseText}</span>
            </div>
          </div>
        </div>
      </div>
      </div>
    </div>
  );
});

Visualizer.displayName = 'Visualizer';

export default Visualizer;
