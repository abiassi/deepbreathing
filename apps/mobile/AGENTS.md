# Expo HAS CHANGED

Read the exact versioned docs at https://docs.expo.dev/versions/v58.0.0/ before writing any code.

## Mobile & App Store Connect constraints

- **Verification skill:** Follow `.claude/skills/verify-deepbreathing-mobile/SKILL.md` for iOS Simulator verification. Never accept Expo web as proof of native RN, `"use dom"` WebView, `SecureStore`, or `InfoPlist.strings` behavior.
- **No OTA (`expo-updates` is not installed):** Every mobile UI/copy fix requires a native binary build + App Review. Bundle all ready in-app locales in one binary; gate store listings and web `AppStorePromotion` banners independently.
- **Keep device-local preferences out of `resonance_settings`:** `BreathingExperience.tsx` rewrites `resonance_settings` wholesale, and `session-sync-client.ts` clears it on sign-out (`clearMirror()`) and posts `mergeState.settings` to `/api/v1/sync/merge` on sign-in. Store device-scoped settings (e.g. locale override) under a dedicated AsyncStorage key.
- **Expo DOM (`"use dom"`) WebView reactivity:** Never freeze dynamic props like `locale` in `useState`. Update `<html lang>`, `dir`, and copy reactively without remounting the WebView (remounting kills active sessions and audio).
- **iOS localization requires two Expo config surfaces:** Both `expo-localization` `supportedLocales` (`CFBundleLocalizations` — unlocks App Store "Languages" and per-app iOS Language Settings) and `app.json` `locales` (`.lproj/InfoPlist.strings` — system prompts and `CFBundleDisplayName`).
- **Single i18n compiler, no `packages/i18n` workspace package:** Extend `scripts/i18n/pipeline/generate-modules.mjs` to emit plain statically imported TS into `apps/mobile` so Metro / `"use dom"` never pulls in Next `server-only` loaders or needs `transpilePackages`. Keep App Store transcreation in `docs/appstore/localizations/` outside `validate.mjs`'s 1:1 `sourceHash` rules.
- **Brand & regional localization policy:** Keep `"Deep Breathing"` as the brand wordmark across locales (`Deep Breathing: <localized descriptor>` in App Store Name; `"Deep Breathing"` for `CFBundleDisplayName`). Differentiate regional storefronts (`es-MX` vs `es-ES`, `pt-PT` vs `pt-BR`, `fr-CA` vs `fr-FR`) where text/tone materially differs.
- **App Store Connect & attribution quirks:**
  - Keywords limit is **100 UTF-8 bytes** (not characters — critical for CJK); **NFC-normalize** before counting or uploading.
  - Keep `ct=dbe_website` unsplit across locales; splitting drops below Apple's 5-install privacy threshold.
  - EAS `simulator` profile is a **Release** build (`__DEV__` is false).
  - ASC `READY_FOR_DISTRIBUTION` versions/app-infos are read-only; `--apply` requires an editable version first.
  - Marketing screenshots require 8-bit RGB (no alpha) and vendored CJK fonts (Latin-only system fonts break JA/CJK).
- **Visual self-inspection before handoff:** Never treat `file` dimension/RGB checks as proof for generated screenshots or marketing frames. Visually inspect rendered PNGs (corners, bezels, CJK glyphs, text truncation) before posting them as ready.
