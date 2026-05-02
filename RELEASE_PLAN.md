# Spark Miles Release Plan

This document tracks the work required to move Spark Miles from prototype to store-ready release.

## Status Legend

- `[ ]` Not started
- `[~]` In progress
- `[x]` Completed

## Phase 1: Stabilize The Product

Goal: lock the MVP behavior and remove product ambiguity before release work begins.

### Locked Decisions

- MVP workflow: manual-only logging for v1
- Background location: explicitly out of scope for v1
- Branding: current direction is accepted for now

### Decisions

- [x] Decide whether v1 includes manual-only logging or manual + foreground GPS trip tracking.
- [x] Decide whether background location is out of scope for v1.
- [x] Confirm the final brand direction for logo, app icon, and header treatment.

### UI / Product Tasks

- [x] Finalize the primary trip workflow shown on the Track screen.
- [x] Remove prototype-only or confusing controls.
- [x] Clarify labels, helper text, and empty states.
- [x] Make the mileage-rate pill clearly explain that it is the IRS deduction rate.
- [x] Clean up the header and branding layout across mobile sizes.
- [x] Create a cleaner icon-only asset for launcher/store use.

### Exit Criteria

- [x] The app has one clear MVP workflow.
- [x] The UI does not expose half-finished behavior.
- [x] Branding assets are good enough for release packaging.

## Phase 2: Make It Technically Releaseable

Goal: move from Expo Go testing to installable production builds.

### Build / Config

- [x] Set up `eas.json`.
- [x] Install and verify `eas-cli`.
- [x] Confirm final Android package name.
- [x] Confirm final iOS bundle identifier.
- [ ] Configure app signing and release credentials.
- [ ] Produce a working Android release build.
- [ ] Produce a working iOS release build.

### App Reliability

- [ ] Verify clean install behavior.
- [ ] Verify upgrade behavior from an older test build.
- [ ] Verify uninstall/reinstall behavior.
- [ ] Verify local data persistence.
- [ ] Verify CSV export behavior on real devices.

### Exit Criteria

- [ ] We can install a non-Expo-Go build on test devices.
- [ ] Core features work in release builds, not just development mode.

## Phase 3: Validate The Risky Parts

Goal: harden the GPS and permission-sensitive parts before store review.

### GPS / Permissions

- [ ] Test foreground trip tracking on a real device.
- [ ] Test denied location permission flow.
- [ ] Test permission granted after initial denial.
- [ ] Test signal interruption / weak GPS behavior.
- [ ] Test app resume after backgrounding and screen lock.
- [ ] Test long-drive behavior.
- [ ] Measure basic battery impact during an active trip.

### Data / Accuracy

- [ ] Verify distance accumulation against known routes.
- [ ] Verify no large phantom jumps from bad coordinates.
- [ ] Verify trip stop behavior is reliable.
- [ ] Verify manual correction/edit flow after a tracked trip.

### Privacy / Disclosure

- [ ] Add clear in-app explanation of location use.
- [ ] Add clear explanation of when tracking is active.
- [ ] Confirm what user data is stored locally vs remotely.

### Exit Criteria

- [ ] GPS behavior is predictable enough for v1.
- [ ] Permission flows are understandable and stable.
- [ ] Privacy explanations match actual app behavior.

## Phase 4: Store Submission Prep

Goal: assemble everything required for Google Play and the App Store.

### Store Assets

- [ ] Final app icon
- [ ] Splash assets
- [ ] Android screenshots
- [ ] iPhone screenshots
- [ ] App description / short description
- [ ] Keywords / metadata
- [ ] Support URL
- [ ] Privacy policy URL

### Console / Compliance

- [ ] Create or configure Play Console app entry.
- [ ] Create or configure App Store Connect app entry.
- [ ] Complete content rating / age rating forms.
- [ ] Complete privacy disclosures.
- [ ] Complete location-permission declarations.

### Submission Flow

- [ ] Upload internal/beta Android build.
- [ ] Upload TestFlight iOS build.
- [ ] Resolve beta feedback.
- [ ] Prepare production release notes.
- [ ] Submit Android production build.
- [ ] Submit iOS production build.

### Exit Criteria

- [ ] Both stores have complete metadata and compliant binaries.
- [ ] Beta issues are resolved.
- [ ] Production submission is ready.

## Recommended Order

1. Finish Phase 1 decisions first.
2. Build Android release flow before iOS.
3. Run real-device GPS validation before store metadata polish.
4. Submit beta builds before attempting production.

## Current Assessment

- [x] Prototype exists and runs.
- [x] Basic UI smoke testing has been done.
- [x] App launches on a connected Android phone in Expo Go.
- [x] Phase 1 product direction is locked for v1.
- [x] Phase 1 manual-only workflow cleanup is complete.
- [x] Phase 1 branding/package assets are good enough to move on.
- [~] Release build pipeline is being configured.
- [x] Local EAS build tooling is in place.
- [ ] GPS behavior is fully validated.
- [ ] Store-compliant assets and policies are complete.
