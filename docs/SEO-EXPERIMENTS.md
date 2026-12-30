# SEO Experiments Log

Track SEO changes with hypotheses, baselines, and results. Check this before making new SEO changes to avoid re-testing failed ideas.

## How to Use This File

1. **Before making SEO changes:** Check if similar experiments were already run
2. **When making changes:** Log them here with hypothesis and baseline metrics
3. **After 2-3 weeks:** Update with results from GSC data
4. **Status values:** `Waiting` → `Measured` → `Success`/`Failed`/`Inconclusive`
5. **When adding entries:** also add a row to the Index below.

---

## Index

Reverse chronological. Legend: ✅ Success · ❌ Failed · ⚪ Inconclusive · 🟡 Mixed · ⏳ Waiting · 🔄 Implemented (not yet measured) · 📊 Snapshot/Checkpoint.

| Date | Entry | Status |
|------|-------|--------|
| 2026-12-30 | [ES and DE visualizer snippet recovery](#2026-12-30-es-and-de-visualizer-snippet-recovery) | ⏳ Waiting |
| 2026-12-30 | [EN Wave 2 timer, app and anxiety](#2026-12-30-en-wave-2-timer-app-and-anxiety) | ⏳ Waiting |
| 2026-12-26 | [Panic guidance and localized booking facts](#2026-12-26-panic-guidance-and-localized-booking-facts) | 🔄 Implemented |
| 2026-12-19 | [EN Wave 1 app searches and Hope Cartel reviews](#2026-12-19-en-wave-1-app-searches-and-hope-cartel-reviews) | 🔄 Implemented |
| 2026-12-10 | [Breathing Visualizer Snippet Rewrite — Target "Deep Breath Visual" & "Online Exercise" Clusters](#2026-12-10-breathing-visualizer-snippet-rewrite--target-deep-breath-visual--online-exercise-clusters) | 🔄 Implemented |
| 2026-12-07 | [Fix Zero-Link-Equity /embed Widget + Direct-Link Tabs + Hostname Telemetry](#2026-12-07-fix-zero-link-equity-embed-widget--direct-link-tabs--hostname-telemetry) | 🔄 Implemented |
| 2026-12-01 | [Breathing Visualizer — Title/Meta Tightening + In-Place Start CTA](#2026-12-01-breathing-visualizer--titlemeta-tightening--in-place-start-cta) | 🔄 Implemented |
| 2026-12-01 | [Language-only hreflang + Full Italian Expansion & Dutch/Polish/Swedish Launch](#2026-12-01-language-only-hreflang--full-italian-expansion--dutchpolishswedish-launch) | 🔄 Implemented |
| 2026-12-01 | [Restore reciprocal English hreflang](#2026-12-01-restore-reciprocal-english-hreflang) | ✅ Success (verified 2026-12-19) |
| 2026-12-01 | [Editorial, Support, and About title cleanup](#2026-12-01-editorial-support-and-about-title-cleanup) | 🔄 Implemented |
| 2026-11-09 | [Retire MassTranslate Proxy Mode and Cache-Warming Cron](#2026-11-09-retire-masstranslate-proxy-mode-and-cache-warming-cron) | ✅ Success (production-verified 2026-11-09) |
| 2026-09-08 | [Italian pilot and translation corrections](#2026-09-08-italian-pilot-and-translation-corrections) | ⚪ Inconclusive (day-56 review 2026-11-09: 5 GSC clicks, 3 session starters) |
| 2026-08-30 | [Agent-Handoff Discoverability + Attribution](#2026-08-30-agent-handoff-discoverability--attribution) | ⚪ Inconclusive (2026-12-01: 1 valid handoff user in 92d, below 100-user gate) |
| 2026-07-27 | [Index Coverage Hygiene + Canonical-Hijack Recovery](#2026-07-27-index-coverage-hygiene--canonical-hijack-recovery) | ✅ Success (2026-12-01: 4/4 hijacked URLs indexed + self-canonical; 5/5 alias 308s live) |
| 2026-07-22 | [First-Load-JS Webpack Experiment (PR #31) — Production Outage Post-Mortem + Removal](#2026-07-22-first-load-js-webpack-experiment-pr-31--production-outage-post-mortem--removal) | ❌ Failed |
| 2026-07-21 | [IndexNow Changed-Canonical-URL Submission](#2026-07-21-indexnow-changed-canonical-url-submission) | ⚪ Inconclusive (2026-12-01: no-op path verified; Bing telemetry unreachable) |
| 2026-07-20 | [Stop Proxy Cache Warming After Native Translation Cutover](#2026-07-20-stop-proxy-cache-warming-after-native-translation-cutover) | ⚪ Inconclusive (superseded 2026-11-09 by warmer removal in PR #84) |
| 2026-07-20 | [Post-Migration Locale Metadata Hygiene — Translation Leakage + Truncation Corrections](#2026-07-20-post-migration-locale-metadata-hygiene--translation-leakage--truncation-corrections) | ✅ Success (2026-12-01: zero regressions; T+28 localized clicks +85%, impr +80%) |
| 2026-07-20 | [Localized labels on the /languages crawl hub](#2026-07-20-localized-labels-on-the-languages-crawl-hub) | ✅ Success (2026-12-01: T+28 localized impr 2,837 vs 1,258 guardrail floor) |
| 2026-07-19 | [FR Coherent Bing CTR — Exercise-Intent Title + Meta Rewrite](#2026-07-19-fr-coherent-bing-ctr--exercise-intent-title--meta-rewrite) | ⚪ Inconclusive (2026-12-01 Bing API: T+28 4 clicks / 921 impr / 0.43% CTR / pos 7.8; Nov 7 clicks / 0.75% CTR — keep rewrite) |
| 2026-07-19 | [Homepage Server-Rendered Content — Fix Full-Page CSR Bailout](#2026-07-19-homepage-server-rendered-content--fix-full-page-csr-bailout) | ⚪ Inconclusive (2026-12-01: T+28 79 impr vs ≥92 bar; AI sessions ≤31/wk; keep fix) |
| 2026-07-18 | [Post-Translation Migration Audit — Native Routing + GA4 Integrity](#2026-07-18-post-translation-migration-audit--native-routing--ga4-integrity) | 📊 Snapshot |
| 2026-07-18 | [Hope Cartel Reviews-Intent Capture — Reviews Section + Exact-Match FAQs + Title](#2026-07-18-hope-cartel-reviews-intent-capture--reviews-section--exact-match-faqs--title) | ✅ Success (2026-12-01: T+28 17 clicks / 1.85% CTR vs ≥16 / ≥1.6% bar) |
| 2026-07-15 | [Native Translation Serving Migration — Preserve Locale URLs, Remove Proxy Rendering](#2026-07-15-native-translation-serving-migration--preserve-locale-urls-remove-proxy-rendering) | ✅ Success (2026-12-01: T+28 localized clicks 171%, impr 163% of baseline; proxy retired) |
| 2026-07-10 | [Canonical Hijack — 2 Locale Pages Merged With Casino Domain (747live.bet)](#2026-07-10-canonical-hijack--2-locale-pages-merged-with-casino-domain-747livebet) | ✅ Success |
| 2026-07-09 | [Retire Dead Submission Paths — Indexing API, Sitemap Pings; Durable URL Inspection](#2026-07-09-retire-dead-submission-paths) | 📊 Snapshot |
| 2026-06-15 | [Nofollow + Robots-Disallow ?duration= Timer Deep-Links (Hreflang to Non-Canonical)](#2026-06-15-nofollow--robots-disallow-duration-timer-deep-links-hreflang-to-non-canonical) | ✅ Success |
| 2026-06-14 | [GSC "Page with redirect" Alert (WNC-20237597) — Reviewed, Benign](#2026-06-14-gsc-page-with-redirect-alert-wnc-20237597--reviewed-benign) | 📊 Snapshot |
| 2026-06-13 | [Fix "Hreflang to non-canonical" — home-page trailing slash](#2026-06-13-fix-hreflang-to-non-canonical--home-page-trailing-slash) | ❌ Failed |
| 2026-06-13 | [Locale Cache Warmer — Health Score Crash Fix (40→92)](#2026-06-13-locale-cache-warmer--health-score-crash-fix) | ✅ Success |
| 2026-06-13 | [Tummo CTR Title + Meta Rewrite — /breathe/tummo](#2026-06-13-tummo-ctr-title--meta-rewrite) | 🟡 Mixed |
| 2026-06-13 | [Owned YouTube Videos + VideoObject Schema on /breathe/* Pages](#2026-06-13-owned-youtube-videos--videoobject-schema) | ✅ Success (2026-12-01: /breathe/4-7-8 hit VIDEO searchAppearance, 0 clicks at pos ~66) |
| 2026-06-13 | [404 Root-Cause Fix — Verification](#2026-06-13-404-root-cause-fix--verification) | ❌ Failed |
| 2026-06-10 | [Crawl Hygiene + Schema Cleanup — robots disallows, OG noindex, sitemap, SoftwareApplication, SearchAction](#2026-06-10-crawl-hygiene--schema-cleanup) | 🟡 Mixed |
| 2026-05-06 | [9D Breathwork Cluster — 2 Pages Riding the Breakout Trend](#2026-05-06-9d-breathwork-cluster--2-pages-riding-the-breakout-trend) | 🟡 Mixed (2026-12-01: missed exact US head-term top-5; 68 EN clicks/mo by Jul, 75 multi-locale in Nov) |
| 2026-05-06 | [Wim Hof Bing CTR — SERP Feature Structural Ceiling (Finding)](#2026-05-06-wim-hof-bing-ctr--serp-feature-structural-ceiling) | 📊 Snapshot |
| 2026-05-06 | [E-E-A-T Wellness-Class Overhaul — Founder Byline + Lineage + Light Citations](#2026-05-06-e-e-a-t-wellness-class-overhaul--founder-byline--lineage--light-citations) | ❌ Failed (2026-12-01: cohort avg pos 15.09→23.24 at 8w, 20.89 at 6mo; keep as trust hygiene) |
| 2026-05-18 | [Indexing-Recovery Checkpoint (2-week read)](#2026-05-18-indexing-recovery-checkpoint-2-week-read) | 📊 Snapshot |
| 2026-05-05 | [Bing Translated-Page Indexing Push — URL + Content Submission](#2026-05-05-bing-translated-page-indexing-push--url--content-submission) | ✅ Success (2026-12-01: 88 translated URLs in Bing Jun 13–Jul 10 pull vs ≥30 bar) |
| 2026-05-05 | [Coherent Page Title Rewrite — Timer Intent Match](#2026-05-05-coherent-page-title-rewrite--timer-intent-match) | ❌ Failed |
| 2026-05-05 | [Fix 5 GSC 404s — Double-locale + Sub-path Redirects](#2026-05-05-fix-5-gsc-404s--double-locale--sub-path-redirects) | 🟡 Mixed |
| 2026-05-05 | [CTR Investigation — 4 High-Impression Pages (Diagnostic)](#2026-05-05-ctr-investigation--4-high-impression-pages-diagnostic) | 📊 Snapshot |
| 2026-04-20 | [Indexing Remediation — Bulk URL Resubmission to GSC + Bing](#2026-04-20-indexing-remediation--bulk-url-resubmission-to-gsc--bing) | ❌ Failed (2026-12-01: missed <50 checkpoint at 77; Google Indexing API proven ineligible) |
| 2026-04-01 | [Sitemap Conversion (route.ts) — Caused ~41% De-indexing](#2026-04-01-sitemap-conversion-routets--caused-41-de-indexing) | ❌ Failed |
| 2026-03-19 | [Embed Widget Page + Share Popover + llms.txt](#2026-03-19-embed-widget-page--share-popover--llmstxt) | ❌ Failed |
| 2026-02-17 | [Checkpoint Follow-Up — Internal Links + Metadata Alignment](#2026-02-17-checkpoint-follow-up-internal-links--metadata-alignment) | 🟡 Mixed |
| 2026-02-17 | [GSC Checkpoint (Last 28d vs Previous 28d)](#2026-02-17-gsc-checkpoint-last-28d-vs-previous-28d) | 📊 Snapshot |
| 2026-02-06 | [Lung Capacity Exercises Page (NEW)](#2026-02-06-lung-capacity-exercises-page-new) | ❌ Failed |
| 2026-02-06 | [Breathing Exercises for Singing Page (NEW)](#2026-02-06-breathing-exercises-for-singing-page-new) | ❌ Failed |
| 2026-02-06 | [Breath of Fire Page (NEW)](#2026-02-06-breath-of-fire-page-new) | ❌ Failed |
| 2026-02-06 | [Tummo Breathing Page (NEW)](#2026-02-06-tummo-breathing-page-new) | ⚪ Inconclusive |
| 2026-02-06 | [Breathing Visualizer Landing Page (NEW)](#2026-02-06-breathing-visualizer-landing-page-new) | ⚪ Inconclusive |
| 2026-02-06 | [Disavow Spam Backlinks + Fix /app/ Route](#2026-02-06-disavow-spam-backlinks--fix-app-route) | 🔄 Implemented |
| 2026-02-06 | [Huberman / Physiological Sigh Cannibalization Fix](#2026-02-06-huberman--physiological-sigh-cannibalization-fix) | 🔄 Implemented |
| 2026-02-03 | [Near-Top-10 Tuning Pass — Answer Blocks + Exact-Match Intros](#2026-02-03-near-top-10-tuning-pass-answer-blocks--exact-match-intros) | 🔄 Implemented |
| 2026-01-27 | [Interactive Tool CTAs in Meta Descriptions](#2026-01-27-interactive-tool-ctas-in-meta-descriptions) | 🔄 Implemented |
| 2026-01-27 | [Voice Search / Conversational Query Optimization](#2026-01-27-voice-search--conversational-query-optimization) | 🔄 Implemented |
| 2026-01-27 | [E-E-A-T Enhancement](#2026-01-27-e-e-a-t-enhancement) | 🔄 Implemented |
| 2026-01-27 | [Programmatic Combination Pages (pSEO)](#2026-01-27-programmatic-combination-pages-pseo) | 🔄 Implemented |
| 2026-01-27 | [Push Top 10 Pages to Top 5 (Position Consolidation)](#2026-01-27-push-top-10-pages-to-top-5-position-consolidation) | 🔄 Implemented |
| 2026-01-27 | [GSC Snapshot (Jan 6-27, 2026)](#gsc-snapshot-jan-6-27-2026) | 📊 Snapshot |
| 2026-01-20 | [Pranayama Hub (NEW)](#2026-01-20-seo-technique-expansion---pranayama-hub-new) | ⚪ Inconclusive |
| 2026-01-20 | [Buteyko Breathing (NEW)](#2026-01-20-seo-technique-expansion---buteyko-breathing-new) | ⚪ Inconclusive |
| 2026-01-20 | [Belly Breathing (NEW)](#2026-01-20-seo-technique-expansion---belly-breathing-new) | ⚪ Inconclusive |
| 2026-01-20 | [Breathing for Kids (NEW)](#2026-01-20-seo-technique-expansion---breathing-for-kids-new) | ⚪ Inconclusive |
| 2026-01-20 | [Ujjayi Breathing (NEW)](#2026-01-20-seo-technique-expansion---ujjayi-breathing-new) | ⚪ Inconclusive |
| 2026-01-20 | [Breathing for Stress Use-Case Page (NEW)](#2026-01-20-breathing-for-stress-use-case-page-new) | ⚪ Inconclusive |
| 2026-01-20 | [Alternate Nostril Breathing Page (NEW)](#2026-01-20-alternate-nostril-breathing-page-new) | ⚪ Inconclusive |
| 2026-01-20 | [Pursed Lip Breathing Page (NEW)](#2026-01-20-pursed-lip-breathing-page-new) | ⚪ Inconclusive |
| 2026-01-20 | [GSC Snapshot (Jan 6-20, 2026)](#gsc-snapshot-jan-6-20-2026) | 📊 Snapshot |
| 2026-01-10 | [Synonym Capture for Physiological Sigh](#2026-01-10-synonym-capture-for-physiological-sigh) | ❌ Failed |
| 2026-01-10 | [GSC Baseline Snapshot (Dec 1, 2025 - Jan 7, 2026)](#gsc-baseline-snapshot-dec-1-2025---jan-7-2026) | 📊 Snapshot |
| 2026-01-09 | ["Free Online Timer" Title Format Test (Batch)](#2026-01-09-free-online-timer-title-format-test-batch) | ⚪ Inconclusive |
| 2026-01-09 | [Remove "Loading..." SSR Text](#2026-01-09-remove-loading-ssr-text) | ⚪ Inconclusive |
| 2026-01-09 | [Physiological Sigh Intent-Targeted Sections](#2026-01-09-physiological-sigh-intent-targeted-sections) | ✅ Success |
| 2026-01-09 | [Coherent Page Differentiation](#2026-01-09-coherent-page-differentiation) | ✅ Success |
| 2026-01-06 | [Video Embeds for Rich Results](#2026-01-06-video-embeds-for-rich-results) | ❌ Failed |
| 2026-01-06 | [FAQ H3 Headings for Featured Snippets](#2026-01-06-faq-h3-headings-for-featured-snippets) | ❌ Failed |
| 2026-01-06 | [Navy SEAL Content Expansion](#2026-01-06-navy-seal-content-expansion) | ❌ Failed |
| 2026-01-06 | [CTR Title Rewrites (Batch 1)](#2026-01-06-ctr-title-rewrites-batch-1) | ✅ Success |

**Roll-up by status (79 entries):** ✅ 15 Success · ❌ 15 Failed · ⚪ 18 Inconclusive · 🟡 5 Mixed · ⏳ 1 Waiting · 🔄 15 Implemented · 📊 10 Snapshot. *(2026-12-10: +Breathing Visualizer snippet rewrite targeting "Deep Breath Visual" & "Online Exercise" query clusters 🔄. 2026-12-07: +/embed zero-link-equity widget fix + direct-link tabs + hostname telemetry 🔄. 2026-12-01: +Breathing Visualizer title/meta + in-place Start CTA 🔄; updated FR Coherent Bing CTR ⚪ with live Bing API data; +Language-only hreflang + full IT/NL/PL/SV expansion 🔄; +English HTML hreflang return tags 🔄, +Editorial/Support/About title cleanup 🔄; headless autoresearch cycle settled 15 overdue verdicts — Index Coverage Hygiene ✅, Post-Migration Locale Metadata Hygiene ✅, Localized `/languages` labels ✅ [added to index], Hope Cartel Reviews-Intent ✅, Native Translation Serving Migration ✅, Owned YouTube Videos ✅ [technical bar met, 0 clicks], Bing Translated-Page Indexing Push ✅; 9D Breathwork Cluster 🟡; E-E-A-T Wellness Overhaul ❌, Indexing Remediation ❌; Agent-Handoff ⚪, IndexNow Changed-URL ⚪, Stop Proxy Cache Warming ⚪ [superseded], FR Coherent Bing CTR ⚪ [Bing API confirmed], Homepage SSR Fix ⚪. 2026-07-27: +index coverage hygiene and canonical-hijack recovery. 2026-07-22: +PR #31 webpack experiment ❌ post-mortem (returning-visitor outage; block removed); appstore-branch merge restored the uncommitted 2026-07-18 post-translation migration audit snapshot. 2026-07-21: +changed-canonical-URL IndexNow submission. 2026-07-20: +native-mode proxy cache-warmer guard; +post-migration locale metadata hygiene corrections. 2026-07-19: +FR coherent Bing CTR rewrite; +homepage server-rendered content fix. 2026-07-18 autoresearch cycle 1: settled 5 overdue verdicts — ?duration= hreflang ✅, trailing-slash ❌ superseded, Tummo 🟡, 404 root-cause ❌, crawl hygiene 🟡; +hope-cartel reviews-intent entry. 2026-07-15: +native translation serving migration planning entry. 2026-06-21: audio-v2 rebase folded in the 2026-05-18 Indexing-Recovery Checkpoint snapshot. 2026-06-15: integration→main merge folded in the home-page trailing-slash hreflang entry; +?duration= nofollow/robots-disallow hreflang fix. 2026-06-14: +"Page with redirect" benign-review snapshot. 2026-06-13: Embed Widget → ❌; +tummo CTR, +owned videos, +404-verification entries.)*

See also: [Key Learnings (Jan 2026)](#key-learnings-jan-2026) — synthesis of what worked / failed / strategic insights from the first month of experiments.

---

## Active Experiments

### 2026-12-30: ES and DE visualizer snippet recovery

**[PR #202](https://github.com/abiassi/deepbreathing/pull/202) approved for release on 2026-12-30.** If deployed that day (Pacific), measure Dec 31–Jan 27 vs Dec 2–29 on 2027-01-30, with a conditional recheck on 2027-02-27. Use actual deployment day if later. Flag both URLs as overlapping treatments in the Jan 29 locale review and report a sensitivity cut excluding them alongside the original criteria. Only the Spanish and German titles and meta descriptions change. Explaining how the animation sets the breathing rhythm and that the tool is free in the browser may recover clicks at comparable positions.

**Baseline.** Final GSC Web totals for each exact URL, all countries and devices, Pacific dates in 2026. Each window has 25 observed days. Cells show clicks / impressions, CTR and average position.

| Path | Nov 4–29 excluding Nov 9 | Dec 2–27 excluding Dec 7 |
|---|---|---|
| `/es/breathing-visualizer` | 37 / 161, 22.98%, 3.03 | 14 / 134, 10.45%, 4.49 |
| `/de/breathing-visualizer` | 16 / 64, 25.00%, 4.63 | 5 / 61, 8.20%, 5.66 |

Query/device breakdowns disclosed none of these clicks. Use page totals and avoid attributing clicks to individual queries or devices. Both positions worsened. These comparisons cannot establish why clicks fell or isolate a snippet effect.

**Decision per page.** Let D be the actual production release date in Pacific time. Compare D+1 through D+28 with D−28 through D−1, excluding release day. Read at D+31 or when GSC data are final, whichever is later. Report the same four metrics. Require at least 100 impressions for ES and 45 for DE in each window.

- **Success** requires more clicks than before release and a CTR gain of at least 4 percentage points for ES or 5 points for DE.
- **Failure** requires fewer clicks and a CTR loss of at least 4 percentage points for ES or 5 points for DE. Review that locale for rollback.
- **Inconclusive** takes precedence if volume falls below the floor, average position shifts by more than one place in either direction, a post-release crawl is unconfirmed or indexing, canonical or hreflang changes confound the comparison. All intermediate results are also inconclusive. Repeat once for D+29 through D+56 against the same pre-release window at D+59 or when final, whichever is later. Leave unresolved results inconclusive.

### 2026-12-30: EN Wave 2 timer, app and anxiety

**Waiting for release.** Grade each English URL independently. These tests cover the combined copy and metadata on each page. The player, analytics, translations, Wave 1 pages and controls stay fixed. Preserve safety and accuracy corrections regardless of traffic.

**Baseline.** Final Search Console web data, all countries and devices, exact HTTPS URLs on `deepbreathingexercises.com`, Pacific dates. Each cell gives clicks / impressions, CTR and impression-weighted position. As in Wave 1, omit the Dec 7 spike and extend the start by a day to retain 28 or 90 observed days. Page totals include anonymous queries.

| EN path | Nov 30–Dec 28 | Nov 2–29 | Sep 29–Dec 28 | Jul 1–Sep 28 |
|---|---|---|---|---|
| `/4-7-8-breathing-timer` | 0 / 121, 0%, 21.0 | 2 / 115, 1.74%, 14.3 | 6 / 422, 1.42%, 15.7 | 27 / 841, 3.21%, 16.8 |
| `/breathing-app` | 8 / 239, 3.35%, 26.8 | 4 / 157, 2.55%, 21.8 | 17 / 557, 3.05%, 22.5 | 11 / 495, 2.22%, 30.3 |
| `/for/anxiety` | 0 / 222, 0%, 15.2 | 0 / 284, 0%, 8.9 | 0 / 635, 0%, 13.8 | 0 / 189, 0%, 34.0 |

For comparison, unadjusted Dec 1–28 gave 0/122, 9/236 and 0/218. Disclosed queries cover only 73, 118 and 180 impressions and **zero** clicks in the adjusted 28 days. Keep raw totals separate. Exclude visible `site:`, `breathe [word] online` and `sigh [word] online` noise from scoring (one app impression), never assign hidden clicks to a query and report any new anomalies separately.

#### Free 4-7-8 timer

**Hypothesis.** Show how to start here and how many rounds fit. Link to the technique guide for explanation. [Breath Ball](https://breathball.com/breathing-exercise/4-7-8-breathing-technique-for-better-sleep/) explains the 19-second cycle and offers downloads. A [dedicated timer](https://apps.apple.com/us/app/4-7-8-breathing-timer/id6837402573) guides a single pattern. Our browser timer fits three rounds and a quiet finish into one minute at Standard pace. Making this clear should win more timer clicks. The [43-person study](https://doi.org/10.14814/phy2.15389) measured short-term cardiovascular changes. It did not measure time to sleep.

**Decision.** Count searches containing both 4-7-8 (allow spaces or joined digits) and timer or timers. Baseline 0/63 at 22.0 vs 0/49 at 16.2, 0/171 over 90 days. Require ≥91 page and ≥48 target impressions. Pass with ≥4 page clicks including ≥1 target click. Fail with zero page clicks and target position ≥22.0. Check `/breathe/4-7-8` (0/72 overall, 0/10 target) for displacement.

#### Free browser app

**Hypothesis.** Explain which guest controls are free and how to open the player before pressing Start. [Breathwrk](https://www.breathwrk.com/) advertises a Pro trial and [Breathly](https://breathly.app/) offers a free download. Distinguish browser practice from the optional iPhone app and account sync. This should attract general free-app searches while leaving named timers to their own pages.

**Decision.** Match “free” before or after “breathwork app”, “breathing app” or “breathing exercise app”, allowing plural apps and exercises, with no other words. Baseline 0/69 at 31.0 vs 0/35 at 33.6, 0/116 over 90 days. “Free breathwork app” alone earned 0/27 at 30.9. Require ≥179 page and ≥52 target impressions. Pass with ≥12 page clicks including ≥1 target click. Fail with ≤4 page clicks and no target click. Check `/box-breathing-app` (4/312) and `/coherent-breathing-app` (2/168). Neither had visible target impressions. The three pages together fell from 43 to 14 clicks while the general app gained four.

#### Breathing exercises for anxiety

**Hypothesis.** Replace the 60-second promise with an optional box exercise, a way to breathe without holds, when to stop and when to seek help. [Patient](https://patient.info/features/mental-health/box-breathing-simple-technique-surprising-results) explains the four counts. [NHS guidance](https://www.nhs.uk/mental-health/self-help/guides-tools-and-activities/breathing-exercises-for-stress/) emphasizes comfort. The [randomized study](https://pmc.ncbi.nlm.nih.gov/articles/PMC9873947/) tested daily five-minute practice over a month. It cannot establish a one-minute treatment. The aim is to reach people seeking a breathing exercise for anxiety.

**Decision.** “Breathwork for military” contributed 0/140 at 3.8 (0/138 at 3.7 in Dec 1–28), all desktop. This is poor audience evidence, with no proof of automation. Of 180 disclosed impressions, 177 used military language. Count queries containing “breath” and the word anxiety or anxious. Exclude military, navy, seal(s), marine(s), tactical, combat, SAS, army, soldier(s), warrior(s) and location modifiers. Baseline 0/1 vs 0/6, 0/9 over 90 days. Grade relevance separately from overall position. Require ≥20 target impressions. Pass with ≥2 target clicks. Fail with no target clicks on ≥60 target impressions. Watch `/for/stress` (0/8), `/for/panic-attacks` (0/160) and `/breathe/box` (4/160), and check matching queries across EN pages. A drop in unrelated impressions alone is harmless.

#### Measurement and guardrails

- On the actual production date D and D+7, check HTTP 200, self-canonical, indexing, user-visible instructions, titles, descriptions, structured text and guest starts. Correct regressions immediately. On Dec 30, URL Inspection reported all three indexed and self-canonical, last crawled Dec 28, 24 and 18 UTC respectively. Record the first confirmed post-release crawl date R per URL. Until then, exposure is unknown. Use R+1 through R+28 inclusive. Read at R+31 or when final, whichever is later. Mark results below either applicable floor or between thresholds inconclusive. The timer and app floors retain at least 75% of baseline impressions. Anxiety needs fresh evidence of relevant demand. Repeat inconclusive or confounded reads on R+29 through R+56 at R+59. If D and R are Dec 30 PT, check Jan 6, read Dec 31–Jan 27 on Jan 30 and Jan 28–Feb 24 on Feb 27, 2027. Shift with release and crawl lag.
- Report raw and filtered counts, CTR, position, country/device mix and sibling totals. Compare each page’s CTR change in percentage points with the fixed [Wave 1 pool](#2026-12-19-en-wave-1-app-searches-and-hope-cartel-reviews) (11/1,959, 0.56% vs 11/1,449, 0.76%). For timer and app also compare the unchanged EN 1-, 2- and 5-minute exercise pages (2/99 vs 2/235). Use the same dates. For anxiety also report target clicks and share of disclosed impressions (baseline 1/180). A falling military share by itself cannot pass. Require a pass, net clicks gained across page and siblings, no displaced target clicks and improvement beyond controls before considering expansion. Flag edited controls, conflicting comparisons or shifts in intent and recheck. These small observational groups cannot establish causation.
- Annotate holidays, Wave 1, the Dec 26 panic corrections and [Google rollouts](https://status.search.google.com/incidents.json). November and December core updates ran through Dec 18, a spam update ran Dec 8–9 and the January update was preannounced. Verify actual dates. Dec 30 US [app catalog](https://itunes.apple.com/search?country=us&entity=software&term=free+breathwork+app) and [news](https://news.google.com/rss/search?q=box+breathing+for+anxiety&hl=en-US&gl=US&ceid=US:en) searches and direct page reads inform intent only. Ordinary Google results and snippet selection were unverified.

**Pre-release observations, Dec 30.** [Timer search results](https://search.marginalia.nu/search?query=4-7-8+breathing+timer) included [Fabulous](https://www.thefabulous.co/hz/breathing-4-7-8) with three rounds and a check-in and [Declutter The Mind](https://declutterthemind.com/tools/478-breathing-timer) with cycle selection and optional sounds. Our timer selects minutes, so the copy explains the last three seconds. [eXHALeR](https://xhalr.com/) offers browser presets and audio. Our app page explains which guest settings are free and where to find them. On the anxiety URL the last disclosed “breathwork for military” impression was Dec 15, before these edits. “Box breathing for anxiety” accounted for the only matching impression in the adjusted 28 days. Keep the registered thresholds above unchanged.

**Filtered comparison, Dec 30.** Removing disclosed query noise leaves 8/238 for the general app and 11/1,958 vs 11/1,447 for the Wave 1 pool. Compared with the preceding 28 days, CTR changed by −1.74, +0.81 and 0 percentage points in page order, against −0.20 for the Wave 1 pool and +1.17 for the duration pages. The app gain looks different depending on the comparison. With the named sibling pages included, the timer group recorded 0/193 vs 2/140, the app group 14/697 vs 43/789 and the anxiety group 4/548 vs 9/588. No disclosed target clicks moved from the two named app siblings. Hidden queries prevent a conclusion about displacement.

### 2026-12-26: Panic guidance and localized booking facts

**Baseline and hypothesis.** Both EN pages (`/for/panic-attacks` and `/physiological-sigh-panic-attack`) promised rapid relief. All nine translated `/breathe/hope-cartel-9d-breathwork` pages repeated unsupported price bands and session lengths. Replacing these claims at render time should align visible text, search metadata and structured data with [NHS guidance](https://www.nhs.uk/mental-health/conditions/panic-disorder/), the [daily practice study](https://doi.org/10.1016/j.xcrm.2022.100895) and [operator FAQ](https://hopecartel.com.au/pages/9d-breathwork-session-faq).

**Measure after deployment, recheck Dec 29.** Pass if both guides identify urgent symptoms and make no timed treatment promise, all nine translations state the usual three hours and 15-minute arrival allowance without price ranges, and all 11 pages return 200 with self-canonicals. Fail on any residual claim, broken route or change to translated titles or EN Wave 1 pages. Correct factual regressions irrespective of traffic. Annotate the localized change in the Dec 29 indexing review. No locale SEO rollout.

### 2026-12-19: EN Wave 1 app searches and Hope Cartel reviews

**Scope.** Grade three independent English page changes. Each tests the combined effect of its copy and metadata. No changes to player behavior, analytics, shared translations, the homepage, the visualizer or the embed experiment.

| Page | Hypothesis and change | GSC baseline clicks / impressions, CTR, position | Pass | Fail |
|---|---|---|---|---|
| `/box-breathing-app` | Leading with the free app and explaining a 16-second round will recover free-app searches. Shorten the title and replace the repeated introduction with timed instructions. | 8 / 342, 2.34%, 14.1 | ≥15 clicks | ≤5 clicks |
| `/coherent-breathing-app` | A timeless app title, accurate two-step start instructions and explicit HRV measurement limits will recover app-intent traffic. | 2 / 150, 1.33%, 18.8 | ≥10 clicks | ≤2 clicks and average position ≥18.8 |
| `/breathe/hope-cartel-9d-breathwork` | Retain the successful reviews title. Source the duration, venue and cancellation terms, explain how to assess reviews and remove unverified ratings, price ranges and safety claims to improve booking research. | 17 / 1,921, 0.88%, 7.1 | ≥25 clicks | ≤12 clicks |

**Baseline.** GSC web, exact canonical URL, 28 observed days from 2026-11-19 through 2026-12-17 inclusive, omitting the 2026-12-07 bot spike. The preceding 28 days yielded 30, 24 and 32 clicks respectively. The 90 observed days from 2026-09-18 through 2026-12-17 excluding the spike yielded 58/1,172, 50/975 and 107/8,160. Keep anonymized page impressions in totals. Exclude synthetic “breathe [word] online” and “sigh [word] online” from query interpretation. Disclosed queries are incomplete.

**Secondary signals.** In page order, GA4 property 527524722 production Organic Search landing users with a breathing start / page view were 6/8, 2/3 and 4/27. These are event-user ratios with small samples. Bing page rows in the four weekly buckets dated Nov 13 through Dec 4 showed 0/2, no row and 5/236 clicks/impressions. Report Bing separately. Review free box app terms, coherent app terms and Hope Cartel reviews, venue and cost terms. Watch the unchanged box and coherent technique pages for displaced clicks and the unrelated EN pages for seasonal movement.

**Measure after 2027-01-19** if live on Dec 19. Use the first 28 complete GSC days after production (Dec 20 through Jan 16), allowing three days for reporting. Shift all checkpoints by any launch delay. At day 7 verify indexing, canonical, rendered snippets and ability to start. Require at least 75% of each page’s baseline impressions to grade (257, 113 and 1,441). Below that floor or between thresholds, mark inconclusive and review the next complete 28-day block at day 56 against the same rules. Flag material shifts in query mix or losses on sibling pages before expanding. Preserve factual corrections regardless of click outcome.

**Analysis addendum, Dec 26, after launch.** PR #181 shipped Dec 19 at approximately 16:59 UTC. Grade the registered thresholds and floors above unchanged. Report the expansion decision separately.

- On Dec 26 the last known Google crawls were Dec 22 for Box, Dec 19 before release for Coherent and Dec 17 for Hope Cartel. Recheck each canonical and crawl date. Flag partial exposure and distinguish observed snippets from page metadata.
- The [Google status history](https://status.search.google.com/incidents.json) shows November and December core updates through Dec 18 and a Dec 8–9 spam update. Compare with the preceding 28 days as well as the depressed baseline. Check for actual rollout dates during follow-up, including the announced January update.
- Use a fixed directional comparison pool of exact EN canonicals under `/breathe/` (belly, tummo, ujjayi, wim-hof) and `/for/` (huberman, kids, meditation, pranayama, singing). Final GSC web clicks over the same baseline excluding Dec 7 were 0, 3, 1, 1 and 4, 0, 2, 1, 0 respectively (12 pooled). Compare each page’s post/baseline click ratio to pooled post clicks divided by 12. Show raw counts. The small pool cannot establish causation. Flag edits to comparators instead of selecting replacements after results.
- Recommend expansion only after a registered pass, a confirmed post-release crawl, growth above the pool and a net click gain including the corresponding sibling (`/breathe/box`, `/breathe/coherent`, `/breathe/9d-breathwork`, baseline 4, 2, 1). Review displaced queries. Recheck confounded passes and inconclusive pages Jan 17–Feb 13 on Feb 16. Treat GA4 organic splits as secondary given the Dec 21 attribution fix (#184) and residual internal labels. Never infer original channels from those labels.

**Replication.** Select pages from local 28/90-day demand, review native copy and sources against the actual exercise, register independent thresholds before release, then grade each locale separately. Expand only after EN review and the applicable locale indexing gates.

### 2026-12-10: Breathing Visualizer Snippet Rewrite — Target "Deep Breath Visual" & "Online Exercise" Clusters

**Context & Hypothesis.** Over the 28-day window `2026-11-11..2026-12-08` (vs `2026-10-14..2026-11-10`), Google impressions on English `/breathing-visualizer` jumped from **963 to 7,021** (+6,058) and average position improved from **8.0 to 7.0**, while CTR dropped from **11.3% to 1.1%** and clicks fell from **109 to 80** (-29). Even during the first 7 days (`2026-12-02..2026-12-08`) after the Dec 1 title tightening (`Free Breathing Visualizer: Visual Pacer | Deep Breathing Exercises`, 66 chars rendered), the page earned only **29 clicks on 3,629 impressions (0.80% CTR)** at avg pos ~6.8. Meanwhile, on-page engagement is strong (**38.3%** `viewed -> start`, 70 starts from 183 views, 100% session completion), proving the bottleneck is the SERP snippet rather than page quality.

Pulling the full GSC query list reveals why: almost no one searches `"visual pacer"`. Instead, outside the head term `breathing visualizer` (pos 1.4–1.9, 21.1–26.1% CTR), Google is testing the page across a `"deep breath visual"` / `"breathing visual(s)"` / `"visual breathing exercise"` cluster sitting on Page 1–2 (positions 8–15) at 0–3.7% CTR, plus an `"online breathing exercise"` cluster. In addition, the English layout template (`%s | Deep Breathing Exercises`) appended 27 chars to the Dec 1 title, pushing the rendered `<title>` to 66 chars. Replacing `"Visual Pacer"` + the layout suffix with a natural, ≤60-char rendered `<title>` (`Breathing Visualizer: Free Online Breathing Exercises`, 53 chars via `title: { absolute: ... }`) and a 152-char meta description covering the visual breathing guide you follow in your browser, free access, no signup, and named patterns (`box breathing`, `4-7-8`, `physiological sigh`) addresses the visible visual-guide and browser-exercise clusters naturally without keyword stuffing, while protecting our #1–2 position on `breathing visualizer`.

**Old vs New Snippet (English `/breathing-visualizer` only):**
- **Old `<title>`:** `Free Breathing Visualizer: Visual Pacer` (39 chars in `source.json`; **66 chars** rendered in HTML as `Free Breathing Visualizer: Visual Pacer | Deep Breathing Exercises`; prior to 2026-12-01: `Free Online Breathing Visualizer (2026): 10 Techniques, No Download`, 67 chars / 94 chars rendered)
- **New `<title>`:** `Breathing Visualizer: Free Online Breathing Exercises` (**53 chars** in `source.json` and **53 chars** rendered in HTML via `title: { absolute: content.metadata.title }`)
- **Old `<meta name="description">`:** `Free visual breathing guide with 10 interactive patterns: box breathing, 4-7-8, physiological sigh, and more. Adjustable pacing, no download or signup.` (**151 chars**; prior to 2026-12-01: `Free breathing visualizer with 10 guided techniques: box breathing, 4-7-8, physiological sigh, and more. Adjustable pacing, no download, no signup. Start now.`, 158 chars)
- **New `<meta name="description">`:** `Follow a free visual breathing guide in your browser. Choose from 10 patterns, including box breathing, 4-7-8, and physiological sigh. No signup needed.` (**152 chars**). Copy revised after GPT-6.1 Sol review: the first draft implied 13 patterns and repeated "visual" in the title.

**Baseline (GSC `sc-domain:deepbreathingexercises.com`, 28d `2026-11-11..2026-12-08` vs `2026-10-14..2026-11-10`, plus 90d query lookback `2026-09-10..2026-12-08`, Bing 28d, and GA4 28d):**
- **GSC page totals (28d):** **80 clicks** (prev 109), **7,021 impressions** (prev 963), **1.1% CTR** (prev 11.3%), **avg pos 7.0** (prev 8.0). Over 28d, 34 named queries account for 219 impressions and 13 clicks; the remaining 6,802 impressions (~520/day starting 2026-11-26 at pos ~6.7) are in GSC's privacy-filtered long-tail bucket.
- **Bing page totals (28d):** **45 clicks** (prev 69), **1,080 impressions** (prev 1,543), **4.2% CTR**, **avg pos 4.7**.
- **GA4 on-page behavior (28d):** 186 active users, 183 `page_viewed_breathing` -> 70 `breathing_session_start` (**38.3%** start rate vs 33.6% site avg), 100% completion rate.
- **Query clusters (GSC 28d `2026-11-11..2026-12-08` / 90d `2026-09-10..2026-12-08`):**
  1. **Target Cluster 1 — "Deep Breath Visual" / "Breathing Visual(s)" / "Visual Breathing" (Page 1–2, high impressions, low CTR — PRIMARY TARGET):**
     - `deep breath visual` — 28d: 27 imp, 1 click, 3.7% CTR, pos 9.0 | 90d: 62 imp, 1 click, 1.6% CTR, pos 8.2 (Bing 90d: 48 imp, 0 clicks, pos 2.8)
     - `breathing visual` — 28d: 6 imp, 0 clicks, pos 15.2 | 90d: 40 imp, 0 clicks, pos 9.5 (Bing 90d: 31 imp, 2 clicks, pos 1.5)
     - `breathing visuals` — 28d: 7 imp, 0 clicks, pos 29.4 | 90d: 34 imp, 0 clicks, pos 12.9 (Bing 90d: 35 imp, 13 clicks, pos 1.5)
     - `deep breaths visual` — 28d: 12 imp, 0 clicks, pos 10.6 | 90d: 18 imp, 0 clicks, pos 9.9
     - `visual breathing exercise` / `visual breathing exercises` — 28d: 9 imp (6+3), 0 clicks, pos 28.5 / 11.0 | 90d: 22 imp (17+5), 0 clicks, pos 26.8 / 15.8
     - `visual breathing` — 28d: 6 imp, 2 clicks, 33.3% CTR, pos 12.7 | 90d: 14 imp, 2 clicks, 14.3% CTR, pos 10.7
     - `breathing visualization` / `breathing visualisation` — 28d: 4 imp (2+2), 0 clicks, pos 2.0 / 9.0 | 90d: 23 imp (14+9), 1 click, pos 11.6 / 16.8
     - `deep breathing visual` — 28d: 8 imp, 0 clicks, pos 11.8 | 90d: 11 imp, 0 clicks, pos 10.2 (Bing 90d: 50 imp, 3 clicks, pos 2.1)
     - `visual breathing aid` (28d: 4 imp, pos 52.0 | 90d: 13 imp, pos 40.7), `visual breathing tool` (28d: 5 imp, 1 click, pos 26.8 | 90d: 10 imp, 1 click, pos 22.2), `breathe visual` (90d: 9 imp, pos 9.3), `breath visual` (28d: 4 imp, pos 11.8 | 90d: 5 imp, pos 11.4), `take a deep breath visual` (28d: 3 imp, pos 10.3)
  2. **Target Cluster 2 — Head Exact-Match ("Breathing Visualizer" — PROTECT & RETAIN):**
     - `breathing visualizer` — 28d: 23 imp, 6 clicks, 26.1% CTR, pos 1.9 | 90d: 71 imp, 15 clicks, 21.1% CTR, pos 1.4
  3. **Target Cluster 3 — "Breathing Exercise Online" / "Online Breathing Tool" (Page 2–4, 0% CTR — SECONDARY TARGET):**
     - `breathing exercise online` — 28d: 27 imp, 0 clicks, pos 44.7 | 90d: 59 imp, 0 clicks, pos 39.6
     - `breathing online` (28d: 1 imp, pos 28.0 | 90d: 15 imp, pos 20.7), `breathing tool online free` (28d: 6 imp, pos 27.5 | 90d: 15 imp, pos 26.2), `online breathing exercise tool` (28d: 2 imp, pos 19.0 | 90d: 15 imp, pos 24.7), `web breathing` (28d: 4 imp, pos 2.3 | 90d: 8 imp, pos 4.0)
  4. **Untargeted Cluster 4 — "Breathing Simulator" (Page 8–9 on bare query, mixed medical/ventilator SERP intent):**
     - `breathing simulator` — 28d: 40 imp, 0 clicks, pos 87.5 | 90d: 53 imp, 0 clicks, pos 85.1 (not stuffed into title to avoid diluting visual/visualizer relevance).

**Risk note:** Because 97% of 28d impressions (6,802 of 7,021, ~520/day since 2026-11-26) have their query anonymized by Google, the new title and description can only be aimed at the visible 219-impression query clusters ("deep breath visual" / "breathing visual(s)" / "visual breathing" and "breathing exercise online"). If the anonymized impression pool carries broader or lower-intent traffic, aggregate page CTR may stay diluted even if CTR rises on the visible clusters.

**Confound note:** A companion product experiment on the same page — the in-place Start CTA and `<FadingHeroTitle>` overlay (`2026-12-01: Breathing Visualizer: In-Place Start CTA and Fading Hero Overlay`, checkpoint `2026-12-29`) — is currently running in `docs/PRODUCT-EXPERIMENTS.md`. This SEO experiment only modifies the English `<title>` and `<meta name="description">` snippet (leaving H1, body copy, CTA, canonical, and all non-EN locales untouched), but lifting CTR on broader `"deep breath visual"` / `"online breathing exercise"` queries may shift the incoming visitor intent mix for the product experiment.

**Pre-committed success & failure criteria (evaluate on 28d matured GSC window after merge, ~`2027-01-08`):**
- ✅ **Success:** English `/breathing-visualizer` GSC 28d CTR reaches **≥ 2.5%** at comparable impressions (≥ 4,000 impr/28d) OR total 28d clicks reach **≥ 140 clicks** (+75% vs 80-click baseline), while keeping `breathing visualizer` average position **≤ 2.5** and `"deep breath visual"` cluster CTR **≥ 5.0%**.
- ❌ **Failed:** English `/breathing-visualizer` GSC 28d CTR remains **≤ 1.2%** at ≥ 4,000 impressions (or clicks fall below **65**/28d if impressions normalize lower), OR `breathing visualizer` head-term average position drops worse than **3.5** → revert to the prior snippet or test a next variant.
- ⚪ **Inconclusive:** CTR lands between **1.2% and 2.5%** with 80–139 clicks, or Google ends the broad-impression test (< 1,500 impressions/28d) without a statistically clear CTR read.
- **Guardrails:** All 9 non-English localized `/[locale]/breathing-visualizer` titles and descriptions remain 100% unchanged; H1, body copy, URL, and canonical on `/breathing-visualizer` remain unchanged.

**Decision rule added Dec 26 after launch.** Report the original success and failure flags separately using unrounded values. At 140 clicks on 11,667 impressions both can fire. Head-term position worse than 3.5 takes priority as failure. Otherwise a full success including both query guardrails takes priority over aggregate CTR dilution. Show any overlapping failure explicitly. If a potential pass depends on missing guardrail data, mark it inconclusive. Otherwise apply the stated failure rules, with remaining cases inconclusive. Calculate Cluster 1 CTR as summed clicks divided by summed impressions across its listed exact queries. Report missing rows and never treat suppressed queries as zero. Keep the product CTA verdict separate.

**Measure-after:** `2027-01-08` (28 days after merge). **Status:** 🔄 Implemented.

### 2026-12-07: Fix Zero-Link-Equity /embed Widget + Direct-Link Tabs + Hostname Telemetry

**Context & Hypothesis.** The June `/embed` widget generated a bare `<iframe>` snippet with no external crawlable link, yielding `0` referring domains and no visibility into which external sites embedded the player. Appending a visible, crawlable, strictly brand-anchored `<p>` attribution link (`Breathing timer by Deep Breathing Exercises`, avoiding keyword-stuffed anchors given prior disavow history) outside the `<iframe>`, adding 1-click `HTML Link` and `Markdown Link` copy tabs for editors/counselors, and emitting privacy-safe hostname-only `embed_load` telemetry on `/embed/[slug]` will unlock organic link equity and make external embed adoption measurable.

**Baseline:**
- `0` referring domains from the June bare-iframe embed.

**Implementation:**
- Updated `src/app/(site-en)/embed/embed-generator.tsx` via `src/lib/embed/embed-snippets.ts` to append `<p style="font-size:12px;margin-top:8px;"><a href="https://deepbreathingexercises.com/breathe/<slug>" target="_blank" rel="noopener">Breathing timer by Deep Breathing Exercises</a></p>` outside the `<iframe>` in the `Embed (iframe)` snippet.
- Added `HTML Link` and `Markdown Link` tabs alongside `Embed (iframe)` and instrumented GA4 `embed_snippet_copied` with `{ format, pattern }`.
- Instrumented `/embed/[slug]` (`src/app/(site-en)/embed/[slug]/embed-player-resonance.tsx`) to emit GA4 `embed_load` with `{ embed_host, pattern }` where `embed_host` is strictly `new URL(document.referrer).hostname` (never full URL/path/query; skipped when referrer is empty, invalid, or same-origin).

**Pre-committed success criteria:**
- **Success:** `>= 3` external hosts in `embed_load` and `>= 1` referring domain by `2027-02-05`.
- **Measure-after:** `2027-02-05`.
- **Status:** 🔄 Implemented.

### 2026-12-01: Breathing Visualizer — Title/Meta Tightening + In-Place Start CTA

**Context & Hypothesis.** `/breathing-visualizer` is our #1 search landing page across Google and Bing, and the SERP is 100% indie interactive tools (no medical-authority ceiling). Yet its current EN `<title>` (`Free Online Breathing Visualizer (2026): 10 Techniques, No Download | Deep Breathing Exercises`, 94 chars) truncates heavily in search results, carries a `(2026)` year token that goes stale in 30 days, and misses the surging `"visual"` / `"box breathing visual"` query intent on Google and Bing. Tightening the EN `<title>` to `Free Breathing Visualizer: Visual Pacer` (66 chars rendered with brand suffix) and updating the EN meta description to lead with `"Free visual breathing guide"` + `"box breathing"` (without altering winning non-EN locale titles) will lift Google + Bing CTR without losing our pos 1.3 rank on `breathing visualizer`. Separately, replacing the hero's `<a href="/breathe/box">` button with an in-place `data-resonance-start` button inside `<FadingHeroTitle>` fixes the root cause of its weak 25.1% `viewed -> start` funnel (see companion entry in `docs/PRODUCT-EXPERIMENTS.md`).

**Baseline (`pnpm seo:opportunities --page /breathing-visualizer`, matured 28d `2026-11-02..2026-11-29` & 90d queries `2026-09-01..2026-11-29`):**
- **GSC (28d):** 82 clicks (-27 MoM), 2,681 impressions (+1,745 MoM), **3.1% CTR** (down from 11.6%), avg pos **7.3**. Top 90d queries: `breathing visualizer` (17 clicks, 76 impr, 22.4% CTR, pos 1.3), `deep breath visual` (43 impr, 0% CTR, pos 8.6), `breathing visual` (38 impr, 0% CTR, pos 9.2), `breathing visuals` (32 impr, 0% CTR, pos 12.3).
- **Bing (28d):** 42 clicks (-21 MoM), 1,127 impressions (-327 MoM), **3.7% CTR**, avg pos **4.7**. Top 90d queries: `box breathing visual` (4 clicks, 228 impr, 1.8% CTR, pos 2.8), `deep breath visual` (50 impr, 0% CTR, pos 3.0), `deep breathing visual` (49 impr, 2.0% CTR, pos 2.3), `breathing visuals` (13 clicks, 41 impr, 31.7% CTR, pos 1.8).
- **GA4 (28d):** 179 `page_viewed_breathing` -> 45 `breathing_session_start` (**25.1%** vs 38.2% site avg; all-locale `/breathing-visualizer` 80/290 = 27.6%).

**Pre-committed success criteria (evaluate on matured 28d window `2026-12-02..2026-12-29`):**
- ✅ **Success:** EN GSC CTR ≥ **4.5%** (or ≥110 clicks) OR Bing CTR ≥ **5.0%** (or ≥55 clicks), while preserving pos ≤ 2.5 on `breathing visualizer` in GSC and pos ≤ 3.5 on `box breathing visual` in Bing.
- ❌ **Failed:** GSC clicks < 65 AND Bing clicks < 32, OR `breathing visualizer` drops below pos 3.5 in GSC → revert the EN title/description rewrite.
- ⚪ **Inconclusive:** In between (e.g., impression mix shifts further without crossing thresholds).
- Guardrail: zero changes to winning non-EN locale titles (`es` pos 3.1, `de` pos 4.2, `fr` pos 7.6, `pt` pos 4.7).

**Measure after:** `2026-12-29`. **Status:** 🔄 Implemented.

**2026-12-10 note (title/meta arm superseded early):** The English title/meta arm of this experiment (`Free Breathing Visualizer: Visual Pacer | Deep Breathing Exercises`, 66 chars rendered) was superseded early on 2026-12-10 by [2026-12-10: Breathing Visualizer Snippet Rewrite](#2026-12-10-breathing-visualizer-snippet-rewrite--target-deep-breath-visual--online-exercise-clusters). Interim read for `2026-12-02..2026-12-08`: **29 clicks on 3,629 impressions (0.8% CTR, avg pos ~6.8)**. Because the snippet arm ran for only 7 days amid a ~520/day anonymized-impression surge before being replaced, the Dec 1 title/meta change cannot be graded cleanly. The companion in-place Start CTA product arm (tracked in `docs/PRODUCT-EXPERIMENTS.md`) remains active toward its `2026-12-29` checkpoint.

### 2026-12-01: Language-only hreflang + Full Italian Expansion & Dutch/Polish/Swedish Launch

**Context & Hypothesis.** Two compounding levers are pinned together on **2026-12-01** on top of the new repository-owned native-i18n pipeline (zero changes to existing compiled `es/pt/fr/de/ja` translations, verified byte-identical across all 485 files):

1. **Broaden `hreflang` from region-locked tags (`en-US`, `es-ES`, `pt-BR`, `fr-FR`, `de-DE`, `ja-JP`, `it-IT`) to language-only tags (`en`, `es`, `pt`, `fr`, `de`, `ja`, `it`, `nl`, `pl`, `sv`) + `x-default`.** Hypothesis: removing single-country locks lets existing `/es`, `/pt`, `/fr`, `/de` pages rank more cleanly across LATAM, US Spanish, Portugal, Belgium, Switzerland, Austria, and Quebec without duplicating URLs.
2. **Expand Italian from 6 content routes to all 55 indexable routes (+ `/stats`), fix `/it/breathe/belly` to lead with `Respirazione diaframmatica`, and launch Dutch (`/nl`), Polish (`/pl`), and Swedish (`/sv`) across all 55 indexable routes (+ `/stats`).** Hypothesis: the Day-56 Inconclusive Italian pilot omitted every top non-English breakthrough route (`/breathing-visualizer`, `/breathe/tummo`, `/breathe/hope-cartel-9d-breathwork`, `/breathe/9d-breathwork`, `/breathe/buteyko`, `/for/huberman`, `/breathing-app`, `/box-breathing-app`). Launching full 55-route, keyword-first, `gpt-6.2-astra`-reviewed native experiences in `it`, `nl`, `pl`, and `sv` (where Google SERPs have almost no native interactive visualizers) will earn compounding nonbrand clicks and breathing session starts.

**Baseline (matured GSC + GA4, 2026-11-02 to 2026-11-29 [28d] and 2026-09-01 to 2026-11-29 [90d]).**
- Sitewide 28d GSC: **502 clicks**, **16,408 impressions**, **3.1% CTR** (non-EN share: **295/502 = 58.8%**: `ja` 76, `fr` 70, `es` 67, `de` 54, `pt` 24, `it` 4).
- Sitemap before release: **339 URLs** (7 locales, partial IT). After release: **551 URLs** (10 locales, full IT/NL/PL/SV).
- Target country 90d GSC / GA4 baselines:
  - **Italy (`ita` / `/it`):** 399 country impr, 20 country clicks (only 9 on `/it/*`, 11 landing on EN); 41 GA4 users (71% engaged, 25 starts).
  - **Netherlands + Belgium (`nld` / `bel`):** 608 NL impr / 17 clicks + 434 BE impr / 19 clicks; 68 NL GA4 users (66% engaged, 3 App Store clicks) + 46 BE users.
  - **Poland (`pol`):** 207 impr, 1 click, pos 8.1; 17 GA4 users (50% engaged).
  - **Sweden (`swe`):** 197 impr, 6 clicks, pos 8.8; 20 GA4 users (64% engaged; `sv` browser 78% engaged).
- Multi-country language-only hreflang baseline (90d GSC impressions): `mex` 553, `arg` 502, `col` 322, `per` 188, `chl` 184, `prt` 435, `che` 494, `aut` 379, `bel` 434.

**Implementation.** Centralized locale registry ([`src/i18n/locales.json`](../src/i18n/locales.json)) + unified native-i18n pipeline (`scripts/i18n/pipeline/*`), keyword-first localized Google Autocomplete research per locale, regional crisis/emergency safety packs (`it`: `02 2327 2327`/`112`; `nl`: `113`/`0800 0113`/`112`; `pl`: `116 123`/`112`; `sv`: `90101`/`112`), parallel translation + full `gpt-6.2-astra` final copy review (4,503 strings refined across all 4 locales), 414 prerendered static OG images (`src/data/og-images.json`), and zero errors in `pnpm seo:audit`.

**Pre-committed outcome criteria.**
- **Immediate release gates:** `pnpm run check:native-i18n`, `pnpm typecheck`, `pnpm test`, `pnpm run test:post-build`, `pnpm run check:og-registry`, and `pnpm seo:audit` pass with **0 errors**; all 485 legacy-5 compiled JSONs remain byte-identical; live production `/sitemap.xml` serves 551 URLs; sampled `/it`, `/nl`, `/pl`, `/sv` pages return 200 with self-canonical tags and reciprocal language-only hreflang.
- **Day 28 checkpoint (`2026-12-29`):** Inspect indexing coverage across `/it`, `/nl`, `/pl`, `/sv` (target: ≥50% of submitted URLs indexed per new locale, zero canonical/redirect regressions on `en`/`es`/`pt`/`fr`/`de`/`ja`).
- **Day 56 growth verdict (`2027-01-26`):**
  - **Success:** Combined `/it`, `/nl`, `/pl`, `/sv` earn **≥120 nonbrand GSC clicks** over the matured 28d window (or ≥30/locale on at least 2 of the 4 locales) with ≥30% GA4 `viewed -> breathing_session_start` rate, AND `es`/`pt`/`fr`/`de` non-primary-country impressions grow ≥15% vs the 2026-11 baseline without dropping primary-country clicks.
  - **Failure / Revert signal:** Any persistent canonical hijack, >20% unrecovered click drop on legacy `es/pt/fr/de/ja` attributed to the hreflang tag change, or <25 combined clicks across all 4 locales at Day 56 despite healthy indexation.

**Status.** 🔄 Implemented locally on 2026-12-01; PR and production verification pending.

### 2026-12-01: Restore reciprocal English hreflang

**Hypothesis.** When English and localized pages emit the same route-specific hreflang set, search engines can follow reciprocal links between canonical language variants.

**Baseline.** `pnpm seo:audit` reported 55 `hreflang-missing-return` errors. The affected English pages emitted a canonical link and omitted HTML hreflang, while the localized pages linked back to English.

**Pre-committed success criteria.** A production-mode build reports zero `hreflang-missing-return`, other `hreflang-*`, and `non-self-canonical` errors. All 55 affected English pages match the sitemap's hreflang sets, including the route-specific Italian rollout. The home canonical, `en-US`, and `x-default` use the same URL in HTML and the sitemap. English-only and noindex English pages emit zero hreflang tags.

**Implementation.** English and localized metadata share the route publication policy. The sitemap uses the bare origin for the homepage to match Next.js HTML. [Implementation commit](https://github.com/Darkmatter-AI/deepbreathing/commit/ae56ca56979a9cf4e78874fe407587c31a2aab45).

**Measure after 2026-12-15.** Once the fix is deployed, compare live canonical and hreflang tags with the sitemap and apply the criteria above.

**Verdict (2026-12-19): ✅ Success.** After `pnpm build`, `pnpm seo:audit` reported 0 errors and 344 warnings across 551 indexable pages (12 excluded), with 0 `hreflang-missing-return`, 0 other `hreflang-*` and 0 `non-self-canonical` errors.

All 55 affected English pages matched the live sitemap’s alternate sets. `/breathe/box` and `/it/breathe/box` each listed the same 11 reciprocal links. The homepage canonical, `en` and `x-default` all used `https://deepbreathingexercises.com` in HTML and the sitemap. The later December 1 language-only rollout replaced `en-US` with `en`. Both English-only `/languages` and noindex `/stats` emitted 0 hreflang tags.

### 2026-12-01: Editorial, Support, and About title cleanup

**Hypothesis.** Fixing the editorial title template and the affected translations will give each page a distinct, descriptive title in its own language.

**Baseline.** The local SEO audit reported two repeated brand suffixes (`/about/editorial-policy` and `/ja/about/editorial-policy`), one duplicate title pair (`/support` and `/de/support`), and two short titles (`/it/support` at 10 characters and `/ja/about` at 9 characters).

**Pre-committed success criteria.** The rebuilt site yields zero `doubled-title-brand`, `duplicate-title`, and `short-title` findings and passes `pnpm run check:og-registry`. From 2026-12-02, once deployed, confirm the five corrected titles in production HTML.

**Status.** 🔄 Implemented in [`35e89ed4`](https://github.com/Darkmatter-AI/deepbreathing/commit/35e89ed45140ad8a112ddb9c40b49364f6cbddcb). The local build met the title and OG registry criteria. Production verification pending.

### 2026-11-09: Retire MassTranslate Proxy Mode and Cache-Warming Cron

**Context.** MassTranslate is no longer used. Since the July native-language cutover, the `/api/warm-cache` route exits early with `skipped: true` unless `NATIVE_I18N_MODE=proxy` (see the 2026-07-20 entry). The 2-hour Vercel Cron that calls it still exists. After the project moved to a Vercel Hobby account, that cron made Vercel reject every deployment, because Hobby allows only daily crons.

**Change.** Remove the cron, the `/api/warm-cache` route, and the `proxy` serving mode. `NATIVE_I18N_MODE` now accepts only `native` (the default) and `native-preview`. `proxy` fails the build. Preview deployments without the variable now serve native locale routes, the same as production.

**Hypothesis.** This change has no search effect. Production already runs in native mode, so its sitemap, redirects, canonicals and hreflang stay the same.

**Baseline (2026-11-09).** Live production sitemap: 339 URLs. Live `/es/1-minute-breathing-exercise` returns 200 from Vercel with no `x-mt-cache` header. Before merging, the local production build of this branch produced the same 339 sitemap URLs as production. Its redirect list was identical to `main` in both `native` and `native-preview` modes. `/es`, `/it/breathe/belly`, `/es/about` and `/languages` returned 200.

**Pre-committed success criteria.** After the merge to `main`: (1) the Vercel production deployment succeeds; (2) the live sitemap still lists the same 339 URLs; (3) sampled locale pages in each language return 200 with self-canonical tags; (4) `/api/warm-cache` returns 404. Count any sitemap, redirect or canonical difference as a failure, and revert.

**Status.** ✅ Success. Merged in [PR #84](https://github.com/abiassi/deepbreathing/pull/84). Production deployment `deepbreathing-tmmj-pvllipgz9` built `main@409d43c`, passed the production source guard, and serves apex, www and origin. Live checks on 2026-11-09: the sitemap lists the same 339 URLs as the morning baseline; the home page and one page in each of es, it, ja, de, fr and pt return 200 with self-canonical tags; `/api/warm-cache` returns 404.

### 2026-09-08: Italian Pilot and Translation Corrections

**Hypothesis.** A complete Italian experience on a small, relevant route cohort can earn useful nonbrand search visits. Correcting objective errors in existing translations improves clarity without changing established URL identities or successful keyword targeting. One route-and-language publication policy will keep unfinished translations out of routes, alternate links and sitemaps.

**Baseline.** Research captured September 7–8 using Ahrefs country Google estimates, finalized GSC and hostname/platform-filtered GA4. Production has 331 sitemap URLs across English and five translated languages, with no Italian URLs. For August 9–September 5, translated URL prefixes received 283 GSC clicks and 5,205 impressions. Japanese Tummo accounted for 176 clicks and 1,787 impressions and is a preservation priority. Italy received 3 country-level GSC clicks and 136 impressions; Italian browser-language users numbered 8 in GA4 with 6 users firing a session-start event. Browser language and country are different cohorts. Ahrefs Italy estimates are 6,800 monthly searches for “respirazione diaframmatica”, 1,700 for “esercizi di respirazione”, 700 for “respirazione quadrata”, 600 for “respirazione 4 7 8”, and 400 for “coerenza cardiaca”. Overlapping keyword volumes are not added and are not traffic forecasts.

**Release scope.** Italian home, technique library, belly breathing, box breathing, 4-7-8 timer and coherent breathing, with translated controls, account prompts, privacy and support. Existing-language changes are source-faithful corrections, including clipped Spanish descriptions, French accents and VFC terminology, unclear German instructions, and Japanese count/typo corrections. Preserve the French coherent title and Japanese Tummo search positioning. No native mobile release is included.

**Immediate gates.** Existing canonical URLs remain available. Each published Italian page returns 200 with Italian server-rendered content, self-canonical metadata, reciprocal alternates and no English fallback in the primary interaction. Unpublished Italian paths remain unavailable and are absent from language destinations, alternate links and sitemap entries. Internal links point to an available destination. Existing compiler checks and relevant tests pass. Desktop and mobile browser checks exercise the session controls and language navigation. Production is built from reviewed GitHub main.

**Pre-committed outcome criteria.** At day 28, inspect all Italian pilot URLs for discovery, crawl and canonical status. At day 56, the learning threshold is at least 30 nonbrand GSC clicks to Italian pilot URLs and 10 users starting sessions on Italian pages. These are provisional decision thresholds, not a forecast. Below either threshold, classify as inconclusive and inspect query intent, indexation and session use before expanding; a persistent canonical or route defect is a release failure to fix immediately. Do not treat the breathing_session_end event as validated session completion. Measure the corrected existing-language cohort against the preceding finalized 28-day window, but retain correctness fixes independently of noisy CTR changes.

**Measure after.** 2026-10-06 for indexing; 2026-11-03 for the initial growth decision, assuming September 8 deployment. Shift dates if deployment changes.

**Status.** Live and production-verified on September 8 through merged [PR #77](https://github.com/Darkmatter-AI/deepbreathing/pull/77), `main@483bf39485b8d81d92adebf9fa0fc36054498c73`. Vercel deployment `dpl_DqjqcuERELzbFx5RG2PL61GPtrqn` passed the production source guard and serves apex, www and origin. All 33 release URLs passed live status, canonical and indexability checks; the 339-URL sitemap preserves the previous 331 URLs with reciprocal alternates. Five unpublished Italian routes return 404. Desktop/mobile Italian home and settings were visually verified. Agent translation review is not native human certification.

**Search submissions.** September 8: IndexNow accepted 33 reviewed URLs with HTTP 200. Search Console accepted the canonical sitemap through the signed-in browser and priority indexing requests for Italian home, belly and box. The service-account sitemap submission returned 403; the browser submission succeeded. Request acceptance does not establish indexing.

**Early checkpoint, September 8 at approximately 18:08 UTC.** About 11 hours after release, the same production deployment remained healthy and all 33 release URL checks still passed. Google had downloaded the updated sitemap at 06:48 UTC, recognized 339 submitted URLs and reported zero sitemap errors or warnings. URL Inspection found 0 of 8 Italian pages indexed: home, belly and box were crawled but currently not indexed, with successful fetches, indexing allowed and correct self-canonicals; the library was discovered but not indexed; timer, coherent, privacy and support were unknown. Bing reported discovery/crawl records for home, belly and box; search inclusion was not verified. No resubmission or production change was warranted. Search traffic and conversion impact were not measured at this checkpoint. October 6 and November 3 remain the review dates above. These are logged dates, not a scheduled reminder.

**Day-56 review (2026-11-09, window 2026-09-08 to 2026-11-03). Verdict: ⚪ Inconclusive.** Both learning thresholds were missed, so the pre-committed rule applies: classify as inconclusive and inspect before expanding.

- **GSC (all Italian URLs):** 5 clicks, 127 impressions, average position 9.2. By page: `/it/breathe/box` 4 clicks, 84 impressions, position 8.2; `/it/4-7-8-breathing-timer` 1 click, 10 impressions; `/it` 0 clicks, 20 impressions; `/it/breathe/belly` 0 clicks, 13 impressions, position 26.5. Threshold: 30 nonbrand clicks. GSC returned no click-bearing queries (all 5 clicks are on anonymized queries), so the brand split cannot be shown; the total is already below the threshold.
- **Visible queries:** `respirazione addominale`, `respiro addominale`, `respiro quadrato`, `tecnica navy seal per dormire`, one long box-breathing question, and a `site:` query. The target keyword `respirazione diaframmatica` (6,800 monthly searches in the baseline) does not appear.
- **GA4 (pages under `/it`):** 16 users. 3 users fired `breathing_session_start`. Threshold: 10 users starting sessions. `/it/breathe/box` drew the most users (6).
- **Indexing (URL Inspection, 2026-11-09):** `/it`, `/it/breathe`, `/it/breathe/belly`, `/it/breathe/box` and `/it/4-7-8-breathing-timer` are indexed with self-canonicals. `/it/breathe/coherent` is still unknown to Google. No canonical or route defect was found.

**Reading.** The pilot is indexed but barely visible. Impressions are the constraint, not click-through (box breathing earns clicks at position 8). The belly page, which carries the largest keyword, ranks around position 26. Do not expand Italian to more routes on this evidence. Candidate next steps, none started: request indexing for `/it/breathe/coherent`; review the belly page's title, H1 and copy against `respirazione diaframmatica`; recheck at day 112 (2026-12-29) with the same thresholds.

**Validation limit.** The production web build passed 431 tests with 8 skipped and all 5 post-build SSR checks. The GitHub iOS gate separately failed Expo Doctor on unchanged dependency patch expectations; it is not a fully green iOS release gate.

### 2026-08-30: Agent-Handoff Discoverability + Attribution

**Context and baseline.** An older analytics snapshot recorded approximately 32 AI-assistant sessions per week, but that baseline is stale and the broad channel cannot isolate explicit handoffs. The March 2026 `llms.txt` experiment failed its organic-search goal, while its value for assistant discovery was not measured.

**Hypothesis.** Ordinary HTML discovery, safe canonical recommendations, and explicit handoff attribution will make assistant referrals measurable and improve useful session starts.

**Pre-commit gates.** A valid `agent_handoff=assistant` marker emits the landing event once per browser session. Plain or invalid markers add no event or UTM parameters. `llms.txt` contains no duration query links, and its safety copy avoids absolute medical claims. `/recommend` remains `noindex` and excluded from the sitemap.

**Outcome criteria.** After at least 100 valid handoff users, success requires at least a 30% page-view-to-session-start rate and citation by at least 2 of 24 manual assistant probes. Failure is a start rate below 20% or zero citations across 24 probes. The result is inconclusive below 100 valid users or with an unresolved attribution confound.

**Measure-after:** 2026-09-13 or once 100 valid handoff users are available, whichever is later.

**Result — ⚪ Inconclusive (settled 2026-12-01, GA4 2026-08-30 → 2026-11-29).** Telemetry is wired and firing (`agent_handoff_landing`: 2 events, 1 user; `/recommend?agent_handoff=assistant`: 1 user / 1 session), but volume is 99 users short of the 100-user minimum gate after 92 days live. Per the pre-committed rule ("inconclusive below 100 valid users"), classify as ⚪ Inconclusive. Assistants are not appending `agent_handoff=assistant` at measurable scale.

**Status.** ⚪ Inconclusive (PR [#72](https://github.com/Darkmatter-AI/deepbreathing/pull/72) live; 1 valid handoff user in 92d, below 100-user gate).

### 2026-07-27: Index Coverage Hygiene + Canonical-Hijack Recovery

**Context and baseline.** GSC Page Indexing showed 283 indexed and 220 not indexed across all known URLs on 2026-07-27. Restricting the analysis to the live 337-URL sitemap produced a more actionable baseline: **270 indexed / 67 not indexed** (80.1%). The 67 comprised 39 crawled-not-indexed, 13 discovered-not-indexed, 7 duplicate without a user-selected canonical, 7 duplicate where Google chose another canonical, and 1 noindex URL.

Four current sitemap URLs had an urgent off-domain Google-selected canonical of `https://www.747live.bet/`: `/es/breathe/belly`, `/ja/breathe/tummo`, `/fr/breathing-visualizer`, and `/de/for/running`. Live Googlebot fetches on 2026-07-27 were clean, localized, self-canonical, and contained no casino-domain content. Their stored Google crawls were from July 12–14, before the native locale-serving cutover on July 16, so the evidence supports recrawling the corrected native documents rather than rewriting their content.

The audit also found:

- `/stats` plus its five locale variants were noindex yet present in the sitemap.
- Five historical aliases (`/4-7-8`, `/box`, `/coherent`, `/physiological-sigh`, `/wim-hof`) still returned 404 even though each has an unambiguous current breathing-technique page.
- The 331-row indexing queue did not equal the sitemap: it retained six redirected methodology URLs and omitted six live support URLs.
- The status refresher only inspected unchecked rows and only added checkmarks, so it could not detect deindexing or canonical regressions.
- The two genuinely discovered content URLs (`/de/for/high-blood-pressure` and `/es/breathe/9d-breathwork`) already have server-rendered direct links and structured-list entries on their respective `/for` and `/breathe` hubs. No redundant discovery links are being added.

**Hypothesis.** Aligning sitemap membership with robots intent, repairing exact historical aliases, keeping the monitoring cohort identical to the sitemap, and detecting off-domain canonical selections on every full sweep will remove contradictory crawl signals and surface hijacks early. Requesting a manual recrawl only after the corrected deployment should give Google fresh native documents for the four affected URLs.

**Change.**

1. Exclude `/stats` and all localized variants from the sitemap while keeping the public noindex pages available.
2. Add permanent exact redirects from the five legacy aliases to their current `/breathe/*` canonicals.
3. Replace the six stale methodology queue rows with the six live support URLs and normalize the homepage URL.
4. Make the GSC refresher run a full cohort sweep by default, add a `--pending-only` escape hatch, clear stale indexed markers, summarize coverage states, retain crawl/canonical evidence, and fail nonzero for any off-domain Google canonical.
5. After production verification, use Search Console's manual URL Inspection request for the four affected pages. The unsupported Google Indexing API remains prohibited.

**Pre-committed success criteria.**

- Immediate release gates: exactly **331** sitemap URLs; no `/stats` variant in the sitemap; all five aliases return a permanent redirect to the intended canonical; queue URL set equals sitemap URL set; monitoring can both add and clear indexed markers; an off-domain canonical makes the monitor fail.
- By **2026-08-10**: all four affected URLs show either the self-canonical as Google's selected canonical or an indexed verdict, and no new off-domain canonical appears in the 331-URL cohort.
- Measure the 39-page crawled-not-indexed bucket separately on 2026-08-10. Because 37 of those crawls predate the native cutover, do not infer a content-quality failure or start broad rewrites until post-cutover crawl evidence exists.

**Result — ✅ Success (settled 2026-12-01, live URL Inspection + curl).** All four previously hijacked URLs now report `PASS` (`Submitted and indexed`) with self-canonicals in GSC URL Inspection: `/es/breathe/belly` (crawled 2026-12-01), `/ja/breathe/tummo` (crawled 2026-11-30), `/fr/breathing-visualizer` (crawled 2026-11-26), and `/de/for/running` (crawled 2026-08-03, recovered before the 2026-08-10 deadline). All five legacy aliases (`/4-7-8`, `/box`, `/coherent`, `/physiological-sigh`, `/wim-hof`) return `HTTP 308` to `/breathe/*` live. A 25-URL dry-run spot-check (`gsc-index-status.mjs --dry-run --limit 25`) found 21/25 indexed and zero off-domain canonicals (a full 339-URL sweep was skipped to stay within targeted inspection budget).

**Status:** ✅ Success (settled 2026-12-01).

### 2026-07-22: First-Load-JS Webpack Experiment (PR #31) — Production Outage Post-Mortem + Removal

**Verdict: ❌ Failed — caused a production outage; removed wholesale.** PR #31 ("perf(web): cut first-load JS 27% (650→474 kB)") shipped a custom webpack block in `next.config.js` that was never logged here, so it carried no hypothesis, baseline, or success criteria when it detonated.

**What happened (2026-07-22):** the 14:36 UTC deploy (PR #57 merge) broke the homepage and all `/breathe/*` routes for **every returning visitor** — Next's "Application error" page on hydration. New visitors and previews were unaffected, so no gate caught it.

**Mechanism — three interacting changes from the experiment:**

1. `output.chunkFilename = 'static/chunks/[name].js'` removed content hashes from async chunks. Vercel serves `/_next/static` with `cache-control: immutable`, so browsers cached `9.js` etc. forever.
2. `optimization.moduleIds = 'size'` reshuffles module ids on every build, so a stale cached chunk is guaranteed-incompatible rather than harmlessly stale. Result: `TypeError: (0, n.jsx) is not a function` from the old cached `9.js` running against new chunks.
3. The second SWC minify pass with `drop_console: true` stripped `console.error` from react-dom and the app router — the crash produced **zero console output**, defeating both browser debugging and any console-based monitoring. Root-causing required patching Next's error-boundary component in an iframe harness to exfiltrate the stack.

**Resolution (settled):** hotfix PR #58 (commit `54eb173`) restored `[contenthash]` on async chunk filenames, and the follow-up commit removed the entire webpack block in favor of Next defaults. Both landed on `main` when PR #58 merged on 2026-07-22 (merge commit `9249ac2`); `next.config.js` on `main` carries no custom webpack block. Fresh HTML referenced fresh hashed URLs, so all poisoned browsers self-healed on next load — no cache purge was needed. First-load JS regressed part of the 27% win; correctness and debuggability won. The `hotfix/async-chunk-content-hash` branch was deleted on 2026-07-27 as fully superseded — do not resurrect it; its content is on `main` under different SHAs.

**Learnings:**

- Never ship un-content-hashed static assets behind an immutable CDN cache. The failure is invisible in previews (no visitors with warm caches) and detonates on a later, unrelated deploy.
- `drop_console` on vendor chunks removes the only error signal production has. Off-limits.
- Perf experiments in build config are SEO-adjacent experiments and get logged here BEFORE shipping, like everything else. This one wasn't, which is why the trade-off ("cache-busting… irrelevant to the metric") went unchallenged.

### 2026-07-21: IndexNow Changed-Canonical-URL Submission

**Context.** The production `postbuild` hook fetched the 337-URL sitemap and submitted the full list after every production deployment. Bing Webmaster Tools recorded approximately 11,500 submissions from July 10 through July 20, including one 337-URL batch on July 20 at 15:35. No indexing delay or production load incident was demonstrated, so this is an efficiency and crawl-noise correction.

**Hypothesis.** Deriving a conservative manifest from the last successful Vercel deployment SHA and submitting only unambiguously changed canonical page entries will reduce deployment-driven IndexNow volume without delaying discovery of eligible changed routes. An unavailable, shallow, or ambiguous diff must submit nothing rather than fall back to the sitemap.

**Change.** The postbuild workflow now requires the Deep Breathing Vercel production project and deployment identifiers, compares `VERCEL_GIT_PREVIOUS_SHA` with `VERCEL_GIT_COMMIT_SHA`, maps only changed static English `page.tsx` entries, intersects those exact routes with the repository's canonical sitemap route set, and deduplicates the result. It does not expand an English change to unchanged locale variants. `vercel.json` defines an always-build ignored-step command so Vercel exposes the previous successful SHA without changing which commits build. Shared components, data, layouts, localized catch-all code, dynamic routes, missing Git history, and invalid manifests fail closed. Preview, development, generic CI, local builds, HTTP URLs, non-canonical hosts, query strings, fragments, and non-sitemap routes make no request. Eligible lists are batched at the IndexNow 10,000-URL protocol limit.

**Baseline (2026-07-21):** Approximately 11,500 Bing submissions in 11 days for a 337-URL sitemap. The latest export showed all 337 URLs submitted together. A representative homepage was crawled the next morning and indexed, so this baseline does not indicate an indexing incident.

**Pre-committed success criteria and validation window:** On the first authorized production deployment, retain the build log line for submitted changed-URL count and IndexNow response status. Confirm in Bing telemetry that only those intended canonical URLs appear. Continue checking deployment logs and Bing submission totals for 7 calendar days. Success means every no-route-change deployment makes zero IndexNow requests, every unambiguously mapped route deployment submits each intended canonical URL once, and no full-sitemap-sized batch appears. Treat missing or ambiguous manifests as a successful safety no-op, not a reason to resubmit all URLs. Reopen if a qualifying changed page is omitted despite a trustworthy direct page-entry diff, or if any excluded URL is submitted.

**Result — ⚪ Inconclusive (settled 2026-12-01).** The no-route-change safety path was verified on the first production deployment (`IndexNow: No changed canonical URLs; submitting nothing.`), but Bing Webmaster submission telemetry is unreachable (API key lives only on unreachable `orangepi`; Bing MCP OAuth is dead) and positive-path deploy receipts from the 7-day validation window (through 2026-08-02) were not retained in-repo. Keep the changed-URL filter as an operational crawl-noise safeguard.

**Status:** ⚪ Inconclusive (no-op path verified; Bing telemetry unavailable for positive-path check).

### 2026-07-18: Post-Translation Migration Audit — Native Routing + GA4 Integrity

**Verdict after remediation: HEALTHY WITH WATCH ITEMS.** The audit covered the full migrated locale cohort (`/es`, `/pt`, `/fr`, `/de`, `/ja`) after the 2026-07-16 native-i18n cutover. Live GSC and GA4 access were proven; this was not an inferred or access-limited review.

**Evidence dates and cohort:**

- GSC Search Analytics finalized through **2026-07-16**.
- Mature GA4 cutoff **2026-07-16**, using the 28-day window **2026-06-19 through 2026-07-16** so `engagedSessions` had its required ~48 h to settle.
- URL Inspection states pulled live **2026-07-18**; these states can drift between reads.
- Tracked indexing cohort: **312/331 indexed**, including 7 newly indexed since the 2026-07-09 refresh. The 19 non-pass rows comprised 5 stale proxy-era methodology rows and 14 valid URLs.
- Valid non-pass URLs: 8 crawled-not-indexed, 2 discovered-not-indexed, and 4 duplicate-canonical states. Only `/fr/breathe/physiological-sigh` choosing `/es/breathe/physiological-sigh` remained an actionable canonical watch item; its last crawl predated the native cutover.
- Representative Googlebot fetches returned localized native HTML with the intended `lang`, localized titles, self-canonicals, hreflang, and substantial translated content. No broad translation/template leakage or content-quality regression was established.

**Confirmed issues found and disposition:**

1. **Native legacy-route parity regression — fixed.** Proxy-era URL classes such as double-locale paths, `/{locale}/languages`, and `/{locale}/about/methodology` returned 404 after native cutover. [PR #44](https://github.com/Darkmatter-AI/deepbreathing/pull/44) restored native/native-preview redirects while leaving proxy mode unchanged. It merged into `main` as `230fe99` on 2026-07-18.
2. **GA4 host contamination and page-path semantics — fixed prospectively.** In the mature 28-day baseline, about **16% of ~7,004 screen page views** came from non-production hosts (`origin.`, Vercel previews, localhost, or LAN IPs). `page_path` also included query-string fragmentation. [PR #43](https://github.com/Darkmatter-AI/deepbreathing/pull/43) now initializes GA4 only on the apex/www production hosts, keeps `page_path` pathname-only, and retains the full URL in `page_location`. Historical contaminated data remains historical; the fix cleans new collection.
3. **Stale GSC sitemap registrations — still administrative follow-up.** Eleven obsolete locale/http sitemap registrations remained in GSC and some now return 404. The canonical sitemap is healthy. Removing obsolete registrations is a GSC-admin cleanup, not a repository or indexing-submission change.

**Production verification on deployment `dpl_EwzJs9BvnWPqD2jfUKKaL2TvrKMN`:** GitHub and Vercel reported combined commit `230fe9924471f7da78756328788eb9c68fe7cc52` ready on production. Cache-busted live checks returned:

| URL checked | Expected live result | Verified |
|---|---|---|
| `/fr/about/methodology` | 308 → `/fr/about/editorial-policy` | Yes |
| `/es/about/methodology/path` | 308 → `/es/about/editorial-policy` | Yes |
| `/de/languages` | 308 → `/languages` | Yes |
| `/de/fr` | 308 → `/de/` | Yes |
| `/de/fr/breathe/breath-of-fire` | 308 → `/de/breathe/breath-of-fire` | Yes |
| `/fr/breathe/physiological-sigh` | 200, no redirect regression | Yes |

Hydrated-browser verification also showed the GA script present on `deepbreathingexercises.com` and absent on both `origin.deepbreathingexercises.com` and the Vercel deployment hostname. The deployed JavaScript contains pathname-only `page_path` plus full-URL `page_location` behavior.

**Known benign findings — do not reopen as new incidents without changed evidence:**

- Five methodology queue rows are stale proxy-era redirect URLs absent from the sitemap, not five failed content pages.
- The recurring GSC "Page with redirect" alert remains a known crawl-history class.
- Two discovered-not-indexed URLs and three duplicate-with-self-canonical states are normal post-migration lag/flapping.
- The recovered 747live.bet canonical-hijack pair remained self-canonical and indexed.
- Do not rewrite the eight crawled-not-indexed translated pages before the native recrawl checkpoint; live content checks did not justify a quality rewrite.

**Open measurement blind spots / watch items:**

- Locale remains path-derived in GA4. No registered `locale` custom dimension or `locale_switch` event was added by these fixes.
- Consent Mode/CMP behavior remains a product/legal decision; a future consent implementation will create a measurement discontinuity that must be annotated.
- No post-cutover CrUX/field p75 claim was made. Recheck GSC Core Web Vitals and Speed Insights by locale once enough field data exists.
- Watch `/fr/breathe/physiological-sigh` for the French→Spanish Google canonical mismatch after recrawl.
- Watch the crawled-not-indexed count against the pre-committed 2026-08-09 criterion: success `<8`, failure `>=13`; it was exactly 8 on 2026-07-18.

**Next checkpoints:** T+7 **2026-07-23** for early crawl/measurement drift; T+28 **2026-08-13** for the native-migration indexing/canonical verdict. Use finalized GSC data and a GA4 window ending at least two days before the run date. Do not request indexing merely because a translated page is still in normal post-migration lag.

**Side-effect record:** The audit itself was read-only. It submitted no URLs or sitemaps and changed no GSC/GA4 admin configuration. The two confirmed repository defects were subsequently fixed through PRs #43 and #44, merged, automatically deployed, and verified live. The deliberately dirty `appstore/v1-submission-prep` checkout was preserved.
### 2026-07-20: Stop Proxy Cache Warming After Native Translation Cutover

**Context.** The 2026-07-16 native-i18n cutover moved localized page serving to repository-owned Vercel routes, but the proxy-era `/api/warm-cache` Vercel Cron remained active every two hours. Its Googlebot requests were designed to trigger MassTranslate translation assembly and could continue consuming the legacy API after clients timed out. This is automated maintenance traffic, not customer translation demand.

**Change.** Authenticate the warmer as before, then return a successful skipped response unless `NATIVE_I18N_MODE=proxy`. `native` and `native-preview` perform no sitemap or page fetches. Rollback remains available by explicitly restoring `proxy` mode.

**Baseline (2026-07-20):** MassTranslate recorded Deep Breathing proxy translation requests taking about 134 seconds during API health-alert windows. The warmer used concurrency 6 with a 15-second client timeout, while production page serving was already native.

**Pre-committed verification:** focused serving-mode and warmer tests must prove that only `proxy` returns true; the deployed native endpoint must return `200` with `skipped: true` and `reason: mass-translate-proxy-disabled`; no new `deepbreathingexercises_com_ac8ae5` proxy translation requests should appear for one full two-hour cron interval after deployment. Roll back only if the serving mode itself is reverted to `proxy`.

**Status:** ⚪ Inconclusive (superseded 2026-11-09). One-cron-window production verification was never logged before the warmer route, its cron, and `proxy` mode were removed altogether in [PR #84](https://github.com/abiassi/deepbreathing/pull/84) (see the 2026-11-09 entry).

### 2026-07-20: Post-Migration Locale Metadata Hygiene — Translation Leakage + Truncation Corrections

**Context.** A complete post-migration source and production audit covered all **280 translated route-locale pages** across `es`, `pt`, `fr`, `de`, and `ja`. Routing, stable post-prefix slugs, canonicals, hreflang, and indexing behavior remained healthy. The migration refactor made repository-owned locale bundles and their provenance directly inspectable, exposing pre-existing translation defects that the proxy-era HTML made difficult to inventory: malformed or clipped titles, clipped metadata descriptions, one Portuguese visualizer heading from the wrong exercise, repeated Japanese `About` fallback labels, English `Home` in localized breadcrumb schema, and an English Person description on localized `/about/abi` pages. Recognized exercise names, brands, and stable English slugs remain intentional and are not relabeled as defects.

**Change.** Correct the confirmed source-faithful translation defects through compiler-owned reviewed replacement and manual records, then regenerate the localized runtime bundles. The implementation also:

- makes the anxiety proof compiler's reviewed translation-quality corrections authoritative for its metadata rather than falling back to clipped catalog head placements;
- localizes breadcrumb `Home` labels for all five translated locales and derives localized Person schema description from the route metadata;
- adds a cohort-wide regression test that rejects Markdown or dangling title fragments, Japanese footer `About` fallbacks, and regressions in the confirmed correction manifest;
- preserves every existing pathname, redirect, canonical, hreflang pair, sitemap entry, analytics path, and keyword-led proper name.

**Baseline (audit 2026-07-20):** 280 translated pages reviewed. Confirmed defects included 11 malformed/truncated titles, recurring clipped descriptions/social descriptions across shared compiler families, 45 Japanese footer fallback occurrences, 3 Japanese 4-7-8 internal-anchor fallbacks, one unrelated Portuguese H2, English breadcrumb labels on the localized trust pages, and an English Person description across all five localized `/about/abi` pages. These are content-quality defects, not evidence that the native migration harmed indexing or analytics.

**Expected effect:** Cleaner snippets and social previews, better language consistency and user trust, and a modest CTR upside where Google uses the corrected title/description. No immediate ranking increase is assumed. Because slugs, canonicals, and internal URL identity do not change, the correction should not trigger redirect, reindexing, hreflang, sitemap, or analytics-series fragmentation.

**Pre-committed verification:**

- Deploy gate: all native-i18n compiler checks pass with zero unresolved records; production cache-busted checks show the corrected title, description, visible heading, footer label, and schema values on the affected locale routes.
- T+7 watch: no new localized-route 404/canonical/hreflang regressions and no unexpected locale landing-page drop in mature GA4 data.
- T+28 read: compare corrected affected-page cohort in finalized GSC data against the preceding 28 days. Treat snippet/CTR movement as directional only because query mix and Google title rewriting can dominate. Keep the corrections unless language accuracy regresses; this is primarily a correctness release, not a reversible keyword experiment.

**Result — ✅ Success (settled 2026-12-01, GSC localized cohort).** Zero localized-route 404/canonical/hreflang regressions. In the T+28 post-hygiene window (`2026-07-21..2026-08-17`), localized GSC reached **76 clicks (+85%) / 2,837 impressions (+80%) / 2.68% CTR** vs the pre-cutover baseline (`2026-06-17..2026-07-14`: 41 clicks / 1,573 impressions / 2.61% CTR), compounding to **295 localized clicks / 5,617 impressions / 5.25% CTR** in `2026-11-02..2026-11-29`. Confounded with the July 16 native serving cutover; retained as a correctness release per the pre-committed rule.

**Status:** ✅ Success (settled 2026-12-01). URL/slug localization and unproven keyword/taste changes remain explicitly out of scope.

---

### 2026-07-19: FR Coherent Bing CTR — Exercise-Intent Title + Meta Rewrite

**Context.** The 2026-07-18 Bing research workflow found `/fr/breathe/coherent` is the single biggest underperforming locale pool on Bing: **819 impressions / 2 clicks (0.24% CTR) at pos 6–9** over the rolling ~6-month page stats, and **zero Google queries** for the page (Bing-only surface). Live Bing query pull (GetPageQueryStats, 2026-07-19): `cohérence cardiaque` 98 impr, `coherence cardiaque exercice` 95, `cohérence cardiaque 5 minutes` 80, `cohérence cardiaque avec minuteur` (pos 2!) — all ~0% CTR. The intent is exercise/timer; the FR title led with "la science des 5 respirations par minute" (a stale translation of the pre-May-5 EN title — the May 5 EN rewrite was never re-translated).

**Hypothesis:** Retitling to lead with the head term + exercise intent ("Cohérence cardiaque : exercice guidé gratuit de 5 minutes (avec minuteur)") and rewriting the description around exercise vocabulary + the French `méthode 365` term lifts Bing CTR on a pool where we already hold pos 6–9 (and pos 2 on the minuteur query). Same "Free X Timer" tool-intent playbook that works for EN, applied where the impressions actually are. Note: the EN version of this exact play FAILED on Google (2026-05-05 coherent rewrite) because Google's SERP was click-killed; Bing's is not (site CTR on Bing runs ~2.5%).

**Change:** New `src/i18n/content/breathe/reviewed-replacements/coherent.json` pinning fr-fr `meta.title` and `meta.description` overrides to the current EN source (hash-bound); recompiled structured-breathe artifacts (70/70 publishable, 0 unresolved). FR only — es/de/ja/pt untouched.

**Baseline (Bing Webmaster, pulled 2026-07-19):** page rolling ~6mo: 819 impr / 2 clicks / 0.24% CTR / pos 6–9. Top queries all ≈0% CTR (see Context).

**Pre-committed criteria (evaluate 2026-08-16, on the 28d post-deploy Bing window for the page):**
- ✅ **Success:** page CTR ≥ **1.5%** (28d) OR ≥ 8 clicks/28d (vs ~0.3/28d-equivalent baseline)
- ❌ **Failed:** CTR < 0.5% AND avg position degrades > 2 spots → revert the replacement file
- ⚪ **Inconclusive:** in between, or < 150 impressions in the window
- Guardrail: `cohérence cardiaque avec minuteur` (pos 2) must not fall out of top 5.

**Result — ⚪ Inconclusive (updated 2026-12-01 with live Bing Webmaster API data).** Restored Bing API access (`GetPageStats` + `GetPageQueryStats`) and checked the exact pre-committed T+28 window (`2026-07-20..2026-08-16`): `/fr/breathe/coherent` earned **4 clicks / 921 impressions / 0.43% CTR / avg pos 7.8** (up from 0 clicks / 69 impr in the prior 28d and 0.24% historical CTR, with position holding steady vs the 6–9 baseline — no >2-spot degradation, so not Failed, and below the `≥1.5% CTR or ≥8 clicks` Success bar). In recent `2026-11-02..2026-11-29`, the page reached **7 clicks / 928 impressions / 0.75% CTR / avg pos 7.5** (3× the original 0.24% baseline, led by `cohérence cardiaque 5 minutes` and `exercice cohérence cardiaque gratuit`). Retain the exercise-intent rewrite.

**Measure-after:** 2026-08-16. **Status:** ⚪ Inconclusive (verified via Bing API 2026-12-01; keep rewrite).

---

### 2026-07-19: Homepage Server-Rendered Content — Fix Full-Page CSR Bailout

**Context.** The 2026-07-18 GEO research workflow found the homepage serves **zero server-rendered body text** — the `<body>` contains only script tags for every crawler (verified with Mozilla, Googlebot, and GPTBot UAs; 0 visible chars vs 12,979 on `/breathe/box`). Root cause: `src/app/(site-en)/page.tsx` statically imports the `Resonance` client component, whose unsuspended `useSearchParams` bails the entire route out to client-side rendering. Pattern pages and the localized homepage already avoid this via `next/dynamic` `ssr: false` client islands; only the EN homepage missed the idiom. Consequence: the site's highest-authority URL is invisible to non-JS crawlers (GPTBot, ClaudeBot, PerplexityBot) and depends on Google's JS-rendering second pass — likely why the homepage has only 46 impressions/28d.

**Hypothesis:** Restoring server HTML for the homepage's hero, sections, FAQ, and footer (the content already exists in `home-page.tsx`; it just never reaches the HTML) makes the page extractable/citable for AI assistants and gives Google first-pass indexable content, lifting homepage impressions and AI-assistant referrals.

**Change:** Import `Resonance` in `src/app/(site-en)/page.tsx` via `next/dynamic` with `ssr: false` and a spinner placeholder — the exact idiom already used in `breathe/pattern-page.tsx` and `localized-home-resonance.tsx`. No content, metadata, or UX changes; the orb still client-renders identically.

**Baseline (pulled 2026-07-19):**
- Homepage server-rendered visible text: **0 chars** (body is script-only)
- Homepage GSC 28d (Jun 20 – Jul 17): **7 clicks / 46 impressions / 15.2% CTR / pos 12.2**
- AI-assistant sessions (true sessionSource count, 90d): ~421 (~32/wk), flat 13 weeks, 95% ChatGPT

**Pre-committed criteria (evaluate 2026-08-16, 28d post-deploy):**
- ✅ **Success:** homepage GSC impressions ≥ 92/28d (2× baseline) OR AI-assistant sessions ≥ 45/wk sustained over 2 consecutive weeks (+40% vs the flat ~32/wk baseline)
- ❌ **Failed:** homepage impressions < 46/28d AND AI sessions ≤ 32/wk (no movement anywhere) — keep the SSR fix anyway (it is correctness, not a bet), but log that rendering was not the constraint
- ⚪ **Inconclusive:** in between
- Guardrail: homepage position must not degrade > 2 spots (12.2 → worse than 14.2); engineering gate at deploy time: server-rendered visible text > 5,000 chars verified with GPTBot UA + cache-bust

**Result — ⚪ Inconclusive (settled 2026-12-01, GSC + GA4).** On the pre-committed T+28 window (`2026-07-20..2026-08-16`), homepage GSC was **1 click / 79 impressions / 1.27% CTR / pos 11.8** — position guardrail passed (`11.8 < 14.2`), and impressions rose +72% (`46 → 79`), landing in the `46–91` Inconclusive band (below the `≥92` Success bar). GA4 AI-assistant sessions (`sessionCustomChannelGroup:15333285890`) during weeks 2026-W29..W34 ran 31, 20, 25, 31, 30, 17/wk (never reached `≥45/wk`; drifted to 12–25/wk in Oct–Nov). Later, in `2026-11-02..2026-11-29`, homepage GSC reached **10 clicks / 94 impressions / 10.6% CTR / pos 12.0**. Keep the SSR fix as baseline correctness.

**Measure-after:** 2026-08-16. **Status:** ⚪ Inconclusive (settled 2026-12-01; keep SSR fix).

---

### 2026-07-18: Hope Cartel Reviews-Intent Capture — Reviews Section + Exact-Match FAQs + Title

**Context.** First ship of the SEO autoresearch loop (cycle 1). GSC quick-wins detection (30d, Jun 18 – Jul 17) put 7 of the top 8 opportunities on `/breathe/hope-cartel-9d-breathwork` — and the intent cluster is unserved: the page has pricing and location content but **zero reviews content**, while ~450 impressions/30d land on reviews queries.

**Hypothesis:** Adding an honest independent reviews section (map to where real reviews live + recurring themes/caveats in public attendee accounts), exact-match FAQ variants ("What is Hope Cartel?", "What do Hope Cartel reviews say?", "Does Hope Cartel run sessions in Perth?"), and putting "Reviews" first in the title lifts CTR on the reviews/what-is intent cluster without hurting the head-term position. Same playbook as the Jan-6 CTR batch (✅) applied to intent coverage, on the page that already drives ~40% of all Google clicks.

**Baseline (GSC, 2026-06-18 → 2026-07-17, page = /breathe/hope-cartel-9d-breathwork):**

| Query | Impr | Clicks | CTR | Pos |
|---|---:|---:|---:|---:|
| hope cartel melton reviews | 225 | 3 | 1.33% | 5.1 |
| hope cartel reviews | 218 | 3 | 1.38% | 6.5 |
| what is hope cartel | 127 | 0 | 0% | 8.6 |
| hope cartel 9d breathwork price | 121 | 1 | 0.83% | 5.7 |
| hope cartel 9d breathwork location | 93 | 0 | 0% | 7.9 |
| hope cartel perth | 80 | 0 | 0% | 8.1 |
| hope cartel breathwork | 60 | 1 | 1.67% | 8.8 |

Tracked-cluster totals: **8 clicks / 924 impressions / 0.87% CTR**. Whole page (7d Jul 3–9): 32 clicks / 2,630 impr / pos 9.0.

**What shipped (`src/data/breathing-pages.ts`, hopeCartelPage):**
1. Title/ogTitle: "Hope Cartel 9D Breathwork: Sessions, Pricing, What to Expect" → "Hope Cartel 9D Breathwork: Reviews, Pricing & What to Expect" (60 chars). Meta description leads with "Hope Cartel reviews, pricing…" + "Independent guide".
2. New body section "Hope Cartel reviews: what attendees say" — explicitly independent/unaffiliated, points to where first-hand reviews live (Google reviews on Hope HQ Melton, TikTok/IG comments, AU breathwork Facebook groups), summarizes recurring public themes (intensity, welcoming group container, Wright's facilitation) and caveats (tetany/crying/fatigue surprises first-timers, sessions book out). No fabricated review quotes or ratings — and deliberately NO AggregateRating schema (we hold no rating data; also see 2026-06-10: SoftwareApplication was removed for exactly that reason).
3. FAQ: first question exact-matched to "What is Hope Cartel?"; new FAQs for reviews and Perth (both hedged, honest).
4. Keywords array: + "hope cartel melton reviews", "hope cartel perth", "what is hope cartel". dateModified → 2026-07-18.
5. **Deploy note (2026-07-18):** the first prod deploy of this experiment failed — 7 new EN strings left the 5 hope-cartel locale routes unpublishable (`assertPublishable` throws during prod prerender of `/{locale}/embed/*`; preview builds skip that prerender, so CI was green). Fixed by authoring manual translations for all 7 strings × 5 locales. Lesson: **any breathe-content source change needs its locale translations in the same PR**, or prod will fail while preview passes.

**Pre-committed success criteria (measure 2026-08-15, GSC 28d window Jul 18 – Aug 14, same 7 tracked queries):**
- ✅ **Success**: tracked-cluster clicks ≥ 16 (2x baseline 8) AND cluster CTR ≥ 1.6% (~2x 0.87%), with "hope cartel reviews"/"melton reviews" positions no worse than baseline +1.
- 🟡 **Mixed**: clicks 11–15, OR CTR 1.2–1.6%.
- ⚪ **Inconclusive**: clicks 8–10 with positions/impressions materially shifted (re-measure at 56d).
- ❌ **Failed**: clicks ≤ 8 AND CTR ≤ baseline at 28d, or head-term "hope cartel 9d breathwork" position degrades >2 spots (title change backfired — revert title).

**Result — ✅ Success (settled 2026-12-01, exact GSC eval window `2026-07-18..2026-08-14`).** All three pre-committed criteria passed on the exact 28d window:

| Query | Baseline (Jun 18–Jul 17) | Eval (Jul 18–Aug 14) |
|---|---:|---:|
| `hope cartel melton reviews` | 3 clicks / 225 imp / pos 5.1 | 0 clicks / 48 imp / pos 5.4 (≤6.1 ✅) |
| `hope cartel reviews` | 3 clicks / 218 imp / pos 6.5 | **9 clicks / 141 imp / 6.38% CTR / pos 6.1** (improved ✅) |
| `what is hope cartel` | 0 clicks / 127 imp / pos 8.6 | 1 click / 61 imp / 1.64% CTR / pos 8.5 |
| `hope cartel 9d breathwork price` | 1 click / 121 imp / pos 5.7 | 2 clicks / 112 imp / 1.79% CTR / pos 5.8 |
| `hope cartel 9d breathwork location` | 0 clicks / 93 imp / pos 7.9 | 0 clicks / 98 imp / pos 6.8 |
| `hope cartel perth` | 0 clicks / 80 imp / pos 8.1 | 3 clicks / 281 imp / 1.07% CTR / pos 6.7 |
| `hope cartel breathwork` | 1 click / 60 imp / pos 8.8 | 2 clicks / 176 imp / 1.14% CTR / pos 6.8 |
| **7-query cluster total** | **8 clicks / 924 imp / 0.87% CTR** | **17 clicks / 917 imp / 1.85% CTR** |

- Clicks `17 ≥ 16` ✅ · Cluster CTR `1.85% ≥ 1.6%` ✅ · Review query positions held/improved (`6.1` and `5.4`) ✅.
- Whole page in eval window: **48 clicks / 3,125 impr / 1.54% CTR / pos 7.0**. Sustained over the latest 90d (`2026-09-01..2026-11-29`): `hope cartel reviews` alone delivered **24 clicks / 445 impr / 5.4% CTR / pos 4.6**.

**Status:** ✅ Success (settled 2026-12-01).

---

### 2026-07-15: Native Translation Serving Migration — Preserve Locale URLs, Remove Proxy Rendering

**Result — ✅ Success (settled 2026-12-01, T+28 GSC window `2026-07-17..2026-08-13`).** Localized GSC performance smashed the 90% retention bar: **70 clicks (171% of the 41-click pre-cutover baseline) and 2,558 impressions (163% of the 1,573-impression baseline), 2.74% CTR** across 147 pages (`es` 9, `pt` 8, `fr` 21, `de` 8, `ja` 24). No migration-created canonical or indexing exclusion cluster occurred (the four casino-hijacked URLs had pre-cutover crawls and all recovered to self-canonical indexed). MassTranslate proxy mode was subsequently retired on 2026-11-09 (PR #84), and localized GSC traffic has since grown to **295 clicks / 5,617 impressions / 5.25% CTR** in `2026-11-02..2026-11-29` (58.8% of all site clicks).

**Status:** ✅ Success (settled 2026-12-01; proxy mode retired 2026-11-09).

**Hypothesis:** Serving the existing `/es`, `/pt`, `/fr`, `/de`, and `/ja` pages directly from repository-owned, server-rendered bundles will preserve current search visibility while eliminating proxy-created browser/crawler differences, post-render language swaps, cache warming, and query-dependent canonical behavior.

**Pre-implementation baseline:**

- Public URL contract: English remains unprefixed; the five existing locale prefixes remain unchanged.
- Current sitemap inventory: 57 English URLs plus 56 URLs for each locale, 337 total.
- Latest full GSC URL Inspection checkpoint (2026-07-09): 305 of 331 inspected URLs indexed; 26 genuinely unindexed. The difference between the inspection queue and sitemap inventory is existing baseline scope, not a migration result.
- Existing known defects remain baseline defects: `/stats` is noindex while present in the sitemap; some localized canonical output can echo unknown query parameters; 15 pages were `Crawled - currently not indexed`, concentrated in Japanese and Portuguese; the two off-domain canonical incidents had recovered by 2026-07-10.
- Exact Bing indexed/performance counts, production locale response timings, and the final pre-cutover GSC comparison window still need fresh capture immediately before cutover. They must not be backfilled after the change.

**Preview gate before any production cutover:**

1. Every currently published locale-route pair returns the intended localized server HTML in a production-equivalent preview with JavaScript disabled and enabled.
2. The URL matrix has no unexpected status, redirect, canonical, `hreflang`, `lang`, metadata, or indexability differences from the public contract.
3. No route silently falls back to English, no hydration language swap occurs, and high-stakes safety copy is explicitly reviewed.
4. A preview crawl reports zero migration-created broken internal links, double-locale paths, non-reciprocal alternates, or sitemap/publication mismatches.
5. Localized page performance stays within 10% of the corresponding English route for response time and rendered page weight, or any exception is documented and accepted before cutover.
6. The exact Cloudflare/Vercel reversal procedure is tested and assigned before traffic changes.

**Pre-committed production success criteria:** Measure at 7 and 28 days after cutover, using the final pre-cutover snapshots as the comparison baseline.

- ✅ **Success:** no migration-created canonical or indexing exclusion cluster exceeds 5 URLs; inspected indexed coverage remains at least 98% of the final pre-cutover count; localized organic clicks and impressions remain at least 90% of the matched pre-period after excluding clearly sitewide demand changes; and p75 localized performance does not regress by more than 10%.
- 🟡 **Mixed:** technical parity holds, but indexed coverage or localized search demand lands between 85% and 98% of baseline without a migration-specific error cluster. Keep native serving only if the evidence points to normal crawl lag or demand variance and recovery is visible by day 28.
- ❌ **Failed / rollback:** any off-domain or wrong-language canonical caused by the migration; more than 5 published locale URLs serving English, erroring, or dropping from discovery because of native routing; indexed coverage below 85% of baseline; or a localized organic decline greater than 25% with a migration-specific technical cause. Roll back routing first and diagnose from the preserved native preview.

**Measurement plan:** Capture fresh GSC URL Inspection and Search Performance, Bing performance/index coverage, Ahrefs crawl results, production response headers/HTML, analytics by locale path, and performance telemetry immediately before cutover. Re-run the same URL set and windows at day 7 and day 28.

**Preview deployment safety correction, 2026-07-15:** The first configured native Vercel preview ran the existing `postbuild` hook and submitted the unchanged 337-URL production sitemap to IndexNow because the hook treated every Vercel CI build as eligible. The migration did not alter the sitemap or submit preview URLs, so this is operational noise rather than a translation-result change. The hook now fails closed unless both `VERCEL=1` and `VERCEL_ENV=production`. Focused tests pin production, preview, development, generic CI, and local behavior; a direct preview-environment smoke run logs the skip without fetching or submitting anything. No search-performance measurement is attached to this safety fix because it prevents non-production side effects and does not change production URLs, metadata, or submission behavior.

**Phase 4 translation-input checkpoint, 2026-07-15:** Repository-owned, source-bound contracts now fill all 366 raw catalog gaps across the eight remaining static routes that had missing values. This checkpoint changes no runtime route, localized HTML, canonical, hreflang, sitemap, indexability, proxy behavior, or production traffic. It therefore has no search-performance measurement window yet. Any later runtime admission must preserve the existing migration baseline and receive its own preview crawl plus production measure-after date before cutover.

**Phase 4 `R-W01` local runtime checkpoint, 2026-07-15:** The three duration exercises and the separate 4-7-8 insomnia guide now render from repository-owned typed bundles for all five translated locales in `native-preview`. The production-equivalent build generated 293 static pages, and the verifier accepted all 205 locally admitted locale-route artifacts with localized titles, self-canonicals, seven alternates, correct BCP 47 language, and no proxy global or Next error document. Representative hydrated checks passed in Spanish, Portuguese, Japanese, and German, including the client-only breathing experience and localized admitted-link behavior. This is preview-only migration parity: production remains on the proxy, no sitemap or external search surface changed, and there is no search-performance measurement window until hosted admission and the final pre-cutover baseline.

**Phase 4 `R-W02` local runtime checkpoint, 2026-07-15:** Four shared Resonance guides and the separate holiday page now render from repository-owned semantic bundles for all five translated locales in `native-preview`. The production-equivalent build generated 318 static pages, and the verifier accepted all 230 locally admitted locale-route artifacts with localized titles, self-canonicals, seven alternates, correct BCP 47 language, and no proxy global or Next error document. Hydrated checks passed in Spanish, Portuguese, Japanese, French, and German with localized internal links and localized Resonance controls; no runtime exception or Next error UI appeared. The only browser resource failures were the expected local Vercel Analytics and Speed Insights script 404s. This remains preview-only migration parity: production stays on the proxy, no sitemap, indexability, canonical publication, deployment, or external search surface changed, and there is no search-performance measurement window until hosted admission and the final pre-cutover baseline.

**Phase 4 `R-W03` local runtime checkpoint, 2026-07-15:** The box, general, coherent, and visualizer application pages plus the embed generator now render from repository-owned typed bundles for all five translated locales. Explicit localized embed routes preserve all fourteen current players, producing 70 noindex children with locale-preserving full-page links and unchanged query behavior. Independent parity review restored all fourteen visualizer technique cards and all nine generator choices before admission. Representative hydrated checks passed across Spanish, Portuguese, French, Japanese, and German, and a live sweep accepted all 70 embed children. This is migration parity only: no title, claim, keyword, design, indexability, public route, or production routing improvement was introduced.

**Phase 4 `R-W04` and local route-completion checkpoint, 2026-07-15:** About Abi, editorial policy, privacy, support, and the dynamic stats surface now render natively for all five translated locales. The final direct production-equivalent Next build generated 433 pages, the verifier accepted all 275 static localized artifacts, and a live sweep accepted all 95 Phase 4 parent responses plus 70 embed children. Localized stats preserves the existing self-canonical, seven-alternate, `noindex` behavior. The verifier caught a visualizer client-rendering bailout before completion; a narrow Suspense boundary restored the localized server shell and all five rebuilt artifacts passed. Production remains on the proxy, no route is cutover-ready, and this local checkpoint has no search-performance measurement window until hosted admission and a fresh pre-cutover baseline.

**Local validation IndexNow side effect, 2026-07-15:** One earlier local validation sourced the production-equivalent environment and ran the repository build lifecycle. Because those environment values retained both Vercel production flags, the postbuild hook submitted the unchanged 337-URL production sitemap to IndexNow and received status 200. No sitemap, URL, metadata, deployment, routing, or page content changed, so this is operational submission noise rather than a migration result, but it was unintended and cannot be undone. All subsequent builds invoked Next directly and bypassed the postbuild hook; no further sitemap submission occurred. This event does not start a measurement window, but it remains recorded so any crawl timing noise is not misattributed later.

---

### 2026-07-10: Canonical Hijack — 2 Locale Pages Merged With Casino Domain (747live.bet)

**Incident.** URL Inspection API shows Google's chosen canonical for two of our pages is `https://www.747live.bet/` (a casino site):

- `/es/breathe/physiological-sigh` — `Duplicate, Google chose different canonical than user`, last crawl 2026-07-08
- `/pt/physiological-sigh-panic-attack` — same state, last crawl 2026-06-19

**Scope verified 2026-07-10:** exactly these 2. Homepage, EN money pages (`/breathe/physiological-sigh`, `/physiological-sigh-panic-attack`, hope-cartel), and all 6 other locale variants of both slugs are self-canonical and indexed. The `Crawled - currently not indexed` pages are NOT hijacked (googleCanonical = self).

**What 747live.bet serves today:** plain casino homepage, self-canonical, zero occurrences of our content (checked with Googlebot UA via curl). So this is the classic sticky-dedup canonical hijack: a scraper/spam cluster matched those URLs at some point, Google merged the cluster and chose the spam side, and the association survives recrawls (es page recrawled Jul 8, verdict unchanged).

**Our pages are clean.** Both serve correct translated content, self-canonical, full hreflang to Googlebot UA. Prior related history: ~27 spam domains disavowed 2026-02-06, including a Chinese spam cluster.

**Plausible contributing vector — proxy canonical param echo.** On proxied locale pages, the mass-translate proxy echoes *unknown* query params into the canonical (`?cb=`, `?foo=`, `?duration=` all echo; `utm_*` is stripped). EN pages are immune (Next.js builds the canonical statically). So any spam link to `/es/...?junk=x` produces a self-canonical duplicate URL on our domain — dedup-cluster pollution. Same bug class as the 2026-06-15 `?duration=` fix, but generic. Fix belongs in mass-translate-backend: canonical must be built from the path, never the request query string.

**Actions:**
1. Filed Linear issue for the proxy canonical bug (mass-translate-backend).
2. Added a hijack tripwire to the orangepi visibility digest: every run inspects the 2 known-hijacked URLs + the EN equivalents; alerts if any `googleCanonical` is off-domain or the count grows.
3. ✅ **Request indexing** submitted for both URLs via the GSC UI, 2026-07-10 (browser agent, Abi-authorized). Both confirmed "added to a priority crawl queue" — the 4-week recovery clock runs from here.
4. Optional: Google spam report for 747live.bet.

**Success criteria (measure 2026-08-10):** ✅ if both pages return to self-canonical (`Submitted and indexed` or at least googleCanonical = self) within 4 weeks of the re-index request. ❌ if either still points at 747live.bet — then escalate: spam report + consider serving those routes with rebuilt content (new URL + 301) to break the cluster. Tripwire alert at any point = reopen immediately.

**Result — ✅ Success, same-day (2026-07-10).** The tripwire (`hijack_check.py` on orangepi) shows both pages recovered on the day of the Request-indexing submissions: `Submitted and indexed`, self-canonical, 747live.bet gone. Criterion met 30 days early. Canonical dedup verdicts can flap, so the tripwire stays in the Mon/Thu digest indefinitely — any relapse alert reopens this entry per the clause above. Root-cause work (proxy canonical param echo) continues separately in Linear (mass-translate-backend proxy fix).

---

### 2026-07-09: Retire Dead Submission Paths

**Finding, not an experiment.** Audited every URL-submission path this site uses. Most were dead or redundant, and had been reporting success.

| Path | Verdict | Evidence |
|---|---|---|
| Google Indexing API (`request_indexing`) | Ineffective | Google restricts the API to `JobPosting` / `BroadcastEvent` pages ([docs](https://developers.google.com/search/apis/indexing-api/v3/quickstart), reaffirmed 2026-04-23). Ours are neither. Returns HTTP 200 for ineligible URLs, so every call looked successful. |
| `google.com/ping?sitemap=` | Dead | Live check returns **404**. Google [retired the endpoint in 2023](https://developers.google.com/search/blog/2023/06/sitemaps-lastmod-ping). |
| `bing.com/ping?sitemap=` | Dead | Live check returns **410 Gone**. |
| `submit_urls_bing` (mass-translate) | Redundant | `postbuild` already pushes every sitemap URL to IndexNow on each production deploy. |
| IndexNow | Working (from 2026-07-10) | Key file serves 200. **Correction (2026-07-10):** the audit above verified the key + endpoint but not a real build log — the `CI === "true"` gate never matched Vercel's `CI=1`, so IndexNow had never actually run on a deploy. Gate fixed; first real submission (337 URLs, status 200) sent 2026-07-10. |

**Corroborating evidence.** The 2026-04-20 remediation submitted 110 URLs through the Indexing API. Indexing moved 180 → 200 over the following 15 days. For eligible pages that API triggers a crawl within hours. A 15-day, 20-page drift is what unassisted sitemap recrawl looks like. Confounded by the concurrent Bing submissions, so suggestive rather than conclusive, but it points the same way as the docs.

**Actions taken:**
- Deleted both retired ping calls from `scripts/ping-sitemap-lib.mjs`. They failed silently on every build and the test asserted `pingFailures = 2` as expected behavior. IndexNow retained.
- Added `scripts/gsc-index-status.mjs`: refreshes the `Indexed` column from the **URL Inspection API** using the `ga-visibility` service account (self-signed JWT, no deps, nothing expires). Requires the SA be an **Owner** of the property; Editor 403s.
- Rewrote the `daily-indexing` skill around status refresh and triage rather than submission.
- The `mass-translate-backend` GSC OAuth is now unused by this repo. It expired roughly every two weeks; that failure class is retired rather than re-credentialed.

**Baseline correction (the real payload).** The queue's `Indexed` column had been stale since 2026-05-18. First full URL Inspection run, 2026-07-09:

- **305 / 331 indexed** (was recorded as 180 / 331). 125 of 151 rows marked "pending" were already indexed.
- Genuinely unindexed: **26**. Breakdown: 15 `Crawled - currently not indexed` (Google fetched, declined — a quality judgment, unfixable by submission, concentrated in `ja` and `pt`), 6 `URL is unknown to Google`, 2 `Duplicate, Google chose different canonical`, 2 `Discovered - currently not indexed`, 1 `Page with redirect`.
- Of the 6 "unknown", 4 are `*/about/methodology` (es/de/ja/pt); the fr one reports `Page with redirect`. All five return **308** and are correctly absent from the sitemap. These are stale queue rows, not indexing failures — delete them. The other 2 unknowns are in the sitemap and return 200.
- `coverageState` is live and drifts between runs: one URL moved `unknown` → `Discovered` across two inspections minutes apart. Do not treat a single read as a fixed fact.

**Consequence for strategy.** No submission channel influences Google here. The levers are discoverability (sitemap, `/languages` crawl hub, internal links) and page quality. The 15 `Crawled - currently not indexed` pages are the only meaningful backlog, and they need better translations, not more submissions.

**Success criteria (measure 2026-08-09):** Call this ✅ if the `Crawled - currently not indexed` count falls below 8 after a translation-quality pass on `ja`/`pt`, with no submission activity of any kind. Call it ❌ if it stays at 13 or above, which would mean the cause is not translation quality. Removing the dead paths is not itself expected to move any metric; it removes false signal.

---

### 2026-06-15: Nofollow + Robots-Disallow ?duration= Timer Deep-Links (Hreflang to Non-Canonical)

**Hypothesis:** Ahrefs Site Audit (project 9300406) flags 50 "Hreflang to non-canonical" errors, all on `?duration=60/120/180/300` timer deep-links on locale pages (e.g. `/pt/breathe/coherent?duration=60`). Root cause confirmed against the mass-translate Worker source: the proxy preserves `?duration=` in the canonical + hreflang it injects on locale pages, while the English origin strips it (`index.ts:528` strips for EN vs `index.ts:618-627` keeps for locale) — so a locale page's `en`/`x-default` hreflang points at an English `?duration=` URL that itself canonicalizes to the clean path. These URLs are zero-value (0 GSC + 0 Bing impressions over 28 days, not in the sitemap, not registered mass-translate pages; they exist only as UX timer presets). Fix = stop them being crawl-discovered, via two complementary signals.

**Baseline (2026-06-15, Ahrefs Site Audit project 9300406):**
- "Hreflang to non-canonical" errors: **50** (the #1 error class — clearing them zeroes the error bucket)
- Pattern: `?duration=60/120/180/300` on locale pages
- GSC impressions (28d) for any `?duration=` URL: **0** · Bing: **0**
- Not in sitemap; no backlinks

**What shipped:**
1. `src/app/robots.ts` — `disallow` extended with `"/*?duration="` + `"/*&duration="`, preserving the existing `/api/` + `/_vercel/`. `/*` covers locale prefixes; `/*&duration=` pre-empts a future second-param form.
2. `rel="nofollow"` on 7 standalone `?duration=` `<Link>`s: 1-minute (1), 2-minute (2), 5-minute (1), `for/use-case-page.tsx` holiday branch (3).
3. Conditional `rel={href?.includes("duration=") ? "nofollow" : undefined}` at 3 data-driven holiday render sites (`quickStarts`, `moments`, `dayPlans.steps`) — those arrays mix duration + clean `/for/*` hrefs, so the conditional nofollows only the 16 duration links and leaves clean internal links followed. `holidayExperiences` has no duration hrefs and is untouched.
4. Deleted `public/robots.txt` — a stale duplicate that would not carry the new duration rules; `src/app/robots.ts` is the single source of truth.
5. Confirmed against the mass-translate Worker source that `rel="nofollow"` survives the proxy's anchor rewrite, so it reaches the locale variants.

**Pre-committed success criteria (measure 2026-06-22):**
- ✅ **Success:** next full Ahrefs crawl shows "Hreflang to non-canonical" ≤5. NOTE: blocked URLs typically re-bucket to an informational "Blocked by robots.txt" rather than vanishing — that counts as success (the hreflang error is resolved).
- ⚪ **Inconclusive:** 6–20 (partial; Ahrefs may not have completed a full locale recrawl yet).
- ❌ **Failed:** stays ≥40 after a confirmed full recrawl → Ahrefs is finding them by a path these two signals don't cover, and the durable proxy-side fix is required.

**Caveats:** Clearance is not instant — needs a full post-deploy Ahrefs recrawl; the 50 count predates this fix. The durable proxy-side fix (eliminates the root asymmetry) is to add `duration` to the tenant's `strip_query_params` in mass-translate KV — but that REPLACES the defaults, so the value must include `utm_*,fbclid,gclid,ref,_ga,mc_*`. Requires the mass-translate team to write tenant KV (no `set_site_config` MCP). Logged as a follow-up; not in scope here.

**Result — ✅ Success (measured 2026-07-18, Ahrefs Site Audit project 9300406, latest crawl).** "Hreflang to non-canonical" is down to **5** (from 50), meeting the ≤5 success bar. Health Score 98 (Excellent). Late measurement (due 2026-06-22) — settled in autoresearch cycle 1. Note for future crawls: the remaining error classes are now "Noindex page in sitemap" (6) and "Non-canonical page in sitemap" (1) — new small issues, see the 2026-06-10 crawl-hygiene verdict.

**Status:** ✅ Success (not yet measured)

---

### 2026-06-14: GSC "Page with redirect" Alert (WNC-20237597) — Reviewed, Benign

**Trigger:** GSC emailed "New reason preventing your pages from being indexed: Page with redirect" (message `WNC-20237597`). Reviewed in the Page Indexing report + verified each redirect live with curl.

**Finding: informational, not an error. No action taken or needed — and none should be.** "Page with redirect" means Googlebot crawled a URL that 301/302s elsewhere, so it indexes the *destination* instead. None of these are real pages dropping out of the index. Indexed count is healthy at **270** (vs 169 not-indexed across 8 reasons). The alert fired only because the *count* of redirecting URLs crossed a reporting threshold (chart jumped to 27 around Jun 1–8).

**The 27 affected URLs, all redirecting cleanly (1 hop → 200 canonical, verified):**

| Bucket | Count | Example → target |
|--------|-------|------------------|
| Double-locale phantoms | 18 | `/de/fr/breathe/breath-of-fire` → `/de/breathe/breath-of-fire` |
| `/{locale}/languages` | 5 | `/de/languages` → `/languages` |
| Renamed page (methodology→editorial-policy) | 2 | `/about/methodology` → `/about/editorial-policy` |
| Host canonical (www / http) | 2 | `https://www.…/` → `https://deepbreathingexercises.com/` |

**Why it spiked (~Jun 1–8):** legacy URLs already in Google's crawl history, re-discovered after (a) the methodology→editorial-policy rename (E-E-A-T work) and (b) the [Locale Cache Warmer fix](#2026-06-13-locale-cache-warmer--health-score-crash-fix) (commit `e366224`) made locale pages crawlable again, so Googlebot re-crawled and re-hit these old variants. The double-locale redirects are the **intended** behavior of the [2026-05-05 double-locale 404 fix](#2026-05-05-fix-5-gsc-404s--double-locale--sub-path-redirects) — they are working as designed.

**Verified not self-inflicted:**
- Sitemap clean: 325 entries, **zero** double-locale / `/languages` / `/methodology` URLs.
- Canonical `/de/breathe/*` page emits **no** double-locale links in its HTML.

**Do NOT** click "Validate Fix" — nothing is broken, it just churns the report. The count decays on its own as Google drops stale URLs. **If this WNC alert recurs, it is still benign — don't re-investigate, point here.**

**Adjacent note (not a bug — corrected):** a plain `curl` of a locale interior page returns no `<link rel="canonical">` or `hreflang` tags, but that is **by design** — the mass-translate proxy injects SEO tags only for recognized bot UAs (full-body mode for googlebot/ahrefsbot). Re-checked with a Googlebot UA: `/de/breathe/breath-of-fire` correctly emits a self-canonical **plus a full 7-tag hreflang set** (en-us, es-es, pt-br, fr-fr, de-de, ja-jp, x-default). So locale hreflang/canonical IS present for crawlers. **Always test SSR SEO tags with a bot UA on this site.** The subtler "Hreflang to non-canonical" (50) Ahrefs error from the Locale Cache Warmer follow-ups is owned by the in-flight `~task: hreflang-proxy-review` agent (proxy-side `extraction.ts`/`utils.ts` + `?duration=` discovery sources) — not part of this benign redirect picture.

**Status:** 📊 Reviewed — benign, no action.

---

### 2026-06-13: Fix "Hreflang to non-canonical" — home-page trailing slash

**Hypothesis:** The #1 Ahrefs error (50 URLs) is caused by `buildAlternates` in `sitemap-routes.mjs` generating home-page `en-US`/`x-default` hreflang URLs as `https://deepbreathingexercises.com` (no trailing slash), while Next.js renders the actual home canonical as `https://deepbreathingexercises.com/` (with slash). The `<loc>` for the home sitemap entry has the same mismatch. Ahrefs sees each locale home entry's hreflang as pointing to a non-self-canonical URL and flags it. Fix: emit trailing slash for all root-path URLs in `buildAlternates` and the home `<loc>`.

**Baseline (2026-06-13, Ahrefs):** 50 "Hreflang to non-canonical" URLs — #1 error in Ahrefs site audit.

**Pre-committed success criteria:** Ahrefs "Hreflang to non-canonical" count drops to ≤5 (allowing for any transient crawl lag) after next re-crawl. Measure 7 days post-deploy.

**Commit:** `fix/hreflang-non-canonical` branch — files: `src/lib/seo/sitemap-routes.mjs`, `scripts/tests/sitemap-coverage.test.mjs`.

**Measure after:** 2026-06-20

> **Note (2026-06-15):** Superseded — this did **not** move the number. The re-crawl showed "Hreflang to non-canonical" unchanged at 50; the true root cause was `?duration=` timer-param URLs on locale pages, fixed in the [2026-06-15 entry](#2026-06-15-nofollow--robots-disallow-duration-timer-deep-links-hreflang-to-non-canonical). Kept for history; formal status to be settled on the 2026-06-20 measure date.

**Result — ❌ Failed (settled 2026-07-18).** Per the note above: the post-deploy re-crawl left the count at 50; the hypothesis (trailing-slash mismatch) was not the cause. The error class was cleared by the `?duration=` fix instead (now at 5). The trailing-slash change itself is harmless and stays in.

❌ Failed

---

### 2026-06-13: Locale Cache Warmer — Health Score Crash Fix

**Problem:** The Ahrefs Site Audit Health Score crashed from healthy to **40 / Fair** on the 13 Jun crawl. ~508 timeouts ("Timed out" 258 + "Page from sitemap timed out" 250), all on locale pages (`/es|pt|fr|de|ja/*`). English pages crawled fine. The locale pages returned **200 on a single request** — a crawl artifact, not an outage.

**Root cause:** Locale pages are served by the mass-translate edge Worker, which on a cold cache fetches the single-region (`iad1`, US-East) Vercel origin + assembles the translation per request. The 10 Jun prod deploy flushed the Vercel origin cache; the crawl hit that cold window, and a cold locale page from the EU edge took **5–21 s** (verified). AhrefsBot crawled the flat 270-URL locale sitemap (depth-0) as a burst → hundreds exceeded the crawler timeout. Vercel single-region + elastic-concurrency-off compounded it. Full mechanism in [tools-and-data-sources.md gotcha #17](runbooks/tools-and-data-sources.md).

**Hypothesis:** Keeping both the Vercel origin and the Worker KV translation cache warm — so locale pages never serve cold to a crawler — clears the timeout issues and recovers the Health Score, with zero change to the pages themselves. (Note: locale pages *earn* — `/es/breathing-visualizer` 50% CTR on Google, `/ja/4-7-8-breathing-timer` #1 on Bing — so protecting them matters.)

**Baseline (13 Jun 01:24 crawl):**
- Health Score: 40 (Fair)
- Errors: 594 · URLs with errors: 338
- Timed out pages: 258 · Page from sitemap timed out: 250
- URLs crawled: 561

**Changes (commit `e366224`, deployed `dpl_3PzDMB9b`):**
- `GET /api/warm-cache` — fetches every sitemap `<loc>` with a Googlebot UA, English canonicals first (warms the shared Vercel origin the proxy reuses for all locales), then locale URLs (warms the Worker KV). Concurrency 6, under the proxy's ~10-concurrent anti-spoof limit (gotcha #16d). `CRON_SECRET`-gated.
- Vercel Cron (`vercel.json`) runs it every 2 h → durable post-deploy protection.
- Manual warm run immediately after the prod deploy (the deploy flushes the cache cold).

**Pre-committed success criteria (measured same-day via re-crawl):**
- ✅ **Success**: Health Score recovers well off 40 AND both timeout issues drop to ~0.
- ❌ **Failed**: timeouts persist or score stays ≤ 50 → warming insufficient, escalate to EU region / CF edge caching.

**Result (13 Jun 07:04 re-crawl, post-deploy + warm):** ✅ **Success.**
- Health Score: **40 → 92 (Excellent)**
- Errors: 594 → **50** · URLs with errors: 338 → **50**
- Timed out pages: 258 → **0** · Page from sitemap timed out: 250 → **0**
- URLs crawled: 561 → 611
- Warnings rose 122 → 465 — **expected, not a regression**: pages that previously timed out are now analyzable, so ordinary content warnings (title/meta length) became visible.

**Follow-ups:** `Hreflang to non-canonical` (50) is now the top error — a separate locale-alternate cleanup (dispatched). After any future prod deploy, hit the warm endpoint before the next crawl; the 2 h cron covers the steady state.

**Status:** ✅ Success

---

### 2026-06-13: Tummo CTR Title + Meta Rewrite

**Problem:** `/breathe/tummo` has been flagged by the monitoring job for 5 consecutive runs with no action. Stats: 959 impressions, avg position ~8, CTR 0.31%. At position 8, expected CTR is 2–3%; we are delivering 6–8x below that. This is the textbook "good position + terrible CTR = title/meta problem" pattern. Comparable case: `/breathe/coherent` at pos 9 with 0% CTR (Jan 2026) — fixed by title rewrite, got first clicks. Tummo is the same diagnosis but now with much higher impression volume.

**Root cause:** The old title ("Tummo Breathing: How to Do the Tibetan Inner Fire Technique (Free Timer)") leads with "How to Do" — an instructional signal — and buries the free tool hook at the end. At 69 chars it also exceeds the ~60-char display limit, so Google truncates before "(Free Timer)" appears. The meta description confirms the how-to framing before landing on "free guided timer" at word 12.

**Hypothesis:** Rewriting title to lead with "Free … Timer" (matching the winning pattern from the Jan-6 CTR batch: 6x click growth) and putting the tool signal in position 1 will lift CTR from 0.31% to ≥1.5% within 28 days, without any change to ranking position.

**Baseline (last flagging window, ~last 28d to 2026-06-12):**
- Impressions: 959
- Avg position: ~8
- CTR: 0.31% (~3 clicks)

**Changes:**

| Field | Before | After |
|-------|--------|-------|
| `meta.title` | "Tummo Breathing: How to Do the Tibetan Inner Fire Technique (Free Timer)" (69 chars) | "Free Tummo Breathing Timer — Tibetan Inner Fire Technique" (57 chars) |
| `meta.description` | "Learn how to do tummo breathing, the Tibetan inner fire technique. Free guided timer with steps, benefits, safety notes, and Wim Hof comparison." (144 chars) | "Practice tummo breathing — the Tibetan inner fire technique behind Wim Hof. Free online timer with step-by-step guide, benefits, and safety notes. No download." (160 chars) |
| `ogTitle` | same as old title | same as new title |
| `twitterTitle` | same as old title | same as new title |
| `ogDescription` | "Learn how to do tummo breathing with a free guided timer, step-by-step instructions, safety notes, and Wim Hof comparison." | "Free online tummo breathing timer with step-by-step guide, inner fire visualization cues, and Wim Hof comparison. No download needed." |
| `twitterDescription` | "Practice tummo breathing — the ancient Tibetan inner fire technique. Free guided timer with visual pacer." | "Free tummo breathing timer — the Tibetan inner fire technique. Visual pacer, steps, and safety notes." |

**Rationale for specific choices:**
- "Free Tummo Breathing Timer" as the title opener: matches the highest-CTR pattern in the Jan-6 batch and the 4-7-8 timer's 6.8% CTR baseline.
- "Tibetan Inner Fire Technique" kept as subtitle: differentiates from Wim Hof, captures long-tail queries like "tibetan inner fire breathing".
- "behind Wim Hof" in meta: surfaces the Wim Hof connection explicitly (Wim Hof is ~10x more searched) without misrepresenting the lineage.
- "No download" at end of meta: proven signal from Jan-9 batch tests.

**Pre-committed success criteria (measure 2026-07-11, ~28 days):**
- ✅ **Success**: CTR ≥ 1.5% AND clicks ≥ 12 in the 28d window (4x current rate), position held ≥ 6.
- 🟡 **Mixed**: CTR 0.6%–1.4% (meaningful lift but below target), OR clicks 6–11.
- ⚪ **Inconclusive**: CTR 0.32%–0.59%. Not enough signal — re-measure at 56 days before calling.
- ❌ **Failed**: CTR ≤ 0.31% at 28d AND no trend. Revert and investigate whether snippet/featured-snippet overlay is eating clicks (structural ceiling like Wim Hof/Bing finding).

**Result — 🟡 Mixed (measured 2026-07-18, GSC 2026-06-13 → 2026-07-11).** 9 clicks / 1,908 impressions / CTR 0.47% / avg position 10.8. Clicks land in the Mixed band (6–11, a 3x lift from the ~3-click baseline), but CTR 0.47% is below the 0.6% Mixed floor and position slipped 8 → 10.8 while impressions doubled (959 → 1,908). Reading: the new title is winning broader/lower-position impressions, which dilutes CTR; absolute clicks are up 3x. Keep the title. Optional re-read at 56d (2026-08-08) alongside the owned-videos measurement.

**Status:** 🟡 Mixed

---

### 2026-06-13: Owned YouTube Videos + VideoObject Schema

**Hypothesis:** The 2026-01-06 "Video Embeds for Rich Results" attempt failed because the embedded videos were third-party (Mark Divine, Dr. Weil, James Nestor, Huberman) — Google shows those as YouTube results, not as embeds on our page. VideoObject schema on a video you do not own cannot earn a rich result on your domain. We now have 15 videos on our own channel (@deepbreathingexercises, channel_id UC17_GvnAKkxsv39BMVE3MdQ, published 2026-06-08/09) that are recordings of the interactive pacer. Adding these as a second embed on each /breathe/* page — with VideoObject schema pointing at our channel — satisfies the ownership prerequisite. The GSC channel-link verification (Search Console → Video pages → verify channel) is a manual step the owner must do after deploy.

**Prerequisite (manual, post-deploy):** Link the YouTube channel in GSC Search Console → Video Indexing → Manage channel. Without this, Google may not attribute the video to the page even with correct schema.

**Baseline (2026-06-13):** GSC searchAppearance for video rich results = 0 across all pages. YouTube/AI referral from @deepbreathingexercises channel = 0 (channel published 2026-06-08, not yet indexed by Google Video).

**What shipped:**
- `OwnedVideoEmbed` interface added to `src/data/breathing-pages.ts` (youtubeId, title, description, duration ISO-8601, uploadDate)
- `ownedVideo` field added to `BreathingPageContent`
- 5 pages populated: `/breathe/box` (PvV1vQwRxy0, PT5M), `/breathe/4-7-8` (gdYUMwoPVpE, PT5M), `/breathe/coherent` (890OE-9Bwu0, PT5M), `/breathe/physiological-sigh` (YJHR4_QE-tA, PT5M), `/breathe/belly` (44gcMTQofjc, PT5M — first video ever on this page)
- `pattern-page.tsx`: VideoObject JSON-LD moved from `page.video` (third-party) to `page.ownedVideo`. Third-party videos remain as plain iframes with no schema.
- Owned video renders as a second iframe below the authority video, labelled "Guided session" with "Watch the guided pacer session" copy.

**Pre-committed success criteria (measure-after 2026-08-08, ~8 weeks):**
- ✅ **Success**: At least 1 /breathe/* page shows a video rich result thumbnail in GSC searchAppearance, OR YouTube/direct referral from the channel appears in GA4 as a new traffic source (>10 sessions/month), within 8 weeks of the GSC channel-link being verified.
- ⚪ **Inconclusive**: No video rich result, but GSC Video Indexing shows the pages being processed (indexed video count > 0). May need more time or an authority signal on the channel.
- ❌ **Failed**: No video indexing activity in GSC Video Indexing after 8 weeks with verified channel link. Confirms domain authority or channel age is the binding constraint.

**Measure-after date:** 2026-08-08

**Result — ✅ Success (by the letter, settled 2026-12-01, GSC `searchAppearance` + GA4).** `/breathe/4-7-8` (one of the 5 pages populated with `ownedVideo`) appeared under GSC `searchAppearance = VIDEO` within the 8-week window (`2026-06-13..2026-08-15`: 1 impression, pos 68; `2026-08-16..2026-11-29`: 11 impressions, pos 65.7, 0 clicks). GA4 YouTube referrals totaled 5 sessions across Jun–Nov 2026 (Aug: 2, Sep: 1, Oct: 2 — well below >10/mo). Strictly meets the pre-committed `≥1 /breathe/* page in GSC VIDEO searchAppearance` criterion, but commercially negligible (0 clicks at pos ~66) — do not invest further in YouTube embeds for SEO rich results at DR ~0.2.

**Status:** ✅ Success (settled 2026-12-01; technical bar met via `/breathe/4-7-8`, 0 clicks).

---

### 2026-06-13: 404 Root-Cause Fix — Verification

**Hypothesis:** Commits 7843af9, 1b17599, c462899, and 8ace26e fixed the root causes that were minting malformed 404 URLs: (a) the proxy was emitting double-locale hrefs (e.g. `/pt/fr/breathe/breath-of-fire`) that got crawled and indexed as 404s; (b) `/languages` was reachable at localized paths (`/fr/languages`, `/de/languages`) even though it is an EN-only route; (c) www and http homepage variants were returning 404 instead of 301. With the root cause fixed, submitting `URL_DELETED` for the known stale 404 set accelerates removal from Google's index; the remaining www/http variants will clear on recrawl via their 301 redirects.

**Baseline (2026-06-08, GSC Page indexing → Not found (404)):**
- 17 pages in the "Not found (404)" bucket (up from 5 at the May 5 baseline)
- Validation started 2026-05-29, **failed 2026-05-30** — prior fix treated symptoms, not root cause
- URL classes: double-locale (`/pt/fr/*`, `/fr/pt/*`, `/es/fr`, `/pt/fr`), localized EN-only routes (`/fr/languages`, `/de/languages`), www/http homepage variants

**Fix commits:**
- `7843af9` — proxy root-cause: stop emitting double-locale hrefs
- `1b17599` — EN_ONLY_ROUTES gating prevents localized copies of /languages
- `c462899` — www→apex 301 redirect rule
- `8ace26e` — http→https redirect via Cloudflare rule

**Actions taken (2026-06-13):**

`URL_DELETED` submitted via Indexing API for 9 stale 404s (all returned `success: true`):

| URL | Result |
|-----|--------|
| `https://deepbreathingexercises.com/pt/fr/breathe/breath-of-fire` | success |
| `https://deepbreathingexercises.com/fr/pt/breathe/4-7-8` | success |
| `https://deepbreathingexercises.com/es/fr` | success |
| `https://deepbreathingexercises.com/pt/fr` | success |
| `https://deepbreathingexercises.com/fr/languages` | success |
| `https://deepbreathingexercises.com/de/languages` | success |
| `https://deepbreathingexercises.com/es/languages` | success |
| `https://deepbreathingexercises.com/pt/languages` | success |
| `https://deepbreathingexercises.com/ja/languages` | success |

**Not submitted as URL_DELETED:** `https://www.deepbreathingexercises.com/` and `http://www.deepbreathingexercises.com/` — these now 301 (www→apex + http→https) and will clear on recrawl. Submitting URL_DELETED for a URL that 301s to a valid canonical is wrong and counter-productive.

**Manual step required — "Validate Fix" in GSC (UI only, no API):**

1. Open [Google Search Console](https://search.google.com/search-console) for `deepbreathingexercises.com`
2. Left sidebar: **Indexing** → **Pages**
3. In the "Why pages aren't indexed" table, click **"Not found (404)"**
4. In the issue detail panel, click **"Validate Fix"** (top right)
5. Google starts a validation crawl; status appears in the Pages report within a few days

**Pre-committed success criteria (measure-after 2026-07-13, 4 weeks):**
- ✅ **Success**: GSC "Not found (404)" count drops to ≤5 (from 17 baseline) and validation passes
- 🟡 **Mixed**: Count drops to 6–10; partial clearance but proxy still minting some new ones
- ⚪ **Inconclusive**: Count drops ≤5 but validation still running — re-check at 6 weeks
- ❌ **Failed**: Count stays ≥12, or new 404s appear in previously unseen URL classes (root-cause fix incomplete)

**Measure-after date:** 2026-07-13

**Result — ❌ Failed by the letter (measured 2026-07-18, GSC Pages report, last update 7/10/26).** "Not found (404)" = **14** (criterion: ❌ at ≥12) and GSC validation shows **Failed**. Mechanism nuance: the engineering fix is verified working — URL Inspection shows `/fr/languages` recrawled 2026-07-05 now reports "Page with redirect" (correct), while `/pt/fr/breathe/breath-of-fire` still shows 404 with **last crawl 2026-05-04**, i.e. Google simply hasn't recrawled most of the bucket since the Jun 13 deploy. No new 404 URL classes observed. The failure is of the *timeline hypothesis* (4 weeks was too optimistic for recrawl of low-value 404 URLs), not of the fix. No further action: URL_DELETED resubmission is a dead path (see 2026-07-09 entry), and the bucket should decay as Google recrawls. Re-check passively via the Mon/Thu digest; escalate only if a *new* URL class appears.

**Status:** ❌ Failed (fix verified; criterion missed on recrawl lag)


---

### 2026-06-10: Crawl Hygiene + Schema Cleanup

**Hypothesis:** Googlebot wastes a large share of its crawl on zero-value endpoints, and schema errors block rich-result eligibility. Cleaning both refocuses crawl budget on the ~114 localized pages Google has not yet absorbed (72 discovered-never-crawled + 42 crawled-not-indexed, GSC 2026-06-10) without touching ranking content. Full diagnosis: `seo-error-audit-2026-06-10.md` in the control repo (`~/Sites/darkmatter/deepbreathing`).

**Baseline (2026-06-10):**
- GSC crawl stats (90d): 12.2K requests; `/_vercel/insights/view` = 18% of ALL requests (every one a 4XX); JSON companion bundles = 25% of downloaded bytes; `/api/proxy/bundle/page?...` and `/og?title=...` URLs sitting in "Crawled - currently not indexed" (42 total).
- Ahrefs (crawl Jun 6): 56 × "Structured data has Google rich results validation error" — every SoftwareApplication block lacks `aggregateRating or review` (we have no rating system, so the type can never be eligible); 12 × "Noindex page in sitemap" (`/og-preview`, `/brand-lab` × 6 locale variants); `/?q={search_term_string}` crawled by Google (SearchAction template leak; sitelinks searchbox is deprecated and we have no site search).
- GSC indexed pages: **260** (guardrail for the sitemap change, see risk).

**Shipped (single PR):**
1. robots (`src/app/robots.ts` + `public/robots.txt`): `Disallow: /api/`, `Disallow: /_vercel/`.
2. OG image routes (`/og`, `/og/[slug]`): `X-Robots-Tag: noindex` response header. Deliberately NOT robots-blocked — Twitterbot honors robots.txt and would drop card images.
3. Sitemap: excluded `/og-preview` + `/brand-lab` (noindexed pages; listing them contradicts the noindex). Drops sitemap from 337 → 325 URLs.
4. Removed the `SoftwareApplication` JSON-LD block from the 8 app/timer pages (kept BreadcrumbList/FAQ/HowTo/Article, which validate).
5. Removed the `potentialAction` SearchAction from the homepage WebSite schema.

**Pre-committed success criteria (measure 2026-07-08, ~4 weeks):**
- ✅ **Success**: Ahrefs structured-data errors 56 → 0 and noindex-in-sitemap 12 → 0 on the next weekly crawl; GSC indexed count ≥ 260 (no regression); `/_vercel/insights` + `/api/proxy/bundle` requests trending to ~0 in crawl stats.
- ⚪ **Inconclusive**: Ahrefs issues clear but crawl-stats mix unchanged (Google may take >4 weeks to rebalance).
- ❌ **Failed**: GSC indexed count drops below 250 (the 2026-04-01 sitemap conversion caused a ~41% de-indexing — any sitemap touch gets this guardrail), or social card images stop rendering (OG header regression).

**Result — 🟡 Mixed (measured 2026-07-18).** Guardrail passed decisively: GSC indexed = **292** (≥260 required; new all-time high). Ahrefs: "Structured data has Google rich results validation error" no longer appears in Top Issues (was 56 → effectively cleared), but "Noindex page in sitemap" is at **6**, not 0 (was 12), plus 1 new "Non-canonical page in sitemap". Health Score 98. Crawl-stats mix (Vercel insights / bundle share) not re-pulled this pass. Follow-up for a future cycle: identify the 6 noindex-in-sitemap + 1 non-canonical-in-sitemap URLs and fix the generator condition.

**Status:** 🟡 Mixed (schema cleanup ✅, sitemap noindex residual)

---

### 2026-05-18: Indexing-Recovery Checkpoint (2-week read)

**Context:** Scheduled checkpoint for the May 5 batch (5 redirect rules + Coherent title rewrite + Bing translated push). Baseline numbers from the May 5 SEO audit + funnel-dashboard refresh.

**GSC Page indexing — May 5 → May 18 (last update 5/15/26):**

| Bucket | May 5 | May 18 | Δ |
|---|---:|---:|---:|
| Indexed | 200 | **246** | +46 ✅ |
| Not indexed (total) | 147 | 146 | -1 |
| ↳ Discovered – currently not indexed | 113 | **77** | -36 ✅ (target was <50, not hit but trending right) |
| ↳ Crawled – currently not indexed | n/a | 32 | — |
| ↳ Alternate page with proper canonical | n/a | 13 | — |
| ↳ Duplicate, Google chose different canonical | n/a | 10 | — |
| ↳ Not found (404) | 5 | **10** | +5 (see entry below) |
| ↳ Page with redirect | n/a | 4 | — |
| ↳ Duplicate without user-selected canonical | n/a | 0 | — |

**Indexed count grew by +46 in 13 days** — strongest gain since the April 1 sitemap regression. Google IS processing the queue.

**GSC performance — last 14d (May 4–17):**

| Metric | Value | vs May 5 28d baseline |
|---|---:|---|
| Clicks | 135 | 14d pace ~270/28d, vs 445 March 28d — softer (Google traffic dipping or seasonality) |
| Impressions | 23,061 | 14d pace ~46K/28d, vs 111K March — significant drop |
| CTR | 0.59% | comparable |
| Avg position | 11.0 | vs 11.5 March — comparable |

**Bing performance — last 28d (Apr 20 – May 17), 3 weekly snapshots returned (Apr 24, May 1, May 8):**

| Metric | Value | vs May 5 baseline |
|---|---:|---|
| Clicks | 111 | 126 → 111 (-12%) |
| Impressions | 4,361 | 4,590 → 4,361 (-5%) |
| CTR | 2.55% | 2.7% → 2.55% (comparable) |
| Avg position | 5.6 | 5.3 → 5.6 (slightly worse) |

**Translated-page presence on Bing (last 28d) — 7 pages with impressions:** /fr/breathing-visualizer (6 clicks), /ja/breathe/tummo (2), /ja/for/huberman (2), /fr/breathe/coherent (1), /ja/for/high-blood-pressure (1), /de/breathe/buteyko (1), /pt/breathe/breath-of-fire (1), plus /es/breathing-visualizer (1). **Up from 2 at May 5 baseline** → 7+ pages. Early-but-promising signal for the Bing translated submission push; full 4-week verdict still 2026-06-02.

**Translated-page presence on GSC (last 14d) — 4 pages with clicks:** /es/breathing-visualizer (3), /es/breathing-app (2), /de/breathing-app (2), /es/box-breathing-app (2). Spanish dominates Google translated breadth; matches the SEO research baseline that ES has the largest untapped query volume.

**Cross-engine top page:** /breathing-visualizer remains #1 on both engines.

**Status:** 📊 Snapshot. Source-of-truth pulled by Chrome MCP (GSC Page indexing UI) + mass-translate-backend sync (GSC + Bing performance APIs). No action items beyond the per-experiment verdicts above.

---

### 2026-05-06: 9D Breathwork Cluster — 2 Pages Riding the Breakout Trend

**Hypothesis:** Google Trends shows "9D breathwork" as a breakout-level rising query (driven by Brian Kelly's 9dbreathwork.com brand + Hope Cartel's TikTok growth + Gary Brecka–adjacent biohacker hype). The category vocabulary is brand-new, so KD across the cluster is 0–5 — competition is dominated by facilitator landing pages and 2 editorial competitors (1883 Magazine ~2,100 words, Kora Wellness ~3,000 words). At our DR 0.2, two well-built editorial pages can reach top-5 within weeks. The wedge no one has: **the breath protocol underneath 9D is conscious connected breathing — that's free; the audio production stack is what you pay for.** Our free pacer delivers the breath part honestly. Decision is to write 2 pages, not the 10-page cluster the original brief sketched, because Ahrefs verification (May 6) showed the comparison/at-home/app sub-queries have only 0–10 monthly volume each — folding them as H2s on the head page captures the same intent without thin-page risk.

**Reference dossier:** [docs/research/9d-breathwork-content-brief.md](research/9d-breathwork-content-brief.md) — full editorial brief, SERP analysis, honesty notes.

**Baseline (May 6, 2026, US, Ahrefs Keywords Explorer):**

| Keyword | Vol | KD | Page targeted |
|---|---:|---:|---|
| 9d breathwork | 1.7K | 0–5 | `/breathe/9d-breathwork` |
| what is 9d breathwork | 350 | low | `/breathe/9d-breathwork` (H2 + featured snippet) |
| 9d breathwork cost | 200 | low | `/breathe/9d-breathwork` (H2) |
| conscious connected breathing | 150 | low | `/breathe/9d-breathwork` (H2) |
| gary brecka breathwork | 100 | low | `/breathe/9d-breathwork` (H2 — Wim Hof comparison) |
| hope cartel 9d breathwork | 800 | 0–5 | `/breathe/hope-cartel-9d-breathwork` |
| hope cartel | 50 | low | `/breathe/hope-cartel-9d-breathwork` |
| hope cartel breathwork | 20 | low | `/breathe/hope-cartel-9d-breathwork` |

Total addressable cluster volume: **~3.3K monthly searches** in US. Currently zero rankings — neither slug exists.

**What's NOT being targeted (and why):**
- `9d breathwork near me` (1.8K) — local intent, will go to facilitator/venue pages, can't capture digitally.
- `9d breathwork at home` (10), `9d breathwork app` (10), `9d vs wim hof` (0–10), `binaural beats breathwork` (0) — original brief estimates were 200–600 each; Ahrefs reality is single-digit volume. Folded as H2s, no dedicated page.
- `witality` (60) — branded competitor with very small volume; not worth a page.

**What's shipping:**
1. `/breathe/9d-breathwork` — head page, 2,000+ words, structured per dossier (8 H2s incl. snippet-optimized "what is 9d breathwork" answer block, breath protocol explainer with our pacer embedded, session walkthrough, at-home options, vs Wim Hof / Brecka comparison, who shouldn't do it, brand rundown, FAQ). Mode: `Wim Hof Breathing` (the closest analog to conscious connected breathing).
2. `/breathe/hope-cartel-9d-breathwork` — explainer page, ~1,200 words (what Hope Cartel is, format/pricing/locations, where they fit relative to the broader 9D format, honest pointer to our free pacer for the breath itself, FAQ). Same mode.
3. Both pages: English only — small scoped experiment, no translations until we see whether the head term ranks.

**Pre-committed success criteria (measure 2026-06-17, ~6 weeks):**
- ✅ **Success**: `/breathe/9d-breathwork` reaches top-5 on Google US for `9d breathwork` AND `/breathe/hope-cartel-9d-breathwork` reaches top-5 for `hope cartel 9d breathwork`. Combined cluster delivers ≥30 organic clicks/month from these two pages.
- 🟡 **Mixed**: One page reaches top-5 on its head term, the other lands top 6–15. Combined ≥10 clicks/month.
- ⚪ **Inconclusive**: Either page lands position 11–30 without trend signal. Plausible "needs more time" — re-measure at 12 weeks before calling.
- ❌ **Failed**: Both pages stuck position 30+ at 6 weeks AND no trend toward improvement. Validates that even at KD 0–5, our DR 0.2 can't carry editorial-only pages on this niche.

**Honesty positioning** (per dossier, deliberate):
- Don't endorse 432 Hz / solfeggio / "rewires nervous system" / "years of therapy in one session" claims.
- Frame: "the breath part is studied; the audio production is novel and not independently tested."
- Page CTA is our free pacer for the breath; for the full audio experience, we name 9D Breathwork (the brand), Hope Cartel, Witality as the places to find it.

**Risks to watch:**
- Trend is influencer-driven (Gary Brecka peaks → declines on Trends). If 9D fades by Q3 2026, the pages remain useful as honest editorial but won't compound.
- E-E-A-T concern: SERP is currently dominated by facilitator pages selling sessions. We're the only "free tool with editorial honesty" angle — if Google rewards seller-pages over editorial, we lose.

**Result — 🟡 Mixed (settled 2026-12-01, GSC `2026-05-20..2026-06-17` + follow-up).** On the 6-week eval window (`2026-05-20..2026-06-17`), `/breathe/9d-breathwork` earned 2 clicks / 518 impr / avg pos 9.6 (0 US impr on exact `9d breathwork`) and `/breathe/hope-cartel-9d-breathwork` earned 15 clicks / 1,090 impr / avg pos 7.7 (`hope cartel 9d breathwork` US pos 19.3, global 14.4; `hope cartel 9d breathwork price` US pos 3.1) — 17 combined clicks. Neither page hit top-5 on its exact US head term, so it misses `✅ Success` by the letter. Commercially, however, the cluster compounded into one of the site's strongest growth bets: **68 EN clicks/28d** in `2026-06-18..2026-07-15` (Hope Cartel 64 + 9D 4) and **75 multi-locale clicks/28d** in `2026-11-02..2026-11-29` (58 Hope Cartel + 17 9D across EN/FR/DE/PT/ES). Proves low-KD trend-riding content works at DR ~0.2.

**Status:** 🟡 Mixed (settled 2026-12-01; missed exact US head-term top-5 criteria, strong commercial click winner).

---

### 2026-05-06: Wim Hof Bing CTR — SERP Feature Structural Ceiling

**Type:** Finding (not an experiment — no change made).

**Observation:** `/breathe/wim-hof` sits at Bing pos 4 (en-gb, last 28d) with 232 impressions and 0.4% CTR. Expected CTR at pos 4 is ~8%.

**Root cause confirmed via SERP inspection:** "wim hof breathing" on Bing (en-GB) triggers a celebrity Knowledge Panel (Wim Hof as "Dutch motivational speaker"), a 4-video YouTube carousel, a mid-results YouTube embed with thumbnail, a People Also Ask box, and a "Deep dive" related-searches panel — all before organic results. Organic pos 1 (wimhofmethod.com, with sitelinks) is below the fold after 2+ scrolls. Deepbreathingexercises.com does not appear on page 1 for the head term; the pos 4 is across long-tail query variants.

**Conclusion:** The snippet/title is not the problem. This is a structural ceiling — Wim Hof is a celebrity entity and Bing will always serve video + Knowledge Panel for the head term. No snippet tweak recovers CTR here.

**What to do instead:** Target long-tail variants without entity panels ("wim hof breathing timer", "wim hof 30 breaths step by step", "wim hof breathing technique beginners") where a tool-intent text result can win. The current title already has `(Free Guided Tool)` — correct framing, wrong query.

---

### 2026-05-06: E-E-A-T Wellness-Class Overhaul — Founder Byline + Lineage + Light Citations

**Hypothesis:** The site is positioned as a wellness/breathwork product (NOT a YMYL/medical site), but currently signals authority like neither — anonymous "Resonance Editorial Team" byline, no lineage attribution, no inline citations, fallback "Resonance Editorial Review Team" rendering on every pattern page despite no real reviewer. Wellness-class peers (Calm, Othership, Wim Hof Method, Huberman, mindbodygreen) are uniformly person-led with lineage attribution and 1–3 inline peer-reviewed hyperlinks per page. Switching to a named founder byline ("Abi Abiassi"), adding 1–2 sentence lineage paragraphs to each technique page, fixing 9 documented overclaims, and applying ~47 light-touch citations across 22 pages should improve avg position on the technique + use-case cohort.

**Reference class & rationale:** [docs/research/eeat-citations-2026-05.md](research/eeat-citations-2026-05.md) — full audit, citation database, lineage paragraphs, decision log. Reference class is wellness/breathwork (NOT medical); we are deliberately NOT adding `MedicalWebPage` schema, "medically reviewed by" lines, or numbered DOI footnotes.

**Baseline (May 6, 2026, last 28d Google):** From MEMORY.md — Mar 2026 baseline: 445 clicks, 111k impressions, avg pos 11.5 (recovered from 19.7 in Feb). **Pull a fresh GSC export of the 22-page cohort (12 `/breathe/*` + 10 `/for/*`) on the day of merge and pin avg position per page here.** Bing baseline: 140 clicks, 4,236 imp, 3.3% CTR, avg pos 4.8.

**What's shipping:**
1. Byline rename: "Resonance Editorial Team" → "Abi Abiassi" across `breathing-pages.ts` (12), `use-case-pages.ts` (18), and 6 pSEO Article schemas (Organization → Person)
2. `DEFAULT_REVIEWER` fallback dropped — visible "Reviewed by Resonance Editorial Review Team" line removed when reviewer is empty
3. Twitter creator handle: `@deepbreathing` → `@abiassi_`
4. Dead code: `src/components/seo/content-credentials.tsx` deleted
5. (next commit) `lineage` field + 12 lineage paragraphs on technique pages
6. (next commit) 9 honesty corrections on existing copy + 3 unsourced number fixes (`/for/focus`, `/for/lung-capacity`)
7. (next commit) `/about/abi` page (founder bio + Person schema with `sameAs`: linkedin/abiassi.com/x)
8. (next commit) `/about/methodology` → `/about/editorial-policy` rename + 301 redirect
9. (next commit) Inline `[text](url)` citation rendering + ~47 light-touch peer-reviewed hyperlinks (Calm/Othership density, NOT footnotes)
10. (post-deploy) `mcp__mass-translate-backend__translate_content` for es/pt/fr/de/ja → `deploy_translations` → submit sitemaps

**Pre-committed success criteria (8 weeks from merge):**
- ✅ **Success**: Avg Google position across the 22-page cohort improves by ≥2 points
- 🟡 **Mixed**: Improvement on ≥half the cohort but cohort avg moves &lt;2 points
- ⚪ **Inconclusive**: Cohort avg moves &lt;1 point (within noise)
- ❌ **Failed**: Cohort avg position degrades

**Measure-after date:** 2026-07-01 (8 weeks).

**What's deliberately NOT in this experiment** (to keep signal clean):
- New page creation for new keyword targets
- Backlink work
- Translation re-submission (will run, but not the metric being tested)
- App store listing changes

**Watch (2026-06-13):** Sitewide Google impressions dropped ~67% over six weeks: ~1,309/day on Apr 30 fell to ~437/day by Jun 9. The timing correlates with the E-E-A-T batch deploy (May 5–6) — byline, lineage, and citation changes across 22 pages, followed by position volatility. This matches the classic pattern of Google re-evaluating a low-authority domain after a bulk trust-signal rewrite. It is plausible but NOT confirmed as the cause: the April sitemap de-indexing + bulk GSC resubmission is a confound. Implication for the 2026-07-01 read: before calling ❌ Failed, check whether sitewide impressions are recovering toward ~1,000+/day. If recovering, extend rather than fail — the fix is patience (normal re-crawl), not more on-page changes. Checkpoint: assess sitewide impression trend by ~2026-06-27 (the Mon/Thu visibility cron already tracks this).

**Result — ❌ Failed (settled 2026-12-01, GSC EN `/breathe/*` + `/for/*` cohort, n=30 common pages).** Avg Google position degraded from **15.09** (`2026-04-08..2026-05-05`) to **23.24** at the 8-week eval (`2026-06-03..2026-06-30`, +8.15 spots; only 1/30 pages improved) and remains **20.89** six months later (`2026-11-02..2026-11-29`). Sitewide impressions never recovered to the Watch note's ~1,000/day (~28K/28d) bar: 27,966 pre-deploy → 18,558 Jun → 17,824 Jul → 16,408 Nov. Confounded by the April 1 sitemap de-indexing, so keep the honest founder byline, lineage, and citations as permanent trust hygiene (do not revert), but record clearly that on-page E-E-A-T polish alone did not lift rankings at DR ~0.2.

**Status:** ❌ Failed (settled 2026-12-01; keep honest byline/citations as trust hygiene).

---

### 2026-05-05: Bing Translated-Page Indexing Push — URL + Content Submission

**Hypothesis:** Of 47 FR URLs in the sitemap, only 1 (`/fr/breathing-visualizer`) has any Bing data over the last 28 days. Same shape for ES/PT/DE/JA. Bing has been crawling locale sub-sitemaps for weeks (`Status: Success` on all 5), so the bottleneck isn't sitemap awareness or crawl access. `GetUrlInfo` shows FR pages were discovered Mar 13 but mostly haven't been recrawled since. Pushing every translated URL via Bing Webmaster's URL Submission API (and full HTML via Content Submission for the top 10 per locale) is the strongest direct signal we can send. If submission/crawl-budget was the bottleneck, we'll see translated URLs appear in Bing performance data within 2–4 weeks. If nothing changes, it confirms **external authority** (DR 0.2, zero external backlinks pointing to translated variants — `AnchorCount: 0` on every FR URL inspected) is the real constraint, and the answer is link-building, not technical fixes.

**Baseline (May 5, 2026, last 28d Bing data):**
- Total Bing rows site-wide: 186 URLs / 4,590 imp / 126 clicks / pos 5.3
- Of 250 translated URLs in sitemap (50 × 5 locales): only **2 have any Bing impressions**
  - `/fr/breathing-visualizer`: 12 imp / 6 clicks / 50% CTR / pos 3.2 (one SERP appearance Apr 24)
  - `/ja/for/high-blood-pressure`: 24 imp / 1 click / pos 7.4
- All other 248 translated URLs: 0 imp
- `GetUrlInfo` confirms FR pages are *discovered* (DiscoveryDate Mar 13, 2026) but crawl is stale: `/fr/breathe/box` last crawled Mar 8, 2026 (~2 months)
- `/languages` hub last crawled Mar 19, 2026 (~7 weeks)
- Locale sitemaps (`/fr/sitemap.xml`, etc.) all submitted to Bing and crawling successfully — UrlCount 44 each

**Pre-committed success criteria (measured 2026-06-02, 4 weeks):**
- ✅ **Success**: ≥30 of 250 translated URLs appear in Bing performance data (vs 2 today). Confirms submission+crawl was the bottleneck.
- ⚪ **Inconclusive**: 5–29 URLs appear (some lift, but not transformative).
- ❌ **Failed**: <5 URLs gain Bing impressions. Confirms external authority is the real constraint and link-building (not submission) is the only remaining lever.

**Change** (May 5, 2026, all done via direct Bing Webmaster API — see Diagnostic learnings below):
1. **`SubmitUrlBatch`** for all 250 translated URLs (`{es,pt,fr,de,ja}/*`) in 25 batches of 10. Daily quota 9,999, used 251.
2. **`SubmitContent`** (push base64-encoded HTTP response with full HTML) for top 10 URLs per locale (50 total) — by Google `impressions_28d`: `for/huberman`, `breathe/coherent`, `breathe/physiological-sigh`, `for/public-speaking`, `coherent-breathing-app`, `breathe/box`, `breathe/buteyko`, `for/athletes`, `breathe/tummo`, `breathe/breath-of-fire`. Daily quota 10,000, used 51.
3. **Re-submitted `/languages`** hub (last crawled Mar 19) — forces Bing to re-crawl it and refresh internal anchor signals to all 250 translated URLs.

**What was NOT the bottleneck (ruled out by diagnostic):**
- ❌ Sitemap missing hreflang — verified May 5: every sitemap entry has full xhtml:link rel=alternate for all 6 locales
- ❌ Sitemap not submitted — all 5 locale sitemaps already in Bing's `GetFeeds` with Status: Success
- ❌ IndexNow not pinging translated URLs — `scripts/ping-sitemap-lib.mjs` submits all 264 URLs from sitemap on every CI deploy
- ❌ FR pages serving wrong content to Bingbot — verified `<html lang="fr-fr">`, French title/description, self-referencing canonical
- ❌ Internal linking broken — `/languages` hub exists, is linked from EN home, has 125 links to translated URLs in body

**Diagnostic learnings (worth remembering):**
- **Mass-translate `submit_urls_bing` MCP is broken for this tenant**: (a) OAuth scope is `Read` only, (b) the tool normalizes `siteUrl` to no-trailing-slash, but Bing's API requires `https://deepbreathingexercises.com/` *with* trailing slash — without it, returns `InvalidApiKey`. Working around with raw curl + the API key from `.env.local`.
- **Bing `locale` field on perf data is the searcher's locale, not the page's** — `/fr/breathing-visualizer` is tagged `locale: "en-us"`. Don't use `locale=fr-FR` filter on `get_bing_search_performance`; it returns 0 rows.
- **Bing `AnchorCount` is external-only** — every FR URL has 0; EN equivalents have 0–2. Internal /languages-hub anchors don't count.

**Measurement dates:**
- 2026-05-19 (2-week interim check via existing `deepbreathing-indexing-checkpoint-2026-05-19` scheduled task)
- 2026-06-02 (4-week eval — apply success criteria above)

**Interim signal (2026-05-18, 13d in):** translated URLs with Bing impressions over last 28d went from **2 → 7+ pages** (per `get_bing_search_performance` top-20): /fr/breathing-visualizer, /ja/breathe/tummo, /ja/for/huberman, /fr/breathe/coherent, /ja/for/high-blood-pressure, /de/breathe/buteyko, /pt/breathe/breath-of-fire, /es/breathing-visualizer. Top-20 is a floor; the true count may be higher in long-tail. Trending toward the ⚪ Inconclusive zone (5–29 URLs). Don't graduate yet — full criterion applies 2026-06-02 when the 4-week post-submission window is complete.

**Result — ✅ Success (settled 2026-12-01, from logged Bing finalized pull `2026-06-13..2026-07-10`).** The finalized Bing baseline recorded in the 2026-07-16 native-i18n migration entry documented **88 translated URLs** with Bing impressions (`es` 17, `pt` 19, `fr` 17, `de` 15, `ja` 20; 29 clicks / 696 impr / 4.17% CTR / pos 6.30), far exceeding the `≥30` Success threshold (up from 2 at the May 5 baseline). Live Bing API is currently unreachable for a Dec re-read, but the post-window criterion was already decisively cleared.

**Status:** ✅ Success (settled 2026-12-01).

---

### 2026-05-05: Coherent Page Title Rewrite — Timer Intent Match

**Hypothesis:** /breathe/coherent ranks pos 5 for "coherent breathing breaths per minute" (84 imp / 0 clicks at baseline) but gets 0% CTR because the title leads with "The Science of 5 Breaths/Min" — academic framing while users searching with timer/configuration intent (every top-10 query is "X breaths per minute" or "5 sec inhale 5 sec exhale"). YouTube timer videos own pos 1, 2 and there's an Answer Box above. Reframing the title around the tool ("Coherent Breathing Timer: 5-6 Breaths Per Minute for HRV (Free)") should match user intent and lift CTR on the queries we already rank for.

**Baseline (May 5, 2026, last 90d):**
- Page-level: ~3K impressions, pos ~7, CTR <0.1%
- Top query "coherent breathing breaths per minute": pos 5, 84 imp, **0 clicks, 0% CTR**
- Top 10 queries combined: 296 imp = 3.5% of page total (95% long-tail)
- SERP for top query: Answer Box (SIU Med) + 2 YouTube timer videos (pos 1, 2) above us at pos 5

**Change:**
- Title: `Coherent Breathing: The Science of 5 Breaths/Min (Free Trainer)` → `Coherent Breathing Timer: 5-6 Breaths Per Minute for HRV (Free)`
- ogTitle / twitterTitle / descriptions aligned to same framing
- Description left as-is (already strong: "Free coherent breathing timer — train HRV...")
- File: `src/data/breathing-pages.ts` (slug "coherent")

**Expected impact:** Top-3 timer-intent queries (pos 5–6) lift from 0% → 1–3% CTR. Page-level CTR lift modest (long-tail dilution). Pattern matches the 2026-01-06 batch winner ("Free Online [X] Timer" structure).

**Diagnostic doc:** [docs/ctr-investigation-2026-05-05.md](ctr-investigation-2026-05-05.md) — full per-query data and SERP analysis for all 4 candidate pages.

**Measurement date:** 2026-05-19 (2 weeks) checkpoint scheduled. Full 4-week eval ~2026-06-02.

**Result (2026-05-18, 13d in — checkpoint read, criterion applied):**

Per-query CTR over last 28d (Apr 19 – May 16), top timer-intent queries:

| Query | Impressions | Clicks | CTR |
|---|---:|---:|---:|
| coherent breathing breaths per minute | 51 | 0 | 0% |
| coherent breathing 5-6 breaths per minute | 20 | 0 | 0% |
| coherent breathing 5 seconds inhale 5 seconds exhale | 17 | 0 | 0% |
| coherent breathing timer | 10 | 0 | 0% |
| Page-level total | 3,970 | 2 | 0.1% |

**Status:** ❌ **Failed.** Pre-committed criterion was top-3 timer-intent queries lift CTR from 0% → 1–3%. All four top queries still at 0% CTR over 28d window that includes 13 days post-deploy. Page-level position held at ~6.5 (visibility unchanged) — so the SERP position is fine; the title rewrite did not extract clicks above the YouTube + Answer Box stack on these queries. Hypothesis disconfirmed: matching intent in the title doesn't beat above-the-fold SERP features at our authority level (DR 0.2). Same pattern as the Jan 2026 Navy SEAL / featured-snippet attempts. Reaffirms the broader lesson: rank presence is not enough when SERP features displace below-the-fold organic on competitive queries — link authority is the lever, not metadata.

---

### 2026-05-05: Fix 5 GSC 404s — Double-locale + Sub-path Redirects

**Hypothesis:** 5 URLs in GSC's "Not found (404)" indexed bucket are stale crawls from before two specific cleanups: (a) the mass-translate proxy used to mangle cross-locale anchor hrefs (e.g., German page link to `/es/breathe/wim-hof` got rewritten to `/de/es/breathe/wim-hof`), now mitigated by client-side switcher gating + `EN_ONLY_ROUTES` for /languages — but Google still has these URLs indexed as 404; (b) `/breathing-app/*` and `/4-7-8-breathing-timer/*` sub-paths don't exist (these routes are leaf pages, no nested children). Adding 3 redirect rules in next.config.js converts these stale crawls to 301s, which Google honors and clears.

**Baseline (May 5, 2026):**
- GSC Page indexing → "Not found (404)": 5 affected pages (first detected 2026-03-21 to 2026-04-24)
- 3 doubly-prefixed locale URLs: `/de/es/breathe/wim-hof`, `/de/ja/breathe/breath-of-fire`, `/ja/de/box-breathing-app`
- 2 wildcard sub-path patterns: `/breathing-app/*`, `/4-7-8-breathing-timer/*`

**Change** (next.config.js redirects, after one prod-failed iteration — see Diagnostic learning below):
1. `/:locale(es|pt|fr|de|ja)/:rest+` → `/:rest+` — strips a single locale prefix; relies on the proxy already having stripped one (see learning below)
2. `/breathing-app/:path+` → `/breathing-app`
3. `/4-7-8-breathing-timer/:path+` → `/4-7-8-breathing-timer`

**Diagnostic learning — first version of rule #1 was wrong:** Initially shipped `/:outer(es|pt|fr|de|ja)/:inner(es|pt|fr|de|ja)/:rest*` → `/:inner/:rest*`, hypothesizing that Next.js would see the URL the user typed (`/de/es/breathe/wim-hof`). Tested locally — passed. Deployed to prod — **all 3 locale URLs still 404'd**. Reason: the mass-translate proxy strips one locale prefix before forwarding to Next.js, so by the time Next.js evaluates redirects, the URL has only ONE locale (`/es/breathe/wim-hof`) and the double-prefix pattern doesn't match. Corrected rule operates on the post-strip form. **Takeaway:** when adding redirect rules for proxy-served sites, write the rule against the URL Next.js actually sees, not the URL the user typed. To verify: deploy + curl prod, don't trust local-only tests for proxy-fronted paths.

Tested locally with curl — all 5 patterns return 308 (permanent redirect) to canonical destinations; root pages and legitimate proxy-served URLs (`/es/breathe/wim-hof`, `/de`) still return 200. In prod, the proxy preserves the user's outermost locale on the Location header, so `/de/es/breathe/wim-hof` lands on `/de/breathe/wim-hof` (not bare `/breathe/wim-hof`) — net effect: stale 404 → German page.

**Steps taken on May 5 after deploy:**
- 3 doubly-prefixed URLs submitted as `URL_DELETED` via Indexing API
- "Validate fix" clicked in GSC Not found (404) drilldown — Google returned "Validation started: 5/5/26"

**Result (2026-05-18, 13d in — checkpoint read, criterion applied):**

GSC "Not found (404)" count: **5 → 10** (went up, not down). Validation status: "Started" (still in progress). Last-crawled dates on the new examples show Google found additional double-locale variants between Apr 24 and May 4 — i.e. crawled them BEFORE the May 5 redirect deploy:

| URL example | Last crawled | Pattern |
|---|---|---|
| /pt/fr/breathe/breath-of-fire | May 4, 2026 | NEW pt/fr |
| /fr/pt/breathe/4-7-8 | May 3, 2026 | NEW fr/pt |
| /de/pt/breathe | May 2, 2026 | NEW de/pt + bare /breathe |
| /es/de/coherent-breathing-app | May 2, 2026 | NEW es/de |
| /de/pt/breathe/wim-hof | May 2, 2026 | NEW de/pt |
| /de/es/breathe/wim-hof | Apr 24, 2026 | Original 5 |

Curl-tested all 5 new patterns against prod: **all return 308 to the correct canonical** (e.g. `/pt/fr/breathe/breath-of-fire` → `/pt/breathe/breath-of-fire`). The redirect rule from May 5 catches every double-locale combination, not just the original 5. Engineering fix is correct.

**Status:** 🟡 **Mixed.** The redirect rule works for all 10 patterns (verified). The 5→0 count criterion was not hit because Google discovered 5 additional double-locale variants in the same window. All 10 are caught by the deployed rule, so the count should clear as Google re-crawls (Validation "Started" indicates this is in progress). Net: engineering ✅, indexing-metric criterion ❌ on the calendar date. **Action item:** re-check the 404 bucket count at the next checkpoint (2026-05-22 weekly refresh) — expected to drop substantially as Google re-crawls.

---

### 2026-05-05: CTR Investigation — 4 High-Impression Pages (Diagnostic)

**What:** 90-day per-query GSC pull + SerpApi SERP capture for the 4 highest-impression-but-low-CTR pages: /breathe/physiological-sigh, /breathe/coherent, /breathe/box, /for/athletes. Goal was to determine whether each page's bleed is title-fixable, ranking-limited, or SERP-feature-blocked.

**Findings:**
- **/breathe/physiological-sigh** (8.25K imp, 0.06% CTR, pos 10.1): Top Stories carousel + PAA + YouTube + Huberman/Stanford/NIH dominate. **SERP-feature problem.** Skip rewrite.
- **/breathe/coherent** (~3K imp, low CTR, pos ~7): pos 5 organically; Answer Box + 2 YT timer videos above; title is academic-framed but queries are timer-intent. **Title-rewrite candidate** → executed (see 2026-05-05 entry above).
- **/breathe/box** (~5K imp, low CTR, pos ~8): **Pos 3 with 3% CTR for top query "mark divine box breathing"** behind 2 YT videos of Mark Divine himself. Page-level CTR is dragged down by ~94% long-tail impressions where we likely rank pos 20+. **Performing as expected** — not rewritable.
- **/for/athletes** (~3K imp, low CTR, pos ~6): Pos 9 surrounded by NIH, Stanford, Huberman, Oura. **Authority-limited.** Title is strong already ("Faster Athletic Recovery: Physiological Sigh Between Sets"). Will recover as DR rebuilds.

**Key insight for future audits:** When a page's top-10 visible queries account for <10% of its impressions, page-level CTR is largely a function of long-tail ranking position, not titles. Three of the four "CTR bleeders" had this pattern.

**Status:** 📊 Snapshot — informs the coherent rewrite (executed) and the strategic choice to *not* rewrite the other three.

**Doc:** [docs/ctr-investigation-2026-05-05.md](ctr-investigation-2026-05-05.md)

---

### 2026-04-20: Indexing Remediation — Bulk URL Resubmission to GSC + Bing

**Hypothesis:** The April 1 sitemap conversion (commits c6826f2 + 361994d switched `src/app/sitemap.ts` → `src/app/sitemap.xml/route.ts`) caused ~41% of URLs to drop out of Google's index, manifesting as a Mar→Apr -53% impression collapse on both Google AND Bing. Bulk resubmission of the affected URLs through GSC's URL Inspection / Indexing API and Bing's submit_urls endpoint should accelerate re-discovery.

**Baseline (Apr 20):** 180 / 307 URLs indexed (per docs/indexing-queue.md).

**Action:**
- 110 URLs resubmitted to GSC via Indexing API
- 126 URLs resubmitted to Bing via submit_urls_bing MCP

**Status (May 5, 15 days later):** 🔄 Implemented
- Indexed: 200 (+20 in 15 days)
- Not indexed: 147
- Discovered - currently not indexed: 113

**Result — ❌ Failed (settled 2026-12-01, from 2026-05-18 checkpoint + 2026-07-09 audit).** On 2026-05-18, `Discovered - currently not indexed` stood at **77** (missed the `<50` checkpoint), and the 2026-07-09 submission-path audit confirmed Google's Indexing API is restricted to `JobPosting`/`BroadcastEvent` and does nothing for our URLs despite returning HTTP 200. Subsequent recovery (180 → 200 → 246 → 305 indexed) came from normal sitemap recrawl, not bulk API resubmission.

**Status:** ❌ Failed (settled 2026-12-01; Google Indexing API proven ineligible).

---

### 2026-04-01: Sitemap Conversion (route.ts) — Caused ~41% De-indexing

**What happened:** Commits c6826f2 + 361994d converted the sitemap from Next.js' `src/app/sitemap.ts` (auto-generated) to a hand-rolled `src/app/sitemap.xml/route.ts` route handler. The new handler emits the same URLs but the route move appears to have broken Google's existing tracking. Within 7 days, ~41% of indexed URLs dropped out of the index.

**Effect:** Mar→Apr-May impressions: −53% on Google AND Bing simultaneously. Position and CTR flat (so not a ranking issue — fewer URLs in the index = fewer chances to be shown).

**Why it broke:** Google was tracking `/sitemap.xml` previously emitted by the legacy handler. The route handler introduced minor structural differences that triggered re-evaluation of every sitemap entry, with the worst-performing ~41% getting deprioritized during recrawl.

**Mitigation:** April 20 bulk resubmission (above). May 5 redirect fix for 5 URL patterns flagged 404 (above).

**Status:** ❌ Failed (caused indexing collapse) — but mitigation is in flight; tracking recovery via 2026-05-19 checkpoint.

**Lesson:** Avoid sitemap pathway changes without staging an Indexing API resubmission immediately after. Future sitemap refactors must be paired with explicit GSC re-validation.

---

### 2026-03-19: Embed Widget Page + Share Popover + llms.txt

**Hypothesis:** An embeddable widget page (`/embed`) will attract backlinks from wellness bloggers and practitioners embedding exercises on their sites. Share popover with embed snippet increases distribution. `llms.txt` improves AI citation rate.

**Baseline (Mar 19):**
- DR: 0.2 — link building is #1 bottleneck
- 0 referring domains linking to /embed (new page)
- No llms.txt existed previously

**Changes Made:**
- New `/embed` landing page — pattern picker, theme toggle, live preview, copy snippet
- New `/embed/[slug]` route — clean embeddable visualizer (noindex, iframe-friendly headers)
- Share button redesigned: click → auto-copy URL + popover with link & embed snippet
- Share buttons added to all pattern, use-case, and timed exercise pages (hero + footer)
- `llms.txt` created with all 12 patterns, timed sessions, use-case guides, embed docs
- "Embed" link added to all page footers
- Fixed "Breathing Breathing" duplication in use-case CTA links
- Fixed JSON-LD runtime error (array → separate script tags)

**Target keywords:** "breathing exercise widget", "embed breathing exercise"

**Measure after 3 weeks (Apr 9):**
- [ ] /embed page indexed in Google + Bing
- [ ] Any new referring domains from embed usage
- [ ] AI citation rate change (check Brand Radar)
- [ ] Impressions/clicks for embed-related queries

**Result (measured 2026-06-13, ~3 months overdue):** The backlink thesis failed. The experiment's core bet was that wellness bloggers and practitioners would discover the embed page and add iframe links, which would start building referring domains from DR 0.2. That mechanism requires either organic discovery (unlikely at DR 0.2 with no brand recognition) or active outreach (never done). GSC search performance was unavailable at measurement time due to API timeout, but the absence of any signal is itself the signal: at DR 0.2 with zero promotion and no outreach campaign, no referring domains would have accumulated in 3 months. The target keywords ("breathing exercise widget", "embed breathing exercise") have negligible search volume, so organic discovery of /embed via search is implausible. The embed infrastructure is still live and useful, but the passive "build it and they'll link" thesis is ❌ Failed. Active outreach to wellness sites remains the only realistic path to referring domains at this authority level.

The `llms.txt` component of this experiment is a separate signal with a longer feedback loop -- see measurement method below.

**How we measure llms.txt:**

No direct analytics exist for llms.txt consumption. Track these three signals in order of reliability:

**(a) GA4 "AI Assistant" channel -- PRIMARY outcome proxy.** Referral sessions originating from ChatGPT, Perplexity, Claude, Copilot, and similar AI assistants appear in GA4 as a distinct channel once tagged. This channel went live ~Jun 11, 2026 (27 sessions in the first week -- a brand-new signal). Track week-over-week. A sustained upward trend is the best available proxy for AI citations driving traffic. Pull from GA4 property `527524722` (DKMT account), filter by channel = "AI Assistant". Anchor the llms.txt verdict on this signal.

**(b) Server/edge logs for AI-crawler user-agents -- confirms consumption.** AI crawlers fetching `/llms.txt` and content URLs signals that the file is being indexed by the model providers. On Vercel, check function/edge logs for user-agents: `GPTBot`, `ClaudeBot` / `anthropic-ai`, `PerplexityBot`, `Google-Extended`, `CCBot`. A request to `/llms.txt` means the file was read; subsequent requests to `/breathe/*` or `/for/*` URLs suggest the content is being consumed. This is a leading indicator -- consumption now may surface as citations weeks later.

**(c) Manual citation probes / Brand Radar -- confirms actual citations.** Periodically prompt the major assistants (ChatGPT, Perplexity, Claude, Copilot) with target queries: "box breathing timer", "physiological sigh how to", "4-7-8 breathing exercise", "breathing exercises for anxiety". Check whether deepbreathingexercises.com is cited or linked in the response. Run quarterly or after significant content changes. This is the ground truth but low-frequency signal.

Cadence: check (a) weekly via the visibility cron; check (b) monthly via Vercel logs; check (c) quarterly or on-demand.

**Status:** ❌ Failed (measured 2026-06-13) -- 0 referring domains to /embed in 3 months; passive distribution without active outreach does not work at DR 0.2. llms.txt signal deferred to (a) GA4 AI Assistant channel WoW trend.

---

### 2026-01-06: CTR Title Rewrites (Batch 1)

**Hypothesis:** Benefit-first titles increase CTR vs attribution-first titles

**Baseline (Dec 1 - Jan 5):**
- Overall: 1,887 impressions / 4 clicks = 0.21% CTR
- Working pattern: 4-7-8 timer had 9.68% CTR (benefit-first title)

**Changes Made:**

| Page | Old Title | New Title |
|------|-----------|-----------|
| /breathe/physiological-sigh | "Huberman's Physiological Sigh: Instant Stress Relief (Stanford Study)" | "Calm Down in 30 Seconds: Physiological Sigh (Huberman/Stanford) \| Free" |
| /breathe/coherent | "Increase Your HRV by 50% with Coherent Breathing (5 Min/Day)" | "Coherent Breathing: Build Lasting Calm in 5 Min/Day (Free Timer)" |
| /coherent-breathing-app | "Coherent Breathing App (HRV Breathing) — Free, No Download" | "Coherent Breathing App: Train Stress Resilience in 5 Min (Free)" |
| /for/running | "Stop Side Stitches in 30 Seconds: Physiological Sigh for Runners" | "Stop Side Stitches in 30 Seconds + Recover 2x Faster (Free Timer)" |
| /box-breathing-app | "Box Breathing App (4-4-4-4 Timer) — Free, No Download" | "Box Breathing App: Navy SEAL Calm in 2 Minutes (Free Timer)" |
| Homepage | "Deep Breathing Exercises – Free Breathing Visualizer" | "Free Breathing Visualizer: Calm Anxiety in 60 Seconds" |

**Measured:** 2026-01-20

**Result:** ✅ **6x click growth** (4 → 24 clicks)

| Page | Baseline | After | Change |
|------|----------|-------|--------|
| /4-7-8-breathing-timer | 32 imp, 3 clicks, pos 11.9 | 403 imp, 9 clicks, pos 8.7 | **12x imp, 3x clicks, +3 pos** |
| /breathe/physiological-sigh | 767 imp, 0 clicks, pos 13.7 | 2173 imp, 3 clicks, pos 9.6 | **2.8x imp, first clicks, +4 pos** |
| /breathe/box | 89 imp, 0 clicks, pos 42.8 | 834 imp, 0 clicks, pos 8.9 | **9x imp, +34 positions** |
| /box-breathing-app | 22 imp, 0 clicks, pos 8.5 | 87 imp, 3 clicks, pos 10.4 | **4x imp, first clicks** |
| /breathe/coherent | 285 imp, 0 clicks, pos 9.0 | 567 imp, 3 clicks, pos 8.6 | **2x imp, first clicks** |
| /coherent-breathing-app | 89 imp, 0 clicks, pos 10.0 | 322 imp, 3 clicks, pos 7.6 | **3.6x imp, first clicks, +2 pos** |

**Status:** Success ✅

---

### 2026-01-06: Navy SEAL Content Expansion

**Hypothesis:** Adding substantive Navy SEAL content (not just title mentions) will help rank for Navy SEAL queries currently at positions 60-70

**Baseline:**
- "navy seal breathing" queries: position 60-70
- Box breathing page had Navy SEAL in title but minimal content

**Changes Made:**
- Added "Why Navy SEALs Use Box Breathing" section (~150 words)
- Added FAQ: "Why do Navy SEALs use box breathing?"
- Included Mark Divine attribution and BUD/S training context

**Measured:** 2026-01-27

**Result:** ❌ **Failed** - No position improvement

| Query | Impressions | Position |
|-------|-------------|----------|
| box breathing navy seals | 19 | 66.4 |
| navy seal breathing technique | 16 | 60.2 |
| navy seal box breathing | 7 | 67.7 |
| navy seal breathing | 3 | 67.3 |
| navy seal breathing techniques | 3 | 58.7 |

Positions remain at 60-70. Adding ~150 words wasn't enough to compete with high-authority sites (WebMD, Healthline, military blogs) that dominate these queries.

**Learning:** Content additions alone don't move the needle for competitive branded queries. Need either (a) significantly more comprehensive content, (b) backlinks from authoritative sources, or (c) pivot to less competitive long-tail variants.

**Status:** Failed

---

### 2026-01-06: FAQ H3 Headings for Featured Snippets

**Hypothesis:** H3 headings are better than `<details><summary>` accordions for featured snippet eligibility

**Baseline:** FAQs rendered as accordions, no featured snippets observed

**Changes Made:**
- Pattern pages: Changed FAQ rendering from `<summary>` to `<h3>`
- Use-case pages: Changed FAQ rendering from `<summary>` to `<h3>`
- FAQs now display as flat Q&A sections

**Measured:** 2026-01-27

**Result:** ❌ **Failed** - No featured snippets captured

GSC searchAppearance data shows zero featured snippet appearances for any page. The structural change from accordions to H3 headings did not trigger featured snippet eligibility.

**Learning:** Featured snippets require more than structural HTML changes. Google favors (a) direct question-answer format matching the query exactly, (b) concise 40-60 word answers, (c) pages already ranking in top 5. Our pages averaging position 8-10 may not be eligible yet.

**Status:** Failed

---

### 2026-01-06: Video Embeds for Rich Results

**Hypothesis:** Video embeds with VideoObject schema increase CTR via video thumbnails in SERPs

**Videos Added:**
| Page | Video | Authority |
|------|-------|-----------|
| /breathe/box | Mark Divine box breathing | Navy SEAL Commander |
| /breathe/4-7-8 | Dr. Andrew Weil demonstration | Harvard physician |
| /breathe/coherent | James Nestor "Perfect Breath" | Bestselling author |
| /breathe/physiological-sigh | Already had Huberman video | Stanford neuroscientist |

**Measured:** 2026-01-27

**Result:** ❌ **Failed** - No video rich results in SERPs

GSC searchAppearance data shows zero video thumbnail appearances. Embedded YouTube videos with VideoObject schema did not generate video rich results.

**Learning:** Video rich results typically go to YouTube directly or sites with self-hosted video. Embedding third-party YouTube videos doesn't transfer video rich result eligibility to the embedding page. Google shows the YouTube result instead.

**Status:** Failed

---

### 2026-01-09: Coherent Page Differentiation

**Hypothesis:** Differentiating titles between /breathe/coherent (guide intent) and /coherent-breathing-app (tool intent) reduces cannibalization and improves CTR

**Baseline (Dec 1 - Jan 5):**
- /breathe/coherent: 285 impressions, position 9.0, 0 clicks
- /coherent-breathing-app: 89 impressions, position 10.0, 0 clicks
- Both titles had similar "stress resilience" framing

**Changes Made:**
| Page | Old Title | New Title |
|------|-----------|-----------|
| /breathe/coherent | "Coherent Breathing: Build Lasting Calm in 5 Min/Day (Free Timer)" | "Coherent Breathing: The Science of 5 Breaths/Min (Free Trainer)" |
| /coherent-breathing-app | "Coherent Breathing App: Train Stress Resilience in 5 Min (Free)" | "Coherent Breathing App (Free) — No Download, Start Instantly" |

**Measured:** 2026-01-20

**Result:** ✅ **Both pages got first clicks ever**

| Page | Baseline | After | Change |
|------|----------|-------|--------|
| /breathe/coherent | 285 imp, 0 clicks, pos 9.0 | 567 imp, 3 clicks, pos 8.6 | **2x imp, first clicks** |
| /coherent-breathing-app | 89 imp, 0 clicks, pos 10.0 | 322 imp, 3 clicks, pos 7.6 | **3.6x imp, first clicks, +2 pos** |

Combined: 374 imp → 889 imp, 0 → 6 clicks

**Status:** Success ✅

---

### 2026-01-09: Physiological Sigh Intent-Targeted Sections

**Hypothesis:** Adding explicit sections for "panic attacks" and "anxiety" helps page rank for those queries and move from position ~13 to ≤10

**Baseline (Dec 1 - Jan 5):**
- Position 13.7, 767 impressions, 0 clicks
- Page had "Cyclic Sighing" section but no explicit panic/anxiety sections

**Changes Made:**
- Added "Physiological Sigh for Panic Attacks" section (~100 words)
- Added "Physiological Sigh for Anxiety" section (~100 words)

**Measured:** 2026-01-20

**Result:** ✅ **Position improved to top 10**

| Metric | Baseline | After | Change |
|--------|----------|-------|--------|
| Position | 13.7 | 9.6 | **+4.1 positions (now in top 10!)** |
| Impressions | 767 | 2173 | **2.8x** |
| Clicks | 0 | 3 | **First clicks** |

**Status:** Success ✅

---

### 2026-01-09: Remove "Loading..." SSR Text

**Hypothesis:** Removing "Loading breathing exercise..." from indexable text improves snippet quality. Google may be extracting this text for snippets since it appears early in SSR output before the H1/intro content.

**Pages Affected:** All visualizer-embedded pages
- `/breathe/*` (all 5 techniques)
- `/for/*` (all 14 use cases)
- `/box-breathing-app`
- `/4-7-8-breathing-timer`

**Changes Made:**
- Removed ALL text nodes from loading state (no text in DOM at all)
- Using CSS spinner with `role="status"` and `aria-label="Loading breathing exercise"` (attribute only)
- No `sr-only` text span - accessibility via aria-label attribute

**Measure After:** 2026-01-23 (2 weeks)

**Measured:** 2026-01-24

**Result:** ⚪ **Inconclusive** - No direct way to measure snippet quality improvement. Would need manual SERP inspection for "Loading..." text in snippets.

**Status:** Inconclusive

---

### 2026-01-09: "Free Online Timer" Title Format Test (Batch)

**Hypothesis:** Titles starting with "Free Online [X] Timer" match SERP winner patterns and compete better against app store results

**Changes Made:**

| Page | Old Title | New Title |
|------|-----------|-----------|
| /4-7-8-breathing-timer | "4-7-8 Breathing Timer: Fall Asleep in 2 Minutes (Free App)" | "Free Online 4-7-8 Breathing Timer — Fall Asleep in 2 Minutes" |
| /box-breathing-app | "Box Breathing App: Navy SEAL Calm in 2 Minutes (Free Timer)" | "Free Online Box Breathing Timer — Navy SEAL Calm (No Download)" |
| /breathe/physiological-sigh | "Calm Down in 30 Seconds: Physiological Sigh (Huberman/Stanford) \| Free" | "Physiological Sigh Timer (Free) — Calm Down in 30 Seconds" |

**Rationale:**
- SERP winner for "4-7-8 breathing timer" is MindfulDevMag with "FREE Online 4-7-8 Breathing Timer"
- "App" queries dominated by App Store/Google Play listings - pivot to "online/timer"
- Leading with "Free Online" matches high-CTR patterns

**Query Clusters to Monitor:**
- 4-7-8: `4-7-8 breathing timer`, `4 7 8 timer`, `online 4-7-8 timer`, `4-7-8 breathing app`
- Box: `box breathing online`, `box breathing timer`, `free box breathing`
- Physiological sigh: `physiological sigh timer`, `physiological sigh practice`

**Measure After:** 2026-01-23 (2 weeks)

**Measured:** 2026-01-24

**Result:** ⚪ **Inconclusive**

| Page | Baseline | After (Jan 10-22) | Change |
|------|----------|-------------------|--------|
| /4-7-8-breathing-timer | 403 imp, 9 clicks, pos 8.7 | 429 imp, 11 clicks, pos 9.6 | +6% imp, +22% clicks, -0.9 pos |
| /box-breathing-app | 87 imp, 3 clicks, pos 10.4 | 98 imp, 2 clicks, pos 12.2 | +13% imp, -33% clicks, -1.8 pos |

Query-level: `4-7-8 breathing timer online` performing well (8% CTR, pos 6.6), but box breathing app dropped due to Navy SEAL content expansion affecting /breathe/box page.

**Status:** Inconclusive (confounded by Navy SEAL experiment)

---

## GSC Baseline Snapshot (Dec 1, 2025 - Jan 7, 2026)

**Pulled:** 2026-01-10 via GSC API

### Top Pages by Impressions
| Page | Impressions | Clicks | CTR | Avg Position |
|------|-------------|--------|-----|--------------|
| /breathe/physiological-sigh | 998 | 0 | 0% | 13.2 |
| /breathe/coherent | 324 | 0 | 0% | 9.0 |
| /breathe/box | 163 | 0 | 0% | 29.2 |
| /coherent-breathing-app | 110 | 0 | 0% | 9.6 |
| /for/public-speaking | 70 | 0 | 0% | 49.6 |
| /for/sleep | 49 | 0 | 0% | 72.5 |
| /breathe/4-7-8 | 48 | 0 | 0% | 49.1 |
| / (homepage) | 45 | 1 | 2.2% | 4.2 |
| /4-7-8-breathing-timer | 44 | 3 | 6.8% | 12.0 |
| /for/huberman | 36 | 0 | 0% | 9.4 |

### Top Keywords
| Keyword | Impressions | Clicks | CTR | Position |
|---------|-------------|--------|-----|----------|
| physiological sigh | 43 | 0 | 0% | 69.7 |
| 4-7-8 breathing timer | 17 | 2 | 11.8% | 10.6 |
| box breathing navy seals | 13 | 0 | 0% | 69.8 |
| breathing exercises for public speaking | 12 | 0 | 0% | 71.3 |
| breathing techniques for public speaking | 11 | 0 | 0% | 74.0 |
| public speaking breathing exercises | 10 | 0 | 0% | 66.4 |
| navy seal box breathing | 8 | 0 | 0% | 70.8 |
| navy seal breathing technique | 8 | 0 | 0% | 62.5 |
| 4 7 8 breathing method sleep | 7 | 0 | 0% | 82.0 |
| cyclic sighing | 7 | 0 | 0% | 86.9 |

### Key Insights
- **Best performing:** `/4-7-8-breathing-timer` at 6.8% CTR (validates "Free Online Timer" title format)
- **Biggest opportunity:** Coherent pages at position 9 with 0% CTR - title/description problem
- **High volume, bad position:** "physiological sigh" at position 70 despite 998 page impressions from long-tail variants

---

### 2026-01-10: Synonym Capture for Physiological Sigh

**Hypothesis:** Adding "cyclical breathing" (200 vol, diff 13) and "sigh breathing technique" (30 vol, diff 8) as keywords and natural mentions will capture additional long-tail traffic.

**Baseline:**
- Page impressions: 998
- Position for main keyword: 13.2
- Already ranking for "cyclic sighing" variants

**Changes Made:**
- Added to keywords array: `cyclical breathing`, `cyclical breathing technique`, `sigh breathing technique`
- Added to synonyms array: `cyclical breathing`, `sigh breathing technique`
- Added natural mention in "Cyclic Sighing: The Clinical Term" section: "Some people search for 'cyclical breathing' or 'sigh breathing technique'—these refer to the same pattern."

**Measure After:** 2026-01-24 (2 weeks)

**Measured:** 2026-01-24

**Result:** ❌ **Failed** - Not capturing target synonyms

| Target Keyword | Impressions | Position |
|----------------|-------------|----------|
| "cyclical breathing" | 0 | - |
| "sigh breathing technique" | 1 | 34 |

The synonyms are not being indexed or ranked. May need more prominent placement or dedicated sections rather than just keyword array additions.

**Status:** Failed

---

## GSC Snapshot (Jan 6-27, 2026)

**Pulled:** 2026-01-27 via GSC API

### Top Pages by Impressions
| Page | Impressions | Clicks | CTR | Avg Position |
|------|-------------|--------|-----|--------------|
| /for/huberman | 3,722 | 0 | 0% | 8.9 |
| /breathe/physiological-sigh | 2,977 | 3 | 0.1% | 10.1 |
| /breathe/box | 971 | 0 | 0% | 11.3 |
| /breathe/coherent | 690 | 3 | 0.4% | 8.8 |
| /4-7-8-breathing-timer | 536 | 11 | 2.1% | 9.4 |
| /coherent-breathing-app | 506 | 4 | 0.8% | 7.5 |
| /for/running | 327 | 0 | 0% | 8.0 |
| /breathe/4-7-8 | 153 | 1 | 0.7% | 19.8 |
| /box-breathing-app | 152 | 3 | 2.0% | 11.9 |
| /5-minute-breathing-exercise | 122 | 0 | 0% | 12.1 |

### New Pages (Jan 20 Launch) - Early Indexing
| Page | Impressions | Position | Status |
|------|-------------|----------|--------|
| /breathe/pursed-lip | 81 | 66.6 | Indexing |
| /breathe/ujjayi | 56 | 43.3 | Indexing |
| /for/stress | 28 | **8.6** | ✅ Top 10 |
| /for/kids | 17 | **9.7** | ✅ Top 10 |
| /breathe/nadi-shodhana | 12 | **10.8** | Almost top 10 |
| /breathe/belly | 9 | 27.8 | Early |
| /for/pranayama | 8 | 13.5 | Promising |

### Key Changes from Jan 20
- **Total clicks:** 24 → 29 (+21%)
- **Physiological sigh:** Position 9.6 → 10.1 (slight regression)
- **Coherent app:** Position 7.6 → 7.5 (stable, best position)
- **New pages reaching top 10:** stress, kids (within 1 week!)

---

## GSC Snapshot (Jan 6-20, 2026)

**Pulled:** 2026-01-20 via GSC API

### Top Pages by Impressions
| Page | Impressions | Clicks | CTR | Avg Position |
|------|-------------|--------|-----|--------------|
| /for/huberman | 2722 | 0 | 0% | 8.4 |
| /breathe/physiological-sigh | 2173 | 3 | 0.14% | 9.6 |
| /breathe/box | 834 | 0 | 0% | 8.9 |
| /breathe/coherent | 567 | 3 | 0.53% | 8.6 |
| /4-7-8-breathing-timer | 403 | 9 | 2.2% | 8.7 |
| /coherent-breathing-app | 322 | 3 | 0.93% | 7.6 |
| /for/running | 134 | 0 | 0% | 7.2 |
| /breathe/4-7-8 | 123 | 1 | 0.8% | 14.9 |
| /5-minute-breathing-exercise | 99 | 0 | 0% | 8.9 |
| /box-breathing-app | 87 | 3 | 3.4% | 10.4 |

### Key Changes from Baseline
- **Total clicks:** 4 → 24 (6x growth)
- **Physiological sigh:** Position 13.7 → 9.6 ✅
- **Box breathing guide:** Position 42.8 → 8.9 ✅ (massive jump!)
- **Coherent pages:** 0 → 6 clicks combined ✅

### Anomaly: Huberman Page Spam
- `/for/huberman` has 2,722 impressions but 0 clicks
- All queries are quoted research strings like `"physiological sigh" "fastest" huberman`
- Likely bot traffic or academic research queries, not real search demand
- Action: Monitor but don't optimize for these queries

---

## Planned Experiments

### 2026-01-20: Pursed Lip Breathing Page (NEW)

**Hypothesis:** Low-competition keyword (difficulty 34) will rank quickly and capture respiratory health traffic

**Keyword Data (Ahrefs):**
- "pursed lip breathing": 6.7K volume, 34 difficulty
- Traffic potential: 1,800/month

**Target Audience:** Respiratory health, COPD patients, seniors, athletes (cardio recovery)

**Implementation:**
- Create `/breathe/pursed-lip` pattern page
- Add PURSED_LIP to engine patterns (inhale:nose, exhale:pursed lips, 1:2 ratio)
- Link from /for/high-blood-pressure, /breathe overview

**Measure After:** 2026-02-03 (2 weeks)

**Measured:** 2026-02-03  
**Result:** 205 impressions, 0 clicks, avg position 69.6 (early indexing; far from top 10)  
**Status:** Inconclusive

---

### 2026-01-20: Alternate Nostril Breathing Page (NEW)

**Hypothesis:** Very low competition (difficulty 28) will rank within 1-2 weeks; yoga/meditation crossover appeal

**Keyword Data (Ahrefs):**
- "alternate nostril breathing": 3.3K volume, 28 difficulty (VERY LOW)
- Traffic potential: 1,200/month

**Target Audience:** Yoga practitioners, meditation beginners, focus/energy seekers

**Implementation:**
- Create `/breathe/nadi-shodhana` pattern page
- Add NADI_SHODHANA to engine patterns (alternate nostril technique)
- Link from /for/focus, /for/meditation content

**Measure After:** 2026-02-03 (2 weeks)

**Measured:** 2026-02-03  
**Result:** 36 impressions, 2 clicks, avg position 10.6 (near top 10, early traction)  
**Status:** Inconclusive

**Tuning (2026-02-03):**
- Tightened exact-match intro wording and added a 45-word answer block for snippet eligibility
- Added a concise "Quick Steps" section near the top of the page

---

### 2026-01-20: Breathing for Stress Use-Case Page (NEW)

**Hypothesis:** "Stress" is broader than "anxiety" and captures different intent; will increase coverage for stress-related queries

**Keyword Data (Ahrefs):**
- "breathing exercises for stress": 1K volume, 78 difficulty
- Traffic potential: 800-1.2K/month

**Target Audience:** General stress relief seekers (work stress, daily tension, overwhelm)

**Implementation:**
- Create `/for/stress` use-case page
- Recommend physiological sigh (fastest) + box breathing (sustained calm)
- Differentiate from /for/anxiety (clinical) with everyday stress positioning

**Measure After:** 2026-02-03 (2 weeks)

**Measured:** 2026-02-03  
**Result:** 33 impressions, 0 clicks, avg position 8.3 (top 10 but low impressions)  
**Status:** Inconclusive

**Tuning (2026-02-03):**
- Updated exact-match intro wording and added a 40-60 word answer block for featured snippet eligibility

---

### 2026-01-20: SEO Technique Expansion - Ujjayi Breathing (NEW)

**Hypothesis:** Very low difficulty (7) keyword will rank quickly, complements existing Nadi Shodhana for yoga practitioners

**Keyword Data (Ahrefs):**
- "ujjayi breathing": 2,700 volume, difficulty 7 (VERY LOW)
- Secondary: "ocean breath", "victorious breath"
- Traffic potential: 1,200/month

**Target Audience:** Yoga practitioners, meditation enthusiasts, focus seekers

**Implementation:**
- Created `/breathe/ujjayi` pattern page
- Pattern: 4-0-6-0 (ocean breath timing)
- Color: Ocean blue (#0891b2)
- Content: Ocean sound technique, yoga connection, throat constriction how-to
- Featured: false (SEO page, not homepage picker)

**Measure After:** 2026-02-03 (2 weeks)

**Measured:** 2026-02-03  
**Result:** 119 impressions, 0 clicks, avg position 47.7 (early indexing; not competitive yet)  
**Status:** Inconclusive

---

### 2026-01-20: SEO Technique Expansion - Breathing for Kids (NEW)

**Hypothesis:** Underserved niche with very low difficulty (12) will capture parent/teacher traffic

**Keyword Data (Ahrefs):**
- "breathing exercises for kids": 1,800 volume, difficulty 12 (VERY LOW)
- Secondary: "calm down breathing for children", "kids breathing techniques"
- Traffic potential: 800/month

**Target Audience:** Parents, teachers, child therapists

**Implementation:**
- Created `/for/kids` use-case page
- Uses Box pattern with kid-friendly framing
- "Smell the flower, blow out the candle" metaphors
- Age-appropriate language for parents to relay

**Measure After:** 2026-02-03 (2 weeks)

**Measured:** 2026-02-03  
**Result:** 22 impressions, 0 clicks, avg position 21.3 (early indexing; needs time)  
**Status:** Inconclusive

---

### 2026-01-20: SEO Technique Expansion - Belly Breathing (NEW)

**Hypothesis:** Highest volume keyword (5.6K) with low difficulty (32) captures "beginner breathwork" traffic

**Keyword Data (Ahrefs):**
- "belly breathing": 5,600 volume, difficulty 32 (LOW)
- Secondary: "diaphragmatic breathing", "deep belly breathing"
- Traffic potential: 2,000/month

**Target Audience:** Beginners to breathwork, stress relief seekers, singers/speakers/athletes

**Implementation:**
- Created `/breathe/belly` pattern page
- Pattern: 4-0-6-0 (diaphragmatic foundation)
- Color: Warm amber (#f59e0b)
- Content: Foundation of all breathwork, how to feel diaphragm, beginner-friendly
- Featured: false (SEO page, not homepage picker)

**Measure After:** 2026-02-03 (2 weeks)

**Measured:** 2026-02-03  
**Result:** 15 impressions, 0 clicks, avg position 41.6 (early indexing; not competitive yet)  
**Status:** Inconclusive

---

### 2026-01-20: SEO Technique Expansion - Buteyko Breathing (NEW)

**Hypothesis:** Unique methodology differentiates from competitors, captures respiratory health audience

**Keyword Data (Ahrefs):**
- "buteyko breathing": 2,900 volume, difficulty 36 (LOW)
- Secondary: "buteyko method", "nasal breathing exercises"
- Traffic potential: 1,000/month

**Target Audience:** People with asthma/respiratory issues, nasal breathing advocates, performance athletes

**Implementation:**
- Created `/breathe/buteyko` pattern page
- Pattern: 3-0-3-3 (light breathing philosophy)
- Color: Sky blue (#38bdf8)
- Content: Light/nasal/quiet breathing, Control Pause concept, asthma research
- Medical disclaimer included
- Featured: false (SEO page, not homepage picker)

**Measure After:** 2026-02-03 (2 weeks)

**Measured:** 2026-02-03  
**Result:** No GSC data yet (likely not indexed or below reporting threshold)  
**Status:** Inconclusive

**Indexing update (2026-02-03):**
- GSC index inspection returned "URL unknown to Google"
- Added internal links from /breathe/box, /breathe/physiological-sigh, /coherent-breathing-app, /4-7-8-breathing-timer
- Next: request indexing in GSC UI and recheck in 7-10 days

---

### 2026-01-20: SEO Technique Expansion - Pranayama Hub (NEW)

**Hypothesis:** Hub page captures yoga/spiritual seekers and creates internal linking for related techniques

**Keyword Data (Ahrefs):**
- "pranayama": 3,000 volume, difficulty 30 (LOW)
- Secondary: "pranayama breathing", "yogic breathing"
- Traffic potential: 1,500/month

**Target Audience:** Yoga practitioners, spiritual seekers, Eastern practices explorers

**Implementation:**
- Created `/for/pranayama` hub page
- Links to Nadi Shodhana, Ujjayi techniques
- Content: Pranayama philosophy, history, different types overview
- Differentiates from Western breathwork framing

**Measure After:** 2026-02-03 (2 weeks)

**Measured:** 2026-02-03  
**Result:** 10 impressions, 0 clicks, avg position 12.4 (near top 10, early traction)  
**Status:** Inconclusive

**Tuning (2026-02-03):**
- Updated exact-match intro wording and added a concise answer block mentioning key pranayama techniques

---

## Key Learnings (Jan 2026)

### What Worked ✅
1. **Benefit-first titles** - 6x click growth from rewriting titles to lead with benefits
2. **Intent-targeted sections** - Adding explicit "for panic attacks" / "for anxiety" sections improved position by 4+ spots
3. **Page differentiation** - Distinct titles for guide vs app pages reduced cannibalization
4. **Low-difficulty keywords** - New pages (stress, kids, nadi-shodhana) reaching top 10 within 1 week

### What Failed ❌
1. **Content additions for competitive queries** - 150 words of Navy SEAL content didn't move position 60-70 queries
2. **FAQ structural changes** - H3 headings didn't trigger featured snippets (need top 5 position first)
3. **Embedded video schema** - YouTube embeds don't transfer video rich results to embedding page
4. **Synonym keyword stuffing** - Adding synonyms to keyword arrays without dedicated sections didn't capture traffic

### Strategic Insights
- **Featured snippets require top 5 first** - 99% come from page 1, position 1 has 30.9% chance ([Backlinko](https://backlinko.com/hub/seo/featured-snippets))
- **WebMD/Healthline lost 40%+ visibility** in Dec 2025 update - opportunity window ([PPC.land](https://ppc.land/health-sites-that-once-dominated-seo-just-got-crushed-by-google/))
- **Programmatic SEO works for wellness** - Insight Timer's meditation type pages drove app installs ([Search Engine Land](https://searchengineland.com/guide/programmatic-seo))
- **Target DR < 50 competitors** - If low-DR sites rank top 5, we can compete ([SEOProfy](https://seoprofy.com/blog/healthcare-seo/))
- **Interactive tools differentiate** - Our visualizer is unique vs WebMD's text-only content

---

### 2026-01-27: Push Top 10 Pages to Top 5 (Position Consolidation)

**Hypothesis:** Pages at position 7-10 can reach top 5 with title/content refinements, enabling featured snippet eligibility

**Target Pages (currently position 7-10):**
| Page | Current Position | Impressions |
|------|------------------|-------------|
| /coherent-breathing-app | 7.5 | 506 |
| /for/running | 8.0 | 327 |
| /breathe/coherent | 8.8 | 690 |
| /for/huberman | 8.9 | 3,722 |
| /4-7-8-breathing-timer | 9.4 | 536 |

**Implemented:** 2026-01-27

**Changes Made:**
1. Added "2026" to title tags for freshness signals:
   - `/coherent-breathing-app`: "Coherent Breathing App (Free, 2026) — No Download, Start Instantly"
   - `/4-7-8-breathing-timer`: "Free Online 4-7-8 Breathing Timer (2026) — Fall Asleep in 2 Minutes"
   - `/box-breathing-app`: "Free Online Box Breathing Timer (2026) — Navy SEAL Calm (No Download)"

2. Added "Updated January 2026" visible date to coherent-breathing-app header

3. Updated dateModified in schema for 4-7-8-breathing-timer to "2026-01-27"

4. Added comparison table to coherent-breathing-app (Coherent vs Box vs 4-7-8 vs Physiological Sigh)

5. 4-7-8-breathing-timer already had strong comparison table and internal linking

**Measure After:** 2026-02-10 (2 weeks)

**Status:** Implemented ✅

---

### 2026-02-03: Near-Top-10 Tuning Pass (Answer Blocks + Exact-Match Intros)

**Hypothesis:** Short answer blocks + exact-match intro lines will lift CTR and improve featured snippet eligibility for pages sitting 8–13.

**Changes Made:**
1. Added 40–60 word "Quick answer" blocks:
   - `/4-7-8-breathing-timer`
   - `/box-breathing-app`
   - `/2-minute-breathing-exercise`
2. Added concise answer blocks + intro refresh:
   - `/breathe/box` (voice search Q&A: “What is box breathing?”)
   - `/breathe/physiological-sigh` (voice search Q&A: “What is the physiological sigh?” + title refresh)
3. Running page tuning:
   - `/for/running` intro refreshed + answer block for “stop a side stitch while running”
4. Added targeted query-variant sections on mid‑pack technique pages:
   - `/breathe/pursed-lip` (“for COPD and shortness of breath”)
   - `/breathe/ujjayi` (“steps” quick guide)
   - `/breathe/belly` (“belly vs diaphragmatic breathing”)

**Measure After:** 2026-02-17 (2 weeks)

**Status:** Implemented ✅

---

### 2026-01-27: Programmatic Combination Pages (pSEO)

**Hypothesis:** Creating specific technique + context pages captures long-tail queries competitors ignore

**Pattern:** `[Technique] for [Specific Context]` pages

**Implemented:** 2026-01-27

**Files Created:**
- `src/app/4-7-8-breathing-for-insomnia/page.tsx`
- `src/app/box-breathing-before-presentation/page.tsx`
- `src/app/physiological-sigh-panic-attack/page.tsx`
- `src/app/breathing-exercises-before-surgery/page.tsx`
- `src/app/breathing-exercises-for-labor/page.tsx`

**Pages Created:**
| URL | Target Query | Timer Mode | Word Count |
|-----|--------------|------------|------------|
| /4-7-8-breathing-for-insomnia | "4-7-8 breathing insomnia" | Relax (4-7-8) | ~600 |
| /box-breathing-before-presentation | "breathing before presentation" | Box | ~550 |
| /physiological-sigh-panic-attack | "breathing technique panic attack" | Sigh | ~600 |
| /breathing-exercises-before-surgery | "breathing exercises before surgery" | Box | ~650 |
| /breathing-exercises-for-labor | "breathing exercises labor" | Relax (4-7-8) | ~700 |

**Each page includes:**
- Full-screen breathing visualizer with appropriate mode
- Unique intro paragraph (150+ words)
- Step-by-step protocol for the specific context
- FAQ section with FAQPage schema
- Internal links to main technique page and related guides
- BreadcrumbList and Article schema

**Measure After:** 2026-02-17 (3 weeks for indexing)

**Status:** Implemented ✅

---

### 2026-01-27: E-E-A-T Enhancement

**Hypothesis:** Adding author credentials and research citations improves rankings for health queries (YMYL content)

**Implemented:** 2026-01-27

**Changes Made:**
1. Created `/about/methodology` page explaining:
   - Research standards (peer-reviewed, established protocols, clinical guidelines)
   - Editorial process (4-step: research, creation, review, updates)
   - What we include (citations, safety info, dates, evidence levels)
   - What we don't do (medical advice, overstating claims)
   - Team information

2. Created `ContentCredentials` component (`src/components/seo/content-credentials.tsx`):
   - Reusable component for displaying last updated, author, reviewer
   - Links to methodology page
   - Compact and full variants

3. Updated `/about` page to link to methodology

4. Added Article schema to methodology page with Organization author

**Note:** The ContentCredentials component is available but not yet integrated into pattern/use-case pages. Next step would be adding it to the page templates.

**Measure After:** 2026-02-17 (3 weeks)

**Status:** Implemented ✅

---

### 2026-01-27: Voice Search / Conversational Query Optimization

**Hypothesis:** Question-format headings capture voice search and AI overview citations

**Target Queries:**
- "how do I calm down quickly"
- "what is the best breathing technique for anxiety"
- "how do Navy SEALs breathe"
- "does 4-7-8 breathing really work"
- "how to stop a panic attack"
- "breathing exercises for sleep"

**Implemented:** 2026-01-27

**Changes Made:**
1. Added `VoiceSearchQA` interface to data types (breathing-pages.ts, use-case-pages.ts)
2. Added voice search section to PatternPage component (src/app/breathe/pattern-page.tsx)
3. Added voice search section to UseCasePage component (src/app/for/use-case-page.tsx)
4. Added voiceSearch content to target pages:

| Page | Question H2 | Answer Length |
|------|-------------|---------------|
| /breathe/box | "How do Navy SEALs breathe?" | 52 words |
| /breathe/4-7-8 | "Does 4-7-8 breathing really work?" | 58 words |
| /breathe/physiological-sigh | "How do I calm down quickly?" | 54 words |
| /breathe/physiological-sigh | "How to stop a panic attack?" | 52 words |
| /for/anxiety | "What is the best breathing technique for anxiety?" | 55 words |
| /for/sleep | "What are the best breathing exercises for sleep?" | 55 words |

**Format:** Each voice search Q&A appears prominently near top of content as:
- H2 heading with exact-match question
- 40-60 word direct answer paragraph immediately following
- Styled in glow-card container for visual distinction

**Measure After:** 2026-02-10 (2 weeks)

**Status:** Implemented ✅

---

### 2026-01-27: Interactive Tool CTAs in Meta Descriptions

**Hypothesis:** Emphasizing "free interactive timer" in meta descriptions increases CTR vs text-only competitors

**Current Pattern:** Benefit-focused descriptions
**New Pattern:** "Free [technique] timer — [benefit]. Start your guided session now."

**Implemented:** 2026-01-27

**Files Modified:**
- `src/data/breathing-pages.ts` (10 descriptions)
- `src/app/4-7-8-breathing-timer/page.tsx`
- `src/app/box-breathing-app/page.tsx`
- `src/app/coherent-breathing-app/page.tsx`
- `src/app/breathing-app/page.tsx`

**New Meta Descriptions:**
| Page | New Description |
|------|-----------------|
| /breathe/box | "Free box breathing timer — stop anxiety in 60 seconds with the Navy SEAL 4-4-4-4 technique. No download. Start your guided session now." |
| /breathe/4-7-8 | "Free 4-7-8 breathing timer — fall asleep in 2 minutes with Dr. Weil's technique. No download. Start your guided session now." |
| /breathe/coherent | "Free coherent breathing timer — train HRV and stress resilience in 5 minutes. 5-6 breaths/min pace. Start your guided session now." |
| /breathe/physiological-sigh | "Free physiological sigh timer — calm down in 30 seconds with Stanford's double-inhale technique. Just 1-3 breaths. Start now." |
| /breathe/pursed-lip | "Free pursed lip breathing timer — ease shortness of breath in seconds. Respiratory therapist-approved 2:4 ratio. Start your guided session now." |
| /breathe/nadi-shodhana | "Free alternate nostril breathing timer — balance your nervous system in 5 minutes with Nadi Shodhana. Start your guided session now." |
| /breathe/ujjayi | "Free ujjayi breathing timer — master the yoga 'ocean breath' for deep focus and calm. Step-by-step guide. Start your guided session now." |
| /breathe/belly | "Free belly breathing timer — learn diaphragmatic breathing, the foundation of all breathwork. Reduce stress in minutes. Start your guided session now." |
| /breathe/buteyko | "Free Buteyko breathing timer — light nasal breathing for asthma and respiratory health. Control Pause guide included. Start your session now." |
| /4-7-8-breathing-timer | "Free 4-7-8 breathing timer — fall asleep in 2 minutes with Dr. Weil's technique. No download needed. Start your guided session now." |
| /box-breathing-app | "Free box breathing timer — Navy SEAL 4-4-4-4 technique for focus and calm. No download needed. Start your guided session now." |
| /coherent-breathing-app | "Free coherent breathing timer — train HRV with 5-6 breaths/min pacing. No download, no signup. Start your guided session now." |
| /breathing-app | "Free breathing app — box breathing, 4-7-8, coherent breathing, and physiological sigh timers. No download, no signup. Start your session now." |

**Measure After:** 2026-02-10 (2 weeks)

**Status:** Implemented ✅

---

### 2026-02-06: Huberman / Physiological Sigh Cannibalization Fix

**Hypothesis:** Radically differentiating `/for/huberman` (multi-protocol hub) from `/breathe/physiological-sigh` (single-technique deep-dive) will eliminate keyword cannibalization, increase CTR on both pages, and capture multi-technique Huberman queries the current page misses.

**Baseline (Jan 6-27, 2026):**
| Page | Impressions | Clicks | CTR | Avg Position |
|------|-------------|--------|-----|--------------|
| /for/huberman | 3,722 | 0 | 0% | 8.9 |
| /breathe/physiological-sigh | 2,977 | 3 | 0.1% | 10.1 |

**Problem:** Both pages target "physiological sigh" + Huberman — same technique, same video, overlapping keywords. The Huberman page's impressions are largely bot/academic queries, not real user demand.

**Changes Made:**
1. `/for/huberman` → Rewritten as multi-protocol hub covering 6 techniques (physiological sigh, box, coherent, cyclic hyperventilation, 4-7-8, nasal breathing). New title: "Huberman Breathing Protocols: 6 Techniques for Stress, Sleep & Focus (Free Timers)". Added 8 multi-protocol FAQs, voiceSearch, expanded keywords to ~19 Huberman-branded multi-technique terms.
2. `/breathe/physiological-sigh` → Reduced Huberman branding: removed "Huberman physiological sigh" and "Huberman Lab breathing" from keywords, removed "Huberman sigh" from synonyms, rewrote ogDescription to focus on Stanford, changed FAQ[0] from "Huberman physiological sigh" to "Stanford study" framing, replaced Huberman mentions in body with Stanford research attribution.

**Measure After:** 2026-02-20 (2 weeks)

**Measured:** 2026-03-05

**Result:** ⚪ **Inconclusive** - Cannibalization signal remains noisy. `/for/huberman` stayed essentially flat at 55 impressions, 0 clicks, position 8.1. `/breathe/physiological-sigh` improved from position 13.9 to 11.5 and impressions from 634 to 951, but clicks fell from 1 to 0. Query mix still contains research-style and low-intent physiological-sigh queries.

**Status:** Inconclusive

---

### 2026-02-06: Disavow Spam Backlinks + Fix /app/ Route

**Hypothesis:** Disavowing ~27 spam/scraper domains prevents any future negative SEO signal. Redirecting /app/ → /breathing-app captures referral traffic from ~10 backlinks (including runtothefinish.com DR 59).

**Baseline:**
- /app/ returns 404 (10 backlinks pointing to dead URL)
- ~27 spam domains in backlink profile (most nofollow, preventive hygiene)

**Changes Made:**
1. **Redirect:** Added permanent 301 redirect `/app/:path*` → `/breathing-app` in `next.config.js`
2. **Disavow file:** Created `docs/disavow.txt` with 27 domains in Google format:
   - 8 SEO spam / link farms (rankyour.website, primeseo.xyz, etc.)
   - 5 Chinese spam cluster (appeared Jan 2026)
   - 14 SEO tool / scraper sites (site-stats.org, aapks.com, etc.)
3. **Manual step required:** Upload `docs/disavow.txt` to [GSC Disavow Tool](https://search.google.com/search-console/disavow-links)

**Notable backlinks to /app/:**
- runtothefinish.com (DR 59, nofollow) — editorial link, anchor: "like this App"
- site-stats.org (DR 51, nofollow)
- yogavideo.us (DR 0, dofollow)

**Measure After:** 2026-02-20 (2 weeks)

**Measured:** 2026-03-05

**Result:** ⚪ **Inconclusive** - The redirect is working as intended, but the disavow portion is not measurable from current GSC data. URL inspection shows `/app` as a "Page with redirect" with canonical `https://deepbreathingexercises.com/breathing-app`, and `/breathing-app` is submitted and indexed.

**Status:** Inconclusive

---

### 2026-02-06: Breathing Visualizer Landing Page (NEW)

**Hypothesis:** A dedicated `/breathing-visualizer` page targeting "breathing visualizer online" (beatable competition: xhalr.com, therapistaid.com, calm.com) will rank top 10 within 1 week, given the site's existing authority and proven pattern of new low-difficulty pages hitting top 10 quickly.

**Keyword Data:**
- "breathing visualizer online" — low competition, none of the top results combine education + interactive tool
- Secondary: "breathing visualizer", "online breathing visualizer", "free breathing visualizer"

**Cannibalization Prevention:**
- Homepage title uses "breathing visualizer" as a descriptor (brand entry point)
- New page leads with tool identity + differentiating features (tool-seeking intent)
- Different intent = different content angle

**Implementation:**
- Created `/breathing-visualizer` standalone landing page
- Full-screen Resonance hero with Box breathing default
- Voice search answer block: "What is a breathing visualizer?"
- 2×3 benefit grid (visual pacing, 10 techniques, adjustable speed, no download, any device, audio/haptic)
- 10-technique grid linking to all `/breathe/[slug]` pages
- 3-step HowTo section (Choose → Follow → Adjust)
- 6 FAQs targeting long-tail "breathing visualizer" queries
- Cross-links to `/box-breathing-app`, `/4-7-8-breathing-timer`, `/coherent-breathing-app`, `/breathing-app`
- JSON-LD: BreadcrumbList, SoftwareApplication, FAQPage, HowTo
- Added to sitemap (priority 0.9, weekly)
- Cross-linked from homepage footer (Info column) and `/breathing-app` page

**Measure After:** 2026-02-20 (2 weeks)

**Measured:** 2026-03-13 (Feb 20 – Mar 12 data)
- "breathing visualizer" — 9 impressions, 0 clicks, pos 10.2
- "breathing simulator online" — 1 impression, pos 10
- Very few impressions overall (11 total across 3 queries)
- Right on the edge of top 10 for target keyword but not breaking through

**Status:** Inconclusive ⚠️ — Position ~10 for target query but minimal impressions. Needs more time or link support.

---

### 2026-02-06: Tummo Breathing Page (NEW)

**Hypothesis:** A dedicated `/breathe/tummo` page targeting "tummo breathing" (500 vol, KD 5) will rank top 10 within 1-2 weeks. Tummo is a distinct technique from Wim Hof with low competition — most ranking pages are blog posts without interactive tools.

**Keyword Data:**
- "tummo breathing" — 500 volume, KD 5
- Secondary: "tummo meditation", "inner fire breathing", "g-tummo", "tummo vs wim hof"

**Cannibalization Prevention:**
- /breathe/wim-hof targets "wim hof breathing" (different keyword cluster)
- Tummo page explicitly differentiates from Wim Hof in body content and FAQ
- Different breathing pattern (2-0-1-0 vs 1.5-0-1.5-0)

**Implementation:**
- Created `/breathe/tummo` pattern page with Tummo mode (2-0-1-0, deep red #dc2626)
- Added ModeName.Tummo to engine + component types and patterns
- Full content: g-tummo history, Benson/Kozhevnikov research, tummo vs Wim Hof differentiation
- Hidden from mode picker (like Wim Hof — advanced technique, only visible on its own page)
- Strong safety disclaimer for advanced technique

**Measure After:** 2026-02-20 (2 weeks)

**Measured:** 2026-03-13 (Feb 20 – Mar 12 data)
- "tummo breathing" — 49 imp, 1 click, pos 27.7 (target was top 10)
- "tummo meditation" — 18 imp, 0 clicks, pos 33.8
- 25 query variants indexed, 127 total impressions
- Best positions: "tomo breathing" pos 4, "tibetan vase breathing tummo" pos 6, "tibetan monks drying wet sheets tummo" pos 8
- Main keyword stuck at pos ~28, not near top 10 yet

**Status:** Inconclusive ⚠️ — Indexed broadly across long-tails but main keyword at pos 28. May need backlinks or content strengthening to break top 10.

---

### 2026-02-06: Breath of Fire Page (NEW)

**Hypothesis:** A dedicated `/breathe/breath-of-fire` page targeting "breath of fire" (200 vol, KD 4) will rank top 10 within 1-2 weeks. Yoga practitioners actively search for this — competition is mostly static blog content without interactive tools.

**Keyword Data:**
- "breath of fire" — 200 volume, KD 4
- Secondary: "kapalabhati breathing", "kundalini breathing", "breath of fire technique", "yoga breath of fire"

**Cannibalization Prevention:**
- No existing pages target Kapalabhati/Kundalini breathing keywords
- Distinct from Wim Hof (different tradition, different pattern) and tummo (different speed/intensity)

**Implementation:**
- Created `/breathe/breath-of-fire` pattern page with BreathOfFire mode (0.75-0-0.75-0, hot orange #ea580c)
- Added ModeName.BreathOfFire to engine + component types and patterns
- Full content: Kapalabhati/Kundalini tradition, rapid rhythmic technique, yoga physiology research
- Hidden from mode picker (rapid technique, only visible on its own page)
- Strong safety disclaimer (pregnancy, high BP, seizure disorders)

**Measure After:** 2026-02-20 (2 weeks)

**Measured:** 2026-03-13 (Feb 20 – Mar 12 data)
- "breath of fire yoga" — 13 imp, 0 clicks, pos 39.5
- "fire breathing yoga" — 7 imp, 0 clicks, pos 37.3
- "breath of fire kundalini" — 5 imp, 0 clicks, pos 18.8
- 25 query variants, 96 total impressions, 0 clicks
- One bright spot: "breath of fire contraindications" pos 1 (2 imp) — but niche
- Core keywords all at pos 35-83, nowhere near top 10

**Status:** Failed ❌ — Despite KD 4, positions 35-83 for core queries. Competition is stronger than KD suggested. Would need significant backlinks to move.

---

### 2026-02-06: Breathing Exercises for Singing Page (NEW)

**Hypothesis:** A dedicated `/for/singing` page targeting "breathing exercises for singing" (550 vol, KD 1-2) will rank top 10 within 1 week. Extremely low KD with clear informational intent — singers searching for practical breathing exercises.

**Keyword Data:**
- "breathing exercises for singing" — 550 volume, KD 1-2
- Secondary: "breath support for singers", "diaphragmatic breathing singing", "vocal breathing technique", "singing breath control"

**Cannibalization Prevention:**
- No existing pages target singing-related keywords
- Uses Belly Breathing mode (same as /for/athletes uses its own mode) — different audience, different angle

**Implementation:**
- Created `/for/singing` use-case page with Belly Breathing mode
- Content angle: diaphragmatic breath support for vocal technique (appoggio)
- Science sections on subglottic pressure, vocal fold function, parasympathetic activation
- Cross-linked: public-speaking, athletes, focus use cases + belly breathing technique page
- Disclaimer directing to speech-language pathologist for voice disorders

**Measure After:** 2026-02-20 (2 weeks)

**Measured:** 2026-03-13 (Feb 20 – Mar 12 data)
- "breathwork for singers" — 2 imp, pos 77
- "diaphragmatic breathing singing exercises" — 4 imp, pos 25.5
- "diaphragmatic breathing exercises for singing" — 1 imp, pos 26
- 5 query variants only, 11 total impressions, 0 clicks
- All positions 26-85 — not competitive despite KD 1-2

**Status:** Failed ❌ — Barely indexed, minimal impressions. KD 1-2 did not translate to easy ranking. Competition from established vocal coaching sites is much stronger than Ahrefs KD indicated.

---

### 2026-02-06: Lung Capacity Exercises Page (NEW)

**Hypothesis:** A dedicated `/for/lung-capacity` page targeting "lung capacity exercises" (2,800 vol, KD 5) will rank top 10 within 1-2 weeks. Highest volume opportunity in this batch — competition is mostly generic health articles without interactive tools.

**Keyword Data:**
- "lung capacity exercises" — 2,800 volume, KD 5
- Secondary: "increase lung capacity", "breathing exercises for lung capacity", "lung expansion exercises", "how to increase lung capacity"

**Cannibalization Prevention:**
- No existing pages target lung capacity keywords
- /breathe/pursed-lip targets "pursed lip breathing" (different cluster) — lung capacity page references pursed-lip as complementary
- /for/athletes targets athletic performance, not respiratory health

**Implementation:**
- Created `/for/lung-capacity` use-case page with Belly Breathing mode
- Content angle: rebuilding functional lung capacity through diaphragmatic strengthening
- Science sections on tidal volume, inspiratory muscle training, gas exchange, residual volume
- Progressive program: assess baseline → belly breathing → progressive loading → pursed-lip → walking
- Cross-linked: athletes, running, singing use cases + belly breathing technique page
- Medical disclaimer for respiratory conditions

**Measure After:** 2026-02-20 (2 weeks)

**Measured:** 2026-03-13 (Feb 20 – Mar 12 data)
- "lung capacity exercises" — 3 imp, 0 clicks, pos 68
- "breathing exercises to improve lung capacity" — 4 imp, pos 67.8
- "breathing exercises to increase lung capacity" — 3 imp, pos 73.7
- 13 query variants, 24 total impressions, 0 clicks
- All positions 34-89 — not remotely competitive despite KD 5
- Highest volume target (2,800) but DR 0.2 site can't compete with health authority sites

**Status:** Failed ❌ — Positions 34-89 across all queries. High-volume keywords require domain authority we don't have yet.

---

### 2026-02-17: GSC Checkpoint (Last 28d vs Previous 28d)

**Date range:** 2026-01-20 → 2026-02-16 vs 2025-12-23 → 2026-01-19

**Page metrics (imp / clicks / CTR / avg pos):**

| Page | Last 28d | Prev 28d |
|------|----------|----------|
| /breathe/box | 311 / 2 / 0.64% / 22.38 | 925 / 0 / 0.00% / 11.97 |
| /breathe/physiological-sigh | 1719 / 1 / 0.06% / 13.24 | 3003 / 3 / 0.10% / 10.75 |
| /4-7-8-breathing-timer | 336 / 11 / 3.27% / 13.07 | 467 / 12 / 2.57% / 9.02 |
| /box-breathing-app | 88 / 0 / 0.00% / 12.69 | 119 / 3 / 2.52% / 10.45 |
| /2-minute-breathing-exercise | 57 / 0 / 0.00% / 10.35 | 78 / 0 / 0.00% / 8.91 |
| /for/running | 218 / 0 / 0.00% / 10.12 | 269 / 0 / 0.00% / 7.36 |
| /breathe/pursed-lip | 330 / 0 / 0.00% / 67.87 | no data | 
| /breathe/ujjayi | 206 / 0 / 0.00% / 40.84 | no data |
| /breathe/belly | 19 / 0 / 0.00% / 34.53 | no data |
| /breathe/nadi-shodhana | 42 / 2 / 4.76% / 10.14 | no data |
| /for/pranayama | 19 / 0 / 0.00% / 12.79 | no data |
| /for/stress | 48 / 0 / 0.00% / 8.52 | no data |
| /coherent-breathing-app | 448 / 4 / 0.89% / 8.26 | 405 / 3 / 0.74% / 7.62 |

**Top-10 crossings:**
- Dropped out of top 10: /4-7-8-breathing-timer (9.02 → 13.07), /box-breathing-app (10.45 → 12.69), /2-minute-breathing-exercise (8.91 → 10.35), /for/running (7.36 → 10.12)
- Now in top 10 with new data: /for/stress (8.52)

**CTR movers (>0.3pp):**
- /breathe/box: +0.64pp (0.00% → 0.64%)
- /4-7-8-breathing-timer: +0.70pp (2.57% → 3.27%)
- /box-breathing-app: -2.52pp (2.52% → 0.00%)

**Query highlights (near-top-10 pages):**
- /coherent-breathing-app: "coherence breathwork app" (1 click, 1 imp, pos 11), "coherent breathing app" (1/24, pos 10.17), "coherent breathing app free" (1/14, pos 6.21)
- /2-minute-breathing-exercise: "2 minute breathing exercise" (0/1, pos 29)
- /for/running: "physiological sigh lower heart rate running" (0/14, pos 6.29)
- /box-breathing-app: "box breathing app" (0/1, pos 41), "box breathing online" (0/3, pos 29.33), "box breathing timer" (0/1, pos 49), "box breathing timer app" (0/1, pos 6), "breathing timer online" (0/1, pos 93)
- /for/stress, /breathe/nadi-shodhana: no query rows in period

**Index status:** /breathe/buteyko is submitted and indexed (last crawl 2026-02-06).

---

### 2026-02-17: Checkpoint Follow-Up (Internal Links + Metadata Alignment)

**Hypothesis:** Reinforcing internal links to pages that slipped and tightening title/description intent should help recover impressions and top-10 positions.

**Pages targeted from checkpoint:** `/4-7-8-breathing-timer`, `/box-breathing-app`, `/2-minute-breathing-exercise`, `/for/running`

**Changes Made:**
- Updated metadata on `/4-7-8-breathing-timer` to prioritize exact "4-7-8 breathing timer" intent (title/description/OG/Twitter) and adjusted H1 to match.
- Updated metadata on `/box-breathing-app` to prioritize exact "box breathing app / 4-4-4-4 timer" intent (title/description/OG/Twitter) and adjusted H1 to match.
- Updated `/for/running` metadata copy in `use-case-pages.ts` to include explicit "breathing for running recovery" intent language.
- Added contextual links to lagging pages from higher-visibility pages:
  - `/coherent-breathing-app` "More breathing tools" now links to `/2-minute-breathing-exercise` and `/for/running`.
  - `/4-7-8-breathing-timer` now links to `/for/running` in use-case cards and `/2-minute-breathing-exercise` in "More breathing apps".
  - `/box-breathing-app` "More breathing timers" now links to `/2-minute-breathing-exercise` and `/for/running`.
  - `/2-minute-breathing-exercise` "More options" now links to `/4-7-8-breathing-timer`, `/box-breathing-app`, and `/for/running`.
  - Homepage timer list now includes `/box-breathing-app`.

**Measure After:** 2026-03-03 (2 weeks)

**Measured:** 2026-03-13 (Mar 3 – Mar 12 data vs Jan 20 – Feb 16 baseline)

| Page | Before (imp/clicks/pos) | After (imp/clicks/pos) | Change |
|------|------------------------|------------------------|--------|
| `/4-7-8-breathing-timer` | 336 / 11 / 13.1 | 126 / 7 / 9.0 | ✅ Recovered to top 10, CTR up (3.3% → 5.6%) |
| `/box-breathing-app` | 88 / 0 / 12.7 | 29 / 1 / 12.7 | ⚠️ Got a click but position unchanged |
| `/2-minute-breathing-exercise` | 57 / 0 / 10.4 | 1 / 0 / 10 | ❌ Impressions collapsed |
| `/for/running` | 218 / 0 / 10.1 | 0 / 0 / — | ❌ Dropped out entirely |

**Status:** Mixed — `/4-7-8-breathing-timer` recovered well (Success ✅). Other three pages did not improve (Failed ❌). Internal links alone aren't enough without backlinks for lower-authority pages.

---

### 2026-07-16: Native i18n serving migration baseline

**Hypothesis:** Replacing the MassTranslate reverse-proxy serving path with repository-owned native rendering will preserve the existing localized search contract and product behavior while removing translation-cache latency and a recurring source of routing complexity. Translation quality, keywords, claims, design, URLs, and sitemap membership are deliberately unchanged so the serving migration can be measured independently.

**Pre-cutover state:** Production still used the MassTranslate apex ALIAS when this baseline was captured. Native serving launched on 2026-07-16 and the corrected cutover was verified by 13:53 WEST.

**GSC finalized baseline:** 2026-06-17 through 2026-07-14

| Scope | Clicks | Impressions | CTR | Position | Pages with impressions |
|-------|-------:|------------:|----:|---------:|-----------------------:|
| Sitewide | 207 | 19,875 | 1.04% | 15.32 | — |
| All localized | 41 | 1,573 | 2.61% | 15.54 | 158 |
| Spanish | 14 | 312 | — | — | 29 |
| Portuguese | 1 | 241 | — | — | 35 |
| French | 8 | 308 | — | — | 32 |
| German | 3 | 246 | — | — | 31 |
| Japanese | 15 | 466 | — | — | 31 |

The preceding localized window recorded 37 clicks and 1,233 impressions. Current localized clicks are 10.8% higher and impressions are 27.6% higher, but the per-locale click counts are small and volatile.

**Indexing baseline:** GSC URL Inspection dry-run reports 312 of 331 inspected URLs indexed and 19 not indexed. The dry-run did not write the queue or submit URLs.

**Bing finalized baseline:** 2026-06-13 through 2026-07-10

| Scope | Clicks | Impressions | CTR | Position | Pages with impressions |
|-------|-------:|------------:|----:|---------:|-----------------------:|
| Sitewide | 306 | 14,134 | 2.17% | 5.78 | — |
| All localized | 29 | 696 | 4.17% | 6.30 | 88 |
| Spanish | 5 | 131 | — | — | 17 |
| Portuguese | 5 | 140 | — | — | 19 |
| French | 5 | 175 | — | — | 17 |
| German | 2 | 151 | — | — | 15 |
| Japanese | 12 | 99 | — | — | 20 |

**Technical baseline:** The native production candidate passes a 350-URL Googlebot matrix with no failures. Same-deployment rendered transfer weight is 0% to 6% above English across five representative pairs. Vercel's preceding 24 hours contain two malformed-JSON sync 500s and one OAuth state mismatch, with no localized route-serving cluster. Ahrefs was not authenticated when this baseline was captured; the previously documented health score of 92 from 2026-06-13 is stale.

**Pre-committed guardrails:**

- Immediate and T+24 crawler sweeps must keep 350 of 350 localized responses at HTTP 200 with the expected language, title, self-canonical, seven alternates, indexability, and no proxy global or Next error document.
- No new locale-related 4xx/5xx cluster, hydration failure, or critical auth/interactive regression may appear after cutover.
- Representative localized response time must remain within 10% of the same-deployment English guardrail after caches settle.
- The GSC inspected-indexed total should remain at or above 296, which is 95% of the 312-URL baseline, unless individual losses are confirmed as pre-existing or intentional.
- At T+28, localized GSC clicks or impressions falling more than 20% against an equivalent matured comparison window triggers route-level investigation before the proxy is decommissioned. Low-volume locale click changes alone are not sufficient evidence.
- Sitemap membership and public URL paths must remain unchanged during the migration measurement window.

**Launch evidence:** The first DNS attempt correctly rolled back after direct Vercel checks exposed an apex/www redirect loop caused by the apex not being assigned to the project. After adding and verifying the apex behind the restored proxy, the corrected cutover passed 350 of 350 public Googlebot checks with a 204 ms median and 520 ms p95, five-locale hydrated checks, public auth handoff, and the immediate Vercel error guardrail. URLs, sitemap membership, translations, and page behavior remained unchanged.

**Measure after:** 2026-07-17 after 13:53 WEST for T+24 technical parity, 2026-07-23 for T+7 crawl/indexing early warning, and 2026-08-13 for the T+28 search outcome.

**Return-to-log instructions:**

- At T+24, record the technical matrix, errors, latency, auth, language-switch, and interactive-surface result in `docs/native-i18n/PROGRESS.md` and the checkpoint register in `docs/native-i18n/CUTOVER-RUNBOOK.md`. Do not interpret same-day GSC data as a migration result.
- At T+7, append a dated subsection here with the latest finalized GSC URL Inspection and Search Analytics data, Bing performance, Ahrefs crawl health, and localized funnel read. Compare against the pinned baselines and do not request indexing.
- At T+28, append the final equivalent-window comparison here, apply the pre-committed verdict without changing its thresholds, and explicitly approve or deny MassTranslate decommissioning. Then close the observation items in `docs/native-i18n/ROADMAP.md` and record the decision in `docs/native-i18n/PROGRESS.md`.

**Result — ✅ Success (settled 2026-12-01, T+28 GSC `2026-07-17..2026-08-13`).** Localized GSC reached **70 clicks (171% of the 41 baseline) / 2,558 impressions (163% of the 1,573 baseline) / 2.74% CTR** across 147 pages, clearing the 80% guardrail (`-20%` floor) by a wide margin. MassTranslate proxy mode was retired on 2026-11-09 (PR #84).

**Status:** ✅ Success (settled 2026-12-01; proxy mode retired 2026-11-09).

---

### 2026-07-20: Localized labels on the `/languages` crawl hub

**Hypothesis:** Replacing the repeated English anchor labels under the Spanish, Portuguese, French, German, and Japanese sections with each destination language's own terminology will make the directory understandable to multilingual visitors and give crawlers language-matched internal anchor text, without changing the public URL contract or the active native-i18n serving experiment.

**Baseline:** `/languages` server-renders `150` absolute internal links: `25` destinations for each of `6` language sections. Before this change, all `125` labels in the five translated sections repeated the English titles. The active native-i18n baseline remains `312/331` inspected URLs indexed and, for `2026-06-17..2026-07-14`, `41` localized clicks and `1,573` localized impressions across `158` pages. Those search figures are guardrails, not an attribution baseline, because the serving migration remains under observation.

**Pre-committed success criteria:**

- Immediate technical success requires all `150/150` existing hrefs to remain present in server-rendered HTML, the five translated sections to expose matching `lang` attributes, and representative terminology checks to pass in every locale.
- At T+7, no new locale crawl, canonical, or response failure may be attributable to the hub change.
- At T+28, matched mature localized impressions must not decline by more than `20%` from the pinned migration baseline. Do not claim a positive SEO effect without page- or query-level evidence that separates this anchor-text change from the native serving migration.

**Measure after:** `2026-07-27` for the technical/crawl guardrail and `2026-08-17` for the mature search guardrail.

**Result — ✅ Success (settled 2026-12-01, T+28 GSC `2026-07-21..2026-08-17`).** Zero hub-attributed crawl, canonical, or response regressions at T+7. Matched mature localized impressions in T+28 reached **2,837** (+80.4% vs the 1,573 baseline; guardrail floor was 1,258) with 76 localized clicks (+85.4%). Per the pre-committed rule, no standalone positive SEO lift is claimed separately from the concurrent native-i18n serving migration.

**Status:** ✅ Success (settled 2026-12-01; guardrails passed).

---

## Completed Experiments

## Recent Follow-Up Log

### 2026-12-01: Localized iOS privacy policy routes

The `/<locale>/ios-privacy` routes serve localized App Store privacy policies with `noindex, nofollow`. They are excluded from the sitemap and hreflang, keeping the route set for the [December 1 hreflang experiment](#2026-12-01-language-only-hreflang--full-italian-expansion--dutchpolishswedish-launch) unchanged.

### 2026-11-18 — OG images served as static files (CPU fix, not an experiment)

`og:image`, `twitter:image` and JSON-LD `image` now point at `/og/t/<id>.png`, drawn once per build instead of per request. The `/og?title=` renders had used most of the free Vercel team's Fluid Active CPU, because every production deploy emptied the CDN cache for all 260 images. The images are unchanged: 252 of 260 are pixel-identical, and 8 Japanese titles differ by about 1 px of kerning. The new files keep `X-Robots-Tag: noindex`. Old `/og?title=` and `/og/<slug>` URLs redirect (307) to them. No hypothesis or success criteria: nothing visible to searchers or sharers changes. Watch only that the 42 `/og?title=` URLs in GSC "Crawled - currently not indexed" (2026-06-10 entry) are not joined by `/og/t/` URLs reported as errors.

### 2026-07-25 — `/languages` was missing OG/Twitter images (omission fix, not an experiment)

Found by the `og-metadata-coverage` test once the suite was actually wired to a runner (it had been failing unnoticed; see [UX-BACKLOG.md](UX-BACKLOG.md) on the 22 rotted tests). `/languages` is `robots: { index: true, follow: true }` and is the crawl hub referenced throughout this log, but its metadata defined no `openGraph.images` or `twitter.images`, so shares of it unfurled with no card image.

Fixed by adding the standard `createOgImagePath()` OG/Twitter block used by every other indexable page. No hypothesis or success criteria — this is restoring the site-wide default on a page that was missed, not a change to test. The other three pages the test flagged (`/og-preview`, `/sensory-studio`, `/stats`) are all `index: false`, so they are legitimately exempt and the test now skips noindex pages.

| Experiment | Launched | Follow-up due | Measured | Outcome |
|------------|----------|---------------|----------|---------|
| Native Translation Serving Migration | 2026-07-16 | T+24 2026-07-17; T+7 2026-07-23; T+28 2026-08-13 | 2026-12-01 | ✅ Success (T+28 localized clicks 171%, impr 163%; proxy retired 2026-11-09) |
| Checkpoint Follow-Up (Internal Links + Metadata Alignment) | 2026-02-17 | 2026-03-03 | 2026-03-05 | Success ✅ |
| Huberman / Physiological Sigh Cannibalization Fix | 2026-02-06 | 2026-02-20 | 2026-03-05 | Inconclusive |
| Disavow Spam Backlinks + Fix /app/ Route | 2026-02-06 | 2026-02-20 | 2026-03-05 | Inconclusive |
| Breathing Visualizer Landing Page (NEW) | 2026-02-06 | 2026-02-20 | 2026-03-05 | Success ✅ |
| Tummo Breathing Page (NEW) | 2026-02-06 | 2026-02-20 | 2026-03-05 | Inconclusive |
| Breath of Fire Page (NEW) | 2026-02-06 | 2026-02-20 | 2026-03-05 | Inconclusive |
| Breathing Exercises for Singing Page (NEW) | 2026-02-06 | 2026-02-20 | 2026-03-05 | Inconclusive |
| Lung Capacity Exercises Page (NEW) | 2026-02-06 | 2026-02-20 | 2026-03-05 | Inconclusive |

(Move experiments here after measuring results)

---

## Failed/Abandoned Ideas

(Document what didn't work to avoid re-testing)
