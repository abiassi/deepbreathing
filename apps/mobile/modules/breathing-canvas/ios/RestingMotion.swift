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

/// How the motes answer to touch and to the phone being moved, at rest and while breathing, plus a slow float between sessions.
/// Mirrors components/breathing-web/lib/resting-motion.ts, which has no phone movement.
///
/// It only displaces where a mote is drawn. `BreathField` keeps the real positions, so a touch
/// always flows back into the breath, and a session starts from the very motes that were waiting.
final class RestingMotion {
  private static let floatReach = 5.0
  private static let calmRate = 3.0
  // Soft and just under critical damping, so motes trail the finger and drift back with a little life.
  private static let spring = (k: 10.0, c: 5.0)
  private static let touchRadius = 200.0
  private static let pressPush = 1400.0
  /// Strong enough that, against the spring, a swipe carries motes as far as the first version did.
  private static let swirlPeak = 3400.0
  /// A moving finger also opens a path. Turning alone is hard to see in a field this dense.
  private static let partPush = 3200.0
  private static let fullSwirlSpeed = 1400.0
  private static let orbRadius = 175.0
  private static let orbWake = 0.85
  private static let orbResidualSpeed = 45.0
  private static let orbResidualWake = 0.48
  private static let rippleStart = 30.0
  private static let rippleSpeed = 240.0
  private static let rippleBand = 120.0
  private static let ripplePush = 1500.0
  /// Closest a displaced mote is drawn to the orb, in orb radii. The wobble reaches about 1.13.
  private static let orbClearance = 1.16
  /// Extra clearance, different for each mote, so a dragged orb parts them instead of sweeping up a ring.
  private static let orbSpread = 0.4
  /// Beyond this distance from the orb a turn of the phone pushes no harder.
  private static let turnReach = 200.0
  /// Near motes sway further than far ones, and the breath stays readable while the phone moves.
  private static let depth = (far: 0.5, near: 1.3)
  private static let swayWhileBreathing = 0.5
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
  /// 1 at rest, 0 while breathing. Scales the float only.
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

  /// `body` is the orb's drawn radius, and `carried` how far it is from home.
  func step(
    resting: Bool, dt: Double, field: BreathField, pointer: Pointer, orb: OrbMotion, body: Double, carried: Double,
    rippleAge: Double?, sway: Sway
  ) {
    time += dt
    calm += ((resting ? 1 : 0) - calm) * (1 - exp(-dt * Self.calmRate))
    let orbSpeed = hypot(orb.vx, orb.vy)
    let pulling = pointer.active && hypot(pointer.x - orb.x, pointer.y - orb.y) < Self.orbRadius
    let residual = !pointer.active && orbSpeed > Self.orbResidualSpeed
    guard displaced || pointer.active || residual || carried > 0.5 || rippleAge != nil || !sway.isStill else { return }

    let wake = pulling ? Self.orbWake : residual ? Self.orbResidualWake * min(1, orbSpeed / 420) : 0
    let stir = min(hypot(pointer.vx, pointer.vy) / Self.fullSwirlSpeed, 1) * pointer.swirl
    let press = Self.pressPush * pointer.pressBurst + Self.partPush * stir
    let swirl = Self.swirlPeak * stir * (pointer.vx >= 0 ? 1 : -1)
    let solid = body * Self.orbClearance
    let spread = body * Self.orbSpread * min(1, carried / 40)
    let give = Self.swayWhileBreathing + (1 - Self.swayWhileBreathing) * calm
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
      if !sway.isStill {
        let near = give * (Self.depth.far + (Self.depth.near - Self.depth.far) * jitter[i])
        let turn = sway.turn * min(1, Self.turnReach / max(d, 1))
        ax += (sway.x - dy * turn) * near
        ay += (sway.y + dx * turn) * near
      }
      if let rippleAge, d > 0.001 {
        let band = 1 - min(abs(d - Self.rippleStart - Self.rippleSpeed * rippleAge) / Self.rippleBand, 1)
        let push = Self.ripplePush * band * (1 - rippleAge / Self.rippleLife) / d
        ax += dx * push
        ay += dy * push
      }
      o.vx += (ax - Self.spring.k * o.x - Self.spring.c * o.vx) * dt
      o.vy += (ay - Self.spring.k * o.y - Self.spring.c * o.vy) * dt
      o.x += o.vx * dt
      o.y += o.vy * dt
      // Nothing is ever drawn under the orb, wherever it is dragged or however fast it swells.
      let ox = Double(fieldX) + o.x - orb.x, oy = Double(fieldY) + o.y - orb.y
      let away = hypot(ox, oy), stand = solid + spread * jitter[i]
      if away < stand, away > 0.001 {
        let ux = ox / away, uy = oy / away
        o.x += ux * (stand - away)
        o.y += uy * (stand - away)
        let inward = min(0, o.vx * ux + o.vy * uy)
        o.vx -= inward * ux
        o.vy -= inward * uy
      }
      if abs(o.x) + abs(o.y) > 0.05 || abs(o.vx) + abs(o.vy) > 0.5 { displaced = true }
      offsets[i] = o
    }
    if !displaced, !pointer.active, rippleAge == nil, sway.isStill {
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
