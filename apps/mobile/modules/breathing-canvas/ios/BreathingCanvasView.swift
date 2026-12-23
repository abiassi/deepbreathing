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
  var speed = 1.0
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
  private static let idleSeconds = 4.0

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
  private var scale = 0.0
  private var dotAngle = 0.0
  private var dotOpacity = 0.0

  private var field: BreathField?
  private var idle: IdleField?
  private var sessionMix = 0.0
  private var moteColor: Rgb?
  private var motesPaused = false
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
  private var lastTarget: Double?
  private var readyTicks = 0
  private var stats = FrameStats()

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
    guard window != nil else { return }
    let link = CADisplayLink(target: DisplayLinkProxy(self), selector: #selector(DisplayLinkProxy.tick))
    link.add(to: .main, forMode: .common)
    self.link = link
    wake()
  }

  /// Metal work is not allowed in the background.
  @objc private func suspend() { link?.isPaused = true }
  @objc private func resumeDrawing() {
    lastTarget = nil
    wake()
    // The app still counts as in the background during this notification.
    link?.isPaused = false
  }

  private func wake() {
    lastActivity = CACurrentMediaTime()
    motesPaused = false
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
    let idle = IdleField(width: width, height: height, reducedMotion: reduceMotion, seed: Self.seed)
    self.field = field
    self.idle = idle
    let pixels = window?.screen.scale ?? traitCollection.displayScale
    renderer?.resize(to: bounds.size, scale: max(1, pixels), capacity: field.count + idle.count)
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
    timeline = record.flatMap(BreathTimeline.init)
    deadlineSent = false
  }

  func propsDidChange() {
    paint()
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
  private var bodyScale: Double { 0.6 + 0.4 * scale }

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

    advanceSession(wallMs)
    stepSprings(dt, target)

    CATransaction.begin()
    CATransaction.setDisableActions(true)
    layoutOrb(target, wallMs, dt)
    CATransaction.commit()

    if !motesPaused { drawMotes(dt, target, wallMs) }
    announceReady()
    setPace(link, target, wallMs)
    if let lastTarget { stats.record(work: CACurrentMediaTime() - began, interval: target - lastTarget, busy: timeline != nil) }
    lastTarget = target
  }

  private func advanceSession(_ wallMs: Double) {
    guard timeline != nil else {
      phase = .idle
      scale = 0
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
    scale = position.scale
    if position.changed {
      onSegment(["id": timeline.id, "index": timeline.isQuiet ? -1 : timeline.index, "startMs": timeline.startMs])
    }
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
    let glowScale = 0.65 + 0.5 * scale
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

    // The triangle takes half a second to leave when a session starts, and to come back.
    playShown = clamp(playShown + (timeline == nil ? dt : -dt) / 0.5, 0, 1)
    let shown = timeline == nil
      ? TimingCurve.standard.value(at: playShown) : 1 - TimingCurve.standard.value(at: 1 - playShown)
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

  private func drawMotes(_ dt: Double, _ now: Double, _ wallMs: Double) {
    guard let renderer, renderer.isReady, let field, let idle else { return }
    let width = Double(layoutSize.width), height = Double(layoutSize.height)
    let breathing = phase != .idle
    let step = reduceMotion ? 1 : dt / 0.8
    let wasResting = sessionMix == 0
    sessionMix = clamp(sessionMix + (breathing ? step : -step), 0, 1)
    if breathing { restingMotesStale = true } else if restingMotesStale {
      restingMotesStale = false
      idle.scatter(width: width, height: height)
    }

    var shown = moteColor ?? themeColor
    shown = reduceMotion ? themeColor : shown.mixed(with: themeColor, 1 - exp(-dt * 9))
    moteColor = shown

    var light = 0.0
    if !wasResting || breathing {
      light = field.advance(
        .init(
          width: width, height: height, centerX: orbCenter.x, centerY: orbCenter.y,
          // The guide ring sits 8% outside the orb.
          radius: orbSize / 2 * 1.08, phase: phase, volume: scale, dt: dt, reducedMotion: reduceMotion),
        forces: forces, mode: mode)
    }
    if sessionMix < 1 {
      var rippleAge = rippleStart.map { now - $0 }
      if let age = rippleAge, age >= IdleField.rippleLife {
        rippleStart = nil
        rippleAge = nil
      }
      let orb = OrbMotion(x: ballCenter.x, y: ballCenter.y, vx: orbMotion.vx, vy: orbMotion.vy)
      idle.step(
        phase: phase, speed: speed, dt: dt, width: width, height: height, centerX: width / 2, centerY: orbCenter.y,
        pointer: pointer, orb: orb, rippleAge: rippleAge,
        launch: LaunchFade(
          elapsedMs: launch.t0.map { wallMs - $0 }, settled: launch.settled, baseDelayMs: launch.moteDelayMs,
          jitterMs: launch.moteJitterMs, durationMs: launch.moteDurationMs),
        reducedMotion: reduceMotion)
    }

    let mix = sessionMix
    renderer.draw(
      size: layoutSize, breathColor: shown.mixed(with: Rgb(1, 1, 1), dark ? darkLift : 0).simd, idleColor: shown.simd
    ) { motes in
      var breath = 0, resting = 0
      if mix > 0 {
        field.write(to: motes, alpha: Float(light * mix))
        breath = field.count
      }
      if mix < 1 {
        idle.write(to: motes + breath, opacity: 1 - mix)
        resting = idle.count
      }
      return (breath, resting)
    }
  }
  private var restingMotesStale = false

  /// Tells JavaScript the first frame is on screen, one refresh after it was drawn.
  private func announceReady() {
    guard readyTicks < 2, renderer?.isReady ?? true else { return }
    readyTicks += 1
    if readyTicks == 2 { onReady() }
  }

  /// Full refresh rate while something is being breathed, dragged or launched. The slow morph
  /// needs less, and a still screen needs nothing.
  private func setPace(_ link: CADisplayLink, _ now: Double, _ wallMs: Double) {
    let launching = !launchFinished(wallMs)
    let moving = timeline != nil || springing || haloMoving || ringOffset != ringTarget || pointer.active
      || sessionMix > 0 || launching || (idle?.isFading ?? false)
    if moving { lastActivity = now }
    let resting = now - lastActivity > Self.idleSeconds
    motesPaused = resting
    if resting, reduceMotion {
      link.isPaused = true
      lastTarget = nil
      return
    }
    let screen = Float(window?.screen.maximumFramesPerSecond ?? 60)
    let top = resting ? min(60, screen) : screen
    if link.preferredFrameRateRange.preferred != top {
      link.preferredFrameRateRange = CAFrameRateRange(minimum: min(top, resting ? 30 : 80), maximum: top, preferred: top)
    }
  }
}

/// Frame timings, printed when the `breathingFrameStats` default is on.
private struct FrameStats {
  private static let enabled = UserDefaults.standard.bool(forKey: "breathingFrameStats")
  private var work: [Double] = []
  private var intervals: [Double] = []

  mutating func record(work seconds: Double, interval: Double, busy: Bool) {
    guard Self.enabled, busy else { return }
    work.append(seconds * 1000)
    intervals.append(interval * 1000)
    guard work.count == 600 else { return }
    work.sort()
    intervals.sort()
    NSLog(
      "[BreathingCanvas] 600 frames: work p50 %.2f p95 %.2f p99 %.2f max %.2f ms, interval p50 %.2f p95 %.2f max %.2f ms",
      work[300], work[570], work[594], work[599], intervals[300], intervals[570], intervals[599])
    work.removeAll(keepingCapacity: true)
    intervals.removeAll(keepingCapacity: true)
  }
}
