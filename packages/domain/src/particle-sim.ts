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
  /** Turbulence in each phase. */
  airIn: number;
  airHold: number;
  airOut: number;
  airRest: number;
  /** Eddy size. Lower values give longer, calmer currents. */
  eddy: number;
  /** How strongly motes gather into veils. */
  silk: number;
  /** Vertical drift, positive is down. */
  liftIn: number;
  liftOut: number;
  /** Horizontal swell. */
  tide: number;
  /** 0 releases in every direction, 1 is a narrow stream. */
  jet: number;
  /** 0 is a round halo, 1 is square. */
  square: number;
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
  pull: 0.75, push: 0.8, spinIn: 0, spinHold: 0, spinOut: 0, airIn: 0.26, airHold: 0.16, airOut: 0.42, airRest: 0.06,
  eddy: 0.75, silk: 0.36, liftIn: 0, liftOut: 0, tide: 0, jet: 0, square: 0, sided: 0, gap: 1.2, reach: 0.3, attack: 3,
};

export const BREATH_RECIPES: Record<ModeName, BreathRecipe> = {
  [ModeName.Box]: { ...base, gap: 1.2, reach: 0.3, attack: 4 },
  [ModeName.Sigh]: { ...base, gap: 1.12, reach: 0.35, pull: 0.85, push: 0.95, spinIn: 0.15, spinHold: 0, spinOut: 0, airIn: 0.24, airHold: 0.12, airOut: 0.6, airRest: 0.05 },
  [ModeName.Coherent]: { ...base, gap: 1.32, reach: 0.25, pull: 0.5, push: 0.5, spinIn: 0.4, spinHold: 0, spinOut: -0.4, airIn: 0.34, airHold: 0.2, airOut: 0.34, airRest: 0.1, eddy: 0.5, silk: 0.8, attack: 1.6 },
  [ModeName.Ujjayi]: { ...base, gap: 1.36, reach: 0.3, pull: 0.45, push: 0.42, airIn: 0.24, airHold: 0.15, airOut: 0.3, airRest: 0.075, eddy: 0.55, silk: 0.75, tide: 0.6, attack: 1.8 },
  [ModeName.Relax]: { ...base, gap: 1.5, reach: 0.3, pull: 0.55, push: 0.42, airIn: 0.2, airHold: 0.12, airOut: 0.3, airRest: 0.05, liftIn: -0.05, liftOut: 0.38, eddy: 0.6, attack: 2 },
  [ModeName.Belly]: { ...base, gap: 1.3, reach: 0.25, pull: 0.55, push: 0.4, airIn: 0.22, airHold: 0.12, airOut: 0.26, airRest: 0.05, liftIn: -0.4, liftOut: 0.28, eddy: 0.55, silk: 0.6, attack: 2 },
  [ModeName.PursedLip]: { ...base, gap: 1.14, reach: 0.4, pull: 0.65, push: 1.25, airIn: 0.22, airHold: 0.12, airOut: 0.5, airRest: 0.05, jet: 1 },
  [ModeName.WimHof]: { ...base, gap: 1.1, reach: 0.4, pull: 1.15, push: 1.1, airIn: 0.4, airHold: 0.14, airOut: 0.7, airRest: 0.07, liftIn: -0.25, liftOut: -0.55, attack: 7 },
  [ModeName.Tummo]: { ...base, gap: 1.24, reach: 0.35, pull: 0.85, push: 0.7, spinIn: 0.5, spinHold: 0.5, spinOut: 0.3, airIn: 0.4, airHold: 0.35, airOut: 0.6, airRest: 0.125, liftIn: -0.35, liftOut: -0.6, eddy: 1.05, attack: 4 },
  [ModeName.BreathOfFire]: { ...base, gap: 1.1, reach: 0.3, pull: 1.0, push: 1.9, airIn: 0.5, airHold: 0.3, airOut: 1.0, airRest: 0.125, liftIn: -0.3, liftOut: -0.55, eddy: 1.1, silk: 0.3, attack: 16 },
  [ModeName.NadiShodhana]: { ...base, gap: 1.26, reach: 0.35, pull: 0.65, push: 0.7, airIn: 0.22, airHold: 0.14, airOut: 0.32, airRest: 0.06, eddy: 0.6, silk: 0.6, sided: 1 },
  [ModeName.Buteyko]: { ...base, gap: 1.65, reach: 0.12, pull: 0.32, push: 0.26, airIn: 0.13, airHold: 0.08, airOut: 0.15, airRest: 0.025, eddy: 0.6, silk: 0.6, attack: 2 },
};

