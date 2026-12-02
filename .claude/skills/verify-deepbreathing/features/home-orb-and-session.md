# Home Orb & Guided Session

## Sub-features
- Hydrated breathing orb with phase prompt (`h2`) and orbiting session progress indicator.
- Guest session start/pause/resume without database or account login.
- Active-session chrome minimalism (sound icon hides while playing; orb stays vertically stationary).

## How to get to it (user POV)
Open `/` on desktop (`1280×800`) or mobile (`375×812`). Click the center orb (`Start Session`) to start a guided breath; click again (`Pause Session`) to pause.

## Driving it with agent-browser
```sh
.claude/skills/verify-deepbreathing/bin/drive.sh home
.claude/skills/verify-deepbreathing/bin/drive.sh session
```
Asserts:
- `[aria-label="Start Session"]` hydrates with 0px horizontal overflow.
- Clicking `[aria-label="Start Session"]` transitions to `[aria-label="Pause Session"]` with ≤2px vertical orb shift.
- Visible phase heading (`h2`) advances within 15s (proving the breathing timer + WebAudio clock are running).

## Gotchas
- Headless Chromium suspends WebAudio unless `AGENT_BROWSER_ARGS=--autoplay-policy=no-user-gesture-required` is set (`drive.sh` sets it).
- Do not run another Next.js dev server in the same checkout; they share `.next`.
