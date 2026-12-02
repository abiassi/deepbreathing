# Breathing Session & Orb WebView

## Sub-features
- Cold launch directly into the guest breathing screen (no login wall).
- Orb start, pause, resume, and visible breathing phase progression inside the `"use dom"` WebView (`BreathingExperience.dom.tsx`).
- Dark and light appearance parity.

## How to get to it (user POV)
Open the Deep Breathing app on iPhone. Tap the center orb to start a breathing session; watch the phase label transition (`Inhale` → `Hold` → `Exhale`); tap again to pause.

## Driving it with agent-device
```sh
"$AD" open com.deepbreathing.app --relaunch --metro-port 8081
"$AD" snapshot -i
"$AD" screenshot --pixel-density 3 .claude/skills/verify-deepbreathing-mobile/evidence/mobile-home.png
# Press the orb ref returned by snapshot -i (e.g. Start Session)
"$AD" press @e<orb> --settle
sleep 5
"$AD" snapshot -i
"$AD" screenshot --pixel-density 3 .claude/skills/verify-deepbreathing-mobile/evidence/mobile-session.png
```

## Gotchas
- A debug build requires Metro (`metro.mjs launch`); an EAS `simulator` build is a Release bundle (`__DEV__ === false`) and does not connect to Metro.
- Never remount the `"use dom"` WebView on prop changes (remounting kills active sessions and audio).
- Physical-device audio/haptics/lock-screen continuity cannot be proven in Simulator; mark those as physical-device checks.
