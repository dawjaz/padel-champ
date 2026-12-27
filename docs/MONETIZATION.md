# Monetisation: rewarded ads and PorTres Pro (since v0.176)

Model (owner's decision doc in the project: `claude/portres-monetyzacja.md`): **free to download**, **rewarded ads**, **one forced
full-screen ad after some tournaments** (since v0.177, mild limits), no banners, and **PorTres Pro**, a one-time purchase:
no forced ads and every ad reward without the ad.
Later: starter pack and cosmetic sets (need cosmetics in the game first), Tour Pass with the monthly seasons.
Never sell random packs (tubes) or gear with stats for real money.

## Code
| File | What |
|---|---|
| `src/monetization.ts` | ad unit ids (Google TEST ids + the owner's LIVE ids), RevenueCat keys, product ids, `Purchases` in the save. Pure, tested. |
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
1. ✔ (30.11.2026) **AdMob account** on the brand Google account (portresgame@gmail.com; publisher `pub-3861747062379806`),
   apps Android + iOS, each with a **Rewarded** and an **Interstitial** unit. Still to check: payments profile filled in, account approved.
2. ✔ (v0.182) Ids in `src/monetization.ts` (`ADMOB_LIVE`), `AndroidManifest.xml` (`com.google.android.gms.ads.APPLICATION_ID`) and
   `Info.plist` (`GADApplicationIdentifier`); a test checks the native app ids match. Builds now request **live ads**.
   For the owner's own phone builds use **`npm run build:app:testads`** (VITE_TEST_ADS=1: Google test units). Also register the owner's
   phones as test devices (AdMob > Settings > Test devices). **Never tap your own live ads.**
3. **AdMob > Privacy & messaging > GDPR**: create and publish the consent message (Google's UMP form) for both apps, languages EN + ES.
4. ✔ (v0.182) **app-ads.txt** in `public/app-ads.txt` (`google.com, pub-3861747062379806, DIRECT, f08c47fec0942fa0`), copied by
   `site/Dockerfile`. Owner: **Redeploy in Coolify**, then check `https://portresgame.com/app-ads.txt`. AdMob verifies it only after the
   apps are linked to their store listings.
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

## Looks (1.1, since v0.303): products to create
Looks only, never stats; contents in `src/career/wardrobe.ts`. All are one-time / **non-consumable**, the same id in Google Play Console,
App Store Connect and RevenueCat. The code asks the store for them by id; no entitlements are needed.

| Product id | Base price | Name EN / ES | Description EN / ES |
|---|---|---|---|
| `portres_starter` | 1.99 USD | Debut Pack / Pack Debut | Outfit, racket and celebration. Looks only. / Ropa, pala y celebración. Solo aspecto. |
| `portres_outfit_marea` | 0.99 USD | Marea Outfit / Conjunto Marea | An outfit for your hero. Looks only. / Un conjunto para tu jugador. Solo aspecto. |
| `portres_outfit_solera` | 0.99 USD | Solera Outfit / Conjunto Solera | as above |
| `portres_outfit_nocturno` | 0.99 USD | Nocturno Outfit / Conjunto Nocturno | as above |
| `portres_rackets_1` | 0.99 USD | 3 Racket Looks / 3 palas | Ola, Feria and Voltio. Looks only. / Ola, Feria y Voltio. Solo aspecto. |
| `portres_celebrations_1` | 0.99 USD | 3 Celebrations / 3 celebraciones | Archer, Serenade and Torero. / Arquero, Serenata y Torero. |
| `portres_trails_1` | 1.99 USD | 3 Ball Trails / 3 estelas | Fuego, Hielo and Neon. Looks only. / Fuego, Hielo y Neón. Solo aspecto. |

Never ship a store build with a product missing: its button says SOON, and Apple does not accept placeholders.

## Not done yet
- More placements (a free tube a day for an ad, retry a lost tournament match): after the release, from the data.
- iOS ATT prompt: not used (fewer personalised ads on iOS, no extra prompt).
- Never built here (no Android SDK / Xcode): the first build with the two native plugins is on the owner's machine.
