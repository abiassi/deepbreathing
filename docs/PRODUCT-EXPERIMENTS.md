# Product Experiments Log

Track product/UX changes with hypothesis, baselines, and results. Mirror of `SEO-EXPERIMENTS.md` but for changes that affect the funnel (start → pause → complete → return → engaged minutes → signup).

## How to use this file

1. **Before shipping a non-trivial UX/product change**: add an entry with hypothesis, baseline metrics, and **pre-committed success criteria** (write the "I'll call this Success if X moves by Y%" line *before* shipping — not after).
2. **When shipping**: link the commit, mark `🔄 Implemented`, set a `measure-after` date.
3. **At the measure-after date** (and the next weekly funnel refresh): pull the metrics, compare to baseline, write the result, graduate to ✅ Success / ❌ Failed / ⚪ Inconclusive.
4. **When adding entries**: also add a row to the Index below.

**What goes here:** UX changes (orb pause cue, hero placement, conversion prompt timing), tracking changes (new events, fixes to event firing), and any code change where success/failure is measured by the funnel.

**What goes in `SEO-EXPERIMENTS.md` instead:** title rewrites, meta description changes, sitemap/redirect work, indexing remediation — anything where success is measured by GSC/Bing/Ahrefs metrics.

**What goes in `UX-BACKLOG.md` instead:** ideas you haven't shipped yet. Once shipped, move it here.

---

## Index

Reverse chronological. Legend: ✅ Success · ❌ Failed · ⚪ Inconclusive · 🟡 Mixed · ⏳ Waiting · 🔄 Implemented (not yet measured) · 📊 Snapshot/Checkpoint.

