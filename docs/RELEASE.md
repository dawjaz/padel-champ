# Release workflow (agreed with the owner, 2026-12-02)

The signed AAB that goes to Google Play is a finished file: it does not change when `main` changes. What matters is that we always know
which commit a store build was made from.

## Rules
- **Tag every build that goes to a store.** Name: `v<game version>-<track>-<n>`, e.g. `v0.195-closed-test-1` (commit `7ec5812`, test ads,
  `versionCode` 1). Create it on the commit the AAB was built from. The tag is pushed by the owner (`git tag -a <name> <commit> -m "..."`,
  `git push origin <name>`): the cloud session may not push tags.
- **`main` = the 1.0 line.** Only fixes from the closed test and the RC list (policy date, `versionName` 1.0.0, a higher `versionCode`,
  the build with live ads: `npm run build:app`). Every later build uploaded to Play gets a higher `versionCode` (the next one is 2) and its own tag.
- **New things go on a branch**, not on `main`: online rankings (1.1) on `online`, anything else that must not be in 1.0 on its own branch.
  Merge into `main` only after the 1.0 release.
- **Tester feedback is collected and shipped together after the test.** An urgent fix during the test goes on `main` and ships as build 2.
- **Test ads for tests, live ads for stores' production:** `npm run build:app:testads` for the closed test and the owner's phone,
  `npm run build:app` only for the 1.0 production release (after the AdMob consent message exists).
- **Before the 1.0 production build, take out the test aids** (owner, 2026-12-14). The FPS readout (`src/fpsMeter.ts`, from v0.205) is
  shown only in test-ads builds and debug mode, so `npm run build:app` never shows it, but it must still be removed from the code before
  the production release: delete `src/fpsMeter.ts`, `src/fpsMeter.test.ts` and the two lines in `src/main.ts` (`attachFpsMeter`). Check
  with `grep -rn fpsMeter src` that nothing is left.
- Project docs (plan, schedule) live in the Claude project, not in git, and have no branches. `docs/` in the repo (HANDOFF, ...) may go straight to `main`.

## Building the AAB (owner, Windows)
`git pull`, `npm install`, `npm run build:app:testads`, `npx cap open android`, Build > Generate Signed App Bundle. The keystore stays
outside the repo and is backed up. Details: `docs/APP.md`.
