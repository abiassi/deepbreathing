import Foundation

struct Pointer {
  var active = false
  var x = 0.0, y = 0.0
  var vx = 0.0, vy = 0.0
  var pressBurst = 0.0
  var swirl = 0.0
}

struct OrbMotion {
  var x = 0.0, y = 0.0
  var vx = 0.0, vy = 0.0
}

/// Launch opacity: every mote fades in on its own delay from one shared start time.
struct LaunchFade {
  var elapsedMs: Double?
  var settled: Bool
  var baseDelayMs: Double
  var jitterMs: Double
  var durationMs: Double
}

/// The resting motes that drift around the orb and answer to touch. Ports `Particle` in
/// components/breathing-web/components/ParticleBackground.tsx. That code eases by a fixed amount
/// per 60 fps frame; here the same rates are expressed per second so 120 Hz does not double them.
final class IdleField {
  private struct Particle {
    var x: Double, y: Double
    var size: Double
    var speedX: Double, speedY: Double
    var alpha: Double
    var targetAlpha: Double
    var jitter: Double
    var fading: Bool
    var vx = 0.0, vy = 0.0
    var heat = 0.0
  }

  private static let influenceRadius = 190.0
  private static let pressPush = 1400.0
  private static let swirlPeak = 1900.0
  private static let orbPullRadius = 175.0
  private static let orbWake = 0.85
  private static let orbResidualSpeed = 45.0
  private static let orbResidualWake = 0.48
  private static let rippleStart = 30.0
  private static let rippleSpeed = 240.0
  private static let rippleBand = 120.0
  private static let rippleAmp = 1500.0
  static let rippleLife = 0.9

  private var rng: SeededRandom
  private var particles: [Particle] = []
  private var radialSpeed = 0.0
  private var driftSpeed = 12.0
  var count: Int { particles.count }
  private(set) var isFading = false

  init(width: Double, height: Double, reducedMotion: Bool, seed: UInt32) {
    rng = SeededRandom(seed: seed)
    let base = width < 768 || height < 768 ? 46 : 76
    for _ in 0..<(reducedMotion ? base / 2 : base) {
      particles.append(Particle(
        x: rng.next() * width, y: rng.next() * height, size: rng.next() * 3 + 1,
        speedX: rng.next() * 0.5 - 0.25, speedY: rng.next() * 0.5 - 0.25,
        alpha: 0, targetAlpha: rng.next() * 0.5 + 0.1, jitter: rng.next(), fading: true))
    }
  }

  func scatter(width: Double, height: Double) {
    for i in particles.indices {
      particles[i].x = rng.next() * width
      particles[i].y = rng.next() * height
      particles[i].vx = 0
      particles[i].vy = 0
      particles[i].heat = 0
      particles[i].alpha = max(particles[i].alpha, 0.35)
    }
  }

  func step(
    phase: BreathPhase, speed: Double, dt: Double, width: Double, height: Double,
    centerX: Double, centerY: Double, pointer: Pointer, orb: OrbMotion,
    rippleAge: Double?, launch: LaunchFade, reducedMotion: Bool
  ) {
    let frames = dt * 60
    var targetRadial = 0.0, targetDrift = 18.0
    switch phase {
    case .inhale: (targetRadial, targetDrift) = (-210, 30)
    case .exhale: (targetRadial, targetDrift) = (72, 30)
    case .holdIn, .holdOut: targetDrift = 36
    case .inhale2, .idle: break
    }
    let smoothing = 1 - pow(0.95, frames)
    radialSpeed += (targetRadial * speed - radialSpeed) * smoothing
    driftSpeed += (targetDrift - driftSpeed) * smoothing
    let decay = max(0, 1 - 4 * dt)
    isFading = false

    for i in particles.indices {
      var p = particles[i]
      if p.fading {
        applyLaunch(&p, launch)
        isFading = isFading || p.fading
      } else if p.alpha < 0.5 {
        p.alpha += 0.01 * frames
      }

      let dx = p.x - centerX, dy = p.y - centerY
      let dist = hypot(dx, dy)
      if dist > 0.1 {
        p.x += dx / dist * radialSpeed * dt
        p.y += dy / dist * radialSpeed * dt
      }
      p.x += p.speedX * driftSpeed * dt
      p.y += p.speedY * driftSpeed * dt

      if !reducedMotion {
        applyPointer(&p, pointer, dt, frames)
        applyOrb(&p, orb, pointer, dt)
      }
      p.vx *= decay
      p.vy *= decay
      p.x += p.vx * dt
      p.y += p.vy * dt

      if radialSpeed < -1, dist < 30 {
        switch Int(rng.next() * 4) {
        case 0: (p.x, p.y) = (rng.next() * width, 0)
        case 1: (p.x, p.y) = (width, rng.next() * height)
        case 2: (p.x, p.y) = (rng.next() * width, height)
        default: (p.x, p.y) = (0, rng.next() * height)
        }
        p.alpha = 0
      } else if radialSpeed > 1, p.x < 0 || p.x > width || p.y < 0 || p.y > height {
        let angle = rng.next() * .pi * 2, radius = rng.next() * 50
        p.x = centerX + cos(angle) * radius
        p.y = centerY + sin(angle) * radius
        p.alpha = 0
      } else {
        if p.x < 0 { p.x = width } else if p.x > width { p.x = 0 }
        if p.y < 0 { p.y = height } else if p.y > height { p.y = 0 }
      }

      if let rippleAge { applyRipple(&p, orb, rippleAge, dt) }
      particles[i] = p
    }
  }

