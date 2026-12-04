---
name: verify-deepbreathing
description: Verify the Deep Breathing web app locally with an isolated Next.js dev server and agent-browser.
---

# Verify Deep Breathing Web

Run from checkout root (Node 22, pnpm 10.30.3, `agent-browser` isolated session + `--autoplay-policy=no-user-gesture-required`).

## Safety Gates

- **Never** attach `agent-browser` to Abi's main Chrome.
- **Never** run against `vercel env pull --environment=development` (points at prod Neon). `server.mjs` binds `127.0.0.1:4317` with local DB/auth overrides.
- Stop other Next.js servers sharing `.next` in this checkout first.

## Commands

```sh
node .claude/skills/verify-deepbreathing/bin/server.mjs launch
node .claude/skills/verify-deepbreathing/bin/server.mjs health
.claude/skills/verify-deepbreathing/bin/drive.sh home      # 1280×800 / → evidence/home.png
.claude/skills/verify-deepbreathing/bin/drive.sh session   # orb start, 0px shift, phase advance → session-running.png
.claude/skills/verify-deepbreathing/bin/drive.sh modes     # step all modes, 0px chevron drift, /breathe/box → breathe-box.png
.claude/skills/verify-deepbreathing/bin/drive.sh mobile    # 375×812 / & /es, 0px overflow → home-mobile.png, es-mobile.png
.claude/skills/verify-deepbreathing/bin/cleanup.sh
```

- Changes to `Resonance.tsx`, `Visualizer.tsx`, or hero chrome require **all four** drives (+ dark/light if theme tokens changed) + affected [`features/README.md`](features/README.md) recipes.
- On failure, check `.claude/skills/verify-deepbreathing/run/server.log` and always run `cleanup.sh` (preserves `evidence/`).

## Evidence Gate

- Visually inspect every PNG in `.claude/skills/verify-deepbreathing/evidence/` before reporting ready (never rely on exit codes alone).
- Follow `~/.agents/skills/review-delivery/SKILL.md`: copy retained PNGs outside disposable worktrees before cleanup and embed inline in chat.
