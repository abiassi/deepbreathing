import Foundation

enum BreathPhase: String {
  case inhale = "Inhale"
  case inhale2 = "Inhale (Top up)"
  case holdIn = "Hold In"
  case exhale = "Exhale"
  case holdOut = "Hold Out"
  case idle = "Ready"
}

/// Mirrors `BreathRecipe` in packages/domain/src/particle-sim.ts. Values arrive from JS.
struct BreathForces {
  var pull = 0.0, push = 0.0
  var spinIn = 0.0, spinHold = 0.0, spinOut = 0.0
  var liftIn = 0.0, liftOut = 0.0
  var tide = 0.0, jet = 0.0, sided = 0.0
  var gap = 1.2, reach = 0.3, attack = 3.0
}

/// How large the orb is drawn, as a share of its full layout size.
enum OrbBody {
  static let rest = 0.6
  static let peak = 0.9
  static func scale(_ fullness: Double) -> Double { rest + (peak - rest) * fullness }
}

struct Mote {
  var x: Float
  var y: Float
  var radius: Float
  var alpha: Float
}

/// mulberry32, so a run can be replayed against the TypeScript simulation.
struct SeededRandom {
  private var state: UInt32
  init(seed: UInt32) { state = seed }
  mutating func next() -> Double {
    state = state &+ 0x6D2B_79F5
    var t = (state ^ (state >> 15)) &* (state | 1)
    t = (t &+ ((t ^ (t >> 7)) &* (t | 61))) ^ t
    return Double(t ^ (t >> 14)) / 4294967296.0
  }
}

private let tau = Double.pi * 2
private let opacityBase = 0.8
private let moteSize = 1.9
private let loose = 0.5
/// Closest motes rest to the empty orb, in its own radii. The wobble reaches about 1.13.
private let restCushion = 1.2
/// How much denser the waiting field is near the orb. 0 is even.
private let nestle = 0.45

@inline(__always) func clamp(_ n: Double, _ lo: Double, _ hi: Double) -> Double {
  n < lo ? lo : n > hi ? hi : n
}

/// Math.round: halves go up.
@inline(__always) private func jsRound(_ n: Double) -> Double { (n + 0.5).rounded(.down) }

/// Port of `createBreathSim` in packages/domain/src/particle-sim.ts, with the same storage precision
/// and the same order of random draws. Two things differ on purpose, for the smaller orb drawn here:
/// the halo gathers round `OrbBody.peak`, and motes close in on the orb as it empties. Keep the rest in step.
final class BreathField {
  struct Frame {
    var width: Double
    var height: Double
    var centerX: Double
    var centerY: Double
    var radius: Double
    var phase: BreathPhase
    var volume: Double
    var dt: Double
    var reducedMotion: Bool
  }

  let count: Int
  private var rng: SeededRandom
  private let perm = UnsafeMutablePointer<UInt8>.allocate(capacity: 512)
  private let floats: UnsafeMutablePointer<Float>
  private let doubles: UnsafeMutablePointer<Double>
  private let x, y, vx, vy, lot, response, bond, homeX, homeY, seat, tmpHomeX, tmpHomeY: UnsafeMutablePointer<Float>
  private let own: UnsafeMutablePointer<Float>
  private let dotRadius, gustOffX, gustOffY, haloNorm, drawnScale, bendPace, shelterBase: UnsafeMutablePointer<Double>
  private let floatScale, staggerArr, swellScale, berthFrac, backScale, marginScale: UnsafeMutablePointer<Double>
  private var rankA: [Int]
  private var rankB: [Int]
  private var rankAngle: [Double]
  private var rankFar: [Double]

  private var homesFor: String?
  private var started = false
  private var time = 0.0
  private var sway = 0.0
  private var lastPhase = BreathPhase.idle
  private var lastVolume = 0.0
  private var direction = 1.0, directionTarget = 1.0
  private var breath = 0.0
  private var plume = 0.0
  private var side = 1.0
  private var strength = 1.0
  private var inhale = 0.0, sip = 0.0, hold = 0.0, exhale = 0.0, rest = 1.0

