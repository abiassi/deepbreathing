# Indexing Queue

Tracks the index status of every URL. The **Indexed** column is refreshed from the
GSC URL Inspection API by `scripts/gsc-index-status.mjs` (see the `daily-indexing` skill).

The queue contains 551 canonical URLs across 10 locales as of 2026-12-01.
The Italian expansion and Dutch, Polish, and Swedish launches added 212 rows.
New rows start with blank **Indexed**, **GSC**, and **Bing** cells.

The **GSC** and **Bing** date columns below are historical; preserve them. Record
new release receipts in the dated release notes instead. Google supports sitemap
submission and the Search Console browser's Request indexing action. Its general
Indexing API is not eligible for these pages. Bing receives explicit canonical URL
batches through IndexNow; shared or localized diffs can correctly produce no automatic
submission and need a reviewed URL batch.

## Italian release preparation (2026-09-08)

The local native sitemap contains 339 URLs: the existing 331 plus eight Italian
pages. Production rollout and submission receipts are pending. Italian rows below
have unknown index status; inclusion in a sitemap is not evidence of indexing.

## Historical state (as of 2026-07-27)

- **Rows tracked**: **331**, exactly matching the cleaned canonical sitemap.
- **GSC Page Indexing report baseline**: **270 indexed / 61 not indexed** in the
  331-URL cohort after removing six noindex `/stats` variants. The remaining report
  buckets are 39 `Crawled - currently not indexed`, 8 `Discovered - currently not indexed`,
  7 `Duplicate without user-selected canonical`, and 7 `Duplicate, Google chose different
  canonical`.
- **Urgent canonical regression**: `/es/breathe/belly`, `/ja/breathe/tummo`,
  `/fr/breathing-visualizer`, and `/de/for/running` currently show
  `https://www.747live.bet/` as Google's selected canonical. Their live Googlebot HTML is
  clean and self-canonical; the stored crawls predate the 2026-07-16 native cutover.
- **Queue cleanup**: six redirected `*/about/methodology` rows were replaced by the six
  live `/support` variants, and the homepage was normalized to its trailing-slash canonical.
- **API status**: a full refresh was attempted on 2026-07-27. It completed 28 inspections,
  confirmed the off-domain `/es/breathe/belly` canonical and cleared that URL's stale
  indexed marker, then stopped with 22 timed-out in-flight requests and 281 URLs unattempted.
  The script now bounds each request and opens its failure circuit at 10 errors instead of
  hanging indefinitely. Unattempted row checkmarks remain the last successful per-URL API
  snapshot until the endpoint recovers.
- **Next checkpoint**: 2026-08-10. Recheck the four canonical selections and separate
  post-native-cutover crawl evidence from the older 39-page crawled-not-indexed bucket.

## Previous state (as of 2026-05-05)

- **Indexed by Google**: 200 (was 180 on Apr 20, +20 in 15 days)
- **Not indexed**: 147 (biggest bucket "Discovered – currently not indexed" at 113)
- **404 patterns flagged & fixed**: 5 — all addressed via 3 redirect rules in next.config.js (see SEO-EXPERIMENTS.md 2026-05-05 entry):
  - `/de/es/breathe/wim-hof`, `/de/ja/breathe/breath-of-fire`, `/ja/de/box-breathing-app` → handled by double-locale stripping rule
  - `/breathing-app/*`, `/4-7-8-breathing-timer/*` → handled by sub-path collapse rules

### 2026-06-18 one-time flush (GSC-outage + retranslation recovery)

Re-submitted **148 URLs** to GSC and Bing through the integration in use at the time.
- **20 brand-new locale pages** that were in the live sitemap (325 URLs) but never queued: de/es/fr/ja/pt × {`about/abi`, `about/editorial-policy`, `breathe/9d-breathwork`, `breathe/hope-cartel-9d-breathwork`} — the English parents shipped 2026-06-13 but their translations weren't added here. Added as rows.
- **128 pages modified 2026-06-13→15** (sitemap `<lastmod>`): the Tummo CTR rewrite (6 pages, 06-13) + the 133-page 06-15 deploy/retranslation batch. Their recrawl signals were lost while **GSC OAuth was blind 2026-06-13→18** (re-authed + app published to production on 06-18, see SEO-EXPERIMENTS/runbook). Already-queued, so dates left as-is.
- Throttled to about one request per second after an HTTP 429 response. The queue matched the sitemap after this one-time recovery (pending: 0).

## Historical state (as of 2026-04-20)

