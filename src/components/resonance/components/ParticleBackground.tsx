'use client';

import React, { useEffect, useRef } from 'react';
import {
  DEFAULT_BREATH_LOOK,
  createBreathSim,
  createFlowParticleField,
  getBreathSimCount,
  getFlowParticleCount,
  stepAndDrawFlowField,
  type BreathSim,
  type BreathSimTuning,
  type FlowParticleField,
} from '@resonance/domain';
import { BreathingPhase, ModeName } from '../types';

export interface ParticleTuning {
  density?: number;
  driftIntensity?: number;
  flow?: number;
  gravityOffsetY?: number;
  smoothing?: number;
  velocity?: number;
}

interface ParticleProps {
  phase: BreathingPhase;
  color: string;
  speedMultiplier: number;
  tuning?: ParticleTuning;
  mode?: ModeName;
  densityMultiplier?: number;
  engine?: 'paths' | 'air';
  simTuningRef?: React.RefObject<BreathSimTuning | null>;
  volume?: number;
  volumeRef?: React.RefObject<number>;
}

const clamp = (value: number, min: number, max: number) => Math.max(min, Math.min(max, value));

interface RgbColor {
  r: number;
  g: number;
  b: number;
}

const DEFAULT_PARTICLE_RGB: RgbColor = { r: 225, g: 29, b: 72 };