  init(width: Double, height: Double, seed: UInt32) {
    let n = Int(jsRound(1.5 * clamp((width * height) / 400, 950, 2600)))
    count = n
    rng = SeededRandom(seed: seed)
    floats = .allocate(capacity: n * 13)
    floats.initialize(repeating: 0, count: n * 13)
    doubles = .allocate(capacity: n * 13)
    doubles.initialize(repeating: 0, count: n * 13)
    let f = floats, d = doubles
    x = f; y = f + n; vx = f + 2 * n; vy = f + 3 * n; lot = f + 4 * n; response = f + 5 * n; bond = f + 6 * n
    homeX = f + 7 * n; homeY = f + 8 * n; seat = f + 9 * n; tmpHomeX = f + 10 * n; tmpHomeY = f + 11 * n; own = f + 12 * n
    dotRadius = d; gustOffX = d + n; gustOffY = d + 2 * n; haloNorm = d + 3 * n; drawnScale = d + 4 * n
    bendPace = d + 5 * n; shelterBase = d + 6 * n; floatScale = d + 7 * n; staggerArr = d + 8 * n
    swellScale = d + 9 * n; berthFrac = d + 10 * n; backScale = d + 11 * n; marginScale = d + 12 * n
    rankA = Array(repeating: 0, count: n)
    rankB = Array(repeating: 0, count: n)
    rankAngle = Array(repeating: 0, count: n)
    rankFar = Array(repeating: 0, count: n)

    for i in 0..<256 { perm[i] = UInt8(i) }
    var i = 255
    while i > 0 {
      let j = Int(rng.next() * Double(i + 1))
      let swap = perm[i]
      perm[i] = perm[j]
      perm[j] = swap
      i -= 1
    }
    for i in 0..<256 { perm[256 + i] = perm[i] }

    for i in 0..<n {
      let kind = rng.next()
      let r = rng.next()
      let size = Double(Float(kind < 0.7 ? 0.6 + 0.6 * r : kind < 0.95 ? 1.2 + 1 * r : 2.4 + 1.9 * r))
      own[i] = Float(rng.next() * tau)
      let pace = Double(Float(0.4 + 1.1 * rng.next()))
      lot[i] = Float(rng.next())
      response[i] = Float(1.4 + 4.5 * rng.next())
      bond[i] = Float(rng.next() < 0.36 ? 0.12 + 0.25 * rng.next() : 0.65 + 0.5 * rng.next())
      let halo = Double(Float(1.06 + 0.95 * pow(rng.next(), 1.8)))
      let o = Double(own[i]), l = Double(lot[i])

      dotRadius[i] = max(1, moteSize * (1 + (size / 1.15 - 1) * 0.2))
      gustOffX[i] = loose * 0.7 * cos(o)
      gustOffY[i] = loose * 0.7 * sin(o)
      haloNorm[i] = (halo - 1.06) / 0.95
      drawnScale[i] = 1 + loose * 0.9 * (pace - 0.95)
      bendPace[i] = 0.7 * pace
      shelterBase[i] = 2.6 + loose * 5 * (l - 0.5)
      floatScale[i] = (0.5 + 0.5 * Double(bond[i])) * (1 + loose * 1.6 * (l - 0.5))
      staggerArr[i] = loose * 1.3 * sin(o)
      swellScale[i] = 1 + loose * (pace - 0.95)
      berthFrac[i] = 0.05 + 0.9 * o / tau
      backScale[i] = 0.45 + 1.1 * l
      marginScale[i] = 0.8 + 0.4 * l
    }
    time = rng.next() * 100
    sway = rng.next() * 20
    breath = rng.next() * 50
  }

  deinit {
    perm.deallocate()
    floats.deallocate()
    doubles.deallocate()
  }

