# Deep Breathing on Google Play

Release checklist for `com.deepbreathing.app`. Record the commit, EAS build ID, version code, track, reviewer and evidence for each candidate. Console declarations and publication require owner approval.

## Prepare a signed candidate

1. Start from a clean commit. Run the release gate and check the current [target API requirement](https://support.google.com/googleplay/android-developer/answer/11926878). CI checks Expo configuration and the generated main manifest. Inspect the final merged manifest and dependencies in the bundle separately, including permissions added by libraries.
2. With the owner, enroll in [Play App Signing](https://support.google.com/googleplay/android-developer/answer/9842756). For a new app let Google protect the app signing key. From `apps/mobile`, use `eas credentials -p android` to select the existing EAS-managed upload keystore or provision one on first setup. Register its public upload certificate as required by Play. Keep a restricted backup outside Git. Never replace a registered upload key without an approved reset.
3. Preview produces an internal APK for smoke tests. For Play use `eas build --platform android --profile production` from `apps/mobile`. Production produces an AAB. Confirm the remote auto-incremented version code exceeds every previous upload. Check the package, build environment, callback scheme and any Android OAuth certificate restrictions against the **Play app signing** certificate. Google re-signs installs, so the upload certificate alone cannot validate Play sign-in.
4. Upload the AAB to internal testing, inspect Play’s pre-launch report and complete the [physical-device checklist](physical-device-checklist.md) with a Play install. Resolve crashes, access failures and unexpected permissions before promotion.

## App content and listing

- Use the [ten localized listings](listing-metadata-10-locales.md). Check contact details, countries, pricing, ads, target audience and app access. Explain guest access and provide reviewers a tested way to reach restricted features.
- Verify [privacy](https://deepbreathingexercises.com/privacy) and [account deletion](https://deepbreathingexercises.com/support#account-deletion) work publicly after deployment. Enter both URLs in Play. Test the web and in-app paths with a disposable account, including email confirmation. Document any residual retention and reconcile it with the policy before submission.
- For [Data safety](https://support.google.com/googleplay/android-developer/answer/10787469), inventory all tracks and SDKs. Compare guest, signed-in and consented network traffic. Review provider ID, name, email, synced practice and settings for account functionality. Assess whether session data qualifies as health or fitness data. Include optional GA4 interactions and the per-install ID even though analytics defaults off. Document purposes, optionality, encryption in transit, deletion and each recipient’s role. Check the service-provider exception before answering sharing questions.
- Complete the [Health apps declaration](https://support.google.com/googleplay/android-developer/answer/14738291) for guided breathing and relaxation. Review the applicable wellness categories, disclosures and medical disclaimer against the shipped experience. Avoid treatment claims. Verify no Health Connect or microphone access.
- Declare the media playback foreground service where requested. Explain why cues continue while the screen is locked, show how users start and stop playback and provide a demonstration video if required.
- Complete the [IARC questionnaire](https://support.google.com/googleplay/android-developer/answer/9859655) from actual content and interactive features. Review regional ratings and resubmit after material changes.

## Closed testing and production access

Check the [account-specific testing requirement](https://support.google.com/googleplay/android-developer/answer/14151465). For personal accounts created after 13 November 2023, plan for at least 12 testers continuously opted in for 14 days.

1. Promote the tested bundle to a closed track. Configure eligible countries and a tester list or group. Provide the opt-in link and test scenarios. Move internal testers out of internal testing before they join the closed track.
2. Recruit extra participants. Confirm at least 12 have actually opted in and installed via Play. Track continuous participation in Console, not invitations or aggregate installs. A replacement needs their own uninterrupted 14 days.
3. Collect usage feedback, defects and fixes. Retest updates on the same track. Once Console confirms eligibility, apply for production access with recruitment details, engagement, lessons and readiness evidence.
4. Approval grants access only. Obtain release approval separately, then plan a monitored rollout with crash and ANR thresholds and a halt owner.
