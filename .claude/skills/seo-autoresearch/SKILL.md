---
name: seo-autoresearch
description: Run one manual SEO autoresearch cycle — settle verdicts, harvest headless GSC/GA4/Bing/SERP signals, ship ≤1 small experiment, update ledger.
---

# SEO Autoresearch Cycle

Manual loop (2–8 wk lag): settle overdue verdicts, ship **≤1 experiment**. Creds/lookup: `docs/runbooks/tools-and-data-sources.md`.

## Autonomy

- **Autonomous:** titles, metas, content sections, FAQs on **existing** pages.
- **Ask first:** new pages, redirects, sitemap/robots/canonicals/hreflang (past sitemap edit caused ~41% de-indexing), reverts.
- **Isolation:** ≤1 new experiment/cycle; never stack unmeasured changes on one page.

## Cycle

1. **Read first:** `docs/SEO-EXPERIMENTS.md` (index + Key Learnings), `docs/FUNNEL-DASHBOARD.md`, `docs/runbooks/tools-and-data-sources.md`.
2. **Settle verdicts:** Apply pre-committed criteria via `pnpm seo:opportunities --page /path` (or `mcp__gsc__search_analytics`) + `GSC_SA_KEY_FILE=~/.config/dbe-ga-visibility-sa.json node scripts/gsc-index-status.mjs`. Update entry, index row, roll-ups.
3. **Harvest headless:** `pnpm seo:opportunities` (pos 3.5–20, high-traffic/low-start UX, cross-locale gaps, risers/fallers) + `pnpm exec next build && pnpm seo:audit`. SERP-check top 2–3 candidates (`mcp__serpapi__search`/search) for CTR killers (AI Overview, Top Stories, Answer Box, Video pack) & DR ~0.2 winnability.
4. **Rank (DR ~0.2):** **Works:** low-comp trends (9D), `"Free X Timer"` titles, sections for real GSC queries, cross-locale replication. **Fails:** competitive medical/vocal queries, rewrites on click-killed SERPs, FAQ/schema outside top-5, synonym stuffing, Google URL submission APIs.
5. **Ship ≤1:** Worktree from `origin/main`; log entry **before** deploy. Title changed → `pnpm og:sync` (commit `src/data/og-images.json`). `src/i18n/locales/` changed → `pnpm run i18n:compile && node scripts/i18n/build-native-i18n-inventory.mjs` first. Run `pnpm typecheck && pnpm test && pnpm exec next build && pnpm seo:audit`, PR/CI/merge, check cache-busted prod HTML (`?cb=$(date +%s%N)`).
6. **Report:** settled verdicts, shipped experiment, next measure-after dates, deferred candidates.

## Gotchas

- `pnpm seo:opportunities` / `mcp__gsc__*` clamp to `today - 2`.
- GSC UI drilldown deep-links 400 — use `pnpm seo:opportunities --page /path`.
- URL Inspection `coverageState` drifts; never trust one read.
