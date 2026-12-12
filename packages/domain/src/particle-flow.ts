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
  seed2: Float32Array;
  seed3: Float32Array;
  sin4Seed: Float32Array;
  cosSeed: Float32Array;
  size: Float32Array;
  far: Uint8Array;
  farYRatio: Float32Array;
  sighSecondWave: Uint8Array;
  altSign: Int8Array;
  driftRate: Float32Array;
  relaxLiftFactor: Float32Array;
  coherentTurnFactor: Float32Array;
  sighTurnFactor: Float32Array;
  reachFactor: Float32Array;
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
  const seed2 = new Float32Array(safeCount);
  const seed3 = new Float32Array(safeCount);
  const sin4Seed = new Float32Array(safeCount);
  const cosSeed = new Float32Array(safeCount);
  const size = new Float32Array(safeCount);
  const far = new Uint8Array(safeCount);
  const farYRatio = new Float32Array(safeCount);
  const sighSecondWave = new Uint8Array(safeCount);
  const altSign = new Int8Array(safeCount);
  const driftRate = new Float32Array(safeCount);
  const relaxLiftFactor = new Float32Array(safeCount);
  const coherentTurnFactor = new Float32Array(safeCount);
  const sighTurnFactor = new Float32Array(safeCount);
  const reachFactor = new Float32Array(safeCount);
  const x = new Float32Array(safeCount);
  const y = new Float32Array(safeCount);

  for (let i = 0; i < safeCount; i++) {
    const zi = (i * 0.75487766) % 1;
    const si = i * 2.399963;
    const sign = i % 2 ? 1 : -1;
    z[i] = zi;
    seed[i] = si;
    seed2[i] = si * 2;
    seed3[i] = si * 3;
    sin4Seed[i] = Math.sin(4 * si);
    cosSeed[i] = Math.cos(si);
    size[i] = 1.2 + 2.1 * ((i * 0.56984) % 1);
    far[i] = i % 4 === 1 ? 1 : 0;
    farYRatio[i] = (i * 0.618) % 1;
    sighSecondWave[i] = i % 3 === 0 ? 1 : 0;
    altSign[i] = sign;
    driftRate[i] = 0.25 + 0.1 * zi;
    relaxLiftFactor[i] = 0.35 + zi * 0.48;
    coherentTurnFactor[i] = (0.52 + zi * 0.25) * sign;
    sighTurnFactor[i] = 0.32 + zi * 0.28;
    reachFactor[i] = 0.09 + zi * 1.28;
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
    seed2,
    seed3,
    sin4Seed,
    cosSeed,
    size,
    far,
    farYRatio,
    sighSecondWave,
    altSign,
    driftRate,
    relaxLiftFactor,
    coherentTurnFactor,
    sighTurnFactor,
    reachFactor,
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

  // Hoist per-frame mode scalars outside the particle loop.
  const sighPullFirst =
    mode === ModeName.Sigh && !isExhale ? smooth(clamp(rawVolume / 0.75, 0, 1)) : v;
  const sighPullSecond =
    mode === ModeName.Sigh && !isExhale ? smooth(clamp((rawVolume - 0.75) * 4, 0, 1)) : v;
  const coherentDelta = v - 0.5;
  const ujjayiPhase = time * 0.65 + v * PI;
  const ujjayiAmp = 0.24 * reach;
  const bellyLift = reach * (0.68 - v * 0.55);
  const pursedStretch = 0.72 + v * 0.28;
  const energeticPull = v * 0.45;
  const energeticLift = -energeticPull * reach * 0.45;
  const buteykoPull = v * 0.36;
  const relaxBase = oneMinusV * reach;
  const farLift = v * 32;

  const {
    count,
    z,
    seed,
    seed2,
    seed3,
    sin4Seed,
    cosSeed,
    size,
    far,
    farYRatio,
    sighSecondWave,
    driftRate,
    relaxLiftFactor,
    coherentTurnFactor,
    sighTurnFactor,
    reachFactor,
    x: px,
    y: py,
    binX,
    binY,
    binR,
    binCount,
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

    let pull = v;
    let turn = 0.24 * v * wave;
    let lift = 0;
    let stretch = 1;

    switch (mode) {
      case ModeName.Box:
        // Four loose banks settle near the ring at the end of the inhale.
        turn = v * (0.21 * sin4Seed[i] + 0.08 * Math.sin(drift));
        break;
      case ModeName.Sigh:
        // The second group arrives only on the short top-up.
        if (!isExhale) {
          pull = sighSecondWave[i] ? sighPullSecond : sighPullFirst;
        }
        turn = pull * sighTurnFactor[i];
        break;
      case ModeName.Relax:
        lift = relaxBase * relaxLiftFactor[i];
        turn = 0.25 * sinSeedDrift * oneMinusV;
        break;
      case ModeName.Coherent:
        turn = coherentTurnFactor[i] * coherentDelta;
        stretch = 1 + 0.12 * Math.sin(seed2[i] + drift);
        break;
      case ModeName.Ujjayi:
        lift = ujjayiAmp * Math.sin(seed2[i] + ujjayiPhase);
        break;
      case ModeName.Belly:
        lift = bellyLift;
        break;
      case ModeName.NadiShodhana:
        turn = 0.42 * v * cosSeed[i];
        break;
      case ModeName.PursedLip:
        stretch = pursedStretch;
        break;
      case ModeName.Buteyko:
        pull = buteykoPull;
        break;
      case ModeName.WimHof:
      case ModeName.Tummo:
      case ModeName.BreathOfFire:
        pull = energeticPull;
        lift = energeticLift;
        break;
    }

    const isFar = far[i] === 1;
    let tx: number;
    let ty: number;

    if (isFar) {
      tx = width * zi + 15 * wave;
      ty = height * farYRatio[i] + 18 * sinSeedDrift - farLift;
    } else {
      const a = si + turn + 0.095 * sinSeedDrift + 0.05 * wave;
      const distance =
        radius * (0.95 + 0.08 * wave) +
        reach * reachFactor[i] * (1 - 0.8 * pull);
      tx = centerX + Math.cos(a) * distance * stretch;
      ty = centerY + Math.sin(a) * distance + lift;
    }

    if (offsetX && offsetY) {
      tx += offsetX[i];
      ty += offsetY[i];
    }

    const sz = size[i];
    const alpha =
      (isFar ? 0.46 : 0.66 + 0.14 * Math.sin(drift + i) + 0.15 * pull) * alphaScale;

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
