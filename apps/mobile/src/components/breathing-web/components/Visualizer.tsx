'use client';

import React, { useMemo } from 'react';
import { Pause } from '../icons';
import { BreathingPhase } from '../types';
import { createRuntimePhraseResolver } from '../runtime-phrases';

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

const Visualizer: React.FC<VisualizerProps> = ({ scale, color, label, locale, instructions, isRunning, onClick, dragRef, ringRef, glowRef, sessionProgress, reduceMotion = false, statusId, isNativeLaunch = false }) => {
  const { language, resolve } = useMemo(() => createRuntimePhraseResolver(locale), [locale]);
  const japanese = language === 'ja';
  const blobScale = 0.6 + scale * 0.4;
  const glowScale = 0.65 + scale * 0.5;

  const orbStyle = useMemo(
    () => ({
      backgroundColor: color,
      boxShadow: `inset 0 0 40px ${color}55`
    }),
    [color]
  );

  const orbTransformStyle = {
    transform: `scale(${blobScale})`,
    animation: reduceMotion ? 'none' : 'morph 16s ease-in-out infinite, hue-rotate 20s linear infinite'
  };

  const glowStyle = useMemo(
    () => ({
      backgroundColor: color,
      filter: 'blur(50px)',
      transform: `scale(${glowScale})`,
      width: '180%',
      height: '180%',
      borderRadius: '50%',
      willChange: 'transform'
    }),
    [color, glowScale]
  );

  const ringStyle = useMemo(
    () => ({
      borderColor: `${color}55`,
      transform: 'scale(1.08)',
    }),
    [color]
  );

  const showDot = sessionProgress != null;
  const dotAngle = (sessionProgress ?? 0) * 2 * Math.PI;
  const dotStyle = useMemo(
    () => ({
      left: `calc(50% + ${50 * Math.sin(dotAngle)}% - 3px)`,
      top: `calc(50% - ${50 * Math.cos(dotAngle)}% - 3px)`,
      width: '6px',
      height: '6px',
      backgroundColor: color,
      boxShadow: `0 0 7px ${color}, 0 0 16px ${color}44`,
      opacity: showDot ? 0.7 : 0,
      transition: 'opacity 300ms',
    }),
    [color, dotAngle, showDot],
  );

  return (
    <div className="group relative z-10 flex h-64 w-64 flex-col items-center justify-center sm:h-80 sm:w-80 md:h-96 md:w-96">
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
            <span data-session-dot aria-hidden className="absolute rounded-full will-change-[left,top]" style={dotStyle} />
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
            <span className="block rounded-full" style={glowStyle} />
          </div>
        </div>

        <div
          data-launch-orb-body={isNativeLaunch ? '' : undefined}
          className="pointer-events-none absolute inset-0 z-20"
        >
          <button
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
          style={{ width: '60%' }}
        >
          <div className="flex w-full flex-col items-center transition-opacity duration-300">
            <h2
              className={`text-2xl sm:text-3xl md:text-4xl font-bold ${japanese ? 'tracking-normal' : 'uppercase tracking-widest'} text-white opacity-90 drop-shadow-sm text-center`}
              style={{ maxWidth: '100%', overflowWrap: 'anywhere', hyphens: 'auto', letterSpacing: japanese ? 'normal' : undefined }}
            >
              {label}
            </h2>
            {instructions && (
              <p className="mt-2 text-lg font-medium text-white/80 drop-shadow-sm text-center max-w-[200px] leading-tight opacity-75">
                {instructions}
              </p>
            )}
            {/* Tap-to-pause hint: subtle on mobile (always visible at low opacity),
                brightens on hover for desktop. Addresses UX-BACKLOG P0 #1 — users
                were abandoning because the orb had no visual cue it's clickable. */}
            <div className="mt-4 flex items-center gap-1.5 text-white opacity-60 group-hover:opacity-95 transition-opacity">
              <Pause size={14} className="fill-current" />
              <span className="text-xs uppercase tracking-wider">{resolve('ui.tap_to_pause').text}</span>
            </div>
          </div>
        </div>
      </div>
      </div>
    </div>
  );
};

export default Visualizer;