  func write(to out: UnsafeMutablePointer<Mote>, opacity: Double) {
    for (i, p) in particles.enumerated() {
      let alpha = clamp(p.alpha + p.heat * 0.45, 0, 0.92)
      let shown = p.fading && p.alpha <= 0 ? 0 : alpha
      out[i] = Mote(x: Float(p.x), y: Float(p.y), radius: Float(p.size + p.heat * 1.4), alpha: Float(shown * opacity))
    }
  }

  private func applyLaunch(_ p: inout Particle, _ launch: LaunchFade) {
    if launch.settled {
      p.alpha = p.targetAlpha
      p.fading = false
      return
    }
    guard let elapsed = launch.elapsedMs else {
      p.alpha = 0
      return
    }
    let progress = clamp((elapsed - launch.baseDelayMs - p.jitter * launch.jitterMs) / max(1, launch.durationMs), 0, 1)
    p.alpha = p.targetAlpha * progress
    if progress >= 1 { p.fading = false }
  }

  private func applyPointer(_ p: inout Particle, _ pointer: Pointer, _ dt: Double, _ frames: Double) {
    guard pointer.active else { return }
    let dx = p.x - pointer.x, dy = p.y - pointer.y
    let dist = hypot(dx, dy)
    guard dist < Self.influenceRadius, dist > 0.001 else {
      p.heat = max(0, p.heat - 0.02 * frames)
      return
    }
    let ux = dx / dist, uy = dy / dist
    let falloff = 1 - dist / Self.influenceRadius
    p.heat = max(p.heat, falloff)
    if pointer.pressBurst > 0 {
      p.vx += ux * Self.pressPush * pointer.pressBurst * falloff * dt
      p.vy += uy * Self.pressPush * pointer.pressBurst * falloff * dt
    }
    if pointer.swirl > 0 {
      let speed = min(hypot(pointer.vx, pointer.vy), 1400)
      let push = (speed / 1400) * Self.swirlPeak * pointer.swirl * falloff * dt * (pointer.vx >= 0 ? 1 : -1)
      p.vx += -uy * push
      p.vy += ux * push
    }
  }

  private func applyOrb(_ p: inout Particle, _ orb: OrbMotion, _ pointer: Pointer, _ dt: Double) {
    let dx = p.x - orb.x, dy = p.y - orb.y
    let dist = hypot(dx, dy)
    guard dist < Self.orbPullRadius, dist > 0.001 else { return }
    let falloff = 1 - dist / Self.orbPullRadius
    let orbSpeed = hypot(orb.vx, orb.vy)
    let pulling = pointer.active && hypot(pointer.x - orb.x, pointer.y - orb.y) < Self.orbPullRadius
    let residual = !pointer.active && orbSpeed > Self.orbResidualSpeed
    if pulling || residual {
      let wake = pulling ? Self.orbWake : Self.orbResidualWake * min(1, orbSpeed / 420)
      p.vx += orb.vx * wake * falloff * dt
      p.vy += orb.vy * wake * falloff * dt
      if residual { p.heat = max(p.heat, falloff * 0.25) }
    } else if !pointer.active {
      p.vx += dx / dist * 70 * falloff * dt
      p.vy += dy / dist * 70 * falloff * dt
    }
  }

  private func applyRipple(_ p: inout Particle, _ orb: OrbMotion, _ age: Double, _ dt: Double) {
    let dx = p.x - orb.x, dy = p.y - orb.y
    let dist = hypot(dx, dy)
    let ring = Self.rippleStart + Self.rippleSpeed * age
    let band = 1 - min(abs(dist - ring) / Self.rippleBand, 1)
    guard band > 0, dist > 0.001 else { return }
    let kick = Self.rippleAmp * band * (1 - age / Self.rippleLife)
    p.vx += dx / dist * kick * dt
    p.vy += dy / dist * kick * dt
    p.heat = max(p.heat, band * 0.85)
  }
}
