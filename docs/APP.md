# Building the Android and iOS apps (Capacitor)

appId `studio.davj.portres`, name PorTres (`capacitor.config.ts`). The appId cannot change after the first store release.
The apps are only a shell around the web build (`dist/`); the game code is the same. App-only code lives in `src/native.ts`
(system browser for the privacy page, Android back button, splash hide); in a browser it does nothing.

## Every time the game changed
    npm run build:app     # build without the marketing page (public/landing), then cap sync
    # (build:app already ran cap sync; run `npx cap sync` alone only after a plain npm run build)

## Android (needs Android Studio or the Android SDK + JDK 21)
    npx cap open android  # then Run on a phone with USB debugging, or Build > Build APK(s)
Command line: `cd android && ./gradlew assembleDebug` -> `android/app/build/outputs/apk/debug/app-debug.apk` (install on a phone directly).
Test app next to the store version: `npm run build:phone`, then open Android Studio and Run (debug build, `studio.davj.portres.test`, see docs/HANDOFF.md).
Release (Play Store): create a keystore once (`keytool -genkey -v -keystore portres.keystore -alias portres -keyalg RSA -keysize 2048 -validity 10000`),
keep it OUT of git (ignored: `*.keystore`, `keystore.properties`) and back it up in a password manager (lose it and you cannot update the app).
Then Build > Generate Signed App Bundle (.aab) and upload it in Google Play Console. Needs a Google Play developer account (25 USD once).

## iOS (own Mac with Xcode, or no Mac: Codemagic in the cloud, see `docs/IOS.md`)
    npx cap open ios      # Xcode: pick your team under Signing, Run on the phone
The App Store needs the Apple Developer Program (99 USD a year); upload via Xcode (Product > Archive).

## Icons
App icons come from `design/brand/` (already copied into `android/app/src/main/res/mipmap-*` and the iOS `AppIcon` set). Replace there if the brand changes.

## Not done yet / to check on a phone
- Never built here: this workspace has no Android SDK or Gradle download (blocked), so the first APK build is untested. Expect small fixes.
- Check: sound after the first tap, save data kept after closing the app, Android back button on the start screen, notch and status bar,
  the PRIVACY POLICY button opens the system browser.

## Orientation
The game is portrait only. Android: `screenOrientation="portrait"` in `AndroidManifest.xml`. iOS: only `UIInterfaceOrientationPortrait` in `Info.plist` (iPhone and iPad) plus `UIRequiresFullScreen`. If `npx cap add` is ever re-run, re-apply both.
