import { ModeName } from './modes';
import { BreathingPhase } from './pacing';

/**
 * Force recipe for one breathing mode. Speeds are in orb radii per second.
 * A mode never prescribes positions, only what the breath does to the air.
 */
export interface BreathRecipe {
  /** Inward draw on the inhale. */
  pull: number;
  /** Outward release on the exhale. */
  push: number;
  /** Swirl around the orb in each phase. */
  spinIn: number;
  spinHold: number;
  spinOut: number;
  /** Vertical drift, positive is down. */
  liftIn: number;
  liftOut: number;
  /** Horizontal swell. */
  tide: number;
  /** 0 releases in every direction, 1 is a narrow stream. */
  jet: number;
  /** 1 alternates the side the air enters and leaves, 0 uses every side. */
  sided: number;
  /** Closest the full halo comes to the orb's centre, in orb radii. Small screens narrow it. */
  gap: number;
  /** How far past the screen edge a mote may rest, in orb radii. */
  reach: number;
  /** Response rate to a phase change, per second. */
  attack: number;
}

const base: BreathRecipe = {
  pull: 0.75, push: 0.8, spinIn: 0, spinHold: 0, spinOut: 0,
  liftIn: 0, liftOut: 0, tide: 0, jet: 0, sided: 0, gap: 1.2, reach: 0.3, attack: 3,
};

export const BREATH_RECIPES: Record<ModeName, BreathRecipe> = {
  [ModeName.Box]: { ...base, gap: 1.2, reach: 0.3, attack: 4 },
  [ModeName.Sigh]: { ...base, gap: 1.12, reach: 0.35, pull: 0.85, push: 0.95, spinIn: 0.15, spinHold: 0, spinOut: 0 },
  [ModeName.Coherent]: { ...base, gap: 1.32, reach: 0.25, pull: 0.5, push: 0.5, spinIn: 0.4, spinHold: 0, spinOut: -0.4, attack: 1.6 },
  [ModeName.Ujjayi]: { ...base, gap: 1.36, reach: 0.3, pull: 0.45, push: 0.42, tide: 0.6, attack: 1.8 },
  [ModeName.Relax]: { ...base, gap: 1.5, reach: 0.3, pull: 0.55, push: 0.42, liftIn: -0.05, liftOut: 0.38, attack: 2 },
  [ModeName.Belly]: { ...base, gap: 1.3, reach: 0.25, pull: 0.55, push: 0.4, liftIn: -0.4, liftOut: 0.28, attack: 2 },
  [ModeName.PursedLip]: { ...base, gap: 1.14, reach: 0.4, pull: 0.65, push: 1.25, jet: 1 },
  [ModeName.WimHof]: { ...base, gap: 1.1, reach: 0.4, pull: 1.15, push: 1.1, liftIn: -0.25, liftOut: -0.55, attack: 7 },
  [ModeName.Tummo]: { ...base, gap: 1.24, reach: 0.35, pull: 0.85, push: 0.7, spinIn: 0.5, spinHold: 0.5, spinOut: 0.3, liftIn: -0.35, liftOut: -0.6, attack: 4 },
  [ModeName.BreathOfFire]: { ...base, gap: 1.1, reach: 0.3, pull: 1.0, push: 1.9, liftIn: -0.3, liftOut: -0.55, attack: 16 },
  [ModeName.NadiShodhana]: { ...base, gap: 1.26, reach: 0.35, pull: 0.65, push: 0.7, sided: 1 },
  [ModeName.Buteyko]: { ...base, gap: 1.65, reach: 0.12, pull: 0.32, push: 0.26, attack: 2 },
};

/** How far a dark theme lightens the mode colour towards white. */
export const BREATH_DARK_LIFT = 0.24;
const OPACITY = 0.8;
const SIZE = 1.9;
/** 0 would draw and release along straight rays, higher values bend and stagger each path. */
const LOOSE = 0.5;
const TAU = Math.PI * 2;

export interface BreathSimFrame {
  color: string;
  width: number;
  height: number;
  centerX: number;
  centerY: number;
  /** Radius of the guide ring around the orb. */
  radius: number;
  mode: ModeName;
  phase: BreathingPhase;
  /** Orb fullness, 0 to 1. */
  volume: number;
  dt: number;
  reducedMotion?: boolean;
}

