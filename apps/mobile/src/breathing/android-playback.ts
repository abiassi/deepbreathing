import { AudioManager, PlaybackNotificationManager as playback } from 'react-native-audio-api';

// The WebView owns the breathing timer. Media controls and interruptions only
// silence the native soundscape, without changing the saved sound preference.
export function beginAndroidPlayback(setSilent: (silent: boolean) => void) {
  let paused = false;
  let interrupted = false;
  let closed = false;

  function update() {
    if (closed) return;
    const silent = paused || interrupted;
    setSilent(silent);
    void playback.show({ title: 'Deep Breathing', state: silent ? 'paused' : 'playing' })
      .catch(() => {});
  }

  function pause() {
    if (closed || paused) return;
    paused = true;
    AudioManager.observeAudioInterruptions(false);
    update();
  }

  const listeners = [
    AudioManager.addSystemEventListener('interruption', ({ type, shouldResume }) => {
      if (closed || paused) return;
      if (type === 'began') interrupted = true;
      else if (shouldResume) interrupted = false;
      update();
    }),
    playback.addEventListener('playbackNotificationPause', pause),
    playback.addEventListener('playbackNotificationStop', stop),
    playback.addEventListener('playbackNotificationDismissed', stop),
    playback.addEventListener('playbackNotificationPlay', () => {
      if (closed || (!paused && !interrupted)) return;
      if (!paused) AudioManager.observeAudioInterruptions(false);
      AudioManager.observeAudioInterruptions('gain');
      paused = interrupted = false;
      update();
    }),
  ];

  AudioManager.observeAudioInterruptions('gain');
  update();
  // Each operation is dispatched synchronously to the same native module.
  // Never enqueue a show after an await, which can resurrect a stopped session.
  void playback.enableControl('pause', true).catch(() => {});
  void playback.enableControl('play', true).catch(() => {});

  function stop() {
    if (closed) return;
    setSilent(true);
    close();
  }

  function close() {
    if (closed) return;
    closed = true;
    listeners.forEach((listener) => listener.remove());
    if (!paused) AudioManager.observeAudioInterruptions(false);
    void playback.hide().catch(() => {});
  }

  return close;
}
