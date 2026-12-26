# Tools and Data Sources

Per-task lookup table for "how do I do X" on the deepbreathingexercises.com project. Read this BEFORE starting any analytics, SEO, or DB work — it'll save you the time of rediscovering that GA4 is on the DKMT account not Abiassi, that the proxy strips locales before Next.js sees URLs, and that one service account (`ga-visibility@deepbreathingexercises.iam.gserviceaccount.com`) is the durable credential for GSC + GA4 everywhere.

This file is the operational counterpart to:
- [docs/FUNNEL-DASHBOARD.md](../FUNNEL-DASHBOARD.md) — the *what* (current state)
- [docs/PRODUCT-EXPERIMENTS.md](../PRODUCT-EXPERIMENTS.md) and [docs/SEO-EXPERIMENTS.md](../SEO-EXPERIMENTS.md) — the *why* (changes & results)
- This file — the *how* (tools & queries)

---

## Project identifiers

| Resource | Value |
|---|---|
| Production domain | `https://deepbreathingexercises.com` |
| Vercel project ID | `prj_zcWnwD9I2TinOJjvzFyamBJMLL8T` |
| Vercel team ID | `team_Czq07JhjniVvmWWAA4NSF6zi` (`amorimferreiras-projects`). The project moved here from `team_Mol8uj8iHUTzXkMbObf8tz8w` (`darkmatterai`); a `.vercel/project.json` with the old team ID fails with "Could not retrieve Project Settings". Relink: `vercel link --yes --project deepbreathing-tmmj --scope amorimferreiras-projects`. (Nov 8) |
| GA4 account | `DKMT` (NOT Abiassi) |
| GA4 property | `Deep Breathing Exercises` (ID `527524722`) |
| GA4 measurement ID | `G-53DLCBMRL3` |
| ⚠️ OLD GA4 measurement ID (deprecated) | `G-7GG9WVNBBP` (Abiassi account, has Q1 data only) |
| dkmt-cc project slug | `deep-breathing` |
| Neon DB host (no creds) | `ep-bold-feather-anszztep.c-6.us-east-1.aws.neon.tech` |
| GitHub repo | `abiassi/deepbreathing` |
| Logged-in Google account | `amorim.a.ferreira@gmail.com` |
| Bing Webmaster account | same Google login |
| Apple team (iOS app) | `7ZCKCVM4C5`, Amorim Ferreira (Individual). It owns App Store app `6786431781`, bundle `com.deepbreathing.app`, the distribution certificate, the EAS Submit key `H2UL53B626` (`APP_MANAGER` — cannot read Analytics Reports, returns 403), and the App Store Connect Analytics key `TL94FATGMB` (`Admin`, issuer `6ba2150b-d566-4f28-a4f4-cbc2ba7e5c75`; local config `~/.config/dbe-asc-analytics.json`, backup in 1Password Agent Work item `Deep Breathing - App Store Connect Analytics key TL94FATGMB`). The `tzolking@gmail.com` Apple ID can also see `M29XZH5LMJ` (Reentry Systems). That team owned the app until the transfer in early November 2026 and signed builds through 1.0.1 (22). It can no longer see the app. Release blockers from the transfer: [`docs/appstore/team-transfer-1.0.2.md`](../appstore/team-transfer-1.0.2.md). Pick the Individual team in EAS prompts. (Updated Dec 1) |
| YouTube channel | `@deepbreathingexercises` (ID `UC17_GvnAKkxsv39BMVE3MdQ`) |
| YouTube Data API key | `~/.config/dbe-youtube-api-key` (mbp14 + mbp16) · `task/youtube-api-key.txt` (orangepi digest) — restricted to `youtube.googleapis.com`, never expires |
| Unified analytics dashboard | Local `pnpm analytics:ui` (`http://127.0.0.1:3333`) · live on `mbp16` via Tailscale: `https://abi-16-mbp.platy-economy.ts.net:3343` |

If any of these change, update this file FIRST, then update FUNNEL-DASHBOARD.md and any active runbooks.

---

## Current native-language release workflow (2026-09-08)

The July native-language cutover supersedes the proxy-specific notes retained below. Current translated content is repository-owned and server-rendered. Do not deploy new translations through MassTranslate, infer English fallback from an old proxy observation, or warm the retired proxy cache. Verify the current route response and browser state.

**MassTranslate is deprecated (2026-11-09).** The app has no proxy serving mode. `NATIVE_I18N_MODE` accepts only `native` (the default) and `native-preview`; `proxy` fails the build. Treat every MassTranslate note below as history.

Production web releases must follow the `CLAUDE.md` provenance guard: review a branch, merge to GitHub `main`, then verify the Git integration's production deployment SHA and live aliases. Never promote a feature-branch deployment to production.

For a partial language rollout, maintain one publication policy for routable pages, internal destinations, language choices, sitemap membership and alternate links. Registering a language does not make every translated page ready. Translate and review the complete interaction and safety copy for each published route.

