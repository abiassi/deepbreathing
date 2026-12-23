'use client';

import React, { useEffect, useRef, type RefObject } from 'react';
import { BREATH_DARK_LIFT, createBreathSim, type BreathSim } from '@resonance/domain';
import { createRestingMotion, RIPPLE_LIFE, type OrbMotion, type Pointer } from '../lib/resting-motion';
import { BreathingPhase, ModeName } from '../types';
import { LAUNCH_TIMING, scaleLaunchMs } from '../launch-choreography';

export type NativeLaunchStage = 'waiting' | 'entering' | 'settled';

interface ParticleProps {
  phase: BreathingPhase;
  color: string;
  mode: ModeName;
  volumeRef?: RefObject<number>;
  orbRef?: RefObject<HTMLDivElement | null>;
  orbSpringStateRef?: RefObject<OrbMotion>;
  rippleRef?: RefObject<{ t: number } | null>;
  nativeLaunchStage?: NativeLaunchStage;
  nativeLaunchT0?: number | null;
  reduceMotion?: boolean;
}

interface PointerState extends Pointer {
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

/** Shades used while motes fade in one by one. Afterwards the whole field shares one. */
const LAUNCH_SHADES = 16;
/** Time for motes to finish fading in when a touch cuts the launch short. */
const LAUNCH_LIFT_S = 0.35;
const IDLE_AFTER_MS = 4000;
const STIR_FADE = 5;

const ParticleBackground: React.FC<ParticleProps> = React.memo(({
  phase,
  color,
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
  const simRef = useRef<BreathSim | null>(null);
  const pointerRef = useRef<PointerState>({
    active: false,
    x: 0, y: 0,
    vx: 0, vy: 0,
    pressBurst: 0,
    swirl: 0,
    lastMoveTs: 0,
  });

  const phaseRef = useRef(phase);
  const colorRef = useRef(color);
  const modeRef = useRef(mode);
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
    // Only a still field pauses, so one that may move again has to be woken.
    if (stageChanged || (t0Changed && nativeLaunchStage === 'entering') || !reducedMotionRef.current) {
      lastActivityTimeRef.current = Date.now();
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
    orbRefRef.current = orbRef;
    rippleRefRef.current = rippleRef;

    // A stop counts as activity too: the field needs time to come to rest.
    lastActivityTimeRef.current = Date.now();
    if ((phase !== BreathingPhase.Idle || colorChanged) && idlePausedRef.current) {
      idlePausedRef.current = false;
      if (animateRef.current) {
        animFrameIdRef.current = requestAnimationFrame(animateRef.current);
      }
    }
  }, [phase, color, orbRef, rippleRef]);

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
    let resting: ReturnType<typeof createRestingMotion> | null = null;
    // Launch fade: each mote waits its own share of the jitter. Null once all of them are in.
    let launchJitter: Float64Array | null = null;
    let launchLift = 0;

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
      state.x = p.x;
      state.y = p.y;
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
      const dt = Math.max((e.timeStamp - state.lastMoveTs) / 1000, 0.001);
      state.lastMoveTs = e.timeStamp;
      state.vx = state.vx * 0.6 + (p.x - state.x) / dt * 0.4;
      state.vy = state.vy * 0.6 + (p.y - state.y) / dt * 0.4;
      state.x = p.x;
      state.y = p.y;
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
      state.x = p.x;
      state.y = p.y;
      state.vx = Math.sign(e.deltaX || e.deltaY) * Math.min(Math.abs(e.deltaX || e.deltaY) * 2, 1200);
      state.vy = 0;
      state.swirl = Math.min(1, state.swirl + 0.5);
    };

    window.addEventListener('pointerdown', onPointerDown, { passive: true });
    window.addEventListener('pointermove', onPointerMove, { passive: true });
    window.addEventListener('pointerup', onPointerUp, { passive: true });
    window.addEventListener('pointercancel', onPointerUp, { passive: true });
    window.addEventListener('wheel', onWheel, { passive: true });

    /** Draws every mote whose shade is `shade`, or all of them when it is undefined. */
    const fillMotes = (radius: ArrayLike<number>, x: ArrayLike<number>, y: ArrayLike<number>, shades?: Uint8Array, shade?: number) => {
      ctx.beginPath();
      for (let i = 0; i < radius.length; i++) {
        if (shades && shades[i] !== shade) continue;
        ctx.moveTo(x[i] + radius[i], y[i]);
        ctx.arc(x[i], y[i], radius[i], 0, Math.PI * 2);
      }
      ctx.fill();
    };

    /** How far each mote has faded in, in steps of `LAUNCH_SHADES`, or null once all of them are in. */
    const launchShades = (jitter: Float64Array, dt: number, reducedMotion: boolean) => {
      const stage = nativeLaunchStageRef.current;
      const t0 = nativeLaunchT0Ref.current;
      if (stage === undefined) return null;
      if (stage === 'settled') launchLift = Math.min(1, launchLift + dt / LAUNCH_LIFT_S);
      const elapsed = t0 === null || stage === 'waiting' ? 0 : Date.now() - t0;
      const delayMs = reducedMotion ? 0 : scaleLaunchMs(LAUNCH_TIMING.PARTICLE_BASE_DELAY_MS);
      const jitterMs = reducedMotion ? 0 : scaleLaunchMs(LAUNCH_TIMING.PARTICLE_JITTER_MS);
      const durationMs = Math.max(1, scaleLaunchMs(
        reducedMotion ? LAUNCH_TIMING.REDUCED_MOTION_FADE_MS : LAUNCH_TIMING.PARTICLE_FADE_DURATION_MS,
      ));
      if (launchLift >= 1 || elapsed > delayMs + jitterMs + durationMs) return null;
      return Uint8Array.from(jitter, (own) => {
        const shown = clamp((elapsed - delayMs - own * jitterMs) / durationMs, 0, 1);
        return Math.round((shown + (1 - shown) * launchLift) * LAUNCH_SHADES);
      });
    };

    const animate = (timestamp: number) => {
      const reducedMotion = isReducedMotion();
      const waiting = phaseRef.current === BreathingPhase.Idle
        && Date.now() - lastActivityTimeRef.current > IDLE_AFTER_MS
        && launchJitter === null && resting !== null && !resting.isSettling();
      // The slow float between sessions reads the same at half the frame rate.
      if (waiting && !reducedMotion && timestamp - lastTimestamp < 30) {
        animationFrameId = requestAnimationFrame(animate);
        animFrameIdRef.current = animationFrameId;
        return;
      }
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

      // One field from launch to finish. A session only changes the forces on the motes already there.
      if (!simRef.current) simRef.current = createBreathSim(displayWidth, displayHeight);
      const sim = simRef.current;
      const { motes } = sim;
      if (!resting) {
        resting = createRestingMotion(motes);
        launchJitter = Float64Array.from({ length: motes.count }, () => Math.random());
      }
      const volume = externalVolumeRef.current?.current ?? 0;
      const light = sim.advance({
        width: displayWidth,
        height: displayHeight,
        centerX: orbHomeX,
        centerY: orbHomeY,
        // The guide ring sits 8% outside the orb.
        radius: orbRadius * 1.08,
        mode: modeRef.current,
        phase: currentPhase,
        volume,
        dt: deltaSeconds,
        reducedMotion,
      });

      if (!reducedMotion) {
        const spring = orbSpringRefRef.current?.current;
        const ripple = rippleRefRef.current;
        let rippleAge = ripple?.current ? Math.max(0, (timestamp - ripple.current.t) / 1000) : null;
        if (ripple && rippleAge !== null && rippleAge >= RIPPLE_LIFE) {
          ripple.current = null;
          rippleAge = null;
        }
        // A finger that stops moving stops stirring.
        const stir = Math.exp(-deltaSeconds * STIR_FADE);
        pointerRef.current.vx *= stir;
        pointerRef.current.vy *= stir;
        resting.step(currentPhase === BreathingPhase.Idle, deltaSeconds, pointerRef.current, {
          x: orbHomeX + (spring?.x ?? 0),
          y: orbHomeY + (spring?.y ?? 0),
          vx: spring?.vx ?? 0,
          vy: spring?.vy ?? 0,
        }, orbRadius * (0.6 + 0.4 * volume), Math.hypot(spring?.x ?? 0, spring?.y ?? 0), rippleAge);
      }
      const x = reducedMotion ? motes.x : resting.x;
      const y = reducedMotion ? motes.y : resting.y;

      ctx.fillStyle = cachedBreathColor;
      const shades = launchJitter && launchShades(launchJitter, deltaSeconds, reducedMotion);
      if (shades) {
        for (let shade = 1; shade <= LAUNCH_SHADES; shade++) {
          ctx.globalAlpha = light * shade / LAUNCH_SHADES;
          fillMotes(motes.radius, x, y, shades, shade);
        }
      } else {
        launchJitter = null;
        ctx.globalAlpha = light;
        fillMotes(motes.radius, x, y);
      }
      ctx.globalAlpha = 1;

      // With reduced motion the field is still, so a waiting screen needs no frames at all.
      if (waiting && reducedMotion) {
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
