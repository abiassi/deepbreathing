import { ModeName } from './modes';

export type ParticleFlowFamily =
  | 'impulses'
  | 'fluid'
  | 'slow-descent'
  | 'energetic'
  | 'control';

/**
 * Explicit coverage of all 12 canonical breathing modes across the five
 * approved particle movement families.
 */
export const MODE_FLOW_FAMILY: Record<ModeName, ParticleFlowFamily> = {
  [ModeName.Box]: 'impulses',
  [ModeName.Sigh]: 'impulses',
  [ModeName.Coherent]: 'fluid',
  [ModeName.Ujjayi]: 'fluid',
  [ModeName.Relax]: 'slow-descent',
  [ModeName.Belly]: 'slow-descent',
  [ModeName.PursedLip]: 'slow-descent',
  [ModeName.WimHof]: 'energetic',
  [ModeName.Tummo]: 'energetic',
  [ModeName.BreathOfFire]: 'energetic',
  [ModeName.NadiShodhana]: 'control',
  [ModeName.Buteyko]: 'control',
};

export function getParticleFlowFamily(mode: ModeName): ParticleFlowFamily {
  return MODE_FLOW_FAMILY[mode];
}

export const MOBILE_FLOW_PARTICLE_COUNT = 46;
export const DESKTOP_FLOW_PARTICLE_COUNT = 76;

export function getFlowParticleCount(
  width: number,
  height: number,
  reducedMotion = false,
  halveOnReducedMotion = false,
): number {
  const isMobile = width < 768 || height < 768;
  const base = isMobile ? MOBILE_FLOW_PARTICLE_COUNT : DESKTOP_FLOW_PARTICLE_COUNT;
  return reducedMotion && halveOnReducedMotion ? Math.floor(base / 2) : base;
}

const ALPHA_BINS = 16;

export interface FlowParticleField {
  count: number;
  initialized: boolean;
  z: Float32Array;
  seed: Float32Array;
  seed3: Float32Array;
  size: Float32Array;
  far: Uint8Array;
  depth: Float32Array;
  sighSecondWave: Uint8Array;
  altSign: Int8Array;
  driftRate: Float32Array;
  x: Float32Array;
  y: Float32Array;
  // Preallocated alpha-bucketed draw buffers (<=16 GPU fill calls/frame, zero GC).
  binX: Float32Array[];
  binY: Float32Array[];
  binR: Float32Array[];
  binCount: Int32Array;
}

export interface FlowFrameParams {
  color: string;
  width: number;
  height: number;
  centerX?: number;
  centerY: number;
  radius: number;
  mode: ModeName;
  isExhale: boolean;
  volume: number;
  time: number;
  dt: number;
  reducedMotion?: boolean;
  alphaScales?: Float32Array | null;
  offsetX?: Float32Array | null;
  offsetY?: Float32Array | null;
}

const TWO_PI = Math.PI * 2;
const PI = Math.PI;
const TRAIL_STEPS = 6;
const TRAIL_INV_DENOM = 1 / 7;

const clamp = (value: number, min: number, max: number) =>
  value < min ? min : value > max ? max : value;

const smooth = (x: number) => x * x * (3 - 2 * x);

export function createFlowParticleField(count: number): FlowParticleField {
  const safeCount = Math.max(0, Math.floor(count));
  const z = new Float32Array(safeCount);
  const seed = new Float32Array(safeCount);
  const seed3 = new Float32Array(safeCount);
  const size = new Float32Array(safeCount);
  const far = new Uint8Array(safeCount);
  const depth = new Float32Array(safeCount);
  const sighSecondWave = new Uint8Array(safeCount);
  const altSign = new Int8Array(safeCount);
  const driftRate = new Float32Array(safeCount);
  const x = new Float32Array(safeCount);
  const y = new Float32Array(safeCount);

  for (let i = 0; i < safeCount; i++) {
    const zi = (i * 0.75487766 + 0.37) % 1;
    const si = i * 2.399963;
    const sign = i % 2 ? 1 : -1;
    z[i] = zi;
    seed[i] = si;
    seed3[i] = si * 3;
    size[i] = 1.2 + 2.1 * ((i * 0.56984) % 1);
    far[i] = i % 7 === 1 ? 1 : 0;
    depth[i] = (i * 0.618) % 1;
    sighSecondWave[i] = i % 3 === 0 ? 1 : 0;
    altSign[i] = sign;
    driftRate[i] = 0.25 + 0.1 * zi;
  }

  const maxPerBin = Math.max(1, safeCount * (TRAIL_STEPS + 1));
  const binX: Float32Array[] = new Array(ALPHA_BINS);
  const binY: Float32Array[] = new Array(ALPHA_BINS);
  const binR: Float32Array[] = new Array(ALPHA_BINS);
  for (let b = 0; b < ALPHA_BINS; b++) {
    binX[b] = new Float32Array(maxPerBin);
    binY[b] = new Float32Array(maxPerBin);
    binR[b] = new Float32Array(maxPerBin);
  }

  return {
    count: safeCount,
    initialized: false,
    z,
    seed,
    seed3,
    size,
    far,
    depth,
    sighSecondWave,
    altSign,
    driftRate,
    x,
    y,
    binX,
    binY,
    binR,
    binCount: new Int32Array(ALPHA_BINS),
  };
}

