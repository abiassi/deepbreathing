---
name: daily-indexing
description: Refresh deepbreathingexercises.com index status via GSC URL Inspection API and triage unindexed URLs. Read before any URL submission.
---

# Indexing Status & Triage

Refreshes `docs/indexing-queue.md` from GSC URL Inspection. Key paths/history: `docs/runbooks/tools-and-data-sources.md`.

## Stop Gate: Dead Submission Paths

- **Google Indexing API (`request_indexing`):** Dead (JobPosting/BroadcastEvent only; false 200). Do not reintroduce.
- **`google.com/ping` / `bing.com/ping`:** Removed (404 / 410).
- **`mass-translate` `submit_urls_bing` & OAuth:** Retired for indexing.
- **IndexNow (Bing/Yandex):** Automatic on Vercel prod `postbuild` (`scripts/ping-sitemap-lib.mjs`).

Google discovers via `sitemap.xml` + `/languages`. For Search Console UI URL Inspection via `browse`, send **1 URL/call** (<60s timeout).

## Refresh (weekly)

```bash
GSC_SA_KEY_FILE=~/.config/dbe-ga-visibility-sa.json node scripts/gsc-index-status.mjs
```
Flags: `--dry-run`, `--limit N`, `--pending-only`. SA must be GSC **Owner** (Editor → 403).

## Triage (`docs/SEO-EXPERIMENTS.md` first)

- **`Crawled - currently not indexed`:** Quality/duplication (often `ja`/`pt`). Fix page; submission cannot help.
- **`Discovered - currently not indexed`:** Crawl budget; resolves via `/languages` links or time.
- **`URL is unknown to Google`:** Confirm URL is in `sitemap.xml` and returns 200.
- **`Page with redirect` / `Duplicate`:** Usually expected; check `docs/SEO-EXPERIMENTS.md`.

## Queue Hygiene & Commit

- Delete 3xx rows absent from `sitemap.xml`. Never write new dates into historical `GSC`/`Bing` columns.
- Commit: `git add docs/indexing-queue.md && git commit -m "chore(indexing): refresh index status from URL Inspection API"`
- Report (≤5 lines): newly indexed + `indexed/total`, `coverageState` counts, quality vs discoverability issues.
