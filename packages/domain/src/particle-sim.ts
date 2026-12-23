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
  /** Fades the whole field, 0 to 1. */
  opacity?: number;
  reducedMotion?: boolean;
}

export interface BreathSim {
  frame(ctx: CanvasRenderingContext2D, params: BreathSimFrame): void;
}

const HPI = Math.PI / 2;
const ITAU = 1 / TAU;
const sinS = (x: number) => {
  const q = x * x;
  return x * (1 + q * (-0.16666666666666666 + q * (0.008333333333333333 + q * (-0.0001984126984126984 + q * (2.7557319223985893e-6 + q * (-2.505210838544172e-8 + q * (1.6059043836821613e-10 + q * (-7.647163731819816e-13 + q * 2.8114572543455206e-15))))))));
};
const cosS = (x: number) => {
  const q = x * x;
  return 1 + q * (-0.5 + q * (0.041666666666666664 + q * (-0.001388888888888889 + q * (2.48015873015873e-5 + q * (-2.755731922398589e-7 + q * (2.08767569878681e-9 + q * (-1.1470745597729725e-11 + q * (4.779477332387385e-14 + q * -1.5619206968586225e-16))))))));
};
const fsin = (a: number) => {
  let r = a - TAU * Math.floor(a * ITAU + 0.5);
  if (r > HPI) r = Math.PI - r;
  else if (r < -HPI) r = -Math.PI - r;
  return sinS(r);
};
const follow1 = (u: number) =>
  u * (1 + u * (-0.5 + u * (0.16666666666666666 + u * (-0.041666666666666664 + u * (0.008333333333333333 + u * (-0.001388888888888889 + u * (0.0001984126984126984 + u * (-2.48015873015873e-5 + u * (2.7557319223985893e-6 + u * -2.755731922398589e-7)))))))));
const fatan2 = (y: number, x: number) => {
  const ax = x < 0 ? -x : x, ay = y < 0 ? -y : y;
  const sw = ay > ax;
  let t = sw ? ax / ay : ay / ax, b = 0;
  if (t > 0.41421356237309503) {
    t = (t - 1) / (t + 1);
    b = Math.PI / 4;
  }
  const q = t * t;
  let a = b + t * (1 + q * (-0.3333333333333333 + q * (0.2 + q * (-0.14285714285714285 + q * (0.1111111111111111 + q * (-0.09090909090909091 + q * (0.07692307692307693 + q * (-0.06666666666666667 + q * (0.058823529411764705 + q * (-0.05263157894736842 + q * (0.047619047619047616 + q * (-0.043478260869565216 + q * (0.04 + q * -0.037037037037037035)))))))))))));
  if (sw) a = HPI - a;
  if (x < 0) a = Math.PI - a;
  return y < 0 ? -a : a;
};
const clamp = (n: number, lo: number, hi: number) => (n < lo ? lo : n > hi ? hi : n);

const NOISE_GX = new Float64Array([1, -1, 1, -1, 1, -1, 1, -1, 0, 0, 0, 0, 1, 0, -1, 0]);
const NOISE_GY = new Float64Array([1, 1, -1, -1, 0, 0, 0, 0, 1, -1, 1, -1, 1, -1, 1, -1]);
const NOISE_GZ = new Float64Array([0, 0, 0, 0, 1, 1, -1, -1, 1, 1, -1, -1, 0, 1, 0, -1]);

function createNoiseTable(): { perm: Uint8Array; perm16: Uint8Array } {
  const perm = new Uint8Array(512);
  for (let i = 0; i < 256; i++) perm[i] = i;
  for (let i = 255; i > 0; i--) {
    const j = (Math.random() * (i + 1)) | 0;
    const swap = perm[i];
    perm[i] = perm[j];
    perm[j] = swap;
  }
  perm.copyWithin(256, 0, 256);
  const perm16 = new Uint8Array(512);
  for (let i = 0; i < 512; i++) perm16[i] = perm[i] & 15;
  return { perm, perm16 };
}