export function resetFlowFieldPositions(field: FlowParticleField): void {
  field.initialized = false;
}

export function stepAndDrawFlowField(
  ctx: CanvasRenderingContext2D,
  field: FlowParticleField,
  params: FlowFrameParams,
): void {
  const {
    color,
    width,
    height,
    centerY,
    radius,
    mode,
    isExhale,
    reducedMotion = false,
    alphaScales = null,
    offsetX = null,
    offsetY = null,
  } = params;

  const centerX = params.centerX ?? width * 0.5;
  const rawVolume = reducedMotion ? 0 : params.volume;
  const time = reducedMotion ? 0 : params.time;
  const v = smooth(clamp(rawVolume, 0, 1));
  const oneMinusV = 1 - v;
  const reach = (width < height ? width : height) * 0.42;
  const follow = field.initialized ? 1 - Math.exp(-params.dt * 6) : 1;
  const allowTrails = !reducedMotion && time > 0.8;

  const family = MODE_FLOW_FAMILY[mode];
  const halfWidth = Math.min(centerX, width - centerX);
  const spread = Math.max(0, halfWidth - radius);
  const top = Math.min(centerY, radius + reach);
  const bottom = Math.min(height - centerY, radius + reach * 1.65);
  const firstWave = isExhale ? v : smooth(clamp(rawVolume / 0.75, 0, 1));
  const secondWave = isExhale ? v : smooth(clamp((rawVolume - 0.75) * 4, 0, 1));
  const {
    count, z, seed, seed3, size, far, depth, altSign, sighSecondWave,
    driftRate, x: px, y: py, binX, binY, binR, binCount,
  } = field;

  binCount.fill(0);

  for (let i = 0; i < count; i++) {
    const alphaScale = alphaScales ? alphaScales[i] : 1;
    if (alphaScale <= 0.001) continue;

    const zi = z[i];
    const si = seed[i];
    const drift = time * driftRate[i];
    const wave = Math.sin(seed3[i] + drift);
    const sinSeedDrift = Math.sin(si + drift);

    const isFar = far[i] === 1;
    const side = altSign[i];
    const noise = depth[i] - 0.5;
    const u = zi * 2 - 1;
    let pull = v;
    let tx: number;
    let ty: number;
    let fade = 1;

    switch (family) {
      case 'impulses': {
        if (mode === ModeName.Box) {
          // Four diagonal streams narrow into suspended clusters on the hold.
          const quadrant = i % 4;
          const angle = (quadrant + 0.5) * PI / 2 +
            (0.89 - 0.47 * v) * noise + wave * (0.12 - 0.09 * v);
          const range = Math.min(halfWidth / Math.abs(Math.cos(angle)), radius + reach);
          const distance = radius * (1.01 + 0.045 * sinSeedDrift) +
            (range - radius) * (0.14 + 0.82 * zi) * (isFar ? 1 : 1 - v * 0.69);
          tx = centerX + Math.cos(angle) * distance;
          ty = centerY + Math.sin(angle) * distance;
        } else {
          // Two independently timed spirals meet the rim on the second sip.
          const late = sighSecondWave[i] === 1;
          pull = late ? secondWave : firstWave;
          const angle = si + (late ? -1 : 1) * (0.86 * pull + 0.12 * wave);
          const span = (late ? 0.82 : 0.45) + 0.32 * noise;
          const distance = radius * (1.04 + 0.065 * sinSeedDrift) +
            reach * span * (1 - 0.89 * pull);
          tx = centerX + Math.cos(angle) * Math.min(distance, halfWidth * 0.95 + 8 * noise);
          ty = centerY + Math.sin(angle) * distance;
          fade = late ? 0.63 + 0.37 * pull : 1 - 0.28 * secondWave;
        }
        break;
      }
      case 'fluid': {
        // A pair of open, undulating currents. The tide reverses with the breath.
        const ocean = mode === ModeName.Ujjayi;
        const along = u * 0.87 + side * (v - 0.5) * 0.36;
        const bend = Math.sin(4.3 * along + side * time * 0.44 + 1.6 * v);
        const fold = Math.sin(7 * along - time * 0.31 + noise);
        const across = radius * (1.12 - along * along * 0.91) +
          (ocean ? 0.31 : 0.19) * reach * bend + reach * (0.15 * noise + 0.05 * fold);
        if (ocean) {
          tx = centerX + along * halfWidth;
          ty = centerY + side * across + reach * (0.34 - 0.62 * v);
        } else {
          const current = across + side * 0.09 * reach * fold;
          const clearance = radius * (0.66 + 0.31 * v) - 2 * radius * along * along;
          tx = centerX + side * Math.max(current, clearance + 9 * noise);
          ty = centerY + along * (along < 0 ? top : bottom);
        }
        break;
      }
      case 'slow-descent': {
        // Suspended dust falls across the whole field on a long exhale.
        const belly = mode === ModeName.Belly;
        const pursed = mode === ModeName.PursedLip;
        const fall = oneMinusV * reach * (0.58 + 0.65 * zi);
        const column = pursed ? 1 - 0.56 * oneMinusV * (0.5 + noise) : 1;
        tx = centerX + u * halfWidth * column * 0.94 +
          (0.08 * wave + 0.13 * sinSeedDrift * oneMinusV) * reach;
        ty = centerY - top + depth[i] * (top + bottom - reach * 0.85) +
          fall + reach * (belly ? 0.45 + 0.16 * wave : 0.08 * sinSeedDrift);
        if (belly) tx += side * reach * 0.18 * v;
        break;
      }
      case 'energetic': {
        // Buoyant sparks continue upwards between the short breath impulses.
        const fire = mode === ModeName.BreathOfFire;
        const heat = mode === ModeName.Tummo;
        const rise = (depth[i] + time * (fire ? 0.15 : heat ? 0.105 : 0.08) * (0.75 + 0.5 * zi)) % 1;
        const kick = v * (fire ? 0.21 : heat ? 0.37 : 0.5);
        const arc = Math.sin(PI * rise);
        const flank = radius * (0.18 + 0.86 * arc) + spread * (zi - 0.34) * 0.88;
        tx = centerX + side * (flank + reach * (0.08 * wave + 0.13 * kick)) +
          (heat ? 0.16 * reach * Math.sin(8 * rise + drift) : 0);
        ty = centerY + bottom - rise * (top + bottom) - reach * kick;
        fade = Math.min(1, rise * 7, (1 - rise) * 7);
        break;
      }
      case 'control': {
        const alternate = mode === ModeName.NadiShodhana;
        const transfer = alternate ? (isExhale ? -1 : 1) * Math.sin(PI * v) : 0;
        const lane = 0.5 + 0.5 * side * transfer;
        const gap = radius * 0.98 + spread * (0.18 + 0.65 * zi);
        tx = centerX + side * (gap - reach * (alternate ? 0.17 * lane : 0.06 * v) + 5 * wave);
        ty = centerY + noise * (alternate ? 2.8 : 1.55) * radius +
          reach * (alternate ? 0.48 * side * (v - 0.5) : 0.08 * oneMinusV) + 6 * sinSeedDrift;
        fade = alternate ? 0.22 + 0.78 * lane : 0.73;
        break;
      }
    }

    if (offsetX && offsetY) {
      tx += offsetX[i];
      ty += offsetY[i];
    }

    const sz = size[i];
    const alpha =
      (isFar ? 0.46 : 0.66 + 0.14 * Math.sin(drift + i) + 0.15 * pull) * alphaScale * fade;

    // A low-pass position tracks the direction of travel without a frame history.
    const nextPx = px[i] + (tx - px[i]) * follow;
    const nextPy = py[i] + (ty - py[i]) * follow;
    px[i] = nextPx;
    py[i] = nextPy;

    if (!isFar && allowTrails) {
      const dx = nextPx - tx;
      const dy = nextPy - ty;
      const lenSq = dx * dx + dy * dy;
      if (lenSq > 4 && lenSq < 3600) {
        const length = Math.sqrt(lenSq);
        const extent = length > 21 ? 21 / length : 1;
        const lenScale = length < 8 ? length * 0.125 : 1;
        const baseTrailAlpha = alpha * 0.38 * lenScale;
        const stepDx = dx * extent;
        const stepDy = dy * extent;
        for (let j = 1; j <= TRAIL_STEPS; j++) {
          const f = j * TRAIL_INV_DENOM;
          const ta = baseTrailAlpha * (1 - f);
          if (ta <= 0.005) continue;
          const bin = clamp((ta * ALPHA_BINS) | 0, 0, ALPHA_BINS - 1);
          const idx = binCount[bin]++;
          binX[bin][idx] = tx + stepDx * f;
          binY[bin][idx] = ty + stepDy * f;
          binR[bin][idx] = sz * (1 - 0.5 * f);
        }
      }
    }

    const headBin = clamp((alpha * ALPHA_BINS) | 0, 0, ALPHA_BINS - 1);
    const headIdx = binCount[headBin]++;
    binX[headBin][headIdx] = tx;
    binY[headBin][headIdx] = ty;
    binR[headBin][headIdx] = sz;
  }

  ctx.fillStyle = color;
  for (let b = 0; b < ALPHA_BINS; b++) {
    const len = binCount[b];
    if (len === 0) continue;
    ctx.globalAlpha = (b + 0.5) / ALPHA_BINS;
    ctx.beginPath();
    const bx = binX[b];
    const by = binY[b];
    const br = binR[b];
    for (let k = 0; k < len; k++) {
      const cx = bx[k];
      const cy = by[k];
      const cr = br[k];
      ctx.moveTo(cx + cr, cy);
      ctx.arc(cx, cy, cr, 0, TWO_PI);
    }
    ctx.fill();
  }

  ctx.globalAlpha = 1;
  field.initialized = true;
}
