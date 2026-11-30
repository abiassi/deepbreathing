'use client';

import React, { useMemo } from 'react';
import { Play } from 'lucide-react';
import { BreathingPhase } from '../types';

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
        >
          <div className="flex flex-col items-center transition-opacity duration-300">
            <h2 className="text-4xl font-bold uppercase tracking-widest text-white opacity-90 drop-shadow-sm text-center px-4">
              {label}
            </h2>
            {instructions && (
              <p className="mt-2 text-lg font-medium text-white/80 drop-shadow-sm text-center max-w-[200px] leading-tight opacity-75">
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
