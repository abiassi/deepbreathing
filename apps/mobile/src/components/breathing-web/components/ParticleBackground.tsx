'use client';

import React, { useEffect, useRef, type RefObject } from 'react';
import { BREATH_DARK_LIFT, createBreathSim, type BreathSim } from '@resonance/domain';
import { BreathingPhase, ModeName } from '../types';
import { LAUNCH_TIMING, scaleLaunchMs } from '../launch-choreography';

export type NativeLaunchStage = 'waiting' | 'entering' | 'settled';

interface OrbSpringState {
  x: number;
  y: number;
  vx: number;
  vy: number;
}

interface ParticleProps {
  phase: BreathingPhase;
  color: string;
  speedMultiplier: number;
  mode?: ModeName;
  volumeRef?: RefObject<number>;
  orbRef?: RefObject<HTMLDivElement | null>;
  orbSpringStateRef?: RefObject<OrbSpringState>;
  rippleRef?: RefObject<{ t: number } | null>;
  nativeLaunchStage?: NativeLaunchStage;
  nativeLaunchT0?: number | null;
  reduceMotion?: boolean;
}

interface PointerState {
  active: boolean;
  x: number;
  y: number;
  px: number;
  py: number;
  vx: number;
  vy: number;
  pressBurst: number;
  swirl: number;
  lastMoveTs: number;
}

interface RgbColor {
  r: number;
  g: number;
  b: number;
}

const DEFAULT_PARTICLE_RGB: RgbColor = { r: 225, g: 29, b: 72 };
const clamp = (value: number, min: number, max: number) => Math.max(min, Math.min(max, value));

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

const INFLUENCE_RADIUS = 190;      // px — how far a pointer touch reaches
const PRESS_PUSH = 1400;           // px/s — outward push on press (visible pop)
const SWIRL_PEAK = 1900;           // px/s — tangential speed at full drag speed
const ORB_PULL_RADIUS = 175;       // px — particles near the ball follow it
const ORB_WAKE = 0.85;             // how much of the ball's motion rubs off
const ORB_RESIDUAL_SPEED = 45;     // px/s — min ball speed to keep residual wake
const ORB_RESIDUAL_WAKE = 0.48;    // peak residual transfer (vs ORB_WAKE)
const RIPPLE_R0 = 30;              // px — start radius
const RIPPLE_SPEED = 240;          // px/s — wave expansion
const RIPPLE_BAND = 120;           // px — wave thickness
const RIPPLE_LIFE = 0.9;           // s — wave lifetime
const RIPPLE_AMP = 1500;           // px/s² — outward kick strength

class Particle {
  x: number;
  y: number;
  size: number;
  speedX: number;
  speedY: number;
  alpha: number;
  targetAlpha: number;
  launchDelayMs: number;
  launchFadeDurationMs: number;
  launchFading: boolean;
  vx: number;
  vy: number;
  heat: number;

  constructor(w: number, h: number, staggerLaunch = false) {
    this.x = Math.random() * w;
    this.y = Math.random() * h;
    this.size = Math.random() * 3 + 1;
    this.speedX = Math.random() * 0.5 - 0.25;
    this.speedY = Math.random() * 0.5 - 0.25;
    this.targetAlpha = Math.random() * 0.5 + 0.1;
    if (staggerLaunch) {
      this.alpha = 0;
      this.launchDelayMs = scaleLaunchMs(
        LAUNCH_TIMING.PARTICLE_BASE_DELAY_MS + Math.random() * LAUNCH_TIMING.PARTICLE_JITTER_MS,
      );
      this.launchFadeDurationMs = scaleLaunchMs(LAUNCH_TIMING.PARTICLE_FADE_DURATION_MS);
      this.launchFading = true;
    } else {
      this.alpha = this.targetAlpha;
      this.launchDelayMs = 0;
      this.launchFadeDurationMs = 0;
      this.launchFading = false;
    }
    this.vx = 0;
    this.vy = 0;
    this.heat = 0;
  }