  /// Advances the field and returns the uniform opacity of this frame.
  func advance(_ p: Frame, forces: BreathForces, mode: String) -> Double {
    let orb = p.radius / 1.08
    if !started {
      for i in 0..<count { scatter(i, p, keepOut: orb * OrbBody.rest * restCushion) }
      started = true
    }
    if !p.reducedMotion { step(p, orb * OrbBody.scale(clamp(p.volume, 0, 1)), forces, mode) }
    lastVolume = p.volume
    return opacityBase * (p.reducedMotion ? 0.95 : 1 + 0.1 * sip - 0.12 * rest)
  }

  func write(to out: UnsafeMutablePointer<Mote>, alpha: Float) {
    for i in 0..<count {
      out[i] = Mote(x: x[i], y: y[i], radius: Float(dotRadius[i]), alpha: alpha)
    }
  }

  func position(_ i: Int) -> (Float, Float) { (x[i], y[i]) }

  @inline(__always) private static func fade(_ t: Double) -> Double { t * t * t * (t * (t * 6 - 15) + 10) }

  @inline(__always) private static func grad(_ hash: UInt8, _ x: Double, _ y: Double, _ z: Double) -> Double {
    let h = hash & 15
    let u = h < 8 ? x : y
    let v = h < 4 ? y : h == 12 || h == 14 ? x : z
    return ((h & 1) == 0 ? u : -u) + ((h & 2) == 0 ? v : -v)
  }

  @inline(__always) private func noise(_ px: Double, _ py: Double, _ pz: Double) -> Double {
    let fx = px.rounded(.down), fy = py.rounded(.down), fz = pz.rounded(.down)
    let X = Int(fx) & 255, Y = Int(fy) & 255, Z = Int(fz) & 255
    let x = px - fx, y = py - fy, z = pz - fz
    let u = Self.fade(x), v = Self.fade(y), w = Self.fade(z)
    // Indices reach 511 at most: perm values are at most 255, and so are X, Y and Z, plus one.
    let A = Int(perm[X]) + Y, B = Int(perm[X + 1]) + Y
    let AA = Int(perm[A]) + Z, AB = Int(perm[A + 1]) + Z
    let BA = Int(perm[B]) + Z, BB = Int(perm[B + 1]) + Z
    let a0 = Self.grad(perm[AA], x, y, z), a1 = Self.grad(perm[BA], x - 1, y, z)
    let b0 = Self.grad(perm[AB], x, y - 1, z), b1 = Self.grad(perm[BB], x - 1, y - 1, z)
    let c0 = Self.grad(perm[AA + 1], x, y, z - 1), c1 = Self.grad(perm[BA + 1], x - 1, y, z - 1)
    let d0 = Self.grad(perm[AB + 1], x, y - 1, z - 1), d1 = Self.grad(perm[BB + 1], x - 1, y - 1, z - 1)
    let p = a0 + u * (a1 - a0), q = b0 + u * (b1 - b0)
    let r = c0 + u * (c1 - c0), s = d0 + u * (d1 - d0)
    let front = p + v * (q - p), back = r + v * (s - r)
    return front + w * (back - front)
  }

  private func scatter(_ i: Int, _ p: Frame, keepOut: Double) {
    for _ in 0..<6 {
      x[i] = Float((rng.next() * 1.1 - 0.05) * p.width)
      y[i] = Float((rng.next() * 1.1 - 0.05) * p.height)
      if hypot(Double(x[i]) - p.centerX, Double(y[i]) - p.centerY) > keepOut { break }
    }
    let dx = Double(x[i]) - p.centerX, dy = Double(y[i]) - p.centerY
    let d = hypot(dx, dy), span = 1.6 * p.radius
    let t = (d - keepOut) / span
    if t > 0, t < 1 {
      let near = (keepOut + span * t * (1 - nestle + nestle * t)) / d
      x[i] = Float(p.centerX + dx * near)
      y[i] = Float(p.centerY + dy * near)
    }
    homeX[i] = Float(Double(x[i]) / p.width)
    homeY[i] = Float(Double(y[i]) / p.height)
    seat[i] = Float(atan2(Double(y[i]) - p.centerY, Double(x[i]) - p.centerX))
  }

