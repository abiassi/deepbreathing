# Breathing Visualizer Tool

## Sub-features
- Standalone `/breathing-visualizer` route with in-place Start CTA, embedded orb visualizer, and mode controls.

## How to get to it (user POV)
Navigate to `/breathing-visualizer` on desktop or mobile and click the in-place Start CTA to begin a guided breathing session.

## Driving it with agent-browser
With the isolated server running (`server.mjs launch` + `health`):
```sh
export AGENT_BROWSER_SESSION="$(cat .claude/skills/verify-deepbreathing/run/browser-session)"
export AGENT_BROWSER_ARGS=--autoplay-policy=no-user-gesture-required
agent-browser set viewport 1280 800
agent-browser open http://127.0.0.1:4317/breathing-visualizer
agent-browser wait '[aria-label="Start Session"]'
agent-browser screenshot .claude/skills/verify-deepbreathing/evidence/visualizer.png
```

## Gotchas
- Bespoke localized copies of `/breathing-visualizer` compile via `pnpm run build:native-i18n-breathing-visualizer` (and `pnpm i18n:compile` for pipeline locales).
