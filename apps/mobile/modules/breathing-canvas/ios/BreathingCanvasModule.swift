import ExpoModulesCore

public final class BreathingCanvasModule: Module {
  public func definition() -> ModuleDefinition {
    Name("BreathingCanvas")

    /// Rendered width of one line of system-font text, for fitting labels inside the orb.
    Function("textWidth") { (text: String, size: Double, weight: String, letterSpacing: Double) -> Double in
      let weights: [String: UIFont.Weight] = ["bold": .bold, "medium": .medium]
      let font = UIFont.systemFont(ofSize: size, weight: weights[weight] ?? .regular)
      return Double((text as NSString).size(withAttributes: [.font: font, .kern: letterSpacing]).width)
    }

    View(BreathingCanvasView.self) {
      Events("onReady", "onLaunchTouch", "onOrbPress", "onOrbDrag", "onSegment", "onDeadline")

      Prop("color") { (view, color: UIColor) in view.themeColor = Rgb(color) }
      Prop("canvasColor") { (view, color: UIColor) in view.canvasColor = Rgb(color) }
      Prop("dark") { (view, dark: Bool) in view.dark = dark }
      Prop("darkLift") { (view, lift: Double) in view.darkLift = lift }
      Prop("reduceMotion") { (view, reduce: Bool) in view.reduceMotion = reduce }
      Prop("mode") { (view, mode: String) in view.mode = mode }
      Prop("recipe") { (view, recipe: RecipeRecord) in view.forces = recipe.forces }
      Prop("speed") { (view, speed: Double) in view.speed = speed }
      Prop("orb") { (view, orb: OrbRecord?) in view.setOrb(orb) }
      Prop("timeline") { (view, timeline: TimelineRecord?) in view.setTimeline(timeline) }
      Prop("progress") { (view, progress: ProgressRecord?) in view.progress = progress }
      Prop("launch") { (view, launch: LaunchRecord) in view.launch = launch }

      OnViewDidUpdateProps { view in view.propsDidChange() }
    }
  }
}

struct RecipeRecord: Record {
  @Field var pull = 0.0
  @Field var push = 0.0
  @Field var spinIn = 0.0
  @Field var spinHold = 0.0
  @Field var spinOut = 0.0
  @Field var liftIn = 0.0
  @Field var liftOut = 0.0
  @Field var tide = 0.0
  @Field var jet = 0.0
  @Field var sided = 0.0
  @Field var gap = 1.2
  @Field var reach = 0.3
  @Field var attack = 3.0

  var forces: BreathForces {
    BreathForces(
      pull: pull, push: push, spinIn: spinIn, spinHold: spinHold, spinOut: spinOut, liftIn: liftIn, liftOut: liftOut,
      tide: tide, jet: jet, sided: sided, gap: gap, reach: reach, attack: attack)
  }
}

struct OrbRecord: Record {
  @Field var x = 0.0
  @Field var y = 0.0
  @Field var size = 0.0
}

/// Session progress. A running session moves with the clock, a paused one holds `value`.
struct ProgressRecord: Record {
  @Field var value = 0.0
  @Field var startMs: Double?
  @Field var durationMs = 0.0
}

struct TrackRecord: Record {
  @Field var delayMs = 0.0
  @Field var durationMs = 0.0
  @Field var curve: [Double] = []
  /// Scale the element grows from.
  @Field var from = 1.0
}

struct LaunchRecord: Record {
  /// Wall-clock start of the launch, or nil while everything is still hidden.
  @Field var t0: Double?
  @Field var settled = false
  @Field var tracks: [String: TrackRecord] = [:]
  @Field var moteDelayMs = 0.0
  @Field var moteJitterMs = 0.0
  @Field var moteDurationMs = 0.0
}
