---
name: add-language
description: Native-i18n language onboarding and EN-copy sync for deepbreathingexercises.com.
argument-hint: [locale-code] (e.g. nl-NL, pl-PL, sv-SE, ko-KR)
disable-model-invocation: true
---

# Add or Sync a Language

Ref: `docs/native-i18n/PIPELINE.md`. **Order gate:** Keywords + Glossary + Regional Safety Pack **before** translation; never leak US `988`/`911` into non-US locales.

## Workflow A: Onboard (`$ARGUMENTS`)

1. **Register & safety:** Verify official local emergency + 24/7 crisis helplines. Add to `src/i18n/locales.json` (`source: "pipeline"`, `nativePublicationDefault: true`, `regionalSafety`). Non-Latin OG fonts: `ko`/`zh-TW` work via `src/lib/og-fonts.ts`; wire other scripts in `selectNotoOgFont` (never commit TTFs to `og-fonts-static.ts`). Scaffold: `pnpm i18n:extract && pnpm i18n:init <locale-id>`.
2. **Keywords & glossary:** Seed `keywords.json` from `src/i18n/source/en-us.json` (never guess from slugs). Run `pnpm i18n:keywords <locale-id> --out tmp/keywords-<locale-id>.json` (`--dataforseo` optional), inspect SERPs, lock `glossary.json` + `keywords.json`.
3. **Translate & Astra review:** Translate the 7 JSONs in `src/i18n/locales/<locale-id>/`. Preserve `sourceHash`, `{placeholders}`, markdown URLs, HTML tags. Put `primaryKeyword` in `meta.title` (≤65 chars, no doubled site name), H1, `meta.description` (≤160 chars). Use verified `regionalSafety` numbers on `/for/anxiety` & `/for/panic-attacks`. Run Astra copy review (SEO, idiom, crisis accuracy, `runtime-phrases.json` fit).
4. **Compile, OG & gates:**
   ```bash
   pnpm i18n:compile && pnpm run check:native-i18n && node scripts/i18n/build-native-i18n-inventory.mjs
   pnpm typecheck && pnpm test
   pnpm exec next build && pnpm og:registry && pnpm exec next build && pnpm seo:audit --strict
   ```
   Smoke-test `/`, `/breathing-visualizer`, `/breathe/tummo`, `/for/anxiety`, `/languages` (`lang`, canonical, hreflang); inspect desktop+375px orb PNG and localized OG PNG. Log in `docs/SEO-EXPERIMENTS.md`; sync `docs/indexing-queue.md` (keep existing cells; new rows blank). Optional post-deploy IndexNow: `pnpm indexnow:submit --locales <prefixes> --include-languages --dry-run` (`--urls <file>` for partials; check before `--live`).
5. **Mobile & App Store:** Add `mobile.json` + mode catalog, re-run `pnpm i18n:compile`, update `apps/mobile/app.json` (`supportedLocales`, `InfoPlist.strings`), add `noindex` `/<locale>/ios-privacy` (keep `/ios-privacy.html` 200), add `docs/appstore/localizations/<asc-locale>.json`, inspect 8-bit RGB screenshots; flip `LIVE_LOCALIZED_APP_STORE_LOCALES` only once `READY_FOR_SALE`.

## Workflow B: Sync EN Copy Change

1. **Legacy-catalog (`es`, `pt`, `fr`, `de`, `ja`):** update `src/i18n/content/breathe/manual/*.json`; check `src/i18n/content/proof/manifest.json` + `scripts/tests/i18n-structured-mapping.test.mjs`.
2. **Pipeline (`src/i18n/locales/*/`):** `pnpm i18n:extract && pnpm i18n:diff --write`; translate only delta keys in `tmp/i18n-diff/` (keep `sourceHash` + locked SEO winners).
3. **Verify:** Astra copy check on deltas, then `pnpm i18n:compile && pnpm run check:native-i18n && pnpm typecheck && pnpm test && pnpm exec next build && pnpm seo:audit --strict`.

$ARGUMENTS