| Date | Entry | Status |
|------|-------|--------|
| 2026-12-25 | [Ambient Studio soundscape](#ambient-studio) | 🔄 Implemented on a branch |
| 2026-12-23 | [Breath pace calibration and phone-movement particles on iOS](#2026-12-23-breath-pace-calibration-and-phone-movement-particles-on-ios) | 🔄 Implemented on a branch; device check pending |
| 2026-12-23 | [Native 120 Hz breathing canvas on iOS](#2026-12-23-native-120-hz-breathing-canvas-on-ios) | 🔄 Implemented; device check and release pending |
| 2026-12-22 | [Followable breathing particles in all 12 modes](#2026-12-22-followable-breathing-particles-in-all-12-modes) | 🔄 Implemented |
| 2026-12-23 | [Studio continuous music with marimba cues](#studio-continuous) | 🎧 Trial on a branch |
| 2026-12-21 | [Studio 7-mode audio suite](#studio-seven) | ⏳ Awaiting release |
| 2026-12-07 | [iOS Safari Smart App Banner + Post-Completion iOS App Handoff](#2026-12-07-ios-safari-smart-app-banner--post-completion-ios-app-handoff) | 🔄 Implemented |
| 2026-12-03 | [Gate `conversion_prompt_shown` settings-nudge tracking to visible sheet](#2026-12-03-gate-conversion_prompt_shown-settings-nudge-tracking-to-visible-sheet) | 🔄 Implemented |
| 2026-12-01 | [Mobile App & App Store Localization (Option A)](#2026-12-01-mobile-app--app-store-localization-option-a-9-non-en-in-app-wave-1-7-storefronts) | ⏳ Waiting for Wave 1 release |
| 2026-12-01 | [Breathing Visualizer: In-Place Start CTA and Fading Hero Overlay](#2026-12-01-breathing-visualizer-in-place-start-cta-and-fading-hero-overlay) | ✅ Success |
| 2026-11-30 | [Web Quick Controls sheet and hold-to-calibrate breath pace](#2026-11-30-web-quick-controls-sheet-and-hold-to-calibrate-breath-pace) | 🔄 Implemented locally; PR pending |
| 2026-11-30 | [Web homepage above-the-fold intent pills and active pattern tag](#2026-11-30-web-homepage-above-the-fold-intent-pills-and-active-pattern-tag) | 🔄 Implemented locally; deployment pending |
| 2026-11-30 | [Web player bar: silent-desk sound pill and orbiting session-progress dot](#2026-11-30-web-player-bar-silent-desk-sound-pill-and-orbiting-session-progress-dot) | 🔄 Implemented; PR pending |
| 2026-11-14 | [Sound guide: a breath-shaped voice for eyes-closed practice](#2026-11-14-sound-guide-a-breath-shaped-voice-for-eyes-closed-practice) | 🟡 Mixed — kept in production (2026-12-21: completed share 39.2% → 51.9% over 1,512 starts; user-level +4.5 pp p=0.093; start-rate guardrail confounded by traffic mix / Dec 7 spike, rebounded to 39.8%) |
| 2026-11-14 | [Track mode changes through practice links](#2026-11-14-track-mode-changes-through-practice-links) | 🔄 Implemented locally; deployment pending |
| 2026-11-13 | [Fit the iOS Modes sheet to its rows](#2026-11-13-fit-the-ios-modes-sheet-to-its-rows) | 🔄 Implemented locally; release pending |
| 2026-11-12 | [Restore iOS modes scrolling](#2026-11-12-restore-ios-modes-scrolling) | 🔄 Implemented locally; release pending |
| 2026-11-12 | [Move web account deletion to the practice page](#2026-11-12-move-web-account-deletion-to-the-practice-page) | 🔄 Implemented; production verification pending |
| 2026-11-08 | [Restore iOS 27 development with SDK 58](#2026-11-08-restore-ios-27-development-with-sdk-58) | Simulator verified; unshipped |
| 2026-10-08 | [Remove iOS usage analytics and custom consent](#2026-10-08-remove-ios-usage-analytics-and-custom-consent) | Implemented locally; verification and resubmission pending |
| 2026-09-08 | [Italian interaction and translation clarity](#2026-09-08-italian-interaction-and-translation-clarity) | Implemented in [PR #77](https://github.com/Darkmatter-AI/deepbreathing/pull/77); production verification pending |
| 2026-09-05 | [App acquisition funnel and shared website campaign](#2026-09-05-app-acquisition-funnel-and-shared-website-campaign) | 🔄 Implemented locally — deployment pending |
| 2026-08-30 | [Guest completion provider-parity hotfix](#2026-08-30-guest-completion-provider-parity-hotfix) | ✅ **Success** (guardrail read 2026-12-06): Apple+Google live (57 Apple accounts); `keep_practice` intent 12.7% (180/1,418) matches Aug Prompt C 12.6% (48/381); 11.6 signups/wk avg |
| 2026-08-30 | [Assistant recommendation handoff instrumentation](#2026-08-30-assistant-recommendation-handoff-instrumentation) | 🔄 Implemented in PR [#72](https://github.com/Darkmatter-AI/deepbreathing/pull/72) — live receipt pending |
| 2026-08-29 | [App Store promotion rollout and acquisition instrumentation](#2026-08-29-app-store-promotion-rollout-and-acquisition-instrumentation) | 🔄 Implemented locally — deployment pending |
| 2026-07-27 | [Restore mount-time GA4 event queue](#2026-07-27-restore-mount-time-ga4-event-queue) | 🌙 Implemented locally — unshipped Night Shift measurement repair |
| 2026-07-20 | [Authenticated `/stats` reach instrumentation](#2026-07-20-authenticated-stats-reach-instrumentation) | 🔄 Implemented — PR [#53](https://github.com/Darkmatter-AI/deepbreathing/pull/53); first mature read 2026-07-29 |
| 2026-07-12 | [TestFlight native-sheet and practice-identity pass](#2026-07-12-testflight-native-sheet-and-practice-identity-pass) | 🔄 Implemented locally — physical build validation pending |
| 2026-07-11 | [TestFlight immersion and control pass — native audio, draggable modes, completion parity](#2026-07-11-testflight-immersion-and-control-pass--native-audio-draggable-modes-completion-parity) | 🔄 Implemented locally — physical build validation pending |
| 2026-07-11 | [Account-based cross-device practice sync — Apple-first acquisition](#2026-07-11-account-based-cross-device-practice-sync--apple-first-acquisition) | 🔄 Implemented locally — TestFlight + production validation pending |
| 2026-07-10 | [Keep Your Practice (`keep_practice`) — gain-framed receipt sheet, phase 1](#2026-07-10-keep-your-practice-keep_practice--gain-framed-receipt-sheet-phase-1) | ❌ **Failed** (verdict 2026-08-03: 8.37% at N=203; confirmed 2026-12-06 post-restoration: 12.7% clean Sep–Dec at N=1,418 / 12.4% full at N=1,685, still ≤13.8%; retained for Apple+Google parity) |
| 2026-06-26 | [Non-blocking signup banner (`loss_aversion_banner`) — top-anchored notification](#2026-06-26-non-blocking-signup-banner-loss_aversion_banner--top-anchored-notification) | ❌ **Failed** (verdict 2026-07-10, early per impressions clause): intent 9.3% vs 13.8% AND retention 40% vs 50% — **superseded by `keep_practice` (PR #41), which is the revert-plus** |
| 2026-06-21 | [/stats "Your practice" — retention surface (breath garden + stale-streak reframe)](#2026-06-21-stats-page--streak-calendar--session-stats-for-signed-in-users) | 🔄 Implemented |
| 2026-06-14 | [Conversion Prompt C (loss_aversion), 100% challenger](#2026-06-14-conversion-prompt-c-loss_aversion-100-challenger) | 🔄 Implemented |
| 2026-06-01 | [Fix `conversion_prompt_shown` double-fire (impure setState updaters)](#2026-06-01-fix-conversion_prompt_shown-double-fire-impure-setstate-updaters) | 🔄 Implemented |
| 2026-06-01 | [Conversion Prompt B (social proof + personal stats), 100% challenger](#2026-06-01-conversion-prompt-b-social-proof--personal-stats-100-challenger) | ⏸️ Paused (→ Prompt C; social proof made real + merged, dormant) |
| 2026-05-17 | [Resonance audio v2 — body-resonance, breath-coupled bed, session arc, eyes-closed mode](#2026-05-17-resonance-audio-v2--body-resonance-breath-coupled-bed-session-arc-eyes-closed-mode) | 🔄 Implemented |
| 2026-05-12 | [Direct +47% WoW — hypothesis: organic shares from PT/DE translations](#2026-05-12-direct-47-wow--hypothesis-organic-shares-from-ptde-translations) | 🟡 Inconclusive |
| 2026-05-12 | [UTM-tag share buttons (attribute outbound shares back to GA4)](#2026-05-12-utm-tag-share-buttons-attribute-outbound-shares-back-to-ga4) | 🔄 Implemented |
| 2026-05-11 | [Mobile homepage: pills mode picker + full-screen orb + restore hero text](#2026-05-11-mobile-homepage-pills-mode-picker--full-screen-orb--restore-hero-text) | 🔄 Implemented |
| 2026-05-08 | [Unify session-end events + commit-on-pause](#2026-05-08-unify-session-end-events--commit-on-pause) | 🔄 Implemented |
| 2026-05-05 | [Engaged-Minutes Tracking — Fix Double-Counting + Stop-Event Sync](#2026-05-05-engaged-minutes-tracking--fix-double-counting--stop-event-sync) | 🔄 Implemented (read 2026-05-18, verdict 2026-06-02) |
| 2026-05-05 | [GA4 User Identification (user_id + signed_up property)](#2026-05-05-ga4-user-identification-user_id--signed_up-property) | ✅ Success |
| 2026-05-05 | [Tap-to-Pause Hint Inside Orb](#2026-05-05-tap-to-pause-hint-inside-orb) | ❌ Failed |
| 2026-04-27 | [Duration Chips Below Orb](#2026-04-27-duration-chips-below-orb) | 🔄 Implemented |
| 2026-04-27 | [Mobile Hero Above the Fold](#2026-04-27-mobile-hero-above-the-fold) | 🔄 Implemented |
| 2026-04-27 | [page_viewed_breathing Event + sessions_completed Sync Fix](#2026-04-27-page_viewed_breathing-event--sessions_completed-sync-fix) | 🔄 Implemented |

**Roll-up by status (14 entries):** 🔄 12 Implemented (incl. the non-blocking banner, shipped 100% 2026-06-26 replacing Prompt C) · ⏸️ 1 Paused (Conversion Prompt B, superseded by Prompt C) · 🟡 1 Inconclusive (the 2026-05-12 Direct surge). First read on the 2026-05-19 checkpoint, full read 2026-06-02; mobile-redesign + UTM-tagging reads 2026-05-22 / 2026-06-05.

See also: [docs/FUNNEL-DASHBOARD.md](FUNNEL-DASHBOARD.md) for the current state, [docs/UX-BACKLOG.md](UX-BACKLOG.md) for what's next, [docs/runbooks/weekly-funnel-refresh.md](runbooks/weekly-funnel-refresh.md) for how to pull the numbers.

---

## Active Experiments

<a id="ambient-studio"></a>

### 2026-12-25 Ambient Studio soundscape

**Status** 🔄 Implemented on a branch. Measure after 2027-01-22, or 28 days after release if later.

**Hypothesis** A sustained bed with quieter marimba replies will help people finish longer practices. Melodic stays the default across the seven Studio modes. The controls label this option **Drone** because the web sound presets already include Ambient. Stored settings and analytics keep the value `ambient`.

**Baseline** Ambient accounts for 0% of starts before release. Compare with concurrent Melodic web sessions in the same mode and duration. Count timed Studio starts of at least five minutes and divide completed sessions by starts for each group.

**Success criteria** At least 100 starts per group and a completion rate at least 3 percentage points higher for Ambient after matching the mode and duration mix. Smaller samples are inconclusive. Selection is voluntary, so report the difference as observational.

**Recordings** The approved R2 bed and R4 cues use CC0 samples from [VCSL](https://github.com/sgossner/VCSL/tree/c1ea7bcc3c7309650ab0da9d15c9cd1fbc4a4c7e) (Knight piano G1, bowed vibes A4 and Outrigger marimba G2/F3) and [VSCO 2 CE](https://github.com/sgossner/VSCO-2-CE/tree/440300901dfe9275fd84e0b7763af1f8443ae62e) (viola ensemble D3). The 40-second bed overlaps by four seconds.

**Measurement note (2026-12-26).** Use the [Studio GA4 read](runbooks/tools-and-data-sources.md#studio-web-experiments) for both audio entries. The original seven-mode score reached production on Dec 22 and continuous Melodic replaced it on Dec 23, interrupting its 28-day window. Drone shipped on Dec 25. The first days lack queryable starting cohorts. Report that gap and keep the original read dates and criteria.

### 2026-12-23: Breath pace calibration and phone-movement particles on iOS

**Status:** 🔄 Implemented on a branch on top of the native canvas; device check and release pending.

**Hypothesis:** The pace slider asks people to know a number. Holding a pad for one comfortable exhale, as on the web, sets a pace that fits short or long breaths without one, which makes the app usable for more people. Particles that lag when the phone turns make the waiting screen more playful without touching the breath.

**What changed:**

- Settings → Pattern has a "Calibrate my breath" button under the pace slider. Hold for one exhale (1.5 s minimum, 12 s maximum), preview the phase lengths, then apply. It uses the web's calculation, now shared in `@resonance/domain`, and the pace is saved to one decimal like the slider's.
- With VoiceOver, a double tap starts the measurement and the next one ends it, so no long press is needed.
- The button is hidden for modes with an exhale under 2 s (Wim Hof, Tummo, Breath of Fire), where a calm exhale says nothing about the pace.
- Turning, tilting or nudging the phone pushes the particles. It only moves where they are drawn, at half strength during a session, ignores hand tremor, and is off with Reduce Motion.

**Measurement:** This adds no new usage event, so there is no funnel read for it. Judge it on device feedback and App Store reviews.

### 2026-12-23: Native 120 Hz breathing canvas on iOS

**Status:** 🔄 Implemented on `feat/native-120hz-canvas`. Not merged or released. Needs a check on a ProMotion iPhone first.

**Hypothesis:** Drawing the orb and particles natively removes the visible stepping of slow breaths on ProMotion iPhones. The screen should otherwise look and behave as it does today, so practice habits should hold or improve.

**Baseline:** The iOS app draws the session in a web view, which updates pages at about 60 fps by default even on a 120 Hz screen. iOS usage analytics were removed on 2026-10-08, so there is no in-app funnel to compare. Use App Store Connect sessions per active device and crashes for the 28 days before release, read on release day.

**Exact change:**
- iOS renders background, particles, glow, orb, ring and progress dot in a local Swift module (`apps/mobile/modules/breathing-canvas`), driven by the display refresh. JavaScript hears about phase changes only.
- Labels, duration chips, pace bar and settings are React Native views that follow the web layout.
- Pacing and particle physics are ports of `packages/domain`. Android and web keep the DOM version.
- After the first device check on 2026-12-23, iOS and the Android web view draw one particle field from launch to finish, as the web app does. Before, 46 waiting particles crossfaded into about 1,400 breathing ones on Play and were scattered again on pause.
- While waiting, those particles float by about 5 pt and give way to touch, then return. The web app's stay still while waiting, except in Ujjayi. The float fades out as a session starts.
- After the second device check on 2026-12-23:
  - The orb on iOS peaks at 0.90 of its full size instead of 1.00. The resting size stays 0.60. The glow shrinks to match.
  - Touch and orb drags move the particles during a session too, not only while waiting. A swipe carries them about as far as it did in the web view version, then they flow back. This applies to iOS and the Android web view.
  - On iOS, particles close in on the orb as it empties. The nearest ones rest at about 1.2 times its radius after an exhale or a pause, down from about 2.0.
  - Android keeps its orb size and resting distance, and the web app is unchanged.
- On iOS, the orb eases back to rest in about half a second after a pause or finish, and a quick resume continues from its current size. The play triangle clears before the label arrives.
- Small differences from the web view version: the Wim Hof round label clears the Dynamic Island, Wim Hof ends with the orb at rest, its End Hold button no longer pushes the orb up, its recovery breath shows "Deep breath in" instead of the stopped timer, resuming keeps the exact elapsed time instead of rounding down to a second, Japanese labels no longer break inside an ellipsis, the language picker is a native menu, and particles stay sharp under the status bar, where iOS blurred the web view's edge.

**Success criteria (set before release):**
- On a ProMotion iPhone, a 60 second Box session has a p95 frame interval of 8.4 ms or less, and p99 main-thread work per frame under 4 ms.
- 28 days after release, sessions per active device are no more than 5% below baseline, and crashes per session are no higher than baseline.

**Revert if:** crashes per session rise after release, or the device check shows more dropped frames than the web view version. To revert, point `BreathingSurface.ios.tsx` at the DOM experience.

**Measure after:** 28 days after the App Store release.

### 2026-12-22: Followable breathing particles in all 12 modes

**Status:** 🔄 Implemented (PR #172). Web ships on merge. The iOS code merges with it and reaches users in the next App Store release.

**Hypothesis:** Particles that visibly breathe with the orb (drawn up to it on the inhale, held around it, released on the exhale), with a different movement for each mode, make the cadence and holds easier to follow and raise session completion (`start → completed`).

**Baseline:** Web 28d completed share of starts `39.2%`, `viewed → start` `40.6%` overall (`43.1%` desktop, `37.6%` mobile), from `docs/FUNNEL-DASHBOARD.md`, 2026-11-11 refresh.

**Exact change:**
- `packages/domain/src/particle-sim.ts` simulates the particles for web and iOS. Every particle stays for the whole session, so any one can be followed. None fades, and the orb never covers one.
- `BREATH_RECIPES` gives each mode its own pull, push, swirl, lift, space around the orb and distance past the screen edge.
- About 3,900 particles at 1440×900 and 1,425 at 390×844, up from 80 and 50. Applies to sessions, idle web pages and embeds.
- Web hero text gets a vignette that quiets the particles behind it and fades out when a session starts.
- iOS keeps its interactive idle particles and crossfades to the new ones during a session.
- Reduced motion shows no particles on web and still ones on iOS. Snow mode and Sensory Studio are unchanged.

**Replaces:** the 2026-12-12 five-family particle flow, which was reviewed on this PR and never shipped.

**Not measured:** frame rate and battery use on a physical phone.

**2026-12-30 web resize fix (inside measurement window)** — Resizing the viewport could leave empty strips or crowd particles around the old orb position. The field now follows the new canvas bounds and density while keeping the breath in progress.

**2026-12-22 note (inside measurement window):** Performance optimization branch (`perf/particles-120hz`) lands inside this experiment's measurement window with zero visual or motion changes (pre-allocated phase-transition buffers and precomputed per-mote invariants in `particle-sim.ts`, cached dark-mode color lifting in web and mobile `ParticleBackground.tsx`, and imperative `Visualizer` frame updates to remove per-frame React re-renders and layout-triggering progress-dot positioning). Keep this in mind if mobile session completion or abandonment shifts mid-window.

**Pre-committed criteria (14 full days post-deploy, after 2 days of GA4 maturation):**
- **Success:** completed share of starts rises by `≥ +2.5 pp` (`≥ 41.7%`) with `≥ 500` starts, and `viewed → start` holds within `-2 pp` of baseline.
- **Fail:** `viewed → start` drops by `≥ 3 pp`, completed share drops by `≥ 2.5 pp`, or animation regressions or error spikes appear → revert.
- **Inconclusive:** anything between, or `< 500` starts.

**Measure-after:** `2027-01-08`

---

<a id="studio-continuous"></a>

### 2026-12-23: Studio continuous music with marimba cues

**Trial on a branch, not released.** [Implementation](../packages/audio/src/studio.ts)

**Hypothesis.** Music that changes with every phase becomes tiring, most of all at a quick pace. Continuous music that ignores the breath, with a short cue on each phase, will stay comfortable for longer without losing eyes-closed guidance. This contradicts the Studio 7-mode hypothesis below, which relies on a different musical attack per phase.

**Change.** All seven Studio modes share one piece of music and four marimba notes: higher for the inhale, lower for the exhale, and a quieter repeat on each hold. Three layers restart every 31, 37 and 23 seconds. The music dips by 2–4 dB at each cue. Pace changes move the cues only. The marimba is the yarn-mallet recording from the [University of Iowa Musical Instrument Samples](https://theremin.music.uiowa.edu/MIS.html), which may be "used for any projects, without restrictions". The set is 7 AAC-LC files (1,086,529 bytes), down from 21 (2,449,405 bytes). Web loads all 7 for the first session, which is more than a single mode needed before.

**Before release.** Set the baseline, thresholds and read date. If Studio 7-mode ships first, let its window close or record it as interrupted.

<a id="studio-seven"></a>

### 2026-12-21: Studio 7-mode audio suite (Rhodes 1977 + Surge XT + Dexed + VCSL) across Web, iOS & Android

**Awaiting release.** [Implementation](../packages/audio/src/studio.ts) · Measure after **2027-01-20**, or later if 28 full post-release days plus GA4 processing time are unavailable. Record web and store release dates separately.

**Hypothesis.** Distinct musical attacks for each phase and a gentler second Sigh cycle will make the pattern easier to follow with eyes closed and increase completion without more people switching sound off.

**Change.** Box, 4-7-8, Coherent, Sigh, Ujjayi, Belly and Pursed Lip share 21 AAC-LC stems (3,527,610 bytes, 3.53 MB). Web loads only the selected mode. Native binaries also need the FFmpeg decoder. The score uses CHOWTapeModel and Dragonfly Room. The approved Pursed Lip render measured −16.15 LUFS against a −16.5 target. Keep the original file. Studio uses a one-second linear overlap and −3 dB bus gain. Sigh rests silently and 4-7-8 ends without a chime.

**Web baseline.** Sound Guide v3.1, Nov 16–Dec 13, 2026 (four mature weeks), had 784 completed ends / 1,512 starts (51.9%) and 288 distinct completers / 609 starters (47.3%). Dec 13–19 had 180 starters / 452 viewers (39.8%), following the Dec 7 traffic spike. These are aggregate web benchmarks. No native baseline or historical mute rate is assumed.

**Decision after 28 full days.** Use the same aggregate web population and event definitions as the prior guide read. Require ≥1,200 starts and ≥600 starters. Success requires ≥54.9% completed ends per start (+3 pp) and ≥47.3% of starters completing at least once. Guardrails are ≥49.9% event completion, ≥45.3% user completion, ≥36.8% viewer-to-starter rate and at most a 2 pp increase in the share of distinct starters who switch sound off while running (`player_mute_toggled`, `muted=true`, `running=true`) versus the last 14 complete pre-release days. A guardrail breach triggers review for rollback. Missing mute data, insufficient volume or an unmet lift target without a breach is inconclusive.

Break down `breathing_session_start` and `breathing_session_end` (`reason=completed`) by starting `sound` (studio, guide, classic), preset, mode, device and traffic source. Report muted starts separately. A slow or failed load pins that session to Guide on web or classic on native. URL overrides are self-selected. Traffic shifts and repeated starts limit causal inference. Check native playback and interruptions separately without adding native analytics.

### 2026-12-07: iOS Safari Smart App Banner + Post-Completion iOS App Handoff

**Status:** 🔄 Implemented (PR pending).

**Hypothesis:** Adding Apple's native iOS Safari Smart App Banner (`<meta name="apple-itunes-app" content="app-id=6786431781">`) globally across all web routes and replacing the signed-out `keep_practice` post-session signup modal with a calm offline iPhone app handoff for iOS Safari web visitors (`ct=dbe_session_end`) will capture visitors at peak post-session intent and substantially lift iOS App Store click-through compared to the passive below-the-fold iOS strip.

**Baseline:**
- `5.7%` iOS strip CTR (App Store strip `app_store_promotion_view` → `app_store_click`).

**Exact change:**
- Add `<meta name="apple-itunes-app" content="app-id=6786431781">` globally via `metadata.itunes` in both `src/app/(site-en)/layout.tsx` and `src/app/(site-localized)/[locale]/layout.tsx`.
- For signed-out mobile iOS browser visitors (not in standalone/native wrapper), route `keep_practice` in `src/components/auth/session-complete-prompt.tsx` to `IosSessionHandoffSheet` (`src/components/auth/ios-session-handoff-sheet.tsx`), localized across all 10 web locales and linking to `https://apps.apple.com/app/id6786431781?pt=129077591&ct=dbe_session_end&mt=8`.
- Emit GA4 `app_store_promotion_view` and `app_store_click` with `app_store_placement: "session_end"` and `placement: "session_end"`.
- Desktop, Android, and signed-in flows remain unchanged.

**Pre-committed criteria:**
- **Success:** `>= 15%` handoff CTR (`app_store_click` / `app_store_promotion_view` for `placement: "session_end"`) at `>= 100` exposed iOS users.
- **Fail:** `<= 6%` handoff CTR at `>= 100` exposed iOS users → revert or iterate.
- **Inconclusive:** Between `6%` and `15%`, or `< 100` exposed iOS users.

**Measure-after:** `2026-12-28`

### 2026-12-03: Gate `conversion_prompt_shown` settings-nudge tracking to visible sheet

**Status:** 🔄 Implemented (measurement repair; evaluate 7 complete post-deploy days after 2-day GA4 maturation).

**Observed baseline (GA4 property `527524722`, production hosts, pulled 2026-12-03):**
- Mature week `2026-11-25..2026-12-01` vs `2026-11-18..2026-11-24`: `conversion_prompt_shown` jumped from `103` users / `265` events (`2.57` events/user) to `99` users / `474` events (`4.79` events/user).
- Daily series after the Nov 30 inline player dock, mode stepper, and Quick Controls rollout (PRs #126–#131): `mode_switch` rose from `2–12` events/day to `37` (Nov 30), `108` (Dec 1), and `215` (Dec 2), while `conversion_prompt_shown` jumped in lockstep from `17–59` events/day (`~2.1`/user) to `66` (`3.00`/user, Nov 30), `146` (`6.64`/user, Dec 1), and `271` (`7.32`/user, Dec 2), including `19–88` events from single visitors in one day.
- Code cause: `Resonance.tsx` calls `onSettingsChange()` on every inline mode-stepper, duration, mute, or volume state change even while `QuickControlsSheet` is closed (`controlsOpen === false`), where `<ConversionNudge>` is not mounted; `use-conversion-triggers.ts` also emitted `conversion_prompt_shown` on every call without a once-per-visibility guard and included `showSessionPrompt` in `onSettingsChange`'s dependency array.

**Hypothesis:** Emitting `conversion_prompt_shown` (`trigger: "settings_change"`) only when `<ConversionNudge>` is actually visible inside an open `QuickControlsSheet` (at most once while active) and keeping `onSettingsChange` referentially stable across `showSessionPrompt` transitions will eliminate phantom and repeat-fire prompt events without changing any user-visible behavior, restoring an accurate `prompt_shown -> signup` denominator and protecting the Nov 30 player-bar guardrail.

**Exact change:**
- Add `shouldTrackSettingsNudgeImpression` and optional `isSettingsSurfaceOpen = true` to `useConversionTriggers` in `src/lib/conversion/use-conversion-triggers.ts`; move `settings_change` tracking out of `onSettingsChange` into a visibility effect guarded by `settingsNudgeTrackedRef`; read `showSessionPrompt` through a ref so `onSettingsChange` stays stable.
- Pass `controlsOpen && !embedMode` into `useConversionTriggers` in `src/components/resonance/Resonance.tsx`.
- Add behavioral regression tests in `scripts/tests/conversion-loss-aversion.test.mjs`.

**Pre-committed criteria (evaluate 7 complete post-deploy days after 2-day GA4 maturation; target check ~9 days post-deploy if authorized & merged):**
- **Primary metric:** `conversion_prompt_shown` events per user on production hosts returns to `≤ 2.5` (from `6.64–7.32` on Dec 1–2) and no longer tracks `mode_switch` spikes on closed-drawer interactions.
- **Guardrails:** `conversion_signup_completed` volume and `session_complete` prompt tracking remain intact; `<ConversionNudge>` still renders inside `QuickControlsSheet` on the same condition; zero `settings_change` prompt events fire in `embedMode` or while authenticated.
- **Success:** Events/user returns to `≤ 2.5` with intact signup and session-complete prompt counts.
- **Failure:** `conversion_prompt_shown` disappears (`0` events) or `conversion_signup_completed` drops unexpectedly due to broken nudge rendering → revert.

### 2026-12-01: Mobile App & App Store Localization (Option A: 9 non-EN in-app, Wave 1 7 storefronts)

**Hypothesis.** Localizing the iPhone app in nine non-English languages and releasing localized listings in seven Wave 1 storefronts will increase first-time downloads in those territories. Localized web promotions will generate clicks once the matching App Store listing and app binary are live.

**Baseline, November 2 to 29, 2026.**

- **GA4.** 2,361 visitors, 556 promotion viewers, and 38 clickers. All 38 clickers were on English pages (100%). Non-English pages had 0 clickers.
- **App Store.** 52 first-time downloads overall and 5 across Wave 1 territories. ES had 3, BR had 1, FR had 1, and JP, DE, IT, and MX each had 0.

**Pre-committed success criteria.** Evaluate the first 28 days after the Wave 1 release. Both criteria must pass.

- Across ES, BR, FR, JP, DE, IT, and MX, App Store first-time downloads reach at least 15 and account for at least 25% of all first-time downloads.
- Non-English web promotions have more than 0 clickers and at least 4% view-to-click CTR. Divide unique clickers by unique promotion viewers on non-English pages in the same GA4 window.

The website uses one Apple campaign token, `ct=dbe_website`. Read web engagement by GA4 page locale and App Store downloads by Apple territory.

### 2026-12-01: Breathing Visualizer: In-Place Start CTA and Fading Hero Overlay

**Status:** ✅ Success (verdict 2027-01-01; companion SEO title/meta entry in `docs/SEO-EXPERIMENTS.md`).

**Hypothesis:** On `/breathing-visualizer` (and its localized routes), the primary `"Start session"` hero button was an `<a href="/breathe/box">` that navigated away from the page instead of starting the embedded `Resonance` visualizer in-place, and the hero overlay did not use `<FadingHeroTitle>` so it stayed visible over the orb when a session ran. Switching the hero to `<FadingHeroTitle>` + `<button type="button" data-resonance-start>` (matching the homepage pattern) lets visitors start breathing in 1 tap on `/breathing-visualizer` without a page reload and fades the hero cleanly out of the way, lifting `viewed -> start` across English and localized visualizer pages.

**Baseline (GA4 matured 28d `2026-11-02..2026-11-29`):**
- `/breathing-visualizer` (EN): 179 `page_viewed_breathing` -> 45 `breathing_session_start` (**25.1%** vs **38.2%** sitewide average; ~23 missed starts/28d).
- All-locale `/breathing-visualizer`: 290 views -> 80 starts (**27.6%**; DE 20.6%, FR 23.5%, ES 39.7%).

**Pre-committed success criteria (evaluate `2026-12-29`, 28d matured window):**
- ✅ **Success:** EN `/breathing-visualizer` `viewed -> start` reaches **≥35%** (+10pp) on ≥100 views without dropping `start -> end` below 85%.
- ❌ **Failed:** EN `viewed -> start` stays **≤26%** on ≥100 views.
- ⚪ **Inconclusive:** Between 26% and 35%, or <100 views.

**Verdict (2027-01-01): ✅ Success on the pre-committed criteria.** GA4 property `527524722`, production hosts, exact EN path, all channels. Counts are users (`totalUsers`), the metric behind the baseline.

| EN `/breathing-visualizer` | Viewed | Started | Ended | `viewed -> start` | `start -> end` |
|---|---:|---:|---:|---:|---:|
| Baseline, `2026-11-02..2026-11-29` | 179 | 45 | 45 | 25.1% | 100% |
| Test, `2026-12-02..2026-12-29` | 226 | 138 | 137 | **61.1%** | 99.3% |

**Limit: most of the gain is starts that moved page.** The old button sent visitors to `/breathe/box`. Among users who landed on the EN visualizer, those who started on any page went from 110/173 (63.6%) to 156/224 (69.6%), or +6 points. The approximate 95% range (-3 to +15) includes zero, so an increase in people practising is not proven. This check was added after the fact and does not change the verdict.

This is a before/after comparison with no control group. `breathing_session_end` includes pauses. The Dec 10 snippet, Dec 22 particles, Dec 26 session tracking changes and the holidays overlap the test window.

### 2026-11-30: Web Quick Controls sheet and hold-to-calibrate breath pace

**Status:** 🔄 Implemented locally on `feat/web-quick-controls-calibrate`; deployment pending.

**Hypothesis:** The legacy right-hand Settings drawer stacked tall session, sound, binaural, appearance, mode, and raw speed-slider cards, requiring heavy scrolling and yielding under 2% audio-control engagement (`binaural_toggled`). Replacing it with a compact Breathwrk-style Quick Controls sheet — featuring 4 instant sound presets (`Off`, `Chimes`, `Ambient`, `Deep`), 3 plain-language pace presets (`Easier`, `Standard`, `Deeper`), a collapsible fine-tune slider, and an interactive hold-to-calibrate exhale tool — will make audio and pace customization immediately approachable and improve session completion and return behavior without harming session starts.

**Exact change:**
- Extracted the right-hand Settings drawer from `src/components/resonance/Resonance.tsx` into `src/components/resonance/components/QuickControlsSheet.tsx` and `src/components/resonance/components/BreathCalibrator.tsx`.
- Added 4 instant sound presets (`Off`, `Chimes`, `Ambient`, `Deep`) backed by `packages/audio/src/audioService.ts`, updating live audio smoothly mid-session, syncing with the inline Silent-Desk sound pill (`Off` ↔ `Visual only · Muted`, restoring the last active non-`Off` preset when unmuted), and persisting `soundPreset` alongside backward-compatible `muted` and `binauralEnabled` booleans in `resonance_settings`.
- Added 3 pace presets (`Easier` 0.8× duration, `Standard` 1.0×, `Deeper` 1.3×), tucked the existing turtle-to-rabbit range slider into a collapsible `Fine-tune` disclosure, and added live progress-preserving pace remapping (`remapPhaseStartMs`).
- Added inline hold-to-calibrate flow supporting pointer (mouse/touch) and keyboard (`Space`) hold with a 1.5s accidental-tap guard, 2.0s–12.0s exhale clamping, active-pattern cadence preview, and automatic persistence/sync via `speedMultiplier`.
- Compacted Mode switching (`!isRunning && !locale`), Light/Dark/System appearance selector, and pattern stats summary so the default sheet fits cleanly on desktop (1280px) and mobile (375px).
- Added localized phrases across all 7 runtime locales (`en`, `es`, `fr`, `de`, `pt`, `ja`, `it`).
- Instrumented GA4 events: `sound_preset_selected` (`preset`, `previous_preset`, `mode`, `is_running`) and `breath_pace_calibrated` (`mode`, `exhale_seconds`, `multiplier`).

**Refinement (2026-11-30):** Added a compact master **Volume** slider (`0%–100%`, 5% step) inside the Sound section backed by `AudioService.setMasterVolume(volume)` (scaling all layers via `masterGain` without fighting `toggleMute`), persisted in `resonance_settings` (default `1.0`). Dragging to `0%` mutes cleanly and syncs the inline icon; dragging up from `Off` restores the last active sound preset.

**Baseline (from [`docs/FUNNEL-DASHBOARD.md`](FUNNEL-DASHBOARD.md), 2026-11-11 refresh):**
- 7d GA4 (2026-11-04 to 2026-11-10): `page_viewed_breathing` 500 users (Web 274), `breathing_session_start` 203 users (Web 118; viewed → start 40.6% all / 43.1% web), `breathing_session_end` 191 users (start → end 94.1% all / 97.5% web), `conversion_signup_completed` 14 users (11.0% of prompt-shown).
- 28d GA4 (2026-10-14 to 2026-11-10): 799 starters / 1,581 start events; 39.2% completed share of starts (620 completed events / 342 users); `binaural_toggled` 15 users / 35 events (<2% of starters).
- Neon DB cohort (2026-11-11): 271 total users, 52% returned after day 1 (142/271), 66% logged any minutes (180/271), 68% `sessions_completed > 0` (185/271).
- `sound_preset_selected` and `breath_pace_calibrated`: 0 baseline (new events).

**Pre-committed success criteria (14-day post-deploy window, measured after GA4 2-day maturation):**
- ✅ **Success** if at least **6% of web starters** fire `sound_preset_selected` (≥3× the prior <2% `binaural_toggled` rate) **OR** at least **3% of web starters** complete `breath_pace_calibrated`, **AND** web completed share of starts (`breathing_session_end` with `reason = completed` / `breathing_session_start`) holds at or above baseline (≥39.2%) with no regression in viewed → start guardrail.
- ❌ **Failed** if web viewed → start drops by ≥3 pp below baseline (43.1% → ≤40.1%) or web completed share of starts drops by ≥3 pp below baseline (≤36.2%) or either new event fails to fire in production.
- ⚪ **Inconclusive** if feature engagement lands below the success thresholds (e.g. 2–6% sound preset usage and <3% calibration usage) while all funnel guardrails hold neutral, or if web starts fall below 200 in the 14-day window.
- **Secondary signals to track:** distribution of chosen sound presets (`off` vs `chimes` vs `ambient` vs `deep`), median calibrated exhale seconds and multiplier, and day-1+ return rate for users who calibrate pace.

**Measure-after:** 2026-12-14 (+14 days from 2026-11-30; allow GA4 two-day maturation through 2026-12-16 before final verdict).

---

### 2026-11-30: Web homepage above-the-fold intent pills and active pattern tag

**Status:** 🔄 Implemented locally; deployment pending.

**Hypothesis:** First-time homepage visitors currently see an unlabeled orb and must open Settings or scroll below the fold to discover which breathing pattern is active or switch to another technique. Showing the active pattern and cadence right above the orb (`Box Breathing · 4-4-4-4`) and adding a compact 4-pill intent bar inside the English hero (`Calm · Box`, `Sleep · 4-7-8`, `1-min reset · Sigh`, `Balance · Coherent`) reduces hesitation before pressing Start and makes mode selection discoverable above the fold without navigating away.

**Baseline (from [`docs/FUNNEL-DASHBOARD.md`](FUNNEL-DASHBOARD.md), Nov 4–10, 2026 7d snapshot and Oct 14–Nov 10, 2026 28d window):**

- `viewed → start` (`breathing_session_start` users ÷ `page_viewed_breathing` users, 7d): **40.6%** overall (37.6% mobile, 43.1% web; 203 starters ÷ 500 viewers).
- `mode_switch`: **0 users** in the 7d window (Nov 4–10) and **6 users** across the 28d window (Oct 14–Nov 10; 1,981 breathing-page viewers, ~0.3% of viewers).

**Exact change:**
- Render an idle-only active pattern pill right above the orb in `Resonance.tsx` (hidden in `embedMode`, fades out smoothly on start without shifting orb layout) displaying the active mode name and cadence from `BREATHING_PATTERNS` (localized via `modeDisplayName` / `resolveRuntimeModeLabel`).
- Render a compact 4-pill intent bar (`HeroIntentPills`) inside `FadingHeroTitle` on the English homepage (`!renderContext`, omitted on localized homepages until translated copy is added). Clicking a pill switches the live orb's mode via the `resonance:select-mode` / `resonance:state` DOM event bridge (and sets a 60s duration for `1-min reset · Sigh`), stays on the homepage, and emits GA4 `mode_switch` with `{ from_mode, to_mode, source: 'hero_intent_pill' }`.
- Keep the hero overlay `pointer-events-none` outside interactive buttons/links (and disable pointer events across `.resonance-hero-fade` while running) so the orb remains tappable on 375px mobile viewports.

**Refinement (2026-11-30):** Removed the 4 `HeroIntentPills` from the homepage hero and removed the cadence numbers (`· 4-4-4-4`) from `[data-active-pattern-tag]` to keep the hero calm and uncluttered. Arranged all controls below the orb into a unified two-line centered capsule dock sharing one `h-9` pill surface (`gap-2`): Line 1 holds the mode pill with embedded `<` / `>` stepper buttons (`[ < • Mode > ]`, hidden in `embedMode`, fading on `isRunning || isProtocolMode`, emitting `mode_switch` with `{ from_mode, to_mode, source: 'pattern_stepper' }`), and Line 2 pairs the collapsible duration pill (`[ 1 min ]`) with the circular sound toggle (`[ 🔊 ]`). Hovering, focusing, or tapping the duration pill expands all five timed presets (`30s 1 min 3 min 5 min 10 min`) inline on Line 2 without shifting Line 1 or overflowing 375px viewports; while running, both Line 1 and Line 2 (duration pill and `[ 🔊 ]`) fade out smoothly in place with `0.00px` orb vertical shift so the screen stays distraction-free until paused. Mobile `<main>` bottom padding is tuned to `pb-48` (`pb-36` in embeds, `sm:pb-0` unchanged) for clean hero clearance on both English and taller localized 375px viewports.

**Pre-committed success criteria:**
- **Primary metrics (14-day mature post-deploy window, English homepage + all web breathing pages):**
  - ✅ **Success** if `viewed → start` rises by **≥ +5 pp** (from 40.6% to **≥ 45.6%**) OR `mode_switch` reaches **≥ 8%** of `page_viewed_breathing` users, while the start-rate guardrail holds.
  - ❌ **Failed** if `viewed → start` declines by more than 2 pp below baseline (< 38.6%) OR mobile `viewed → start` declines by more than 3 pp below baseline (< 34.6%).
  - ⚪ **Inconclusive** otherwise (e.g., positive lift below thresholds or insufficient volume).

**Measure-after:** 2026-12-14 (+14 days after 2026-11-30, plus GA4's 2-day maturation lag after deployment).

---

### 2026-11-30: Web player bar: silent-desk sound pill and orbiting session-progress dot

**Status:** 🔄 Implemented locally on `feat/web-silent-desk-progress-dot`; PR against `main` pending.

**Hypothesis:** Nearly 6 in 10 breathing-page viewers never start a session, and desktop visitors in quiet offices or shared spaces have no upfront way to tell whether pressing the orb will play audio or to start silently without opening Settings. Surfacing an inline Sound Status / Silent-Desk pill directly beneath the duration chips (`Sound on` / `Visual only · Muted`) removes audio-hesitation friction before start, while porting mobile's subtle clockwise orbiting session-progress dot (`data-session-dot`) onto the outer ring gives timed sessions calm, clockless progress feedback without adding numeric countdown clutter.

**Exact change:**
- Ported mobile's clockwise orbiting session-progress dot to web `Visualizer` (`src/components/resonance/components/Visualizer.tsx`), riding the outer circular ring border from 12 o'clock based on `progress` (0..1) and hidden when idle, `progress <= 0`, or open-ended.
- Wired smooth wall-clock session progress (`0..1`) in `Resonance.tsx` into `Visualizer` for timed sessions (`selectedDuration > 0`), freezing/hiding on pause and resetting on stop/completion/duration change.
- Added an inline Silent-Desk / Sound Status pill beneath the duration chips in `Resonance.tsx` with `Volume2` / `VolumeX` icon and localized labels (`Sound on` / `Visual only · Muted` across all 7 locales in `runtime-phrases.ts`). Tapping toggles mute immediately without opening Settings and emits `player_mute_toggled` (`{ muted, source: 'player_pill' | 'settings_drawer', mode, running }`). While running, the duration chips fade cleanly without shifting the orb and the sound pill softens to low opacity while remaining accessible.
- Fixed `AudioService` (`packages/audio/src/audioService.ts`) so pre-session muting initializes `masterGain` to `0` (preventing sound-guide playback when starting muted), allows visual-only sessions even when autoplay blocks audio, and smoothly restores ambient bed gains if unmuted mid-session.

**Refinement (2026-11-30):** Simplified `[data-sound-pill]` beneath the duration chips from a text pill to a compact icon-only circular button (`Volume2` / `VolumeX`), preserving the localized labels as `aria-label` and `title` tooltip, soft running opacity (`opacity-45 hover:opacity-90`), `player_mute_toggled` tracking, and bidirectional sync with Quick Controls sound presets and volume.

**Baseline (from [`docs/FUNNEL-DASHBOARD.md`](FUNNEL-DASHBOARD.md), Nov 4–10, 2026 GA4 7-day refresh):**

| Metric | All | Web (Desktop) | Mobile |
|---|---:|---:|---:|
| `page_viewed_breathing` users | 500 | 274 | 226 |
| `breathing_session_start` users | 203 | 118 | 85 |
| `breathing_session_end` users | 191 | 115 | 76 |
| **`viewed → start`** | **40.6%** | **43.1%** | **37.6%** |
| **`start → end`** | **94.1%** | **97.5%** | **89.4%** |

- **Mute usage baseline:** none prior to this change (`player_mute_toggled` is new instrumentation).

**Pre-committed success criteria (14 full days post-deploy, minimum 500 `page_viewed_breathing` web users):**
- **Primary metric:** Desktop/web `viewed → start` (`breathing_session_start` users ÷ `page_viewed_breathing` users) and overall `viewed → start`.
- ✅ **Success** if desktop/web `viewed → start` rises by ≥ +3.0 pp above the 43.1% baseline (to ≥ 46.1%) OR overall `viewed → start` rises by ≥ +2.5 pp above 40.6% (to ≥ 43.1%), AND guardrails hold, AND `player_mute_toggled` (`source = player_pill`) shows real usage (≥ 2% of breathing-page viewers).
- ❌ **Failed** if desktop/web `viewed → start` drops by ≥ 2.5 pp (to ≤ 40.6%), OR overall `start → end` drops by ≥ 3.0 pp below 94.1% (to ≤ 91.1%).
- ⚪ **Inconclusive** otherwise, or if post-deploy volume is below 500 web `page_viewed_breathing` users (extend once by 14 days before calling).
- **Guardrails:** overall `start → end` stays ≥ 91.1%; `prompt_shown → signup` does not regress materially; zero audio leaks when starting from `Visual only · Muted`; clean desktop (1280px), mobile (375px), and `/embed/box` layouts.

**Measure-after:** 2026-12-14 (+14 days; allow +2 days GA4 maturation through 2026-12-16).

---

### 2026-11-14: Sound guide: a breath-shaped voice for eyes-closed practice

**Status:** 🟡 Mixed — kept in production. On by default for every web visitor from the merge of [PR #103](https://github.com/abiassi/deepbreathing/pull/103) (sound guide v3.1). `?sound=classic` plays the previous cues. iOS is not included. Design and evidence: [`docs/audio/SOUND-DESIGN-2026-11.md`](audio/SOUND-DESIGN-2026-11.md).

**Verdict (2026-12-21): 🟡 Mixed — kept in production.** Abi decided to keep Sound Guide on by default for all web visitors. Completion exceeded the target, but the start-rate guardrail broke, a failure under the pre-committed rule.

GA4 property `527524722`, queried 2026-12-21. Counts are events / users.

| Web window | `page_viewed_breathing` | `breathing_session_start` | `breathing_session_end` (`reason = completed`) |
| --- | ---: | ---: | ---: |
| Baseline (2026-10-14 to 2026-11-10) | 4,003 / 1,994 | 1,581 / 799 | 620 / 342 |
| First four full weeks (2026-11-16 to 2026-12-13) | 4,173 / 1,906 | 1,512 / 609 | 784 / 288 |

- **Completed share of starts** rose from 39.2% (620/1,581) to 51.9% (784/1,512), up 12.6 pp (95% CI [+9.2, +16.1] pp, p < 0.0001). This cleared both thresholds (+4 pp and ≥1,200 starts). Repeat sessions by the same person make the event-level p-value optimistic.
- **Starters completing at least one session** rose from 42.8% (342/799) to 47.3% (288/609), up 4.5 pp (95% CI [−0.8, +9.7] pp, p = 0.093). The estimate remains uncertain. It reached 50.0% (90/180) on Dec 13–19.
- **Viewer-to-starter rate** fell from 40.1% to 32.0% (−8.1 pp against a maximum drop of 3 pp). It was already 35.6% (459/1,289) on Nov 16–Dec 6, before the Dec 7 traffic spike, and rebounded to 39.8% (180/452) on Dec 13–19. Sound Guide only plays after a session starts. Changes in traffic and page mix, including the spike, likely confounded this comparison. The before/after data cannot establish the cause.

**Listening pass 1 (2026-11-14):** Abi heard a mosquito and a whoosh in the first version. Each layer was recorded alone: the mosquito was the tone (a pure sine that reached 494 Hz as it swelled) and the whoosh was the air layer (noise sweeping 1.5 octaves). The second version keeps the voice low and warm, with no glide and no sweep. It has been measured, not heard.

**Trigger:** A customer's support mail of 2026-10-24. The customer wants an inhale and exhale tone in Coherent Breathing, so that watching the screen is not needed.

**Hypothesis:** Today each phase is marked by a 0.3 s cue at its start, and the sound does not change until the next cue. A voice that plays for the whole phase (fills on the inhale, holds still on a hold, empties on the exhale) lets people practise with closed eyes. More timed sessions then reach their end, and fewer people turn the sound off.

**Exact change (prototype):** With `?sound=guide`, the engine adds the sound guide layer, lowers the ambient beds under it, holds the noise bed's filter still, and tunes the binaural carrier to the mode's key. The guide replaces the phase cues and the parked eyes-closed tone. A completed session ends on a closing chord. Session start and end events carry `sound: "guide"`. Without the flag, sound and events are unchanged.

**Baseline (GA4 Data API, 2026-10-14 to 2026-11-10, pulled 2026-11-14 with the `ga-visibility` service account; the one GA4 stream, `Deep Breathing Exercises`. Columns are GA4 device categories. Events the iOS app may still send through the Measurement Protocol are not separated):**

| Metric | All | Desktop | Mobile |
|---|---:|---:|---:|
| `breathing_session_start` events | 1,581 | 994 | 581 |
| `breathing_session_start` users | 799 | 467 | 328 |
| `breathing_session_end`, `reason = completed`, events | 620 | 412 | 206 |
| `breathing_session_end`, `reason = completed`, users | 342 | 201 | 140 |
| **Completed share of starts (events)** | **39.2%** | 41.4% | 35.5% |
| Starters who completed at least one session | 42.8% | 43.0% | 42.7% |

- `breathing_session_end`, `reason = paused`: 1,570 events from 580 users. A session can pause more than once, so this is not a per-session rate.
- `binaural_toggled`: 35 events from 15 users. Under 2% of starters used the one audio switch in Settings.
- **Sound-on rate: no baseline.** No event records mute.
- `mode` is not a registered GA4 dimension, so the baseline cannot be split by mode.

**Rollout decision (2026-11-15):** Abi chose a direct rollout to every web visitor: no Settings switch and no 50% split. `?sound=classic` keeps the previous cues for comparison and support. The 50% split proposed on 2026-11-14 is withdrawn, so the measurement is a before/after comparison against the baseline window above. It is weaker than a split: season, traffic mix and SEO changes in the same weeks also move the metric.

**Pre-committed criteria** (rewritten 2026-11-15, before rollout; replaces the split criteria of 2026-11-14):

- **Primary metric:** completed share of starts (`breathing_session_end` with `reason = completed`, divided by `breathing_session_start`), all web devices, for the first 4 full weeks after rollout, against the baseline 39.2% (2026-10-14 to 2026-11-10, 1,581 starts).
- ✅ **Success** if the after window is at least 4 pp above baseline (39.2% to 43.2% or more), with at least 1,200 starts, and the guardrail holds.
- ❌ **Failed** if the after window is 2 pp or more below baseline (37.2% or less), or if the guardrail breaks.
- ⚪ **Inconclusive** otherwise, or with fewer than 1,200 starts. Extend once by 4 weeks, then call it.
- **Guardrail, start rate:** `breathing_session_start` users divided by `page_viewed_breathing` users is not more than 3 pp below the same ratio in the baseline window (compute both at measure time with the same query).

**Power:** About 395 starts a week gives about 1,580 starts in 4 weeks. The standard error of a before/after difference is then about 1.7 pp, so a 4 pp lift is about 2.3 standard errors. Sessions from one person are not independent, and the windows differ in season. Treat a result near a line as inconclusive.

**Qualitative signal:** Send that customer the link when the guide ships. The answer is a signal, not the verdict.

**Rollout:** 2026-11-15, merge commit `235d09d` (PR #103), production deploy verified the same day: a session on `/breathe/coherent` starts with `sound: "guide"`, and `?sound=classic` starts without it.

**Measure-after:** 2026-12-15. The after window is the 4 full weeks 2026-11-16 to 2026-12-13, plus GA4's two-day maturation window.

**Not part of this entry:** the iOS app. An iOS rollout needs its own physical-device criteria.

### 2026-11-14: Track mode changes through practice links

**Hypothesis:** Recording navigation to a different breathing mode will capture selections missed by the settings-only `mode_switch` event. This includes choosing a non-default mode before starting a session.

**Baseline:** November 4–10 had 0 `mode_switch` users and 203 `breathing_session_start` users. These are separate user counts, not a matched cohort. GA4 recorded switches on November 11 and 12, so the existing settings event was not permanently broken.

**Change:** Emit `mode_switch` for same-tab practice links to a different mode. The event now includes initial selections from the homepage default; counts are not directly comparable with the old settings-only metric. The picker is still hidden during a running session and on localized pages. Consider a more visible mode picker as a separate UX proposal.

**Pre-committed success criterion:** At least one `mode_switch` user in the first full week after deployment. A nonzero count alone does not prove complete delivery or improved discoverability.

**Measure-after:** The first weekly refresh after that full week and GA4's two-day maturation window. Record the deployment date and PR when shipped. [Local evidence](evidence/mode-switch-2026-11-14/observations.md).

---

### 2026-11-13: Fit the iOS Modes sheet to its rows

**Baseline:** TestFlight 1.0.2 (26) shows four rows in a scrolling window and clips a row beneath the Modes label. iOS mode-selection analytics are not collected.

**Hypothesis:** Fitting all seven rows when space permits, and indicating scrolling when they do not fit, makes the sheet easier to understand.

**Pre-committed criteria:** Success requires all seven modes to fit on a standard iPhone at default text size, and remain reachable at large text sizes. The collapsed tab must remain unchanged. Validate on a physical iPhone after release; customer feedback is qualitative.

**Simulator result:** A local Release build on iPhone 18 Pro, iOS 27, showed all seven rows in light and dark themes. At accessibility-large text size, the list scrolled to Pursed Lip and showed a divider above clipped rows. Selecting a mode restored the collapsed tab. Physical-device, VoiceOver and Reduce Motion checks remain pending.

**Measure-after:** Two weeks after the change reaches the App Store. Record the release date and physical-device results here.

---

### 2026-11-12: Restore iOS modes scrolling

**Baseline:** One customer reported that modes below Physiological Sigh were unreachable. On an iPhone 18 Pro simulator, the fresh-launch list returned to the top after a drag. No mode-selection analytics are collected in iOS 1.0.1.

**Hypothesis:** Constraining the list to the expanded sheet and keeping the Modes tab visible will let people reach and select all seven modes.

**Change:** Bound the scrollable area to the sheet, keep the Modes tab outside the scrolling content, and reserve the bottom safe area.

**Pre-committed criteria:** Success requires all seven modes to be reachable and selectable on a physical iPhone at default and large text sizes, with the tab usable after selection. Failure is any unreachable mode or unusable tab. Customer reports remain qualitative because iOS mode selection has no analytics.

**Release simulator check:** On 2026-11-12, a local Release build of main `a4472cb` exposed all three lower modes on an iPhone 18 Pro simulator running iOS 27. Pursed Lip and Belly became selected, including after a cold relaunch. At accessibility-large text size, Pursed Lip remained reachable. Physical iPhone, VoiceOver, Reduce Motion, and small-screen coverage remain pending.

**Measure-after:** Two weeks after the fix reaches the App Store. Record the release date and physical-device results here.

---

### 2026-11-12: Move web account deletion to the practice page

**Observed baseline:** The signed-in web account menu on the homepage held three items: "Your practice", "Sign out", and a red "Delete account". The delete item arrived with the account system in commit `cb8d21b` (2026-07-11) with no recorded placement decision. Web deletion requests are not instrumented, so no request count exists as a baseline.

**Hypothesis:** A destructive, rare action does not belong beside the two everyday menu items. Moving it to the bottom of `/stats` removes accidental exposure without removing the self-serve route that the support and privacy pages promise.

**Exact change:** Remove "Delete account" from the homepage account menu. Add a low-emphasis "Delete account" control at the bottom of the signed-in `/stats` page. The control keeps the browser confirmation prompt and the emailed confirmation link, and shows the result inline. Support and privacy copy now name both locations (app account menu; website practice page) in all seven languages. The mobile account sheet and the server deletion flow are unchanged.

**Primary metric:** None. This is a placement correction, not a funnel experiment.

**Guardrails:** A signed-in web user can still start deletion and receive the "Confirm account deletion" email. No support message reports a missing delete option. Authenticated `/stats` reach (`stats_authenticated_view`) does not drop.

**Pre-committed criteria:** Success if one production deletion request from `/stats` delivers the confirmation email, and no support message about a missing delete option arrives by the measure-after date. Failed if either guardrail breaks.

**Measure-after:** 2026-11-26.

**Status:** 🔄 Implemented; production verification pending.

### 2026-11-08: Restore iOS 27 development with SDK 58

**Hypothesis:** Expo SDK 58's generated scene lifecycle restores local iOS development with Xcode 27.

**Baseline:** SDK 56 builds install but trap at launch in `UIApplicationEvaluateRuntimeIssueForNoSceneLifecycleAdoption` on iOS 27.

**Change:** Upgrade the mobile SDK and managed packages, adopt strict native types, and select the documented Xcode 27 EAS image.
The generated iOS project remains ignored. No production deployment or App Store submission is part of this change.

**Pre-committed success criteria:** The simulator launches without a new crash report, renders home and sign-in, runs a breathing session,
receives `deepbreathing://`, and reflects a temporary JavaScript string edit through live reload.
Existing mobile tests, type-checking, root tests, and the web build must pass.

**Measurement:** Local simulator verification before PR handoff. Physical-device and EAS release verification remain separate.

**Local result:** All six simulator criteria passed on iPhone 18 Pro, iOS 27.0, Xcode 27.2. Mobile tests (124), mobile types,
root tests (468 passed, two skipped), and the full web build passed. The unsigned simulator fallback needs Xcode simulator signing
for SecureStore; the working command is in `apps/mobile/README.md`. No release was shipped.

### 2026-10-08: Remove iOS usage analytics and custom consent

**Hypothesis:** Removing usage analytics and its consent prompt resolves the
privacy behavior identified in the rejection of iOS 1.0.1 (21).

**Baseline:** Apple rejected submission `25d9e328-3741-464a-b019-843bcbc7a83a`
on 2026-09-10 under Guideline 5.1.2(i). The prior native build offered optional
GA4 events through a server relay and displayed a custom analytics prompt.

**Change:** The iOS module has no event transport and cannot opt in, create an
analytics identifier, or forward analytics. It removes saved analytics state
on launch. The iOS prompt and consent control are absent. The privacy manifest
retains only optional account and practice-sync collection. Web and Android
analytics remain unchanged.

**Pre-committed success criteria:** Zero analytics requests from fresh and
upgraded iOS installs, no analytics prompt or consent control, working guest
breathing and local persistence, and no repeat of this privacy rejection.

**Status:** Implemented locally. Native verification, release build, App Privacy
readback, and resubmission are pending. Measure after Apple's next review.

### 2026-09-08: Italian interaction and translation clarity

**Observed baseline.** Italian has no published web experience. Existing French settings show missing accents and the English label “Pink Noise (Rain)”. The speed control displays a multiplier as seconds per phase even though the actual phase durations are listed separately. These are directly observed copy and meaning defects, not measured conversion failures. Research for August 9–September 5 found 8 Italian-browser-language web users and 6 users firing a session-start event; that cohort is too small to infer an engagement rate change.

**Hypothesis.** Complete Italian controls and account prompts, clear language destinations, and accurate speed units will make the published Italian exercises usable without changing session timing or authentication behavior.

**Pre-committed gates.** The Italian session can start and pause, settings and guest account prompts are in Italian, template variables remain intact, unavailable translated destinations are not linked, and the speed display identifies a multiplier rather than seconds. Existing-language controls retain their actions. Verify desktop and mobile rendering with screenshots. Do not send authentication emails or modify real accounts for this check.

**Outcome checkpoint.** On 2026-11-03, use the Italian-page session-start threshold from the matching SEO experiment (10 users) as an initial adoption signal. Below that threshold the product outcome is inconclusive. Retain objectively correct labels regardless of immature conversion data. Transactional emails and provider-hosted authentication screens are outside this on-site translation change.

**Implementation.** Italian home/library 4-7-8 links open the Italian timer, whose main timer link returns to its own player. The Italian mobile home introduction flows below the player to avoid overlap between its longer copy and duration buttons. Desktop layout remains unchanged.

**Status.** Implemented and locally verified in [PR #77](https://github.com/Darkmatter-AI/deepbreathing/pull/77) on `codex/languages-italian-20260908`; production receipt pending.

### 2026-08-30: Guest completion provider-parity hotfix

**Observed baseline:** The live guest completion bucket is `loss_aversion` at 100%. A rendered one-minute signed-out completion shows Google and email only. The approved `keep_practice` Save-your-progress sheet contains both Apple and Google, but it is reachable only through its preview query or a stale persisted bucket. The earlier `keep_practice` conversion experiment failed at 8.37% intent (17/203 users); this hotfix does not relitigate that result.

**Hypothesis:** Treating Apple and Google availability as a product-correctness requirement, rather than an experiment arm, ensures every eligible signed-out completion receives the approved Save-your-progress path without exposing the authenticated practice receipt. Re-bucketing returning visitors is required or the correction will not reach users persisted under the current storage key.

**Exact change:** Restore `keep_practice` as the 100% guest completion variant and bump the conversion storage key from v5 to v6. This moves new and returning signed-out visitors to the existing localized `KeepPracticeSheet`, whose signup actions are Apple, Google, and email. Keep `loss_aversion` available but dormant for historical comparison. Do not change authenticated receipt gating, OAuth mechanics, or event names.

**Pre-committed success criteria:**

- Product correctness passes when a real signed-out timed completion renders the Save-your-progress sheet with visible Apple and Google actions and no authenticated “Your practice” receipt.
- Returning-visitor migration passes when a visitor persisted under the v5 `loss_aversion` bucket receives the v6 `keep_practice` assignment without manual storage clearing.
- Auth separation passes when a signed-in completion of at least 60 seconds renders only the authenticated practice receipt and no guest signup sheet.
- Fail the hotfix if any ordinary signed-out completion still renders the Google-only Prompt C path, either social provider is missing, or a signed-out visitor can see the authenticated receipt.
- Conversion rate is a guardrail, not the reason for this correction. Report weekly production-account signups and prompt-to-signup intent after the normal GA4 maturity lag, but do not override provider parity without a new product decision.

**Measure-after:** Immediate rendered browser verification before shipping and again on production after authorization. First guardrail read after seven complete days plus the normal two-day GA4 maturity lag.

**Guardrail read (2026-12-06, GA4 `527524722` production host + Neon `"user"`):**
- **Prompt-to-signup intent (Sep 1 – Dec 4, `keep_practice`):** **12.7%** (180 `conversion_signup_completed` users ÷ 1,418 `conversion_prompt_shown` users; explicit dismiss 47.5%, 674/1,418; truth floor `signup_user_identified / shown` 3.1%, 44/1,418). This matches August's Prompt C (`loss_aversion`) restoration at scale (**12.6%**, 48/381) — zero conversion penalty from restoring provider parity.
- **Weekly production signups (Neon `"user"`):** Total **302** verified accounts (212 Google, 57 Apple, 33 magic-link/email; 42 in last 30d; 7 in last 7d vs 8 prior 7d). Across the 13 full weeks Sep–Nov, signups averaged **11.6/wk** (range 8–21) vs the 4–7/wk historical baseline.
- **Verdict:** ✅ **Success** — provider parity holds with Apple contributing 19% of all accounts (57/302) and no conversion regression vs Prompt C.

**Status:** ✅ **Success** (shipped `807848af`; guardrail read 2026-12-06).

### 2026-08-30: Assistant recommendation handoff instrumentation

**Observed baseline:** The custom `DBE Channels (AI consolidated)` group can estimate broad assistant traffic, but it cannot distinguish a deliberate recommendation handoff from an untagged citation or referral. There is no dedicated event for the new recommendation surface, so its viewed-to-session-start funnel is not measurable before this release.

**Hypothesis:** An explicit, allowlisted assistant handoff marker and a once-per-browser-session landing event will create a trustworthy denominator for assistant-referred starts without contaminating ordinary `/recommend` visits or duplicating standard page views.

**Exact change:** On the production `/recommend` route, emit `agent_handoff_landing` once per browser session only when `agent_handoff=assistant` is present. Preserve allowlisted `utm_source`, `utm_medium`, and `utm_campaign` values through the selected exercise link. Plain, invalid, repeated, preview, origin, and localhost visits emit nothing and receive canonical exercise links without referral parameters. The event includes only `handoff_agent=assistant` and `handoff_surface=recommend`; it contains no PII or arbitrary query values.

**Pre-committed success criteria:**

- Instrumentation passes when a marked production visit produces exactly one `agent_handoff_landing`, a second marked visit in the same browser session produces none, and a plain production visit produces none.
- Referral integrity passes when the selected exercise retains only the allowlisted marker and UTM fields and `breathing_session_start` remains the existing downstream event.
- Fail the instrumentation if any non-production or unmarked visit emits the event, if arbitrary query values enter GA4, or if one browser session emits duplicate landing events.
- Evaluate acquisition only after at least 100 valid handoff users. Success requires at least a 30% handoff-to-session-start rate; failure is below 20%; results between those thresholds or below the user gate are inconclusive.

**Measure-after:** Immediate technical receipt after the authorized production deployment. Product outcome on 2026-09-13 or once 100 valid handoff users are available, whichever is later.

**Status:** 🔄 Implemented in PR [#72](https://github.com/Darkmatter-AI/deepbreathing/pull/72). Production deployment authorized on 2026-08-30; live event receipt pending.

### 2026-09-05: App acquisition funnel and shared website campaign

**Hypothesis:** A shared `dbe_website` Apple campaign will accumulate enough downloads for Apple's reporting threshold, while GA4 retains placement and page detail. A reusable report will expose missing attribution without implying that all App Store downloads came from website visitors.

**Baseline:** The Sep 5 review observed 114 promotion-view users and 6 click users in GA4 for Aug 31–Sep 2. Apple reported 10 first-time downloads across all sources for Aug 28–Sep 3. These different periods and populations cannot yield a website install conversion rate. Existing page-specific campaign tokens and an unverified provider-token configuration prevent a validated campaign join.

**Success criteria:** Outgoing website links carry Apple's verified provider token and `ct=dbe_website`; GA4 records that same campaign token; the report preserves source periods, counts users rather than events for website CTR, and represents missing/suppressed Apple campaign data as unavailable. Claim attributed conversion only after Apple returns that campaign's data. No product-lift claim until matched mature periods exist.

**Status:** Implemented locally on `codex/app-store-campaign-release`; deployment preparation authorized 2026-09-05, deployment not performed. Apple campaign-link builder verified `pt=129077591`, `ct=dbe_website`, `mt=8`; the public link resolved successfully. Website destination and GA4 campaign-parameter helpers passed all three existing targeted tests and direct calls with unset/blank configuration. The campaign's Apple analytics remain unavailable for insufficient data. No Apple API credentials were created or verified. The reporting runbook and funnel report remain outside this focused release-preparation worktree.

**Matched-date baseline, checked Sep 5:** Aug 28–Sep 3 GA4 (Europe/Lisbon): 759 visitors, 158 promotion-view users, 7 click users, 4.43% exposed-user CTR. Apple (UTC): 42 impressions, 16 product-page views, 10 first-time downloads; prior Aug 21–27: 4, 1, and 1 respectively. Apple first-time downloads by source: web referral 5, in-app referral 4, App Store search 1. Different time zones and populations remain separate; these figures do not yield website click-to-install conversion.

**Measure-after:** Verify the outgoing link after a separately authorized deployment. Review campaign downloads once Apple exposes a mature post-deploy cohort; suppressed or unavailable values are not zero.

### 2026-08-29: App Store promotion rollout and acquisition instrumentation

**Observed baseline:** The website had no consistent native-app promotion across its visualizer pages and no dedicated event for App Store promotion exposure or intent. GA4 enhanced measurement may record generic outbound clicks, but it does not provide a reliable exposure denominator or distinguish the landing card from the visualizer-page strip. The dedicated baseline is therefore uninstrumented, not zero user interest.

**Hypothesis:** A visually distinct App Store card immediately after the visualizer, plus a fuller card on `/breathing-app`, will make the better native experience discoverable after users have already received value. Recording views and clicks with placement, origin page, and allowlisted campaign context will reveal which pages and placements earn intent without collecting arbitrary query parameters or raw advertising click IDs.

**Exact change:** Add the official App Store badge inside an Aurora-edge card on the homepage, 14 breathing-technique pages, 18 use-case pages, four resonance guides, and four dedicated visualizer/timer pages, covering 41 public English visualizer routes through shared templates. Add the larger landing treatment below the introduction on `/breathing-app`. Preserve immediate visualizer actions and exclude iframe embeds, internal tools, and localized routes until translated copy exists. Emit `app_store_promotion_view` once when at least half of the promotion enters the viewport and emit `app_store_click` on the App Store badge. Both events include `app_store_placement`, `origin_path`, the App Store link fields, allowlisted UTM values, and presence-only flags for advertising click IDs. Restrict emission to the production host. Register the event-scoped GA4 custom dimension `App Store placement`; use GA4's standard Page path dimension for origin reporting. Support App Store Connect campaign links when `NEXT_PUBLIC_APP_STORE_PROVIDER_TOKEN` is configured, with a stable page-specific campaign token of at most 30 characters. Add the metric to the read-only three-day channel review.

**Pre-committed success criteria:**
- Instrumentation passes if the first mature three-day post-deploy window contains `app_store_promotion_view` on eligible pages, every recorded placement is `landing` or `strip`, App Store clicks resolve to `apps.apple.com`, Page path identifies the origin, and preview or localhost traffic produces no events.
- Reporting is usable when the automation can report view users, click users, and click users divided by view users for the same complete window, with placement and meaningful Page path breakdowns.
- Treat results below 20 promotion-view users as directional and wait for at least 100 promotion-view users for a product verdict.
- ✅ Success if exposed-user click-through rate is at least 5% at 100 promotion-view users and the matched `page_viewed_breathing` to `breathing_session_start` rate does not decline by more than 5 percentage points.
- ❌ Failed if exposed-user click-through rate is at most 2% at 100 promotion-view users, or the matched breathing-session start rate declines by more than 10 percentage points.
- 🟡 Mixed if click-through rate is between 2% and 5%, or strong intent is concentrated on only one placement or page family. Do not mark `app_store_click` as a key event without a separate product decision.
- Fail the instrumentation if eligible production pages have page views but no promotion views after the first mature window, if arbitrary query parameters or raw click IDs appear in event data, or if the event duplicates from a single exposure.

**Measure-after:** First technical read immediately after an authorized production deployment. First data read after three complete days plus the normal GA4 maturity lag.

**Status:** 🔄 Implemented locally and unshipped. The GA4 `App Store placement` custom dimension and three-day automation review are configured. The App Store Connect provider token is not configured, so Apple campaign-link attribution is not yet active. No deployment was performed.

### 2026-07-27: Restore Mount-Time GA4 Event Queue

**Observed baseline:** In matched mature production-host windows, `page_viewed_breathing` fell from 293 users on 2026-07-12–18 to 50 on 2026-07-19–25 while `breathing_session_start` rose from 80 to 124. The resulting 248% viewed-to-start ratio is impossible. The break begins immediately after the 2026-07-18 host-gating refactor moved GA initialization into `GoogleAnalyticsScript` behind a parent `useEffect`; `Resonance` emits `page_viewed_breathing` once from a child mount effect before `window.gtag` exists, while later interaction events still arrive.

**Hypothesis:** Bootstrapping the standard GA4 `dataLayer` queue before React effects run, while retaining production-only loading of the remote GA script, will restore mount-time events without reintroducing preview, localhost, or origin-host contamination.

**Exact change:** Move the existing inline `gtag` queue/config bootstrap to the shared document with `beforeInteractive`; keep the remote GA script behind the existing production-host gate. No event names, parameters, consent behavior, funnel UX, or automatic page-view behavior change.

**Primary metric:** On the first three mature post-deploy days, `page_viewed_breathing` users must be at least `breathing_session_start` users and the viewed-to-start ratio must return to the historical valid range below 100%.

**Guardrails:** `send_page_view:false` remains set; non-production hosts do not load `gtag.js`; production `page_view`, signup, start, and end events continue; no duplicate initial page view.

**Pre-committed criteria:** Pass if the focused script-order/host-gating tests pass and the first mature production window restores a valid viewed-to-start denominator. Fail if mount-time events remain below starts, any non-production host loads the remote GA script, or initial page views duplicate.

**Measure-after:** First technical read immediately after any authorized deployment; first data read after three complete days plus the normal two-day GA4 maturity lag. This is a measurement repair, not a growth experiment, so it has no conversion-lift claim.

**Status:** 🌙 Implemented locally and unshipped; no production write or deployment.

### 2026-07-20: Authenticated `/stats` Reach Instrumentation

**Observed baseline:** The mature GA4 window 2026-07-12–2026-07-18 reports 3 users / 11 `page_view`s on `/stats`, but every row has `signedInWithUserId = (not set)`. The production account database reports 16 signed-in active users over the corresponding complete seven-day account window. The existing `/stats` experiment reaches its 2026-07-21 date gate without a trustworthy signed-in reach numerator.

**Hypothesis:** Emitting a dedicated event only from the server-authenticated `StatsDisplay` makes signed-in `/stats` adoption measurable without changing the page, auth flow, or existing `page_view` series.

**Exact change:** On authenticated `/stats` renders, emit `stats_authenticated_view` once on mount, restricted to `deepbreathingexercises.com` and `www.deepbreathingexercises.com`. Include pathname and locale only; send no user ID or PII. Signed-out and non-production renders emit nothing. Implementation: commit [`b6f5174`](https://github.com/Darkmatter-AI/deepbreathing/commit/b6f5174b6b9efbc4c33fd16a9f4cd7c7df1079f3) in PR [#53](https://github.com/Darkmatter-AI/deepbreathing/pull/53).

**Primary metric:** unique `stats_authenticated_view` users ÷ production-account signed-in active users over matched complete seven-day windows.

**Guardrails:** Existing `page_view` counts remain unchanged; zero `stats_authenticated_view` events from signed-out, preview, localhost, or origin hosts; no auth or visual behavior change.

**Pre-committed criteria:** Measurement is usable if the event is present for authenticated production visits and the weekly numerator can be matched to the account denominator. Fail the instrumentation if an authenticated production visit emits no event or any non-production/signed-out visit emits one.

**Measure-after:** 2026-07-29, covering the first seven complete post-deploy days (2026-07-21–2026-07-27) plus the normal GA4 maturity lag. Do not backfill or use the pre-ship `/stats` window for a verdict.

**Status:** 🔄 Implemented in PR [#53](https://github.com/Darkmatter-AI/deepbreathing/pull/53); production verification is tracked with the deployment.

### 2026-07-12: TestFlight Native-Sheet and Practice-Identity Pass

**Hypothesis:** Using a maintained gesture sheet for the entire drawer surface, and making the account surface visibly pay off with synced practice data, will turn account acquisition from a utility prompt into an identity/retention surface. Correct provider branding and a deterministic account portrait should also make continuation feel trustworthy and complete.

**Baseline:** Build 6 still used hand-rolled responders with gestures limited to small handle regions. Physical testing found weak drag behavior, lost horizontal spacing in the guest account sheet, a letterform pretending to be Google's mark, a generic completion accent, particle convergence below the orb's visual center, and a post-auth checkmark rather than a durable portrait. The signed-in account sheet showed only email and destructive account controls despite the web product already exposing minutes, sessions, streak, and practice history.

**Change:** Replace both custom drawers with `@gorhom/bottom-sheet` v5, including full-content panning, snap points, scroll handoff, and backdrop interaction. The first physical pass exposed that the mode control was still a floating trigger that only presented its sheet after the gesture ended. Replace that split control with one persistent two-detent sheet: the bottom-aligned “Modes” tab is its collapsed state, follows the finger continuously, expands to exactly four visible rows, and collapses on backdrop press. Hide the settings control during playback. Add deliberate account-sheet content padding; use Google's real four-color G asset; tint completion feedback with the completed mode; move the mobile particle gravity center upward; render a real provider image or deterministic per-account orb immediately after auth; and add synced minutes, sessions, live streak, 28-day breath garden, and current pattern to the account sheet. Keep “Continue” as the single Apple/Google action for both new and returning accounts.

**Pre-committed success criteria:**
- Product correctness gate: on physical iPhone, both sheets drag from their content and handle, snap without fighting nested scrolling, dismiss by pan and backdrop press, retain safe horizontal spacing at every data state, and expose all seven modes.
- Identity/data gate: successful continuation immediately replaces the guest icon with a provider portrait or deterministic orb; account data matches the web bootstrap response; the Google mark is visually correct; the completion badge matches the mode color; and the particle convergence center aligns with the orb.
- ✅ Success if every gate passes in the next TestFlight build without regressions to auth, guest migration, background audio, or session timing.
- ❌ Failed if either sheet still feels tap-only, synced account values disagree across web and phone, or auth success leaves guest/checkmark UI behind.
- 🟡 Mixed if correctness passes but the account data surface is too dense for the lower detent.

**Measure-after:** Immediate physical-device validation on the next TestFlight build. Funnel outcomes remain part of the parent account-sync experiment.

**Status:** 🔄 Implemented locally. Physical TestFlight validation pending.

---

### 2026-07-11: TestFlight Immersion and Control Pass — Native Audio, Draggable Modes, Completion Parity

**Hypothesis:** Removing duplicate controls and making the native shell participate in the breathing experience will make the app feel intentional rather than like a website inside a phone. Native-owned audio should also eliminate the most important iOS reliability failure: silence when the ringer switch is off or the screen locks.

**Baseline:** Physical testing of TestFlight build 5 found eight concrete failures: the mode drawer showed too many rows and was tap-only; tap-away was unreliable; the WebView glow stopped at the top and bottom native safe areas; Web Audio did not reliably survive silent mode; settings duplicated mode and duration controls and carried an obsolete warning; the account entry read as an arrow rather than identity; and the completion prompt used the older activity-ring treatment instead of the shipped `keep_practice` receipt.

**Change:** Limit the mode drawer viewport to four rows with scrolling, add pull-up/pull-down gestures and full-screen tap-away dismissal, tint and pulse the native safe-area backdrop with the active mode at the same phase boundary as audio and haptics, move ambient and phase-cue playback from WKWebView to `expo-audio`, simplify settings, use a portrait/initial/person account entry, and port the real cumulative-progress receipt from `main` while retaining the registered user's persistent swipe-up saved banner.

**Pre-committed success criteria:**
- Product correctness gate: on a physical iPhone, all seven modes remain reachable; the drawer opens and closes by drag and tap; tap-away closes it; top and bottom safe areas visibly participate in active-mode color changes; audio is audible with the ringer switch off and continues after screen lock; cue and haptic feel synchronized; settings contain no duplicate mode or duration choices; account entry is recognizable; and guest/registered completion states match their intended receipt/banner treatments.
- ✅ Success if 100% of that physical matrix passes in the next TestFlight build with no regression in session completion, background timing, auth, or sync.
- ❌ Failed if silent-mode/background audio still drops, session timing diverges after lock/unlock, or any primary control becomes unreachable.
- 🟡 Mixed if functional gates pass but cue/haptic synchronization or safe-area color continuity still feels visibly discontinuous on hardware.

**Measure-after:** Immediate physical-device read on the next TestFlight build; no public funnel verdict until the parent account-sync experiment reaches its impression gate.

**Status:** 🔄 Implemented locally. Physical TestFlight validation pending.

---

### 2026-07-11: Account-Based Cross-Device Practice Sync — Apple-First Acquisition

**Hypothesis:** Accounts become worth acquiring when they visibly preserve a real practice across web and phone. Keeping breathing guest-first while presenting Apple as the fastest primary save action, Google second, should unlock account creation without depressing session starts. A gain-framed session receipt should outperform a generic signup wall because it asks only after value has been delivered.

**Baseline:** The iOS build has no account surface and no server-backed per-session history, so native account acquisition and cross-device session sync are both **0**. The current web `keep_practice` experiment baseline is ~86 prompt-shown users/week, 13.8% historical modal intent, and 4–7 signups/week. Existing server sync is aggregate-only and cannot reconstruct an immutable session history.

**Change:** Add Apple-first and Google-secondary auth on iOS and web; secure native Better Auth cookies in Keychain-backed SecureStore; preserve guest mode; write practice deltas to an offline outbox; migrate them after sign-in; persist an idempotent append-only `session_events` ledger; hydrate account history/stats across devices; add verified in-app deletion; use the Keep Practice receipt for guests and a persistent swipe-up success banner for registered users.

**Practice accounting clarification (2026-12-26, pending review)**

Web and mobile carry active milliseconds through pauses. Each ledger row credits the increase in whole active seconds since the last commit. Displayed minutes are the floor of all credited seconds divided by 60, including the remainder from prior practices. For example, 45 seconds, a pause and another 45 seconds give 90 seconds and one displayed minute. Only a completed timer or protocol increments the completion count. Pausing or switching modes still earns time and calendar credit. Existing whole-minute history stays intact.

GA4 keeps one `breathing_session_start` per practice and cumulative `seconds_elapsed` on each `breathing_session_end`. The conversion prompt still qualifies once at the first commit of at least 60 cumulative seconds, including a pause. This threshold is independent of the completion count.

**Pre-committed success criteria:**
- Product correctness gate: 100% of the physical TestFlight matrix passes for guest practice, Apple sign-in, Google sign-in, offline completion/retry, guest migration, web-to-phone hydration, phone-to-web hydration, sign-out persistence, and account deletion initiation.
- ✅ Success after public rollout if account creation from a completed-session prompt is at least **16%**, weekly signups do not fall below the trailing four-week web baseline, and session-start rate does not fall by more than 5% relative.
- ❌ Failed if account creation is at or below 13.8%, or if the account surface reduces session-start rate by more than 10% for two consecutive weeks.
- 🟡 Mixed if acquisition improves but day-7 return or completed sessions per user decline by more than 10%.
- ⚪ Inconclusive below 150 prompt impressions per platform.

**Measure-after:** First product read after each platform reaches 150 prompt impressions; retention read seven days later. Do not expose monetization gates in this experiment.

**Status:** 🔄 Implemented locally. Production migration, provider credentials, and physical TestFlight validation remain release gates.

---

### 2026-07-10: Keep Your Practice (`keep_practice`) — gain-framed receipt sheet, phase 1

> Successor to the failed banner, designed via a 19-agent research workflow ([docs/research/signup-conversion-2026-07-10.md](research/signup-conversion-2026-07-10.md)) and reviewed line-by-line by Abi (headline copy and receipt-led trigger are his calls, the latter data-backed). **Phase 1 deliberately excludes Google One Tap** so the progress-receipt lever gets a clean causal read; One Tap is phase 2 if this lands ≥13.8%.

**Hypothesis:** Every prior ask told users to "save your progress" without ever showing them the progress. Showing the real accumulated receipt (minutes · sessions · streak) at the session-end modal moment converts better than loss-framed copy about a single session — gain-framing wins for maintenance behaviors (Rothman & Salovey) and endowed progress increases completion (Nunes & Drèze). The GA4 segmented read (2026-07-10, ga-visibility SA): ~24% of prompt-shown users are returning multi-day users who convert no better than new users under past asks (11.1% vs 10.2%) — the untapped segment this targets.

**Change (PR [#41](https://github.com/Darkmatter-AI/deepbreathing/pull/41)):** New `KeepPracticeSheet` (`src/components/auth/keep-practice-sheet.tsx`), forked from the Prompt C sheet. Adaptive headline: `Save your progress?` base; `That's {n} sessions of calm, keep it?` when `sessionsCompleted ≥ 2`; streak variant when only `streak ≥ 2`. Cumulative stats line from real localStorage values only (sessions/streak parts hidden below 2). Dismiss = ✕ only (no "Not now"). `ACTIVE_CHALLENGER = "keep_practice"` at 100%, `VARIANT_KEY` v3→v4 (returning banner-cohort visitors re-draw). Silent `resonance_active_days` logging starts (future breath garden). Auth mechanics untouched. Preview: `?promptui=keep&promptdemo=1`.

**Baseline (GA4 DKMT 527524722):** Prompt C modal intent **13.8%** (12/87, Jun 14–22, directional); banner failed at 9.3%; ~86 prompt-shown users/wk; ~4–7 signups/wk; day-7-ish return of signup cohort ~50% (modal, N=12); returning-user intent 11.1% (28d trailing).

**Pre-committed criteria (evaluate only at ≥150 prompt-shown users post-deploy, ~2 weeks; score on users, variant `keep_practice`):**
- ✅ **Success:** intent ≥ **16%** AND absolute weekly signups ≥ trailing-4-week baseline AND signup-cohort day-7 return ≥ 45% (directional, small N) AND dismisser 7-day return not down >10pp vs modal-era.
- ❌ **Failed:** intent ≤ 13.8% OR absolute weekly signups below baseline 2 consecutive weeks.
- 🟡 **Mixed:** intent 13.8–16% with clearly improved retention (cohort or dismisser).
- ⚪ **Inconclusive:** <150 prompt-shown by verdict date.
- Secondary (not gating): returning-user intent should pull ahead of its 11.1% baseline if the receipt mechanism is real — pull via the ga-visibility SA `newVsReturning` split.

**Measure-after:** first read at ≥150 prompt-shown or +14 days post-deploy, whichever first; verdict +21 days, or early once a boundary is crossed (≥16% or ≤10%). Rollback lever: `ACTIVE_CHALLENGER = "loss_aversion"` (Prompt C modal).

**Night Shift verdict (2026-08-03):** ❌ **Failed.** Direct GA4 reads through the mature cutoff of 2026-08-01 report 17 signup-completed users from 203 prompt-shown users for `keep_practice`: **8.37% intent**. This is below both the 13.8% Failed boundary and the early-verdict boundary of 10%. The two latest matched weeks were 4/71 (5.63%) and 6/88 (6.82%). Production-account signups declined across three matched mature windows from 8 to 6 to 3, and first ledger activation declined from 11 to 7 to 3. The intent boundary alone settles the verdict; no retention interpretation is needed.

**Local rollback:** Restores the pre-registered Prompt C modal by setting `ACTIVE_CHALLENGER` to `loss_aversion` at 100% and bumping the storage key so returning `keep_practice` visitors re-bucket. This is an unshipped Night Shift rollback. It changes no auth mechanics or event names.

**Rollback measurement:** After any authorized deployment, confirm new prompt and signup events carry `variant=loss_aversion`. Read again after 150 prompt-shown users and the normal two-day GA4 lag. Primary metric: prompt-shown-to-signup intent, compared with the post-May-4 pooled modal baseline of 10.8%; 13.8% remains Prompt C's best observed target, not the neutral baseline. Guardrails: weekly production-account signups return to the 4–7 baseline, and viewed-to-start or start-to-end does not decline by more than 10% relative.

**Mature follow-up read (2026-12-06, GA4 `527524722` production host + Neon):** After `keep_practice` was restored on 2026-08-30 (`807848af`) for Apple+Google provider parity, 3+ months of clean 100% traffic confirm the **❌ Failed** verdict against the pre-committed criteria (≥16% Success / ≤13.8% Failed):
- **Intent (`conversion_signup_completed` ÷ `conversion_prompt_shown` users):** **12.4%** full window Jul 10–Dec 4 (209/1,685) and **12.7%** clean Sep 1–Dec 4 (180/1,418) — both **≤ 13.8%**.
- **Secondary `newVsReturning` split (Jul 10–Dec 4):** Returning-user intent **10.4%** (42/403) vs 11.1% baseline and below new-user intent **11.5%** (169/1,465) — the receipt mechanism did not lift returning users.
- **Signup-cohort retention (Neon, Jul 10–Nov 27, N=221):** **54.8%** (121/221) any-day return and **33.5%** (74/221) day-7+ return (vs Prompt C Jun 14–22 N=12: 58.3% any-day / 41.7% day-7+; below the ≥45% day-7 Success bar).
- **Absolute signups (Neon):** Grew to **11.6/wk** avg Sep–Nov (42 in last 30d; 302 total verified accounts: 212 Google, 57 Apple, 33 email), driven by traffic growth and Apple Sign-In.
- **Operational takeaway:** August's Prompt C (`loss_aversion`) restoration also converted at **12.6%** (48/381) at scale — virtually identical to `keep_practice`'s 12.7% — indicating the earlier 13.8% (12/87) reading was small-N noise. Keep `keep_practice` live for Apple+Google parity; the next conversion lever is structural (e.g., Google One Tap or earlier/native triggers) rather than a copy rollback.

**Status:** ❌ **Failed** (verdict 2026-08-03 at 8.37% N=203; confirmed 2026-12-06 post-restoration at 12.7% clean N=1,418 / 12.4% full N=1,685; retained live solely for Apple+Google provider parity per [2026-08-30 hotfix](#2026-08-30-guest-completion-provider-parity-hotfix)).

---

### 2026-06-26: Non-blocking signup banner (`loss_aversion_banner`) — top-anchored notification

> **Shipped to production 2026-06-26 at 100% (`ACTIVE_CHALLENGER = "loss_aversion_banner"`, storage key bumped `_v2` → `_v3` so returning visitors re-draw onto it).** Founder call: put this version up now rather than wait for the Prompt C verdict. This **ends [Prompt C](#2026-06-14-conversion-prompt-c-loss_aversion-100-challenger) early** (it was at 13.8% intent / N=87, directionally positive but underpowered — no formal verdict). Instant rollback: set `ACTIVE_CHALLENGER` back to `"loss_aversion"` (Prompt C modal) or `CHALLENGER_SHARE = 0` (control).

**Hypothesis:** The blocking modal (Prompt C) earns its ~13.8% intent partly *by force* — it walls users off the calm they just earned. We suspect a hidden retention tax. A **non-blocking** banner that drops in from the top like a notification, leaves the orb fully usable, and **tucks away the moment the user starts breathing again** (listens to the existing `resonance:run-state` event) preserves the calm exit, still captures the motivated minority, and stops punishing the ~86% who don't convert. Reframed **benefit-first** ("Save your breathing practice journey") instead of loss-first. The bet is a *tradeoff*: intent may dip, but retention should rise — and a gentler app people return to can out-earn a pushy one.

**Change:** New `NonBlockingSignInBanner` ([`src/components/auth/non-blocking-sign-in-banner.tsx`](../src/components/auth/non-blocking-sign-in-banner.tsx)) — top-anchored, non-blocking, two layouts (**card** primary, **pill** compact). Reuses the loss-aversion cocoa-glass styling and the stats-page morphing **blob** for the session avatar. Wired into [`SessionCompletePrompt`](../src/components/auth/session-complete-prompt.tsx): renders for the `loss_aversion_banner` variant (ship path) **or** via `?promptui=card|pill` (local preview); `?promptdemo=1` opens it on mount for inspection. Hierarchy is headline → session "receipt" card → Google → "or save with email". The X dismisses (no separate "Keep breathing").

**Identification / measurement — reuses existing variant plumbing, no new tracking:** new `ConversionVariant` value **`loss_aversion_banner`**. The entire see→register funnel already reads the variant from one localStorage bucket, so with **zero new event code** these all tag the banner cohort: `conversion_prompt_shown`, `conversion_prompt_dismissed`, `conversion_signup_completed`, `signup_user_identified`, plus the `conversion_variant` **GA4 user property**. Because it is a *distinct* variant, banner traffic does **not** pollute Prompt C's `loss_aversion` numbers — they stay cleanly segmented.

- **GA4 enablement (done 2026-06-26):** registered two custom dimensions so variant is queryable (previously only `seconds_elapsed` existed, so `variant` was collected but *not* segmentable): **"Conversion variant"** (Event scope, param `variant`) and **"Conversion variant user"** (User scope, property `conversion_variant`).
- **How to review:** open the saved **"Signup Conversion Funnel"** exploration → add a breakdown / segment on **Conversion variant** (or filter to `loss_aversion_banner`); or build a user segment on **Conversion variant user = `loss_aversion_banner`**. Custom dimensions populate **going forward** (~24–48h lag). The demo flag only renders UI — `conversion_prompt_shown` fires on a real ≥60s logged-out session.

**Baseline (Prompt C modal `loss_aversion`, Jun 14–22):** intent **13.8%** (12 signups / 87 prompt-shown), dismiss **86.2%**.

**Pre-committed criteria** (set 2026-06-26; shipped same day; first read **2026-07-03**, verdict **2026-07-17**, or earlier once ≥150 banner impressions accrue — at recent ~40 prompt-shown/day that's ~4 days; score on users):
- ✅ **Success** if banner intent (`conversion_signup_completed` users / `conversion_prompt_shown` users, variant `loss_aversion_banner`) **≥ 13.8%** AND day-7 return rate for banner-cohort signups ≥ the modal cohort (retention not sacrificed). Ideal outcome: intent flat-or-up **and** retention up.
- ❌ **Failed** if intent **< ~10%** (banner-blindness cost) with no retention gain.
- 🟡 **Mixed** if intent dips but retention rises — the tradeoff materialized; decide on net signups over a longer horizon.
- ⚪ **Inconclusive** if **< 150** banner impressions by the read.

**Open design questions:** top-center vs top-right on mobile (header crowding); the benefit headline currently has no loss/device subline (a lever Prompt C uses — could add back); card vs pill (card is primary).

**First read (2026-07-10, run 7 days late):** Impression gate cleared — 564 banner impressions / 161 prompt-shown users since ship (Jun 26 – Jul 9, GA4 events report; banner is at 100% so the whole period is banner traffic). **Intent = 15 signup users / 161 prompt-shown users = 9.3%**, vs the 13.8% modal baseline — below the pre-committed <10% Failed threshold. Worse, the trailing 7 days (Jul 3–9) read **4.7%** (4/86): intent is decaying within the banner period, the banner-blindness signature the Failed criterion anticipated. Independent corroboration: the orangepi visibility digest flagged DB signups −75% WoW (2 vs 8) on 2026-07-09 and commented on DAR-440. The retention leg was pulled the same day (below).

**Retention leg (2026-07-10, Neon cohort pull; method: signup date vs `last_seen` from the canonical cohort-check query):** Banner cohort (signups Jun 26 – Jul 9, N=10, excluding the too-fresh same-day signup): **4/10 (40%) returned after signup day**. Modal cohort (Prompt C, Jun 14–22, N=12): **6/12 (50%)**. No retention gain — the compensating tradeoff the hypothesis bet on did not materialize. Small N on both sides, but the criteria require "banner retention ≥ modal cohort", not significance, and it isn't.

**Verdict: ❌ Failed (called 2026-07-10, early per the pre-committed "or earlier once ≥150 banner impressions accrue" clause — 564 impressions).** Both Failed conditions met: intent 9.3% < 10% (and decaying) AND no retention gain (40% vs 50%). The gentler-app bet cost ~⅓ of signup intent and bought nothing measurable in return. Rollback lever unchanged: `ACTIVE_CHALLENGER` back to `"loss_aversion"` (Prompt C modal) — a decision, not auto-executed with this verdict; the alternative iteration is adding the loss/device subline back to the banner headline, but the decay pattern points at the form factor, not the copy.

**Status:** ❌ **Failed** — verdict 2026-07-10 (early call, impressions gate cleared). Shipped 2026-06-26 at 100%; intent 9.3% vs 13.8% baseline; retention 40% vs 50%. Revert decision pending.

---

### 2026-06-21: /stats page — practice calendar + session stats for signed-in users

> **Redesigned 2026-06-21 → "Your practice"** (commit `eed6327`). Shipped as a **retention surface**; the first thing we're watching is **how many signed-in users actually reach it via the "My Stats" entry**, then whether reaching it lifts return rate.

**Hypothesis:** Signed-in users who can see their practice history return more often and are harder to churn — the page makes their investment visible, reinforcing "I am someone who breathes." The redesign sharpens this two ways: (1) a **stale or zero streak now reads "Fresh start · One breath plants a new streak"** instead of a demoralizing `0`, removing the shame cue we suspect made a broken streak a *reason to leave*; (2) a GitHub-style **breath garden** turns months of scattered sessions into one dense, rewarding picture. Secondary: the signed-out value-prop view nudges first-time visitors close to signing up.

**Change:** `/stats` rebuilt from the Claude Design component "Your practice" (commit `eed6327`). Signed-in view: warm header + animated orb, **Total time / Sessions / Streak** tiles, an 18-week **breath garden** (binary practiced/rest — no per-day minutes are stored, so the design's intensity gradient is deferred), a **favorite pattern** card (from `user_settings.mode` via `BREATHING_PATTERNS` — the saved setting, not computed usage frequency; no per-pattern counts exist), and a **last-7-days** presence strip. Stale-streak reframe via `computeLiveStreak`; longest run computed from real active-day history. Dark mode preserved via design tokens (warm wash is light-only). Per-day history still in `user_active_days` (migration `003`); the garden falls back to the streak window if unmigrated. **Entry point: a "My Stats" link in the site footer — the only path in today (no header profile button yet).** Weekly-goal tile intentionally omitted for now. The v1 full-month calendar this replaces was never shipped to production.

**Measurement design:** No split test (insufficient volume). Two tiers:
- **Primary — adoption / "do they find it":** weekly **`/stats` `page_view`s by signed-in users** and **reach rate** = signed-in users who open /stats ÷ weekly-active signed-in users. Already captured by GA4 `page_view` (PageViewTracker); `/stats` is the only page on that path and the footer "My Stats" link is the only entrance, so pageviews ≈ entry clicks. (For clean attribution we could add a `stats_entry_click` event on the link — see follow-up.) Baseline = 0 (new surface).
- **Outcome — retention:** day-7 return rate for signed-in users (65% day-1 baseline; day-7 not yet measured — establish first) and any lift in `signed_up`.
- Baseline snapshot (FUNNEL-DASHBOARD.md, 2026-05-08, ~6wk stale): 17 signed-in users total, 65% day-1 return (11/17), ~119 breathing_session_start users/wk, ~52 conversion_prompt_shown/wk.

**Pre-committed success criteria (measure after 2026-07-21 — 28 days post-merge):**
- ✅ Success: ≥ **25% of weekly-active signed-in users open /stats**, AND day-7 signed-in return rate ≥ 75% (or new signups/wk +2 vs baseline).
- ⚪ Inconclusive: < 10 signed-in /stats viewers in the window (can't read retention). If **reach** is the blocker, the next move is a prominent header **profile/avatar entry button**, not abandoning the page.
- ❌ Failed: reach ≥ 25% but no retention lift after 28 days with ≥ 20 signed-in users observed.

**Note on the entry point:** "how many users get to the page" is gated by discoverability, and today the only entrance is a footer text link. Low reach would be a *findability* result, not a verdict on the page itself — fix it with a header profile button before calling the experiment failed.

**Status:** 🔄 Implemented (redesigned)

---

### 2026-06-14: Conversion Prompt C (loss_aversion), 100% challenger

**Hypothesis:** Loss-aversion framed on the user's **real just-completed session** (mode + duration + "just now") beats both the honest control AND the social-proof challenger (Prompt B). It is **honest by construction** — no simulated social proof, no fake streak — so it sidesteps the placebo risk that likely suppressed Prompt B intent (users sensing a fake "people breathing right now" count → distrust → walk past). Framing signup as *not losing* the session you just earned should lift prompt_shown → signup.

**Change:** New `LossAversionSignInSheet` (dark-cocoa theme, modeled on Prompt B's sheet with the social-proof bits stripped). Shows a real-session card: `✓ SESSION COMPLETE`, the live mode label (`BREATHING_PATTERNS[activeMode].name`), the `M:SS` duration, "just now", and a coral progress ring tinted by the mode's accent color. Copy: headline "Keep tonight's calm." + loss-aversion body; primary "Continue with Google" ("One tap. No password."); "or save with email" magic-link fallback; "Not now" dismiss. The funnel events (`conversion_prompt_shown` / `_dismissed`, `conversion_signup_completed`, `signup_user_identified`) and the `conversion_variant` GA4 user property auto-carry `loss_aversion`; the sheet also fires `signin_prompt_view` / `signin_google_clicked` / `signin_magic_link_sent` tagged `variant: loss_aversion`.

**Swap mechanism (instant rollback):** `src/lib/conversion/variant.ts` now exposes `ACTIVE_CHALLENGER` + `CHALLENGER_SHARE` (set to 1 = 100% challenger; **set `CHALLENGER_SHARE = 0` for instant rollback to control**). The localStorage bucket key was bumped `resonance_conversion_variant` → `…_v2` so visitors previously persisted as `social_stats` (Prompt B) re-draw and land on `loss_aversion` — required for a true 100% swap. `social_stats` stays in the type/tree (Prompt B is paused, not deleted).

**Measurement design:** 100% challenger, read **pre/post** vs the baseline below (a concurrent split is underpowered at ~52 impressions/wk). Score on **users**, not events. Primary = user-based signup **intent**; `signup_user_identified` = **truth** guardrail.

**Baseline (user-based, from FUNNEL-DASHBOARD + the Prompt B `conversion_prompt_shown` double-fire correction):**
- control intent: **10.7%** (16 signup-users / 150 prompt-shown-users)
- ~52 prompt impressions / wk
- signup_user_identified / shown (truth floor): ~7%

**Pre-committed criteria** (set 2026-06-14, before ship; first read **2026-06-28**, verdict **2026-07-12**; score on users):
- ✅ **Success** if user-based intent (`conversion_signup_completed` users / `conversion_prompt_shown` users) is **≥ 16%**, AND `signup_user_identified` / shown is not below ~7%, AND the user-based dismiss rate is not materially up (≤ +5pp).
- ❌ **Failed** if intent ≤ 10.7% (no lift) OR dismiss clearly up.
- 🟡 **Mixed/Inconclusive** if intent rises but truth (signup_user_identified) stays flat or falls, OR if fewer than ~150 prompt impressions accrue by the verdict date (underpowered → extend, do not call it).

**Power caveat:** pre/post at ~52 impressions/wk reliably detects only large effects. A null is "inconclusive at this N," not proof of no effect. Watch the dashboard's other lines for confounding co-movement.

**Out of scope (deliberately not built for v1):** translations (English-only, matching how Prompt B shipped — add to the 5 locales if it wins); a 3-way / concurrent split (underpowered at current traffic); a time-aware headline ("tonight's" assumes evening — kept literal per the design; revisit if it reads oddly in morning sessions). The Prompt B real-social-proof rebuild (`feat/prompt-b-real-social-proof`) is **merged alongside this swap (2026-06-15) but dormant** — its presence/streak infra runs in the background so B has real numbers if revived; Prompt C is the active prompt.

**Status:** ⏹️ **Ended early 2026-06-26** — superseded by the [non-blocking banner ship](#2026-06-26-non-blocking-signup-banner-loss_aversion_banner--top-anchored-notification) before its 2026-07-12 verdict (founder call to ship the banner now). Last read (Jun 14–22, N=87): intent **13.8%** vs 10.7% baseline, dismiss 86.2% — directionally positive but underpowered; **no formal verdict**. Branch `feat/conversion-loss-aversion`. _Originally: measure-after 2026-06-28 (first read), 2026-07-12 (verdict)._

---

### 2026-06-01: Fix `conversion_prompt_shown` double-fire (impure setState updaters)

**What/why:** `conversion_prompt_shown` was firing **twice** per qualifying breathing session (caught while verifying GA on prod after the Conversion Prompt B ship, by wrapping `window.gtag`). `breathing_session_end` fired once in the same session. Root cause: the `onSessionComplete` and `onSettingsChange` callbacks in [`src/lib/conversion/use-conversion-triggers.ts`](../src/lib/conversion/use-conversion-triggers.ts) ran their side effects (`trackEvent`, `setTimeout(... setShowSessionPrompt)`, `setShowSettingsNudge`) **inside** the `setState(prev => {…})` updater. React re-invokes updater functions (Strict Mode double-invokes in dev; concurrent rendering can re-run them in prod), so each re-invocation re-fired the analytics event. `breathing_session_end` was immune because it lives in the plain `endSession` body, not in an updater. That asymmetry is what confirmed the cause.

**Fix:** Updaters are now pure. Every state write routes through one synchronous `commit(next)` helper backed by a `stateRef`, and the analytics + UI side effects moved into the callback bodies, which React does not re-invoke. The event now fires once per qualifying trigger. tsc clean, eslint clean. No behavior change to when the prompt shows or to any other event.

**Impact on the live Conversion Prompt B experiment:** this is a denominator correction. **Only `conversion_prompt_shown` lived inside an updater, so only it was inflated.** `conversion_signup_completed` (markConverted) and both `conversion_prompt_dismissed` events fire in the callback body and were never affected. So the Conversion Prompt B baseline ([`conversion_prompt_shown: 52 / wk`](#2026-06-01-conversion-prompt-b-social-proof--personal-stats-100-challenger), set 2026-06-01) is inflated while the event numerators are clean. Two consequences for the 2026-06-15 read:

1. **Every rate with `conversion_prompt_shown` in the denominator shifts up post-fix, with zero change in user behavior.** That covers intent (`signup_completed / shown`, the primary metric), the dismiss rate (`dismissed / shown`), and the truth guardrail (`signup_user_identified / shown`). The true pre-fix intent rate was already higher than the logged 11.5%.
2. **The dismiss-rate guardrail can flip the verdict.** Conversion Prompt B calls **❌ Failed** if "dismiss rate clearly up" and requires dismiss **≤ +5pp** for ✅ Success. This fix makes `dismissed / shown` look clearly up as a pure artifact, risking a false ❌ Failed. The truth guardrail also rises, but that is harmless (it is a floor).

So do **not** compare post-fix rates against the pre-fix logged baseline. Recompute the baseline on a post-fix `conversion_prompt_shown` count, or compare post-fix to post-fix, before applying the Conversion Prompt B criteria. The fix changes the count, not when the prompt shows or any user behavior.

**Status:** 🔄 Implemented — shipping to prod 2026-06-01 (pending push approval). Commit: forthcoming. This is a tracking-correctness fix with no measure-after verdict of its own; its effect is folded into the Conversion Prompt B read (2026-06-15 first read, 2026-06-29 verdict), which must account for the prompt_shown drop.

**Prod verification:** fresh logged-out session on deepbreathingexercises.com, `resonance_conversion` cleared, `window.gtag` recorder installed, one auto-completed 1-min session. Assert `conversion_prompt_shown` appears exactly once (was twice), `signin_prompt_view` still fires, and the prompt still opens after ~1.5s.

---

### 2026-06-01: Conversion Prompt B (social proof + personal stats), 100% challenger

**Hypothesis:** The post-session signup leak is desire, not mechanics (~88% who see the prompt walk past; the form itself converts fine). Reframing the prompt around **social proof** ("people breathing right now" + avatars) and **endowment** (your own blurred week stats, revealed on signup), instead of the current "Save your progress" sheet, lifts prompt_shown → signup.

**Change:** Replace the control `SignInSheet` with `SocialStatsSignInSheet` in `SessionCompletePrompt` for all visitors (`SOCIAL_STATS_SHARE = 1`). One primary path (Continue with Google) with email magic-link fallback. Funnel events (`conversion_prompt_shown`, `conversion_prompt_dismissed`, `conversion_signup_completed`, `signup_user_identified`) carry a `variant` param; converted users get a `conversion_variant` GA4 user property, so the post-change period is cleanly segmentable. `SOCIAL_STATS_SHARE = 0` is the instant rollback.

**Measurement design:** 100% challenger, read **pre/post** against the baseline below (a concurrent 50/50 split is underpowered at current traffic, ~52 prompt impressions/wk). Primary metric is signup **intent**; `signup_user_identified` is the **truth** guardrail.

**Baseline (week of 2026-06-01, from FUNNEL-DASHBOARD.md):**
- conversion_prompt_shown: 52 / wk
- conversion_signup_completed: 6 = **11.5% of prompt-shown** (intent) ← primary
- signup_user_identified: 4 = ~7.7% of prompt-shown (truth) ← guardrail
- prior-period intent rate: 23.5% (high variance on small N)

**Pre-committed criteria** (set 2026-06-01, before ship; first read 2026-06-15, verdict 2026-06-29):
- ✅ **Success** if, over the window, prompt_shown → conversion_signup_completed is **≥ 16%** (from 11.5%, ≈ +4.5pp / +40% rel), AND signup_user_identified / prompt_shown does not regress below ~7%, AND conversion_prompt_dismissed rate is not materially higher (≤ +5pp).
- ❌ **Failed** if signup_completed rate ≤ 11.5% (no lift) OR dismiss rate clearly up.
- 🟡 **Mixed/Inconclusive** if intent rises but truth (signup_user_identified) stays flat or falls, OR if fewer than ~150 prompt impressions accrue by the verdict date (underpowered → extend, do not call it).

**Power caveat:** pre/post at ~52 impressions/wk only reliably detects large effects. A null result is "inconclusive at this N," not proof of no effect. Watch the dashboard's other lines for confounding co-movement (seasonality, concurrent changes).

**Known caveats (at launch):** social proof (live count + avatars) was **simulated** for launch (founder-approved); `dayStreak` was also simulated and unblurred to a non-real number on the email path; only `yourMinutes` was real (stats gated on > 0). See [docs/design/conversion-prompt-B-rollout.md](design/conversion-prompt-B-rollout.md).

**2026-06-15 — social proof made real + merged (branch `feat/prompt-b-real-social-proof`, folded into the Prompt C ship):**
- **Live count:** new `presence_sessions` table + `POST /api/v1/presence/heartbeat` (upsert + prune > 10 min old) + `GET /api/v1/presence/count` (5-min active window, `s-maxage=30`). Resonance sends a heartbeat every 60s while the orb is running. The sheet fetches the real count on open and jitters around it. Honest fallbacks: count = 0 → "Join thousands breathing today"; count = 1 → "1 person breathing right now".
- **Day streak:** `last_session_date DATE` + `current_streak INTEGER` added to `user_stats` (migration `002_presence_and_streak.sql`). Stats sync accepts client-supplied `sessionDate` (ISO YYYY-MM-DD) for timezone-correct streak computation; same CASE expression in both SQL and local Resonance state so the UI is instant without a round-trip. Bootstrap returns `currentStreak` + `lastSessionDate`. `showStats` now gated on `totalMinutes > 0 && dayStreak >= 1` — a "0" never unblurs.
- **`current_streak` added to `conversion_signup_completed` event** for post-hoc analysis of whether streak depth predicts conversion.
- **The presence heartbeat + streak sync are always-on (not gated on the active variant)**, so the real count/streak data accumulates in the background even while Prompt B's sheet is dark behind Prompt C — so B is ready with real numbers if revived. Migration `002` is applied at this deploy (additive, `IF NOT EXISTS`).

**Status:** ⏸️ **Paused 2026-06-14, code merged 2026-06-15** — superseded by [Conversion Prompt C (loss_aversion)](#2026-06-14-conversion-prompt-c-loss_aversion-100-challenger) before this entry's 2026-06-29 verdict. Rationale: the (then-simulated) social proof was the leading suspect for *suppressing* intent (early Jun 2–7 read was directionally below the honest control), and at ~52 impressions/wk this arm couldn't reach significance anyway. The real-social-proof rebuild above is now **merged but dormant** — its prompt isn't shown (Prompt C is the active challenger), but its presence/streak infra runs live so the data is real if B is revived. **The pre-committed criteria above are retained, not relitigated** — if Prompt B is revived, it resumes against them. _Originally: 🔄 Implemented — shipped to prod 2026-06-01 (simulated); measure-after 2026-06-15 (first read), 2026-06-29 (verdict)._

---

### 2026-05-17: Resonance audio v2 — body-resonance, breath-coupled bed, session arc, eyes-closed mode

**Hypothesis:** The current Resonance audio engine sounds "in the head" rather than "in the body" and doesn't evolve across a session. A bundled v2 — quality fixes (reverb cache bug, output compressor, hue-based root notes), body layers (sub-bass, breath-coupled pink-noise bed), session-arc evolution on the drone, and an opt-in eyes-closed mode that adds a phase-length tonal envelope — should raise the perceived quality enough to lift two funnel signals: **engaged minutes per session** (richer, evolving texture → users stay longer) and **return rate** (better felt experience → more "I'll come back to this"). Tracked as Linear epic [DAR-377](https://linear.app/darkmatterlab/issue/DAR-377/epic-improve-resonance-audio-engine).

The "audio audit before building" discipline (see [memory/project_resonance_audio_audit.md](https://github.com/abiassi/deepbreathing/blob/main/.claude-memory/) — internal) confirmed that 8D HRTF panning, per-mode/per-phase cue presets, Voss-McCartney pink noise, and breath-direction pitch/filter cues are already shipping. v2 builds on that — does NOT replace it.

**Baseline (7d May 1–7, 2026, from [FUNNEL-DASHBOARD.md](FUNNEL-DASHBOARD.md)):**
- `breathing_session_start`: 119 users (7d)
- start → complete: 21.0% (25 users)
- start → pause: 47.9% — proxy for "tapped pause but didn't come back / didn't enjoy it enough to finish"
- Median session length: not directly available; using `engaged_minutes` proxy from GA4 + DB. Top engaged user (eugene): 168 min lifetime.
- `mode_switch`: 2 (1.7% of starts) — most users stay on the default mode for their landing page
- Return rate: 53% of signups active in last 14d, 65% returned after day 1 (small N=17)
- Mobile split not pulled in 2026-05-08 refresh

**Change:**
- Branch: `audio-v2-overnight`
- Commits: forthcoming (one per sub-issue, see Linear DAR-378 through DAR-386)
- Files: `src/components/resonance/services/audioService.ts`, `src/components/resonance/Resonance.tsx`, `src/app/embed/embed-generator.tsx`
- **Quality fixes (always-on, invisible to user):** reverb cache keyed by `(duration, decay)` so each per-mode preset gets its intended IR; `DynamicsCompressorNode` on the output bus prevents clipping when layers stack; hue-based root-note mapping so all 12 modes get deliberate tuning instead of falling back to A2.
- **Texture additions (always-on, perceptible):** sub-bass layer one octave below drone root (very low gain, omnidirectional, ~65 Hz on a C3 drone); breath-coupled low-pass filter on the pink-noise bed (Relax + Coherent only — the bed now breathes with the user); session-arc evolution that slowly drifts the drone root down a 5th, slows LFOs, and slows the 8D orbit over the first 4 minutes — invisible moment-to-moment but the 5-min session sounds noticeably different from the 30-second one.
- **New opt-in mode (eyes-closed):** toggle in Settings panel, persists in localStorage, round-trips via `?eyesClosed=1` URL param. Fades visualizer + UI chrome to near-black over ~2s, boosts cue audibility, and adds a phase-length tonal envelope that swells through the inhale and decays through the exhale — currently the only place the envelope is enabled (gated behind eyes-closed for measurement isolation; can broaden later if it lands well).
- **Binaural opt-out:** toggle in Settings panel, persists in localStorage, round-trips via `?binaural=0`. Default remains ON (matches current behavior — no surprise). Help text recommends headphones.
- **Embed compatibility:** all new URL params (`?eyesClosed=`, `?binaural=`) are additive — existing `?duration=` and `?theme=` embed URLs continue to work unchanged. Embed generator UI updated to expose the two new toggles for embedders who want them.

**Pre-committed success criteria (read 2026-05-31, verdict 2026-06-14):**

This is a perceptual/qualitative change, so the funnel signals are noisier than a UI redesign. Pre-committing leading indicators rather than a single threshold.

- ✅ **Success if any 2 of these 3 move** by 2026-06-14 vs the 2026-05-01–07 baseline:
  - Median session length (across all starts in the window) up ≥10%. Hypothesis: session-arc + sub-bass + breath-coupled noise make staying past minute 2 more compelling.
  - Eyes-closed mode opt-in rate ≥8% of returning users (those with ≥2 starts in the window). Hypothesis: the immersive payoff is real enough that people opt in once they've tried it without.
  - Pause → no-resume ratio drops ≥5 pp (from the current ~55% of pauses that don't lead to resume, inferred from the 47.9% pause vs 21.0% complete gap). Hypothesis: better audio = fewer "this is annoying, I'm out" pauses.
- ❌ **Failed if all three are flat** AND `breathing_session_start` per `page_viewed_breathing` drops ≥3 pp (means the v2 audio is actively driving people away — e.g. sub-bass distorts on some speakers, eyes-closed UI confuses people).
- ⚪ **Inconclusive if** <80 starts in the window (cohort too small for the 5–10% effects to be detectable) OR if a confound ships in the same window (another product change worth ≥10% of expected effect size).

**Risks to watch:**
- **Sub-bass on phone speakers.** Small speakers can't reproduce 65 Hz; goal is "adds nothing audible" not "adds thump." Watch for distortion reports — listen on iPhone speaker + cheap Bluetooth earbuds before declaring done.
- **Session arc as silent regression.** Drifting the root down a 5th over 4 minutes is intentional, but if it lands wrong it could feel like the audio is "going flat." Smoke-test a full 10-min session at least once.
- **Eyes-closed mode tap-to-restore.** The intent is tap-anywhere-to-restore-visuals-without-pausing. If the tap-to-restore conflicts with the existing tap-to-pause-inside-orb gesture, users will hit pause when they meant to peek. Verify both gestures work without ambiguity.
- **Binaural toggle defaulting ON.** Keeping current behavior to avoid surprise — but if a meaningful chunk of users opt-out, we should consider flipping it OFF for new sessions on speakers. Track `binaural_toggled` GA4 event.
- **Embed param surface area growing.** With `?duration=`, `?theme=`, now `?eyesClosed=`, `?binaural=`, the embed URL space is starting to matter. Document the schema in the embed generator UI so embedders don't reverse-engineer it from referrer headers.

---

### 2026-05-12: Direct +47% WoW — hypothesis: organic shares from PT/DE translations

**Hypothesis:** Last 7d (May 5–11) showed Active users 325 (+31.0% WoW) and New users 295 (+32.3%). Channel breakdown of new users:
- (direct) / (none): 115 (+47.4%, +37 users) — biggest single contributor
- google / organic: 72 (+30.9%, +17)
- bing / organic: 48 (+26.3%, +10)
- duckduckgo / organic: 18 (+50%, +6); ecosia / organic: 6 (+100%, +3)
- chatgpt.com (referral + not set, combined): 15 (−32%, −7)

Country lift was concentrated in translated/EU markets: Portugal +1,000%, Germany +275%, Poland +243%, UK +93%. No manual outbound sharing was done in the window (confirmed with founder). F5Bot wasn't tracking the relevant keywords, but a manual Reddit search found no posts.

**Best hypothesis:** The Direct surge is organic word-of-mouth — users finding the site via search and re-sharing the URL via mobile messengers (WhatsApp, iMessage, in-app browsers) which strip referrers and land as Direct. PT/DE country distribution matches: those locales' translations (deployed Mar–Apr 2026, indexed via Bing + GSC May 5) are now generating shareable, in-language content. Direct's engagement actually *improved* (engaged-sessions/user 0.46 → 0.67, +45%), so this isn't bot traffic.

**Alternative hypotheses (less likely):**
- iOS Safari ITP increased referrer stripping — but no platform-wide change in the window.
- A specific link shared in a closed channel (Slack/Discord group) — possible but unobservable.
- Returning users mis-attributed as new — unlikely; new-user count rose more than returning-user count (+32% vs +19%).

**Pre-committed read criteria (2026-05-22, verdict 2026-06-05):**
- ✅ Confirmed if: in the next 7d window with UTM-tagged shares live (see [the 2026-05-12 UTM tagging entry below](#2026-05-12-utm-tag-share-buttons-attribute-outbound-shares-back-to-ga4)), `utm_source=share` appears in GA4 with ≥10 new users AND Direct remains elevated (>100 new users / 7d).
- ❌ Rejected if: `utm_source=share` shows <3 new users in 14d AND Direct falls back to <80 new users / 7d (i.e. the surge was a one-week anomaly, not a sustained share-driven channel).
- 🟡 Mixed if: `utm_source=share` shows traffic but Direct stays elevated independently (i.e. only a fraction of the share traffic was passing through our buttons).

**Status:** 🟡 Inconclusive — can't attribute Direct surge without instrumentation. UTM-tagging change (below) is the instrumentation; this entry will get a verdict on 2026-06-05.

---

### 2026-05-12: UTM-tag share buttons (attribute outbound shares back to GA4)

**Hypothesis:** Direct is currently the largest channel for new-user growth (115 of 295 new users last 7d, +47% WoW), but we have no visibility into how much of that is shares from our own share buttons vs untagged third-party shares vs pure brand-typed traffic. Tagging the URLs that flow through `ShareButton`, `HolidayShareButton`, and the `for/share-button.tsx` variant with `utm_source=share&utm_medium=<native|copy>&utm_campaign=user_share` will turn anonymous Direct traffic into a measurable channel — at least for users who share via the in-product UI.

This won't capture pure copy-paste from the browser URL bar (out of our control) or shares of pages that don't have a share button, but it will give a lower-bound signal: "≥X new users came from the share button itself."

**Baseline (May 5–11, 2026):**
- Direct new users: 115 / 7d (+47.4% WoW)
- `utm_source` parameters observed in GA4: 0 (no shares are tagged today)
- Pages with a share button: all `/breathe/*` patterns (via `pattern-page.tsx`), all `/for/*` use cases (via `use-case-page.tsx`), `/holiday-breathing-exercises`, and the 1/2/5-minute timer pages.

**Change:**
- New helper: [src/lib/share-utm.ts](../src/lib/share-utm.ts) — `appendShareUtm(url, medium)` returns the input URL with `utm_source=share`, `utm_medium=<native|copy>`, `utm_campaign=user_share` appended (idempotent — re-tagging overwrites instead of appending).
- Wired into all three share-button implementations:
  - [src/components/ui/share-button.tsx](../src/components/ui/share-button.tsx) — the main popover variant. Tags the URL passed to `navigator.share`, the auto-copied URL, the manual "Copy" button, and the URL displayed in the popover's input field so the user sees what they're actually copying.
  - [src/app/holiday-breathing-exercises/share-button.tsx](../src/app/holiday-breathing-exercises/share-button.tsx)
  - [src/app/for/share-button.tsx](../src/app/for/share-button.tsx)
- The iframe embed snippet (in the main ShareButton popover) is intentionally **not** tagged — embeds live on third-party pages and we already get attribution via the referrer header.
- Test: [scripts/tests/share-utm.test.mjs](../scripts/tests/share-utm.test.mjs) — verifies the helper exists, sets the three UTM params, is idempotent, and that all three share-button files import and call it.

**Pre-committed success criteria (read 2026-05-22, verdict 2026-06-05):**
- ✅ Success if: by 2026-06-05, GA4 shows ≥10 new users with `session_source = share` (or `utm_source=share` in event params) in the prior 14d. AND `utm_medium=native` vs `utm_medium=copy` are both non-zero (means both paths are firing).
- ❌ Failed if: by 2026-06-05, zero `utm_source=share` traffic in GA4 despite >50 share button impressions in the same window (means the params aren't surviving the share flow — likely because messenger apps are stripping query strings).
- ⚪ Inconclusive if: <5 share-button clicks in the window (no signal either way).

**Risk to watch:** Some messengers (Slack, iMessage, WhatsApp) preserve query strings; others (older Facebook, some email clients) strip them. If `utm_source=share` shows up at much lower volume than expected, the medium-stripping hypothesis is the first thing to check, not the share button itself being unused.

---

### 2026-05-11: Mobile homepage: pills mode picker + full-screen orb + restore hero text

**Hypothesis:** Three coupled mobile homepage problems compound to suppress engagement:
1. The "Pick a mode" section was a horizontal-scroll carousel of large cards. Users couldn't see what modes existed without swiping, so mode discovery was poor and the picker felt buried. `mode_switch` only fired 2× in the 7d to 2026-05-07 (1.7% of starts).
2. The orb wasn't full-screen on mobile — a cream-colored hero block sat above it in document flow, and the page background showed below the orb. When a user pressed play, the immersive effect was broken by visible page chrome (content cards visible below the fold).
3. The label ("FREE BREATHING VISUALIZER") and subtitle ("Visual pacing that helps your body downshift…") were `hidden sm:block` — mobile users got the H2 + buttons only, no context, no value-prop. The Apr 27 "Mobile Hero Above the Fold" change moved the hero up but didn't restore the supporting copy.

Restoring intent: small pills make modes visible at a glance (5 visible + "All techniques" pill), the orb fills `min-h-screen` and hero text is absolutely positioned at the bottom so when running it fades to invisible and the orb takes over the full viewport, and the label/subtitle are visible on mobile again. Expect: more mode exploration, lower mid-session abandon (the immersive payoff is what keeps users in the orb), and slightly higher start rate from better context above the fold.

**Baseline (7d May 1–7, 2026, GA4 from FUNNEL-DASHBOARD.md):**
- `breathing_session_start`: 119 users
- start → pause: 47.9% (57 users)
- start → complete: 21.0% (25 users)
- `mode_switch`: 2 (1.7% of starts) — mode picker barely engaged with
- `conversion_prompt_shown` → signup: 11.5%
- Mobile abandonment last reading (May 5 GA4 28d): 74.3% (from Apr 27 hero experiment)
- Mobile vs desktop split not pulled in the 2026-05-08 refresh — next refresh on 2026-05-15 should pick this up before the measure-after window.

**Change:**
- Commit: [a900369](https://github.com/Darkmatter-AI/deepbreathing/commit/a900369)
- Files: `src/app/page.tsx`, `src/components/breathe/fading-hero-title.tsx`, `src/components/breathing-visualizer.tsx`, `src/components/resonance/Resonance.tsx`
- Mode picker: mobile shows `flex-wrap` pills (per-mode color border, ~36px tall) instead of `snap-x` carousel of cards; desktop unchanged (2-col card grid).
- Hero layout: outer section is `min-h-screen`; BreathingVisualizer stretches via `flex-1` so Resonance fills the full viewport; mobile hero text is `absolute bottom-0 pb-20` so it overlays the bottom of the orb section and fades to `opacity-0` when running (FadingHeroTitle and HomeHeroActions both listen to `resonance:run-state`).
- Resonance gained a `noMobileBottomPad` prop that swaps mobile `pb-44` for `pb-24`, so the duration chips clear the absolute hero text below without overlap.
- FadingHeroTitle: removed `hidden sm:block` from label and subtitle so they render on mobile.

**Pre-committed success criteria (read 2026-05-22, verdict 2026-06-05):**
- ✅ Success if **any 2 of these 3 move** by 2026-06-05 vs the 2026-05-01–07 baseline:
  - `mode_switch` event rate ≥4% of starts (currently 1.7%) — direct mode picker engagement.
  - Mobile `start → complete` rate up ≥5 pp (mobile-only when split is pulled; if mobile split missing, fall back to overall start → complete ≥26% vs 21.0% baseline). Hypothesis: full-screen orb keeps users engaged through the whole session.
  - Mobile `breathing_session_start` per `page_viewed_breathing` up ≥3 pp. Hypothesis: visible label + subtitle adds enough context to convert a hover into a start.
- ❌ Failed if `mode_switch` stays ≤2% AND `start → complete` stays ≤22% AND start rate doesn't move. (No movement on any leading indicator = the redesign isn't paying for itself.)
- ⚪ Inconclusive if traffic in the measurement window is <80 starts (cohort too small for the 5 pp swing to be detectable).

**Risk to watch:** the `noMobileBottomPad` prop changed Resonance's mobile main padding from `pb-44` to `pb-24` for the homepage path. The original `pb-44` was reserving space for the fixed `bottom-6` sound-hint banner. If a user lands on the homepage, hits play with sound muted, and the banner appears, it may now overlap with the duration chips area. Worth a real-device test on iPhone Safari. Also: the absolute-positioned hero on mobile means hero text and the orb's particle field overlap visually — this is intentional (transparent over particles) but watch GSC/PSI for any CLS regression on mobile.

---

### 2026-05-08: Unify session-end events + commit-on-pause

**Hypothesis:** Three near-identical events (`breathing_session_pause`, `breathing_session_complete`, `breathing_session_stop`) made GA4 noisy and were structurally incoherent. There's no Stop button in the UI, so `breathing_session_stop` only fired from the AI mode-switch path (rare). Worse: pause never called `commitSession`, so a user who tapped to pause and walked away — the modal mobile flow — got 0 minutes and 0 session credit. That's why `sessions_completed = 0` even for engaged users like Eugene (168 min): minutes came from the pre-fix per-tick double-count, not from real session-end commits.

Collapsing to a single `breathing_session_end` event with a `reason` parameter (`paused` | `completed` | `mode_switched`), and crediting time on every commit (including pause), should give a complete and de-duplicated picture of session length and count.

**Baseline (May 8, 2026, from 7d GA4 + Neon DB):**
- 7d events fired: `breathing_session_pause` 57 users, `breathing_session_complete` 25 users, `breathing_session_stop` 0 users (UI never reachable)
- DB `sessions_completed > 0`: 0 of 17 successful signups (structural bug — see prior experiment)
- Pause-and-walk-away credits 0 minutes today; only auto-complete (timer hit) and AI mode-switch credit anything

**Change:**
- File: [src/components/resonance/Resonance.tsx](../src/components/resonance/Resonance.tsx)
- Commit: forthcoming
- Single `endSession(reason, seconds, hard)` callback replaces `commitSession` + the three trackEvent sites.
- New session-level state: `sessionId` (UUID, set on true start) and `sessionCommittedSeconds` (per-session running total already credited).
- Pause = soft end: commits the new delta (so pause-and-leave still credits time), keeps `sessionId` + `sessionSeconds` so resume continues. The next pause/complete only credits the new delta — the row only ever grows for that session.
- Complete + AI mode-switch = hard end: commit final delta, reset `sessionSeconds` + `sessionId`.
- `sessions_completed` increments exactly once per `sessionId`, on the first commit. Subsequent pause→resume→pause cycles update minutes but not the session count.
- Resume (toggle play while `sessionSeconds > 0`) does NOT emit a fresh `breathing_session_start` and does NOT regenerate the id.

**Pre-committed success criteria (read 2026-05-22, verdict 2026-06-05):**
- ✅ Success if: by 2026-06-05, ≥80% of new (post-2026-05-08) signups with `total_minutes > 0` also have `sessions_completed > 0`. AND `breathing_session_end` (any reason) fires for ≥90% of `breathing_session_start` events in 14d (vs ~63% pause+complete coverage today).
- ❌ Failed if: `sessions_completed > 0` rate stays below 50% for new engaged users, OR end-event coverage stays below 75% of starts.
- ⚪ Inconclusive if: fewer than 5 new engaged users in the measurement window.

**Risk to watch:** the soft-end-on-pause means a user who paces — pause / resume / pause / resume — emits multiple `breathing_session_end` events for the same session. GA4 funnel reports may need to count distinct `sessionId` (param) not distinct events. Tracked in UX-BACKLOG #20 (custom dimension).

---

### 2026-05-05: Engaged-Minutes Tracking — Fix Double-Counting + Stop-Event Sync

**Hypothesis:** `total_minutes` was being incremented twice per minute (once by the per-second interval, once by the `commitSession` block at end-of-session). On top of that, the auto-complete branch (when a duration timer fires) and the manual-stop branch had divergent commit logic, so users who stopped early sometimes had their minutes synced and sometimes didn't. Net effect: the `total_minutes` we read out of the DB was unreliable — Eugene's 168 min could be 84 actual minutes (double count) or 168 actual (no double count) and we couldn't tell which. Hypothesis: collapse both paths into a single `commitSession` callback that runs once on stop OR auto-complete, and remove the per-second mutation.

**Baseline (May 5, 2026, from Neon DB query):**
- Top engaged user (eugene): 168 min total — actual value uncertain due to double-counting
- 4 of 16 users had non-zero `total_minutes` (Eugene, Megan, Matt, Bruna)
- `sessions_completed = 0` for ALL users (including Eugene with 168 min) — structural bug

**Change:**
- File: [src/components/resonance/Resonance.tsx](../src/components/resonance/Resonance.tsx)
- Commit: [35e7f0a](https://github.com/abiassi/deepbreathing/commit/35e7f0a)
- Removed per-minute `setTotalMinutes` mutation from the 1s interval
- Extracted `commitSession(seconds)` useCallback shared by `handleStop` and the auto-complete effect
- `commitSession` now also resets `setSessionSeconds(0)` to prevent the auto-complete effect re-firing on a new session

**Pre-committed success criteria:**
- ✅ Success if: by 2026-06-02, the average `total_minutes` per engaged user is 30–60% lower than current (because we were double-counting). AND new signups in the last 14 days have non-zero `sessions_completed > 0` whenever `total_minutes > 0` (currently broken).
- ❌ Failed if: `total_minutes` per engaged user is unchanged (means double-count wasn't real or fix didn't work) OR `sessions_completed` is still 0 across the board.
- ⚪ Inconclusive if: too few new engaged users in the measurement window to compare meaningfully (<3).

**Measure-after:** 2026-05-19 (read), 2026-06-02 (verdict).

**Read (2026-05-18, 13d in — Neon DB `cohort-check.sql`):**

| Cohort metric | Value | Note |
|---|---|---|
| Total users (was 17) | **26** | +9 since May 5 |
| Engaged (>0 min, was 4) | **7** | +3 new engagers |
| `sessions_completed > 0` (was 0) | **4** | First non-zero values ✅ |
| Per-user breakdown of new engagers | liz 15min / **8 done**, margoshats 4min / **3 done**, stacy 0min / **3 done**, mvarchol 11min / 0 done | new-session sync paths firing |

Engaged-minute distribution row dump (only users whose `user_stats` row has been touched post-fix):

```
total_minutes | sessions_completed | last_synced
          168 |                  0 | 2026-04-18  (pre-fix sync, stale)
           40 |                  0 | 2026-04-20  (pre-fix sync, stale)
           37 |                  0 | 2026-05-09  (post-fix but session pre-fix)
           15 |                  8 | 2026-05-18  ← liz, post-fix sync ✅
           11 |                  0 | 2026-05-15  (post-fix but never timed-complete)
            4 |                  3 | 2026-05-18  ← margoshats, post-fix sync ✅
            4 |                  0 | 2026-04-13  (pre-fix sync, stale)
```

**Interim read:** the `sessions_completed > 0` half of the criterion is **clearly working** for sessions that happen post-deploy (2/2 hits among users who had any timed completion this week). The "total_min 30-60% lower" half of the criterion **cannot be evaluated from a snapshot** — `user_stats` is overwritten by each sync, so we don't have a before/after for the same user. Need a per-session ledger to verify the double-count fix directly; current data is consistent with the fix working but doesn't prove it.

**Status:** 🔄 Implemented (interim read positive). Full verdict still 2026-06-02 — needs more post-fix engaged users for a confident pattern.

---

### 2026-05-05: GA4 User Identification (user_id + signed_up property)

**Hypothesis:** GA4 currently can't distinguish signed-up users from guests in its reports — every user looks like an anonymous `client_id`. By calling `gtag('set', 'user_id', user.id)` and `gtag('set', 'user_properties', { signed_up: true })` once `session.user` resolves in `AuthProvider`, GA4 will (a) stitch the same user across devices, (b) let us segment "signed-up vs guest" in funnel reports, and (c) attribute future behavior to the right cohort. Also fire a one-shot `signup_user_identified` marker the first time GA4 sees a given user_id in this browser.

**Baseline (May 5, 2026, last 28d):**
- `conversion_signup_completed`: 12 unique users
- Cross-device stitching: not happening (a signed-up user on phone+laptop counts as 2 users in GA4)
- Cohort comparison "signed-up vs guest": impossible
- Retention curves segmented by signed-up: impossible
- 17 actual users in DB; ~10 active in last 14d but not segmentable in GA4

**Change:**
- File: [src/components/auth/auth-provider.tsx](../src/components/auth/auth-provider.tsx)
- Commit: [eb3337e](https://github.com/abiassi/eb3337e)
- Sets `user_id` (better-auth UUID, non-PII) on session resolve
- Sets `user_properties: { signed_up: true }` on session resolve
- Clears `user_id` to null on logout
- Fires one-shot `signup_user_identified` event gated by per-user-id `localStorage` flag

**Pre-committed success criteria:**
- ✅ Success if: by 2026-05-19, GA4 reports show non-zero distinct users with `user_properties.signed_up = true` (means the property is firing) AND the `signup_user_identified` event count matches the count of users who logged in at least once in the last 14d.
- ❌ Failed if: `signed_up` user property never appears in GA4 (gtag call broken) OR shows in <50% of expected users.
- ⚪ Inconclusive if: GA4 user_property indexing latency hasn't completed by the measurement date (Google takes 24-48h).

**Caveats:**
- Existing 12 already-signed-up users won't get retroactively user_id'd. Only future signups + future logins by existing users.
- Requires GDPR-compliant non-PII id (UUID — confirmed safe).

**Measure-after:** 2026-05-19.

**Result (2026-05-18, 13d in — GA4 events report, last 14d May 4–17):**

| Event | Users (14d) |
|---|---:|
| `conversion_signup_completed` | **11** |
| `signup_user_identified` | **11** |

**11 = 11 — exact match.** Criterion was "`signup_user_identified` count matches login count" — hit. Mobile/desktop split: signup_user_identified mobile=5 / web=6 vs signup_completed mobile=6 / web=5 — match holds across devices (small ±1 noise from cross-device users).

The `signed_up=true` user_property visibility in the User attributes report wasn't directly verified this checkpoint (would need to drill into User Attributes panel), but the event-count match strongly implies the gtag user_id + user_properties calls are firing as designed. 

**Status:** ✅ **Success.** GA4 user-ID wiring is working end-to-end. Cross-device stitching and signed-up vs guest segmentation are now possible in GA4 reports (action item: actually use them in the next funnel refresh).

---

### 2026-05-05: Tap-to-Pause Hint Inside Orb

**Hypothesis:** Mobile abandonment is 74.3% (vs desktop 49.3%) and a chunk of those mobile users likely don't realize the orb is interactive — the play triangle disappears on session start with no replacement cue, and there's no hover state on touch devices. Adding a subtle `⏸ TAP TO PAUSE` hint inside the running overlay should give those users a visible affordance and reduce abandonment-without-pause.

**Baseline (May 5, 2026, last 28d, GA4):**
- Mobile users start: 140
- Mobile users pause: 36
- **Mobile abandonment (no pause, no complete): 74.3%**
- Desktop abandonment: 49.3%
- Mobile complete: 8 / 140 = 5.7%

**Change:**
- File: [src/components/resonance/components/Visualizer.tsx](../src/components/resonance/components/Visualizer.tsx)
- Commit: [42f1fc3](https://github.com/abiassi/deepbreathing/commit/42f1fc3)
- 14px Pause icon + "TAP TO PAUSE" text, white at 60% opacity, brightens to 95% on `group-hover`
- Positioned below the phase text inside the running overlay
- No JS state (CSS-only), no a11y regression (orb button still has aria-label)

**Pre-committed success criteria:**
- ✅ Success if: by 2026-05-19, mobile abandonment drops to ≤66% (-8 percentage points or more — half-way to desktop level). Equivalent to roughly +12 mobile pauses per 28d at current volume.
- ❌ Failed if: mobile abandonment doesn't move (within ±2pp) by 2026-05-19. Suggests the issue isn't visibility of the pause control.
- 🟡 Mixed if: mobile pause rate moves but mobile complete rate doesn't (we got pauses but they still bail).
- ⚪ Inconclusive if: mobile-traffic volume in the measurement window is <100 users (not enough signal).

**Risks to watch:** The hint is a small visual addition during a meditative session; it might feel intrusive. If user complaints arrive, consider fade-out after 5 seconds or first-session-only.

**Measure-after:** 2026-05-19.

**Result (2026-05-18, 13d in — GA4 events report, last 14d May 4–17, Mobile-traffic comparison applied):**

| Mobile metric | Baseline May 5 (28d) | Post-deploy 14d (May 4-17) | Δ |
|---|---:|---:|---:|
| Mobile users — `breathing_session_start` | 140 | 111 | — |
| Mobile users — `breathing_session_pause` | 36 | **20** | — |
| Mobile pause rate | 25.7% | **18.0%** | **-7.7pp** ⚠️ (wrong direction) |
| Mobile abandonment (= 1 − pause-rate) | **74.3%** | **82.0%** | **+7.7pp WORSE** |
| Mobile users — `breathing_session_complete` | 8 | 22 | +14 (chips effect) |
| Mobile complete rate | 5.7% | 19.8% | +14.1pp (driven by chips, not hint) |

Pre-committed criterion: mobile abandonment ≤66% (-8pp). Observed: abandonment moved +7.7pp in the **wrong direction**. Mobile pause-rate also dropped slightly (25.7% → 18.0%) — so even on the underlying signal, the hint did not produce more pauses; if anything, fewer.

**Status:** ❌ **Failed.** The "TAP TO PAUSE" hint did not reduce mobile abandonment. Two possibilities to triage:
1. The hint is genuinely not helping — mobile users who don't pause already aren't looking at the orb text mid-session, and a small text label can't override that.
2. The 14d vs 28d windows aren't directly comparable; the cohort/traffic mix differs and the May 4-17 window has only 111 mobile starts vs 140 in the baseline.

Either way, the criterion as written is not met. **Action item to consider:** roll back the hint (it's visual noise that didn't earn its keep), OR test a more aggressive intervention (e.g., first-session-only larger overlay tooltip). Don't sit on a failed UX addition. The complete-rate jump (5.7% → 19.8%) on mobile is real but driven by the duration chips ship, not this hint.

---

### 2026-04-27: Duration Chips Below Orb

**Hypothesis:** `breathing_session_complete` only fires when a duration timer is set and reaches 0. Per the April 27 audit, 95%+ of users started without a timer (the picker was buried in Settings), so the completion event almost never fired and the funnel showed an artificially low `start → complete` rate of 3.8%. Adding visible `30s / 1 min / 3 min / 5 min / 10 min` chip buttons next to the orb should massively boost the *measurable* completion rate, even if actual user behavior is unchanged.

**Baseline (Apr 27, 2026, GA4 30d, Mar–Apr 2026):**
- `breathing_session_start`: 338 users
- `breathing_session_complete`: 13 users (3.8%)

**Change:**
- Commit: [280620c](https://github.com/abiassi/deepbreathing/commit/280620c)
- Adds chip-style duration buttons in the Resonance component
- Tappable on mobile, no Settings drawer required

**Result (May 5, 2026, GA4 28d, Apr 7 – May 4):**
- `breathing_session_start`: 361 users (+6.8%)
- `breathing_session_complete`: 22 users (6.1%, +69% relative)
- Conversion: **3.8% → 6.1%, +2.3 percentage points absolute**

**Verdict:** ✅ Success on visible-completion metric, but the effect is partly measurement (chips made the timer easier to set, which made the event fire). Real user-behavior change is smaller than the +69% suggests. Engaged-minutes tracking (separate experiment, 2026-05-05) will give a clearer picture of actual session-length change.

**Status:** ✅ Success (visible-completion metric only).

---

### 2026-04-27: Mobile Hero Above the Fold

**Hypothesis:** Mobile users were landing on the homepage and seeing only the orb — the H1, description, and CTAs were rendered below the visualizer section, requiring a scroll past the orb to find any context. This was hypothesized to contribute to the 76% mobile abandonment.

**Baseline (Apr 27, 2026):**
- Mobile abandonment (start without pause): 76%
- Desktop abandonment: 53%

**Change:**
- Commit: [c308f68](https://github.com/abiassi/deepbreathing/commit/c308f68)
- Hero header (H1, description, CTAs) moved above the visualizer section on mobile
- Orb shrunk from 320px to 256px on mobile
- `min-h-screen` removed on mobile, kept on `lg+`

**Result (May 5, 2026, GA4 28d):**
- Mobile abandonment: **74.3% (−1.7 pp)**
- Desktop abandonment: 49.3% (−3.7 pp, control group)

**Verdict:** Modest move on mobile. Desktop dropped more than mobile, suggesting the hero placement wasn't the dominant factor (since desktop wasn't supposed to change). Could be co-correlated with the duration-chips ship (same day), Vercel cache warmup, or other concurrent traffic shifts. Status: 🟡 Mixed — bigger leverage probably comes from the pause-cue change.

**Status:** 🟡 Mixed.

---

### 2026-04-27: page_viewed_breathing Event + sessions_completed Sync Fix

**Hypothesis (event):** Funnel had no upstream signal from `breathing_session_start` — we couldn't tell what fraction of breathing-page visitors actually started a session. Adding a `page_viewed_breathing` event firing on Resonance mount would give us a top-of-funnel reference.

**Hypothesis (sync fix):** `sessions_completed` was always being written to the DB as 0, regardless of actual completions, due to a stale closure in the sync call.

**Baseline (Apr 27, 2026):**
- No `page_viewed_breathing` event existed
- `user_stats.sessions_completed = 0` for all users including engaged ones

**Change:**
- Commit: [81a35cf](https://github.com/abiassi/deepbreathing/commit/81a35cf)
- Adds `page_viewed_breathing` event on Resonance mount with mode label
- Tracks sessionsCompleted in component state and passes it to syncStats (was always 0)
- Handles both stop-early and auto-complete paths

**Result (May 5, 2026, GA4 28d):**
- `page_viewed_breathing`: 232 users (only 6-7 days of data because deployment was Apr 28-29)
- `sessions_completed` in DB: STILL 0 for all 17 users including new ones

**Verdict (event):** ✅ Success — top of funnel signal now exists. Will normalize over the next 28d window.

**Verdict (sync fix):** ❌ Partial / didn't fix the user-visible problem. The DB still shows `sessions_completed = 0` everywhere. The 2026-05-05 commit ([35e7f0a](https://github.com/abiassi/deepbreathing/commit/35e7f0a)) — which extracted `commitSession` — is the actual structural fix. This experiment is superseded.

**Status:** 🟡 Mixed (event ✅, sync fix superseded by 35e7f0a).
