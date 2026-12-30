# PorTres: Padel Career — store listing (English)

Draft for Google Play and the App Store. Character limits are checked by `store/check.py` (run it after edits).
Everything claimed here exists in the game as of v0.312 (1.1.0). Do not add features that are not in the build you upload.

---

## Google Play

**App name** (max 30)
PorTres: Padel Career

**Short description** (max 80)
Tactical padel game: call every shot, play the glass, build a pro career.

**Full description** (max 4000)

Every point is a decision. PorTres: Padel Career is a tactical padel game where you call the shots: when your pair has the ball, you pick the shot and where it goes. Your stats, your stamina, the walls and the positions of all four players decide the rest.

CALL EVERY SHOT
• Over 20 real padel shots: bandeja, víbora, bajada, volley, block, chiquita, lob, rulo, contrapared, drop shot and more.
• Smash the ball out of the court with a Por Tres or a Por Cuatro.
• Play the glass: balls come off the back and side walls, and the mesh fence bounces them anywhere.
• Tap the spot where the ball should land. The court shows you where your rivals can reach, and where the gaps are.
• Touch the timing ring on smashes, viboras, bandejas and serves: a clean hit is safer and stronger.

UNLEASH SPECIAL SHOTS
• Six special shots, each with its own cut-in: Sky Rocket, Venom Vibora, Corner Lock, Freeze Drop, Gran Willy and Scorpion.
• Strong defenders can still get one back, if they have the guts left.

BUILD YOUR CAREER
• Create your player, choose your side of the court and pick a partner from twelve.
• 24-week seasons across 24 cities, from the Club Cup to the Season Finals.
• Climb the world ranking, beat your rivals and fill your trophy cabinet.
• Level up, spend skill points and collect 120 pieces of gear from six brands. Gear changes your look and raises your stats.

MAKE IT YOURS
• The locker room: outfits, rackets, ball trails and celebrations. Try everything on court before you choose.
• Looks never change your stats, and the rarest ones are won with titles, not bought.
• Win a title and share your title card with your friends.

TRAIN AT CAMP
• Four training games: target practice, serves, timing and the Smash Show.
• Earn stars, coins and gear, and complete daily and weekly goals.

FEEL THE MATCH
• A TV-broadcast court with comic big-head players.
• Match points in a hushed arena, slow-motion replays of your best winners.
• A crowd that rises after the big points, and arenas in six styles across the cities.
• Short animated lessons teach you the game, and you can skip them at any time.

Single player. English and Spanish. No account needed. Free to play, with ads and optional purchases: the Pro upgrade and looks.

**Category:** Games › Sports
**Tags (choose in Play Console):** Sports, Racket sports, Tactics, Single player, Stylized (no "Offline" tag: rewards need an ad, which needs a connection)
**Content rating:** fill in the IARC questionnaire (no violence, no gambling, no user content; answer YES to "in-app purchases" and to ads). Expected PEGI 3 / Everyone with the "In-Game Purchases" notice.
**Contains ads:** YES (rewarded ads, Google AdMob). **Target audience:** 13+ (not children: an audience under 13 puts the game in the Families programme, with stricter ad rules).
**Data safety:** see `docs/MONETIZATION.md` (Device or other IDs, approximate location, app interactions, purchase history; shared with Google AdMob and RevenueCat; encrypted in transit; no account to delete).
**Contact email:** portresgame@gmail.com
**Privacy policy URL:** https://portresgame.com/privacy.html

**Graphics**
- App icon 512 × 512: `design/brand/android/play-store-512.png`
- Feature graphic 1024 × 500: `store/graphics/feature-graphic-1024x500.png`
- Phone screenshots 1080 × 1920: `store/screenshots/play/` (Google Play allows 2 to 8)

---

## App Store

**Name** (max 30)
PorTres: Padel Career

**Subtitle** (max 30)
Tactical padel, shot by shot

**Promotional text** (max 170; can be changed without a new review)
Call every shot, play the glass and smash it out of the court. Build your padel career from the Club Cup to the Season Finals.

**Keywords** (max 100, comma separated, no spaces needed)
paddle,tennis,racket,sports,strategy,doubles,smash,bandeja,vibora,tournament,coach,rpg,wall,glass

**Description** (max 4000)
_Same text as the Google Play full description above._

**Primary category:** Games — subcategories Sports, Strategy
**Age rating:** fill in the questionnaire (expected 4+)
**Support URL:** https://portresgame.com (the page links the contact email)
**Privacy policy URL:** https://portresgame.com/privacy.html
**App privacy ("nutrition label"):** NOT "Data Not Collected" any more (v0.176 has AdMob and RevenueCat): see `docs/MONETIZATION.md` for the answers. No ATT prompt (the app does not ask to track).

**Screenshots**
- iPhone 6.9" 1320 × 2868: `store/screenshots/ios-6.9/` (required; 3 to 10)
- iPad: only if the build is offered on iPad (Capacitor builds are by default); then 2064 × 2752 screenshots are required too.

---

## Before you submit
- **Names that belong to others.** The division names are now the game's own ("PT Rise / Bronze / Silver / Gold / Platinum", "PT Premier II / I",
  "Grand Slam Cup"; v0.166). The owner decided to keep the gear brands Bavolé, Toropad, Noctra, Adaro, Hedron and Syrix as they are.
  They read like real padel brands, so recheck them once more before the store review. The store text above avoids all of them.
- Ads and the PorTres Pro purchase are in the app since v0.176 (privacy policy updated). Before submitting: real AdMob ids, RevenueCat keys, the product `portres_pro` in both stores, `app-ads.txt` on the website, and the data forms (all in `docs/MONETIZATION.md`).
- The Spanish listing is `listing-es.md` (same limits, checked by the same script); the privacy page has both languages.
