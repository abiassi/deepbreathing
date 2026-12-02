# Runtime Localization & Store Screenshots

## Sub-features
- In-app localized strings across all supported locales (`en`, `es`, `pt`, `fr`, `de`, `ja`, `it`, `nl`, `pl`, `sv`).
- Live locale switching without remounting the `"use dom"` WebView.
- Localized raw captures (`docs/appstore/screenshots/raw/<locale>/`) and 8-bit RGB marketing frames.

## How to get to it (user POV)
Switch the app language in Settings (or launch under a non-English iOS locale) and verify orb labels, mode names, and sheets render cleanly with no truncation or missing glyphs.

## Driving it with agent-device
1. Open the language picker, switch to worst-case locales (`de-DE` for text expansion, `ja-JP` for CJK glyphs, `pl-PL` for plurals).
2. Confirm the `"use dom"` WebView updates `<html lang>` and copy reactively without killing an active session.
3. Relaunch with `"$AD" open com.deepbreathing.app --relaunch --metro-port 8081` and confirm the locale override persists across relaunch.
4. Capture screenshots and visually inspect every PNG (no stray bezels, clipped labels, or tofu glyphs).

## Gotchas
- iOS localization requires both `expo-localization` `supportedLocales` (`CFBundleLocalizations`) and `app.json` `locales` (`InfoPlist.strings`).
- Never upload shared English fallback captures for non-EN App Store storefronts.
