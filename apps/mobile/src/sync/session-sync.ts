import { createSessionEvent, type SessionEndReason, type SessionEventInput } from '@resonance/domain';

export function createSessionSegment(input: SessionEventInput) {
  const platform = process.env.EXPO_OS;
  return createSessionEvent(input, platform === 'android' || platform === 'ios' ? platform : 'web');
}

export { localCalendarDate, retryDelayMs } from '@resonance/domain';

/** Claim a delta before crossing the async native storage bridge. A later
 * pause, completion or fresh start must not read an in-flight commit twice. */
export class SessionSegmentCursor {
  private practice: { id: string; seconds: number } | null = null;

  start(id: string) {
    this.practice = { id, seconds: 0 };
  }

  take(elapsedSeconds: number, reason: SessionEndReason) {
    const practice = this.practice;
    if (!practice) return null;
    elapsedSeconds = Math.floor(elapsedSeconds);
    const previouslyCommittedSeconds = practice.seconds;
    if (reason !== 'paused') this.practice = null;
    if (elapsedSeconds <= previouslyCommittedSeconds) return null;
    practice.seconds = elapsedSeconds;
    return { practiceId: practice.id, previouslyCommittedSeconds, elapsedSeconds, reason };
  }
}
