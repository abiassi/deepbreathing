# Mobile (`apps/mobile`)

- Read versioned Expo SDK 58 docs (`https://docs.expo.dev/versions/v58.0.0/`) before changing native/Expo APIs.
- Follow `.claude/skills/verify-deepbreathing-mobile/SKILL.md` for iOS Simulator verification. Never accept Expo web as proof of native RN, `"use dom"` WebView, `SecureStore`, or `InfoPlist.strings`; visually inspect rendered PNGs.
- Keep device-local prefs (e.g. locale override) out of `resonance_settings` (`clearMirror()` wipes it on sign-out). Never freeze dynamic WebView props like `locale` in `useState` or remount `"use dom"` on prop changes.
- Keep `"Deep Breathing"` as brand wordmark and `ct=dbe_website` unsplit across locales. EAS `simulator` is a Release build (`__DEV__ === false`); ASC `READY_FOR_DISTRIBUTION` records are read-only.
