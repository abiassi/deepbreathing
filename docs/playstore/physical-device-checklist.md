# Android physical-device checks

Record date, tester, model, Android version, build/version code, Play track, locale and pass/fail evidence for each run. Include a lower-end phone and a current Android release. Use disposable test data and redact identifiers. Retest failures on the exact candidate.

## Install and identity

- [ ] Install from Google Play on a clean device. Check launcher icon, splash, first launch and the back gesture. Repeat after updating from the previous build and check saved preferences.
- [ ] Decline analytics. As a guest, start, pause, resume and finish a guided exercise offline. Reopen and verify local totals without sign-in.
- [ ] On the Play-installed build, cancel Google OAuth and verify guest access remains. Retry, complete the browser callback and confirm the account survives restart. Verify sync on the web, then sign out and check account isolation.
- [ ] On an authorized test account, exercise deletion from Account and separately via the support link. Verify no deletion before email confirmation, then confirm removal of synced data and check what remains locally.

## Sound, interruptions and accessibility

- [ ] Start audible cues. Switch apps and lock the screen for several phases. Verify continuous timing, foreground playback indication and clean stop at session end. Unlock and check the summary appears once.
- [ ] Connect and disconnect Bluetooth headphones mid-session. Check routing, volume and speaker fallback. Take a call and start another media app. Verify audio focus yields, no overlapping cues and predictable recovery.
- [ ] Test silent mode, Do Not Disturb, zero media volume, in-app mute and disabled vibration separately. Check haptics respect user settings and visual cues still work.
- [ ] With TalkBack, navigate consent, technique selection, start/pause/stop, summary and Account. Check labels, focus order, modal dismissal and phase announcements without repeated countdown chatter.
- [ ] At maximum font and display scaling, check all actions remain readable and reachable. Enable reduced motion, restart and verify the phase and timing remain clear without relying on animation.
- [ ] Switch through en-US, es-ES, pt-BR, fr-FR, de-DE, ja-JP, it-IT, nl-NL, pl-PL and sv-SE. Check consent, practice, summary, Account and help links for clipping, missing strings and unintended fallback.

## Analytics consent

Use authorized network observations and, where available, a matching instrumented test build for local storage checks. Record only event names and whether an ID exists.

- [ ] Before choosing and after declining, verify no requests to `/api/v1/analytics` and no analytics ID. Repeat after restart.
- [ ] Grant consent via Account → Privacy choices. Verify subsequent session events use a random installation ID and contain no name, email or account ID.
- [ ] Choose Turn analytics off in the same menu. Verify the ID is removed, no further events are sent after restart and practice still works. Grant again and check a new ID is used.
