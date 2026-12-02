# Mode Library & Session Controls

## Sub-features
- `ModeLibrarySheet` bottom sheet listing all breathing patterns.
- Duration selector exposing **1, 3, 5, and 10 minutes** (matching App Store metadata).
- Breath speed slider (`SpeedSlider.tsx`) and audio mute toggle (`MuteToggle.tsx`).

## How to get to it (user POV)
Tap the active mode label/picker to open the mode sheet, select a different pattern (e.g. `4-7-8 Breathing`), and adjust duration or mute before starting a session.

## Driving it with agent-device
1. Run `"$AD" snapshot -i` on the home screen.
2. Press the mode selector ref to open `ModeLibrarySheet`, verify patterns render without clipping, and capture a screenshot.
3. Select a pattern and confirm the main screen updates to that pattern and duration chips show `1`, `3`, `5`, `10`.

## Gotchas
- Duration options must stay aligned with App Store listing copy (`1, 3, 5, 10` minutes — no unadvertised 30-second or open-ended store claims).
