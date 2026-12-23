import ExpoModulesCore
import UIKit

/// Lets touches fall through to whatever is underneath, except on its subviews.
private final class PassthroughView: UIView {
  override func hitTest(_ point: CGPoint, with event: UIEvent?) -> UIView? {
    let hit = super.hitTest(point, with: event)
    return hit === self ? nil : hit
  }
}

/// CADisplayLink retains its target, so the view is held weakly.
private final class DisplayLinkProxy: NSObject {
  weak var view: BreathingCanvasView?
  init(_ view: BreathingCanvasView) { self.view = view }
  @objc func tick(_ link: CADisplayLink) { view?.tick(link) }
}

/// The whole breathing surface: background, motes, atmosphere, ring, halo and orb.
///
/// JavaScript sends a schedule when a session starts, pauses or changes pace. Everything that
/// moves is then computed here on each display refresh, and JavaScript only hears about phase
/// boundaries. The first React child sits under the orb, the others ride on top of it.
final class BreathingCanvasView: ExpoView {
  let onReady = EventDispatcher()
  let onLaunchTouch = EventDispatcher()
  let onOrbPress = EventDispatcher()
  let onOrbDrag = EventDispatcher()
  let onSegment = EventDispatcher()
  let onDeadline = EventDispatcher()

  var themeColor = Rgb(0, 0, 0)
  var canvasColor = Rgb(1, 1, 1)
  var dark = false
  var darkLift = 0.0
  var reduceMotion = false
  var mode = ""
  var forces = BreathForces()
  var progress: ProgressRecord?
  var launch = LaunchRecord()

  /// One origin per launch, so a remount continues the morph and the same resting motes.
  private static let epoch = CACurrentMediaTime()
  private static let seed = UInt32.random(in: 1...UInt32.max)

  // Drag springs, in points per second squared. The return is slower and close to critical damping.
  private static let dragSpring = (k: 220.0, c: 12.0)
  private static let returnSpring = (k: 55.0, c: 12.0)
  private static let haloSpring = (k: 90.0, c: 14.0)
  private static let haloLagPerSpeed = 0.035
  private static let haloLagMax = 22.0
  private static let haloStretchMax = 0.18
  private static let haloStretchSpeed = 4500.0
  private static let haloSettleSpeed = 32.0
  private static let haloOpacity = (base: 0.32, peak: 0.45)
  private static let moteOpacity = 0.7
  private static let stirFade = 5.0
  private static let idleSeconds = 4.0
  /// Critically damped, per second. The orb is back at rest about half a second after a stop.
  private static let settleRate = 9.0
  /// Seconds for motes to finish fading in when a touch cuts the launch short.
  private static let launchLiftSeconds = 0.35
  // The triangle clears before the label arrives, and waits for the label to go before it returns.
  // The label's half of this is in breathing-native/OrbLabel.tsx.
  private static let playExit = 0.2
  private static let playReturn = (delay: 0.12, duration: 0.4)

  // React Native owns the view's own background and clears it on updates.
  private let backdrop = CALayer()
  private let under = PassthroughView()
  private let over = PassthroughView()
  private let atmosphere = CAGradientLayer()
  private let ringGroup = CALayer()
  private let ring = CALayer()
  private let dot = CALayer()
  private let ball = CALayer()
  private let halo = CALayer()
  private let orbLayer = CAShapeLayer()
  private let play = CAShapeLayer()
  private var renderer: MoteRenderer?
  private var link: CADisplayLink?
  private let observer = TouchObserver()
  private let deviceSway = DeviceSway()

  private var orbCenter = CGPoint.zero
  private var orbSize = 0.0
  private var haloImage: HaloImage?
  private var paintedColor: Rgb?
  private var paintedBackground: Rgb?
  private var paintedDark: Bool?
  private var layoutSize = CGSize.zero

  private var timeline: BreathTimeline?
  private var deadlineSent = false
  private var phase = BreathPhase.idle
  /// Orb fullness on screen, and how fast it is changing per second.
  private var scale = 0.0
  private var scaleVelocity = 0.0
  /// How far the orb was from the schedule when it joined it. It fades out over that first segment.
  private var carry = 0.0
  private var joining = false
  private var dotAngle = 0.0
  private var dotOpacity = 0.0

  private var field: BreathField?
  private var resting: RestingMotion?
  private var launchLift = 0.0
  private var motesShown = false
  private var moteColor: Rgb?
  private var lastActivity = CACurrentMediaTime()