/** The live state of every mote. Read only: the simulation owns it. */
export interface BreathMotes {
  readonly count: number;
  readonly x: Readonly<ArrayLike<number>>;
  readonly y: Readonly<ArrayLike<number>>;
  readonly radius: Readonly<ArrayLike<number>>;
}

export interface BreathSim {
  readonly motes: BreathMotes;
  /** Moves the motes on by one frame without drawing, and returns the opacity they all share. */
  advance(params: Omit<BreathSimFrame, 'color'>): number;
  frame(ctx: CanvasRenderingContext2D, params: BreathSimFrame): void;
}

const clamp = (n: number, lo: number, hi: number) => (n < lo ? lo : n > hi ? hi : n);

function createNoise(): (x: number, y: number, z: number) => number {
  const perm = new Uint8Array(512);
  for (let i = 0; i < 256; i++) perm[i] = i;
  for (let i = 255; i > 0; i--) {
    const j = (Math.random() * (i + 1)) | 0;
    const swap = perm[i];
    perm[i] = perm[j];
    perm[j] = swap;
  }
  perm.copyWithin(256, 0, 256);
  const fade = (t: number) => t * t * t * (t * (t * 6 - 15) + 10);
  const grad = (hash: number, x: number, y: number, z: number) => {
    const h = hash & 15;
    const u = h < 8 ? x : y;
    const v = h < 4 ? y : h === 12 || h === 14 ? x : z;
    return ((h & 1) === 0 ? u : -u) + ((h & 2) === 0 ? v : -v);
  };
  return (x, y, z) => {
    const fx = Math.floor(x), fy = Math.floor(y), fz = Math.floor(z);
    const X = fx & 255, Y = fy & 255, Z = fz & 255;
    x -= fx; y -= fy; z -= fz;
    const u = fade(x), v = fade(y), w = fade(z);
    const A = perm[X] + Y, B = perm[X + 1] + Y;
    const AA = perm[A] + Z, AB = perm[A + 1] + Z, BA = perm[B] + Z, BB = perm[B + 1] + Z;
    const a0 = grad(perm[AA], x, y, z), a1 = grad(perm[BA], x - 1, y, z);
    const b0 = grad(perm[AB], x, y - 1, z), b1 = grad(perm[BB], x - 1, y - 1, z);
    const c0 = grad(perm[AA + 1], x, y, z - 1), c1 = grad(perm[BA + 1], x - 1, y, z - 1);
    const d0 = grad(perm[AB + 1], x, y - 1, z - 1), d1 = grad(perm[BB + 1], x - 1, y - 1, z - 1);
    const p = a0 + u * (a1 - a0), q = b0 + u * (b1 - b0);
    const r = c0 + u * (c1 - c0), s = d0 + u * (d1 - d0);
    const front = p + v * (q - p), back = r + v * (s - r);
    return front + w * (back - front);
  };
}

/**
 * Motes the breath draws in and pushes out. Every mote stays for the whole session,
 * so any one can be followed from the first breath to the last.
 */
