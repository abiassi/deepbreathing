# Completion Summary & Optional Account

## Sub-features
- `CompletionSummary` shown after a completed timed session (sessions and minutes tracked locally without login).
- `AccountSheet` / `AuthActions` offering optional Apple or Google sign-in, session sync, and account deletion handoff.

## How to get to it (user POV)
Complete a 1-minute session to see the completion summary, or tap the account button to open `AccountSheet`.

## Driving it with agent-device
1. From `"$AD" snapshot -i`, press the account button ref.
2. Confirm `AccountSheet` opens showing optional sign-in controls and that dismissing it returns cleanly to guest breathing.
3. Capture `evidence/mobile-account-sheet.png`.

## Gotchas
- Sign-in must remain strictly optional (no login wall on launch).
- `session-sync-client.ts` clears `resonance_settings` on sign-out (`clearMirror()`) and merges it on sign-in; device-local preferences (like locale override) must live in a separate AsyncStorage key so sign-out never wipes them.
- Full Apple/Google OAuth sign-in requires live credentials and is `verified-unreachable` in an unsigned simulator build without test credentials.
