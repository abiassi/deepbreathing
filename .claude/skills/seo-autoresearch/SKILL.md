---
name: seo-autoresearch
description: Run one cycle of the SEO autoresearch loop for deepbreathingexercises.com — settle overdue experiment verdicts, harvest GSC/GA4/crawl/SERP signals, rank hypotheses against the experiment log, ship at most one small experiment, update the ledger. Use when Abi says "/seo-autoresearch", "run an SEO cycle", "iterate on SEO", or on a manual trigger to push SEO upward. Manual trigger only — not scheduled.
---

# SEO Autoresearch Cycle

One cycle of the research-and-ledger loop agreed 2026-07-18 (refreshed 2026-12-01 to run headless without a paid Ahrefs subscription). SEO feedback is slow (2–8 weeks), so the loop does NOT modify-measure-keep in one sitting. Each cycle does instant-feedback work and ships at most ONE experiment; the ledger of measure-after dates carries the slow feedback across cycles.

## Autonomy contract (Abi, 2026-07-18)

- **Ship small autonomously:** titles, metas, content sections, FAQs on EXISTING pages. Deploy to prod with logging + verification.
- **Ask before big:** new pages, redirects, anything touching sitemap/robots/canonicals/hreflang (the 2026-04-01 sitemap touch caused ~41% de-indexing), and reverts of prior experiments.
- Max ONE new experiment per cycle. Parallel experiments across cycles are fine only if their measurement surfaces don't overlap (different pages AND different metrics); never two changes to the same page while one is unmeasured.

## Cycle procedure

1. **Read first (non-negotiable):** `docs/SEO-EXPERIMENTS.md` index + Key Learnings, `docs/FUNNEL-DASHBOARD.md`, `docs/runbooks/tools-and-data-sources.md`.
2. **Settle verdicts.** Find entries whose measure-after date has passed. Apply the pre-committed criteria — do not relitigate. Data sources:
   - `pnpm seo:opportunities --page /path` (or `mcp__gsc__search_analytics` via the durable `ga-visibility` SA) for exact page + query GSC metrics, Bing stats/queries (`GetRankAndTrafficStats`, `GetPageStats`, `GetPageQueryStats` via `~/.config/dbe-bing-api-key`), and GA4 funnel events.
   - `GSC_SA_KEY_FILE=~/.config/dbe-ga-visibility-sa.json node scripts/gsc-index-status.mjs` for indexing/canonical checks.
   - Update entry body + index row + roll-up counts.
3. **Harvest opportunities (headless, zero paid subscriptions).**
   - Run `pnpm seo:opportunities` (default 28d matured window vs previous 28d + 90d query matrix). Inspect:
     - **Striking-distance SEO wins** (pos 3.5–20, real impressions, low CTR, real GSC queries).
     - **High-traffic, low-start pages** (UX > SEO: pages earning visits whose `viewed -> start` lags site average).
     - **Cross-locale replication gaps** (routes winning in one language where sibling locales trail).
     - **Biggest risers & fallers** (catch regressions and emerging breakouts early).
   - Run `pnpm exec next build && pnpm seo:audit` to catch pre-deploy technical SEO defects (canonicals, hreflang reciprocity, duplicate/truncated titles & metas, noindex-in-sitemap, JSON-LD errors, broken internal links, `?duration=` links missing `rel="nofollow"`). Optional external check: free **Ahrefs Webmaster Tools (AWT)** for your own domain's crawl + backlinks.
   - **SERP reality check before picking a page edit:** for the top 2–3 candidate pages, inspect the actual SERP via `mcp__serpapi__search` (or live web search + fetching top-3 ranking pages) to check:
     - Are CTR-killing features (AI Overview, Top Stories, Answer Box, Video pack) capping clicks?
     - Are the top 5 interactive tools (winnable at DR ~0.2) or medical authorities (Healthline/Cleveland Clinic)?
     - What subtopics/questions/FAQs do the top-3 winners answer that our page skips?
   - **Optional breakout/volume check (new topics or locales only):** Google Trends + Reddit/X/TikTok (`grok-search`), Bing Webmaster Tools Keyword Research (free), or DataForSEO pay-as-you-go (~$0.075 per 1,000 keywords).
4. **Rank hypotheses** against the log's learned rules:
   - WORKS at DR ~0.2: low-competition trend-riding content bets (9D cluster); "Free X Timer" tool-intent title patterns; intent-targeted sections matching real GSC queries; unserved-intent coverage on already-ranking pages; cross-locale fixes where one language already proved demand.
   - FAILS: content additions for competitive medical/vocal queries; metadata rewrites on click-killed SERPs (Coherent, Wim Hof/Bing); FAQ/schema tricks without top-5 position; synonym stuffing; any URL submission path to Google (all dead — see 2026-07-09 entry).
   - Discard anything the log already failed.
5. **Ship ≤1 experiment.** Branch from fresh `origin/main` in a worktree. Log the entry (hypothesis, baseline, pre-committed criteria, measure-after date) BEFORE deploying. Run `pnpm exec next build && pnpm seo:audit` (and `pnpm og:registry` if any page title changed — see gotcha #29), typecheck, test, PR, wait for CI, merge, deploy, cache-bust (`?cb=$(date +%s%N)`), and verify rendered HTML metadata directly (all locales render native SSR HTML).
6. **Report:** verdicts settled, what shipped, next measure-after dates, candidate hypotheses left on the table.

## Gotchas

- Both `pnpm seo:opportunities` and `mcp__gsc__*` use `~/.config/dbe-ga-visibility-sa.json` (headless, never expires). Both clamp windows to `today - 2` so GSC and GA4 `engagedSessions` are matured.
- Changing any page title changes its prerendered OG image hash: run `pnpm og:sync` (which runs `next build && pnpm og:registry && next build && pnpm run check:og-registry`) and commit `src/data/og-images.json`. If you also edited bespoke localized copy (e.g. under `src/i18n/locales/`), run `pnpm run i18n:compile && node scripts/i18n/build-native-i18n-inventory.mjs` first.
- GSC drilldown deep-links in the web UI 400 — prefer `pnpm seo:opportunities --page /path`, or navigate to the Pages report and click rows.
- URL Inspection `coverageState` drifts between reads; don't treat one read as fact.
- Every locale is a native Next.js route rendered server-side; verify rendered HTML directly without cache warming or bot UA spoofing.