export function createBreathSim(width: number, height: number, { resizable = false } = {}): BreathSim {
  const maxCount = 3900;
  const countFor = (w: number, h: number) => Math.round(clamp(1.5 * (w * h / 400), 1425, maxCount));
  // Reserve the web field's maximum once so a resize never replaces live motion buffers.
  let count = resizable ? maxCount : countFor(width, height);
  const noise = createNoise();
  const x = new Float32Array(count), y = new Float32Array(count);
  const vx = new Float32Array(count), vy = new Float32Array(count);
  const size = new Float32Array(count), own = new Float32Array(count), pace = new Float32Array(count), lot = new Float32Array(count);
  const response = new Float32Array(count), bond = new Float32Array(count);
  const halo = new Float32Array(count);
  // Precomputed per-mote invariants (Float64 preserves bit-exact motion parity).
  const dotRadius = new Float64Array(count);
  const gustOffX = new Float64Array(count), gustOffY = new Float64Array(count);
  const haloNorm = new Float64Array(count);
  const drawnScale = new Float64Array(count);
  const bendPace = new Float64Array(count);
  const shelterBase = new Float64Array(count);
  const floatScale = new Float64Array(count);
  const staggerArr = new Float64Array(count);
  const swellScale = new Float64Array(count);
  const berthFrac = new Float64Array(count);
  const backScale = new Float64Array(count);
  const marginScale = new Float64Array(count);
  // Where a mote rests, as a fraction of the screen.
  const homeX = new Float32Array(count), homeY = new Float32Array(count);
  const seat = new Float32Array(count);
  // Pre-allocated scratch buffers for zero-GC phase transitions.
  const rankIdxA = new Uint16Array(count);
  const rankIdxB = new Uint16Array(count);
  const rankAngle = new Float64Array(count);
  const rankFar = new Float64Array(count);
  const tmpHomeX = new Float32Array(count);
  const tmpHomeY = new Float32Array(count);
  const sortStack = new Int32Array(64);
  let homesFor: ModeName | null = null;

  for (let i = 0; i < count; i++) {
    const kind = Math.random();
    const r = Math.random();
    // Mostly fine grains, some medium, a few large, relative to the average.
    size[i] = kind < 0.7 ? 0.6 + 0.6 * r : kind < 0.95 ? 1.2 + 1 * r : 2.4 + 1.9 * r;
    own[i] = Math.random() * TAU;
    pace[i] = 0.4 + 1.1 * Math.random();
    lot[i] = Math.random();
    response[i] = 1.4 + 4.5 * Math.random();
    bond[i] = Math.random() < 0.36 ? 0.12 + 0.25 * Math.random() : 0.65 + 0.5 * Math.random();
    halo[i] = 1.06 + 0.95 * Math.pow(Math.random(), 1.8);

    dotRadius[i] = Math.max(1, SIZE * (1 + (size[i] / 1.15 - 1) * 0.2));
    const cosO = Math.cos(own[i]), sinO = Math.sin(own[i]);
    gustOffX[i] = LOOSE * 0.7 * cosO;
    gustOffY[i] = LOOSE * 0.7 * sinO;
    haloNorm[i] = (halo[i] - 1.06) / 0.95;
    drawnScale[i] = 1 + LOOSE * 0.9 * (pace[i] - 0.95);
    bendPace[i] = 0.7 * pace[i];
    shelterBase[i] = 2.6 + LOOSE * 5 * (lot[i] - 0.5);
    floatScale[i] = (0.5 + 0.5 * bond[i]) * (1 + LOOSE * 1.6 * (lot[i] - 0.5));
    staggerArr[i] = LOOSE * 1.3 * sinO;
    swellScale[i] = 1 + LOOSE * (pace[i] - 0.95);
    berthFrac[i] = 0.05 + 0.9 * own[i] / TAU;
    backScale[i] = 0.45 + 1.1 * lot[i];
    marginScale[i] = 0.8 + 0.4 * lot[i];
  }

  count = countFor(width, height);
  let started = false;
  let hasBreathed = false;
  let centerY = 0;
  let scatterWidth = width, scatterHeight = height;
  let time = Math.random() * 100;
  let sway = Math.random() * 20;
  let lastPhase = BreathingPhase.Idle;
  let direction = 1, directionTarget = 1;
  let breath = Math.random() * 50;
  let plume = 0;
  let side = 1;
  let strength = 1;
  let inhale = 0, sip = 0, hold = 0, exhale = 0, rest = 1;

  const scatter = (i: number, w: number, h: number, cx: number, cy: number, keepOut: number) => {
    for (let tries = 0; tries < 6; tries++) {
      x[i] = (Math.random() * 1.1 - 0.05) * w;
      y[i] = (Math.random() * 1.1 - 0.05) * h;
      if (Math.hypot(x[i] - cx, y[i] - cy) > keepOut) break;
    }
    homeX[i] = x[i] / w; homeY[i] = y[i] / h;
    seat[i] = Math.atan2(y[i] - cy, x[i] - cx);
  };

  /** Homes stay clear of the resting orb and at most a margin past the screen edge. */
  const settleHome = (i: number, px: number, py: number, w: number, h: number, cx: number, cy: number, clear: number, margin: number) => {
    const dx = px - cx, dy = py - cy;
    const d = Math.hypot(dx, dy) || 1;
    const out = Math.max(1, clear * (1 + 0.7 * Math.random()) / d);
    const reflect = (v: number, size: number) =>
      clamp(v < -margin ? -2 * margin - v : v > size + margin ? 2 * (size + margin) - v : v, -margin, size + margin);
    homeX[i] = reflect(cx + dx * out, w) / w;
    homeY[i] = reflect(cy + dy * out, h) / h;
  };

  const sortIndicesByKey = (idx: Uint16Array, key: Float64Array, n: number) => {
    let top = 0;
    sortStack[top++] = 0;
    sortStack[top++] = n - 1;
    while (top > 0) {
      const hi = sortStack[--top];
      const lo = sortStack[--top];
      if (hi - lo <= 16) {
        for (let i = lo + 1; i <= hi; i++) {
          const v = idx[i];
          const kv = key[v];
          let j = i - 1;
          while (j >= lo && key[idx[j]] > kv) {
            idx[j + 1] = idx[j];
            j--;
          }
          idx[j + 1] = v;
        }
        continue;
      }
      const mid = (lo + hi) >> 1;
      // Median-of-three pivot
      let a = idx[lo], b = idx[mid], c = idx[hi];
      if (key[b] < key[a]) { const t = a; a = b; b = t; }
      if (key[c] < key[a]) { const t = a; a = c; c = t; }
      if (key[c] < key[b]) { const t = b; b = c; c = t; }
      const pivot = key[b];
      let i = lo, j = hi;
      while (i <= j) {
        while (key[idx[i]] < pivot) i++;
        while (key[idx[j]] > pivot) j--;
        if (i <= j) {
          const t = idx[i]; idx[i] = idx[j]; idx[j] = t;
          i++; j--;
        }
      }
      if (j - lo > hi - i) {
        if (lo < j) { sortStack[top++] = lo; sortStack[top++] = j; }
        if (i < hi) { sortStack[top++] = i; sortStack[top++] = hi; }
      } else {
        if (i < hi) { sortStack[top++] = i; sortStack[top++] = hi; }
        if (lo < j) { sortStack[top++] = lo; sortStack[top++] = j; }
      }
    }
  };

  /** Orders motes around the orb, cut opposite `facing` so both sides travel towards it without crossing. */
  const rankAround = (
    out: Uint16Array,
    facing: number,
    cx: number,
    cy: number,
    xs: Float32Array,
    ys: Float32Array,
    scaleX: number,
    scaleY: number,
  ) => {
    const invTau = 1 / TAU;
    for (let i = 0; i < count; i++) {
      out[i] = i;
      const dx = xs[i] * scaleX - cx;
      const dy = ys[i] * scaleY - cy;
      const angle = Math.atan2(dy, dx) - facing;
      rankAngle[i] = angle - TAU * Math.round(angle * invTau);
      rankFar[i] = dx * dx + dy * dy;
    }
    sortIndicesByKey(out, rankAngle, count);
    for (let k = 0; k < count; k += 40) {
      const end = k + 40 < count ? k + 40 : count;
      for (let i = k + 1; i < end; i++) {
        const v = out[i];
        const kv = rankFar[v];
        let j = i - 1;
        while (j >= k && rankFar[out[j]] > kv) {
          out[j + 1] = out[j];
          j--;
        }
        out[j + 1] = v;
      }
    }
    return out;
  };

  /** Hands each mote a resting place straight outward from where it is, so an exhale never criss-crosses. */
  const shareHomes = (w: number, h: number, cx: number, cy: number, facing: number) => {
    rankAround(rankIdxA, facing, cx, cy, x, y, 1, 1);
    rankAround(rankIdxB, facing, cx, cy, homeX, homeY, w, h);
    for (let k = 0; k < count; k++) {
      const src = rankIdxB[k];
      tmpHomeX[k] = homeX[src];
      tmpHomeY[k] = homeY[src];
    }
    for (let k = 0; k < count; k++) {
      const dst = rankIdxA[k];
      homeX[dst] = tmpHomeX[k];
      homeY[dst] = tmpHomeY[k];
    }
  };

  /** Chooses where this exhale leaves the motes. */
  const chooseHomes = (w: number, h: number, cx: number, cy: number, R: number, aim: number, recipe: BreathRecipe) => {
    const margin = recipe.reach * R;
    for (let i = 0; i < count; i++) {
      let px = Math.random() * (w + 2 * margin) - margin, py = Math.random() * (h + 2 * margin) - margin;
      if (recipe.jet && Math.random() < 0.6) {
        const angle = aim + (Math.random() + Math.random() + Math.random() - 1.5) * 0.6;
        const ux = Math.cos(angle), uy = Math.sin(angle);
        const edge = Math.min((ux > 0 ? w - cx : cx) / Math.abs(ux || 1e-6), (uy > 0 ? h - cy : cy) / Math.abs(uy || 1e-6));
        const far = 1.1 * R + (edge + margin - 1.1 * R) * Math.pow(Math.random(), 0.6);
        px = cx + ux * far; py = cy + uy * far;
      } else if (recipe.sided && Math.random() < 0.6) {
        px = cx + side * Math.abs(px - cx);
      } else if (!recipe.jet && !recipe.sided && homesFor !== null) {
        // Rest somewhere near the last place, so breaths are related but never repeat.
        const a = Math.random() * TAU, far = R * 0.7 * Math.random();
        px = homeX[i] * w + Math.cos(a) * far; py = homeY[i] * h + Math.sin(a) * far;
      }
      settleHome(i, px, py, w, h, cx, cy, R * 0.8, margin);
    }
  };

  const newBreath = () => {
    breath += 3 + Math.random() * 9;
    directionTarget = Math.random() < 0.5 ? -1 : 1;
    plume = Math.random() * TAU;
    side = -side;
    strength = 0.85 + 0.35 * Math.random();
  };

  const step = (p: Omit<BreathSimFrame, 'color'>, surface: number, recipe: BreathRecipe) => {
    const { width: w, height: h, centerX: cx, centerY: cy, radius: R, dt, phase } = p;
    const facing = () => recipe.sided ? (side > 0 ? 0 : Math.PI) : (w < h ? Math.PI / 2 : -Math.PI / 7) + 0.4 * Math.sin(plume);
    if (phase !== lastPhase) {
      if (phase === BreathingPhase.Inhale) {
        // Air drawn from one side wraps round the orb, so every mote gets a seat on the halo.
        if (recipe.jet || recipe.sided) {
          const from = facing();
          rankAround(rankIdxA, from, cx, cy, x, y, 1, 1);
          for (let k = 0; k < count; k++) {
            seat[rankIdxA[k]] = from - Math.PI + TAU * (k / count + 0.12 * (Math.random() - 0.5));
          }
        }
        newBreath();
      }
      if (phase === BreathingPhase.Exhale) {
        if (homesFor !== p.mode) homesFor = null;
        chooseHomes(w, h, cx, cy, R, facing(), recipe);
        homesFor = p.mode;
        shareHomes(w, h, cx, cy, facing());
      }
      lastPhase = phase;
    }
    time += dt;
    const ease = 1 - Math.exp(-dt * recipe.attack);
    const toward = (value: number, on: boolean) => value + ((on ? 1 : 0) - value) * ease;
    inhale = toward(inhale, phase === BreathingPhase.Inhale || phase === BreathingPhase.Inhale2);
    sip = toward(sip, phase === BreathingPhase.Inhale2);
    hold = toward(hold, phase === BreathingPhase.HoldIn);
    exhale = toward(exhale, phase === BreathingPhase.Exhale);
    rest = toward(rest, phase === BreathingPhase.HoldOut || phase === BreathingPhase.Idle);
    direction += (directionTarget - direction) * (1 - Math.exp(-dt * 1.2));

    const { spinIn, spinHold, spinOut } = recipe;
    const draw = R * recipe.pull * inhale * strength * (1 + 1.5 * sip);
    // A real breath leaves fast and thins out as the lungs empty.
    const blow = R * recipe.push * exhale * strength * (0.45 + 0.85 * p.volume);
    const gravity = R * (recipe.liftIn * inhale + recipe.liftOut * exhale);
    const tide = R * recipe.tide;
    const swell = tide * Math.sin(time * 0.5) * 0.35 + tide * (exhale - inhale) * 0.5;
    sway += dt * 0.11;
    const aim = facing();
    // A small screen has less room round the orb, so every mode's gap shrinks in proportion.
    const roomy = clamp((Math.min(cx, cy, h - cy) / R - 1.08) / 0.8, 0.3, 1);
    const inner = (1.08 + Math.max(0.01, recipe.gap - 1.08) * roomy) * R;
    const margin = recipe.reach * R;

    const invR = 1 / R;
    const inv06R = 1 / (0.6 * R);
    const inv07R = 1 / (R * 0.7);
    const inv08R = 1 / (R * 0.8);
    const invInner = 1 / inner;
    const invTau = 1 / TAU;
    const wMinusCx = w - cx;
    const hMinusCy = h - cy;
    const minEdgeCap = inner + 0.96 * R;
    const halfMargin = margin * 0.5;
    const quarterR = 0.25 * R;
    const sway14 = sway * 1.4;
    const sway15 = sway * 1.5;
    const breath60 = breath + 60;
    const looseInvR = LOOSE * invR;
    const dxNoiseScale = 0.7 * invR;
    const holdForce = hold > 0.01 ? hold * R * 0.6 : 0;
    const spinBase = direction * R * (inhale * spinIn * (1 + sip) + hold * spinHold + exhale * spinOut);
    const hasGravity = gravity !== 0;
    const gravityPos = gravity > 0;
    const absGravity12 = 1.2 * Math.abs(gravity);
    const blow15 = blow * 1.5;
    const exhale15 = 1.5 * exhale;
    const hasSwell = swell !== 0;
    const time035 = time * 0.35;
    const time08 = time * 0.8;
    const hasJetOrSided = !!(recipe.jet || recipe.sided);
    const isSided = !!recipe.sided;
    const slideCoeff = R * 1.3 * (inhale + hold);
    const eager = Math.max(1, recipe.attack / 4);
    const eagerInhale = inhale * eager;
    const skinBase = surface * (inner * invR * 1.08);
    const skinLot = surface * 0.35 * roomy;
    const liftMin = surface * 1.16;
    const negDtRespMul = -dt * (recipe.attack > 6 ? 2 : 1);

    for (let i = 0; i < count; i++) {
      const px = x[i], py = y[i];
      const dx = px - cx, dy = py - cy;
      const d = Math.sqrt(dx * dx + dy * dy) || 1;
      const invD = 1 / d;
      const ux = dx * invD, uy = dy * invD;
      const dOverR = d * invR;
      const near = R * invD < 1.6 ? R * invD : 1.6;
      const b = bond[i];
      let tx = 0, ty = 0;
      // Breath arrives in uneven streams, in different places each time.
      const gustRaw = 0.75 + 1.9 * noise(
        ux * 1.5 + breath + gustOffX[i],
        uy * 1.5 + gustOffY[i],
        sway14 + looseInvR * d,
      );
      const gust = gustRaw < 0.12 ? 0.12 : gustRaw > 1.9 ? 1.9 : gustRaw;
      let radial = -draw * gust * (0.4 + 0.85 * near);
      if (isSided) {
        const face = side > 0 ? ux : -ux;
        const sf = 0.5 - 0.8 * face;
        radial *= 0.25 + 1.2 * (sf < 0 ? 0 : sf > 1 ? 1 : sf);
      }
      // The halo narrows where the screen is too small for it.
      const absUx = ux < 0 ? -ux : ux;
      const absUy = uy < 0 ? -uy : uy;
      const ex = (ux > 0 ? wMinusCx : cx) / (absUx || 1e-6);
      const ey = (uy > 0 ? hMinusCy : cy) / (absUy || 1e-6);
      const edge = ex < ey ? ex : ey;
      const edgePlusHalf = edge + halfMargin;
      const span = (edgePlusHalf < minEdgeCap ? edgePlusHalf : minEdgeCap) - inner;
      const gather = inner + (span > quarterR ? span : quarterR) * haloNorm[i];
      // Drawn up to the orb but never into it, then let go towards its own resting place.
      const radClamp = (d - gather) * inv06R;
      radial *= radClamp < 0 ? 0 : radClamp > 1 ? 1 : radClamp;
      let gapX = homeX[i] * w - px;
      let gapY = homeY[i] * h - py;
      const gap = Math.sqrt(gapX * gapX + gapY * gapY) || 1;
      const hA = blow15 * gust + absGravity12;
      const hB = gap * exhale15;
      const homeward = (hA < hB ? hA : hB) / gap;
      // A home behind the orb is reached by going round it.
      const inward = -(gapX * ux + gapY * uy);
      if (inward > 0) {
        const tRaw = 2.2 - d * invInner;
        const turn = inward * (tRaw < 0 ? 0 : tRaw > 1 ? 1 : tRaw);
        const way = ux * gapY - uy * gapX < 0 ? -1 : 1;
        gapX += turn * (ux - way * uy);
        gapY += turn * (uy + way * ux);
      }
      // Neighbours curve together, each mote veers a little on its own, and none keeps the same pace.
      let drawn = radial * drawnScale[i];
      if (holdForce > 0) {
        const hc = (gather - d) * inv07R;
        drawn += holdForce * (hc < -1 ? -1 : hc > 1 ? 1 : hc);
      }
      const bendScaleRaw = (d - surface) * inv08R;
      const bend = LOOSE * (bendScaleRaw < 0.2 ? 0.2 : bendScaleRaw > 1 ? 1 : bendScaleRaw) * (
        2.2 * noise(dx * dxNoiseScale + breath60, dy * dxNoiseScale, sway15)
        + 0.75 * Math.sin(time * bendPace[i] + own[i]));
      const bendX = Math.cos(bend), bendY = Math.sin(bend);
      const veer = drawn * bendY;
      radial = drawn * bendX;
      const spin = spinBase * near;
      let floatVal = 0;
      if (hasGravity) {
        const s1Raw = (gravityPos ? -uy : uy) * 2;
        const s2Raw = shelterBase[i] - dOverR;
        const shelter = 1 - (s1Raw < 0 ? 0 : s1Raw > 1 ? 1 : s1Raw) * (s2Raw < 0 ? 0 : s2Raw > 1 ? 1 : s2Raw);
        const fInRaw = (gravityPos ? uy : -uy) * 2 + 0.5;
        floatVal = gravity * floatScale[i] * shelter * (1 - 0.85 * inhale * (fInRaw < 0 ? 0 : fInRaw > 1 ? 1 : fInRaw));
      }
      tx += b * (radial * ux - (spin + veer) * uy);
      ty += b * (radial * uy + (spin + veer) * ux) + floatVal;
      if (hasSwell) {
        const stag = staggerArr[i];
        const swellOwn = swell * swellScale[i];
        tx += swellOwn * Math.sin(dy * invR * 1.6 + time035 + stag);
        ty += swellOwn * 0.35 * Math.cos(dx * invR * 1.9 - time08 + stag);
      }

      if (hasJetOrSided) {
        const off = seat[i] - Math.atan2(uy, ux);
        const s1 = 2.6 - dOverR;
        const s2 = off - TAU * Math.round(off * invTau);
        const slide = slideCoeff * (s1 < 0 ? 0 : s1 > 1 ? 1 : s1) * (s2 < -1 ? -1 : s2 > 1 ? 1 : s2);
        tx -= slide * uy;
        ty += slide * ux;
      }
      // Lift and swell let go near the edge on the inhale, each mote at its own distance so none line up there.
      const berth = R * berthFrac[i];
      const invBerth = 1 / berth;
      const roomX = tx > 0 ? w - px : px, roomY = ty > 0 ? h - py : py;
      const rx = 1 - roomX * invBerth;
      const ry = 1 - roomY * invBerth;
      tx *= 1 - inhale * (rx < 0 ? 0 : rx > 1 ? 1 : rx);
      ty *= 1 - inhale * (ry < 0 ? 0 : ry > 1 ? 1 : ry);
      // Past the edge, the inhale always brings a mote back and nothing drifts away for good.
      const inset = berth * 0.5;
      const outX = px < inset ? px - inset : px > w - inset ? px - w + inset : 0;
      const outY = py < inset ? py - inset : py > h - inset ? py - h + inset : 0;
      if (outX || outY) {
        const far = Math.sqrt(outX * outX + outY * outY);
        const fi = far / inset;
        const over = far - inset - margin * marginScale[i];
        const back = (eagerInhale * (far * 1.6 + quarterR * (fi < 0 ? 0 : fi > 1 ? 1 : fi)) * backScale[i]
          + (over > 0 ? 6 * over : 0)) / far;
        tx -= outX * back;
        ty -= outY * back;
      }

      // Motes each stand off by their own distance, so the swelling orb never sweeps them into a ring.
      const skin = skinBase + skinLot * lot[i];
      if (d < skin) {
        const out = (skin - d) * 5;
        tx += ux * out;
        ty += uy * out;
      }

      if (homeward > 0) {
        tx += homeward * (gapX * bendX - gapY * bendY);
        ty += homeward * (gapY * bendX + gapX * bendY);
      }

      const follow = 1 - Math.exp(negDtRespMul * response[i]);
      vx[i] += (tx - vx[i]) * follow;
      vy[i] += (ty - vy[i]) * follow;
      x[i] = px + vx[i] * dt;
      y[i] = py + vy[i] * dt;
      const ox = x[i] - cx, oy = y[i] - cy;
      // The orb's wobble bulges about 13% past its radius and would cover anything closer.
      const od = Math.sqrt(ox * ox + oy * oy) || 1;
      if (liftMin > od) {
        const lift = liftMin / od;
        x[i] = cx + ox * lift;
        y[i] = cy + oy * lift;
      }
    }
  };

  const advance = (params: Omit<BreathSimFrame, 'color'>) => {
    const surface = params.radius / 1.08 * (0.6 + 0.4 * clamp(params.volume, 0, 1));
    const { width: w, height: h, centerY: cy } = params;
    if (!started || (resizable && (width !== w || height !== h || centerY !== cy))) {
      const previousCount = started ? count : 0;
      if (resizable) count = countFor(w, h);
      // A large change stretches the initial empty circle into an ellipse. Only
      // re-scatter before the first breath, and ignore small browser bar changes.
      const scatterAll = !started || (!hasBreathed &&
        (Math.abs(w / scatterWidth - 1) > 0.15 || Math.abs(h / scatterHeight - 1) > 0.15));
      if (scatterAll) {
        scatterWidth = w;
        scatterHeight = h;
      }
      const retained = scatterAll ? 0 : Math.min(previousCount, count);
      // Anchor both edges and the off-centre orb. Homes are already normalized.
      for (let i = 0; i < retained; i++) {
        x[i] *= w / width;
        y[i] = y[i] < centerY
          ? y[i] * cy / Math.max(1, centerY)
          : cy + (y[i] - centerY) * (h - cy) / Math.max(1, height - centerY);
      }
      for (let i = retained; i < count; i++) {
        scatter(i, w, h, params.centerX, cy, params.radius * 0.7);
        vx[i] = vy[i] = 0;
      }
      width = w;
      height = h;
      centerY = cy;
      started = true;
    }
    if (params.phase !== BreathingPhase.Idle) hasBreathed = true;
    if (!params.reducedMotion) step(params, surface, BREATH_RECIPES[params.mode]);
    // The breath brightens or dims the whole field together, never single motes.
    return OPACITY * (params.reducedMotion ? 0.95 : 1 + 0.1 * sip - 0.12 * rest);
  };

  return {
    motes: { get count() { return count; }, x, y, radius: dotRadius },
    advance,
    frame(ctx, params) {
      ctx.globalAlpha = advance(params);
      ctx.fillStyle = params.color;
      ctx.beginPath();
      for (let i = 0; i < count; i++) {
        const radius = dotRadius[i];
        ctx.moveTo(x[i] + radius, y[i]);
        ctx.arc(x[i], y[i], radius, 0, TAU);
      }
      ctx.fill();
      ctx.globalAlpha = 1;
    },
  };
}
