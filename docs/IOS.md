# iOS build (no Mac: Codemagic in the cloud)

Owner's setup of 7.12.2026. The owner has no Mac; builds run on Codemagic (`codemagic.yaml`), go to App Store Connect and are tried
through TestFlight on a borrowed iPhone (iOS 15 or newer). The branch for this work is `ios`; shared code changes are merged into `main`
before the 1.0 release candidate, so both stores get the same game code.

## Decisions (owner, 7.12.2026)
- iPhone only (`TARGETED_DEVICE_FAMILY = 1`), portrait only, iOS 15 or newer (Apple needs iOS 15+ and the iOS 27 SDK from April 2027).
- **No ATT prompt in 1.0.** Only Google's UMP form (GDPR, EEA/UK/Switzerland). No `NSUserTrackingUsageDescription`, no IDFA explainer in AdMob.
  Ads without IDFA are less targeted. Revisit with real traffic and revenue at the next app update (then: IDFA explainer message in
  AdMob Privacy & messaging, `NSUserTrackingUsageDescription`, the UMP flow, App Privacy "tracking", `store/listing-en.md`).
- Encryption: `ITSAppUsesNonExemptEncryption = false` in `Info.plist` (no export compliance question on upload).

## What is configured in the repo
- `ios/App/App/Info.plist`: AdMob app id `ca-app-pub-3861747062379806~1733889965` (`GADApplicationIdentifier`), Google's 50 SKAdNetwork ids
  (list from developers.google.com/admob/ios/quick-start; refresh it from there when Google changes it), `arm64`, portrait only.
- `src/monetization.ts`: live iOS ad units (rewarded, interstitial) and the public RevenueCat key `appl_...` (App Store).
- Product `portres_pro` (non-consumable) is in App Store Connect and imported into RevenueCat.
- `codemagic.yaml`: workflow `ios-testflight` (npm ci, tests, `npm run build:app:testads`, SPM resolve, automatic signing through the
  App Store Connect integration named `codemagic`, build number = Codemagic `$BUILD_NUMBER`, build the ipa, upload to App Store Connect
  without submitting for beta review). Start it by hand; never in the owner's free minutes by accident.
- Capacitor 8 uses Swift Package Manager here (`ios/App/CapApp-SPM`), no CocoaPods. `cap sync` rewrites `Package.swift` from the plugins.

## One-time: the signing key (owner, Windows)
Automatic signing needs the private key of the distribution certificate as a secret in Codemagic. Make it once on the owner's computer, never commit it:
1. Command Prompt (not PowerShell): `ssh-keygen -t rsa -b 2048 -m PEM -f "%USERPROFILE%\portres_ios_distribution_key" -q -N ""`
2. Open the file `portres_ios_distribution_key` (no extension) in Notepad; copy everything, with the BEGIN and END lines.
3. Codemagic > app padel-champ > Environment variables > group `code-signing` > name `CERTIFICATE_PRIVATE_KEY`, value = the copied text, Secret on > Add.
4. Back up the key file in the password manager (without it Codemagic cannot reuse the same certificate; it would need a new one). Then delete the loose file.

## Build and test
1. In Codemagic: the app `padel-champ` > Start new build > branch `ios` > workflow `ios-testflight`.
2. When it is green, the build appears in App Store Connect > TestFlight after Apple processes it (minutes to an hour).
3. Install on the iPhone through the TestFlight app (the tester's Apple ID must be an App Store Connect user, internal tester).
4. Test builds use Google's test ads (`build:app:testads`). The release build for the store must use live ads (`npm run build:app`):
   add a second workflow for that when the 1.0 candidate is ready. Never tap your own live ads.

## Check on the iPhone (list)
Portrait and the notch / Dynamic Island, sound (also with the silent switch), test ads, GDPR form in the EU (no ATT prompt), purchase in the sandbox
and RESTORE, EN/ES, a whole match, return from the background. A real screenshot of the PRO screen for App Store Connect (In-App Purchase >
Review Information; a placeholder image is in there now).

## Never commit
`.p8` files, certificates, provisioning profiles, API keys with `sk_`. The owner keeps them in a password manager and enters them only in the Codemagic and RevenueCat panels.
