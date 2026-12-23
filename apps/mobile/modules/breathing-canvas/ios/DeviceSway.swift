import CoreMotion

/// How the phone is being moved, as the push its motion gives to anything floating behind the screen.
struct Sway {
  /// Points per second squared.
  var x = 0.0, y = 0.0
  /// Clockwise push, per second squared, for each point of distance from the centre.
  var turn = 0.0
  var isStill: Bool { x == 0 && y == 0 && turn == 0 }
}

/// Turns the gyroscope and accelerometer into a gentle sway: the motes lag behind the phone, like dust in water.
///
/// Both readings are zero while the phone is held still, whatever its angle, and small tremors are ignored,
/// so a phone at rest leaves the motes, and the frame rate, alone. Neither reading needs a permission.
final class DeviceSway {
  private static let rotation = (tremor: 0.15, most: 5.0, push: 450.0, turn: 2.8)
  /// In g, without gravity.
  private static let acceleration = (tremor: 0.04, most: 0.8, push: 1600.0)

  private let manager = CMMotionManager()

  func run(_ on: Bool) {
    guard on != manager.isDeviceMotionActive, manager.isDeviceMotionAvailable else { return }
    if on {
      manager.deviceMotionUpdateInterval = 1.0 / 60
      manager.startDeviceMotionUpdates()
    } else {
      manager.stopDeviceMotionUpdates()
    }
  }

  func read() -> Sway {
    guard manager.isDeviceMotionActive, let motion = manager.deviceMotion else { return Sway() }
    let spin = motion.rotationRate, shove = motion.userAcceleration
    return Self.sway(spin: (spin.x, spin.y, spin.z), shove: (shove.x, shove.y))
  }

  /// Device axes: x to the right, y to the top, z out of the screen. Screen y points down.
  static func sway(spin: (x: Double, y: Double, z: Double), shove: (x: Double, y: Double)) -> Sway {
    func turning(_ value: Double) -> Double { firm(value, rotation.tremor, rotation.most) }
    func moving(_ value: Double) -> Double { firm(value, acceleration.tremor, acceleration.most) }
    return Sway(
      x: turning(spin.y) * rotation.push - moving(shove.x) * acceleration.push,
      y: turning(spin.x) * rotation.push + moving(shove.y) * acceleration.push,
      turn: turning(spin.z) * rotation.turn)
  }

  /// Zero up to `tremor`, then rises smoothly from there to `most`.
  private static func firm(_ value: Double, _ tremor: Double, _ most: Double) -> Double {
    let size = min(max(0, abs(value) - tremor), most)
    return value < 0 ? -size : size
  }
}
