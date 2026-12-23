import UIKit

/// Watches the first finger anywhere on the canvas without ever claiming the touch, so React
/// Native buttons on top keep working while the motes answer to the same finger.
final class TouchObserver: UIGestureRecognizer {
  var onBegan: ((CGPoint, TimeInterval) -> Void)?
  var onMoved: ((CGPoint, TimeInterval) -> Void)?
  var onEnded: ((CGPoint, _ cancelled: Bool) -> Void)?
  private weak var tracked: UITouch?

  init() {
    super.init(target: nil, action: nil)
    cancelsTouchesInView = false
    delaysTouchesBegan = false
    delaysTouchesEnded = false
  }

  override func canPrevent(_ other: UIGestureRecognizer) -> Bool { false }
  override func canBePrevented(by other: UIGestureRecognizer) -> Bool { false }

  override func touchesBegan(_ touches: Set<UITouch>, with event: UIEvent) {
    guard tracked == nil, let touch = touches.first else { return }
    tracked = touch
    onBegan?(touch.location(in: view), touch.timestamp)
  }

  override func touchesMoved(_ touches: Set<UITouch>, with event: UIEvent) {
    guard let tracked, touches.contains(tracked) else { return }
    onMoved?(tracked.location(in: view), tracked.timestamp)
  }

  override func touchesEnded(_ touches: Set<UITouch>, with event: UIEvent) { finish(touches, event, cancelled: false) }
  override func touchesCancelled(_ touches: Set<UITouch>, with event: UIEvent) { finish(touches, event, cancelled: true) }

  override func reset() {
    super.reset()
    if tracked != nil { onEnded?(.zero, true) }
    tracked = nil
  }

  private func finish(_ touches: Set<UITouch>, _ event: UIEvent, cancelled: Bool) {
    if let touch = tracked, touches.contains(touch) {
      tracked = nil
      onEnded?(touch.location(in: view), cancelled)
    }
    let live = event.allTouches?.contains { $0.phase != .ended && $0.phase != .cancelled } ?? false
    if !live { state = .failed }
  }
}