  private var pointer = Pointer()
  private var pointerTime = 0.0
  private var dragging = false
  private var dragStart = CGPoint.zero
  private var touchStart = CGPoint.zero
  private var dragDistance = 0.0
  private var ballTarget = CGPoint.zero
  private var orbMotion = OrbMotion()
  private var springing = false
  private var returning = false
  private var ringOffset = CGPoint.zero
  private var ringTarget = CGPoint.zero
  private var haloMotion = OrbMotion()
  private var stretch = (value: 0.0, velocity: 0.0)
  private var haloMoving = false
  private var rippleStart: Double?

  private var playShown = 1.0
  private var playWait = 0.0
  private var lastTarget: Double?
  private var readyTicks = 0
  private var breathingStats = FrameStats(label: "breathing")
  private var waitingStats = FrameStats(label: "waiting")

  required init(appContext: AppContext? = nil) {
    super.init(appContext: appContext)
    clipsToBounds = true
    layer.addSublayer(backdrop)
    renderer = MoteRenderer { [weak self] in self?.wake() }
    if let motes = renderer?.layer {
      motes.opacity = Float(Self.moteOpacity)
      layer.addSublayer(motes)
    }

    // The chips sit below the light of the orb, as on the web.
    addSubview(under)
    atmosphere.type = .radial
    atmosphere.startPoint = CGPoint(x: 0.5, y: 0.5)
    // CSS sizes a radial gradient to its farthest corner, which is the half diagonal.
    atmosphere.endPoint = CGPoint(x: 0.5 + 0.5.squareRoot(), y: 0.5 + 0.5.squareRoot())
    layer.addSublayer(atmosphere)

    ring.borderWidth = 1
    ring.opacity = 0.3
    ring.addSublayer(dot)
    ringGroup.addSublayer(ring)
    layer.addSublayer(ringGroup)

    play.fillColor = UIColor.white.cgColor
    play.strokeColor = UIColor.white.cgColor
    play.lineJoin = .round
    play.shadowColor = UIColor.black.cgColor
    play.shadowOffset = CGSize(width: 0, height: 3)
    play.shadowRadius = 2.5
    play.shadowOpacity = 0.13
    let triangle = CGMutablePath()
    let unit = 64.0 / 24.0
    triangle.addLines(between: [(6, 3), (20, 12), (6, 21)].map { CGPoint(x: $0.0 * unit, y: $0.1 * unit) })
    triangle.closeSubpath()
    play.path = triangle
    play.lineWidth = 2 * unit
    play.bounds = CGRect(x: 0, y: 0, width: 64, height: 64)
    play.position = CGPoint(x: 4, y: 0)

    ball.addSublayer(halo)
    ball.addSublayer(orbLayer)
    ball.addSublayer(play)
    layer.addSublayer(ball)
    addSubview(over)

    observer.onBegan = { [weak self] in self?.touchBegan($0, $1) }
    observer.onMoved = { [weak self] in self?.touchMoved($0, $1) }
    observer.onEnded = { [weak self] in self?.touchEnded($0, cancelled: $1) }
    addGestureRecognizer(observer)

    let center = NotificationCenter.default
    center.addObserver(self, selector: #selector(suspend), name: UIApplication.didEnterBackgroundNotification, object: nil)
    center.addObserver(self, selector: #selector(resumeDrawing), name: UIApplication.willEnterForegroundNotification, object: nil)
  }

  deinit { link?.invalidate() }

  // MARK: - React children

  override func mountChildComponentView(_ child: UIView, index: Int) {
    if index == 0 { under.insertSubview(child, at: 0) } else { over.insertSubview(child, at: index - 1) }
  }

  override func unmountChildComponentView(_ child: UIView, index: Int) { child.removeFromSuperview() }

  // MARK: - Lifecycle

  override func didMoveToWindow() {
    super.didMoveToWindow()
    link?.invalidate()
    link = nil
    updateDeviceSway()
    guard window != nil else { return }
    let link = CADisplayLink(target: DisplayLinkProxy(self), selector: #selector(DisplayLinkProxy.tick))
    link.add(to: .main, forMode: .common)
    self.link = link
    wake()
  }

  /// Metal work is not allowed in the background.
  @objc private func suspend() {
    link?.isPaused = true
    deviceSway.run(false)
  }
  @objc private func resumeDrawing() {
    lastTarget = nil
    wake()
    // The app still counts as in the background during this notification.
    link?.isPaused = false
    updateDeviceSway(inBackground: false)
  }

  private func updateDeviceSway(inBackground: Bool = UIApplication.shared.applicationState == .background) {
    deviceSway.run(window != nil && !reduceMotion && !inBackground)
  }

  private func wake() {
    lastActivity = CACurrentMediaTime()
    if UIApplication.shared.applicationState != .background { link?.isPaused = false }
  }

  override func layoutSubviews() {
    super.layoutSubviews()
    under.frame = bounds
    over.bounds = bounds
    over.center = CGPoint(x: bounds.midX, y: bounds.midY)
    guard bounds.size != layoutSize, bounds.width > 0, bounds.height > 0 else { return }
    layoutSize = bounds.size
    let width = Double(bounds.width), height = Double(bounds.height)
    CATransaction.begin()
    CATransaction.setDisableActions(true)
    let side = min(2 * bounds.width, 1.15 * bounds.height)
    atmosphere.bounds = CGRect(x: 0, y: 0, width: side, height: side)
    backdrop.frame = bounds
    renderer?.layer.frame = bounds
    CATransaction.commit()
    let field = BreathField(width: width, height: height, seed: Self.seed)
    self.field = field
    resting = RestingMotion(count: field.count, seed: Self.seed)
    let pixels = window?.screen.scale ?? traitCollection.displayScale
    renderer?.resize(to: bounds.size, scale: max(1, pixels), capacity: field.count)
    wake()
  }

  // MARK: - Props

  func setOrb(_ orb: OrbRecord?) {
    guard let orb, orb.size > 0 else { return }
    orbCenter = CGPoint(x: orb.x, y: orb.y)
    if orb.size != orbSize {
      orbSize = orb.size
      haloImage = HaloImage(orbSize: orb.size)
      paintedColor = nil
    }
  }

  func setTimeline(_ record: TimelineRecord?) {
    // An unrelated render can deliver the same schedule again. It must not rewind.
    guard record?.id != timeline?.id else { return }
    let next = record.flatMap(BreathTimeline.init)
    // A resume can catch the orb still settling. It breathes on from there.
    joining = timeline == nil || carry != 0
    if next == nil, timeline != nil { playWait = Self.playReturn.delay }
    timeline = next
    deadlineSent = false
  }

  func propsDidChange() {
    paint()
    updateDeviceSway()
    wake()
  }

  private func paint() {
    CATransaction.begin()
    CATransaction.setDisableActions(true)
    defer { CATransaction.commit() }

    let background = timeline == nil ? canvasColor : canvasColor.mixed(with: themeColor, 0x1a / 255.0)
    if background != paintedBackground {
      if paintedBackground != nil {
        let fade = CABasicAnimation(keyPath: "backgroundColor")
        fade.fromValue = backdrop.presentation()?.backgroundColor ?? backdrop.backgroundColor
        fade.duration = 1
        fade.timingFunction = CAMediaTimingFunction(controlPoints: 0.4, 0, 0.2, 1)
        backdrop.add(fade, forKey: "background")
      }
      backdrop.backgroundColor = background.cgColor()
      paintedBackground = background
    }

    guard themeColor != paintedColor || dark != paintedDark else { return }
    let stops: [(Double, Double, Double)] = [
      (0, 0.16, 0.09), (0.14, 0.13, 0.075), (0.28, 0.09, 0.052), (0.42, 0.055, 0.032), (0.56, 0.028, 0.016),
      (0.70, 0.01, 0.006), (0.707, 0, 0),
    ]
    atmosphere.locations = stops.map { NSNumber(value: $0.0) }
    atmosphere.colors = stops.map { themeColor.cgColor(alpha: dark ? $0.1 : $0.2) }
    ring.borderColor = themeColor.cgColor(alpha: 0x55 / 255.0)
    dot.contents = DotImage.image(themeColor)
    dot.bounds = CGRect(x: 0, y: 0, width: DotImage.side, height: DotImage.side)
    if let haloImage {
      halo.contents = haloImage.image(themeColor)
      halo.bounds = CGRect(origin: .zero, size: haloImage.size)
      paintedColor = themeColor
    }
    paintedDark = dark
  }

  // MARK: - Touch

  private var ballCenter: CGPoint { CGPoint(x: orbCenter.x + orbMotion.x, y: orbCenter.y + orbMotion.y) }
  private var bodyScale: Double { OrbBody.scale(scale) }

  private func orbContains(_ point: CGPoint) -> Bool {
    let local = CGPoint(
      x: (point.x - ballCenter.x) / bodyScale + orbSize / 2, y: (point.y - ballCenter.y) / bodyScale + orbSize / 2)
    return orbLayer.path?.contains(local) ?? false
  }

  private func touchBegan(_ point: CGPoint, _ time: TimeInterval) {
    wake()
    if !launch.settled { onLaunchTouch() }
    if !reduceMotion {
      pointer = Pointer(active: true, x: point.x, y: point.y, pressBurst: 1)
      pointerTime = time
    }
    guard orbSize > 0, hypot(point.x - ballCenter.x, point.y - ballCenter.y) <= orbSize / 2 + 12 else { return }
    dragging = true
    dragStart = point
    touchStart = point
    dragDistance = 0
    onOrbDrag(["action": "grab"])
  }

  private func touchMoved(_ point: CGPoint, _ time: TimeInterval) {
    wake()
    if pointer.active {
      let dt = max(time - pointerTime, 0.001)
      pointerTime = time
      pointer.vx = pointer.vx * 0.6 + (point.x - pointer.x) / dt * 0.4
      pointer.vy = pointer.vy * 0.6 + (point.y - pointer.y) / dt * 0.4
      pointer.x = point.x
      pointer.y = point.y
      pointer.swirl = min(1, pointer.swirl + 0.35)
      pointer.pressBurst = max(0, pointer.pressBurst - 0.35)
    }
    guard dragging else { return }
    dragDistance = max(dragDistance, hypot(point.x - touchStart.x, point.y - touchStart.y))
    guard dragDistance > 4 else { return }
    // Catching the orb on its way home continues from where it is.
    if returning { dragStart = CGPoint(x: point.x - orbMotion.x, y: point.y - orbMotion.y) }
    returning = false
    springing = true
    ballTarget = CGPoint(x: point.x - dragStart.x, y: point.y - dragStart.y)
  }

  private func touchEnded(_ point: CGPoint, cancelled: Bool) {
    lastActivity = CACurrentMediaTime()
    pointer.active = false
    pointer.pressBurst = 0
    pointer.swirl = 0
    guard dragging else { return }
    dragging = false
    if !cancelled, dragDistance <= 10, orbContains(touchStart), orbContains(point) { onOrbPress() }
    guard dragDistance > 4 else { return }
    returning = true
    springing = true
    ballTarget = .zero
    ringTarget = .zero
    onOrbDrag(["action": "release"])
  }

  // MARK: - Frame

  fileprivate func tick(_ link: CADisplayLink) {
    let began = CACurrentMediaTime()
    let target = link.targetTimestamp
    let dt = lastTarget.map { clamp(target - $0, 0, 0.05) } ?? 0.016
    guard orbSize > 0, layoutSize.width > 0 else { return }
    let wallMs = Date().timeIntervalSince1970 * 1000 + (target - began) * 1000

    advanceSession(wallMs, dt)
    stepSprings(dt, target)

    CATransaction.begin()
    CATransaction.setDisableActions(true)
    layoutOrb(target, wallMs, dt)
    CATransaction.commit()

    drawMotes(dt, target, wallMs)
    announceReady()
    setPace(link, target, wallMs)
    if let lastTarget {
      let work = CACurrentMediaTime() - began, interval = target - lastTarget
      if timeline != nil { breathingStats.record(work: work, interval: interval) } else { waitingStats.record(work: work, interval: interval) }
    }
    lastTarget = target
  }

  private func advanceSession(_ wallMs: Double, _ dt: Double) {
    guard timeline != nil else {
      phase = .idle
      settleScale(dt)
      return
    }
    if let deadline = timeline?.deadlineMs, wallMs >= deadline {
      // JavaScript ends the session. Hold the last frame until it does.
      if !deadlineSent {
        deadlineSent = true
        onDeadline(["id": timeline?.id ?? 0])
      }
      return
    }
    guard let position = timeline?.advance(to: wallMs), let timeline else { return }
    phase = position.phase
    if phase == .idle { settleScale(dt) } else { followScale(position, dt) }
    if position.changed {
      onSegment(["id": timeline.id, "index": timeline.isQuiet ? -1 : timeline.index, "startMs": timeline.startMs])
    }
  }

  /// Eases the orb to its resting size from wherever a stop caught it.
  private func settleScale(_ dt: Double) {
    carry = 0
    guard scale != 0 else { return }
    let pull = scaleVelocity + Self.settleRate * scale, keep = exp(-Self.settleRate * dt)
    scale = max(0, (scale + pull * dt) * keep)
    scaleVelocity = (scaleVelocity - Self.settleRate * pull * dt) * keep
    if scale < 0.0005 { (scale, scaleVelocity) = (0, 0) }
  }

  private func followScale(_ position: BreathTimeline.Position, _ dt: Double) {
    let left = 1 - position.progress
    if joining {
      joining = false
      carry = scale > 0 && left > 0.01 ? (scale - position.scale) / left : 0
    } else if position.changed {
      carry = 0
    }
    let next = position.scale + carry * left
    if dt > 0 { scaleVelocity = (next - scale) / dt }
    scale = next
  }

  private func stepSprings(_ dt: Double, _ now: Double) {
    if springing {
      if reduceMotion {
        // No spring: the orb sits under the finger, then eases straight home.
        let keep = dragging ? 0 : exp(-dt * 12)
        orbMotion = OrbMotion(
          x: ballTarget.x + (orbMotion.x - ballTarget.x) * keep, y: ballTarget.y + (orbMotion.y - ballTarget.y) * keep)
      } else {
        let spring = dragging ? Self.dragSpring : Self.returnSpring
        orbMotion.vx += (spring.k * (ballTarget.x - orbMotion.x) - spring.c * orbMotion.vx) * dt
        orbMotion.vy += (spring.k * (ballTarget.y - orbMotion.y) - spring.c * orbMotion.vy) * dt
        orbMotion.x += orbMotion.vx * dt
        orbMotion.y += orbMotion.vy * dt
        haloMoving = true
      }
      if dragging { ringTarget = CGPoint(x: orbMotion.x, y: orbMotion.y) }
      if abs(ballTarget.x - orbMotion.x) < 0.5, abs(ballTarget.y - orbMotion.y) < 0.5, hypot(orbMotion.vx, orbMotion.vy) < 2 {
        orbMotion = OrbMotion(x: ballTarget.x, y: ballTarget.y)
        springing = false
        if returning {
          returning = false
          if !reduceMotion { rippleStart = now }
        }
      }
    }

    if ringOffset != ringTarget {
      let follow = 1 - exp(-(ringTarget == .zero ? 2.2 : 4.5) * dt)
      ringOffset.x += (ringTarget.x - ringOffset.x) * follow
      ringOffset.y += (ringTarget.y - ringOffset.y) * follow
      if abs(ringTarget.x - ringOffset.x) <= 0.4, abs(ringTarget.y - ringOffset.y) <= 0.4 { ringOffset = ringTarget }
    }

    guard haloMoving else { return }
    let spring = Self.haloSpring
    let ballSpeed = hypot(orbMotion.vx, orbMotion.vy)
    let lag = -min(ballSpeed * Self.haloLagPerSpeed, Self.haloLagMax)
    haloMotion.vx += (spring.k * (lag - haloMotion.x) - spring.c * haloMotion.vx) * dt
    haloMotion.x += haloMotion.vx * dt
    let pull = ballSpeed >= Self.haloSettleSpeed ? min(ballSpeed / Self.haloStretchSpeed, Self.haloStretchMax) : 0
    stretch.velocity += (spring.k * (pull - stretch.value) - spring.c * stretch.velocity) * dt
    stretch.value += stretch.velocity * dt
    if stretch.value < 0 { stretch = (0, 0) }
    if !springing, abs(haloMotion.x) < 0.3, abs(haloMotion.vx) < 1, stretch.value < 0.003, pull < 0.005 {
      haloMotion = OrbMotion()
      stretch = (0, 0)
      haloMoving = false
    }
  }

  /// Launch opacity and scale of one element.
  private func entrance(_ name: String, _ wallMs: Double) -> (opacity: Double, scale: Double) {
    if launch.settled { return (1, 1) }
    guard let track = launch.tracks[name] else { return (1, 1) }
    guard let t0 = launch.t0 else { return (0, track.from) }
    let value = TimingCurve(track.curve).value(at: (wallMs - t0 - track.delayMs) / max(1, track.durationMs))
    return (value, track.from + (1 - track.from) * value)
  }

  private func launchFinished(_ wallMs: Double) -> Bool {
    guard !launch.settled else { return true }
    guard let t0 = launch.t0 else { return false }
    let last = launch.tracks.values.map { $0.delayMs + $0.durationMs }.max() ?? 0
    return wallMs - t0 > max(last, launch.moteDelayMs + launch.moteJitterMs + launch.moteDurationMs)
  }

  private func layoutOrb(_ now: Double, _ wallMs: Double, _ dt: Double) {
    let seconds = now - Self.epoch
    let air = entrance("atmosphere", wallMs)
    atmosphere.position = orbCenter
    atmosphere.opacity = Float(air.opacity)
    atmosphere.setAffineTransform(CGAffineTransform(scaleX: air.scale, y: air.scale))

    ringGroup.position = CGPoint(x: orbCenter.x + ringOffset.x, y: orbCenter.y + ringOffset.y)
    ringGroup.opacity = Float(entrance("ring", wallMs).opacity)
    ring.bounds = CGRect(x: 0, y: 0, width: orbSize, height: orbSize)
    ring.cornerRadius = orbSize / 2
    ring.setAffineTransform(CGAffineTransform(scaleX: 1.08, y: 1.08))
    layoutDot(wallMs, dt)

    ball.position = ballCenter
    over.transform = CGAffineTransform(translationX: orbMotion.x, y: orbMotion.y)

    let glow = entrance("glow", wallMs)
    let glowScale = 0.65 + 0.375 * scale
    let lift = min(1, stretch.value / Self.haloStretchMax)
    halo.position = CGPoint(x: haloMotion.x * glow.scale, y: 0)
    halo.opacity = Float(glow.opacity * (Self.haloOpacity.base + (Self.haloOpacity.peak - Self.haloOpacity.base) * lift))
    halo.setAffineTransform(CGAffineTransform(
      scaleX: glow.scale * glowScale * (1 + stretch.value), y: glow.scale * glowScale * (1 - stretch.value)))

    let body = entrance("bodyScale", wallMs).scale * bodyScale
    orbLayer.bounds = CGRect(x: 0, y: 0, width: orbSize, height: orbSize)
    orbLayer.path = OrbShape.path(size: orbSize, at: reduceMotion ? nil : seconds)
    let hue = reduceMotion ? 0 : OrbShape.hueDegrees(at: seconds)
    orbLayer.fillColor = themeColor.hueRotated(degrees: hue).cgColor()
    orbLayer.opacity = Float(entrance("body", wallMs).opacity)
    orbLayer.setAffineTransform(CGAffineTransform(scaleX: body, y: body))

    if timeline != nil {
      playShown = max(0, playShown - dt / Self.playExit)
    } else if playWait > 0 {
      playWait -= dt
    } else {
      playShown = min(1, playShown + dt / Self.playReturn.duration)
    }
    let shown = playShown * playShown * (3 - 2 * playShown)
    play.opacity = Float(0.9 * shown * entrance("play", wallMs).opacity)
    play.setAffineTransform(CGAffineTransform(scaleX: 0.5 + 0.5 * shown, y: 0.5 + 0.5 * shown))
  }

  private func layoutDot(_ wallMs: Double, _ dt: Double) {
    if let progress {
      let value = progress.startMs.map { (wallMs - $0) / max(1, progress.durationMs) } ?? progress.value
      dotAngle = clamp(value, 0, 1) * 2 * .pi
    }
    dotOpacity = clamp(dotOpacity + (progress == nil ? -dt : dt) / 0.3, 0, 1)
    dot.opacity = Float(0.7 * dotOpacity)
    let radius = orbSize / 2
    dot.position = CGPoint(x: radius + radius * sin(dotAngle), y: radius - radius * cos(dotAngle))
  }

  /// One field from launch to finish. A session only changes the forces on the motes already there.
  private func drawMotes(_ dt: Double, _ now: Double, _ wallMs: Double) {
    guard let renderer, renderer.isReady, let field, let resting else { return }
    var shown = moteColor ?? themeColor
    shown = reduceMotion ? themeColor : shown.mixed(with: themeColor, 1 - exp(-dt * 9))
    moteColor = shown

    let light = field.advance(
      .init(
        width: Double(layoutSize.width), height: Double(layoutSize.height), centerX: orbCenter.x, centerY: orbCenter.y,
        // The guide ring sits 8% outside the orb.
        radius: orbSize / 2 * 1.08, phase: phase, volume: scale, dt: dt, reducedMotion: reduceMotion),
      forces: forces, mode: mode)

    if let start = rippleStart, now - start >= RestingMotion.rippleLife { rippleStart = nil }
    if !reduceMotion {
      // A finger that stops moving stops stirring.
      pointer.vx *= exp(-dt * Self.stirFade)
      pointer.vy *= exp(-dt * Self.stirFade)
      resting.step(
        resting: phase == .idle, dt: dt, field: field, pointer: pointer,
        orb: OrbMotion(x: ballCenter.x, y: ballCenter.y, vx: orbMotion.vx, vy: orbMotion.vy),
        body: orbSize / 2 * bodyScale, carried: hypot(orbMotion.x, orbMotion.y),
        rippleAge: rippleStart.map { max(0, now - $0) }, sway: deviceSway.read())
    }

    let fade = launchFade(dt, wallMs)
    renderer.draw(
      size: layoutSize, color: shown.mixed(with: Rgb(1, 1, 1), dark ? darkLift : 0).simd, count: field.count
    ) { motes in
      field.write(to: motes, alpha: Float(light))
      resting.apply(to: motes, fade: fade, still: reduceMotion)
    }
  }

  /// Nil once every mote is fully in.
  private func launchFade(_ dt: Double, _ wallMs: Double) -> LaunchFade? {
    guard !motesShown else { return nil }
    if launch.settled { launchLift = min(1, launchLift + dt / Self.launchLiftSeconds) }
    let elapsed = launch.t0.map { wallMs - $0 }
    motesShown = launchLift >= 1
      || (elapsed ?? 0) > launch.moteDelayMs + launch.moteJitterMs + launch.moteDurationMs
    return motesShown ? nil : LaunchFade(
      elapsedMs: elapsed, delayMs: launch.moteDelayMs, jitterMs: launch.moteJitterMs,
      durationMs: launch.moteDurationMs, lift: launchLift)
  }

  /// Tells JavaScript the first frame is on screen, one refresh after it was drawn.
  private func announceReady() {
    guard readyTicks < 2, renderer?.isReady ?? true else { return }
    readyTicks += 1
    if readyTicks == 2 { onReady() }
  }

  /// Full refresh rate while something is being breathed, dragged or launched. The slow float
  /// between sessions needs less, and with reduced motion a waiting screen needs nothing.
  private func setPace(_ link: CADisplayLink, _ now: Double, _ wallMs: Double) {
    let moving = timeline != nil || scale != 0 || playShown < 1 || springing || haloMoving || ringOffset != ringTarget
      || pointer.active || !launchFinished(wallMs) || !motesShown || (!reduceMotion && resting?.isSettling ?? false)
    if moving { lastActivity = now }
    let waiting = now - lastActivity > Self.idleSeconds
    if waiting, reduceMotion {
      link.isPaused = true
      lastTarget = nil
      return
    }
    let screen = Float(window?.screen.maximumFramesPerSecond ?? 60)
    let top = waiting ? min(60, screen) : screen
    if link.preferredFrameRateRange.preferred != top {
      link.preferredFrameRateRange = CAFrameRateRange(minimum: min(top, waiting ? 30 : 80), maximum: top, preferred: top)
    }
  }
}

/// Frame timings, printed when the `breathingFrameStats` default is on.
private struct FrameStats {
  private static let enabled = UserDefaults.standard.bool(forKey: "breathingFrameStats")
  let label: String
  private var work: [Double] = []
  private var intervals: [Double] = []

  init(label: String) { self.label = label }

  mutating func record(work seconds: Double, interval: Double) {
    guard Self.enabled else { return }
    work.append(seconds * 1000)
    intervals.append(interval * 1000)
    guard work.count == 600 else { return }
    work.sort()
    intervals.sort()
    NSLog(
      "[BreathingCanvas] 600 %@ frames: work p50 %.2f p95 %.2f p99 %.2f max %.2f ms, interval p50 %.2f p95 %.2f max %.2f ms",
      label, work[300], work[570], work[594], work[599], intervals[300], intervals[570], intervals[599])
    work.removeAll(keepingCapacity: true)
    intervals.removeAll(keepingCapacity: true)
  }
}
