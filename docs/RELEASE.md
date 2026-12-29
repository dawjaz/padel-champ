# Release workflow (agreed with the owner, 2026-12-02)

The signed AAB that goes to Google Play is a finished file: it does not change when `main` changes. What matters is that we always know
which commit a store build was made from.

## Rules
- **Tag every build that goes to a store.** Name: `v<game version>-<track>-<n>`, e.g. `v0.195-closed-test-1` (commit `7ec5812`, test ads,
  `versionCode` 1). Create it on the commit the AAB was built from. The tag is pushed by the owner (`git tag -a <name> <commit> -m "..."`,
  `git push origin <name>`): the cloud session may not push tags.
- **One version number, three places:** `APP_VERSION` (`src/config.ts`, shown in the game), `versionName` (`android/app/build.gradle`) and
  `MARKETING_VERSION` (`ios/App/App.xcodeproj/project.pbxproj`, twice). `npm run build:app` stops when they differ (`src/version.test.ts`).
  Players see only this number; test-ads and web builds add `GAME_VERSION` in brackets.
- **`main` = the 1.0.x line, Android and iOS** (owner, 2026-12-27): only fixes. iOS is built from the branch `ios`, so every fix goes to `main`
  first and is then merged into `ios` and into `release/1.1`. Every build uploaded to Play gets a higher `versionCode` (1.0.2 is 3, 1.1.0
  is 5 (4 stayed on the internal track), the next one is 6) and its own tag.
- **1.1 is made on `release/1.1`** and merged into `main` only when 1.1 ships. Its `GAME_VERSION` counts from 0.300, so that a fix on `main`
  (0.255 and up) never has the same number. `APP_VERSION` and the two store numbers become 1.1.0 when the release is prepared.
- **Other new things go on their own branch** (online rankings, 1.2: `online`).
- **Tester feedback is collected and shipped together after the test.** An urgent fix during the test goes on `main` and ships as build 2.
- **Test ads for tests, live ads for stores' production:** `npm run build:app:testads` for the closed test and the owner's phone,
  `npm run build:app` only for the 1.0 production release (after the AdMob consent message exists).
- The temporary FPS readout (v0.205) was removed again in v0.206 (owner, 2026-12-15): nothing is left to take out before the production build.
- Project docs (plan, schedule) live in the Claude project, not in git, and have no branches. `docs/` in the repo (HANDOFF, ...) may go straight to `main`.

## Building the AAB (owner, Windows)
`git pull`, `npm install`, `npm run build:app:testads`, `npx cap open android`, Build > Generate Signed App Bundle. The keystore stays
outside the repo and is backed up. Details: `docs/APP.md`.
