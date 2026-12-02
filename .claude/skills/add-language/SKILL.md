---
name: add-language
description: Native-i18n language onboarding and English-sync workflow for deepbreathingexercises.com — keywords first, regional safety checks, agent translation, Astra copy review, compile, OG registry, and local SEO audit.
argument-hint: [locale-code] (e.g. nl-NL, pl-PL, sv-SE, ko-KR)
disable-model-invocation: true
---

# Add or Sync a Language on deepbreathingexercises.com

Repository-owned native-i18n workflow for adding a full 56-route language or syncing English copy changes across all locales. No external translation service or paid SEO suite is required.

**CRITICAL ORDER: Keywords + Glossary + Regional Safety Pack BEFORE translation.** Pinned keywords drive localized SEO titles, H1s, and meta descriptions; regional safety packs prevent US-only crisis/emergency numbers (`988`, `911`) from leaking into non-US pages.

See [`docs/native-i18n/PIPELINE.md`](../../../docs/native-i18n/PIPELINE.md) for the full architecture reference.

---

## Workflow A: Onboard a New Language (`$ARGUMENTS`)

### Phase 1: Register Locale & Verify Safety Pack

1. Verify official country-specific **emergency** and **24/7 crisis/suicide helpline** numbers from authoritative local/government sources before adding the locale.
2. Add one entry to `src/i18n/locales.json` with:
   - `code` (BCP-47, e.g. `"nl-NL"`), `id` (`"nl-nl"`), `language` (`"nl"`), `routePrefix` (`"nl"`), `hreflang` (language-only `"nl"` unless maintaining distinct regional variants), `htmlLang` (`"nl-NL"`), `direction` (`"ltr"` or `"rtl"`), `label`, `nativeLabel`, `shortLabel`, `homeLabel`
   - `nativePublicationDefault: true` (full 56-route rollout)
   - `source: "pipeline"`
   - `regionalSafety`: `{ country, emergencyNumber, emergencyLabel, crisisHotlineNumber, crisisHotlineName }`
3. For non-Latin scripts: Korean (`ko`) and Traditional Chinese (`zh-TW`) work out of the box via on-demand Google Fonts TTF subset loading in `src/lib/og-fonts.ts` (`selectNotoOgFont` + `fetchNotoOgFontSubset`, with optional local `assets/og-fonts/` override). For other non-Latin scripts (e.g. Arabic, Cyrillic, Thai), wire the script regex in `src/lib/og-fonts.ts` (`selectNotoOgFont`) rather than checking in multi-MiB TTFs into `og-fonts-static.ts`. (For `rtl`, audit Tailwind spacing/directional classes and the orb controls.)
4. Scaffold locale files:
   ```bash
   pnpm i18n:extract
   pnpm i18n:init <locale-id>
   ```
   This creates `src/i18n/locales/<locale-id>/`:
   - `glossary.json`, `keywords.json`
   - `core.json`, `breathe.json`, `use-cases.json`, `guides.json`, `tools.json`
   - `runtime-phrases.json`, `languages-page.json`

### Phase 2: Keyword Research & Glossary (BEFORE translating)

5. Populate initial localized seed queries in `src/i18n/locales/<locale-id>/keywords.json` based on each route's actual English H1/intent in `src/i18n/source/en-us.json` (never guess from slugs).
6. Run localized Google Autocomplete (+ optional DataForSEO volume check if `DATAFORSEO_LOGIN`/`DATAFORSEO_PASSWORD` are configured):
   ```bash
   pnpm i18n:keywords <locale-id> --out tmp/keywords-<locale-id>.json
   # Optional PAYG exact volumes:
   pnpm i18n:keywords <locale-id> --dataforseo --out tmp/keywords-<locale-id>.json
   ```
7. Inspect live SERP competition and finalize:
   - `src/i18n/locales/<locale-id>/glossary.json` (lock consistent native terms for every breathing technique and UI concept)
   - `src/i18n/locales/<locale-id>/keywords.json` (`primaryKeyword` + `secondaryKeywords` per route)

### Phase 3: Translate in Parallel Agent Batches

8. Translate the 7 JSON files under `src/i18n/locales/<locale-id>/` (can be split cleanly across parallel Codex/agent workers by file: `core` + `tools` + `runtime-phrases` + `languages-page`, `breathe`, `use-cases`, `guides`).
   - Preserve `sourceHash` verbatim from `src/i18n/source/en-us.json`.
   - Inject each route's pinned `primaryKeyword` naturally into `meta.title` (≤65 chars, no doubled site name), `hero.title` / H1, and `meta.description` (≤160 chars).
   - Keep all `{placeholders}`, markdown link URLs `[label](url)`, HTML tags, and protected symbols (`→`, `%`, numbers) intact.
   - On `/for/anxiety` (`regionalSafety: "crisis"`) and `/for/panic-attacks` (`regionalSafety: "emergency"`), replace US `988`/`911` with the locale's verified `regionalSafety` numbers from `locales.json`.

