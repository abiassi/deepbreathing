---
name: dbe-analytics
description: Pull web (GA4) and iOS (App Store Connect) analytics, signups, and funnel health for deepbreathingexercises.com and the iOS app.
---

# DBE Analytics (GA4 + App Store Connect)

Web lives in **GA4**; iOS acquisition lives in **App Store Connect** (in-app iOS GA4 disabled in `apps/mobile/src/breathing/ga4-mp.ios.ts` for App Review 5.1.2(i)). IDs & creds: `docs/runbooks/tools-and-data-sources.md`.

## Headless Paths (preferred)

- **Web GA4 + GSC + Bing:** `pnpm seo:opportunities` (or GA4 Data API via `~/.config/dbe-ga-visibility-sa.json`).
- **iOS ASC:** `node scripts/appstore/funnel-report.mjs` (`~/.config/dbe-asc-analytics.json`; `docs/appstore/funnel-reporting.md`).
- **Dashboard:** `pnpm analytics:ui` (`http://127.0.0.1:3333`) or live on `mbp16` via Tailscale: `https://abi-16-mbp.platy-economy.ts.net:3343`.
- **Browser (`browse`):** Saved GA4 Explorations / Admin UI only (`a375255070p527524722`: `.../reports/intelligenthome`, `.../admin/events/hub`).

## Funnels & Gotchas

- **Engagement:** `session_start` → `page_view` → `page_viewed_breathing` → `breathing_session_start` → `breathing_session_end`.
- **Signup:** `conversion_prompt_shown` → `signin_google_clicked` / `signin_magic_link_sent` → `signup_user_identified` → **`conversion_signup_completed`**.
- **Bot inflation:** Rank countries/languages by **engaged sessions / engagement rate**, not raw users.
- **"New accounts" ≠ "New users":** Use `conversion_signup_completed` (GA4) and Neon `"user"` (`dbe-accounts-auth`, ground truth).
- **Zero key events:** Check `conversion_signup_completed` star in Admin → Events (ignore unstarred `purchase`).
- **Exploration:** Use **"Signup Conversion Funnel"** (closed 5-step); ignore broken **"Breathing Conversion Funnel"**.
- **Report:** KPI table (WoW deltas) → channels/top pages → funnel step rates → gaps → next steps.
