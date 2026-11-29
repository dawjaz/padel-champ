# Monetisation: rewarded ads and PorTres Pro (since v0.176)

Model (owner's decision doc in the project: `claude/portres-monetyzacja.md`): **free to download**, **rewarded ads**, **one forced
full-screen ad after some tournaments** (since v0.177, mild limits), no banners, and **PorTres Pro**, a one-time purchase:
no forced ads and every ad reward without the ad.
Later: starter pack and cosmetic sets (need cosmetics in the game first), Tour Pass with the monthly seasons.
Never sell random packs (tubes) or gear with stats for real money.

## Code
| File | What |
|---|---|
| `src/monetization.ts` | ad unit ids (Google TEST ids + empty LIVE ids), RevenueCat keys, product ids, `Purchases` in the save. Pure, tested. |
| `src/ads.ts` | `rewardedAd()`: browser stub / AdMob in the app / instant reward for Pro. `adLabel()` for button texts. |
| `src/adsNative.ts` | AdMob (`@capacitor-community/admob`): UMP consent form at start, SDK only if `canRequestAds`, one rewarded ad kept loaded, PRIVACY OPTIONS form. |
| `src/purchases.ts` | RevenueCat (`@revenuecat/purchases-capacitor`): owned products at start, prices, buy, RESTORE. Off while the keys are empty. |
| `src/adFlow.ts` | `watchAd(scene, onReward)`: the button flow ("no ad right now" note, double-tap guard). |
| `src/scenes/ProScene.ts` | PorTres Pro screen (Settings > PORTRES PRO): perks, price, buy, RESTORE PURCHASES. |
| `src/native.ts` | calls `initAds()` and `initPurchases()` at app start (background, the game never waits). |

Forced ad (interstitial, v0.177): plays when the player leaves the tournament summary (CONTINUE, HERO, SHOP, MAIN MENU), only if
already loaded. Limits in `INTERSTITIAL` (monetization.ts): from the 3rd finished tournament, then at most every 2nd tournament,
15 min apart, not within 3 min of a rewarded ad, never for Pro, never in a match or between rounds. Counters in the save (`adPacing`).

Reward placements: camp "+1 TRY" (once a week, `CAMP.extraTriesPerWeek`), camp result "x2 COINS", tournament summary "x2" on the
coins the matches paid (not the placing prize). Settings: PORTRES PRO row; in the app, where UMP says so, PRIVACY POLICY and
AD CONSENT share a row. RESET SAVE keeps purchases. In a browser (web version) the stub grants rewards at once and Pro says
"available in the app".

## Owner: steps before the release (in this order)
1. **AdMob account** (admob.google.com, sign in with the brand Google account), payments profile, then **Apps > Add app** twice
   (Android `studio.davj.portres`, iOS) and in each a **Rewarded** and an **Interstitial** ad unit.
2. Put the ids into `src/monetization.ts` (`ADMOB_LIVE`), the Android app id into `android/app/src/main/AndroidManifest.xml`
   (`com.google.android.gms.ads.APPLICATION_ID`) and the iOS app id into `ios/App/App/Info.plist` (`GADApplicationIdentifier`).
   Until then the build shows Google test ads (safe to tap).
3. **AdMob > Privacy & messaging > GDPR**: create and publish the consent message (Google's UMP form) for both apps, languages EN + ES.
4. **app-ads.txt**: AdMob shows a line like `google.com, pub-XXXXXXXXXXXXXXXX, DIRECT, f08c47fec0942fa0`. Save it as
   `public/app-ads.txt`, add `COPY public/app-ads.txt /usr/share/nginx/html/app-ads.txt` to `site/Dockerfile`, push, Redeploy in Coolify.
   It must be at `https://portresgame.com/app-ads.txt` (the website in the store listing).
5. **Products**: one-time / non-consumable product **`portres_pro`**, base price 4.99 USD, in Google Play Console (Monetise > Products >
   In-app products; needs a payments profile) and App Store Connect (In-App Purchases, Non-Consumable; needs the Paid Apps Agreement,
   tax and bank forms). **Apple Small Business Program**: enrol (15% instead of 30%).
6. **RevenueCat** (free to start): create a project, add the Play app (service account JSON) and the App Store app (In-App Purchase key),
   import `portres_pro`, copy the public SDK keys (`goog_...`, `appl_...`) into `REVENUECAT_KEYS` in `src/monetization.ts`.
7. Store forms: Google Play "Contains ads: Yes", target audience 13+, Data safety; Apple App Privacy (answers below); age rating
   questionnaires with in-app purchases.
8. Test: an internal test track build (Play) / TestFlight with a sandbox tester: ad loads, consent form shows in the EU, reward comes
   only after the full ad, Pro purchase, reinstall + RESTORE.

## Store data forms (draft answers)
Google Play Data safety: collected and shared: **Device or other IDs** (advertising ID; advertising, fraud prevention), **Approximate
location** (from IP; advertising), **App interactions** (ad interactions; advertising, analytics), **Purchase history** (RevenueCat;
app functionality), **Diagnostics / crash** (ads SDK). Encrypted in transit: yes. Users can request deletion: via the contact email.
No account. Apple App Privacy: Identifiers (Device ID), Usage Data (Advertising Data, Product Interaction), Purchases (Purchase History),
Location (Coarse), Diagnostics; "used to track you": no (no ATT prompt, no IDFA).

## Not done yet
- Starter pack and cosmetic sets: need cosmetic items (outfits, court colours, racket skins) that do not change stats.
- More placements (a free tube a day for an ad, retry a lost tournament match): after the release, from the data.
- iOS ATT prompt: not used (fewer personalised ads on iOS, no extra prompt).
- Never built here (no Android SDK / Xcode): the first build with the two native plugins is on the owner's machine.