### Phase 4: Astra Final Copy Review

9. Run a dedicated copy-review pass (e.g. `gpt-6.2-astra`) across the new locale's files checking:
   - SEO titles & meta descriptions (native phrasing, pinned keyword placement, truncation limits)
   - Natural idiomatic copy (no literal calques, consistent register & glossary terms)
   - Safety disclaimers, medical-claim boundaries, and local crisis/emergency hotline accuracy
   - Interactive orb/player controls (`runtime-phrases.json`) for brevity and UI fit

### Phase 5: Compile, OG Registry, and Verification Gates

10. Compile bundles and regenerate server loaders + locale types + mobile phrase tables:
    ```bash
    pnpm i18n:compile
    pnpm run check:native-i18n
    node scripts/i18n/build-native-i18n-inventory.mjs
    ```
11. Run tests, typecheck, build, OG registry regeneration, and local SEO audit:
    ```bash
    pnpm typecheck
    pnpm test
    pnpm exec next build
    pnpm og:registry
    pnpm exec next build
    pnpm seo:audit --strict
    ```
12. Browser smoke test and visual proof on top rendered localized routes (`/`, `/breathing-visualizer`, `/breathe/tummo`, `/for/anxiety`, `/languages` switcher) confirming localized HTML, `lang`, self-canonical, reciprocal hreflang, and working controls. Capture and visually inspect a screenshot of at least one localized breathing-orb page (verifying control labels don't wrap or clip at desktop and 375px mobile) and inspect a sampled generated localized OG PNG from `.next`/build output for glyph and diacritic rendering (no tofu or clipping).
13. Log the release in `docs/SEO-EXPERIMENTS.md` with pinned launch date, GSC/GA4 baselines, and Day-28 / Day-56 review criteria.
14. Sync `docs/indexing-queue.md` to the canonical sitemap. Preserve existing **Indexed**, **GSC**, and **Bing** cells. Leave those cells blank for new URLs.
15. IndexNow runs automatically on every Vercel `postbuild`. Only run manual `pnpm indexnow:submit` when you want an explicit targeted ping after confirming the rollout in the deployed sitemap:
    ```bash
    pnpm indexnow:submit --locales nl,pl,sv --include-languages --dry-run
    ```
    Replace the example prefixes with the ones you launched. For an expansion of an existing locale, use `--urls <file>` with one changed canonical URL per line. Review the batch before running it with `--live` in place of `--dry-run`. Record the result in the release notes.

### Phase 6: Mobile & App Store Surfaces (when shipping mobile support)

16. Add `mobile.json` + reviewed mode catalog entries alongside the web locale files and regenerate mobile TS modules via `pnpm i18n:compile`.
17. Update `apps/mobile/app.json` (`expo-localization` `supportedLocales` + `locales` `InfoPlist.strings` JSON).
18. Add a `noindex` `/<locale>/ios-privacy` route (keeping static `/ios-privacy.html` HTTP 200 for legacy binaries).
19. Add `docs/appstore/localizations/<asc-locale>.json` (explicitly mapping registry locale → ASC shortcode, e.g. `ja-JP` → `ja`), render CJK-safe 8-bit RGB marketing screenshots, visually inspect them, and only add the locale to `LIVE_LOCALIZED_APP_STORE_LOCALES` in `src/components/app-store-promotion.tsx` once the storefront + binary are live.

---

## Workflow B: Sync After English Copy Changes or New English Pages

Whenever English pages or UI strings change:

```bash
pnpm i18n:extract
pnpm i18n:diff --write
```

Check the PR's **Report translation drift** summary for per-locale counts. The
non-blocking `.github/workflows/i18n-drift-check.yml` workflow also logs affected
keys where available.

1. Review `tmp/i18n-diff/` for every added, modified, or removed message key across all locales.
2. Translate ONLY the delta keys into each locale's source files under `src/i18n/locales/<locale-id>/` (preserving existing untouched/locked SEO winners).
3. Run an Astra copy check on the changed strings, then compile and verify:
   ```bash
   pnpm i18n:compile
   pnpm run check:native-i18n
   pnpm typecheck && pnpm test && pnpm exec next build && pnpm seo:audit --strict
   ```

$ARGUMENTS