  /// Homes stay clear of the resting orb and at most a margin past the screen edge.
  private func settleHome(_ i: Int, _ px: Double, _ py: Double, _ p: Frame, clear: Double, margin: Double) {
    let dx = px - p.centerX, dy = py - p.centerY
    let length = hypot(dx, dy)
    let d = length == 0 ? 1 : length
    let out = max(1, clear * (1 + 0.7 * rng.next()) / d)
    func reflect(_ v: Double, _ size: Double) -> Double {
      clamp(v < -margin ? -2 * margin - v : v > size + margin ? 2 * (size + margin) - v : v, -margin, size + margin)
    }
    homeX[i] = Float(reflect(p.centerX + dx * out, p.width) / p.width)
    homeY[i] = Float(reflect(p.centerY + dy * out, p.height) / p.height)
  }

  /// Orders motes around the orb, cut opposite `facing` so both sides travel towards it without crossing.
  private func rankAround(
    _ out: inout [Int], facing: Double, _ p: Frame,
    _ xs: UnsafeMutablePointer<Float>, _ ys: UnsafeMutablePointer<Float>, _ scaleX: Double, _ scaleY: Double
  ) {
    for i in 0..<count {
      out[i] = i
      let dx = Double(xs[i]) * scaleX - p.centerX
      let dy = Double(ys[i]) * scaleY - p.centerY
      let angle = atan2(dy, dx) - facing
      rankAngle[i] = angle - tau * jsRound(angle / tau)
      rankFar[i] = dx * dx + dy * dy
    }
    out.sort { rankAngle[$0] < rankAngle[$1] }
    var k = 0
    while k < count {
      let end = min(k + 40, count)
      out[k..<end].sort { rankFar[$0] < rankFar[$1] }
      k += 40
    }
  }

  /// Hands each mote a resting place straight outward from where it is, so an exhale never criss-crosses.
  private func shareHomes(_ p: Frame, facing: Double) {
    rankAround(&rankA, facing: facing, p, x, y, 1, 1)
    rankAround(&rankB, facing: facing, p, homeX, homeY, p.width, p.height)
    for k in 0..<count {
      tmpHomeX[k] = homeX[rankB[k]]
      tmpHomeY[k] = homeY[rankB[k]]
    }
    for k in 0..<count {
      homeX[rankA[k]] = tmpHomeX[k]
      homeY[rankA[k]] = tmpHomeY[k]
    }
  }

  /// Chooses where this exhale leaves the motes.
  private func chooseHomes(_ p: Frame, aim: Double, _ recipe: BreathForces) {
    let w = p.width, h = p.height, cx = p.centerX, cy = p.centerY, R = p.radius
    let margin = recipe.reach * R
    let jet = recipe.jet != 0, sided = recipe.sided != 0
    for i in 0..<count {
      var px = rng.next() * (w + 2 * margin) - margin
      var py = rng.next() * (h + 2 * margin) - margin
      if jet, rng.next() < 0.6 {
        let angle = aim + (rng.next() + rng.next() + rng.next() - 1.5) * 0.6
        let ux = cos(angle), uy = sin(angle)
        let edge = min((ux > 0 ? w - cx : cx) / abs(ux == 0 ? 1e-6 : ux), (uy > 0 ? h - cy : cy) / abs(uy == 0 ? 1e-6 : uy))
        let far = 1.1 * R + (edge + margin - 1.1 * R) * pow(rng.next(), 0.6)
        px = cx + ux * far
        py = cy + uy * far
      } else if sided, rng.next() < 0.6 {
        px = cx + side * abs(px - cx)
      } else if !jet, !sided, homesFor != nil {
        // Rest somewhere near the last place, so breaths are related but never repeat.
        let a = rng.next() * tau, far = R * 0.7 * rng.next()
        px = Double(homeX[i]) * w + cos(a) * far
        py = Double(homeY[i]) * h + sin(a) * far
      }
      settleHome(i, px, py, p, clear: R / 1.08 * OrbBody.rest * restCushion, margin: margin)
    }
  }

  private func newBreath() {
    breath += 3 + rng.next() * 9
    directionTarget = rng.next() < 0.5 ? -1 : 1
    plume = rng.next() * tau
    side = -side
    strength = 0.85 + 0.35 * rng.next()
  }

