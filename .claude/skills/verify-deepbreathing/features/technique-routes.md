# Technique & Use-Case Routes

## Sub-features
- Dedicated pattern pages (`/breathe/box`, `/breathe/4-7-8`, `/breathe/tummo`, etc.) with pre-selected mode, matching H1/guide copy, and `?duration=` query preservation.
- Use-case pages (`/for/anxiety`, `/for/panic-attacks`, `/for/sleep`, etc.) including regional crisis/emergency numbers on localized routes.

## How to get to it (user POV)
Navigate directly to `/breathe/box` (or click a technique from `/breathe`), start a session, or step to the next mode using `<` / `>`.

## Driving it with agent-browser
```sh
.claude/skills/verify-deepbreathing/bin/drive.sh modes
```
`modes` opens `/breathe/box`, verifies `[aria-label="Start Session"]` and 0px horizontal overflow, and captures `evidence/breathe-box.png`. When changing mode-switch routing, also click `[aria-label="Next breathing mode"]` on `/breathe/box?duration=3` and confirm the URL changes to the next `/breathe/<slug>?duration=3` and the H1 updates to match.

## Gotchas
- Stepping modes on `/` stays in-place; stepping modes on `/breathe/[slug]` must navigate to the corresponding `/breathe/<next-slug>` so the H1 and guide stay in sync with the orb.