  applyLaunchFade(
    stage: NativeLaunchStage | undefined,
    t0: number | null,
    nowMs: number,
    reducedMotion: boolean,
  ) {
    if (!this.launchFading) return;

    if (stage === 'waiting' || t0 == null) {
      this.alpha = 0;
      return;
    }

    if (stage === 'settled' || stage === undefined) {
      this.alpha = this.targetAlpha;
      this.launchFading = false;
      return;
    }

    const elapsed = nowMs - t0;
    if (reducedMotion) {
      const dur = Math.max(1, scaleLaunchMs(LAUNCH_TIMING.REDUCED_MOTION_FADE_MS));
      const progress = Math.min(1, Math.max(0, elapsed / dur));
      this.alpha = this.targetAlpha * progress;
      if (progress >= 1) this.launchFading = false;
      return;
    }

    if (elapsed < this.launchDelayMs) {
      this.alpha = 0;
      return;
    }

    const dur = Math.max(1, this.launchFadeDurationMs);
    const progress = Math.min(1, (elapsed - this.launchDelayMs) / dur);
    this.alpha = this.targetAlpha * progress;
    if (progress >= 1) this.launchFading = false;
  }

  resetToEdge(w: number, h: number) {
    const edge = Math.floor(Math.random() * 4);
    if (edge === 0) { this.x = Math.random() * w; this.y = 0; }
    else if (edge === 1) { this.x = w; this.y = Math.random() * h; }
    else if (edge === 2) { this.x = Math.random() * w; this.y = h; }
    else { this.x = 0; this.y = Math.random() * h; }
    this.alpha = 0;
  }

  resetToCenter(w: number, centerY: number) {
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
    centerY: number,
    pointer: PointerState,
    orb: { x: number; y: number; vx: number; vy: number } | null,
    reducedMotion: boolean,
  ) {
    const dt = deltaTime;
    if (!this.launchFading && this.alpha < 0.5) this.alpha += 0.01;

    const cx = w / 2;
    const cy = centerY;
    const dx = this.x - cx;
    const dy = this.y - cy;
    const dist = Math.hypot(dx, dy);

    if (dist > 0.1) {
      const uX = dx / dist;
      const uY = dy / dist;
      this.x += uX * radialSpeed * dt;
      this.y += uY * radialSpeed * dt;
    }

    this.x += this.speedX * driftSpeed * dt;
    this.y += this.speedY * driftSpeed * dt;

    if (!reducedMotion && pointer.active) {
      const pdx = this.x - pointer.x;
      const pdy = this.y - pointer.y;
      const pdist = Math.hypot(pdx, pdy);

      if (pdist < INFLUENCE_RADIUS && pdist > 0.001) {
        const ux = pdx / pdist;
        const uy = pdy / pdist;
        const falloff = 1 - pdist / INFLUENCE_RADIUS;
        this.heat = Math.max(this.heat, falloff);

        if (pointer.pressBurst > 0) {
          this.vx += ux * PRESS_PUSH * pointer.pressBurst * falloff * dt;
          this.vy += uy * PRESS_PUSH * pointer.pressBurst * falloff * dt;
        }

        if (pointer.swirl > 0) {
          const speed = Math.min(Math.hypot(pointer.vx, pointer.vy), 1400);
          const sign = pointer.vx >= 0 ? 1 : -1;
          const tangential = (speed / 1400) * SWIRL_PEAK;
          this.vx += -uy * tangential * pointer.swirl * falloff * dt * sign;
          this.vy += ux * tangential * pointer.swirl * falloff * dt * sign;
        }
      } else {
        this.heat = Math.max(0, this.heat - 0.02);
      }
    }

    if (!reducedMotion && orb != null) {
      const orbSpeed = Math.hypot(orb.vx, orb.vy);
      const pullingBall =
        pointer.active &&
        Math.hypot(pointer.x - orb.x, pointer.y - orb.y) < ORB_PULL_RADIUS;
      const residualWake = !pointer.active && orbSpeed > ORB_RESIDUAL_SPEED;
      if (pullingBall || residualWake) {
        const obdx = this.x - orb.x;
        const obdy = this.y - orb.y;
        const obdist = Math.hypot(obdx, obdy);
        if (obdist < ORB_PULL_RADIUS && obdist > 0.001) {
          const falloff = 1 - obdist / ORB_PULL_RADIUS;
          const wake = pullingBall
            ? ORB_WAKE
            : ORB_RESIDUAL_WAKE * Math.min(1, orbSpeed / 420);
          this.vx += orb.vx * wake * falloff * dt;
          this.vy += orb.vy * wake * falloff * dt;
          if (residualWake) {
            this.heat = Math.max(this.heat, falloff * 0.25);
          }
        }
      } else if (!pointer.active) {
        const obdx = this.x - orb.x;
        const obdy = this.y - orb.y;
        const obdist = Math.hypot(obdx, obdy);
        if (obdist < ORB_PULL_RADIUS && obdist > 0.001) {
          const k = 1 - obdist / ORB_PULL_RADIUS;
          this.vx += (obdx / obdist) * 70 * k * dt;
          this.vy += (obdy / obdist) * 70 * k * dt;
        }
      }
    }

    const decay = Math.max(0, 1 - 4 * dt);
    this.vx *= decay;
    this.vy *= decay;
    this.x += this.vx * dt;
    this.y += this.vy * dt;

    if (radialSpeed < -1 && dist < 30) {
      this.resetToEdge(w, h);
    } else if (radialSpeed > 1 && (this.x < 0 || this.x > w || this.y < 0 || this.y > h)) {
      this.resetToCenter(w, centerY);
    } else {
      if (this.x < 0) this.x = w;
      if (this.x > w) this.x = 0;
      if (this.y < 0) this.y = h;
      if (this.y > h) this.y = 0;
    }
  }

