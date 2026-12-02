---
name: verify-deepbreathing-mobile
description: Verify the Deep Breathing iOS mobile app (apps/mobile, Expo + React Native + "use dom" WebView) on a real iOS Simulator using T3 device tools and agent-device. Never use Expo web as proof of native behavior.
---

# Verify Deep Breathing mobile (iOS Simulator)

Proves native behavior of `apps/mobile` (`com.deepbreathing.app`) on an iOS Simulator watched by the user in T3 Code's Device panel. Never accept Expo web (`expo start --web`) or unit tests alone as proof of native RN, `"use dom"` WebView, `SecureStore`, haptics/audio, or `InfoPlist.strings` localization.

## Launch

1. **Start isolated Metro** (for a debug/dev-client build; skip if testing an embedded EAS `simulator` Release `.app` bundle):
   ```sh
   node .claude/skills/verify-deepbreathing-mobile/bin/metro.mjs launch
   ```
   Wait for `packager-status:running` on `127.0.0.1:8081` (override port with `DBE_MOBILE_METRO_PORT` if 8081 is occupied).
2. **Open an iOS Simulator through T3 Code device tools** (never launch/drive UI with raw `xcrun simctl`):
   - Call `device_list` to get `hostId` and `deviceId` (e.g. `iPhone 17 Pro`).
   - Call `device_open` with both; save the returned bound `agent-device` executable path (`$AD`).
3. **Ensure `com.deepbreathing.app` is installed:**
   ```sh
   "$AD" apps | grep com.deepbreathing.app
   ```
   If missing, build and install once via `pnpm --dir apps/mobile exec expo run:ios --no-bundler` (or install an EAS `simulator` `.app` via `"$AD" install com.deepbreathing.app <path-to-.app>`).
4. **Open the app bound to Metro:**
   ```sh
   "$AD" open com.deepbreathing.app --relaunch --metro-port 8081
   ```

## Doctor

Run before the first drive and after any failure:

```sh
node .claude/skills/verify-deepbreathing-mobile/bin/metro.mjs health
"$AD" snapshot -i
```

Healthy means:
- Metro reports `packager-status:running` on the recorded PID/port.
- `"$AD" snapshot -i` returns interactive app nodes (`com.deepbreathing.app`) with **no** React Native redbox/warning overlay. If an overlay reports a React Native JS/Native version mismatch (e.g. an older binary on the simulator after an Expo upgrade), rebuild and install the current native binary with `pnpm --dir apps/mobile exec expo run:ios --device <deviceId> --no-bundler`, then relaunch via `"$AD" open com.deepbreathing.app --relaunch --metro-port 8081`. Do not blindly dismiss a real crash.

## Drive

Always prefer accessibility refs (`@eN`) from `"$AD" snapshot -i` over screen coordinates:

```sh
"$AD" snapshot -i
"$AD" press @eN --settle
"$AD" settings appearance dark   # or light
```

See [`features/README.md`](features/README.md) for the mapped journeys:
- Breathing session (orb start/pause/phase transition inside `"use dom"` WebView)
- Mode library & controls (`ModeLibrarySheet`, duration chips 1/3/5/10 min, speed slider, mute)
- Completion summary & optional account sheet (`CompletionSummary`, `AccountSheet`)
- Runtime localization & marketing screenshot audit (`de-DE`, `ja-JP`, `pl-PL`)

## Evidence

- Save screenshots into `.claude/skills/verify-deepbreathing-mobile/evidence/` (gitignored):
  ```sh
  mkdir -p .claude/skills/verify-deepbreathing-mobile/evidence
  "$AD" screenshot --pixel-density 3 .claude/skills/verify-deepbreathing-mobile/evidence/<name>.png
  ```
- Also call `device_screenshot` or inspect the saved PNG directly before reporting ready.
- **Visual inspection gate:** Check every captured PNG for redboxes, clipped labels, CJK glyph rendering, safe-area overlaps, and dark/light contrast. Never treat `file` dimension/RGB checks as visual proof.
- **Retention & delivery:** Follow `~/.agents/skills/review-delivery/SKILL.md`. Copy retained screenshots outside disposable worktrees before cleanup/handoff, confirm they are readable and nonempty after cleanup, and embed them inline in chat (`![caption](/abs/path.png)`) and in the PR description.

## Cleanup

```sh
node .claude/skills/verify-deepbreathing-mobile/bin/metro.mjs cleanup
```

Stops only the Metro process group recorded in `.claude/skills/verify-deepbreathing-mobile/run/metro.json` and preserves `.claude/skills/verify-deepbreathing-mobile/evidence/`. Never kill `node` or `Simulator` by process name. Run cleanup after failed runs too.

## Helpers

| Script | Purpose |
|---|---|
| `node .claude/skills/verify-deepbreathing-mobile/bin/metro.mjs launch\|health\|cleanup` | Start, doctor-check, and stop isolated Expo Metro (`127.0.0.1:8081`). |

## Feature map

See [`features/README.md`](features/README.md) for user-POV verification recipes across all mapped mobile surfaces.

## Verified host gotchas

- **RN version mismatch on pre-installed simulator binary:** If `snapshot -i` reports `React Native version mismatch` (e.g. simulator has an older RN binary after an Expo upgrade), uninstall the stale app (`xcrun simctl uninstall <deviceId> com.deepbreathing.app`) and rebuild/install a matching simulator `.app`:
  ```sh
  pnpm install --frozen-lockfile
  pnpm --dir apps/mobile exec expo prebuild --platform ios --clean --no-install
  (cd apps/mobile/ios && pod install && xcodebuild -workspace DeepBreathing.xcworkspace -scheme DeepBreathing -configuration Debug -sdk iphonesimulator -destination "id=<deviceId>" -derivedDataPath build CODE_SIGNING_ALLOWED=NO build)
  "$AD" install com.deepbreathing.app "$PWD/apps/mobile/ios/build/Build/Products/Debug-iphonesimulator/DeepBreathing.app"
  ```
- **CocoaPods + Ruby 4.0:** `pod install` requires Homebrew CocoaPods `>= 1.17.0` (`brew upgrade cocoapods`) on Ruby 4.0; older CocoaPods `1.16.x` crashes in `activesupport-7.2.3` (`unknown keyword: quirks_mode`).
- **Stale `node_modules` after rebasing (`cross-spawn`):** Always run `pnpm install --frozen-lockfile` after pulling `main` — a stale `cross-spawn@8` in `node_modules` breaks `@expo/spawn-async` (`cross_spawn_1.default is not a function`), causing both `expo run:ios`'s Xcode check and `[Expo] Configure project` to fail.
- **EAS `simulator` alternative:** If you prefer a Release simulator binary (`__DEV__ === false`, no Metro needed), build with `eas build --platform ios --profile simulator` and install via `"$AD" install com.deepbreathing.app <path-to-.app>`.