const parseHexColor = (hex: string): RgbColor | null => {
  const normalized = hex.trim().replace(/^#/, '');
  if (normalized.length === 3) {
    const r = parseInt(normalized[0] + normalized[0], 16);
    const g = parseInt(normalized[1] + normalized[1], 16);
    const b = parseInt(normalized[2] + normalized[2], 16);
    return Number.isNaN(r) || Number.isNaN(g) || Number.isNaN(b) ? null : { r, g, b };
  }
  if (normalized.length >= 6) {
    const r = parseInt(normalized.slice(0, 2), 16);
    const g = parseInt(normalized.slice(2, 4), 16);
    const b = parseInt(normalized.slice(4, 6), 16);
    return Number.isNaN(r) || Number.isNaN(g) || Number.isNaN(b) ? null : { r, g, b };
  }
  return null;
};

const toHexChannel = (value: number) => clamp(Math.round(value), 0, 255).toString(16).padStart(2, '0');

const formatHexColor = (rgb: RgbColor) =>
  `#${toHexChannel(rgb.r)}${toHexChannel(rgb.g)}${toHexChannel(rgb.b)}`;

class Particle {
  x: number;
  y: number;
  size: number;
  speedX: number;
  speedY: number;
  alpha: number;

  constructor(w: number, h: number) {
    this.x = Math.random() * w;
    this.y = Math.random() * h;
    this.size = Math.random() * 3 + 1;
    this.speedX = Math.random() * 0.5 - 0.25;
    this.speedY = Math.random() * 0.5 - 0.25;
    this.alpha = Math.random() * 0.5 + 0.1;
  }

  resetToEdge(w: number, h: number) {
    const edge = Math.floor(Math.random() * 4);
    if (edge === 0) { this.x = Math.random() * w; this.y = 0; }
    else if (edge === 1) { this.x = w; this.y = Math.random() * h; }
    else if (edge === 2) { this.x = Math.random() * w; this.y = h; }
    else { this.x = 0; this.y = Math.random() * h; }
    this.alpha = 0;
  }

  resetToCenter(w: number, h: number, centerY = h / 2) {
    const angle = Math.random() * Math.PI * 2;
    const radius = Math.random() * 50;
    this.x = w / 2 + Math.cos(angle) * radius;
    this.y = centerY + Math.sin(angle) * radius;
    this.alpha = 0;
  }

  update(
    radialSpeed: number,
    driftSpeed: number,
    deltaTime: number,
    w: number,
    h: number,
    gravityOffsetY = 0,
  ) {
    if (this.alpha < 0.5) this.alpha += 0.01;

    const cx = w / 2;
    const cy = h / 2 + h * clamp(gravityOffsetY, -0.5, 0.5);
    const dx = this.x - cx;
    const dy = this.y - cy;
    const dist = Math.hypot(dx, dy);

    if (dist > 0.1) {
      const uX = dx / dist;
      const uY = dy / dist;
      const radialStep = radialSpeed * deltaTime;
      this.x += uX * radialStep;
      this.y += uY * radialStep;
    }

    const driftStep = driftSpeed * deltaTime;
    this.x += this.speedX * driftStep;
    this.y += this.speedY * driftStep;

    if (radialSpeed < -1 && dist < 30) {
      this.resetToEdge(w, h);
    }
    else if (radialSpeed > 1 && (this.x < 0 || this.x > w || this.y < 0 || this.y > h)) {
      this.resetToCenter(w, h, cy);
    }
    else {
      if (this.x < 0) this.x = w;
      if (this.x > w) this.x = 0;
      if (this.y < 0) this.y = h;
      if (this.y > h) this.y = 0;
    }
  }

  draw(ctx: CanvasRenderingContext2D, colorHex: string) {
    ctx.fillStyle = colorHex + Math.floor(Math.min(this.alpha, 0.6) * 255).toString(16).padStart(2, '0');
    ctx.beginPath();
    ctx.arc(this.x, this.y, this.size, 0, Math.PI * 2);
    ctx.fill();
  }
}

const ParticleBackground: React.FC<ParticleProps> = React.memo(({
  phase,
  color,
  speedMultiplier,
  tuning,
  mode,
  densityMultiplier = 1,
  engine = 'paths',
  simTuningRef,
  volume = 0,
  volumeRef,
}) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const particles = useRef<Particle[]>([]);
  const simRef = useRef<BreathSim | null>(null);
  const engineRef = useRef(engine);
  const flowFieldRef = useRef<FlowParticleField | null>(null);

  const smoothedRadialSpeedRef = useRef<number>(0);
  const smoothedDriftSpeedRef = useRef<number>(0.2 * 60);

  // Refs to hold latest props for the animation loop without triggering loop restarts.
  const phaseRef = useRef(phase);
  const colorRef = useRef(color);
  const speedMultiplierRef = useRef(speedMultiplier);
  const tuningRef = useRef<ParticleTuning | undefined>(tuning);
  const modeRef = useRef<ModeName | undefined>(mode);
  const multiplierRef = useRef(densityMultiplier);
  const volumePropRef = useRef(volume);
  const externalVolumeRef = useRef<React.RefObject<number> | undefined>(volumeRef);

  const density = tuning?.density;
  const driftIntensity = tuning?.driftIntensity;
  const flow = tuning?.flow;
  const gravityOffsetY = tuning?.gravityOffsetY;
  const smoothing = tuning?.smoothing;
  const velocity = tuning?.velocity;

  phaseRef.current = phase;
  colorRef.current = color;
  speedMultiplierRef.current = speedMultiplier;
  modeRef.current = mode;
  engineRef.current = engine;
  multiplierRef.current = densityMultiplier;
  volumePropRef.current = volume;
  externalVolumeRef.current = volumeRef;

  useEffect(() => {
    tuningRef.current = { density, driftIntensity, flow, gravityOffsetY, smoothing, velocity };
  }, [density, driftIntensity, flow, gravityOffsetY, smoothing, velocity]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let displayWidth = window.innerWidth || 1;
    let displayHeight = window.innerHeight || 1;

    const getLegacyParticleCount = () => {
      const isMobile = displayWidth < 768 || window.innerHeight < 768;
      const configuredDensity = tuningRef.current?.density;
      return configuredDensity === undefined
        ? (isMobile ? 50 : 80)
        : Math.round(20 + clamp(configuredDensity, 0, 1) * (isMobile ? 70 : 100));
    };

    const syncLegacyParticles = () => {
      const targetCount = getLegacyParticleCount();
      if (particles.current.length > targetCount) {
        particles.current.length = targetCount;
      }
      while (particles.current.length < targetCount) {
        particles.current.push(new Particle(displayWidth, displayHeight));
      }
    };

    const ensureFlowField = () => {
      const targetCount = multiplierRef.current * getFlowParticleCount(displayWidth, window.innerHeight || displayHeight);
      if (!flowFieldRef.current || flowFieldRef.current.count !== targetCount) {
        flowFieldRef.current = createFlowParticleField(targetCount);
      }
      return flowFieldRef.current;
    };

    let animationFrameId = 0;
    let lastTimestamp = 0;

    let cachedTargetHex = colorRef.current;
    let cachedTargetRgb = parseHexColor(cachedTargetHex) ?? DEFAULT_PARTICLE_RGB;
    const displayedColor: RgbColor = { ...cachedTargetRgb };
    let colorConverged = true;
    let cachedFrameColor = formatHexColor(displayedColor);

    const reducedMotionQuery = typeof window.matchMedia === 'function'
      ? window.matchMedia('(prefers-reduced-motion: reduce)')
      : null;
    let prefersReducedMotion = reducedMotionQuery?.matches ?? false;
    const handleReducedMotionChange = (event: MediaQueryListEvent) => {
      prefersReducedMotion = event.matches;
    };
    reducedMotionQuery?.addEventListener('change', handleReducedMotionChange);

    let centerY = 0;
    let orbRadius = 138;
    let elapsed = 0;
    const applySize = () => {
      const rect = canvas.getBoundingClientRect();
      displayWidth = rect.width || window.innerWidth;
      displayHeight = rect.height || window.innerHeight;

      const orb = canvas.parentElement?.parentElement?.querySelector('.visualizer-ring-wash')?.getBoundingClientRect();
      centerY = orb ? orb.top + orb.height / 2 - rect.top : displayHeight / 2;
      orbRadius = orb ? orb.width / 2 : 138;

      const ratio = Math.min(Math.max(window.devicePixelRatio || 1, 1), 2);

      if (displayWidth === 0) displayWidth = 1;
      if (displayHeight === 0) displayHeight = 1;

      // Kept particles survive a resize, the sim moves them to fit.
      if (!(simTuningRef?.current?.look ?? DEFAULT_BREATH_LOOK).keep) simRef.current = null;
      canvas.width = displayWidth * ratio;
      canvas.height = displayHeight * ratio;
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
      if (modeRef.current !== undefined) {
        flowFieldRef.current = null;
        ensureFlowField();
      } else {
        particles.current = [];
        syncLegacyParticles();
      }
      lastTimestamp = 0;
    };

    let resizeTimeout: ReturnType<typeof setTimeout> | undefined;
    const handleResize = () => {
      if (resizeTimeout !== undefined) clearTimeout(resizeTimeout);
      resizeTimeout = setTimeout(applySize, 100);
    };

    applySize();
    window.addEventListener('resize', handleResize, { passive: true });

    const animate = (timestamp: number) => {
      const deltaSeconds = lastTimestamp
        ? Math.min(Math.max((timestamp - lastTimestamp) / 1000, 0), 0.05)
        : 0.016;
      lastTimestamp = timestamp;

      ctx.clearRect(0, 0, displayWidth, displayHeight);

      const currentPhase = phaseRef.current;
      const currentColor = colorRef.current;

      if (currentColor !== cachedTargetHex) {
        cachedTargetHex = currentColor;
        const parsed = parseHexColor(currentColor);
        if (parsed) {
          cachedTargetRgb = parsed;
          colorConverged = false;
        } else {
          cachedFrameColor = currentColor;
          colorConverged = true;
        }
      }

      if (!colorConverged) {
        if (prefersReducedMotion) {
          displayedColor.r = cachedTargetRgb.r;
          displayedColor.g = cachedTargetRgb.g;
          displayedColor.b = cachedTargetRgb.b;
          colorConverged = true;
        } else {
          const blend = 1 - Math.exp(-deltaSeconds * 9);
          displayedColor.r += (cachedTargetRgb.r - displayedColor.r) * blend;
          displayedColor.g += (cachedTargetRgb.g - displayedColor.g) * blend;
          displayedColor.b += (cachedTargetRgb.b - displayedColor.b) * blend;
          if (
            Math.abs(cachedTargetRgb.r - displayedColor.r) < 0.25 &&
            Math.abs(cachedTargetRgb.g - displayedColor.g) < 0.25 &&
            Math.abs(cachedTargetRgb.b - displayedColor.b) < 0.25
          ) {
            displayedColor.r = cachedTargetRgb.r;
            displayedColor.g = cachedTargetRgb.g;
            displayedColor.b = cachedTargetRgb.b;
            colorConverged = true;
          }
        }
        cachedFrameColor = formatHexColor(displayedColor);
      }

      const activeMode = modeRef.current;
      if (activeMode !== undefined) {
        if (!prefersReducedMotion) elapsed += deltaSeconds;
        const rawVolume = externalVolumeRef.current
          ? (externalVolumeRef.current.current ?? 0)
          : volumePropRef.current;
        if (engineRef.current === 'air') {
          const simTuning = simTuningRef?.current ?? null;
          const lift = document.documentElement.classList.contains('dark')
            ? (simTuning?.look ?? DEFAULT_BREATH_LOOK).lightness
            : 0;
          simRef.current ??= createBreathSim(getBreathSimCount(displayWidth, displayHeight));
          simRef.current.frame(ctx, {
            color: formatHexColor({
              r: displayedColor.r + (255 - displayedColor.r) * lift,
              g: displayedColor.g + (255 - displayedColor.g) * lift,
              b: displayedColor.b + (255 - displayedColor.b) * lift,
            }),
            tuning: simTuning,
            width: displayWidth,
            height: displayHeight,
            centerY,
            radius: orbRadius,
            mode: activeMode,
            phase: currentPhase,
            volume: rawVolume,
            dt: deltaSeconds,
            reducedMotion: prefersReducedMotion,
          });
          animationFrameId = requestAnimationFrame(animate);
          return;
        }
        const field = ensureFlowField();
        stepAndDrawFlowField(ctx, field, {
          color: cachedFrameColor,
          width: displayWidth,
          height: displayHeight,
          centerY,
          radius: orbRadius,
          mode: activeMode,
          isExhale: currentPhase === BreathingPhase.Exhale,
          volume: rawVolume,
          time: elapsed,
          dt: deltaSeconds,
          reducedMotion: prefersReducedMotion,
        });
        animationFrameId = requestAnimationFrame(animate);
        return;
      }

      const currentMultiplier = speedMultiplierRef.current;
      const currentTuning = tuningRef.current;
      syncLegacyParticles();

      const SPEED_PER_SECOND = 60;
      let targetRadialSpeed = 0;
      let targetDriftSpeed = 0.2 * SPEED_PER_SECOND;

      if (currentPhase === BreathingPhase.Inhale) {
        targetRadialSpeed = -3.5 * SPEED_PER_SECOND;
        targetDriftSpeed = 0.5 * SPEED_PER_SECOND;
      } else if (currentPhase === BreathingPhase.Exhale) {
        targetRadialSpeed = 1.2 * SPEED_PER_SECOND;
        targetDriftSpeed = 0.5 * SPEED_PER_SECOND;
      } else if (currentPhase === BreathingPhase.HoldIn || currentPhase === BreathingPhase.HoldOut) {
        targetRadialSpeed = 0;
        targetDriftSpeed = 0.6 * SPEED_PER_SECOND;
      } else {
        targetRadialSpeed = 0;
        targetDriftSpeed = 0.3 * SPEED_PER_SECOND;
      }

      if (currentTuning?.flow !== undefined) {
        const configuredFlow = clamp(currentTuning.flow, -1, 1);
        const directionalBase = configuredFlow < 0 ? 3.5 : 1.2;
        targetRadialSpeed = configuredFlow * directionalBase * SPEED_PER_SECOND;
      }

      if (currentTuning?.driftIntensity !== undefined) {
        targetDriftSpeed *= clamp(currentTuning.driftIntensity, 0, 2);
      }

      targetRadialSpeed *= currentMultiplier * clamp(currentTuning?.velocity ?? 1, 0, 2);

      const smoothingFactor = currentTuning?.smoothing === undefined
        ? 0.05
        : 0.14 - clamp(currentTuning.smoothing, 0, 1) * 0.12;
      smoothedRadialSpeedRef.current += (targetRadialSpeed - smoothedRadialSpeedRef.current) * smoothingFactor;
      smoothedDriftSpeedRef.current += (targetDriftSpeed - smoothedDriftSpeedRef.current) * smoothingFactor;

      const list = particles.current;
      for (let i = 0; i < list.length; i++) {
        const p = list[i];
        p.update(
          smoothedRadialSpeedRef.current,
          smoothedDriftSpeedRef.current,
          deltaSeconds,
          displayWidth,
          displayHeight,
          currentTuning?.gravityOffsetY,
        );
        p.draw(ctx, cachedFrameColor);
      }

      animationFrameId = requestAnimationFrame(animate);
    };

    animationFrameId = requestAnimationFrame(animate);

    return () => {
      if (resizeTimeout !== undefined) clearTimeout(resizeTimeout);
      window.removeEventListener('resize', handleResize);
      reducedMotionQuery?.removeEventListener('change', handleReducedMotionChange);
      cancelAnimationFrame(animationFrameId);
    };
  }, [simTuningRef]);

  return (
    <canvas
      aria-hidden="true"
      ref={canvasRef}
      className="absolute top-0 left-0 w-full h-full pointer-events-none z-0 transition-opacity duration-1000 opacity-70"
      style={{ willChange: 'transform' }}
    />
  );
});

ParticleBackground.displayName = 'ParticleBackground';

export default ParticleBackground;
