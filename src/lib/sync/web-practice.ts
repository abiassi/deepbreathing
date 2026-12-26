import type { ModeName, SessionEndReason } from "@resonance/domain";

/**
 * The clock lives outside React state. Two lifecycle notifications can arrive
 * before React renders, and pagehide may be the last code this tab executes.
 * Keep fractional seconds through pauses and floor only cumulative active time.
 */
export class WebPractice {
  private practice: {
    id: string;
    mode: ModeName;
    elapsedMs: number;
    startedAt: number | null;
  } | null = null;

  get running() {
    return this.practice?.startedAt != null;
  }

  start(mode: ModeName, now: number) {
    if (this.running) return null;
    if (this.practice?.mode === mode) {
      this.practice.startedAt = now;
      return { resumed: true, elapsedMs: this.practice.elapsedMs };
    }
    this.practice = { id: crypto.randomUUID(), mode, elapsedMs: 0, startedAt: now };
    return { resumed: false, elapsedMs: 0 };
  }

  elapsed(now: number) {
    const practice = this.practice;
    if (!practice || practice.startedAt === null) return null;
    return practice.elapsedMs + Math.max(0, now - practice.startedAt);
  }

  resetPaused() {
    if (!this.running) this.practice = null;
  }

  end(reason: SessionEndReason, now: number, duration: number | null) {
    const practice = this.practice;
    const elapsed = this.elapsed(now);
    if (!practice || elapsed === null) {
      if (reason === "mode_switched") this.resetPaused();
      return null;
    }

    const deadline = duration === null ? Infinity : duration * 1000;
    const elapsedMs = Math.min(elapsed, deadline);
    // A throttled frame may not yet have delivered the timer completion.
    const endReason: SessionEndReason = elapsed >= deadline ? "completed" : reason;
    const segment = {
      practiceId: practice.id,
      mode: practice.mode,
      reason: endReason,
      elapsedSeconds: Math.floor(elapsedMs / 1000),
      previouslyCommittedSeconds: Math.floor(practice.elapsedMs / 1000),
    };
    this.practice = endReason === "paused"
      ? { ...practice, elapsedMs, startedAt: null }
      : null;
    return segment;
  }
}
