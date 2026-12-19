import { beforeEach, describe, expect, it, vi } from 'vitest';

import { beginAndroidPlayback } from './android-playback';

const native = vi.hoisted(() => {
  const handlers = new Map<string, (event?: unknown) => void>();
  const listen = (event: string, handler: (event?: unknown) => void) => {
    handlers.set(event, handler);
    return { remove: () => handlers.delete(event) };
  };
  return {
    handlers,
    audio: { addSystemEventListener: listen, observeAudioInterruptions: vi.fn() },
    playback: {
      addEventListener: listen,
      show: vi.fn(async () => {}),
      hide: vi.fn(async () => {}),
      enableControl: vi.fn(async () => {}),
    },
  };
});

vi.mock('react-native-audio-api', () => ({
  AudioManager: native.audio,
  PlaybackNotificationManager: native.playback,
}));

describe('Android soundscape', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    native.handlers.clear();
  });

  it('holds media focus only for the session and ignores late callbacks', () => {
    const mute = vi.fn();
    const close = beginAndroidPlayback(mute);
    expect(native.audio.observeAudioInterruptions).toHaveBeenCalledWith('gain');
    expect(native.playback.show).toHaveBeenCalledWith({ title: 'Deep Breathing', state: 'playing' });
    const pause = native.handlers.get('playbackNotificationPause')!;
    close();
    pause();
    expect(native.audio.observeAudioInterruptions).toHaveBeenLastCalledWith(false);
    expect(native.handlers.size).toBe(0);
    expect(native.playback.hide).toHaveBeenCalledOnce();
    expect(mute).toHaveBeenCalledExactlyOnceWith(false);
  });

  it('resumes after a transient interruption but respects a manual pause', () => {
    const mute = vi.fn();
    const close = beginAndroidPlayback(mute);
    const interrupt = native.handlers.get('interruption')!;
    interrupt({ type: 'began', shouldResume: false });
    expect(mute).toHaveBeenLastCalledWith(true);
    interrupt({ type: 'ended', shouldResume: true });
    expect(mute).toHaveBeenLastCalledWith(false);
    native.handlers.get('playbackNotificationPause')!();
    interrupt({ type: 'ended', shouldResume: true });
    expect(mute).toHaveBeenLastCalledWith(true);
    native.handlers.get('playbackNotificationPlay')!();
    expect(mute).toHaveBeenLastCalledWith(false);
    expect(native.audio.observeAudioInterruptions).toHaveBeenLastCalledWith('gain');
    close();
  });

  it('stays silent after permanent loss and releases the service on dismissal', () => {
    const mute = vi.fn();
    const close = beginAndroidPlayback(mute);
    const interrupt = native.handlers.get('interruption')!;
    interrupt({ type: 'began', shouldResume: false });
    interrupt({ type: 'ended', shouldResume: false });
    expect(mute).toHaveBeenLastCalledWith(true);
    native.handlers.get('playbackNotificationDismissed')!();
    close();
    expect(native.playback.hide).toHaveBeenCalledOnce();
    expect(native.handlers.size).toBe(0);
  });
});