/** How the particles look and share the air, across every mode. */
export interface BreathLook {
  amount: number;
  size: number;
  sizeVariety: number;
  opacity: number;
  lightness: number;
  tailLength: number;
  tailStrength: number;
  /** Independent wind fields blowing through each other. */
  winds: number;
  /** Private meander of each particle, relative to the wind. */
  wander: number;
  counterSpin: number;
  /** Scales every mode's swirl, 0 leaves only in and out. */
  swirl: number;
  wind: number;
  weight: number;
  /** Speed at which currents reshape. */
  change: number;
  /** 0 draws and releases along straight rays, higher values bend and stagger each path. */
  loose: number;
  /** 1 keeps every mote for the whole session, 0 lets them fade and enter the orb. */
  keep: number;
}

export const DEFAULT_BREATH_LOOK: BreathLook = {
  amount: 1.5, size: 1.9, sizeVariety: 0.2, opacity: 0.8, lightness: 0.24, tailLength: 0, tailStrength: 0,
  winds: 1, wander: 0, counterSpin: 0, swirl: 1, wind: 0, weight: 1, change: 1, loose: 0.5, keep: 1,
};

export interface BreathSimTuning {
  look: BreathLook;
  recipe: BreathRecipe;
}

const MAX_AMOUNT = 2.5;
const TAIL = 12;
const TAIL_INTERVAL = 1 / 30;
const ALPHA_BINS = 12;
const TAIL_ALPHAS = 8;
const TAIL_WIDTHS = [1.1, 1.9, 3] as const;
const TAU = Math.PI * 2;

export interface BreathSimFrame {
  color: string;
  width: number;
  height: number;
  centerY: number;
  /** Radius of the guide ring around the orb. */
  radius: number;
  mode: ModeName;
  phase: BreathingPhase;
  /** Orb fullness, 0 to 1. */
  volume: number;
  dt: number;
  reducedMotion: boolean;
  tuning?: BreathSimTuning | null;
}

export interface BreathSim {
  frame(ctx: CanvasRenderingContext2D, params: BreathSimFrame): void;
}