- 180 / 307 indexed, 127 pending.
- **GSC run 2026-04-20**: 126/126 submitted via MCP API (110 on first pass, 16 pt/for/* + /embed on second pass).
- **Bing run 2026-04-20**: 126/126 submitted via agent-browser UI (OAuth Read scope only; API key not stored — used BWT URL Submission UI).

## Columns

- **P** — Priority 1 (highest) to 5 (lowest). Work the lowest-numbered pending rows first.
- **Indexed** — `✓` means confirmed in GSC Page Indexing → Indexed pages. Skip submission for these. Refresh this column weekly by re-pulling the GSC indexed list (see skill doc).
- **GSC** records the ISO date of a historical Google indexing request.
- **Bing** records the ISO date of a historical Bing URL submission.

## Current submission channels

1. Submit the canonical sitemap through the Search Console Sitemaps API after the
   production sitemap is verified. Use browser URL Inspection → Request indexing for
   a small priority cohort, subject to the account's available quota.
2. Submit the exact changed/new canonical URLs through IndexNow after checking each
   against the live sitemap and its response. Preview the batch with
   `pnpm indexnow:submit --urls <file>` and add `--live` after verification.
   An accepted request confirms submission only.

## Priority rationale

| Priority | Pattern | Why |
|---|---|---|
| 1 | Homepage, /languages, `/es/*` matching high-demand patterns | Bing's 53.7K Spanish impressions (técnicas de respiración family) — biggest untapped demand |
| 2 | Remaining `/es/*` and translated buteyko, tummo, ujjayi, wim-hof, and physiological-sigh pages | AI-Overview-affected queries |
| 3 | Other translated pages | Moderate demand |
| 5 | English pages | Mostly already indexed; low marginal value |

## Queue

| P | URL | Indexed | GSC | Bing |
|---|---|---|---|---|
| 1 | https://deepbreathingexercises.com/it |  |  |  |
| 3 | https://deepbreathingexercises.com/it/breathe |  |  |  |
| 1 | https://deepbreathingexercises.com/it/breathe/belly |  |  |  |
| 1 | https://deepbreathingexercises.com/it/breathe/box |  |  |  |
| 3 | https://deepbreathingexercises.com/it/breathe/coherent |  |  |  |
| 3 | https://deepbreathingexercises.com/it/4-7-8-breathing-timer |  |  |  |
| 3 | https://deepbreathingexercises.com/it/privacy |  |  |  |
| 3 | https://deepbreathingexercises.com/it/support |  |  |  |
| 1 | https://deepbreathingexercises.com/breathe/9d-breathwork | ✓ | 2026-06-13 | 2026-06-13 |
| 1 | https://deepbreathingexercises.com/breathe/hope-cartel-9d-breathwork | ✓ | 2026-06-13 | 2026-06-13 |
| 2 | https://deepbreathingexercises.com/about/abi | ✓ | 2026-06-13 | 2026-06-13 |
| 2 | https://deepbreathingexercises.com/about/editorial-policy | ✓ | 2026-06-13 | 2026-06-13 |
| 2 | https://deepbreathingexercises.com/es/breathe/9d-breathwork |  | 2026-06-18 | 2026-06-18 |
| 3 | https://deepbreathingexercises.com/de/breathe/9d-breathwork | ✓ | 2026-06-18 | 2026-06-18 |
| 3 | https://deepbreathingexercises.com/fr/breathe/9d-breathwork | ✓ | 2026-06-18 | 2026-06-18 |
| 3 | https://deepbreathingexercises.com/ja/breathe/9d-breathwork | ✓ | 2026-06-18 | 2026-06-18 |
| 3 | https://deepbreathingexercises.com/pt/breathe/9d-breathwork | ✓ | 2026-06-18 | 2026-06-18 |
| 2 | https://deepbreathingexercises.com/es/breathe/hope-cartel-9d-breathwork | ✓ | 2026-06-18 | 2026-06-18 |
| 3 | https://deepbreathingexercises.com/de/breathe/hope-cartel-9d-breathwork | ✓ | 2026-06-18 | 2026-06-18 |
| 3 | https://deepbreathingexercises.com/fr/breathe/hope-cartel-9d-breathwork | ✓ | 2026-06-18 | 2026-06-18 |
| 3 | https://deepbreathingexercises.com/ja/breathe/hope-cartel-9d-breathwork | ✓ | 2026-06-18 | 2026-06-18 |
| 3 | https://deepbreathingexercises.com/pt/breathe/hope-cartel-9d-breathwork | ✓ | 2026-06-18 | 2026-06-18 |
| 2 | https://deepbreathingexercises.com/es/about/abi | ✓ | 2026-06-18 | 2026-06-18 |
| 3 | https://deepbreathingexercises.com/de/about/abi | ✓ | 2026-06-18 | 2026-06-18 |
| 3 | https://deepbreathingexercises.com/fr/about/abi | ✓ | 2026-06-18 | 2026-06-18 |
| 3 | https://deepbreathingexercises.com/ja/about/abi | ✓ | 2026-06-18 | 2026-06-18 |
| 3 | https://deepbreathingexercises.com/pt/about/abi | ✓ | 2026-06-18 | 2026-06-18 |
| 2 | https://deepbreathingexercises.com/es/about/editorial-policy | ✓ | 2026-06-18 | 2026-06-18 |
| 3 | https://deepbreathingexercises.com/de/about/editorial-policy | ✓ | 2026-06-18 | 2026-06-18 |
| 3 | https://deepbreathingexercises.com/fr/about/editorial-policy | ✓ | 2026-06-18 | 2026-06-18 |
| 3 | https://deepbreathingexercises.com/ja/about/editorial-policy | ✓ | 2026-06-18 | 2026-06-18 |
| 3 | https://deepbreathingexercises.com/pt/about/editorial-policy | ✓ | 2026-06-18 | 2026-06-18 |
| 1 | https://deepbreathingexercises.com/ | ✓ |  |  |
| 1 | https://deepbreathingexercises.com/es/1-minute-breathing-exercise | ✓ |  |  |
| 1 | https://deepbreathingexercises.com/es/2-minute-breathing-exercise | ✓ |  |  |
| 1 | https://deepbreathingexercises.com/es/4-7-8-breathing-for-insomnia | ✓ | 2026-04-20 | 2026-04-20 |
| 1 | https://deepbreathingexercises.com/es/4-7-8-breathing-timer | ✓ |  |  |
| 1 | https://deepbreathingexercises.com/es/5-minute-breathing-exercise | ✓ |  |  |
| 1 | https://deepbreathingexercises.com/es/breathe/4-7-8 | ✓ |  |  |
| 1 | https://deepbreathingexercises.com/es/breathe/belly |  |  |  |
| 1 | https://deepbreathingexercises.com/es/breathe/box | ✓ |  |  |
| 1 | https://deepbreathingexercises.com/es/breathe/breath-of-fire | ✓ | 2026-04-20 | 2026-04-20 |
| 1 | https://deepbreathingexercises.com/es/breathe/buteyko | ✓ |  |  |
| 1 | https://deepbreathingexercises.com/es/breathe/coherent | ✓ |  |  |
| 1 | https://deepbreathingexercises.com/es/breathe/nadi-shodhana | ✓ | 2026-04-20 | 2026-04-20 |
| 1 | https://deepbreathingexercises.com/es/breathe/physiological-sigh |  | 2026-04-20 | 2026-04-20 |
| 1 | https://deepbreathingexercises.com/es/breathe/pursed-lip | ✓ | 2026-04-20 | 2026-04-20 |
| 1 | https://deepbreathingexercises.com/es/breathe/tummo | ✓ |  |  |
| 1 | https://deepbreathingexercises.com/es/breathe/ujjayi | ✓ | 2026-04-20 | 2026-04-20 |
| 1 | https://deepbreathingexercises.com/es/breathe/wim-hof | ✓ |  |  |
| 1 | https://deepbreathingexercises.com/es/breathing-app | ✓ |  |  |
| 1 | https://deepbreathingexercises.com/es/breathing-exercises-before-surgery | ✓ |  |  |
| 1 | https://deepbreathingexercises.com/es/breathing-exercises-for-labor | ✓ | 2026-04-20 | 2026-04-20 |
| 1 | https://deepbreathingexercises.com/es/breathing-visualizer | ✓ |  |  |
| 1 | https://deepbreathingexercises.com/es/for/anxiety | ✓ |  |  |
| 1 | https://deepbreathingexercises.com/es/for/panic-attacks | ✓ |  |  |
| 1 | https://deepbreathingexercises.com/es/for/sleep | ✓ |  |  |
| 1 | https://deepbreathingexercises.com/es/for/stress | ✓ | 2026-04-20 | 2026-04-20 |
| 1 | https://deepbreathingexercises.com/languages | ✓ | 2026-04-20 | 2026-04-20 |
| 2 | https://deepbreathingexercises.com/breathe/buteyko | ✓ |  |  |
| 2 | https://deepbreathingexercises.com/breathe/physiological-sigh | ✓ |  |  |
| 2 | https://deepbreathingexercises.com/breathe/tummo | ✓ |  |  |
| 2 | https://deepbreathingexercises.com/breathe/ujjayi | ✓ |  |  |
| 2 | https://deepbreathingexercises.com/breathe/wim-hof | ✓ |  |  |
| 2 | https://deepbreathingexercises.com/de/breathe/buteyko | ✓ |  |  |
| 2 | https://deepbreathingexercises.com/de/breathe/physiological-sigh |  | 2026-04-20 | 2026-04-20 |
| 2 | https://deepbreathingexercises.com/de/breathe/tummo | ✓ |  |  |
| 2 | https://deepbreathingexercises.com/de/breathe/ujjayi | ✓ | 2026-04-20 | 2026-04-20 |
| 2 | https://deepbreathingexercises.com/de/breathe/wim-hof | ✓ |  |  |
| 2 | https://deepbreathingexercises.com/es | ✓ |  |  |
| 2 | https://deepbreathingexercises.com/es/about | ✓ |  |  |
| 2 | https://deepbreathingexercises.com/es/support |  |  |  |
| 2 | https://deepbreathingexercises.com/es/box-breathing-app | ✓ |  |  |
| 2 | https://deepbreathingexercises.com/es/box-breathing-before-presentation | ✓ | 2026-04-20 | 2026-04-20 |
| 2 | https://deepbreathingexercises.com/es/breathe | ✓ |  |  |
| 2 | https://deepbreathingexercises.com/es/coherent-breathing-app | ✓ |  |  |
| 2 | https://deepbreathingexercises.com/es/embed | ✓ | 2026-04-20 | 2026-04-20 |
| 2 | https://deepbreathingexercises.com/es/for | ✓ |  |  |
| 2 | https://deepbreathingexercises.com/es/for/athletes | ✓ | 2026-04-20 | 2026-04-20 |
| 2 | https://deepbreathingexercises.com/es/for/focus | ✓ | 2026-04-20 | 2026-04-20 |
| 2 | https://deepbreathingexercises.com/es/for/high-blood-pressure | ✓ | 2026-04-20 | 2026-04-20 |
| 2 | https://deepbreathingexercises.com/es/for/holiday-stress | ✓ | 2026-04-20 | 2026-04-20 |
| 2 | https://deepbreathingexercises.com/es/for/huberman | ✓ | 2026-04-20 | 2026-04-20 |
| 2 | https://deepbreathingexercises.com/es/for/kids |  | 2026-04-20 | 2026-04-20 |
| 2 | https://deepbreathingexercises.com/es/for/lung-capacity | ✓ |  |  |
| 2 | https://deepbreathingexercises.com/es/for/meditation | ✓ | 2026-04-20 | 2026-04-20 |
| 2 | https://deepbreathingexercises.com/es/for/pranayama | ✓ |  |  |
| 2 | https://deepbreathingexercises.com/es/for/pregnancy | ✓ |  |  |
| 2 | https://deepbreathingexercises.com/es/for/public-speaking | ✓ | 2026-04-20 | 2026-04-20 |
| 2 | https://deepbreathingexercises.com/es/for/running | ✓ | 2026-04-20 | 2026-04-20 |
| 2 | https://deepbreathingexercises.com/es/for/singing | ✓ | 2026-04-20 | 2026-04-20 |
| 2 | https://deepbreathingexercises.com/es/for/travel-anxiety | ✓ |  |  |
| 2 | https://deepbreathingexercises.com/es/holiday-breathing-exercises | ✓ |  |  |
| 2 | https://deepbreathingexercises.com/es/physiological-sigh-panic-attack | ✓ | 2026-04-20 | 2026-04-20 |
| 2 | https://deepbreathingexercises.com/es/privacy | ✓ |  |  |
| 2 | https://deepbreathingexercises.com/fr/breathe/buteyko | ✓ |  |  |
| 2 | https://deepbreathingexercises.com/fr/breathe/physiological-sigh |  | 2026-04-20 | 2026-04-20 |
| 2 | https://deepbreathingexercises.com/fr/breathe/tummo | ✓ |  |  |
| 2 | https://deepbreathingexercises.com/fr/breathe/ujjayi | ✓ | 2026-04-20 | 2026-04-20 |
| 2 | https://deepbreathingexercises.com/fr/breathe/wim-hof | ✓ |  |  |
| 2 | https://deepbreathingexercises.com/ja/breathe/buteyko | ✓ |  |  |
| 2 | https://deepbreathingexercises.com/ja/breathe/physiological-sigh | ✓ | 2026-04-20 | 2026-04-20 |
| 2 | https://deepbreathingexercises.com/ja/breathe/tummo | ✓ |  |  |
| 2 | https://deepbreathingexercises.com/ja/breathe/ujjayi | ✓ | 2026-04-20 | 2026-04-20 |
| 2 | https://deepbreathingexercises.com/ja/breathe/wim-hof | ✓ | 2026-04-20 | 2026-04-20 |
| 2 | https://deepbreathingexercises.com/pt/breathe/buteyko | ✓ |  |  |
| 2 | https://deepbreathingexercises.com/pt/breathe/physiological-sigh | ✓ | 2026-04-20 | 2026-04-20 |
| 2 | https://deepbreathingexercises.com/pt/breathe/tummo | ✓ |  |  |
| 2 | https://deepbreathingexercises.com/pt/breathe/ujjayi | ✓ | 2026-04-20 | 2026-04-20 |
| 2 | https://deepbreathingexercises.com/pt/breathe/wim-hof | ✓ | 2026-04-20 | 2026-04-20 |
| 3 | https://deepbreathingexercises.com/de | ✓ |  |  |
| 3 | https://deepbreathingexercises.com/de/1-minute-breathing-exercise | ✓ |  |  |
| 3 | https://deepbreathingexercises.com/de/2-minute-breathing-exercise | ✓ |  |  |
| 3 | https://deepbreathingexercises.com/de/4-7-8-breathing-for-insomnia | ✓ | 2026-04-20 | 2026-04-20 |
| 3 | https://deepbreathingexercises.com/de/4-7-8-breathing-timer | ✓ |  |  |
| 3 | https://deepbreathingexercises.com/de/5-minute-breathing-exercise | ✓ |  |  |
| 3 | https://deepbreathingexercises.com/de/about | ✓ |  |  |
| 3 | https://deepbreathingexercises.com/de/support |  |  |  |
| 3 | https://deepbreathingexercises.com/de/box-breathing-app | ✓ |  |  |
| 3 | https://deepbreathingexercises.com/de/box-breathing-before-presentation | ✓ | 2026-04-20 | 2026-04-20 |
| 3 | https://deepbreathingexercises.com/de/breathe | ✓ |  |  |
| 3 | https://deepbreathingexercises.com/de/breathe/4-7-8 | ✓ | 2026-04-20 | 2026-04-20 |
| 3 | https://deepbreathingexercises.com/de/breathe/belly | ✓ |  |  |
| 3 | https://deepbreathingexercises.com/de/breathe/box | ✓ |  |  |
| 3 | https://deepbreathingexercises.com/de/breathe/breath-of-fire | ✓ | 2026-04-20 | 2026-04-20 |
| 3 | https://deepbreathingexercises.com/de/breathe/coherent | ✓ |  |  |
| 3 | https://deepbreathingexercises.com/de/breathe/nadi-shodhana | ✓ | 2026-04-20 | 2026-04-20 |
| 3 | https://deepbreathingexercises.com/de/breathe/pursed-lip | ✓ | 2026-04-20 | 2026-04-20 |
| 3 | https://deepbreathingexercises.com/de/breathing-app | ✓ |  |  |
| 3 | https://deepbreathingexercises.com/de/breathing-exercises-before-surgery | ✓ |  |  |
| 3 | https://deepbreathingexercises.com/de/breathing-exercises-for-labor | ✓ | 2026-04-20 | 2026-04-20 |
| 3 | https://deepbreathingexercises.com/de/breathing-visualizer | ✓ |  |  |
| 3 | https://deepbreathingexercises.com/de/coherent-breathing-app | ✓ |  |  |
| 3 | https://deepbreathingexercises.com/de/embed | ✓ | 2026-04-20 | 2026-04-20 |
| 3 | https://deepbreathingexercises.com/de/for | ✓ |  |  |
| 3 | https://deepbreathingexercises.com/de/for/anxiety | ✓ |  |  |
| 3 | https://deepbreathingexercises.com/de/for/athletes | ✓ | 2026-04-20 | 2026-04-20 |
| 3 | https://deepbreathingexercises.com/de/for/focus | ✓ | 2026-04-20 | 2026-04-20 |
| 3 | https://deepbreathingexercises.com/de/for/high-blood-pressure |  | 2026-04-20 | 2026-04-20 |
| 3 | https://deepbreathingexercises.com/de/for/holiday-stress | ✓ | 2026-04-20 | 2026-04-20 |
| 3 | https://deepbreathingexercises.com/de/for/huberman | ✓ | 2026-04-20 | 2026-04-20 |
| 3 | https://deepbreathingexercises.com/de/for/kids | ✓ | 2026-04-20 | 2026-04-20 |
| 3 | https://deepbreathingexercises.com/de/for/lung-capacity | ✓ |  |  |
| 3 | https://deepbreathingexercises.com/de/for/meditation |  | 2026-04-20 | 2026-04-20 |
| 3 | https://deepbreathingexercises.com/de/for/panic-attacks | ✓ |  |  |
| 3 | https://deepbreathingexercises.com/de/for/pranayama | ✓ |  |  |
| 3 | https://deepbreathingexercises.com/de/for/pregnancy | ✓ | 2026-04-20 | 2026-04-20 |
| 3 | https://deepbreathingexercises.com/de/for/public-speaking | ✓ | 2026-04-20 | 2026-04-20 |
| 3 | https://deepbreathingexercises.com/de/for/running | ✓ | 2026-04-20 | 2026-04-20 |
| 3 | https://deepbreathingexercises.com/de/for/singing | ✓ | 2026-04-20 | 2026-04-20 |
| 3 | https://deepbreathingexercises.com/de/for/sleep | ✓ |  |  |
| 3 | https://deepbreathingexercises.com/de/for/stress | ✓ | 2026-04-20 | 2026-04-20 |
| 3 | https://deepbreathingexercises.com/de/for/travel-anxiety | ✓ |  |  |
| 3 | https://deepbreathingexercises.com/de/holiday-breathing-exercises | ✓ |  |  |
| 3 | https://deepbreathingexercises.com/de/physiological-sigh-panic-attack | ✓ | 2026-04-20 | 2026-04-20 |
| 3 | https://deepbreathingexercises.com/de/privacy | ✓ |  |  |
| 3 | https://deepbreathingexercises.com/fr | ✓ |  |  |
| 3 | https://deepbreathingexercises.com/fr/1-minute-breathing-exercise | ✓ |  |  |
| 3 | https://deepbreathingexercises.com/fr/2-minute-breathing-exercise | ✓ |  |  |
| 3 | https://deepbreathingexercises.com/fr/4-7-8-breathing-for-insomnia | ✓ | 2026-04-20 | 2026-04-20 |
| 3 | https://deepbreathingexercises.com/fr/4-7-8-breathing-timer | ✓ |  |  |
| 3 | https://deepbreathingexercises.com/fr/5-minute-breathing-exercise | ✓ |  |  |
| 3 | https://deepbreathingexercises.com/fr/about | ✓ |  |  |
| 3 | https://deepbreathingexercises.com/fr/support |  |  |  |
| 3 | https://deepbreathingexercises.com/fr/box-breathing-app | ✓ |  |  |
| 3 | https://deepbreathingexercises.com/fr/box-breathing-before-presentation | ✓ | 2026-04-20 | 2026-04-20 |
| 3 | https://deepbreathingexercises.com/fr/breathe | ✓ |  |  |
| 3 | https://deepbreathingexercises.com/fr/breathe/4-7-8 | ✓ | 2026-04-20 | 2026-04-20 |
| 3 | https://deepbreathingexercises.com/fr/breathe/belly | ✓ |  |  |
| 3 | https://deepbreathingexercises.com/fr/breathe/box | ✓ |  |  |
| 3 | https://deepbreathingexercises.com/fr/breathe/breath-of-fire | ✓ | 2026-04-20 | 2026-04-20 |
| 3 | https://deepbreathingexercises.com/fr/breathe/coherent | ✓ |  |  |
| 3 | https://deepbreathingexercises.com/fr/breathe/nadi-shodhana | ✓ |  |  |
| 3 | https://deepbreathingexercises.com/fr/breathe/pursed-lip | ✓ | 2026-04-20 | 2026-04-20 |
| 3 | https://deepbreathingexercises.com/fr/breathing-app | ✓ |  |  |
| 3 | https://deepbreathingexercises.com/fr/breathing-exercises-before-surgery | ✓ |  |  |
| 3 | https://deepbreathingexercises.com/fr/breathing-exercises-for-labor | ✓ | 2026-04-20 | 2026-04-20 |
| 3 | https://deepbreathingexercises.com/fr/breathing-visualizer | ✓ |  |  |
| 3 | https://deepbreathingexercises.com/fr/coherent-breathing-app | ✓ |  |  |
| 3 | https://deepbreathingexercises.com/fr/embed | ✓ | 2026-04-20 | 2026-04-20 |
| 3 | https://deepbreathingexercises.com/fr/for | ✓ |  |  |
| 3 | https://deepbreathingexercises.com/fr/for/anxiety | ✓ | 2026-04-20 | 2026-04-20 |
| 3 | https://deepbreathingexercises.com/fr/for/athletes | ✓ | 2026-04-20 | 2026-04-20 |
| 3 | https://deepbreathingexercises.com/fr/for/focus | ✓ | 2026-04-20 | 2026-04-20 |
| 3 | https://deepbreathingexercises.com/fr/for/high-blood-pressure | ✓ | 2026-04-20 | 2026-04-20 |
| 3 | https://deepbreathingexercises.com/fr/for/holiday-stress | ✓ | 2026-04-20 | 2026-04-20 |
| 3 | https://deepbreathingexercises.com/fr/for/huberman | ✓ | 2026-04-20 | 2026-04-20 |
| 3 | https://deepbreathingexercises.com/fr/for/kids | ✓ | 2026-04-20 | 2026-04-20 |
| 3 | https://deepbreathingexercises.com/fr/for/lung-capacity | ✓ |  |  |
| 3 | https://deepbreathingexercises.com/fr/for/meditation |  | 2026-04-20 | 2026-04-20 |
| 3 | https://deepbreathingexercises.com/fr/for/panic-attacks | ✓ |  |  |
| 3 | https://deepbreathingexercises.com/fr/for/pranayama | ✓ |  |  |
| 3 | https://deepbreathingexercises.com/fr/for/pregnancy | ✓ | 2026-04-20 | 2026-04-20 |
| 3 | https://deepbreathingexercises.com/fr/for/public-speaking | ✓ | 2026-04-20 | 2026-04-20 |
| 3 | https://deepbreathingexercises.com/fr/for/running | ✓ |  |  |
| 3 | https://deepbreathingexercises.com/fr/for/singing |  | 2026-04-20 | 2026-04-20 |
| 3 | https://deepbreathingexercises.com/fr/for/sleep | ✓ |  |  |
| 3 | https://deepbreathingexercises.com/fr/for/stress | ✓ | 2026-04-20 | 2026-04-20 |
| 3 | https://deepbreathingexercises.com/fr/for/travel-anxiety | ✓ |  |  |
| 3 | https://deepbreathingexercises.com/fr/holiday-breathing-exercises | ✓ |  |  |
| 3 | https://deepbreathingexercises.com/fr/physiological-sigh-panic-attack | ✓ | 2026-04-20 | 2026-04-20 |
| 3 | https://deepbreathingexercises.com/fr/privacy | ✓ |  |  |
| 3 | https://deepbreathingexercises.com/ja | ✓ |  |  |
| 3 | https://deepbreathingexercises.com/ja/1-minute-breathing-exercise | ✓ |  |  |
| 3 | https://deepbreathingexercises.com/ja/2-minute-breathing-exercise | ✓ |  |  |
| 3 | https://deepbreathingexercises.com/ja/4-7-8-breathing-for-insomnia | ✓ | 2026-04-20 | 2026-04-20 |
| 3 | https://deepbreathingexercises.com/ja/4-7-8-breathing-timer | ✓ |  |  |
| 3 | https://deepbreathingexercises.com/ja/5-minute-breathing-exercise | ✓ |  |  |
| 3 | https://deepbreathingexercises.com/ja/about | ✓ |  |  |
| 3 | https://deepbreathingexercises.com/ja/support |  |  |  |
| 3 | https://deepbreathingexercises.com/ja/box-breathing-app | ✓ |  |  |
| 3 | https://deepbreathingexercises.com/ja/box-breathing-before-presentation | ✓ | 2026-04-20 | 2026-04-20 |
| 3 | https://deepbreathingexercises.com/ja/breathe | ✓ |  |  |
| 3 | https://deepbreathingexercises.com/ja/breathe/4-7-8 | ✓ | 2026-04-20 | 2026-04-20 |
| 3 | https://deepbreathingexercises.com/ja/breathe/belly |  | 2026-04-20 | 2026-04-20 |
| 3 | https://deepbreathingexercises.com/ja/breathe/box | ✓ |  |  |
| 3 | https://deepbreathingexercises.com/ja/breathe/breath-of-fire |  | 2026-04-20 | 2026-04-20 |
| 3 | https://deepbreathingexercises.com/ja/breathe/coherent | ✓ |  |  |
| 3 | https://deepbreathingexercises.com/ja/breathe/nadi-shodhana | ✓ | 2026-04-20 | 2026-04-20 |
| 3 | https://deepbreathingexercises.com/ja/breathe/pursed-lip | ✓ | 2026-04-20 | 2026-04-20 |
| 3 | https://deepbreathingexercises.com/ja/breathing-app | ✓ |  |  |
| 3 | https://deepbreathingexercises.com/ja/breathing-exercises-before-surgery | ✓ |  |  |
| 3 | https://deepbreathingexercises.com/ja/breathing-exercises-for-labor | ✓ | 2026-04-20 | 2026-04-20 |
| 3 | https://deepbreathingexercises.com/ja/breathing-visualizer | ✓ |  |  |
| 3 | https://deepbreathingexercises.com/ja/coherent-breathing-app | ✓ |  |  |
| 3 | https://deepbreathingexercises.com/ja/embed | ✓ | 2026-04-20 | 2026-04-20 |
| 3 | https://deepbreathingexercises.com/ja/for | ✓ |  |  |
| 3 | https://deepbreathingexercises.com/ja/for/anxiety | ✓ | 2026-04-20 | 2026-04-20 |
| 3 | https://deepbreathingexercises.com/ja/for/athletes |  | 2026-04-20 | 2026-04-20 |
| 3 | https://deepbreathingexercises.com/ja/for/focus | ✓ | 2026-04-20 | 2026-04-20 |
| 3 | https://deepbreathingexercises.com/ja/for/high-blood-pressure | ✓ | 2026-04-20 | 2026-04-20 |
| 3 | https://deepbreathingexercises.com/ja/for/holiday-stress | ✓ | 2026-04-20 | 2026-04-20 |
| 3 | https://deepbreathingexercises.com/ja/for/huberman | ✓ | 2026-04-20 | 2026-04-20 |
| 3 | https://deepbreathingexercises.com/ja/for/kids |  | 2026-04-20 | 2026-04-20 |
| 3 | https://deepbreathingexercises.com/ja/for/lung-capacity | ✓ |  |  |
| 3 | https://deepbreathingexercises.com/ja/for/meditation |  | 2026-04-20 | 2026-04-20 |
| 3 | https://deepbreathingexercises.com/ja/for/panic-attacks | ✓ |  |  |
| 3 | https://deepbreathingexercises.com/ja/for/pranayama | ✓ |  |  |
| 3 | https://deepbreathingexercises.com/ja/for/pregnancy |  | 2026-04-20 | 2026-04-20 |
| 3 | https://deepbreathingexercises.com/ja/for/public-speaking | ✓ | 2026-04-20 | 2026-04-20 |
| 3 | https://deepbreathingexercises.com/ja/for/running |  | 2026-04-20 | 2026-04-20 |
| 3 | https://deepbreathingexercises.com/ja/for/singing | ✓ | 2026-04-20 | 2026-04-20 |
| 3 | https://deepbreathingexercises.com/ja/for/sleep | ✓ |  |  |
| 3 | https://deepbreathingexercises.com/ja/for/stress | ✓ | 2026-04-20 | 2026-04-20 |
| 3 | https://deepbreathingexercises.com/ja/for/travel-anxiety | ✓ |  |  |
| 3 | https://deepbreathingexercises.com/ja/holiday-breathing-exercises | ✓ |  |  |
| 3 | https://deepbreathingexercises.com/ja/physiological-sigh-panic-attack | ✓ | 2026-04-20 | 2026-04-20 |
| 3 | https://deepbreathingexercises.com/ja/privacy | ✓ |  |  |
| 3 | https://deepbreathingexercises.com/pt | ✓ |  |  |
| 3 | https://deepbreathingexercises.com/pt/1-minute-breathing-exercise | ✓ |  |  |
| 3 | https://deepbreathingexercises.com/pt/2-minute-breathing-exercise | ✓ |  |  |
| 3 | https://deepbreathingexercises.com/pt/4-7-8-breathing-for-insomnia | ✓ | 2026-04-20 | 2026-04-20 |
| 3 | https://deepbreathingexercises.com/pt/4-7-8-breathing-timer | ✓ |  |  |
| 3 | https://deepbreathingexercises.com/pt/5-minute-breathing-exercise | ✓ |  |  |
| 3 | https://deepbreathingexercises.com/pt/about | ✓ | 2026-04-20 | 2026-04-20 |
| 3 | https://deepbreathingexercises.com/pt/support |  |  |  |
| 3 | https://deepbreathingexercises.com/pt/box-breathing-app | ✓ |  |  |
| 3 | https://deepbreathingexercises.com/pt/box-breathing-before-presentation | ✓ | 2026-04-20 | 2026-04-20 |
| 3 | https://deepbreathingexercises.com/pt/breathe | ✓ |  |  |
| 3 | https://deepbreathingexercises.com/pt/breathe/4-7-8 |  | 2026-04-20 | 2026-04-20 |
| 3 | https://deepbreathingexercises.com/pt/breathe/belly | ✓ | 2026-04-20 | 2026-04-20 |
| 3 | https://deepbreathingexercises.com/pt/breathe/box | ✓ |  |  |
| 3 | https://deepbreathingexercises.com/pt/breathe/breath-of-fire | ✓ | 2026-04-20 | 2026-04-20 |
| 3 | https://deepbreathingexercises.com/pt/breathe/coherent | ✓ |  |  |
| 3 | https://deepbreathingexercises.com/pt/breathe/nadi-shodhana | ✓ | 2026-04-20 | 2026-04-20 |
| 3 | https://deepbreathingexercises.com/pt/breathe/pursed-lip | ✓ | 2026-04-20 | 2026-04-20 |
| 3 | https://deepbreathingexercises.com/pt/breathing-app | ✓ |  |  |
| 3 | https://deepbreathingexercises.com/pt/breathing-exercises-before-surgery | ✓ |  |  |
| 3 | https://deepbreathingexercises.com/pt/breathing-exercises-for-labor | ✓ | 2026-04-20 | 2026-04-20 |
| 3 | https://deepbreathingexercises.com/pt/breathing-visualizer | ✓ |  |  |
| 3 | https://deepbreathingexercises.com/pt/coherent-breathing-app | ✓ |  |  |
| 3 | https://deepbreathingexercises.com/pt/embed | ✓ | 2026-04-20 | 2026-04-20 |
| 3 | https://deepbreathingexercises.com/pt/for | ✓ |  |  |
| 3 | https://deepbreathingexercises.com/pt/for/anxiety |  | 2026-04-20 | 2026-04-20 |
| 3 | https://deepbreathingexercises.com/pt/for/athletes |  | 2026-04-20 | 2026-04-20 |
| 3 | https://deepbreathingexercises.com/pt/for/focus | ✓ | 2026-04-20 | 2026-04-20 |
| 3 | https://deepbreathingexercises.com/pt/for/high-blood-pressure | ✓ | 2026-04-20 | 2026-04-20 |
| 3 | https://deepbreathingexercises.com/pt/for/holiday-stress | ✓ | 2026-04-20 | 2026-04-20 |
| 3 | https://deepbreathingexercises.com/pt/for/huberman | ✓ | 2026-04-20 | 2026-04-20 |
| 3 | https://deepbreathingexercises.com/pt/for/kids | ✓ | 2026-04-20 | 2026-04-20 |
| 3 | https://deepbreathingexercises.com/pt/for/lung-capacity | ✓ | 2026-04-20 | 2026-04-20 |
| 3 | https://deepbreathingexercises.com/pt/for/meditation | ✓ | 2026-04-20 | 2026-04-20 |
| 3 | https://deepbreathingexercises.com/pt/for/panic-attacks | ✓ |  |  |
| 3 | https://deepbreathingexercises.com/pt/for/pranayama | ✓ |  |  |
| 3 | https://deepbreathingexercises.com/pt/for/pregnancy | ✓ | 2026-04-20 | 2026-04-20 |
| 3 | https://deepbreathingexercises.com/pt/for/public-speaking |  | 2026-04-20 | 2026-04-20 |
| 3 | https://deepbreathingexercises.com/pt/for/running | ✓ | 2026-04-20 | 2026-04-20 |
| 3 | https://deepbreathingexercises.com/pt/for/singing | ✓ | 2026-04-20 | 2026-04-20 |
| 3 | https://deepbreathingexercises.com/pt/for/sleep | ✓ |  |  |
| 3 | https://deepbreathingexercises.com/pt/for/stress | ✓ | 2026-04-20 | 2026-04-20 |
| 3 | https://deepbreathingexercises.com/pt/for/travel-anxiety | ✓ |  |  |
| 3 | https://deepbreathingexercises.com/pt/holiday-breathing-exercises | ✓ |  |  |
| 3 | https://deepbreathingexercises.com/pt/physiological-sigh-panic-attack |  | 2026-04-20 | 2026-04-20 |
| 3 | https://deepbreathingexercises.com/pt/privacy | ✓ |  |  |
| 5 | https://deepbreathingexercises.com/1-minute-breathing-exercise | ✓ |  |  |
| 5 | https://deepbreathingexercises.com/2-minute-breathing-exercise | ✓ |  |  |
| 5 | https://deepbreathingexercises.com/4-7-8-breathing-for-insomnia | ✓ |  |  |
| 5 | https://deepbreathingexercises.com/4-7-8-breathing-timer | ✓ |  |  |
| 5 | https://deepbreathingexercises.com/5-minute-breathing-exercise | ✓ |  |  |
| 5 | https://deepbreathingexercises.com/about | ✓ |  |  |
| 5 | https://deepbreathingexercises.com/support |  |  |  |
| 5 | https://deepbreathingexercises.com/box-breathing-app | ✓ |  |  |
| 5 | https://deepbreathingexercises.com/box-breathing-before-presentation | ✓ |  |  |
| 5 | https://deepbreathingexercises.com/breathe | ✓ |  |  |
| 5 | https://deepbreathingexercises.com/breathe/4-7-8 | ✓ |  |  |
| 5 | https://deepbreathingexercises.com/breathe/belly | ✓ |  |  |
| 5 | https://deepbreathingexercises.com/breathe/box | ✓ |  |  |
| 5 | https://deepbreathingexercises.com/breathe/breath-of-fire | ✓ |  |  |
| 5 | https://deepbreathingexercises.com/breathe/coherent | ✓ |  |  |
| 5 | https://deepbreathingexercises.com/breathe/nadi-shodhana | ✓ |  |  |
| 5 | https://deepbreathingexercises.com/breathe/pursed-lip | ✓ |  |  |
| 5 | https://deepbreathingexercises.com/breathing-app | ✓ |  |  |
| 5 | https://deepbreathingexercises.com/breathing-exercises-before-surgery | ✓ |  |  |
| 5 | https://deepbreathingexercises.com/breathing-exercises-for-labor | ✓ |  |  |
| 5 | https://deepbreathingexercises.com/breathing-visualizer | ✓ |  |  |
| 5 | https://deepbreathingexercises.com/coherent-breathing-app | ✓ |  |  |
| 5 | https://deepbreathingexercises.com/embed | ✓ | 2026-04-20 | 2026-04-20 |
| 5 | https://deepbreathingexercises.com/for | ✓ |  |  |
| 5 | https://deepbreathingexercises.com/for/anxiety | ✓ |  |  |
| 5 | https://deepbreathingexercises.com/for/athletes | ✓ |  |  |
| 5 | https://deepbreathingexercises.com/for/focus | ✓ |  |  |
| 5 | https://deepbreathingexercises.com/for/high-blood-pressure | ✓ |  |  |
| 5 | https://deepbreathingexercises.com/for/holiday-stress | ✓ |  |  |
| 5 | https://deepbreathingexercises.com/for/huberman | ✓ |  |  |
| 5 | https://deepbreathingexercises.com/for/kids | ✓ |  |  |
| 5 | https://deepbreathingexercises.com/for/lung-capacity | ✓ |  |  |
| 5 | https://deepbreathingexercises.com/for/meditation | ✓ |  |  |
| 5 | https://deepbreathingexercises.com/for/panic-attacks | ✓ |  |  |
| 5 | https://deepbreathingexercises.com/for/pranayama | ✓ |  |  |
| 5 | https://deepbreathingexercises.com/for/pregnancy | ✓ |  |  |
| 5 | https://deepbreathingexercises.com/for/public-speaking | ✓ |  |  |
| 5 | https://deepbreathingexercises.com/for/running | ✓ |  |  |
| 5 | https://deepbreathingexercises.com/for/singing | ✓ |  |  |
| 5 | https://deepbreathingexercises.com/for/sleep | ✓ |  |  |
| 5 | https://deepbreathingexercises.com/for/stress | ✓ |  |  |
| 5 | https://deepbreathingexercises.com/for/travel-anxiety | ✓ |  |  |
| 5 | https://deepbreathingexercises.com/holiday-breathing-exercises | ✓ |  |  |
| 5 | https://deepbreathingexercises.com/physiological-sigh-panic-attack | ✓ |  |  |
| 5 | https://deepbreathingexercises.com/privacy | ✓ |  |  |
| 3 | https://deepbreathingexercises.com/it/1-minute-breathing-exercise |  |  |  |
| 3 | https://deepbreathingexercises.com/it/2-minute-breathing-exercise |  |  |  |
| 3 | https://deepbreathingexercises.com/it/4-7-8-breathing-for-insomnia |  |  |  |
| 3 | https://deepbreathingexercises.com/it/5-minute-breathing-exercise |  |  |  |
| 3 | https://deepbreathingexercises.com/it/about |  |  |  |
| 3 | https://deepbreathingexercises.com/it/about/abi |  |  |  |
| 3 | https://deepbreathingexercises.com/it/about/editorial-policy |  |  |  |
| 3 | https://deepbreathingexercises.com/it/box-breathing-app |  |  |  |
| 3 | https://deepbreathingexercises.com/it/box-breathing-before-presentation |  |  |  |
| 3 | https://deepbreathingexercises.com/it/breathe/4-7-8 |  |  |  |
| 3 | https://deepbreathingexercises.com/it/breathe/9d-breathwork |  |  |  |
| 3 | https://deepbreathingexercises.com/it/breathe/breath-of-fire |  |  |  |
| 2 | https://deepbreathingexercises.com/it/breathe/buteyko |  |  |  |
| 3 | https://deepbreathingexercises.com/it/breathe/hope-cartel-9d-breathwork |  |  |  |
| 3 | https://deepbreathingexercises.com/it/breathe/nadi-shodhana |  |  |  |
| 2 | https://deepbreathingexercises.com/it/breathe/physiological-sigh |  |  |  |
| 3 | https://deepbreathingexercises.com/it/breathe/pursed-lip |  |  |  |
| 2 | https://deepbreathingexercises.com/it/breathe/tummo |  |  |  |
| 2 | https://deepbreathingexercises.com/it/breathe/ujjayi |  |  |  |
| 2 | https://deepbreathingexercises.com/it/breathe/wim-hof |  |  |  |
| 3 | https://deepbreathingexercises.com/it/breathing-app |  |  |  |
| 3 | https://deepbreathingexercises.com/it/breathing-exercises-before-surgery |  |  |  |
| 3 | https://deepbreathingexercises.com/it/breathing-exercises-for-labor |  |  |  |
| 3 | https://deepbreathingexercises.com/it/breathing-visualizer |  |  |  |
| 3 | https://deepbreathingexercises.com/it/coherent-breathing-app |  |  |  |
| 3 | https://deepbreathingexercises.com/it/embed |  |  |  |
| 3 | https://deepbreathingexercises.com/it/for |  |  |  |
| 3 | https://deepbreathingexercises.com/it/for/anxiety |  |  |  |
| 3 | https://deepbreathingexercises.com/it/for/athletes |  |  |  |
| 3 | https://deepbreathingexercises.com/it/for/focus |  |  |  |
| 3 | https://deepbreathingexercises.com/it/for/high-blood-pressure |  |  |  |
| 3 | https://deepbreathingexercises.com/it/for/holiday-stress |  |  |  |
| 3 | https://deepbreathingexercises.com/it/for/huberman |  |  |  |
| 3 | https://deepbreathingexercises.com/it/for/kids |  |  |  |
| 3 | https://deepbreathingexercises.com/it/for/lung-capacity |  |  |  |
| 3 | https://deepbreathingexercises.com/it/for/meditation |  |  |  |
| 3 | https://deepbreathingexercises.com/it/for/panic-attacks |  |  |  |
| 3 | https://deepbreathingexercises.com/it/for/pranayama |  |  |  |
| 3 | https://deepbreathingexercises.com/it/for/pregnancy |  |  |  |
| 3 | https://deepbreathingexercises.com/it/for/public-speaking |  |  |  |
| 3 | https://deepbreathingexercises.com/it/for/running |  |  |  |
| 3 | https://deepbreathingexercises.com/it/for/singing |  |  |  |
| 3 | https://deepbreathingexercises.com/it/for/sleep |  |  |  |
| 3 | https://deepbreathingexercises.com/it/for/stress |  |  |  |
| 3 | https://deepbreathingexercises.com/it/for/travel-anxiety |  |  |  |
| 3 | https://deepbreathingexercises.com/it/holiday-breathing-exercises |  |  |  |
| 3 | https://deepbreathingexercises.com/it/physiological-sigh-panic-attack |  |  |  |
| 3 | https://deepbreathingexercises.com/nl |  |  |  |
| 3 | https://deepbreathingexercises.com/nl/1-minute-breathing-exercise |  |  |  |
| 3 | https://deepbreathingexercises.com/nl/2-minute-breathing-exercise |  |  |  |
| 3 | https://deepbreathingexercises.com/nl/4-7-8-breathing-for-insomnia |  |  |  |
| 3 | https://deepbreathingexercises.com/nl/4-7-8-breathing-timer |  |  |  |
| 3 | https://deepbreathingexercises.com/nl/5-minute-breathing-exercise |  |  |  |
| 3 | https://deepbreathingexercises.com/nl/about |  |  |  |
| 3 | https://deepbreathingexercises.com/nl/about/abi |  |  |  |
| 3 | https://deepbreathingexercises.com/nl/about/editorial-policy |  |  |  |
| 3 | https://deepbreathingexercises.com/nl/box-breathing-app |  |  |  |
| 3 | https://deepbreathingexercises.com/nl/box-breathing-before-presentation |  |  |  |
| 3 | https://deepbreathingexercises.com/nl/breathe |  |  |  |
| 3 | https://deepbreathingexercises.com/nl/breathe/4-7-8 |  |  |  |
| 3 | https://deepbreathingexercises.com/nl/breathe/9d-breathwork |  |  |  |
| 3 | https://deepbreathingexercises.com/nl/breathe/belly |  |  |  |
| 3 | https://deepbreathingexercises.com/nl/breathe/box |  |  |  |
| 3 | https://deepbreathingexercises.com/nl/breathe/breath-of-fire |  |  |  |
| 2 | https://deepbreathingexercises.com/nl/breathe/buteyko |  |  |  |
| 3 | https://deepbreathingexercises.com/nl/breathe/coherent |  |  |  |
| 3 | https://deepbreathingexercises.com/nl/breathe/hope-cartel-9d-breathwork |  |  |  |
| 3 | https://deepbreathingexercises.com/nl/breathe/nadi-shodhana |  |  |  |
| 2 | https://deepbreathingexercises.com/nl/breathe/physiological-sigh |  |  |  |
| 3 | https://deepbreathingexercises.com/nl/breathe/pursed-lip |  |  |  |
| 2 | https://deepbreathingexercises.com/nl/breathe/tummo |  |  |  |
| 2 | https://deepbreathingexercises.com/nl/breathe/ujjayi |  |  |  |
| 2 | https://deepbreathingexercises.com/nl/breathe/wim-hof |  |  |  |
| 3 | https://deepbreathingexercises.com/nl/breathing-app |  |  |  |
| 3 | https://deepbreathingexercises.com/nl/breathing-exercises-before-surgery |  |  |  |
| 3 | https://deepbreathingexercises.com/nl/breathing-exercises-for-labor |  |  |  |
| 3 | https://deepbreathingexercises.com/nl/breathing-visualizer |  |  |  |
| 3 | https://deepbreathingexercises.com/nl/coherent-breathing-app |  |  |  |
| 3 | https://deepbreathingexercises.com/nl/embed |  |  |  |
| 3 | https://deepbreathingexercises.com/nl/for |  |  |  |
| 3 | https://deepbreathingexercises.com/nl/for/anxiety |  |  |  |
| 3 | https://deepbreathingexercises.com/nl/for/athletes |  |  |  |
| 3 | https://deepbreathingexercises.com/nl/for/focus |  |  |  |
| 3 | https://deepbreathingexercises.com/nl/for/high-blood-pressure |  |  |  |
| 3 | https://deepbreathingexercises.com/nl/for/holiday-stress |  |  |  |
| 3 | https://deepbreathingexercises.com/nl/for/huberman |  |  |  |
| 3 | https://deepbreathingexercises.com/nl/for/kids |  |  |  |
| 3 | https://deepbreathingexercises.com/nl/for/lung-capacity |  |  |  |
| 3 | https://deepbreathingexercises.com/nl/for/meditation |  |  |  |
| 3 | https://deepbreathingexercises.com/nl/for/panic-attacks |  |  |  |
| 3 | https://deepbreathingexercises.com/nl/for/pranayama |  |  |  |
| 3 | https://deepbreathingexercises.com/nl/for/pregnancy |  |  |  |
| 3 | https://deepbreathingexercises.com/nl/for/public-speaking |  |  |  |
| 3 | https://deepbreathingexercises.com/nl/for/running |  |  |  |
| 3 | https://deepbreathingexercises.com/nl/for/singing |  |  |  |
| 3 | https://deepbreathingexercises.com/nl/for/sleep |  |  |  |
| 3 | https://deepbreathingexercises.com/nl/for/stress |  |  |  |
| 3 | https://deepbreathingexercises.com/nl/for/travel-anxiety |  |  |  |
| 3 | https://deepbreathingexercises.com/nl/holiday-breathing-exercises |  |  |  |
| 3 | https://deepbreathingexercises.com/nl/physiological-sigh-panic-attack |  |  |  |
| 3 | https://deepbreathingexercises.com/nl/privacy |  |  |  |
| 3 | https://deepbreathingexercises.com/nl/support |  |  |  |
| 3 | https://deepbreathingexercises.com/pl |  |  |  |
| 3 | https://deepbreathingexercises.com/pl/1-minute-breathing-exercise |  |  |  |
| 3 | https://deepbreathingexercises.com/pl/2-minute-breathing-exercise |  |  |  |
| 3 | https://deepbreathingexercises.com/pl/4-7-8-breathing-for-insomnia |  |  |  |
| 3 | https://deepbreathingexercises.com/pl/4-7-8-breathing-timer |  |  |  |
| 3 | https://deepbreathingexercises.com/pl/5-minute-breathing-exercise |  |  |  |
| 3 | https://deepbreathingexercises.com/pl/about |  |  |  |
| 3 | https://deepbreathingexercises.com/pl/about/abi |  |  |  |
| 3 | https://deepbreathingexercises.com/pl/about/editorial-policy |  |  |  |
| 3 | https://deepbreathingexercises.com/pl/box-breathing-app |  |  |  |
| 3 | https://deepbreathingexercises.com/pl/box-breathing-before-presentation |  |  |  |
| 3 | https://deepbreathingexercises.com/pl/breathe |  |  |  |
| 3 | https://deepbreathingexercises.com/pl/breathe/4-7-8 |  |  |  |
| 3 | https://deepbreathingexercises.com/pl/breathe/9d-breathwork |  |  |  |
| 3 | https://deepbreathingexercises.com/pl/breathe/belly |  |  |  |
| 3 | https://deepbreathingexercises.com/pl/breathe/box |  |  |  |
| 3 | https://deepbreathingexercises.com/pl/breathe/breath-of-fire |  |  |  |
| 2 | https://deepbreathingexercises.com/pl/breathe/buteyko |  |  |  |
| 3 | https://deepbreathingexercises.com/pl/breathe/coherent |  |  |  |
| 3 | https://deepbreathingexercises.com/pl/breathe/hope-cartel-9d-breathwork |  |  |  |
| 3 | https://deepbreathingexercises.com/pl/breathe/nadi-shodhana |  |  |  |
| 2 | https://deepbreathingexercises.com/pl/breathe/physiological-sigh |  |  |  |
| 3 | https://deepbreathingexercises.com/pl/breathe/pursed-lip |  |  |  |
| 2 | https://deepbreathingexercises.com/pl/breathe/tummo |  |  |  |
| 2 | https://deepbreathingexercises.com/pl/breathe/ujjayi |  |  |  |
| 2 | https://deepbreathingexercises.com/pl/breathe/wim-hof |  |  |  |
| 3 | https://deepbreathingexercises.com/pl/breathing-app |  |  |  |
| 3 | https://deepbreathingexercises.com/pl/breathing-exercises-before-surgery |  |  |  |
| 3 | https://deepbreathingexercises.com/pl/breathing-exercises-for-labor |  |  |  |
| 3 | https://deepbreathingexercises.com/pl/breathing-visualizer |  |  |  |
| 3 | https://deepbreathingexercises.com/pl/coherent-breathing-app |  |  |  |
| 3 | https://deepbreathingexercises.com/pl/embed |  |  |  |
| 3 | https://deepbreathingexercises.com/pl/for |  |  |  |
| 3 | https://deepbreathingexercises.com/pl/for/anxiety |  |  |  |
| 3 | https://deepbreathingexercises.com/pl/for/athletes |  |  |  |
| 3 | https://deepbreathingexercises.com/pl/for/focus |  |  |  |
| 3 | https://deepbreathingexercises.com/pl/for/high-blood-pressure |  |  |  |
| 3 | https://deepbreathingexercises.com/pl/for/holiday-stress |  |  |  |
| 3 | https://deepbreathingexercises.com/pl/for/huberman |  |  |  |
| 3 | https://deepbreathingexercises.com/pl/for/kids |  |  |  |
| 3 | https://deepbreathingexercises.com/pl/for/lung-capacity |  |  |  |
| 3 | https://deepbreathingexercises.com/pl/for/meditation |  |  |  |
| 3 | https://deepbreathingexercises.com/pl/for/panic-attacks |  |  |  |
| 3 | https://deepbreathingexercises.com/pl/for/pranayama |  |  |  |
| 3 | https://deepbreathingexercises.com/pl/for/pregnancy |  |  |  |
| 3 | https://deepbreathingexercises.com/pl/for/public-speaking |  |  |  |
| 3 | https://deepbreathingexercises.com/pl/for/running |  |  |  |
| 3 | https://deepbreathingexercises.com/pl/for/singing |  |  |  |
| 3 | https://deepbreathingexercises.com/pl/for/sleep |  |  |  |
| 3 | https://deepbreathingexercises.com/pl/for/stress |  |  |  |
| 3 | https://deepbreathingexercises.com/pl/for/travel-anxiety |  |  |  |
| 3 | https://deepbreathingexercises.com/pl/holiday-breathing-exercises |  |  |  |
| 3 | https://deepbreathingexercises.com/pl/physiological-sigh-panic-attack |  |  |  |
| 3 | https://deepbreathingexercises.com/pl/privacy |  |  |  |
| 3 | https://deepbreathingexercises.com/pl/support |  |  |  |
| 3 | https://deepbreathingexercises.com/sv |  |  |  |
| 3 | https://deepbreathingexercises.com/sv/1-minute-breathing-exercise |  |  |  |
| 3 | https://deepbreathingexercises.com/sv/2-minute-breathing-exercise |  |  |  |
| 3 | https://deepbreathingexercises.com/sv/4-7-8-breathing-for-insomnia |  |  |  |
| 3 | https://deepbreathingexercises.com/sv/4-7-8-breathing-timer |  |  |  |
| 3 | https://deepbreathingexercises.com/sv/5-minute-breathing-exercise |  |  |  |
| 3 | https://deepbreathingexercises.com/sv/about |  |  |  |
| 3 | https://deepbreathingexercises.com/sv/about/abi |  |  |  |
| 3 | https://deepbreathingexercises.com/sv/about/editorial-policy |  |  |  |
| 3 | https://deepbreathingexercises.com/sv/box-breathing-app |  |  |  |
| 3 | https://deepbreathingexercises.com/sv/box-breathing-before-presentation |  |  |  |
| 3 | https://deepbreathingexercises.com/sv/breathe |  |  |  |
| 3 | https://deepbreathingexercises.com/sv/breathe/4-7-8 |  |  |  |
| 3 | https://deepbreathingexercises.com/sv/breathe/9d-breathwork |  |  |  |
| 3 | https://deepbreathingexercises.com/sv/breathe/belly |  |  |  |
| 3 | https://deepbreathingexercises.com/sv/breathe/box |  |  |  |
| 3 | https://deepbreathingexercises.com/sv/breathe/breath-of-fire |  |  |  |
| 2 | https://deepbreathingexercises.com/sv/breathe/buteyko |  |  |  |
| 3 | https://deepbreathingexercises.com/sv/breathe/coherent |  |  |  |
| 3 | https://deepbreathingexercises.com/sv/breathe/hope-cartel-9d-breathwork |  |  |  |
| 3 | https://deepbreathingexercises.com/sv/breathe/nadi-shodhana |  |  |  |
| 2 | https://deepbreathingexercises.com/sv/breathe/physiological-sigh |  |  |  |
| 3 | https://deepbreathingexercises.com/sv/breathe/pursed-lip |  |  |  |
| 2 | https://deepbreathingexercises.com/sv/breathe/tummo |  |  |  |
| 2 | https://deepbreathingexercises.com/sv/breathe/ujjayi |  |  |  |
| 2 | https://deepbreathingexercises.com/sv/breathe/wim-hof |  |  |  |
| 3 | https://deepbreathingexercises.com/sv/breathing-app |  |  |  |
| 3 | https://deepbreathingexercises.com/sv/breathing-exercises-before-surgery |  |  |  |
| 3 | https://deepbreathingexercises.com/sv/breathing-exercises-for-labor |  |  |  |
| 3 | https://deepbreathingexercises.com/sv/breathing-visualizer |  |  |  |
| 3 | https://deepbreathingexercises.com/sv/coherent-breathing-app |  |  |  |
| 3 | https://deepbreathingexercises.com/sv/embed |  |  |  |
| 3 | https://deepbreathingexercises.com/sv/for |  |  |  |
| 3 | https://deepbreathingexercises.com/sv/for/anxiety |  |  |  |
| 3 | https://deepbreathingexercises.com/sv/for/athletes |  |  |  |
| 3 | https://deepbreathingexercises.com/sv/for/focus |  |  |  |
| 3 | https://deepbreathingexercises.com/sv/for/high-blood-pressure |  |  |  |
| 3 | https://deepbreathingexercises.com/sv/for/holiday-stress |  |  |  |
| 3 | https://deepbreathingexercises.com/sv/for/huberman |  |  |  |
| 3 | https://deepbreathingexercises.com/sv/for/kids |  |  |  |
| 3 | https://deepbreathingexercises.com/sv/for/lung-capacity |  |  |  |
| 3 | https://deepbreathingexercises.com/sv/for/meditation |  |  |  |
| 3 | https://deepbreathingexercises.com/sv/for/panic-attacks |  |  |  |
| 3 | https://deepbreathingexercises.com/sv/for/pranayama |  |  |  |
| 3 | https://deepbreathingexercises.com/sv/for/pregnancy |  |  |  |
| 3 | https://deepbreathingexercises.com/sv/for/public-speaking |  |  |  |
| 3 | https://deepbreathingexercises.com/sv/for/running |  |  |  |
| 3 | https://deepbreathingexercises.com/sv/for/singing |  |  |  |
| 3 | https://deepbreathingexercises.com/sv/for/sleep |  |  |  |
| 3 | https://deepbreathingexercises.com/sv/for/stress |  |  |  |
| 3 | https://deepbreathingexercises.com/sv/for/travel-anxiety |  |  |  |
| 3 | https://deepbreathingexercises.com/sv/holiday-breathing-exercises |  |  |  |
| 3 | https://deepbreathingexercises.com/sv/physiological-sigh-panic-attack |  |  |  |
| 3 | https://deepbreathingexercises.com/sv/privacy |  |  |  |
| 3 | https://deepbreathingexercises.com/sv/support |  |  |  |