  private func facing(_ p: Frame, _ recipe: BreathForces) -> Double {
    recipe.sided != 0
      ? (side > 0 ? 0 : Double.pi)
      : (p.width < p.height ? Double.pi / 2 : -Double.pi / 7) + 0.4 * sin(plume)
  }

  private func step(_ p: Frame, _ surface: Double, _ recipe: BreathForces, _ mode: String) {
    let w = p.width, h = p.height, cx = p.centerX, cy = p.centerY, R = p.radius, dt = p.dt, phase = p.phase
    if phase != lastPhase {
      if phase == .inhale {
        // Air drawn from one side wraps round the orb, so every mote gets a seat on the halo.
        if recipe.jet != 0 || recipe.sided != 0 {
          let from = facing(p, recipe)
          rankAround(&rankA, facing: from, p, x, y, 1, 1)
          for k in 0..<count {
            seat[rankA[k]] = Float(from - Double.pi + tau * (Double(k) / Double(count) + 0.12 * (rng.next() - 0.5)))
          }
        }
        newBreath()
      }
      if phase == .exhale {
        if homesFor != mode { homesFor = nil }
        chooseHomes(p, aim: facing(p, recipe), recipe)
        homesFor = mode
        shareHomes(p, facing: facing(p, recipe))
      }
      lastPhase = phase
    }
    time += dt
    let ease = 1 - exp(-dt * recipe.attack)
    func toward(_ value: Double, _ on: Bool) -> Double { value + ((on ? 1 : 0) - value) * ease }
    inhale = toward(inhale, phase == .inhale || phase == .inhale2)
    sip = toward(sip, phase == .inhale2)
    hold = toward(hold, phase == .holdIn)
    exhale = toward(exhale, phase == .exhale)
    rest = toward(rest, phase == .holdOut || phase == .idle)
    direction += (directionTarget - direction) * (1 - exp(-dt * 1.2))

    let draw = R * recipe.pull * inhale * strength * (1 + 1.5 * sip)
    // A real breath leaves fast and thins out as the lungs empty.
    let blow = R * recipe.push * exhale * strength * (0.45 + 0.85 * p.volume)
    let gravity = R * (recipe.liftIn * inhale + recipe.liftOut * exhale)
    let tide = R * recipe.tide
    let swell = tide * sin(time * 0.5) * 0.35 + tide * (exhale - inhale) * 0.5
    sway += dt * 0.11
    // A small screen has less room round the orb, so every mode's gap shrinks in proportion.
    let roomy = clamp((min(cx, cy, h - cy) / R - 1.08) / 0.8, 0.3, 1)
    let stand = (1.08 + max(0.01, recipe.gap - 1.08) * roomy) * 1.08
    let inner = stand * R / 1.08 * OrbBody.peak
    let margin = recipe.reach * R

    let invR = 1 / R
    let inv06R = 1 / (0.6 * R)
    let inv07R = 1 / (R * 0.7)
    let inv08R = 1 / (R * 0.8)
    let invInner = 1 / inner
    let invTau = 1 / tau
    let wMinusCx = w - cx
    let hMinusCy = h - cy
    let minEdgeCap = inner + 0.96 * R
    let halfMargin = margin * 0.5
    let quarterR = 0.25 * R
    let sway14 = sway * 1.4
    let sway15 = sway * 1.5
    let breath60 = breath + 60
    let looseInvR = loose * invR
    let dxNoiseScale = 0.7 * invR
    let holdForce = hold > 0.01 ? hold * R * 0.6 : 0
    let spinBase = direction * R * (inhale * recipe.spinIn * (1 + sip) + hold * recipe.spinHold + exhale * recipe.spinOut)
    let hasGravity = gravity != 0
    let gravityPos = gravity > 0
    let absGravity12 = 1.2 * abs(gravity)
    let blow15 = blow * 1.5
    let exhale15 = 1.5 * exhale
    let hasSwell = swell != 0
    let time035 = time * 0.35
    let time08 = time * 0.8
    let isSided = recipe.sided != 0
    let hasJetOrSided = recipe.jet != 0 || isSided
    let slideCoeff = R * 1.3 * (inhale + hold)
    let eager = max(1, recipe.attack / 4)
    let eagerInhale = inhale * eager
    let restSkin = R / 1.08 * OrbBody.rest * restCushion
    let volume = clamp(p.volume, 0, 1)
    let skinBase = surface * (restCushion + (stand - restCushion) * volume)
    let skinLot = surface * (0.2 + (0.35 * roomy - 0.2) * volume)
    let liftMin = surface * 1.16
    // After a stop, the motes gathered round the orb close in with it as it empties.
    let closing = phase == .idle ? min(0, p.volume - lastVolume) / max(dt, 0.001) * (inner - restSkin) : 0
    let closeFrom = inner + R
    let invCloseSpan = 1 / R
    let negDtRespMul = -dt * (recipe.attack > 6 || phase == .idle ? 2 : 1)

    for i in 0..<count {
      let px = Double(x[i]), py = Double(y[i])
      let dx = px - cx, dy = py - cy
      let length = (dx * dx + dy * dy).squareRoot()
      let d = length == 0 ? 1 : length
      let invD = 1 / d
      let ux = dx * invD, uy = dy * invD
      let dOverR = d * invR
      let near = min(R * invD, 1.6)
      let b = Double(bond[i])
      var tx = 0.0, ty = 0.0
      // Breath arrives in uneven streams, in different places each time.
      let gust = clamp(0.75 + 1.9 * noise(
        ux * 1.5 + breath + gustOffX[i],
        uy * 1.5 + gustOffY[i],
        sway14 + looseInvR * d), 0.12, 1.9)
      var radial = -draw * gust * (0.4 + 0.85 * near)
      if isSided {
        let face = side > 0 ? ux : -ux
        radial *= 0.25 + 1.2 * clamp(0.5 - 0.8 * face, 0, 1)
      }
      // The halo narrows where the screen is too small for it.
      let absUx = abs(ux), absUy = abs(uy)
      let ex = (ux > 0 ? wMinusCx : cx) / (absUx == 0 ? 1e-6 : absUx)
      let ey = (uy > 0 ? hMinusCy : cy) / (absUy == 0 ? 1e-6 : absUy)
      let edge = ex < ey ? ex : ey
      let span = min(edge + halfMargin, minEdgeCap) - inner
      let gather = inner + max(span, quarterR) * haloNorm[i]
      // Drawn up to the orb but never into it, then let go towards its own resting place.
      radial *= clamp((d - gather) * inv06R, 0, 1)
      var gapX = Double(homeX[i]) * w - px
      var gapY = Double(homeY[i]) * h - py
      let gapLength = (gapX * gapX + gapY * gapY).squareRoot()
      let gap = gapLength == 0 ? 1 : gapLength
      let homeward = min(blow15 * gust + absGravity12, gap * exhale15) / gap
      // A home behind the orb is reached by going round it.
      let inward = -(gapX * ux + gapY * uy)
      if inward > 0 {
        // One on this side is reached straight in, so the orb is not left with a bare ring round it.
        let homeOut = d - inward
        let aside = abs(ux * gapY - uy * gapX)
        let behind = homeOut <= 0 ? 1 : clamp(2 * aside / homeOut - 0.5, 0, 1)
        let turn = inward * behind * clamp(2.2 - d * invInner, 0, 1)
        let way: Double = ux * gapY - uy * gapX < 0 ? -1 : 1
        gapX += turn * (ux - way * uy)
        gapY += turn * (uy + way * ux)
      }
      // Neighbours curve together, each mote veers a little on its own, and none keeps the same pace.
      var drawn = radial * drawnScale[i]
      if holdForce > 0 { drawn += holdForce * clamp((gather - d) * inv07R, -1, 1) }
      let bendSwing = 2.2 * noise(dx * dxNoiseScale + breath60, dy * dxNoiseScale, sway15)
        + 0.75 * sin(time * bendPace[i] + Double(own[i]))
      let bend = loose * clamp((d - surface) * inv08R, 0.2, 1) * bendSwing
      let bendX = cos(bend), bendY = sin(bend)
      let veer = drawn * bendY
      radial = drawn * bendX
      let spin = spinBase * near
      var floatVal = 0.0
      if hasGravity {
        let shelter = 1 - clamp((gravityPos ? -uy : uy) * 2, 0, 1) * clamp(shelterBase[i] - dOverR, 0, 1)
        let below = clamp((gravityPos ? uy : -uy) * 2 + 0.5, 0, 1)
        floatVal = gravity * floatScale[i] * shelter * (1 - 0.85 * inhale * below)
      }
      tx += b * (radial * ux - (spin + veer) * uy)
      ty += b * (radial * uy + (spin + veer) * ux) + floatVal
      if hasSwell {
        let stag = staggerArr[i]
        let swellOwn = swell * swellScale[i]
        tx += swellOwn * sin(dy * invR * 1.6 + time035 + stag)
        ty += swellOwn * 0.35 * cos(dx * invR * 1.9 - time08 + stag)
      }
      if hasJetOrSided {
        let off = Double(seat[i]) - atan2(uy, ux)
        let slide = slideCoeff * clamp(2.6 - dOverR, 0, 1) * clamp(off - tau * jsRound(off * invTau), -1, 1)
        tx -= slide * uy
        ty += slide * ux
      }
      // Lift and swell let go near the edge on the inhale, each mote at its own distance so none line up there.
      let berth = R * berthFrac[i]
      let invBerth = 1 / berth
      let roomX = tx > 0 ? w - px : px, roomY = ty > 0 ? h - py : py
      tx *= 1 - inhale * clamp(1 - roomX * invBerth, 0, 1)
      ty *= 1 - inhale * clamp(1 - roomY * invBerth, 0, 1)
      // Past the edge, the inhale always brings a mote back and nothing drifts away for good.
      let inset = berth * 0.5
      let outX = px < inset ? px - inset : px > w - inset ? px - w + inset : 0
      let outY = py < inset ? py - inset : py > h - inset ? py - h + inset : 0
      if outX != 0 || outY != 0 {
        let far = (outX * outX + outY * outY).squareRoot()
        let over = far - inset - margin * marginScale[i]
        let back = (eagerInhale * (far * 1.6 + quarterR * clamp(far / inset, 0, 1)) * backScale[i]
          + (over > 0 ? 6 * over : 0)) / far
        tx -= outX * back
        ty -= outY * back
      }
      // Motes each stand off by their own distance, so the swelling orb never sweeps them into a ring.
      let skin = skinBase + skinLot * Double(lot[i])
      if d < skin {
        let out = (skin - d) * 5
        tx += ux * out
        ty += uy * out
      }
      if closing < 0 {
        let pull = closing * (0.7 + 0.45 * berthFrac[i]) * clamp((closeFrom - d) * invCloseSpan, 0, 1)
        tx += pull * ux
        ty += pull * uy
      }
      if homeward > 0 {
        tx += homeward * (gapX * bendX - gapY * bendY)
        ty += homeward * (gapY * bendX + gapX * bendY)
      }

      let follow = 1 - exp(negDtRespMul * Double(response[i]))
      vx[i] = Float(Double(vx[i]) + (tx - Double(vx[i])) * follow)
      vy[i] = Float(Double(vy[i]) + (ty - Double(vy[i])) * follow)
      x[i] = Float(px + Double(vx[i]) * dt)
      y[i] = Float(py + Double(vy[i]) * dt)
      let ox = Double(x[i]) - cx, oy = Double(y[i]) - cy
      // The orb's wobble bulges about 13% past its radius and would cover anything closer.
      let away = (ox * ox + oy * oy).squareRoot()
      let od = away == 0 ? 1 : away
      if liftMin > od {
        let lift = liftMin / od
        x[i] = Float(cx + ox * lift)
        y[i] = Float(cy + oy * lift)
      }
    }
  }
}
