export { commitPracticeStats, hydrateTotalSeconds, type SessionEndReason } from '@resonance/domain';

/** The effective clock is backdated on resume. Add back previously practiced time
 * to obtain this run's real start, keeping paused gaps out of Apple Health. */
export function practiceIntervals(
  session: { intervals: number[][]; elapsedMs: number },
  clockStartMs: number | undefined,
  elapsedMs: number,
) {
  if (clockStartMs === undefined || elapsedMs <= session.elapsedMs) return session.intervals;
  return [...session.intervals, [clockStartMs + session.elapsedMs, clockStartMs + elapsedMs]];
}
