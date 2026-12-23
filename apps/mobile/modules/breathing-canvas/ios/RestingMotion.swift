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
  /// Nil while the launch has not started.
  var elapsedMs: Double?
  var delayMs: Double
  var jitterMs: Double
  var durationMs: Double
  /// Rises from 0 to 1 when a touch cuts the launch short, so late motes ease in instead of popping.
  var lift: Double

  func opacity(jitter: Double) -> Double {
    let own = elapsedMs.map { clamp(($0 - delayMs - jitter * jitterMs) / max(1, durationMs), 0, 1) } ?? 0
    return own + (1 - own) * lift
  }
}

/// What the motes do between sessions: a slow float, and a gentle answer to touch. Mirrors
/// components/breathing-web/lib/resting-motion.ts.
///
/// It only displaces where a mote is drawn. `BreathField` keeps the real positions, so a touch
/// always springs back, and a session starts from the very motes that were waiting.
final class RestingMotion {
  private static let floatReach = 5.0
  private static let calmRate = 3.0
  // Critically damped, so a displaced mote returns without swinging past its place.
  private static let spring = (k: 25.0, c: 10.0)
  private static let touchRadius = 190.0
  private static let pressPush = 700.0
  private static let swirlPeak = 900.0
  private static let fullSwirlSpeed = 1400.0
  private static let orbRadius = 175.0
  private static let orbWake = 0.85
  private static let orbResidualSpeed = 45.0
  private static let orbResidualWake = 0.48
  private static let rippleStart = 30.0
  private static let rippleSpeed = 240.0
  private static let rippleBand = 120.0
  private static let ripplePush = 900.0
  static let rippleLife = 0.9

  private struct Offset {
    var x = 0.0, y = 0.0
    var vx = 0.0, vy = 0.0
  }

  private let turn: [Double]
  private let pace: [Double]
  private let jitter: [Double]
  private var offsets: [Offset]
  private var time = 0.0
  /// 1 at rest, 0 while breathing. Scales everything here, so none of it reaches a session.
  private var calm = 1.0
  private var displaced = false

  /// True until the motes have settled after a session or a touch.
  var isSettling: Bool { displaced || calm < 0.99 }

  init(count: Int, seed: UInt32) {
    var rng = SeededRandom(seed: seed)
    turn = (0..<count).map { _ in rng.next() * .pi * 2 }
    pace = (0..<count).map { _ in 0.3 + 0.7 * rng.next() }
    jitter = (0..<count).map { _ in rng.next() }
    offsets = Array(repeating: Offset(), count: count)
  }

  func step(resting: Bool, dt: Double, field: BreathField, pointer: Pointer, orb: OrbMotion, rippleAge: Double?) {
    time += dt
    calm += ((resting ? 1 : 0) - calm) * (1 - exp(-dt * Self.calmRate))
    let orbSpeed = hypot(orb.vx, orb.vy)
    let pulling = pointer.active && hypot(pointer.x - orb.x, pointer.y - orb.y) < Self.orbRadius
    let residual = !pointer.active && orbSpeed > Self.orbResidualSpeed
    guard displaced || pointer.active || residual || rippleAge != nil else { return }

    let wake = pulling ? Self.orbWake : residual ? Self.orbResidualWake * min(1, orbSpeed / 420) : 0
    let press = Self.pressPush * pointer.pressBurst
    let swirl = min(hypot(pointer.vx, pointer.vy) / Self.fullSwirlSpeed, 1)
      * Self.swirlPeak * pointer.swirl * (pointer.vx >= 0 ? 1 : -1)
    displaced = false
    for i in offsets.indices {
      var o = offsets[i]
      let (fieldX, fieldY) = field.position(i)
      let x = Double(fieldX) + o.x, y = Double(fieldY) + o.y
      var ax = 0.0, ay = 0.0
      if pointer.active {
        let dx = x - pointer.x, dy = y - pointer.y
        let d = hypot(dx, dy)
        if d < Self.touchRadius, d > 0.001 {
          let near = (1 - d / Self.touchRadius) / d
          ax += (dx * press - dy * swirl) * near
          ay += (dy * press + dx * swirl) * near
        }
      }
      let dx = x - orb.x, dy = y - orb.y
      let d = hypot(dx, dy)
      if wake > 0, d < Self.orbRadius {
        let near = wake * (1 - d / Self.orbRadius)
        ax += orb.vx * near
        ay += orb.vy * near
      }
      if let rippleAge, d > 0.001 {
        let band = 1 - min(abs(d - Self.rippleStart - Self.rippleSpeed * rippleAge) / Self.rippleBand, 1)
        let push = Self.ripplePush * band * (1 - rippleAge / Self.rippleLife) / d
        ax += dx * push
        ay += dy * push
      }
      o.vx += (ax * calm - Self.spring.k * o.x - Self.spring.c * o.vx) * dt
      o.vy += (ay * calm - Self.spring.k * o.y - Self.spring.c * o.vy) * dt
      o.x += o.vx * dt
      o.y += o.vy * dt
      if abs(o.x) + abs(o.y) > 0.05 || abs(o.vx) + abs(o.vy) > 0.5 { displaced = true }
      offsets[i] = o
    }
    if !displaced, !pointer.active, rippleAge == nil {
      for i in offsets.indices { offsets[i] = Offset() }
    }
  }

  /// Moves the motes that `BreathField` wrote to where they are drawn, and fades them in at launch.
  func apply(to motes: UnsafeMutablePointer<Mote>, fade: LaunchFade?, still: Bool) {
    if !still {
      let reach = Self.floatReach * calm
      for i in offsets.indices {
        let angle = time * pace[i] + turn[i]
        motes[i].x += Float(offsets[i].x + reach * sin(angle))
        motes[i].y += Float(offsets[i].y + reach * cos(angle * 0.8 + turn[i]))
      }
    }
    if let fade {
      for i in offsets.indices { motes[i].alpha *= Float(fade.opacity(jitter: jitter[i])) }
    }
  }
}
