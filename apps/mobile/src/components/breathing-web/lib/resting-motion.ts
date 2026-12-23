import type { BreathMotes } from '@resonance/domain';

export interface Pointer {
  active: boolean;
  x: number;
  y: number;
  vx: number;
  vy: number;
  pressBurst: number;
  swirl: number;
}

export interface OrbMotion {
  x: number;
  y: number;
  vx: number;
  vy: number;
}

const FLOAT_REACH = 5;
const CALM_RATE = 3;
// Soft and just under critical damping, so motes trail the finger and drift back with a little life.
const SPRING_K = 10;
const SPRING_C = 5;
const TOUCH_RADIUS = 200;
const PRESS_PUSH = 1400;
/** Strong enough that, against the spring, a swipe carries motes as far as the first version did. */
const SWIRL_PEAK = 3400;
/** A moving finger also opens a path. Turning alone is hard to see in a field this dense. */
const PART_PUSH = 3200;
const FULL_SWIRL_SPEED = 1400;
const ORB_RADIUS = 175;
const ORB_WAKE = 0.85;
const ORB_RESIDUAL_SPEED = 45;
const ORB_RESIDUAL_WAKE = 0.48;
const RIPPLE_START = 30;
const RIPPLE_SPEED = 240;
const RIPPLE_BAND = 120;
const RIPPLE_PUSH = 1500;
/** Closest a displaced mote is drawn to the orb, in orb radii. The wobble reaches about 1.13. */
const ORB_CLEARANCE = 1.16;
/** Extra clearance, different for each mote, so a dragged orb parts them instead of sweeping up a ring. */
const ORB_SPREAD = 0.4;
export const RIPPLE_LIFE = 0.9;

/**
 * How the motes answer to touch, at rest and while breathing, plus a slow float between sessions.
 * Mirrored by modules/breathing-canvas/ios/RestingMotion.swift.
 *
 * It only displaces where a mote is drawn. The breath simulation keeps the real positions, so a
 * touch always flows back into the breath, and a session starts from the very motes that were waiting.
 */
export function createRestingMotion(motes: BreathMotes) {
  const { count } = motes;
  const turn = Float64Array.from({ length: count }, () => Math.random() * Math.PI * 2);
  const pace = Float64Array.from({ length: count }, () => 0.3 + 0.7 * Math.random());
  const spreadShare = Float64Array.from({ length: count }, () => Math.random());
  const offX = new Float64Array(count), offY = new Float64Array(count);
  const vx = new Float64Array(count), vy = new Float64Array(count);
  const drawnX = new Float64Array(count), drawnY = new Float64Array(count);
  let time = 0;
  /** 1 at rest, 0 while breathing. Scales the float only. */
  let calm = 1;
  let displaced = false;

  const push = (dt: number, pointer: Pointer, orb: OrbMotion, body: number, carried: number, rippleAge: number | null) => {
    const orbSpeed = Math.hypot(orb.vx, orb.vy);
    const pulling = pointer.active && Math.hypot(pointer.x - orb.x, pointer.y - orb.y) < ORB_RADIUS;
    const residual = !pointer.active && orbSpeed > ORB_RESIDUAL_SPEED;
    if (!displaced && !pointer.active && !residual && carried <= 0.5 && rippleAge === null) return;

    const wake = pulling ? ORB_WAKE : residual ? ORB_RESIDUAL_WAKE * Math.min(1, orbSpeed / 420) : 0;
    const stir = Math.min(Math.hypot(pointer.vx, pointer.vy) / FULL_SWIRL_SPEED, 1) * pointer.swirl;
    const press = PRESS_PUSH * pointer.pressBurst + PART_PUSH * stir;
    const swirl = SWIRL_PEAK * stir * (pointer.vx >= 0 ? 1 : -1);
    const solid = body * ORB_CLEARANCE;
    const spread = body * ORB_SPREAD * Math.min(1, carried / 40);
    displaced = false;
    for (let i = 0; i < count; i++) {
      const x = motes.x[i] + offX[i], y = motes.y[i] + offY[i];
      let ax = 0, ay = 0;
      if (pointer.active) {
        const dx = x - pointer.x, dy = y - pointer.y;
        const d = Math.hypot(dx, dy);
        if (d < TOUCH_RADIUS && d > 0.001) {
          const near = (1 - d / TOUCH_RADIUS) / d;
          ax += (dx * press - dy * swirl) * near;
          ay += (dy * press + dx * swirl) * near;
        }
      }
      const dx = x - orb.x, dy = y - orb.y;
      const d = Math.hypot(dx, dy);
      if (wake > 0 && d < ORB_RADIUS) {
        const near = wake * (1 - d / ORB_RADIUS);
        ax += orb.vx * near;
        ay += orb.vy * near;
      }
      if (rippleAge !== null && d > 0.001) {
        const band = 1 - Math.min(Math.abs(d - RIPPLE_START - RIPPLE_SPEED * rippleAge) / RIPPLE_BAND, 1);
        const kick = RIPPLE_PUSH * band * (1 - rippleAge / RIPPLE_LIFE) / d;
        ax += dx * kick;
        ay += dy * kick;
      }
      vx[i] += (ax - SPRING_K * offX[i] - SPRING_C * vx[i]) * dt;
      vy[i] += (ay - SPRING_K * offY[i] - SPRING_C * vy[i]) * dt;
      offX[i] += vx[i] * dt;
      offY[i] += vy[i] * dt;
      // Nothing is ever drawn under the orb, wherever it is dragged or however fast it swells.
      const ox = motes.x[i] + offX[i] - orb.x, oy = motes.y[i] + offY[i] - orb.y;
      const away = Math.hypot(ox, oy), stand = solid + spread * spreadShare[i];
      if (away < stand && away > 0.001) {
        const ux = ox / away, uy = oy / away;
        offX[i] += ux * (stand - away);
        offY[i] += uy * (stand - away);
        const inward = Math.min(0, vx[i] * ux + vy[i] * uy);
        vx[i] -= inward * ux;
        vy[i] -= inward * uy;
      }
      if (Math.abs(offX[i]) + Math.abs(offY[i]) > 0.05 || Math.abs(vx[i]) + Math.abs(vy[i]) > 0.5) displaced = true;
    }
    if (!displaced && !pointer.active && rippleAge === null) {
      for (const values of [offX, offY, vx, vy]) values.fill(0);
    }
  };

  return {
    /** Where each mote is drawn after the last `step`. */
    x: drawnX,
    y: drawnY,
    /** True until the motes have settled after a session or a touch. */
    isSettling: () => displaced || calm < 0.99,
    /** `body` is the orb's drawn radius, and `carried` how far it is from home. */
    step(resting: boolean, dt: number, pointer: Pointer, orb: OrbMotion, body: number, carried: number, rippleAge: number | null) {
      time += dt;
      calm += ((resting ? 1 : 0) - calm) * (1 - Math.exp(-dt * CALM_RATE));
      push(dt, pointer, orb, body, carried, rippleAge);
      const reach = FLOAT_REACH * calm;
      for (let i = 0; i < count; i++) {
        const angle = time * pace[i] + turn[i];
        drawnX[i] = motes.x[i] + offX[i] + reach * Math.sin(angle);
        drawnY[i] = motes.y[i] + offY[i] + reach * Math.cos(angle * 0.8 + turn[i]);
      }
    },
  };
}
