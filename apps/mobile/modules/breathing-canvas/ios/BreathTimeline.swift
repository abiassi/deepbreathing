import ExpoModulesCore

struct SegmentRecord: Record {
  @Field var phase: String = BreathPhase.idle.rawValue
  @Field var durationMs: Double = 0
  @Field var from: Double = 0
  @Field var to: Double = 0
}

struct TimelineRecord: Record {
  @Field var id: Int = 0
  @Field var segments: [SegmentRecord] = []
  @Field var cyclic: Bool = true
  @Field var index: Int = 0
  /// Wall-clock start of `segments[index]`, in epoch milliseconds.
  @Field var startMs: Double = 0
  /// Wall-clock end of the session, or nil for an open-ended one.
  @Field var deadlineMs: Double?
  /// Rest instead of opening a cycle whose first segment cannot finish before the deadline.
  @Field var quietTail: Bool = false
  /// Begin already resting, for a resume with too little time left to breathe in.
  @Field var quiet: Bool = false
}

/// Walks a schedule of breath segments on the wall clock. The rules match `breathingFrame` in
/// packages/domain/src/pacing.ts, so a late frame still lands on the scheduled boundary.
struct BreathTimeline {
  struct Position {
    var phase: BreathPhase
    var scale: Double
    /// Share of the segment already gone, 0 to 1.
    var progress: Double
    var changed: Bool
  }

  private struct Segment {
    let phase: BreathPhase
    let durationMs: Double
    let from: Double
    let to: Double
  }

  let id: Int
  let deadlineMs: Double?
  private let segments: [Segment]
  private let cyclic: Bool
  private let quietTail: Bool
  private(set) var index: Int
  private(set) var startMs: Double
  private var quiet: Bool

  init?(_ record: TimelineRecord) {
    segments = record.segments.compactMap { segment in
      guard segment.durationMs > 0, let phase = BreathPhase(rawValue: segment.phase) else { return nil }
      return Segment(phase: phase, durationMs: segment.durationMs, from: segment.from, to: segment.to)
    }
    guard segments.count == record.segments.count, segments.indices.contains(record.index) else { return nil }
    id = record.id
    deadlineMs = record.deadlineMs
    cyclic = record.cyclic
    quietTail = record.quietTail
    index = record.index
    startMs = record.startMs
    quiet = record.quiet
  }

  mutating func advance(to nowMs: Double) -> Position {
    if quiet { return Position(phase: .idle, scale: 0, progress: 0, changed: false) }
    let previousStart = startMs
    if nowMs >= startMs + segments[index].durationMs {
      if cyclic {
        // Skip whole cycles even after a long suspension of an open session.
        let cycleMs = segments.reduce(0) { $0 + $1.durationMs }
        startMs += ((nowMs - startMs) / cycleMs).rounded(.down) * cycleMs
      }
      while nowMs >= startMs + segments[index].durationMs {
        if !cyclic && index == segments.count - 1 { break }
        startMs += segments[index].durationMs
        index = (index + 1) % segments.count
      }
      if quietTail, index == 0, let deadlineMs, deadlineMs - startMs < segments[0].durationMs {
        quiet = true
        return Position(phase: .idle, scale: 0, progress: 0, changed: true)
      }
    }
    let segment = segments[index]
    let progress = clamp((nowMs - startMs) / segment.durationMs, 0, 1)
    return Position(
      phase: segment.phase,
      scale: segment.from + (segment.to - segment.from) * progress,
      progress: progress,
      changed: startMs != previousStart
    )
  }

  var isQuiet: Bool { quiet }
}
