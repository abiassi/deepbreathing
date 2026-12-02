---
name: verify-deepbreathing
description: Verify the Deep Breathing web app locally after a UI, layout, or localization change. Launches an isolated Next.js dev server, drives mapped user features with agent-browser, asserts layout and state invariants, and captures review screenshots.
---

# Verify Deep Breathing web

Run from the checkout root with Node 22, pnpm 10.30.3, installed dependencies (`pnpm install --frozen-lockfile` if needed), and `agent-browser` with Chromium installed. The browser uses its own named session and Chromium's autoplay flag (`--autoplay-policy=no-user-gesture-required`) so WebAudio runs headlessly. Never attach to Abi's main Chrome.

The server listens only on `127.0.0.1:4317`. It uses a local database URL and a local-only auth secret, overriding any checkout environment values. Guest breathing does not require a database. The server shares Next's `.next` directory with other servers in this checkout; stop those servers first or use a separate checkout. Never run against `vercel env pull --environment=development` (points at production Neon).

## Launch

```sh
node .claude/skills/verify-deepbreathing/bin/server.mjs launch
```

Launch probes `127.0.0.1:4317`, refuses an occupied port or existing run state, spawns `next dev -H 127.0.0.1 -p 4317`, records the process identity in `.claude/skills/verify-deepbreathing/run/server.json`, and waits until HTTP 200 on `/`.

## Doctor

```sh
node .claude/skills/verify-deepbreathing/bin/server.mjs health
```

Verifies that the recorded PID still matches the `next` process launched by this skill and responds HTTP 200 on `http://127.0.0.1:4317/`. Run doctor before the first drive and after any failure. If launch or a drive fails, run cleanup and inspect `.claude/skills/verify-deepbreathing/run/server.log`.

## Drive

Run the scripted drivers in order (after `launch` and `health`):

```sh
.claude/skills/verify-deepbreathing/bin/drive.sh home
.claude/skills/verify-deepbreathing/bin/drive.sh session
.claude/skills/verify-deepbreathing/bin/drive.sh modes
.claude/skills/verify-deepbreathing/bin/drive.sh mobile
```

- `home`: `1280×800` on `/`, waits for `[aria-label="Start Session"]`, captures `evidence/home.png`.
- `session`: starts a session from the orb, asserts `[aria-label="Pause Session"]` appears, asserts `0px` vertical orb shift, waits for the visible breathing phase (`h2`) to advance, captures `evidence/session-running.png`.
- `modes`: opens `/` at `1280×800`, steps through all breathing modes via `[aria-label="Next breathing mode"]`, asserts `0px` horizontal/vertical chevron drift across every mode label width, then opens `/breathe/box`, verifies the orb + H1 render cleanly, and captures `evidence/breathe-box.png`.
- `mobile`: sets `375×812` on `/` and `/es`, asserts `document.documentElement.scrollWidth <= window.innerWidth` (0px horizontal overflow) on both, and captures `evidence/home-mobile.png` and `evidence/es-mobile.png`.

For changes touching `Resonance.tsx`, `Visualizer.tsx`, or hero chrome, verify **all four** commands (and dark + light appearance if theme tokens changed), plus any affected surface in [`features/README.md`](features/README.md).

## Evidence

- Screenshots are written to the gitignored `.claude/skills/verify-deepbreathing/evidence/` directory.
- Exercise the real user path (no internal state setters or test-only endpoints); capture both the action and the resulting state.
- **Visual inspection gate:** Open and visually inspect every captured PNG before reporting ready (corners, wrapping, truncation, glyphs, contrast). Never rely on exit codes or `file` checks alone.
- **Retention & delivery:** Follow `~/.agents/skills/review-delivery/SKILL.md`. Copy retained screenshots outside disposable worktrees before cleanup/handoff, confirm they are readable and nonempty after cleanup, and embed them inline in chat (`![caption](/abs/path.png)`) as well as in the PR description.

## Cleanup

```sh
.claude/skills/verify-deepbreathing/bin/cleanup.sh
```

Closes only the named `agent-browser` session and the recorded server process group (refuses if ownership cannot be established). Removes `.claude/skills/verify-deepbreathing/run/` state and preserves `.claude/skills/verify-deepbreathing/evidence/`. Run cleanup after failed iterations too so broken attempts never strand ports or browser sessions.

## Helpers

| Script | Purpose |
|---|---|
| `node .claude/skills/verify-deepbreathing/bin/server.mjs launch\|health\|cleanup` | Start, doctor-check, and stop the isolated Next.js dev server on `127.0.0.1:4317`. |
| `.claude/skills/verify-deepbreathing/bin/drive.sh home\|session\|modes\|mobile` | Drive core web journeys, assert layout/state invariants, and write evidence PNGs. |
| `.claude/skills/verify-deepbreathing/bin/cleanup.sh` | Close the named browser session and stop the recorded server while preserving evidence. |

## Feature map

See [`features/README.md`](features/README.md) for user-POV verification recipes across all mapped web surfaces.
