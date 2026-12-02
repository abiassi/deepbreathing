# Player Dock, Mode Stepper & Quick Controls

## Sub-features
- Mode stepper (`< Mode >`) cycling through breathing patterns with fixed-position chevrons.
- Single-row capsule controls: expandable session duration pill (`[aria-label="Session length"]`), sound pill, and Quick Controls settings trigger (`[aria-label="Settings"]`).
- Quick Controls sheet: soundscape selector, volume slider, breath speed / hold-to-calibrate (`BreathCalibrator`), and light/dark appearance toggle.

## How to get to it (user POV)
On `/`, click `<` / `>` below the orb to change patterns, hover/click the duration pill to pick 1/3/5/10 min, or click the settings icon in the top-right to open Quick Controls.

## Driving it with agent-browser
```sh
.claude/skills/verify-deepbreathing/bin/drive.sh modes
```
For Quick Controls changes, additionally click `[aria-label="Settings"]`, verify the sheet opens (`[aria-label="Close"]` visible), toggle appearance, and capture a screenshot in both dark and light modes.

## Gotchas
- `<` (`[aria-label="Previous breathing mode"]`) and `>` (`[aria-label="Next breathing mode"]`) must stay at identical `getBoundingClientRect().left` across all 6 modes so rapid clicking never misses the button.
- `--resonance-accent` on the primary CTA must update in sync with the orb color on every mode switch.
- Static screenshots do not prove smooth transitions or absence of background flicker; test rapid mode switches and hover expansion in a recording or local `pnpm dev` preview when changing animations.
