# Deep Breathing Web — Feature Map

Maintained verification index for `.claude/skills/verify-deepbreathing/`. Update with `/maintain-verification-skill` when user-facing web surfaces change.

| Feature | Entry route(s) | Automated driver | File |
|---|---|---|---|
| Home orb & guided session | `/` | `drive.sh home`, `drive.sh session` | [home-orb-and-session.md](home-orb-and-session.md) |
| Player dock, mode stepper & Quick Controls | `/` | `drive.sh modes` | [player-dock-and-modes.md](player-dock-and-modes.md) |
| Technique & use-case pages | `/breathe/[slug]`, `/for/[slug]` | `drive.sh modes` (`/breathe/box`) | [technique-routes.md](technique-routes.md) |
| Localized native routes & `/languages` | `/es`, `/de`, `/ja`, `/languages` | `drive.sh mobile` (`/es`) | [localized-routes.md](localized-routes.md) |
| Breathing visualizer tool | `/breathing-visualizer` | manual `agent-browser` recipe | [breathing-visualizer.md](breathing-visualizer.md) |
