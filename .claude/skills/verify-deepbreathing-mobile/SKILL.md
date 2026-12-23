---
name: verify-deepbreathing-mobile
description: Verify apps/mobile on a real iOS Simulator via T3 device tools and agent-device. Never use Expo web as native proof.
---

# Verify Deep Breathing Mobile (iOS Simulator)

Proves `apps/mobile` (`com.deepbreathing.app`) on an iOS Simulator in T3's Device panel. **Never** accept Expo web or unit tests alone as proof of native RN, `"use dom"` WebView, `SecureStore`, haptics/audio, or `InfoPlist.strings`.

## Launch, Doctor & Drive

1. **Metro** (skip for embedded Release `.app`; override 8081 via `DBE_MOBILE_METRO_PORT`): `node .claude/skills/verify-deepbreathing-mobile/bin/metro.mjs launch`
2. **Simulator** (never drive UI with raw `xcrun simctl`): `device_list` → `device_open(hostId, deviceId)` → save bound `agent-device` path (`$AD`).
3. **Install & open:** `"$AD" apps | grep com.deepbreathing.app` (missing: `pnpm --dir apps/mobile exec expo run:ios --no-bundler` or `"$AD" install com.deepbreathing.app <path-to-.app>`), then `"$AD" open com.deepbreathing.app --relaunch --metro-port 8081`.
4. **Doctor:** `node .claude/skills/verify-deepbreathing-mobile/bin/metro.mjs health` + `"$AD" snapshot -i` (confirm `packager-status:running`, interactive nodes, no RN redbox).
5. **Drive:** Prefer `@eN` refs (`"$AD" press @eN --settle`, `"$AD" settings appearance dark|light`). Recipes: [`features/README.md`](features/README.md).

## Quality Gates

- **Launch / persistence / dark-mode changes:** Verify on a **`Release-iphonesimulator`** build (`__DEV__ === false`) + **30fps dark-mode white-flash check** on cold launch.
- **New or changed animations:** Run a **read-only Fable `.mp4` frame critique** and expose a **single pace multiplier constant** before human sign-off.

## Evidence & Cleanup

```sh
mkdir -p .claude/skills/verify-deepbreathing-mobile/evidence
"$AD" screenshot --pixel-density 3 .claude/skills/verify-deepbreathing-mobile/evidence/<name>.png
node .claude/skills/verify-deepbreathing-mobile/bin/metro.mjs cleanup
```

- Inspect every PNG (redboxes, clipping, CJK glyphs, safe areas, contrast); follow `~/.agents/skills/review-delivery/SKILL.md` (copy outside worktrees; embed inline in chat).
- Run `metro.mjs cleanup` after failures. **Never** kill `node` or `Simulator` by name.

## Host Gotchas

- **RN version mismatch:** `xcrun simctl uninstall <deviceId> com.deepbreathing.app`, then `pnpm install --frozen-lockfile && pnpm --dir apps/mobile exec expo prebuild --platform ios --clean --no-install`, build in `apps/mobile/ios` (`pod install && xcodebuild -workspace DeepBreathing.xcworkspace -scheme DeepBreathing -configuration Debug -sdk iphonesimulator -destination "id=<deviceId>" -derivedDataPath build CODE_SIGNING_ALLOWED=NO build`), and `"$AD" install com.deepbreathing.app apps/mobile/ios/build/Build/Products/Debug-iphonesimulator/DeepBreathing.app`.
- **CocoaPods + Ruby 4.0:** Homebrew CocoaPods `>= 1.17.0`. **Post-rebase `cross-spawn`:** `pnpm install --frozen-lockfile`.
- **Release simulator `.app`:** `xcodebuild -configuration Release -sdk iphonesimulator ... CODE_SIGNING_ALLOWED=NO` or `eas build --platform ios --profile simulator` → `"$AD" install`.
- **Release app dies at launch with `Code Signature Invalid`:** an unsigned build can carry a framework with a broken signature. Copy the `.app`, run `codesign --force --sign -` on each item in `Frameworks/` and then on the app, and install the copy.
- **Swift file added to or removed from a local module:** run `pod install` in `apps/mobile/ios` before building, or Xcode keeps the old file list.
- **`pnpm test` fails on the native i18n inventory after a local iOS build:** the test also scans `apps/mobile/ios/build`. Move or delete `apps/mobile/ios` before running it.