const fade = (t: number) => t * t * t * (t * (t * 6 - 15) + 10);
const grad = (hash: number, x: number, y: number, z: number) => {
  const h = hash & 15;
  const u = h < 8 ? x : y;
  const v = h < 4 ? y : h === 12 || h === 14 ? x : z;
  return ((h & 1) === 0 ? u : -u) + ((h & 2) === 0 ? v : -v);
};

/**
 * Motes the breath draws in and pushes out. Every mote stays for the whole session,
 * so any one can be followed from the first breath to the last.
 */
export function createBreathSim(width: number, height: number): BreathSim {
  const count = Math.round(1.5 * clamp((width * height) / 400, 950, 2600));
  const { perm, perm16 } = createNoiseTable();
  const noise = (x: number, y: number, z: number) => {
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
  // Pre-allocated Z-collapsed 2D Perlin slice buffers for constant-Z noise2.
  let sliceCap = 64 * 4;
  let sliceAx = new Float64Array(sliceCap);
  let sliceAy = new Float64Array(sliceCap);
  let sliceC = new Float64Array(sliceCap);

  const x = new Float32Array(count), y = new Float32Array(count);
  const vx = new Float32Array(count), vy = new Float32Array(count);
  const fx = new Float32Array(count), fy = new Float32Array(count);
  const size = new Float32Array(count), own = new Float32Array(count), pace = new Float32Array(count), lot = new Float32Array(count);
  const response = new Float32Array(count), bond = new Float32Array(count);
  const halo = new Float32Array(count);
  // Precomputed per-mote invariants packed into one interleaved Float64Array (stride 16) for L1 cache locality.
  const dotRadius = new Float64Array(count);
  const inv = new Float64Array(count * 16);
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
  const stagedHomeX = new Float32Array(count);
  const stagedHomeY = new Float32Array(count);
  const stagedRankB = new Uint16Array(count);
  const sortStack = new Int32Array(64);
  let homesFor: ModeName | null = null;
  // 0 = idle, 1 = need chooseHomes, 2 = need rankHomes, 3 = ready for Exhale
  let stageState = 0;
  let stageMode: ModeName | null = null;
  let stageW = 0, stageH = 0, stageCx = 0, stageCy = 0, stageR = 0, stageFacing = 0;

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
    const o = i << 4;
    inv[o] = bond[i];
    inv[o + 1] = LOOSE * 0.7 * cosO;
    inv[o + 2] = LOOSE * 0.7 * sinO;
    inv[o + 3] = (halo[i] - 1.06) / 0.95;
    inv[o + 4] = 1 + LOOSE * 0.9 * (pace[i] - 0.95);
    inv[o + 5] = 0.7 * pace[i];
    inv[o + 6] = own[i];
    inv[o + 7] = 2.6 + LOOSE * 5 * (lot[i] - 0.5);
    inv[o + 8] = (0.5 + 0.5 * bond[i]) * (1 + LOOSE * 1.6 * (lot[i] - 0.5));
    inv[o + 9] = LOOSE * 1.3 * sinO;
    inv[o + 10] = 1 + LOOSE * (pace[i] - 0.95);
    inv[o + 11] = 0.05 + 0.9 * own[i] / TAU;
    inv[o + 12] = 0.45 + 1.1 * lot[i];
    inv[o + 13] = 0.8 + 0.4 * lot[i];
    inv[o + 14] = lot[i];
    inv[o + 15] = response[i];
  }

  let started = false;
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
  const settleHomeInto = (
    dstX: Float32Array,
    dstY: Float32Array,
    i: number,
    px: number,
    py: number,
    w: number,
    h: number,
    cx: number,
    cy: number,
    clear: number,
    margin: number,
  ) => {
    const dx = px - cx, dy = py - cy;
    const d = Math.hypot(dx, dy) || 1;
    const out = Math.max(1, clear * (1 + 0.7 * Math.random()) / d);
    const reflect = (v: number, size: number) =>
      clamp(v < -margin ? -2 * margin - v : v > size + margin ? 2 * (size + margin) - v : v, -margin, size + margin);
    dstX[i] = reflect(cx + dx * out, w) / w;
    dstY[i] = reflect(cy + dy * out, h) / h;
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

  /** Chooses where this exhale leaves the motes, writing into dstX/dstY without disturbing live homes. */
  const chooseHomesInto = (
    dstX: Float32Array,
    dstY: Float32Array,
    hasPrevHomes: boolean,
    w: number,
    h: number,
    cx: number,
    cy: number,
    R: number,
    aim: number,
    recipe: BreathRecipe,
  ) => {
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
      } else if (!recipe.jet && !recipe.sided && hasPrevHomes) {
        // Rest somewhere near the last place, so breaths are related but never repeat.
        const a = Math.random() * TAU, far = R * 0.7 * Math.random();
        px = homeX[i] * w + Math.cos(a) * far; py = homeY[i] * h + Math.sin(a) * far;
      }
      settleHomeInto(dstX, dstY, i, px, py, w, h, cx, cy, R * 0.8, margin);
    }
  };

  const newBreath = () => {
    breath += 3 + Math.random() * 9;
    directionTarget = Math.random() < 0.5 ? -1 : 1;
    plume = Math.random() * TAU;
    side = -side;
    strength = 0.85 + 0.35 * Math.random();
  };

  const step = (p: BreathSimFrame, surface: number, recipe: BreathRecipe) => {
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
        stageState = 1;
        stageMode = p.mode;
        stageW = w; stageH = h; stageCx = cx; stageCy = cy; stageR = R;
        stageFacing = facing();
      }
      if (phase === BreathingPhase.Exhale) {
        const curFacing = facing();
        const stageValid = stageState >= 2
          && stageMode === p.mode
          && stageW === w && stageH === h && stageCx === cx && stageCy === cy && stageR === R
          && stageFacing === curFacing;
        if (stageValid) {
          if (stageState === 2) {
            rankAround(stagedRankB, curFacing, cx, cy, stagedHomeX, stagedHomeY, w, h);
          }
          rankAround(rankIdxA, curFacing, cx, cy, x, y, 1, 1);
          for (let k = 0; k < count; k++) {
            const dst = rankIdxA[k];
            const src = stagedRankB[k];
            homeX[dst] = stagedHomeX[src];
            homeY[dst] = stagedHomeY[src];
          }
          homesFor = p.mode;
        } else {
          if (homesFor !== p.mode) homesFor = null;
          chooseHomesInto(homeX, homeY, homesFor !== null, w, h, cx, cy, R, curFacing, recipe);
          homesFor = p.mode;
          shareHomes(w, h, cx, cy, curFacing);
        }
        stageState = 0;
      }
      lastPhase = phase;
    } else if (stageState === 1 || stageState === 2) {
      // Spread Exhale home generation and home ranking across two steady Inhale frames.
      if (stageMode !== p.mode || stageW !== w || stageH !== h || stageCx !== cx || stageCy !== cy || stageR !== R) {
        stageState = 0;
      } else if (stageState === 1) {
        chooseHomesInto(stagedHomeX, stagedHomeY, homesFor === p.mode, w, h, cx, cy, R, stageFacing, recipe);
        stageState = 2;
      } else {
        rankAround(stagedRankB, stageFacing, cx, cy, stagedHomeX, stagedHomeY, w, h);
        stageState = 3;
      }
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
    const cushion = liftMin * 1.06;
    const invCushionBand = 1 / (cushion - liftMin);
    const negDtRespMul = -dt * (recipe.attack > 6 ? 2 : 1);
    // Short C1-smooth pre-filter on breath target velocity (tau ~21ms) removes 1-frame force snaps
    // at breath transitions while keeping orb-skin clearance unlagged and <=25ms response lag.
    const forceEase = 1 - Math.exp(-dt * 48);

    // Build Z-collapsed 2D Perlin slice once per frame for noise2(dx * dxNoiseScale + breath60, dy * dxNoiseScale, sway15).
    const pad = margin + R * 2;
    const sliceMinX = Math.floor((-cx - pad) * dxNoiseScale + breath60);
    const sliceMaxX = Math.floor((wMinusCx + pad) * dxNoiseScale + breath60);
    const sliceMinY = Math.floor((-cy - pad) * dxNoiseScale);
    const sliceMaxY = Math.floor((hMinusCy + pad) * dxNoiseScale);
    const sliceW = sliceMaxX - sliceMinX + 1;
    const sliceH = sliceMaxY - sliceMinY + 1;
    const needed = sliceW * sliceH * 4;
    if (needed > sliceCap) {
      sliceCap = needed;
      sliceAx = new Float64Array(sliceCap);
      sliceAy = new Float64Array(sliceCap);
      sliceC = new Float64Array(sliceCap);
    }
    const fz2 = Math.floor(sway15), Z2 = fz2 & 255, z2 = sway15 - fz2, z2m1 = z2 - 1;
    const w2 = fade(z2), omw2 = 1 - w2;
    for (let cyIdx = 0; cyIdx < sliceH; cyIdx++) {
      const Y2 = (sliceMinY + cyIdx) & 255;
      const rowOff = cyIdx * sliceW;
      for (let cxIdx = 0; cxIdx < sliceW; cxIdx++) {
        const X2 = (sliceMinX + cxIdx) & 255;
        const A2 = perm[X2] + Y2, B2 = perm[X2 + 1] + Y2;
        const p0 = perm[A2] + Z2, p1 = perm[B2] + Z2, p2 = perm[A2 + 1] + Z2, p3 = perm[B2 + 1] + Z2;
        const idx = (rowOff + cxIdx) << 2;
        let hf = perm16[p0], hb = perm16[p0 + 1];
        sliceAx[idx] = omw2 * NOISE_GX[hf] + w2 * NOISE_GX[hb];
        sliceAy[idx] = omw2 * NOISE_GY[hf] + w2 * NOISE_GY[hb];
        sliceC[idx] = omw2 * NOISE_GZ[hf] * z2 + w2 * NOISE_GZ[hb] * z2m1;
        hf = perm16[p1]; hb = perm16[p1 + 1];
        sliceAx[idx + 1] = omw2 * NOISE_GX[hf] + w2 * NOISE_GX[hb];
        sliceAy[idx + 1] = omw2 * NOISE_GY[hf] + w2 * NOISE_GY[hb];
        sliceC[idx + 1] = omw2 * NOISE_GZ[hf] * z2 + w2 * NOISE_GZ[hb] * z2m1;
        hf = perm16[p2]; hb = perm16[p2 + 1];
        sliceAx[idx + 2] = omw2 * NOISE_GX[hf] + w2 * NOISE_GX[hb];
        sliceAy[idx + 2] = omw2 * NOISE_GY[hf] + w2 * NOISE_GY[hb];
        sliceC[idx + 2] = omw2 * NOISE_GZ[hf] * z2 + w2 * NOISE_GZ[hb] * z2m1;
        hf = perm16[p3]; hb = perm16[p3 + 1];
        sliceAx[idx + 3] = omw2 * NOISE_GX[hf] + w2 * NOISE_GX[hb];
        sliceAy[idx + 3] = omw2 * NOISE_GY[hf] + w2 * NOISE_GY[hb];
        sliceC[idx + 3] = omw2 * NOISE_GZ[hf] * z2 + w2 * NOISE_GZ[hb] * z2m1;
      }
    }

    for (let i = 0; i < count; i++) {
      const o = i << 4;
      const px = x[i], py = y[i];
      const dx = px - cx, dy = py - cy;
      const d = Math.sqrt(dx * dx + dy * dy) || 1;
      const invD = 1 / d;
      const ux = dx * invD, uy = dy * invD;
      const dOverR = d * invR;
      const near = R * invD < 1.6 ? R * invD : 1.6;
      const b = inv[o];
      let tx = 0, ty = 0;
      // The halo narrows where the screen is too small for it.
      const absUx = ux < 0 ? -ux : ux;
      const absUy = uy < 0 ? -uy : uy;
      const ex = (ux > 0 ? wMinusCx : cx) / (absUx || 1e-6);
      const ey = (uy > 0 ? hMinusCy : cy) / (absUy || 1e-6);
      const edge = ex < ey ? ex : ey;
      const edgePlusHalf = edge + halfMargin;
      const span = (edgePlusHalf < minEdgeCap ? edgePlusHalf : minEdgeCap) - inner;
      const gather = inner + (span > quarterR ? span : quarterR) * inv[o + 3];
      const radClamp = (d - gather) * inv06R;
      let gapX = homeX[i] * w - px;
      let gapY = homeY[i] * h - py;
      const gap = Math.sqrt(gapX * gapX + gapY * gapY) || 1;
      // Breath arrives in uneven streams, in different places each time.
      // Skip noise1 when radClamp <= 0 (radial is clamped to 0) and min(hA, hB) === hB even at min gust (0.12).
      let gust = 0.12;
      if ((draw !== 0 && radClamp > 0) || gap * exhale15 > blow15 * 0.12 + absGravity12) {
        const gustRaw = 0.75 + 1.9 * noise(
          ux * 1.5 + breath + inv[o + 1],
          uy * 1.5 + inv[o + 2],
          sway14 + looseInvR * d,
        );
        gust = gustRaw < 0.12 ? 0.12 : gustRaw > 1.9 ? 1.9 : gustRaw;
      }
      let radial = -draw * gust * (0.4 + 0.85 * near);
      if (isSided) {
        const face = side > 0 ? ux : -ux;
        const sf = 0.5 - 0.8 * face;
        radial *= 0.25 + 1.2 * (sf < 0 ? 0 : sf > 1 ? 1 : sf);
      }
      // Drawn up to the orb but never into it, then let go towards its own resting place.
      radial *= radClamp < 0 ? 0 : radClamp > 1 ? 1 : radClamp;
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
      let drawn = radial * inv[o + 4];
      if (holdForce > 0) {
        const hc = (gather - d) * inv07R;
        drawn += holdForce * (hc < -1 ? -1 : hc > 1 ? 1 : hc);
      }
      const bendScaleRaw = (d - surface) * inv08R;
      const n2x = dx * dxNoiseScale + breath60;
      const n2y = dy * dxNoiseScale;
      const n2fx = Math.floor(n2x), n2fy = Math.floor(n2y);
      let n2Val: number;
      if (n2fx >= sliceMinX && n2fx <= sliceMaxX && n2fy >= sliceMinY && n2fy <= sliceMaxY) {
        const sx = n2x - n2fx, sy = n2y - n2fy;
        const sxm1 = sx - 1, sym1 = sy - 1;
        const su = sx * sx * sx * (sx * (sx * 6 - 15) + 10);
        const sv = sy * sy * sy * (sy * (sy * 6 - 15) + 10);
        const sidx = ((n2fy - sliceMinY) * sliceW + (n2fx - sliceMinX)) << 2;
        const g0 = sliceAx[sidx] * sx + sliceAy[sidx] * sy + sliceC[sidx];
        const g1 = sliceAx[sidx + 1] * sxm1 + sliceAy[sidx + 1] * sy + sliceC[sidx + 1];
        const g2 = sliceAx[sidx + 2] * sx + sliceAy[sidx + 2] * sym1 + sliceC[sidx + 2];
        const g3 = sliceAx[sidx + 3] * sxm1 + sliceAy[sidx + 3] * sym1 + sliceC[sidx + 3];
        const sp = g0 + su * (g1 - g0), sq = g2 + su * (g3 - g2);
        n2Val = sp + sv * (sq - sp);
      } else {
        n2Val = noise(n2x, n2y, sway15);
      }
      const bend = LOOSE * (bendScaleRaw < 0.2 ? 0.2 : bendScaleRaw > 1 ? 1 : bendScaleRaw) * (
        2.2 * n2Val
        + 0.75 * fsin(time * inv[o + 5] + inv[o + 6]));
      const bendX = cosS(bend), bendY = sinS(bend);
      const veer = drawn * bendY;
      radial = drawn * bendX;
      const spin = spinBase * near;
      let floatVal = 0;
      if (hasGravity) {
        const s1Raw = (gravityPos ? -uy : uy) * 2;
        const s2Raw = inv[o + 7] - dOverR;
        const shelter = 1 - (s1Raw < 0 ? 0 : s1Raw > 1 ? 1 : s1Raw) * (s2Raw < 0 ? 0 : s2Raw > 1 ? 1 : s2Raw);
        const fInRaw = (gravityPos ? uy : -uy) * 2 + 0.5;
        floatVal = gravity * inv[o + 8] * shelter * (1 - 0.85 * inhale * (fInRaw < 0 ? 0 : fInRaw > 1 ? 1 : fInRaw));
      }
      tx += b * (radial * ux - (spin + veer) * uy);
      ty += b * (radial * uy + (spin + veer) * ux) + floatVal;
      if (hasSwell) {
        const stag = inv[o + 9];
        const swellOwn = swell * inv[o + 10];
        tx += swellOwn * fsin(dy * invR * 1.6 + time035 + stag);
        ty += swellOwn * 0.35 * fsin(dx * invR * 1.9 - time08 + stag + HPI);
      }

      if (hasJetOrSided) {
        const off = seat[i] - fatan2(uy, ux);
        const s1 = 2.6 - dOverR;
        const s2 = off - TAU * Math.round(off * invTau);
        const slide = slideCoeff * (s1 < 0 ? 0 : s1 > 1 ? 1 : s1) * (s2 < -1 ? -1 : s2 > 1 ? 1 : s2);
        tx -= slide * uy;
        ty += slide * ux;
      }
      // Lift and swell let go near the edge on the inhale, each mote at its own distance so none line up there.
      const berth = R * inv[o + 11];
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
        const over = far - inset - margin * inv[o + 13];
        const back = (eagerInhale * (far * 1.6 + quarterR * (fi < 0 ? 0 : fi > 1 ? 1 : fi)) * inv[o + 12]
          + (over > 0 ? 6 * over : 0)) / far;
        tx -= outX * back;
        ty -= outY * back;
      }

      if (homeward > 0) {
        tx += homeward * (gapX * bendX - gapY * bendY);
        ty += homeward * (gapY * bendX + gapX * bendY);
      }

      fx[i] += (tx - fx[i]) * forceEase;
      fy[i] += (ty - fy[i]) * forceEase;
      let targetVx = fx[i];
      let targetVy = fy[i];

      // Motes each stand off by their own distance, so the swelling orb never sweeps them into a ring.
      // Smooth quadratic cushion just outside liftMin prevents hard 1-frame boundary snaps.
      const skin = skinBase + skinLot * inv[o + 14];
      if (d < skin || d < cushion) {
        let out = d < skin ? (skin - d) * 5 : 0;
        if (d < cushion) {
          const pen = (cushion - d) * invCushionBand;
          out += pen * pen * R * 1.5;
        }
        targetVx += ux * out;
        targetVy += uy * out;
      }

      const follow = follow1(-negDtRespMul * inv[o + 15]);
      vx[i] += (targetVx - vx[i]) * follow;
      vy[i] += (targetVy - vy[i]) * follow;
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

  const render = (ctx: CanvasRenderingContext2D, color: string, still: boolean, opacity: number) => {
    // The breath brightens or dims the whole field together, never single motes.
    const light = OPACITY * (still ? 0.95 : 1 + 0.1 * sip - 0.12 * rest);
    ctx.fillStyle = color;
    ctx.globalAlpha = light * opacity;
    ctx.beginPath();
    for (let i = 0; i < count; i++) {
      const radius = dotRadius[i];
      ctx.moveTo(x[i] + radius, y[i]);
      ctx.arc(x[i], y[i], radius, 0, TAU);
    }
    ctx.fill();
    ctx.globalAlpha = 1;
  };

  return {
    frame(ctx, params) {
      const surface = params.radius / 1.08 * (0.6 + 0.4 * clamp(params.volume, 0, 1));
      if (!started) {
        for (let i = 0; i < count; i++) {
          scatter(i, params.width, params.height, params.centerX, params.centerY, params.radius * 0.7);
        }
        started = true;
      }
      if (!params.reducedMotion) step(params, surface, BREATH_RECIPES[params.mode]);
      render(ctx, params.color, params.reducedMotion ?? false, params.opacity ?? 1);
    },
  };
}
