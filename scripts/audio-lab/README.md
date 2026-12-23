# Audio lab

Records real breathing sessions from the running web app and measures them. Used for `docs/audio/SOUND-DESIGN-2026-11.md`.

The recording is what the engine sends to the speakers: the tap sits on the `AudioContext` destination, after the master compressor, limiter and trim. Nothing here ships; `tap.init.js` runs only as an `agent-browser` init script.

## Record a clip

1. Start the app with the `verify-deepbreathing` skill: `node .claude/skills/verify-deepbreathing/bin/server.mjs launch`.
2. Start the receiver: `node scripts/audio-lab/receiver.mjs /tmp/audio-lab 4329`.
3. Record: `scripts/audio-lab/capture.sh coherent-proposed '/breathe/coherent?duration=44&sound=guide' 51`.
4. Stop the receiver, then run `.claude/skills/verify-deepbreathing/bin/cleanup.sh`.

The clip starts at the Start Session click and is saved as 32-bit float WAV, so a sample above full scale is visible. Recording is real time: a 51 s clip takes 51 s. Do not edit source files while a clip records; a hot reload restarts the page.

## Measure

```sh
python3 scripts/audio-lab/analyze.py --images /tmp/audio-lab/img --pattern inhale:5.5,exhale:5.5 /tmp/audio-lab/*.wav
```

One JSON line per clip: peaks, EBU R128 loudness, clipped samples, steps, dropouts, band levels. `--images` writes a spectrogram and a waveform. `--pattern` reports how the level moves inside each phase.

## Record one layer alone (a stem)

Add `&labsolo=<stem>` to the target. `stems.init.js` names every sound source from the engine function that created it and leaves every other source unconnected. The master chain stays the real one.

```sh
scripts/audio-lab/capture.sh coherent-tone '/breathe/coherent?duration=24&sound=guide&bed=0&labsolo=tone' 31
```

Stems: `tone`, `air`, `marker`, `chord` (the closing chord), `noisebed`, `drone`, `sub`, `binaural`, `envelope`, `cue`. Several stems can be joined with commas: `&labsolo=drone,sub,binaural` records the whole bed of a drone mode alone, to compare its loudness with the guide alone (`&bed=0`). The capture prints how many sources each stem had and how many were muted; a stem with no sources is an empty recording, not a quiet layer. The bed stems need the bed, so leave `&bed=0` out for them.

## Find a whine, a sweep or a beat

```sh
python3 scripts/audio-lab/whine.py --stop 22.3 /tmp/audio-lab/coherent-tone.wav
```

Per phase, in thirds: level, spectral centroid, the strongest narrow peak and how far it stands over its surroundings, and `whine_db`, the A-weighted level of narrow peaks above 400 Hz. Per clip: the level above 1 and 2 kHz, and the strongest amplitude beat between 3 and 40 Hz. `--stop` ends the reading before the session end, so the closing chord is left out.

## Read the shape of a phase

```sh
python3 scripts/audio-lab/contours.py --mode coherent --plot /tmp/audio-lab/contours.png /tmp/audio-lab/coherent-proposed.wav
```

Pitch, level, brightness and stereo width at 12 points of each phase, and `mirror`: the correlation between the inhale contour and the exhale contour. -1 means the two phases are opposite shapes.

## Measure how far the markers stand out

```sh
python3 scripts/audio-lab/cues.py --mode box --marker /tmp/audio-lab/box-marker.wav --voice /tmp/audio-lab/box-tone.wav --bed /tmp/audio-lab/box-bed.wav
```

The three clips are stems of the same session: `&labsolo=marker`, `&labsolo=tone` and the bed alone (`&labsolo=drone,sub,binaural` or `&labsolo=noisebed,sub,binaural`). For the 0.35 s after each marker's onset it reports the A-weighted level of the marker, of the voice and of the bed, and how far the marker stands over each. It also reports the mean per phase kind and the markers per minute.

## Compare two versions by eye

```sh
python3 scripts/audio-lab/compare.py --out /tmp/audio-lab/sheet.png "before=/tmp/audio-lab/a.wav" "after=/tmp/audio-lab/b.wav"
```

One spectrogram per clip, on the same time, frequency and colour scale.

`--plot` and `compare.py` need matplotlib.

## Limits

- `clicks` finds sharp steps. It was checked by injecting faults into a real clip: steps of -40 and -50 dBFS were found 12 of 12 times, -60 dBFS 11 of 12, -70 dBFS 7 of 12. A tick behind a lowpass is band-limited and is not found.
- Loudness is measured, not heard. No number here says whether a sound is pleasant.
- `whine_db` follows a thin tone that swells. It was built after a listener heard a mosquito in the first sound guide. It reads 7 dB lower on the second version, which the same listener called a lot better, and the same on the third. It has not been checked against a second listener.
- `cues.py` reads stems. Each stem passes the master compressor alone, so its level is not its level inside the full mix. Use the differences to compare modes and versions.
- `width_db` in `contours.py` reads the whole mix. In the drone modes the drone orbits the listener and sets the width; the guide's own width is only visible with `&bed=0`.
- The clips come from headless Chromium. Safari, Firefox and phones are not covered.

## Verify Studio or compare recordings

Follow the [audio verification skill](../../.agents/skills/verify-deepbreathing-audio/SKILL.md).
`verify.py render` uses Chromium OfflineAudioContext with the real Studio player,
decoded stems and domain timings. It records one cycle of Box, Sigh and 4-7-8
at half, normal and double breathing rate. Phone is a 280 Hz high-pass proxy.
These are Studio bus renders before the master chain. Device playback still needs a device check.

Signal checks reject missing or invalid audio, RMS below -60 dBFS, absolute channel
DC above 0.01, full-scale samples and true peaks at or above 0 dBTP.
The randomized listening copies use mono 24 kHz PCM with independent spoken
challenges. The receipt tests delivery through the listener's audio input.
It depends on keeping the key separate from the listener and cannot establish
the quality of a subjective judgment. The revealed board uses clean stereo
renders without probes, embedded as 16-bit FLAC.