export function getBreathSimCount(width: number, height: number): number {
  return Math.round(Math.min(2600, Math.max(950, (width * height) / 400)));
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
 * Motes carried by moving air. Position and velocity persist between frames,
 * so a breath starts from wherever the last one left the field.
 */
export function createBreathSim(baseCount: number): BreathSim {
  const count = Math.ceil(baseCount * MAX_AMOUNT);
  let active = baseCount;
  const noise = createNoise();
  const x = new Float32Array(count), y = new Float32Array(count);
  const vx = new Float32Array(count), vy = new Float32Array(count);
  const size = new Float32Array(count), own = new Float32Array(count), pace = new Float32Array(count), lot = new Float32Array(count);
  const response = new Float32Array(count), bond = new Float32Array(count);
  const halo = new Float32Array(count);
  const life = new Float32Array(count), span = new Float32Array(count);
  const inside = new Uint8Array(count);
  // Where a kept mote rests, as a fraction of the screen. Unset until first used.
  const homeX = new Float32Array(count).fill(-1), homeY = new Float32Array(count).fill(-1);
  const seat = new Float32Array(count);
  let keeping = false;
  let homesFor: ModeName | null = null;
  const tailX = new Float32Array(count * TAIL), tailY = new Float32Array(count * TAIL);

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
  }

  const makeBins = (n: number, capacity: number) =>
    Array.from({ length: n }, () => new Float32Array(capacity));
  const dots = makeBins(ALPHA_BINS, count * 3);
  const dotLength = new Int32Array(ALPHA_BINS);
  const segments = makeBins(TAIL_ALPHAS * TAIL_WIDTHS.length, count * TAIL * 4);
  const segmentLength = new Int32Array(TAIL_ALPHAS * TAIL_WIDTHS.length);

  let started = false;
  let time = Math.random() * 100;
  let sway = Math.random() * 20;
  let tailClock = 0;
  let tailHead = 0;
  let lastPhase = BreathingPhase.Idle;
  let direction = 1, directionTarget = 1;
  let breath = Math.random() * 50;
  let plume = 0;
  let side = 1;
  let strength = 1;
  let inhale = 0, sip = 0, hold = 0, exhale = 0, rest = 1;

  const place = (i: number, px: number, py: number, seconds: number) => {
    x[i] = px; y[i] = py;
    vx[i] = 0; vy[i] = 0;
    life[i] = 0; span[i] = seconds;
    inside[i] = 0;
    for (let k = i * TAIL; k < (i + 1) * TAIL; k++) { tailX[k] = px; tailY[k] = py; }
  };

  const scatter = (i: number, w: number, h: number, cx: number, cy: number, keepOut: number) => {
    let px = 0, py = 0;
    for (let tries = 0; tries < 6; tries++) {
      px = (Math.random() * 1.1 - 0.05) * w;
      py = (Math.random() * 1.1 - 0.05) * h;
      if (Math.hypot(px - cx, py - cy) > keepOut) break;
    }
    place(i, px, py, bond[i] < 0.5 ? 6 + 9 * Math.random() : 3.5 + 5 * Math.random());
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

  /** Orders motes around the orb, cut opposite `facing` so both sides travel towards it without crossing. */
  const rankAround = (facing: number, cx: number, cy: number, px: (i: number) => number, py: (i: number) => number) => {
    const spots = Array.from({ length: active }, (_, i) => {
      const dx = px(i) - cx, dy = py(i) - cy;
      const angle = Math.atan2(dy, dx) - facing;
      return { i, angle: angle - TAU * Math.round(angle / TAU), far: dx * dx + dy * dy };
    }).sort((a, b) => a.angle - b.angle);
    const order: number[] = [];
    for (let k = 0; k < active; k += 40) {
      for (const spot of spots.slice(k, k + 40).sort((a, b) => a.far - b.far)) order.push(spot.i);
    }
    return order;
  };

  /** Hands each mote a resting place straight outward from where it is, so an exhale never criss-crosses. */
  const shareHomes = (w: number, h: number, cx: number, cy: number, facing: number) => {
    const motes = rankAround(facing, cx, cy, i => x[i], i => y[i]);
    const homes = rankAround(facing, cx, cy, i => homeX[i] * w, i => homeY[i] * h).map(i => [homeX[i], homeY[i]]);
    motes.forEach((i, k) => { [homeX[i], homeY[i]] = homes[k]; });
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

  const exhaleFrom = (
    i: number, cx: number, cy: number, surface: number, aim: number, recipe: BreathRecipe, speed: number, loose: number,
  ) => {
    const arc = recipe.jet ? 0.7 : recipe.sided ? 2.4 : TAU;
    const angle = aim + (Math.random() - 0.5) * arc;
    const from = surface * (1 - 0.35 * loose * Math.random());
    speed *= 1 + loose * (Math.random() - 0.5);
    place(i, cx + Math.cos(angle) * from, cy + Math.sin(angle) * from, 3 + 5 * Math.random());
    vx[i] = Math.cos(angle) * speed;
    vy[i] = Math.sin(angle) * speed;
  };

  const step = (p: BreathSimFrame, cx: number, surface: number, look: BreathLook, recipe: BreathRecipe) => {
    const { width: w, height: h, centerY: cy, radius: R, dt, phase } = p;
    const keep = look.keep > 0;
    const facing = () => recipe.sided ? (side > 0 ? 0 : Math.PI) : (w < h ? Math.PI / 2 : -Math.PI / 7) + 0.4 * Math.sin(plume);
    if (phase !== lastPhase) {
      if (phase === BreathingPhase.Inhale) {
        // Air drawn from one side wraps round the orb, so every mote gets a seat on the halo.
        if (keep && (recipe.jet || recipe.sided)) {
          const from = facing();
          rankAround(from, cx, cy, i => x[i], i => y[i])
            .forEach((i, k) => { seat[i] = from - Math.PI + TAU * (k / active + 0.12 * (Math.random() - 0.5)); });
        }
        newBreath();
      }
      if (keep && phase === BreathingPhase.Exhale) {
        if (homesFor !== p.mode) homesFor = null;
        chooseHomes(w, h, cx, cy, R, facing(), recipe);
        homesFor = p.mode;
        shareHomes(w, h, cx, cy, facing());
      }
      lastPhase = phase;
    }
    if (keep && !keeping) for (let i = 0; i < count; i++) {
      if (inside[i]) scatter(i, w, h, cx, cy, R * 1.2);
      homeX[i] = x[i] / w; homeY[i] = y[i] / h;
      seat[i] = Math.atan2(y[i] - cy, x[i] - cx);
    }
    keeping = keep;
    time += dt;
    const ease = 1 - Math.exp(-dt * recipe.attack);
    const toward = (value: number, on: boolean) => value + ((on ? 1 : 0) - value) * ease;
    inhale = toward(inhale, phase === BreathingPhase.Inhale || phase === BreathingPhase.Inhale2);
    sip = toward(sip, phase === BreathingPhase.Inhale2);
    hold = toward(hold, phase === BreathingPhase.HoldIn);
    exhale = toward(exhale, phase === BreathingPhase.Exhale);
    rest = toward(rest, phase === BreathingPhase.HoldOut || phase === BreathingPhase.Idle);
    direction += (directionTarget - direction) * (1 - Math.exp(-dt * 1.2));

    const { spinIn, spinHold, spinOut, airIn, airHold, airOut, airRest } = recipe;
    const air = R * 1.9 * look.wind * (inhale * airIn + hold * airHold + exhale * airOut + rest * airRest);
    const draw = R * recipe.pull * inhale * strength * (1 + 1.5 * sip);
    // A real breath leaves fast and thins out as the lungs empty.
    const blow = R * recipe.push * exhale * strength * (0.45 + 0.85 * p.volume);
    const gravity = R * (recipe.liftIn * inhale + recipe.liftOut * exhale);
    const tide = R * recipe.tide;
    const swell = tide * Math.sin(time * 0.5) * 0.35 + tide * (exhale - inhale) * 0.5;
    const calm = 1 - Math.min(1, look.wind);
    const scale = recipe.eddy / R;
    sway += dt * 0.11 * look.change;
    const winds = Math.max(1, Math.round(look.winds));
    const stray = air * look.wander * 1.1;
    const e = 0.04;
    const loose = look.loose;
    const absorbing = inhale > 0.3 && exhale < 0.3;
    const aim = facing();
    // A small screen has less room round the orb, so every mode's gap shrinks in proportion.
    const roomy = clamp((Math.min(cx, cy, h - cy) / R - 1.08) / 0.8, 0.3, 1);
    const inner = (1.08 + Math.max(0.01, recipe.gap - 1.08) * roomy) * R;
    const margin = recipe.reach * R;

    tailClock += dt;
    const sampleTail = tailClock >= TAIL_INTERVAL;
    if (sampleTail) {
      tailClock %= TAIL_INTERVAL;
      tailHead = (tailHead + 1) % TAIL;
    }

    for (let i = 0; i < active; i++) {
      if (inside[i]) {
        // Air taken in on the inhale is what comes back out on the exhale.
        if (exhale > 0.25 && phase === BreathingPhase.Exhale) {
          if (Math.random() < dt * (0.25 + recipe.attack * 0.16)) {
            exhaleFrom(i, cx, cy, surface, aim, recipe, blow, loose);
          }
        } else if (rest > 0.6 && Math.random() < dt * 0.7) {
          scatter(i, w, h, cx, cy, R * 1.2);
        }
        continue;
      }

      if (!keep) life[i] += dt / span[i];
      const px = x[i], py = y[i];
      if (!keep && (life[i] >= 1 || px < -90 || px > w + 90 || py < -90 || py > h + 90)) {
        if (exhale > 0.5 && bond[i] > 0.5 && Math.random() < 0.7) exhaleFrom(i, cx, cy, surface, aim, recipe, blow, loose);
        else scatter(i, w, h, cx, cy, R * (inhale > 0.5 ? 1.5 : 0.75));
        continue;
      }

      const dx = px - cx, dy = py - cy;
      const d = Math.sqrt(dx * dx + dy * dy) || 1;
      const ux = dx / d, uy = dy / d;
      const near = Math.min(1.6, R / d);
      const b = bond[i];
      // Each wind reads a far-off part of the noise, so winds never agree.
      const wind = i % winds;
      const qx = dx * scale + breath + wind * 17.3, qy = dy * scale + wind * 41.7;

      let tx = 0, ty = 0;
      if (air > 0) {
        // Curl of a drifting potential: eddies that form, wander and dissolve.
        const n0 = noise(qx, qy, sway);
        const gx = (noise(qx + e, qy, sway) - n0) / e;
        const gy = (noise(qx, qy + e, sway) - n0) / e;
        const m0 = noise(qx * 2.7 + 31, qy * 2.7, sway * 2.1);
        const hx = (noise(qx * 2.7 + 31 + e, qy * 2.7, sway * 2.1) - m0) / e;
        const hy = (noise(qx * 2.7 + 31, qy * 2.7 + e, sway * 2.1) - m0) / e;
        const veil = recipe.silk * n0 * 1.5;
        const meander = own[i] + 2.2 * Math.sin(time * 0.43 * pace[i] + own[i] * 3)
          + 1.4 * Math.sin(time * 0.97 * pace[i] + own[i] * 7);
        tx = stray * pace[i] * Math.cos(meander) + air * (gy + 0.38 * hy - veil * gx);
        ty = stray * pace[i] * Math.sin(meander) + air * (-gx - 0.38 * hx - veil * gy);

      }
      // Breath arrives in uneven streams, in different places each time.
      const gust = clamp(0.75 + 1.9 * noise(
        ux * 1.5 + breath + wind * 9.1 + loose * 0.7 * Math.cos(own[i]),
        uy * 1.5 + loose * 0.7 * Math.sin(own[i]),
        sway * 1.4 + loose * d / R,
      ), 0.12, 1.9);
      let radial = -draw * gust * (0.4 + 0.85 * near);
      let release = blow * gust * (0.2 + 1.05 * near);
      if (recipe.sided) {
        const facing = side > 0 ? ux : -ux;
        radial *= 0.25 + 1.2 * clamp(0.5 - 0.8 * facing, 0, 1);
        release *= 0.15 + 1.4 * clamp(0.5 + 0.8 * facing, 0, 1);
      }
      if (recipe.jet) {
        const along = ux * Math.cos(aim) + uy * Math.sin(aim);
        release *= along > 0.7 ? 1.7 : 0.12;
      }
      let homeward = 0, gapX = 0, gapY = 0;
      let gather = halo[i] * R;
      if (keep) {
        // The halo narrows where the screen is too small for it.
        const edge = Math.min((ux > 0 ? w - cx : cx) / Math.abs(ux || 1e-6), (uy > 0 ? h - cy : cy) / Math.abs(uy || 1e-6));
        gather = inner + Math.max(0.25 * R, Math.min(inner + 0.96 * R, edge + margin * 0.5) - inner) * (halo[i] - 1.06) / 0.95;
        // Drawn up to the orb but never into it, then let go towards its own resting place.
        radial *= clamp((d - gather) / (0.6 * R), 0, 1);
        release = 0;
        gapX = homeX[i] * w - px;
        gapY = homeY[i] * h - py;
        const gap = Math.sqrt(gapX * gapX + gapY * gapY) || 1;
        homeward = Math.min(blow * gust * 1.5 + 1.2 * Math.abs(gravity), gap * 1.5 * exhale) / gap;
        // A home behind the orb is reached by going round it.
        const inward = -(gapX * ux + gapY * uy);
        if (inward > 0) {
          const turn = inward * clamp(2.2 - d / inner, 0, 1);
          const way = ux * gapY - uy * gapX < 0 ? -1 : 1;
          gapX += turn * (ux - way * uy);
          gapY += turn * (uy + way * ux);
        }
      }
      // Neighbours curve together, each mote veers a little on its own, and none keeps the same pace.
      let drawn = (radial + release) * (1 + loose * 0.9 * (pace[i] - 0.95));
      if (hold > 0.01) {
        const corner = recipe.square ? 1 + 0.27 * recipe.square * (4 * ux * ux * uy * uy) : 1;
        drawn += hold * R * (keep ? 0.6 : 0.85) * clamp((gather * corner - d) / (R * 0.7), -1, 1);
      }
      const bend = loose * clamp((d - surface) / (R * 0.8), 0.2, 1) * (
        2.2 * noise(dx * 0.7 / R + breath + 60, dy * 0.7 / R, sway * 1.5)
        + 0.75 * Math.sin(time * 0.7 * pace[i] + own[i]));
      const bendX = Math.cos(bend), bendY = Math.sin(bend);
      const veer = drawn * bendY;
      radial = drawn * bendX;
      const spin = (lot[i] < look.counterSpin ? -direction : direction) * look.swirl * R * near * (inhale * spinIn * (1 + sip) + hold * spinHold + exhale * spinOut);
      // Without wind to scatter them, motes drifting into the orb would slide round it and pile into a line.
      const shelter = 1 - calm * clamp((gravity > 0 ? -uy : uy) * 2, 0, 1) * clamp(2.6 + loose * 5 * (lot[i] - 0.5) - d / R, 0, 1);
      // Each mote rises or falls at its own rate, so lift and push never balance along one arc.
      const float = gravity * (0.5 + 0.5 * b) * (1 + loose * 1.6 * (lot[i] - 0.5)) * shelter
        // On the inhale, lift carries motes to the orb and barely moves those already past it, or they would bank up at the edge.
        * (keep ? 1 - 0.85 * inhale * clamp((gravity > 0 ? uy : -uy) * 2 + 0.5, 0, 1) : 1);
      // The swell reaches each mote a little early or late, or it would fold the field into ribbons.
      const stagger = loose * 1.3 * Math.sin(own[i]), swellOwn = swell * (1 + loose * (pace[i] - 0.95));
      tx += b * (radial * ux - (spin + veer) * uy) + swellOwn * Math.sin(dy / R * 1.6 + time * 0.35 + stagger);
      ty += b * (radial * uy + (spin + veer) * ux) + float
        + swellOwn * 0.35 * Math.cos(dx / R * 1.9 - time * 0.8 + stagger);

      if (keep) {
        if (recipe.jet || recipe.sided) {
          const off = seat[i] - Math.atan2(uy, ux);
          const slide = R * 1.3 * (inhale + hold) * clamp(2.6 - d / R, 0, 1) * clamp(off - TAU * Math.round(off / TAU), -1, 1);
          tx -= slide * uy;
          ty += slide * ux;
        }
        // Lift and swell let go near the edge on the inhale, each mote at its own distance so none line up there.
        const berth = R * (0.05 + 0.9 * own[i] / TAU);
        const roomX = tx > 0 ? w - px : px, roomY = ty > 0 ? h - py : py;
        tx *= 1 - inhale * clamp(1 - roomX / berth, 0, 1);
        ty *= 1 - inhale * clamp(1 - roomY / berth, 0, 1);
        // Past the edge, the inhale always brings a mote back and nothing drifts away for good.
        const inset = berth * 0.5;
        const outX = px < inset ? px - inset : px > w - inset ? px - w + inset : 0;
        const outY = py < inset ? py - inset : py > h - inset ? py - h + inset : 0;
        if (outX || outY) {
          const far = Math.hypot(outX, outY);
          const eager = Math.max(1, recipe.attack / 4);
          const back = (inhale * (far * 1.6 + 0.25 * R * clamp(far / inset, 0, 1)) * eager * (0.45 + 1.1 * lot[i])
            + 6 * Math.max(0, far - inset - margin * (0.8 + 0.4 * lot[i]))) / far;
          tx -= outX * back;
          ty -= outY * back;
        }
      }

      // Kept motes each stand off by their own distance, so the swelling orb never sweeps them into a ring.
      const skin = surface * (keep ? inner / R * 1.08 + 0.35 * roomy * lot[i] : 1.05);
      if (d < skin) {
        if (!keep && absorbing && b > 0.5) {
          if (d < surface * 0.93) {
            if (Math.random() < 0.72) inside[i] = 1;
            else scatter(i, w, h, cx, cy, R * 1.5);
            continue;
          }
        } else {
          const out = (skin - d) * 5;
          tx += ux * out;
          ty += uy * out;
        }
      }

      if (homeward > 0) {
        tx += homeward * (gapX * bendX - gapY * bendY);
        ty += homeward * (gapY * bendX + gapX * bendY);
      }

      const follow = 1 - Math.exp(-dt * response[i] / look.weight * (recipe.attack > 6 ? 2 : 1));
      vx[i] += (tx - vx[i]) * follow;
      vy[i] += (ty - vy[i]) * follow;
      x[i] = px + vx[i] * dt;
      y[i] = py + vy[i] * dt;
      if (keep) {
        const ox = x[i] - cx, oy = y[i] - cy;
        // The orb's wobble bulges about 13% past its radius and would cover anything closer.
        const lift = Math.max(1, surface * 1.16 / (Math.sqrt(ox * ox + oy * oy) || 1));
        x[i] = cx + ox * lift;
        y[i] = cy + oy * lift;
      }
      if (sampleTail) {
        tailX[i * TAIL + tailHead] = x[i];
        tailY[i * TAIL + tailHead] = y[i];
      }
    }
  };

  const render = (ctx: CanvasRenderingContext2D, color: string, still: boolean, look: BreathLook) => {
    dotLength.fill(0);
    segmentLength.fill(0);
    // The breath brightens or dims the whole field together, never single motes.
    const light = look.opacity * (still ? 0.95 : 1 + 0.1 * sip - 0.12 * rest);
    const tailLength = Math.min(TAIL, Math.round(look.tailLength));
    const tailStrength = look.tailStrength;

    for (let i = 0; i < active; i++) {
      if (inside[i]) continue;
      const envelope = still || keeping ? 1 : Math.min(1, life[i] * span[i] * 2.5, (1 - life[i]) * span[i] * 2);
      const alpha = clamp(light * envelope, 0, 1);
      if (alpha < 0.02) continue;
      const bin = Math.min(ALPHA_BINS - 1, (alpha * ALPHA_BINS) | 0);
      const radius = Math.max(1, look.size * (1 + (size[i] / 1.15 - 1) * look.sizeVariety));
      const at = dotLength[bin];
      dots[bin][at] = x[i];
      dots[bin][at + 1] = y[i];
      dots[bin][at + 2] = radius;
      dotLength[bin] = at + 3;

      if (still || !tailLength || !tailStrength) continue;
      const widthClass = radius < 1 ? 0 : radius < 1.8 ? 1 : 2;
      let ax = x[i], ay = y[i];
      for (let k = 0; k < tailLength; k++) {
        const j = i * TAIL + ((tailHead - k + TAIL) % TAIL);
        const bx = tailX[j], by = tailY[j];
        const tailAlpha = alpha * (1 - k / tailLength) * (1 - k / tailLength);
        const slot = widthClass * TAIL_ALPHAS + Math.min(TAIL_ALPHAS - 1, (tailAlpha * TAIL_ALPHAS) | 0);
        const s = segmentLength[slot];
        const list = segments[slot];
        list[s] = ax; list[s + 1] = ay; list[s + 2] = bx; list[s + 3] = by;
        segmentLength[slot] = s + 4;
        ax = bx; ay = by;
      }
    }

    ctx.strokeStyle = color;
    ctx.fillStyle = color;
    ctx.lineCap = 'butt';
    for (let slot = 0; slot < segments.length; slot++) {
      const length = segmentLength[slot];
      if (!length) continue;
      const list = segments[slot];
      ctx.globalAlpha = ((slot % TAIL_ALPHAS) + 0.5) / TAIL_ALPHAS * tailStrength;
      ctx.lineWidth = TAIL_WIDTHS[(slot / TAIL_ALPHAS) | 0];
      ctx.beginPath();
      for (let s = 0; s < length; s += 4) {
        ctx.moveTo(list[s], list[s + 1]);
        ctx.lineTo(list[s + 2], list[s + 3]);
      }
      ctx.stroke();
    }
    for (let bin = 0; bin < ALPHA_BINS; bin++) {
      const length = dotLength[bin];
      if (!length) continue;
      const list = dots[bin];
      ctx.globalAlpha = (bin + 0.5) / ALPHA_BINS;
      ctx.beginPath();
      for (let s = 0; s < length; s += 3) {
        ctx.moveTo(list[s] + list[s + 2], list[s + 1]);
        ctx.arc(list[s], list[s + 1], list[s + 2], 0, TAU);
      }
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  };

  return {
    frame(ctx, params) {
      const cx = params.width / 2;
      const surface = params.radius / 1.08 * (0.6 + 0.4 * clamp(params.volume, 0, 1));
      const look = params.tuning?.look ?? DEFAULT_BREATH_LOOK;
      const recipe = params.tuning?.recipe ?? BREATH_RECIPES[params.mode];
      active = Math.min(count, Math.round(baseCount * look.amount));
      if (!started) {
        for (let i = 0; i < count; i++) {
          scatter(i, params.width, params.height, cx, params.centerY, params.radius * 0.7);
          life[i] = Math.random() * 0.8;
        }
        started = true;
      }
      if (!params.reducedMotion) step(params, cx, surface, look, recipe);
      render(ctx, params.color, params.reducedMotion, look);
    },
  };
}
