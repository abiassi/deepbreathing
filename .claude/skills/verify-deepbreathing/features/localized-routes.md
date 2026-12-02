# Localized Native Routes & `/languages`

## Sub-features
- Native SSR routes under `/<locale>` (e.g. `/es`, `/de`, `/ja`, `/it`, `/nl`, `/pl`, `/sv`) with correct `<html lang>`, self-canonical, and reciprocal `hreflang`.
- Localized orb/dock controls (`runtime-phrases`) that fit without wrapping or horizontal overflow on `375×812` mobile.
- `/languages` crawl hub and language switcher.

## How to get to it (user POV)
Visit `/es` (or `/de`, `/ja`, `/pl`) on mobile (`375×812`) and desktop (`1280×800`), or open `/languages` to switch locales.

## Driving it with agent-browser
```sh
.claude/skills/verify-deepbreathing/bin/drive.sh mobile
```
`mobile` checks `/` and `/es` at `375×812` with a strict `0px` horizontal overflow assertion and saves `evidence/es-mobile.png`. When onboarding a new language, also open `/<prefix>`, `/<prefix>/breathe/tummo`, and `/<prefix>/for/anxiety`, verify `<html lang>` matches `locales.json`, and inspect a generated localized OG PNG from `.next`.

## Gotchas
- German (`de`), Polish (`pl`), and Spanish (`es`) have longer control labels than English — always check `375×812` mobile wrapping.
- On localized routes, `aria-label` strings are localized (e.g. Spanish uses `Iniciar sesión` rather than `Start Session`).