  draw(ctx: CanvasRenderingContext2D, colorHex: string, opacity: number) {
    if (this.launchFading && this.alpha <= 0) return;
    const a = Math.max(0, Math.min(this.alpha + this.heat * 0.45, 0.92));
    if (a <= 0.001) return;
    ctx.fillStyle = colorHex;
    ctx.globalAlpha = a * opacity;
    ctx.beginPath();
    ctx.arc(this.x, this.y, this.size + this.heat * 1.4, 0, Math.PI * 2);
    ctx.fill();
  }
}

const ParticleBackground: React.FC<ParticleProps> = React.memo(({
  phase,
  color,
  speedMultiplier,
  mode,
  volumeRef,
  orbRef,
  orbSpringStateRef,
  rippleRef,
  nativeLaunchStage,
  nativeLaunchT0,
  reduceMotion,
}) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const particles = useRef<Particle[]>([]);
  const simRef = useRef<BreathSim | null>(null);
  const smoothedRadialSpeedRef = useRef<number>(0);
  const smoothedDriftSpeedRef = useRef<number>(0.2 * 60);
  const pointerRef = useRef<PointerState>({
    active: false,
    x: 0, y: 0, px: 0, py: 0,
    vx: 0, vy: 0,
    pressBurst: 0,
    swirl: 0,
    lastMoveTs: 0,
  });

  const phaseRef = useRef(phase);
  const prevPhaseRef = useRef(phase);
  const colorRef = useRef(color);
  const speedMultiplierRef = useRef(speedMultiplier);
  const modeRef = useRef<ModeName | undefined>(mode);
  const externalVolumeRef = useRef<RefObject<number> | undefined>(volumeRef);
  const orbRefRef = useRef(orbRef);
  const orbSpringRefRef = useRef(orbSpringStateRef);
  const rippleRefRef = useRef(rippleRef);
  const mediaReducedMotionRef = useRef(false);
  const reducedMotionRef = useRef(Boolean(reduceMotion));
  const nativeLaunchStageRef = useRef<NativeLaunchStage | undefined>(nativeLaunchStage);
  const nativeLaunchT0Ref = useRef<number | null>(nativeLaunchT0 ?? null);
  const reduceMotionOverrideRef = useRef<boolean | undefined>(reduceMotion);
  const isReducedMotion = () => Boolean(reduceMotionOverrideRef.current || mediaReducedMotionRef.current);
  const idlePausedRef = useRef(false);
  const lastActivityTimeRef = useRef(Date.now());
  const animFrameIdRef = useRef<number | null>(null);
  const animateRef = useRef<((timestamp: number) => void) | null>(null);

  modeRef.current = mode;
  externalVolumeRef.current = volumeRef;
  orbSpringRefRef.current = orbSpringStateRef;

  useEffect(() => {
    const prevStage = nativeLaunchStageRef.current;
    const nextT0 = nativeLaunchT0 ?? null;
    const t0Changed = nativeLaunchT0Ref.current !== nextT0;
    nativeLaunchStageRef.current = nativeLaunchStage;
    nativeLaunchT0Ref.current = nextT0;
    reduceMotionOverrideRef.current = reduceMotion;
    reducedMotionRef.current = Boolean(reduceMotion || mediaReducedMotionRef.current);

    const stageChanged = prevStage !== nativeLaunchStage;
    if (stageChanged || (t0Changed && nativeLaunchStage === 'entering')) {
      lastActivityTimeRef.current = Date.now();
      if (nativeLaunchStage === 'settled') {
        particles.current.forEach(p => {
          if (p.launchFading) {
            p.alpha = p.targetAlpha;
            p.launchFading = false;
          }
        });
      }
      if (idlePausedRef.current) {
        idlePausedRef.current = false;
        if (animateRef.current) {
          animFrameIdRef.current = requestAnimationFrame(animateRef.current);
        }
      }
    }
  }, [nativeLaunchStage, nativeLaunchT0, reduceMotion]);

  useEffect(() => {
    const colorChanged = colorRef.current !== color;
    phaseRef.current = phase;
    colorRef.current = color;
    speedMultiplierRef.current = speedMultiplier;
    orbRefRef.current = orbRef;
    rippleRefRef.current = rippleRef;

    if ((phase !== BreathingPhase.Idle || colorChanged) && idlePausedRef.current) {
      idlePausedRef.current = false;
      lastActivityTimeRef.current = Date.now();
      if (animateRef.current) {
        animFrameIdRef.current = requestAnimationFrame(animateRef.current);
      }
    } else if (colorChanged) {
      lastActivityTimeRef.current = Date.now();
    }
  }, [phase, color, speedMultiplier, orbRef, rippleRef]);

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    mediaReducedMotionRef.current = mq.matches;
    reducedMotionRef.current = Boolean(reduceMotionOverrideRef.current || mq.matches);
    const onChange = (e: MediaQueryListEvent) => {
      mediaReducedMotionRef.current = e.matches;
      reducedMotionRef.current = Boolean(reduceMotionOverrideRef.current || e.matches);
      const canvas = canvasRef.current;
      if (canvas) {
        if (e.matches) canvas.setAttribute('data-reduced-motion', 'true');
        else canvas.removeAttribute('data-reduced-motion');
      }
    };
    mq.addEventListener('change', onChange);
    if (mq.matches && canvasRef.current) {
      canvasRef.current.setAttribute('data-reduced-motion', 'true');
    }
    return () => mq.removeEventListener('change', onChange);
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let displayWidth = window.innerWidth || 1;
    let displayHeight = window.innerHeight || 1;
    let canvasOffsetLeft = 0;
    let canvasOffsetTop = 0;
    let orbHomeX = displayWidth / 2;
    let orbHomeY = displayHeight / 2;
    let orbRadius = 128;
    // 0 shows the interactive idle motes, 1 the breathing ones.
    let sessionMix = 0;

    let cachedTargetHex = colorRef.current;
    let cachedTargetRgb = parseHexColor(cachedTargetHex) ?? DEFAULT_PARTICLE_RGB;
    const displayedColor: RgbColor = { ...cachedTargetRgb };
    let colorConverged = true;
    let cachedFrameColor = formatHexColor(displayedColor);
    let isDarkTheme = document.documentElement.classList.contains('dark');
    const computeBreathColor = () => {
      const lift = isDarkTheme ? BREATH_DARK_LIFT : 0;
      if (lift === 0) return cachedFrameColor;
      return formatHexColor({
        r: displayedColor.r + (255 - displayedColor.r) * lift,
        g: displayedColor.g + (255 - displayedColor.g) * lift,
        b: displayedColor.b + (255 - displayedColor.b) * lift,
      });
    };
    let cachedBreathColor = computeBreathColor();
    const themeObserver = typeof MutationObserver !== 'undefined'
      ? new MutationObserver(() => {
          const nextDark = document.documentElement.classList.contains('dark');
          if (nextDark !== isDarkTheme) {
            isDarkTheme = nextDark;
            cachedBreathColor = computeBreathColor();
          }
        })
      : null;
    themeObserver?.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });

    const initParticles = () => {
      const baseCount = displayWidth < 768 || window.innerHeight < 768 ? 46 : 76;
      const particleCount = reducedMotionRef.current ? Math.floor(baseCount / 2) : baseCount;
      const staggerLaunch =
        nativeLaunchStageRef.current !== undefined &&
        nativeLaunchStageRef.current !== 'settled';
      particles.current = Array.from(
        { length: particleCount },
        () => new Particle(displayWidth, displayHeight, staggerLaunch),
      );
    };

    let animationFrameId = 0;
    let lastTimestamp = 0;

    let resizeTimeout: ReturnType<typeof setTimeout>;
    const applyCanvasSize = () => {
      const rect = canvas.getBoundingClientRect();
      displayWidth = rect.width || window.innerWidth;
      displayHeight = rect.height || window.innerHeight;
      canvasOffsetLeft = rect.left;
      canvasOffsetTop = rect.top;

      const fallbackCenterY = displayHeight / 2 - (
        displayWidth < 640 ? Math.min(72, displayHeight * 0.085) : 0
      );
      const orbEl = orbRefRef.current?.current;
      if (orbEl) {
        const r = orbEl.getBoundingClientRect();
        const spring = orbSpringRefRef.current?.current;
        orbHomeX = r.left + r.width / 2 - rect.left - (spring?.x ?? 0);
        orbHomeY = r.top + r.height / 2 - rect.top - (spring?.y ?? 0);
        orbRadius = r.width > 0 ? r.width / 2 : 128;
      } else {
        orbHomeX = displayWidth / 2;
        orbHomeY = fallbackCenterY;
        orbRadius = 128;
      }

      const ratio = Math.min(Math.max(window.devicePixelRatio || 1, 1), 2);
      if (displayWidth === 0) displayWidth = 1;
      if (displayHeight === 0) displayHeight = 1;

      canvas.width = displayWidth * ratio;
      canvas.height = displayHeight * ratio;
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
      initParticles();
      lastTimestamp = 0;
    };

    const resize = () => {
      lastActivityTimeRef.current = Date.now();
      clearTimeout(resizeTimeout);
      resizeTimeout = setTimeout(() => {
        applyCanvasSize();
        if (idlePausedRef.current) {
          idlePausedRef.current = false;
          animationFrameId = requestAnimationFrame(animate);
          animFrameIdRef.current = animationFrameId;
        }
      }, 100);
    };

    window.addEventListener('resize', resize, { passive: true });
    applyCanvasSize();

    const toLocal = (e: PointerEvent | WheelEvent) => ({
      x: e.clientX - canvasOffsetLeft,
      y: e.clientY - canvasOffsetTop,
    });

    const onPointerDown = (e: PointerEvent) => {
      lastActivityTimeRef.current = Date.now();
      if (idlePausedRef.current) {
        idlePausedRef.current = false;
        lastTimestamp = 0;
        animationFrameId = requestAnimationFrame(animate);
        animFrameIdRef.current = animationFrameId;
        return;
      }
      if (isReducedMotion()) return;
      const p = toLocal(e);
      const state = pointerRef.current;
      state.active = true;
      state.x = state.px = p.x;
      state.y = state.py = p.y;
      state.vx = 0;
      state.vy = 0;
      state.pressBurst = 1;
      state.swirl = 0;
      state.lastMoveTs = e.timeStamp;
    };

    const onPointerMove = (e: PointerEvent) => {
      lastActivityTimeRef.current = Date.now();
      if (idlePausedRef.current) {
        idlePausedRef.current = false;
        lastTimestamp = 0;
        animationFrameId = requestAnimationFrame(animate);
        animFrameIdRef.current = animationFrameId;
      }
      const state = pointerRef.current;
      if (!state.active || isReducedMotion()) return;
      const p = toLocal(e);
      state.px = state.x;
      state.py = state.y;
      state.x = p.x;
      state.y = p.y;
      const dt = Math.max((e.timeStamp - state.lastMoveTs) / 1000, 0.001);
      state.lastMoveTs = e.timeStamp;
      const rawVx = (state.x - state.px) / dt;
      const rawVy = (state.y - state.py) / dt;
      state.vx = state.vx * 0.6 + rawVx * 0.4;
      state.vy = state.vy * 0.6 + rawVy * 0.4;
      state.swirl = Math.min(1, state.swirl + 0.35);
      state.pressBurst = Math.max(0, state.pressBurst - 0.35);
    };

    const onPointerUp = () => {
      lastActivityTimeRef.current = Date.now();
      const state = pointerRef.current;
      state.active = false;
      state.pressBurst = 0;
      state.swirl = 0;
    };

    const onWheel = (e: WheelEvent) => {
      lastActivityTimeRef.current = Date.now();
      if (idlePausedRef.current) {
        idlePausedRef.current = false;
        lastTimestamp = 0;
        animationFrameId = requestAnimationFrame(animate);
        animFrameIdRef.current = animationFrameId;
      }
      if (isReducedMotion()) return;
      const p = toLocal(e);
      const state = pointerRef.current;
      state.x = state.px = p.x;
      state.y = state.py = p.y;
      state.vx = Math.sign(e.deltaX || e.deltaY) * Math.min(Math.abs(e.deltaX || e.deltaY) * 2, 1200);
      state.vy = 0;
      state.swirl = Math.min(1, state.swirl + 0.5);
    };

    window.addEventListener('pointerdown', onPointerDown, { passive: true });
    window.addEventListener('pointermove', onPointerMove, { passive: true });
    window.addEventListener('pointerup', onPointerUp, { passive: true });
    window.addEventListener('pointercancel', onPointerUp, { passive: true });
    window.addEventListener('wheel', onWheel, { passive: true });

    const animate = (timestamp: number) => {
      const deltaSeconds = lastTimestamp
        ? Math.min(Math.max((timestamp - lastTimestamp) / 1000, 0), 0.05)
        : 0.016;
      lastTimestamp = timestamp;

      ctx.clearRect(0, 0, displayWidth, displayHeight);

      const currentPhase = phaseRef.current;
      const currentColor = colorRef.current;
      const reducedMotion = isReducedMotion();

      if (currentColor !== cachedTargetHex) {
        cachedTargetHex = currentColor;
        const parsed = parseHexColor(currentColor);
        if (parsed) {
          cachedTargetRgb = parsed;
          colorConverged = false;
        } else {
          cachedFrameColor = currentColor;
          cachedBreathColor = currentColor;
          colorConverged = true;
        }
      }

      if (!colorConverged) {
        if (reducedMotion) {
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
        cachedBreathColor = computeBreathColor();
      }

      const activeMode = modeRef.current;
      if (prevPhaseRef.current !== BreathingPhase.Idle && currentPhase === BreathingPhase.Idle) {
        const list = particles.current;
        for (let i = 0; i < list.length; i++) {
          const p = list[i];
          p.x = Math.random() * displayWidth;
          p.y = Math.random() * displayHeight;
          p.vx = 0;
          p.vy = 0;
          p.heat = 0;
          p.alpha = Math.max(p.alpha, 0.35);
        }
      }
      prevPhaseRef.current = currentPhase;

      const breathing = currentPhase !== BreathingPhase.Idle && activeMode !== undefined;
      if (breathing || sessionMix > 0) {
        const mixStep = reducedMotion ? 1 : deltaSeconds / 0.8;
        sessionMix = clamp(sessionMix + (breathing ? mixStep : -mixStep), 0, 1);
      }
      if (activeMode !== undefined && sessionMix > 0) {
        simRef.current ??= createBreathSim(displayWidth, displayHeight);
        simRef.current.frame(ctx, {
          color: cachedBreathColor,
          width: displayWidth,
          height: displayHeight,
          centerX: orbHomeX,
          centerY: orbHomeY,
          // The guide ring sits 8% outside the orb.
          radius: orbRadius * 1.08,
          mode: activeMode,
          phase: currentPhase,
          volume: externalVolumeRef.current?.current ?? 0,
          dt: deltaSeconds,
          opacity: sessionMix,
          reducedMotion,
        });
        if (sessionMix === 1) {
          animationFrameId = requestAnimationFrame(animate);
          animFrameIdRef.current = animationFrameId;
          return;
        }
      }

      const currentMultiplier = speedMultiplierRef.current;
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
        // Idle: pure float — gentle random drift only.
        targetRadialSpeed = 0;
        targetDriftSpeed = 0.3 * SPEED_PER_SECOND;
      }

      targetRadialSpeed *= currentMultiplier;

      smoothedRadialSpeedRef.current += (targetRadialSpeed - smoothedRadialSpeedRef.current) * 0.05;
      smoothedDriftSpeedRef.current += (targetDriftSpeed - smoothedDriftSpeedRef.current) * 0.05;

      const spring = orbSpringRefRef.current?.current;
      const orb = {
        x: orbHomeX + (spring?.x ?? 0),
        y: orbHomeY + (spring?.y ?? 0),
        vx: spring?.vx ?? 0,
        vy: spring?.vy ?? 0,
      };

      const nowMs = Date.now();
      let ripple: { x: number; y: number; age: number } | null = null;
      const rippleReq = rippleRefRef.current;
      if (rippleReq?.current && !reducedMotion) {
        const age = (timestamp - rippleReq.current.t) / 1000;
        if (age < RIPPLE_LIFE) {
          ripple = { x: orb.x, y: orb.y, age };
        } else {
          rippleReq.current = null;
        }
      }

      const launchStage = nativeLaunchStageRef.current;
      const launchT0 = nativeLaunchT0Ref.current;
      const list = particles.current;
      let anyLaunchFading = false;

      for (let i = 0; i < list.length; i++) {
        const p = list[i];
        p.applyLaunchFade(launchStage, launchT0, nowMs, reducedMotion);
        if (p.launchFading) anyLaunchFading = true;
        p.update(smoothedRadialSpeedRef.current, smoothedDriftSpeedRef.current, deltaSeconds, displayWidth, displayHeight, orbHomeY, pointerRef.current, orb, reducedMotion);
        if (ripple) {
          const rx = p.x - ripple.x;
          const ry = p.y - ripple.y;
          const rd = Math.hypot(rx, ry);
          const ring = RIPPLE_R0 + RIPPLE_SPEED * ripple.age;
          const band = 1 - Math.min(Math.abs(rd - ring) / RIPPLE_BAND, 1);
          if (band > 0 && rd > 0.001) {
            const kick = RIPPLE_AMP * band * (1 - ripple.age / RIPPLE_LIFE);
            p.vx += (rx / rd) * kick * deltaSeconds;
            p.vy += (ry / rd) * kick * deltaSeconds;
            p.heat = Math.max(p.heat, band * 0.85);
          }
        }
        p.draw(ctx, cachedFrameColor, 1 - sessionMix);
      }

      ctx.globalAlpha = 1;

      const launchInProgress =
        launchStage === 'waiting' ||
        launchStage === 'entering' ||
        anyLaunchFading;

      if (
        !launchInProgress &&
        sessionMix === 0 &&
        phaseRef.current === BreathingPhase.Idle &&
        Date.now() - lastActivityTimeRef.current > 4000
      ) {
        idlePausedRef.current = true;
        return;
      }

      animationFrameId = requestAnimationFrame(animate);
      animFrameIdRef.current = animationFrameId;
    };

    animateRef.current = animate;
    animationFrameId = requestAnimationFrame(animate);
    animFrameIdRef.current = animationFrameId;

    return () => {
      themeObserver?.disconnect();
      clearTimeout(resizeTimeout);
      window.removeEventListener('resize', resize);
      window.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('pointercancel', onPointerUp);
      window.removeEventListener('wheel', onWheel);
      cancelAnimationFrame(animationFrameId);
      if (animFrameIdRef.current !== null && animFrameIdRef.current !== animationFrameId) {
        cancelAnimationFrame(animFrameIdRef.current);
      }
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      className="absolute top-0 left-0 w-full h-full pointer-events-none z-0 transition-opacity duration-1000 opacity-70"
      style={{ willChange: 'transform', touchAction: 'none' }}
    />
  );
});

ParticleBackground.displayName = 'ParticleBackground';

export default ParticleBackground;
