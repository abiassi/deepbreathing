---
name: verify-deepbreathing-audio
description: Verify audio changes with Studio pace renders, signal checks, receipt-gated blind listening and an offline audition board.
---

Codex Astra 6.3 medium makes or signs off every audio change.

From the repo root on macOS with pnpm dependencies, FFmpeg, ffprobe, uv and the Samantha voice installed, use a fresh private directory outside the checkout.

```sh
out=$(mktemp -d)
lab() { uv run --with numpy --with playwright python -B scripts/audio-lab/verify.py "$@"; }
uv run --with playwright playwright install chromium
lab render "$out/matrix"
lab blind "$out/round" "$out/matrix"/Box-2x-*.wav
```

- Review `qa.json` for all 18 renders. The example compares full and 280 Hz phone playback. Substitute any two or more uniquely named clips. Use `render --assets DIR` for alternate Studio stems or [audio-lab](../../../scripts/audio-lab/README.md) captures for the app master chain.
- **Gate 1.** Deliver only `round/listen/*.wav` as native audio, labeled by number. Keep the parent directory and key private. Ask for the three spoken digits before and after each clip, in order, without grades. Run `lab receipt "$out/round" '{"01":"123456","02":"456789"}'` with the actual responses. Missing audio, unreadable codes or any rejection void the round. Never infer answers from metadata or inspect the key. Start fresh.
- **After PASS**, collect one blind listening note per label in `$out/notes.json` (e.g. `{"01":"…","02":"…"}`). Run `lab grade "$out/round" "$out/notes.json" --matrix "$out/matrix"`. Share the standalone `round/board.html`, verdict and QA outside Git. Only claim listening for clips actually heard.