After verifying production, submit the canonical sitemap using the [Search Console Sitemaps API](https://developers.google.com/webmaster-tools/v1/sitemaps/submit). Google's [URL Inspection request-indexing flow](https://developers.google.com/search/docs/crawling-indexing/ask-google-to-recrawl) supports a small priority cohort. The API for general URL inspection is read-only; the separate Google Indexing API does not support these pages. For Bing, use [IndexNow](https://www.indexnow.org/documentation) with the exact verified changed/new URLs. Submission acceptance is not proof of crawling or indexing. Existing postbuild automation fails closed on ambiguous shared or locale content changes; inspect its receipt before deciding whether an explicitly authorized exact-URL submission is needed.

## Per-task lookup table

### Pull GA4 funnel data

**Tool:** Chrome MCP (`mcp__Claude_in_Chrome__*`)
**Why not an MCP tool:** GA4 has no first-party MCP available; `mcp__plugin_data_amplitude__*` is for Amplitude, not GA. We navigate the GA4 UI directly.
**Steps:**
1. Navigate to `https://analytics.google.com/analytics/web/#/p527524722/realtime/overview`
2. If wrong account is showing (says "AMORIM ABIASSI FERREIRA"), click breadcrumb → DKMT → Deep Breathing Exercises
3. Use Reports → Engagement → Events for event counts
4. Use Explore → Funnel exploration for custom funnels
5. See [weekly-funnel-refresh.md](weekly-funnel-refresh.md) for the canonical event list

**Gotcha:** Window resize via `mcp__Claude_in_Chrome__resize_window` does NOT shrink the rendered viewport below desktop breakpoints (innerWidth stays >1500). Don't try to capture mobile renders this way; capture desktop and zoom into the orb area instead.

**Faster path for totals/channels (no browser):** the `ga-visibility` SA also reaches the GA4 **Data API**. Pattern in `~/automations/deepbreathing-visibility/task/ga_utm.py` on orangepi — POST to `analyticsdata.googleapis.com/v1beta/properties/527524722:runReport` with scope `analytics.readonly`. Use this for users/sessions/channel splits; keep the browser for Explorations.

**Custom channel group `DBE Channels (AI consolidated)`** (id `15333285890`, created 2026-07-27): default channels plus an `AI Assistants` channel at order 2 that ORs GA4's own classification with a Source regex (`chatgpt|openai|perplexity|claude\.ai|anthropic|copilot|gemini\.google|…`). Query it as dimension `sessionCustomChannelGroup:15333285890`. It captures 419 users / 724 sessions over Mar 7–Jul 24 vs 121/195 under the default grouping — the rest was leaking into Referral and Unassigned. Custom channel groups apply **retroactively**; it is not the primary group, so default reports still show the old split.

### Pull GSC search performance data

**Tool (preferred, durable): `mcp__gsc__search_analytics`** with `siteUrl=sc-domain:deepbreathingexercises.com`. Working since 2026-07-10: the repo's `.mcp.json` (mbp14 + mbp16) points the gsc MCP at `~/.config/dbe-ga-visibility-sa.json` — the `ga-visibility` service account, now an **Owner** of the property. Nothing expires. The old 403 was the previous key (`gsc-service-account.json`, an ungranted SA); if you see 403 again, check which key `.mcp.json` names. `mcp__gsc__index_inspect` and the sitemap tools work too. On orangepi the same data comes from `task/gsc_query.py`.

**Fallback (avoid): mass-translate-backend** `sync_gsc_performance` + `get_search_performance`. Its OAuth expires ~2-weekly and re-auth is interactive with two silent failure modes (wrong account, unticked scope checkboxes). Only reach for it if the gsc MCP is somehow down:
```
mcp__mass-translate-backend__sync_gsc_performance \
  site_url=https://deepbreathingexercises.com/ \
  start_date=2026-04-01 end_date=2026-05-05

mcp__mass-translate-backend__get_search_performance \
  page_url=https://deepbreathingexercises.com/breathe/coherent
```

**For per-query data on a specific page** (the mass-translate `get_search_performance` doesn't break down by query): use Chrome MCP to navigate GSC Performance with URL parameters:

```
https://search.google.com/search-console/performance/search-analytics?
  resource_id=https%3A%2F%2Fdeepbreathingexercises.com%2F&
  num_of_days=90&
  page=!https%3A%2F%2Fdeepbreathingexercises.com%2Fbreathe%2Fcoherent&
  metrics=CLICKS%2CIMPRESSIONS%2CCTR%2CPOSITION
```

The `page=!URL` syntax means "exact URL match." Replace the page URL portion to filter to any page.

**Gotcha:** OAuth tokens expire; if you get an auth error (`Token has been expired or revoked`), run `mcp__mass-translate-backend__start_gsc_oauth` and complete the flow. **This re-auth is interactive — an autonomous/scheduled run cannot complete it** (it needs a human to visit the auth URL). When the GSC API is dead mid-refresh, fall back to the **GSC Performance UI via Chrome MCP** — you're logged in as `amorim.a.ferreira@gmail.com`. URL: `https://search.google.com/search-console/performance/search-analytics?resource_id=sc-domain:deepbreathingexercises.com&num_of_days=7`; the PAGES tab gives top pages, and `…/search-console/index?resource_id=…` gives the indexing buckets. This is the proven fallback as of 2026-05-22. Bing OAuth is independent and was fine.

### Pull Bing Webmaster Tools data

**Tool (preferred):** the Bing Webmaster **API key** — stored locally at `~/.config/dbe-bing-api-key` (`chmod 600`) and in 1Password Agent Work (`Deep Breathing - Bing Webmaster API Key`, item `z7p7z52q3sfm22kjzjpx3nkrge`; also mirrored on orangepi at `~/automations/deepbreathing-visibility/task/.search-credentials` → `BING_WEBMASTER_API_KEY`). Durable, no OAuth. To inspect the existing key in Bing Webmaster Tools, open **Settings → API access → View API Key** — **never click Regenerate** (that breaks `orangepi` and other consumers). `pnpm seo:opportunities` reads `BING_WEBMASTER_API_KEY` or `~/.config/dbe-bing-api-key` automatically (`GetRankAndTrafficStats`, `GetPageStats`, and `GetPageQueryStats` in `--page` mode). Direct API calls return ~11 months of daily clicks/impressions; date fields arrive as `/Date(1767168000000)/` — parse with `re.search("Date[(](-?[0-9]+)", raw)`.
**Gotcha:** `mcp__mass-translate-backend__get_bing_search_performance` **times out** (verified 2026-07-26, every range including a 26-day window). Don't burn calls retrying it; go straight to the API key above.
**Gotcha:** Bing OAuth was bricked once (May 5) and re-authed. If 401 errors appear, `mcp__mass-translate-backend__start_bing_oauth`.

### Pull YouTube channel stats

**Tool:** YouTube Data API v3 with the API key above (public data: subscribers, total views, per-video views/likes/comments). On orangepi the digest runs `task/youtube_pull.py`; ad-hoc from a Mac:
```bash
curl -s "https://www.googleapis.com/youtube/v3/channels?part=statistics&id=UC17_GvnAKkxsv39BMVE3MdQ&key=$(cat ~/.config/dbe-youtube-api-key)"
```
**Gotcha (2026-07-10):** do NOT use the RSS feed (`feeds/videos.xml`) or page scraping as a primary source — RSS caps at 15 entries (the channel has 45+), YouTube's edge IP-blocked orangepi on 2026-07-09, and `subscriberCountText` was never readable from the page source. **Private** metrics (watch time, impressions, thumbnail CTR, traffic sources) need the YouTube Analytics API, which only supports channel-owner OAuth (no service-account path) — deliberately not wired up while the channel is small; revisit when watch-time decisions matter.

### Check index status and canonical selection

**Tool:** `GSC_SA_KEY_FILE=~/.config/dbe-ga-visibility-sa.json node scripts/gsc-index-status.mjs`
Service-account auth (`ga-visibility@…`), self-signed JWT, nothing expires. The SA must be an **Owner** of the property; Editor 403s on URL Inspection. Refreshes the `Indexed` column of `docs/indexing-queue.md` and prints a `coverageState` for each unindexed URL. See the `daily-indexing` skill.

The default is a full 331-URL sweep so regressions are visible: it adds and clears `✓`, summarizes coverage states, reports Google-selected canonicals, and exits nonzero when Google selects an off-domain canonical. Use `--pending-only` only for a deliberately cheaper spot check; `--limit N` and `--dry-run` work in either mode. Keep the queue URL set equal to the canonical sitemap URL set.

**Gotcha (2026-07-27):** the URL Inspection API timed out repeatedly even while the Search Console browser UI worked. Requests now have a 90-second timeout, paced starts, and a circuit breaker after 10 failures. If that circuit breaker opens, do not loop the full job; use the browser UI for the small actionable set and retry the API at the next scheduled checkpoint.

**Gotcha — bulk/API URL submission is dead on this site (audited 2026-07-09).** Do not reach for these:
- `mcp__mass-translate-backend__request_indexing` posts to Google's Indexing API, which Google restricts to `JobPosting` / `BroadcastEvent` pages. It returns **HTTP 200 for ineligible URLs**, so it looks like it worked and does nothing.
- `google.com/ping?sitemap=` → **404** (retired 2023). `bing.com/ping?sitemap=` → **410 Gone**.
- `mcp__mass-translate-backend__submit_urls_bing` is redundant: `postbuild` notifies **IndexNow** only for canonical routes derived unambiguously from the previous successful Deep Breathing Vercel production deployment (`scripts/ping-sitemap-lib.mjs`). `vercel.json` intentionally sets `ignoreCommand` to `exit 1`: this preserves the existing always-build behavior while making Vercel expose `VERCEL_GIT_PREVIOUS_SHA`. No changed route, missing Git history, or an ambiguous shared/dynamic route input produces no request. Preview, development, generic CI, and local builds also fail closed. Google does not participate in IndexNow. (The original full-sitemap path became active on 2026-07-10, gained a production-only guard on 2026-07-15, and was replaced by changed-route submission on 2026-07-21 after Bing showed repeated 337-URL batches.)

Google discovers pages via the sitemap and the `/languages` crawl hub. `Crawled - currently not indexed` is a quality verdict, not a submission problem. Full reasoning in the 2026-07-09 entry of `SEO-EXPERIMENTS.md`.

Search Console's interactive **URL Inspection → Request indexing** action may be used sparingly for a small, verified set of corrected URLs after deployment. It is not a bulk workflow and does not make the unsupported Indexing API valid.

**Consequence:** the mass-translate GSC OAuth (which expired roughly every two weeks) is no longer needed for indexing. It remains only for translation work.

### Find SEO & UX page improvement opportunities (replaces paid Ahrefs)

The paid Ahrefs subscription ended (Dec 2026). Existing-page SEO and technical health now run headless from repo scripts + free first-party tools:

- **GSC × GA4 opportunity engine:** `pnpm seo:opportunities` (`scripts/seo-opportunities.mjs`) uses `~/.config/dbe-ga-visibility-sa.json` (same durable SA as `gsc-index-status.mjs`, clamped to `today - 2` per gotcha #20). Outputs:
  - Topline 28d vs previous 28d GSC + GA4 funnel health
  - Striking-distance SEO wins (pos 3.5–20, ≥50 impressions) with top 90d GSC queries
  - High-traffic, low-start pages (UX > SEO: below site `viewed -> start` average)
  - Cross-locale replication gaps (across all locales in `src/i18n/locales.json`)
  - Biggest risers & fallers
  - Single-page deep-dive: `pnpm seo:opportunities --page /breathe/hope-cartel-9d-breathwork` (also `--days N`, `--query-days N`, `--json`)
- **Pre-deploy technical SEO audit:** `pnpm exec next build && pnpm seo:audit` (`scripts/seo-audit-local.mjs`) audits all prerendered HTML routes in `.next/server/app` for canonicals, hreflang reciprocity, duplicate/doubled/truncated titles & descriptions, H1s, noindex-in-sitemap, JSON-LD errors, broken internal links, and `?duration=` links missing `rel="nofollow"`. Pass `--strict` to fail on warnings or `--json` for machine output.
- **Own-domain crawl & backlinks (free):** **Ahrefs Webmaster Tools (AWT)** remains free for verified owners (5,000 crawl credits/mo vs ~339 URLs + own referring domains).
- **Keyword volumes & competitor backlinks (free / PAYG):** **Bing Webmaster Tools** includes free Keyword Research and Backlinks → Similar Sites; for batch multi-locale volume checks on new topics/locales, use **DataForSEO** pay-as-you-go (~$0.075 per 1,000 keywords).

### Run a SerpApi search to inspect SERP layout

**Tool:** `mcp__serpapi__search`
**When:** Before deciding on title rewrites or content changes — see whether the SERP has Top Stories carousel, Answer Box, PAA, video pack, or just plain organic. CTR-killer features (carousel, AB) can't be beaten by titles.
**Example:**
```
mcp__serpapi__search params={"q": "physiological sigh", "location": "United States", "num": 10}
```

### Verify a redirect or page in production

**Tool:** `curl -sI` from terminal (Bash tool).
**Required:** Cache-busting query string (`?cb=$(date +%s%N)`) because Cloudflare may serve stale 404s for ~5 min after a redirect deploys.
**Example:**
```
curl -sI -o /dev/null -w "HTTP %{http_code}  Location: %{redirect_url}\n" \
  "https://deepbreathingexercises.com/de/es/breathe/wim-hof?cb=$(date +%s%N)"
```

### Check Vercel deploy status

**Tool:** `mcp__2dbd7705-06ab-4ea1-a16f-bb0b7b961e9f__list_deployments` and `get_deployment`
**Required:** project ID `prj_zcWnwD9I2TinOJjvzFyamBJMLL8T`, team ID `team_Czq07JhjniVvmWWAA4NSF6zi` (above).
**For waiting until deploy is live:** poll prod URL with `until [ "$(curl -sI -o /dev/null -w "%{http_code}" "URL?cb=$(date +%s%N)")" = "200" ]; do sleep 5; done` via `Bash` with `run_in_background: true`.

### Locale-page cache warming (removed 2026-11-09)

The proxy-era `/api/warm-cache` route and its 2-hour Vercel Cron are gone. Locale pages are native Next.js routes, so there is no MassTranslate translation cache to warm. The 2-hour cron also blocked every deploy on the Vercel Hobby plan, which allows only daily crons. See the 2026-11-09 entry in `docs/SEO-EXPERIMENTS.md`.

### Query the Neon DB

**Preferred (2026-07-10+): the `dbe_read` role via `POSTGRES_URL_READONLY`.** SELECT-only role (all current + future public tables; writes denied), stored in Vercel env (Production + Development). Read queries never need owner creds anymore:

```bash
vercel env pull /tmp/dbenv.txt --environment=production --yes && \
  eval "$(grep -E '^POSTGRES_URL_READONLY=' /tmp/dbenv.txt | sed 's|^|export |')" && \
  psql "$POSTGRES_URL_READONLY" -f docs/runbooks/sql/cohort-check.sql && \
  rm -f /tmp/dbenv.txt
```

Use the eval pattern, never paste connection strings. To rotate the role's password: connect with `POSTGRES_URL_NON_POOLING` (owner) and `ALTER ROLE dbe_read WITH PASSWORD '...'`, then `vercel env rm/add POSTGRES_URL_READONLY`.

Owner-cred fallback (writes, migrations, role admin): `POSTGRES_URL_NON_POOLING` from the same `vercel env pull`. `dkmt-cc env pull` is deprecated (gotcha 11).

**Schema notes** (also useful for new queries):
- `"user"` (lowercase, quoted) — better-auth user table
- `account` — OAuth provider links (`providerId` = "google", "magic-link", etc.)
- `session` — login sessions (createdAt = first login, updatedAt = last seen, refreshes ~1×/day)
- `user_settings` — mode, speed_multiplier, selected_duration, muted, theme
- `user_stats` — total_minutes, sessions_completed, updated_at
- `verification` — magic-link tokens

⚠️ The DB has tables from OTHER projects too (`User` uppercase = Darkmatter shared user table for PI/agents/etc, `etl_*` = PI scraper, `item_base_*` = Parfois). Don't query those — they're not our data.

### Manage Resend (transactional email + bounce/complaint webhook)

**What sends email:** `src/lib/auth.ts` — welcome email on `user.create.after`, magic-link on `sendMagicLink`. Both call `resend.emails.send()` with `RESEND_API_KEY`. Both `isSuppressed()`-check first against the `email_suppressions` table.

**The bounce/complaint webhook:** `src/app/api/webhooks/resend/route.ts` verifies a **svix** signature with `RESEND_WEBHOOK_SECRET`, then upserts `email_suppressions` (PK on `email`, `reason` CHECK in `('bounce','complaint')`). Resend webhook id `67fe6d42-e334-472a-a131-576d8a2a385c`, events `email.bounced` + `email.complained`.

**⚠️ The webhook endpoint MUST be the `origin.` subdomain, not the apex.** Resend posts to `https://origin.deepbreathingexercises.com/api/webhooks/resend` — NOT the apex. The apex routes through the mass-translate i18n proxy, which mutates the request and breaks the svix signature (svix signs exact raw bytes), so the apex always returns `401 {"error":"invalid signature"}`. See gotcha #13.

**Resend API (when the dashboard SPA hangs — it did, 2026-06-04):** the `darkmatterai` Resend account is shared; the **"Deep Breathing Prod"** key is `RESEND_API_KEY`. Use raw curl with a browser `User-Agent` (a bare UA gets Cloudflare-1010-blocked):
```bash
KEY=$(grep '^RESEND_API_KEY=' /tmp/dbenv.prod.txt | cut -d= -f2- | tr -d '"')
UA="Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36"
# list webhooks (status, endpoint, signing_secret all returned):
curl -s https://api.resend.com/webhooks -H "Authorization: Bearer $KEY" -H "User-Agent: $UA"
# repoint / re-enable a webhook (PATCH; keeps the signing secret):
curl -s -X PATCH https://api.resend.com/webhooks/<id> -H "Authorization: Bearer $KEY" -H "User-Agent: $UA" \
  -H "Content-Type: application/json" -d '{"endpoint":"https://origin.deepbreathingexercises.com/api/webhooks/resend","status":"enabled"}'
```
`GET /emails` lists **account-wide** and does NOT honour `domain`/`recipient` filters — you can't easily pull just our domain's sends via API. For per-domain delivery receipts use the dashboard Logs filtered by domain (`deepbreathingexercises.com` domain id `08d3cefb-de71-43f5-b40d-0df562d1b27b`). `?limit=100` works and returns `last_event` per message (`delivered` / `bounced` / `opened`), which is enough to confirm "is this email firing at all" — filter client-side on `from` containing the domain. The `?after=<id>` cursor **403s**, so you get one page; for a longer window use the dashboard.

**Update 2026-11-12:** `support@deepbreathingexercises.com` is the support contact and the welcome email `replyTo`; the domain receives mail through iCloud custom domains for `support@` only. `abi@` and `noreply@` still do not receive. The history below is from before that change (MX must be proven before the PR merges).

**⚠️ `deepbreathingexercises.com` could SEND but could not RECEIVE (until 2026-11-12, `support@` only).** The apex had **no MX record** (Vercel DNS, `ns1/ns2.vercel-dns.com`), so `abi@` and `noreply@` there are unroutable — senders fall back to the A record per RFC 5321 and port 25 is closed on both Vercel IPs. Mail to those addresses bounces back to the sender. This silently ate every user reply to the welcome email from launch until 2026-07-25; `replyTo` now points at `hi@abiassi.com` (iCloud MX, verified receiving). **Never put a `@deepbreathingexercises.com` address in a `replyTo` or anywhere you expect a human response** unless MX records get added. Verify any reply address before shipping: `dig +short MX <domain>` must return records.

**Apple private-relay recipients bounce.** All `@privaterelay.appleid.com` users are in `email_suppressions` as bounces. Apple rejects mail whose sender address isn't registered under *Apple Developer → Certificates, IDs & Profiles → Sign in with Apple for Email Communication*. Both `abi@` and `noreply@deepbreathingexercises.com` need registering there to reach Apple-relay signups.

**Test the webhook locally** with the real svix lib (`node_modules/svix`): `new Webhook(secret).sign(msgId, new Date(), payload)` → POST to origin with `svix-id`/`svix-timestamp`/`svix-signature` headers. A correct request returns `200 {"received":true}` and writes a row.

### Schedule a recurring or one-time task

**Tool:** `mcp__scheduled-tasks__create_scheduled_task`
**For one-off reminders:** `fireAt` ISO timestamp with timezone offset.
**For recurring:** `cronExpression` evaluated in LOCAL TZ (not UTC).
**Example (weekly Friday refresh):**
```
mcp__scheduled-tasks__create_scheduled_task \
  taskId=deepbreathing-weekly-funnel-refresh \
  cronExpression="0 9 * * 5" \
  description="Weekly funnel refresh per docs/runbooks/weekly-funnel-refresh.md"
```

### Run a browser smoke test after deploy

**Tool:** `agent-browser` (isolated session, never Abi's main Chrome) or `.claude/skills/verify-deepbreathing/SKILL.md` — navigate the cache-busted prod URL (`?cb=$(date +%s%N)`), verify 0 console/page errors across desktop (`1280×800`), mobile (`375×812`), and a localized route (`/es`), and click through a session start.
**Local/staging preview:** Feature branches get no Vercel preview; for interactive PRs held for visual review, preview locally via `scripts/dev/setup-local-db.sh` + `pnpm dev` (or push to `staging`).

### App Store Connect analytics & release notes

- **Analytics script contract:** `scripts/appstore/apple-reports.mjs` expects `{ startDate, endDate }` (not `{ start, end }`) and takes ~10–30s per live pull. Interactive callers (such as `scripts/analytics-ui/`) should load it asynchronously rather than blocking initial render.
- **Release checks:** Run `pnpm appstore:status` before cutting a release. If `eas submit` queues >10m, fall back to `xcrun altool`. Confirm `READY_FOR_SALE` on public iTunes Lookup before flipping `LIVE_LOCALIZED_APP_STORE_LOCALES`.

---

## Common gotchas (do not repeat)

These have all bitten us before. Document in this file the FIRST time they bite, not the third.

1. **FIXED 2026-07-10 — `mcp__gsc__*` works now.** The historical 403 came from `.mcp.json` naming an ungranted SA key. It now names `~/.config/dbe-ga-visibility-sa.json` (Owner of the property) on mbp14 + mbp16. Prefer `mcp__gsc__*` over mass-translate for all GSC reads; if 403 recurs, check the key path in `.mcp.json` first. (May 5 → fixed Jul 10)

2. **GA4 was migrated from Abiassi → DKMT account at some point.** Old measurement ID `G-7GG9WVNBBP` shows zero data. Always confirm you're on `527524722` / `G-53DLCBMRL3` before pulling. (May 5)

3. **RETIRED 2026-11-09 (no proxy). Historical:** **The mass-translate proxy strips one locale prefix before forwarding to Next.js.** Redirect rules in `next.config.js` must target the post-proxy URL (single locale form), not the user-typed URL (double locale form). Test both in dev AND in production — dev has no proxy. (May 5, [SEO-EXPERIMENTS.md 2026-05-05 entry](../SEO-EXPERIMENTS.md))

4. **Cross-locale anchors get mangled by the proxy.** Don't render server-side anchors to other locales in components that get translated (homepage, breathing pages). The `/languages` page is `EN_ONLY_ROUTES` because of this; the language-switcher is client-only for the same reason.

5. **`sessions_completed` only fires when a duration timer is set.** Users without a timer hit `breathing_session_stop` (or just close the tab), neither of which currently increments the counter consistently. Don't read engagement off this metric until [35e7f0a](https://github.com/abiassi/deepbreathing/commit/35e7f0a)'s effect can be measured (2026-05-19).

6. **Cloudflare + Vercel cache** can serve stale responses (especially 404s) for several minutes after a deploy. Always cache-bust with `?cb=$(date +%s%N)` when verifying.

7. **Chrome MCP `resize_window` doesn't shrink the rendered viewport below desktop breakpoints.** `window.innerWidth` stays >1500 even after resize. Capture desktop renders and zoom into a region for mobile-density approximation.

8. **dkmt-cc creds expire ~30 days.** `dkmt-cc login` to refresh, or fall back to `vercel env pull` from any Vercel-linked repo. Both paths give the same Neon DB URL.

9. **GA4 user_property indexing latency is 24-48h.** Don't conclude a `user_id` deploy failed because the property doesn't show same-day.

10. **The Neon DB host pattern `ep-bold-feather-anszztep` (non-pooler)** is the right URL for ad-hoc psql queries. The `-pooler` variant runs on PgBouncer transaction mode and silently drops multi-statement SQL — see `pi-data` skill for the full gotcha.

11. **`dkmt-cc env <slug> --export` is deprecated and now returns API 404.** As of 2026-05-22 the command prints a deprecation banner and fails. For the Neon DB URL, use `vercel env pull /tmp/dbenv.txt --environment=production --yes` from this repo (Vercel-linked as `amorimferreiras-projects/deepbreathing-tmmj`; see the team ID row if the link is stale), then `grep -E '^POSTGRES_URL_NON_POOLING=' /tmp/dbenv.txt`. The weekly-funnel-refresh runbook's "preferred" `dkmt-cc env pull` line no longer works — go straight to the Vercel fallback.

12. **`pod install` in `apps/mobile/ios` needs `LANG=en_US.UTF-8`** in non-login shells (agent Bash). Without it CocoaPods crashes with `Unicode Normalization not appropriate for ASCII-8BIT`. Same applies to `npx expo run:ios`, which shells out to pod install. Prefix: `LANG=en_US.UTF-8 LC_ALL=en_US.UTF-8`.

13. **The shared audio engine (`@resonance/audio`) runs on react-native-audio-api on iOS** (since 2026-07-22): same WebAudio code as web, driven natively by `apps/mobile/src/breathing/native-soundscape.ts` off webview events. Gotchas: (a) RNAA doesn't pull side-branch AnalyserNodes, so `getMeterValues()` reads -120dB on native even while audio plays — verify liveness via the `[soundscape]` dev log's `t=`/gain probes instead (ctx.currentTime must advance, layer gains must ramp to targets); (b) DynamicsCompressor and HRTF PannerNode are unimplemented in RNAA 0.13 — the engine auto-falls back to a WaveShaper soft-clip and StereoPanner orbit; upgrade when RNAA ships the real nodes; (c) RNAA renders repeated `setTargetAtTime` re-scheduling as FM warble (the 2026-07-22 'nightmare audio' root cause) — continuously-retargeted params must go through the engine's `glideParam()` (linear ramps on native via the `preferLinearRamps` platform flag); (d) RNAA contexts run at 48kHz — spectral analysis of captured PCM must use 48k or every pitch reads ~120 cents flat.

12. **GSC API OAuth (mass-translate-backend) expires and can't be re-authed autonomously.** See the "Pull GSC search performance data" section above — when `sync_gsc_performance` returns `Token has been expired or revoked`, an unattended run must fall back to the GSC Performance UI via Chrome MCP. First hit 2026-05-22.

13. **The mass-translate proxy breaks signed webhooks on the apex — webhooks must hit `origin.`** A POST to `https://deepbreathingexercises.com/api/webhooks/resend` (apex) returns `401 invalid signature` even with the correct secret, because the proxy mutates the request body/headers and svix verifies over exact raw bytes. The identical signed request to `https://origin.deepbreathingexercises.com/api/webhooks/resend` returns `200`. Any future signed inbound webhook (Stripe, etc.) has the same constraint: point it at `origin.`, not the apex. (2026-06-04)

14. **`vercel env` values can carry a trailing newline that silently breaks strict consumers.** Both `RESEND_WEBHOOK_SECRET` and `RESEND_API_KEY` were stored in Vercel prod with a trailing `\n` (set in one session, likely an `echo`/paste). Effect was asymmetric and that's the trap: the Resend SDK **tolerated** the bad key (outbound email kept working), but svix's strict base64 decoder **threw** `Base64Coder: incorrect characters` on the bad secret, so `new Webhook()` threw and the handler returned `401` to *every* event → Resend auto-disabled the webhook. It looked like "email works, webhook is just broken." When an env-derived credential misbehaves, byte-check it: `vercel env pull /tmp/e.txt --environment=production --yes` then `python3 -c "print(repr(open('/tmp/e.txt').read()))"` and look for `\n`/quotes inside the value. Re-add cleanly with `printf '%s' 'value' | vercel env add NAME production` (no trailing newline), then **redeploy + promote** (env changes only take effect on a new deployment). (2026-06-04)

15. **Localized pages serve English server HTML; translation is applied CLIENT-SIDE (~1.5 s after load).** `curl -A "Mozilla/5.0" https://deepbreathingexercises.com/ja/<path>` returns an **all-English** page — H1 *and* body, with target-language strings absent — even for content that renders translated in a real browser. In a headless browser the target language only appears ~1.5 s in (verified by time-series: the Japanese body marker is absent at t=0–900 ms, present from ~1500 ms). Consequences: (a) any non-JS fetch / pre-render crawl sees English, so don't judge translation coverage with `curl` — drive a real browser and wait; (b) "is this page translated?" must be answered against the *settled* DOM, not server HTML; (c) some content **never** gets converted by the client pass and stays English permanently — the standalone tool-page H1 (`FadingHeroTitle`, e.g. `/ja/4-7-8-breathing-timer`) and recurring science/step-by-step body sections — see [UX-BACKLOG.md #23/#24](../UX-BACKLOG.md) and [the Jun 2026 QA report](../qa-reports/traction-pages-2026-06-06.md). Ownership (repo client-components escaping the pass vs. mass-translate coverage) is unconfirmed. (2026-06-06)

16. **The proxy dynamic-renders per User-Agent — what Google sees ≠ what `curl` sees (refines #15).** Allowlisted crawler UAs (Googlebot, Bingbot, AhrefsBot, DuckDuckBot, Yandex, Semrush, facebookexternalhit, Twitterbot) get FULLY translated server HTML — title, hreflang, `lang`, and body H1/H2/prose. Browsers and unknown UAs get the English HTML + client-side swap described in #15. So: (a) to see what Google sees, `curl -A "Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)" <url>`; (b) `AhrefsSiteAudit` is NOT allowlisted — Ahrefs Site Audit content findings on localized URLs describe the English fallback, not what Google ranks; (c) any query string (`?duration=30`) bypasses translation entirely, even for bots; (d) do NOT bulk-fetch with spoofed bot UAs — anti-spoofing rate limits kick in at ~10 concurrent and then 503 persistently for a while (real Googlebot shows <1% 5xx in GSC crawl stats). Full audit: control repo `seo-error-audit-2026-06-10.md`. (2026-06-10)

17. **RETIRED 2026-11-09 (native locale pages; warmer and cron removed). Historical:** **A deploy can crash the Ahrefs/Google crawl health score via cold-cache locale timeouts — it's an artifact, not an outage.** Locale pages (`/es|pt|fr|de|ja/*`) are proxy-served: on a cold cache the Worker fetches the Vercel origin (single region `iad1`, US-East) + assembles the translation per request, so a cold locale page from the EU edge can take **5–21 s**. A prod deploy flushes the Vercel origin cache; if a crawler (esp. AhrefsBot crawling the flat 270-URL locale sitemap at depth-0) hits during that window, hundreds of URLs time out and the Ahrefs Health Score tanks (40/Fair on 13 Jun 2026, ~508 "timed out"). The pages return 200 on a single request — verify with `curl -w '%{time_total}'` before assuming an outage. Fix shipped: `/api/warm-cache` + a 2 h Vercel Cron keep both the Vercel origin and Worker KV warm (see "Warm the locale-page cache" above). After any prod deploy, manually hit the warm endpoint before the next crawl. Note: locale pages **do** earn clicks (e.g. `/es/breathing-visualizer` 50% CTR, `/ja/4-7-8-breathing-timer` #1 on Bing as of Jun 2026) — protect them. (2026-06-13)

18. **The mass-translate proxy PRESERVES `rel` attributes when rewriting anchors.** Source-side `rel="nofollow"` (or any `rel`) on `<a>` / Next.js `<Link>` survives the proxy's locale-prefix anchor rewrite and reaches the locale variant pages unchanged — so you can control crawl signals for locale URLs from the English source. Confirmed 2026-06-15 by reading the edge-proxy Worker source.

19. **`public/robots.txt` was a stale duplicate of `src/app/robots.ts` — deleted 2026-06-15.** Next.js App Router serves `robots.txt` from `app/robots.ts`; the `public/robots.txt` copy was redundant and a silent drift risk (it would not carry new rules). Single source of truth is `src/app/robots.ts` — edit only there.

20. **GA4 `engagedSessions` matures over ~48h; `sessions` lands within hours.** Any reporting window that touches the last 2 days systematically understates engagement rate (verified 2026-07-10: a 10h-old day read 8.6% vs ~60% matured). This produced a fake "3-run engagement decline" in the visibility digest (runs 14-16: 48.2%→44.6%→41.3%; matured values were flat ~56-62%). Clamp GA4 windows to end at `today-2` — `funnel_pull.py` on orangepi does this now, same as `search_pull.py` does for GSC. Never compare engagement rates across windows of different maturity. (Jul 10)

21. **The proxy's query-string canonical asymmetry: English strips `?duration=`, locale pages keep it.** The English origin canonicalizes `/breathe/coherent?duration=60` → `/breathe/coherent`; the proxy preserves `?duration=` in the canonical + hreflang it injects on locale pages, so the `en`/`x-default` hreflang points at a non-canonical URL — this caused 50 Ahrefs "hreflang to non-canonical" errors (2026-06-15). Source-side fix shipped: robots disallow `/*?duration=` + `rel="nofollow"` on all `?duration=` links. The **durable proxy-side fix** is to add `duration` to the tenant's `strip_query_params` in mass-translate KV — but the setting REPLACES the defaults, so the value must include `utm_*,fbclid,gclid,ref,_ga,mc_*`. Requires the mass-translate team to write tenant KV; no `set_site_config` MCP tool exists. (2026-06-15)

22. **Every Vercel Preview env var is branch-scoped, so a new branch builds with almost no env — and anything requiring env at module scope crashes the build.** All 29 preview vars are pinned to specific branches (`codex/native-i18n`, `agent-test-*`, …); there is no unscoped Preview entry for `BETTER_AUTH_SECRET`, `DATABASE_URL`, `RESEND_API_KEY`. A fresh branch therefore gets none of them, and any module that touches env at import time takes the whole build down during `Collecting page data`. Two instances so far, same root cause: `new Resend()` (fixed by lazy `getResend()`, cb9923d) and `betterAuth()` (fixed by a lazy Proxy, 2026-07-25) — the latter was reached because `src/app/(site-en)/stats/stats-page.tsx` imports `auth`, so Next statically rendered `/stats` at build time. **The failure is cold-cache-dependent, which makes it look flaky**: a warm Next cache skips re-rendering the offending page and the build goes green, so the same commit can pass then fail. `vercel redeploy <dpl_id>` (note: it rejects `--yes`) reproduces it on a cold cache. Rule: never call a client constructor or config factory that reads env at module scope — wrap it in a function or a lazy Proxy. Adding an unscoped Preview secret would also fix the build, but it lets every public preview URL mint sessions against the production DB, so prefer the code fix. (2026-07-25)

23. **A git worktree can have incomplete `node_modules` and silently skew test/typecheck results.** This repo is a pnpm workspace; a worktree created without a fresh install is missing workspace links (`@resonance/audio`, `@better-auth/expo`), which surfaces as `tsc` errors like `Cannot find module '@better-auth/expo'` and as spurious test failures that look like real regressions. `pnpm install --frozen-lockfile` in the worktree fixed both, taking `tsc` from 1 error to clean and the suite from 23 failures to 22. Run it before trusting any local build, typecheck, or test tally in a worktree. (2026-07-25)

24. **GA4 property `527524722` has NO data before 2026-03-07.** The first day with sessions is 2026-03-07 (verified 2026-07-26: a `date`-dimension report for Jan 26–Mar 5 returns zero rows). Any "last 6 months" / YoY request against this property silently returns a short window — say so rather than reporting it as a 6-month figure. Earlier history lives on the deprecated Abiassi property `G-7GG9WVNBBP`. (Jul 26)

25. **GA4 sessions ≈ 1.4–1.7× search-console clicks; that is the metric definition, not a tracking bug.** Verified Mar 7–Jul 24 2026: google/organic 1,463 GA4 sessions vs 868 GSC clicks (1.69×); bing/organic 1,554 vs 1,078 Bing clicks (1.44×). Against **users** GA4 reads 0.86–0.95× clicks, the expected direction (ad blockers, consent, pre-tag bounces). The session inflation comes from the ~7-minute average session: a running or idle breathing timer crosses GA4's 30-minute timeout and re-fires `session_start`. Compare users-to-clicks, never sessions-to-clicks. (Jul 26)

26. **`accounts.google.com` was polluting Referral until 2026-07-27** — 468 sessions from 59 users (7.9 each) — the Google sign-in round-trip counted as a new referral session. Fixed by adding `Referral domain contains accounts.google.com` under Data streams → Configure tag settings → List unwanted referrals. **The exclusion is forward-only**; historical Referral numbers before Jul 27 still contain it, so don't compare Referral across that boundary. (Jul 27)

27. **Vercel preview builds skip the native-i18n checks and `pnpm test`; production and local builds still run them.** `prebuild` skips both when `VERCEL_ENV=preview`, because the GitHub "Web checks" job runs the same `pnpm run check:native-i18n` and `pnpm test` on every PR in about a third of the time. A red test therefore shows on the PR as "Web checks", not as "Vercel". A production build still fails closed on a stale artifact or a failing test. (2026-11-15)
28. **Vercel deploys only `main` (production) and `staging` (preview).** `vercel.json` sets `git.deploymentEnabled` to `{"**": false, "main": true, "staging": true}`; `**` is needed because branch names contain `/`. Feature-branch PRs therefore have no Vercel check or preview URL. For a hosted preview, push the commit to `staging` with `git push origin HEAD:staging`. If `staging` has diverged, that push needs a force push, which needs approval. Reason: one Vercel build slot meant agent branches queued main deploys by up to 22 minutes. (2026-11-15)
29. **OG images are static files drawn at build time; a new or changed page title needs `pnpm og:registry`.** Pages link `/og/t/<id>.png`, prerendered from `src/data/og-images.json` (ID = hash of title and color). A title missing from the registry falls back to the `/og?title=` handler, which renders at request time for about 2 s of CPU each and once ate most of the free team's 4 h/month of Fluid Active CPU. After changing a title, run `pnpm exec next build && pnpm og:registry`, commit the JSON, and rebuild. CI runs `pnpm run check:og-registry` and names the pages that fell back. Legacy `/og?title=` and `/og/<slug>` URLs redirect (307) to the static file; with `lang` set they still render at request time. Fonts are vendored in `assets/og-fonts/`, so the build fetches nothing. (2026-11-18)

---

## Skills + MCPs cheat-sheet (most-used)

| Skill / MCP | Use for |
|---|---|
| `darkmatter-db` skill | Neon DB queries (any DKMT project) |
| `mcp__mass-translate-backend__*` | GSC/Bing perf, indexing API, audits |
| `mcp__serpapi__search` | SERP layout inspection |
| `mcp__Claude_in_Chrome__*` | GSC/GA4 navigation, prod browser checks |
| `mcp__2dbd7705-...__*` | Vercel deploys |
| `mcp__scheduled-tasks__*` | Recurring/one-off tasks |
| `seo-autoresearch` skill | Headless SEO cycle (`pnpm seo:opportunities` + `pnpm seo:audit` + SERP diff) |
| `pnpm seo:opportunities` | GSC × Bing × GA4 page opportunities, locale gaps, single-page deep-dive |
| `pnpm seo:audit` | Pre-deploy technical SEO audit over `.next/server/app` (replaces Ahrefs Site Audit) |
| `pnpm analytics:ui` | Local-only unified analytics frontend (`127.0.0.1:3333`) joining GSC, Bing, GA4, App Store Connect, Neon (`dbe_read`), YouTube, and active experiment checkpoints; supports `--listen-fd 3 --idle-timeout <sec>` with `scripts/analytics-ui/launchd-activate.c` for on-demand macOS `launchd` + Tailscale Serve hosting |
| `qa-swarm` skill | Parallel browser regression after UI change |
| `add-language` skill | Onboarding a new translated locale |
| `seo-keywords` skill | Pinning keywords for a target locale |
| `daily-indexing` skill | Submitting pending URLs from indexing-queue.md |

---

## When this file is wrong

If you discover a tool/data-source detail that contradicts this doc (e.g., GA4 property changed, new MCP available, dkmt-cc behavior shifted), **update this file in the same commit** as your work. Don't leave the next person to rediscover the same thing — that's the entire point of this runbook.

### September 21, 2026: Next.js security patch

Next.js and `eslint-config-next` are pinned to `15.5.24`, with the lockfile
updated together. This patch addresses GHSA-2xp9-vwfh-vxw4 and
GHSA-p293-qw3h-jr36. The production dependency audit changed from four critical
findings to zero; lower-severity findings remain outside this scoped patch.
Vercel documents platform protection against the AVIF issue and uses Linux,
which is unaffected by the Windows-only issue. The package patch also protects
non-Vercel deployments and clears the critical dependency gate.

References: [Next.js security release](https://nextjs.org/blog/august-2026-security-release)
and [Vercel platform protection](https://vercel.com/changelog/nextjs-august-2026-security-release).
Release through reviewed GitHub `main` and verify the resulting production SHA.
This web framework patch and acquisition-reporter repair require no native app
build or App Store submission.

### Vercel read-only URL is empty in production, present in development

On 2026-11-11, `vercel env pull --environment=production` returned `POSTGRES_URL_READONLY` with an empty value for project `deepbreathing-tmmj`. `--environment=development` returned a usable value for the same Neon host with role `dbe_read`. Check for a nonempty value without printing it, and confirm `current_user` is `dbe_read` before an analytics query. Do not fall back to owner credentials when the task authorizes only the read-only role. `psql` is installed on mbp16 at `/opt/homebrew/bin/psql`.

### Weekly refresh needs no browser for GA4

The `ga-visibility` service account key at `~/.config/dbe-ga-visibility-sa.json` reaches the GA4 Data API from mbp16. A `runReport` with dimensions `eventName` and `deviceCategory` and metric `totalUsers` returns the whole funnel table of the weekly refresh. The orangepi host was unreachable from mbp16 on 2026-11-11, so Bing, whose API key lives only there, could not be refreshed.

### Record and measure the web audio (2026-11-14)

`scripts/audio-lab/` records a real session from the running web app and measures it. The tap sits on the `AudioContext` destination, so the clip is what the speakers receive. Steps and limits are in [`scripts/audio-lab/README.md`](../../scripts/audio-lab/README.md). Recording is real time, and a source edit during a recording reloads the page.

Two details found while building it:

- **CI does not run `packages/audio/src/audioService.test.ts`.** The mobile job runs vitest inside `apps/mobile` only. Run the engine tests with `pnpm exec vitest run packages/audio`.
- **The drone's level is set by its swell, not by its gain.** Each drone partial has an LFO that adds a fixed 0.05 to its gain. Below a drone gain of about 0.05 the swell is the drone. To lower the drone bed, lower the LFO depth too. Check with a bed-alone clip (`&labsolo=drone,sub,binaural`).
- **GA4 has `customEvent:reason`.** A `runReport` on `breathing_session_end` by this dimension returns the completed and paused split. See the [Studio read](#studio-web-experiments) for the other required dimensions.

### Studio web experiments

On 2026-12-26 property `527524722` had `reason` and `seconds_elapsed`, no linked BigQuery export and no registrations for the eight parameters below. The Data API returned HTTP 400 for each missing dimension. In GA4 Admin → Custom definitions, **register event-scoped dimensions** with these exact event parameters.

- Use `mode`, `duration`, `sound`, `sound_preset`, `soundscape` and `practice_day` for starting cohorts. Duration is planned seconds, with 0 for an open timer.
- Use `muted` and `running` for the mute guardrail. The tag sends the strings `true` and `false`. Keep control attribution under `ui_source`. Neither `completed` nor `sound_engine` is a parameter on these web events.

Registration does not backfill history. Verify coverage on both starts and ends after processing. Record the first full Lisbon day with the new code and working dimensions. If the planned window has missing data, mark it inconclusive and label any later clean window separately. The original seven-mode rollout was interrupted and its 14-day pre-release running-mute baseline is unavailable.

Run `node scripts/analytics-ui/studio.mjs START END [THROUGH]` with inclusive YYYY-MM-DD dates. It reads GA4 with the dashboard's read-only credentials. `THROUGH` defaults to today minus two days. The two production web hosts exclude the native Measurement Protocol bridge. The script checks metadata first, lists missing registrations and rejects incomplete reports. For a historical check, `2026-11-16 2026-12-13` should reproduce 784 completed ends / 1,512 starts and 288 completers / 609 starters.

- **[Seven-mode Studio](../PRODUCT-EXPERIMENTS.md#studio-seven).** Use `web` over the full event-date window, including muted starts and fallbacks. Count only `breathing_session_end` with `reason=completed`. Divide its `eventCount` by start events and its `totalUsers` by starters. Divide starters by `page_viewed_breathing` users. Compare distinct `player_mute_toggled` users with both flags true / starters against the last 14 complete pre-release days. Null means missing coverage. Never sum users across rows. For breakdowns use `eventName`, `customEvent:reason`, `customEvent:sound`, `customEvent:sound_preset`, `customEvent:mode`, `deviceCategory` and `sessionSourceMedium`. Separate muted starts. The dashboard's start-to-end ratio includes pauses.
- **[Drone](../PRODUCT-EXPERIMENTS.md#ambient-studio).** Use `studio` for starts in the window, following their outcomes through `THROUGH` by the pinned Lisbon `practice_day`. The start and every cumulative end carry the same initial exposure. Keep `sound=studio`, preset `ambient` or `deep`, and `duration >= 300`. Drone is `soundscape=ambient`. A later mute, score change or resume never moves a start. Ignore pauses and mode switches. Never sum `seconds_elapsed` or join by GA session ID.
- Report raw counts and standardize both completion rates to the pooled start mix for exact mode × duration cells where both scores have starts. Each cell's weight is its share of all starts in those shared cells. With fewer than 100 matched starts on either side the result is inconclusive. Otherwise compare `deltaPp` (Drone minus Melodic) with +3 pp. Selection is voluntary. Record the follow-up cutoff because a paused practice can finish later.
