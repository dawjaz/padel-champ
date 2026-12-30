# Handoff

_Last updated: 2026-12-30: `main` is at v0.320 (stores: 1.1.0 = v0.319); new work starts from `main`. (Older: v0.254 on `test/1.0.2`; before that v0.234 and older: v0.234: the Training Camp is much more visible; v0.233: volley keeps its winners; v0.232: a volley no longer flies back over the net; v0.231: the x2 ad updates the tournament totals; v0.230: contrapared costs 3 guts; v0.229: level-up announces new partners; v0.228: Bajada High Speed faster; v0.227: camp pays XP, a winning volley keeps flying; v0.226: the defender runs for a trick shot that wins; v0.225: the contrapared can be played in a match, is harder, curves and can win the point; v0.224: the rulo can win the point and leaves the defender under pressure; v0.223: the rival plays at the hero's lane a little more often (item 10, B = 6); v0.222: after the match in the Blender look (cuts and the whole result screen), the Blender list is done; v0.221: before the match in the Blender look (tunnel, VS clash), faster silent typing, the face-off rise; v0.220: the cutscenes between games in the Blender look with new sounds; v0.219: the nine title ceremony clips are in; v0.218: the start screen plays the Blender finals arena loop; v0.217: Smash Show (other session); v0.215: season-start globe clip; v0.214: pack opening clips, rarity and level-up bursts (owner's renders); v0.213: the Map fits weeks with six tournaments; v0.212: the city shows at every tournament start; v0.211: the owner's city renders; v0.210: rendered foil packs in the shop and on face-down cards; v0.209: rendered city backdrops in the tournament-start cutscene; v0.208: title ceremonies ready for rendered clips + new title type; v0.207: rendered video intro; owner wants the whole Blender list in 1.0, see project doc `claude/portres-blender-animacje.md`)_

## v0.320 (30.12.2026), `main`, not in the stores yet: the ball of a trick shot flies behind the body
- Owner, from the website: in the Gran Willy the ball lay on top of the player, though he hits it between his legs with his back to the net. `Move.behind` in `specialMoves.ts` (`'out'`: from the contact on, Gran Willy; `'into'`: all the time, Scorpion) paints ball, tail and burst before the player: tiles, cut-in, website, reels. In a match `setBall` keeps the ball under a player of our side in a trick shot. Replays were right already.
- Filmed again: website loops and films (`?v=1.1.0-2`), five reels in `portres-social`, store pictures 03 and 05 (in the repository only; send them with the next version).

## State on 30.12.2026: 1.1 is closed, the owner watches how it does
- 1.1.0 (game v0.319) is in both stores, the tag `v1.1.0` is on `40a393b`, the new website is live. No new work until the owner asks; 1.1.1 (iPhone heat, reward tuning, reviews) and 1.2 (online rankings, branch `online`) get their own threads.
- Before the next iPhone build: merge `main` into `ios`. Next Android `versionCode`: 6.

## 1.1.0 is out on Android and iPhone (30.12.2026)
- Released by the owner in the morning of 30.12. `release/1.1` is merged into `main`: from now on `main` is the 1.1.x line, and 1.1.1 starts from it. The tag `v1.1.0` is on `40a393b` (the commit of the Android bundle).
- iPhone builds still come from `ios`: merge `main` into it before the next one.

## 1.1.0 sent to both stores (29.12.2026)
- Android 1.1.0 (`versionCode` 5, `40a393b`) sent to production about 13:09; iOS 1.1.0 (branch `ios`, `1853e0e`) with the seven looks products sent to App Review about 13:58, manual release.
- Next: when Android is published, merge `release/1.1` into `main`; the owner puts the tag `v1.1.0` on `40a393b`. Next Android `versionCode` is 6.
- First task of 1.1.1: an iPhone 15 Pro (iOS 27.2.1) gets hot after a few minutes of a match. Not measured yet; suspects: no frame limit on a 120 Hz screen, `powerPreference: 'high-performance'`, screens that redraw all the time.

## Store pictures for 1.1.0, no other platform's name in the app (29.12.2026)
- The Android bundle 1.1.0 (`versionCode` 5) was built by the owner from `40a393b`: the tag `v1.1.0` belongs there. After it: the title card and its share text no longer name Android or iPhone (Apple 2.3.10). iOS must be built with this.
- `store/capture.mjs` (1080 px wide, staged and played screens; `node store/capture.mjs card` takes only one) and `store/compose.py`: eight new pictures in the order of the ASO plan, and the feature graphic. Restart Vite after an edit, or the page has two copies of the save.

## v0.319 (29.12.2026), branch `release/1.1`: a perfect hit sounds like a racket, nothing else
- Owner: the extra sound of a perfect hit is "very un-padel" and takes the realism away. Removed everywhere (match, replay; `perfect_01`, `perfectSound` are gone). Do not bring it back. What is left of a perfect hit: the gold burst, the stand-still (not for trick shots), the vibration, PERFECT!.

## v0.318 (29.12.2026), branch `release/1.1`: no glass under a perfect hit
- Owner: a dull pane of glass under his own serve. It was `perfect_01`, made from the power smash, whose recording has the glass in it, and it started 50 ms after the racket. Now it is a slowed flat hit on a turf thump, 0.26 s, dry (`tools/make_match_feel.py perfect_01`), and starts together with the hit (`playStep`). The glass of a HARD GLASS / SPIN GLASS serve, 0.6-0.7 s later, is the ball on the side wall and stays.
- v0.317 accepted by the owner (6 of 6).

## v0.317 (29.12.2026), branch `release/1.1`: the ball never waits in a trick shot, special shots on the real court
- Owner's test of v0.316: the ball stood on the racket in the Scorpion (measured: 220-230 ms, the hit-stop of the flight plus the stand-still of a perfect hit; both are off for trick shots). A touch before the contact is graded at once, but the ball and the movement go on to where they meet (`timingRing`).
- The cut-in of a trick shot shows a film of its own with the ball in it (`trickFilm`, `paintFilm`); on the court time stands still meanwhile. In the Gran Willy the ball rises past the player and he goes after it, astride of the place where it comes down (`windTrick`).
- Tiles (`specialMoves.ts`): six views of the finals arena rendered in Blender (`public/assets/specials/`, 0.2 MB; `portres_title.py --concept arena --cpu --res 480x480 --samples 40 --tile all`, which also prints the ball's way for `MOVES`), flashing phones, beams, and a trail, burst and mark in the colours of each shot.

## v0.316 (29.12.2026), branch `release/1.1`: the trick shots as whole movements, special shots as tiles
- Owner's test of v0.315: the Scorpion had no swing, the Gran Willy's ball seemed to bounce twice and his legs stood too close, the opponents' ball was too big and at the hips.
- `src/art/trickShots.ts` holds each shot as one movement (poses and turn by the ms from the contact), from the ready position to the ready position. Scorpion: a pivot on the left foot, the racket in a wide arc from the hip out and up, whipped down behind the head, the turn goes on round to the net. Gran Willy: the racket up in front, a hop, wide astride, a pendulum between the legs.
- `MatchScene.performTrick`: first the cut-in (it shows the whole movement, big), then the wind-up in step with the ring (the opponents' by itself), the blow, the way back. The ball never touches the floor again before the blow and is drawn at two thirds of its size there (`TRICK_BALL`).
- HERO > SPECIAL: six tiles (`src/art/specialMoves.ts`): the hero in the stroke, the sweep of his racket, the ball's way; the chosen tile plays its shot. Names, prices and levels as they were.
- The draft "entrance" of the start screen is gone (owner). `wall` and `tunnel` take turns.

## v0.315 (29.12.2026), branch `release/1.1`: Scorpion and Gran Willy, two start screens
- **Two trick shots** (owner's idea: the Scorpion; his choice of three: the Gran Willy). `sp_scorpion`: 6 G, level 22, at the net out of the air, buttons LEFT / MIDDLE / RIGHT (`feint` in `ShotDef`: the defenders keep 80% of their reach and set off the wrong way), got back in 3-6% of the cases (`answerMul` 0.2). `sp_granwilly`: 5 G, level 18, after the bounce from the back or mid-court, driven by speed, `ignorePressure`. Freeze Drop moved from level 15 to 14. Winners with a perfect ring against an even pair: 70% and 55% (`scripts/simSpecials.ts`).
- CPU players with an average of 7.5 or more have one of them as a second special (`cpuTrick`); the simulated career stays within 3 points of a hundred of v0.314.
- Poses in `src/art/trickShots.ts` (skeleton; new `tl` / `tr`: how far a raised foot points down). `MatchScene.loadTrick` turns the player round, loads him and gives the ball's way to the exact point where his racket will be; the blow is played inside the gold cut-in, where it is big. A pose with a skeleton must also change its flat side, or the painter thinks nothing has moved.
- **Start screen** (`startShow.ts`): the hero plays against the glass you stand behind; or your own walk out of the tunnel. They take turns (`localStorage`, `portres:start`). The tunnel shows Marea and Ola until the player has a look of his own. (The third draft was dropped in v0.316.)

## v0.314 (29.12.2026), branch `release/1.1`: special shots cost 1 G less
- Owner: "a little too expensive". Sky Rocket and Venom Vibora 6 -> 5, Corner Lock and Freeze Drop 5 -> 4 (`shots.json`); the CPU pays the same. Simulated career (1500 matches a division): the lower divisions stay as they were, from Platinum up the hero's pair wins 0-7 points of a hundred more often (P2 61 -> 68%, Finals 53 -> 56%). The tutorial says 40% of your G.
- The start screen has three drafts on `draft/start-screen`; two more special shots are being chosen by the owner.

## v0.313 (29.12.2026), branch `release/1.1`: three bugs from the internal test of 1.1.0 (4)
- **Por Cuatro (and Sky Rocket) looked as if it went through the mesh**: it cleared the 4 m wall by 0.3 m and a full-screen flash covered that very moment. Now it kicks up from its bounce in one arc, crosses the back wall at 5.4 m still climbing (`overTheBack` in `ballPath.ts`) and flies on over the stands until the crowd has it (`Coast.caught`); in a match it passes in front of the score. Rules and chances unchanged.
- The camera's full-screen flash is gone from matches and the camp (`softFlash.ts`: a breath of light, 20%).
- CAREER shows the place in the world ("RANKING #56"), not the ranking points. No stars in COLLECTION any more, they are in HERO > gear only.
- `versionCode` 5: 4 was uploaded to the internal track. **Not merged into `ios` yet**, and no build: the owner has one more proposal first.

## 1.1.0, release candidate (28.12.2026), branch `release/1.1`
- `APP_VERSION`, `versionName`, `MARKETING_VERSION` 1.1.0, `versionCode` 4. The public RevenueCat key for iOS is on this branch too. Texts: `store/whats-new-1.1.0.md`, listings in three languages (twelve partners, locker room, title card, purchases).
- Order: AAB from `release/1.1` to the internal track, real purchase and RESTORE there, production, then `release/1.1` into `main` (it publishes the web version) and the tag `v1.1.0`. iOS: `release/1.1` is merged into `ios`, built in Codemagic with `ios-release-live-ads`; the seven products go to review together with the version.

## v0.312 (28.12.2026), branch `release/1.1`: a ball that somebody runs after never stops in the air
- Third phone round: 3 of 3. Measured on the Motorola Edge 60 Pro: 68 frames a second in a whole match, 0.9% of the frames over 34 ms, the longest 82 ms.
- The owner: after a Por Tres with a runner the ball froze at the wall for a second and then sank slowly, worse still in the replay. Now `runOutArc` (`src/art/runOutArc.ts`, tested) is one flight from the last touch in the court over the wall to the racket, with the speed it had and a softer gravity (4.4 m/s2 at least); not met, it falls, bounces and rolls. The CPU decides at the blow whether he goes, so nobody waits at the wall. While you choose (RUN OUT!, LOB / DOOR) the ball glides on in slow motion (`SLOW_SHARE`). Rules, chances and where he meets it are unchanged.
- The replay follows such a ball to the ground (`downAt`), quicker once it is over the wall.
- **1.1 comes out within days (owner, 28.12), there will be no 1.0.3.**

## v0.311 (28.12.2026), branch `release/1.1`: second phone round (8 of 8, 2 remarks)
- Vibration works. The cause is proven: touch feedback is off in the owner's phone settings (`touch 0` in the report), so everything `@capacitor/haptics` plays is silent there. **1.0.2 in the store has the same fault.**
- The heartbeat of a big point is heard, never felt (the owner: annoying). Every new achievement lands with its own knock, sound and vibration; only the first one did.
- The report held no frame times on the phone, although it does in a browser; the measuring now runs on `performance.now()` and says so when it fails.

## v0.310 (28.12.2026), branch `release/1.1`: vibration on Android, no stutter when a menu opens
- The owner's first phone round (Motorola Edge 60 Pro, Android 17): 26 of 26 checked, 3 remarks: no vibration anywhere (2), a light stutter now and then.
- **Vibration**: `@capacitor/haptics` states no use, and Android then takes a short vibration for touch feedback, which a phone's settings can silence. Own plugin `GameHapticsPlugin.java` (registered in `MainActivity`): USAGE_MEDIA from Android 13, USAGE_GAME before; a rhythm is one waveform, played by Android in time. iOS and browsers as before. That this was the reason on his phone is likely, not proven: the report of PorTres Test now says what the phone's settings are.
- **Stutter**, measured in Chrome on a slowed processor: (1) each button of the dock was a new render texture (new frame buffers) at every ball: the frame that opens a menu took 0.7 to 1.3 s there, now about 0.1 s. Faces are kept (`keyFace.ts`), the reach picture is one for the match. (2) The four cheering crowds were drawn during the coin toss: now one at a time while a menu waits and nothing moves (`prepareCheer`), and only the strip of the stands. (3) `pageColor.ts` no longer reads the canvas on phones the game fills. The numbers come from a software renderer; the phone has to confirm.
- Second phone list (`PHONE` in `phone.ts`, the first one folded); the report lists when the picture stood still (over 34 ms), in "Zagraj normalnie" too.

## PorTres Test, the phone round of 1.1 (28.12.2026), branch `release/1.1`
- `npm run build:phone`, `npx cap open android`, Run: a second app next to the store version (`studio.davj.portres.test`, icon with a TEST band, own save, no backup). It is the debug build: name, icon and manifest in `android/app/src/debug`, the test page in `src/debug/assets/public` (git-ignored, put there by `scripts/phoneTest.mjs`). `src/main` keeps the ordinary store build, so a release never holds the test page.
- In the app the test page (`PHONE_APP` in `src/testhub/hub.ts`, in a browser with `?phone`) shows its own list, `src/testhub/phone.ts` (26 things only a phone can show), runs the game on the whole screen (the bar comes out from a tab on the left edge) and measures the frames of every test for the report.
- Test ads only; looks are FREE (TEST), because the store does not know this package. Real purchases: 1.1 on the internal track.
- The seven look products exist in Google Play, App Store Connect and RevenueCat since 28.12 (ids compared with `PRODUCT`).
- Not checked: the Android build itself (no SDK here).

## Test page for 1.1 (27.12.2026), branch `release/1.1`
- `npm run build:testpage` writes `dist-test/` (`testpage.html`, `src/testhub`): the whole game under a list of 89 things to check, each started with one touch in a prepared state (match point, last round of a Club Cup, every cutscene, ceremony and screen), with a verdict, notes and a report to copy. Tests use made-up players; the tester's own career is kept in `portres-test:my-save` meanwhile. New thing to test: one entry in `src/testhub/tests.ts`.
- Published as a private page for the owner ("PorTres 1.1 test"); not in the website or app builds. The frame allows neither sharing nor downloads, so `shareStandIn` (`src/share.ts`) shows the picture instead.

## v0.309 (27.12.2026), branch `release/1.1`: calm heads, the training ball at the racket
- The owner did not like the heads of v0.308 (full profiles at the net, staring at a ball in one's own hand). **Rule now: the eyes do the first 16 degrees, the head 70% of the rest**, at most 34 degrees while he waits, 54 in a run, 18 with the ball within 2.2 m (`NECK`, `neckTurn`); up at most 40 degrees; slower. While waiting the body opens to the ball by 20 degrees at most, 29 for a ball behind him. A test keeps a waiting player from ever showing his profile.
- The drawing has a view between the back of the head and the profile: hair slides, cheek and ear show (`back34` in `headOps`).
- **Practice court**: the ball was put on the player's own spot. `ballToHand` puts it where he plays it from, with the stance of a rally (forehand, backhand by the side glass, volley, overhead).

## v0.308 (27.12.2026), branch `release/1.1`: eyes on the ball
- The look is no longer a part of the pose: `gazeAt` (running.ts) gives the way and the height of the ball from a player's eyes, `Painter` turns the head there (`neck`, `up`, eased) and `lookInto` puts it into whatever pose he is in: running, waiting, in a stroke, in a replay (the frames record it), in the camp (`CampHero.watch`). Only reactions after a point and celebrations keep their own heads.
- A ball behind him: neck and shoulders together 106 degrees, over the shoulder he already looks over; who runs away from the ball opens the body to it by up to 35 degrees.
- The drawing knows a raised head: face, fringe and headband slide up, in profile the head tips back; long hair seen from behind stays on.
- Measured over a whole match: a runner's look is off the ball by 4 to 5 degrees (median), 50 at most in 95% of the frames (before: up to 113).

## v0.307 (27.12.2026), branch `release/1.1`: players turn freely, the hall is silent before a serve
- **Running** (`src/art/running.ts`, tested): the owner chose the smooth turn. Who runs for the ball is turned to where he runs, any angle, and to the net for the last fifth before a blow; ways under 1.7 m are steps with the face to the net. Everybody else keeps the ball in sight: running, never more than 77 degrees off it; waiting, opened a little to it, sideways when it is behind him; the head does the rest. Legs: forward, side steps or dropping back, by the angle between body and way (`gait`). `PlayerView.turn` overrides `facing`; replays record it; the camp uses the same rules (`CampHero.runTo`).
- **Crowd**: every crowd sound goes through one gate (`crowdOut`), `crowdHush` closes it in 0.38 s when the next point begins (the walk to the serve takes 0.45 s).
- The running demo of v0.306 is gone from the test page.

## v0.306 (27.12.2026), branch `release/1.1`: second test round (25 of 25 checked, 6 remarks)
- **Replay**: the ball is sorted by its place on the court, and at the blow it is behind the hero's racket with its rim showing (`ballBehind`, `Painter.rim`).
- **Serenade**: the pose itself pushed the forearm through the racket. New pose (racket at the body, elbow outside); the free arm is sorted by the racket's plane and cut where it goes round the edge (`drawHuman`); `reach.test.ts` checks every clip.
- **Locker room**: the hero cannot be turned on the TRAIL tab. **Shop**: the bubble goes after 2 s.
- **Crowd**: the applause and the stands go on through the replay, the celebration and the confetti (`stepCheer`, `crowdWave`): full after a match, quieter after a game, a little after a point worth a replay.
- **Open decision: how players turn while running.** Not changed in the game. `src/testhub/runDemo.ts` (test page) compares today's three views with 8, 16 and any angle. The drawing already takes any `yaw`; only `Facing` / `toonViewOf` in MatchScene limit it.

## v0.305 (27.12.2026), branch `release/1.1`: the owner's first test round (85 of 89 checked, 10 remarks)
- **Running**: nobody turns away from the net (`runFacing` in MatchScene): profile, or dropping back with the face to the ball and the steps reversed. The hero is never seen from the front in a rally. The camp follows the same rule.
- **Ball size** in one place (`ballSize`): 0.29 of a metre in the match and in the camp (was 0.34 and 0.45), 0.19 in a replay, where the camera comes close.
- **Rackets are 38 mm deep** (`RACKET.depth`, `racketBody` in `src/art/human/draw.ts`): the frame's side with a seam in the accent colour, everywhere the hero is drawn. The far arm, its hand and racket go behind the body and the legs (legs used to lie under every arm). Serenade: the strumming arm lies wholly in front of the racket.
- **Menus**: a bubble under the PACKS tab while a tournament is on; backspace sign instead of DEL, and it no longer wipes the whole name on the first touch; YOU/partner in the draw; achievements on a gold plate on the upper edge of the result panel, one after another, with sound and vibration.
- **Two partners**: Theo (level 26, 7500) and Nora (level 30, 12000, the strongest), 12 in all.
- **Test page**: `RETEST` in `src/testhub/tests.ts` (25 items) on top, the first list folded below; every round keeps its verdicts under its own key.

## v0.304 (27.12.2026), branch `release/1.1`: the title card to share, clips for the two small cups (1.1, step 4)
- **Title card** (`src/art/titleCard.ts` paints it, 1080 x 1920 JPEG; `src/scenes/TitleCardScene.ts` shows it): the hero in what he wears, the cup of that city and division in his hand, the city's backdrop, level, titles, season, `@portresgame`. It flies in with one turn round itself, tilts under the finger and shines when it is turned (Phaser `Plane`, so WebGL). `showTitleCard(scene, { division, city, season }, after)` pauses the scene under it.
- **Where:** by itself after the ceremony of the first title of a rank; from SHARE on the summary of a won tournament; from SHARE on a golden cup in the cabinet, so older titles have their card too. With CUTSCENES off only the two buttons.
- **Sharing** (`src/share.ts`): `@capacitor/filesystem` writes the picture to the app's cache, `@capacitor/share` opens the phone's share sheet. No new permission on Android. iOS: `PrivacyInfo.xcprivacy` (file timestamps, C617.1, asked for by the filesystem plugin) is in the project, and `NSPhotoLibraryAddUsageDescription` in Info.plist (without it "Save Image" in the sheet closes the app). In a browser: the browser's own sheet, or a download. The game sends nothing itself, so the stores' data forms do not change.
- **After `git pull`: `npm install`, then `npm run build:app`** (it runs `cap sync`): two new native plugins.
- **Ceremony clips:** Club Cup and Regional Open have their own (5 s: `clipClock` in `CeremonyScene.ts`; a repeat shows the last 3 s). A small cup on a walnut foot: bulbs on strings at the club, floodlights at the regional. Rendered in the cloud with `--samples 7 --fast`; the script now gives the same scene in every run, so a clip can be rendered in parts.
- **Fixed for every title (also wrong in 1.0.2):** the gold words over a ceremony clip were drawn twice too big for the first third of a second (a cropped `Text` ignores its resolution; now a mask), and a repeat could flash the clip's dark first picture.
- Not checked: the share sheet on a phone (no Android SDK or Xcode here).

## v0.303 (27.12.2026), branch `release/1.1`: the locker room and the looks in the shop (1.1, step 3)
- **Looks and stats are apart** (`src/career/wardrobe.ts`, pure, tested): four slots (outfit, racket, ball trail, celebration). `profile.wardrobe` keeps the bought choice, `profile.honours` the title rewards as before; `wear()` keeps them from fighting over a slot, `dressed()` puts them over the gear (called by `heroLook`, so every screen shows them). The gear and its bonuses stay on under any look. A title won for the first time is put on over a bought look.
- **What there is:** outfits Marea, Solera, Nocturno; rackets Ola, Feria, Voltio; trails Fuego, Hielo, Neon; celebrations Archer, Serenade, Torero. The Starter pack ("Debut pack": outfit, racket, celebration Maestro) holds only things that are sold nowhere else. Title rewards are shown with the way to win them and cannot be bought.
- **Locker room** (`WardrobeScene`, `art/lockerRoom.ts`): from the main menu (new button on the left), open during a tournament too. A look is put on by touching it, he answers; drag to turn him, touch him for his celebration. What is not his is only tried on and is gone when the player leaves. TRY IT ON COURT = the practice court with everything on, a short lob to smash; a winner is followed by the celebration; pause goes back to the locker room.
- **Shop:** two halves, PACKS (coins, as before; a free pack is opened from its own card) and LOOKS (`LooksScene`). With a tournament on, the SHOP tile opens LOOKS.
- **In a match:** only the hero's own shots leave his trail (match, replay, camp) and the sparks of a PERFECT take its colours. A bought celebration plays after a game and a match he wins: he turns to the camera, it goes to him; a touch ends it; it takes the place of the short scene after that game. Without one nothing changes. New for everybody: confetti when the match is won (and MATCH WON! where no scene says it).
- **Buying** (`offerOf`, `buyLook` in `purchases.ts`): the store's price, or SOON (cannot be pressed) while the store does not know the product. On the dev server and in `build:app:testads` a product the store does not know is FREE (TEST). Product list: `docs/MONETIZATION.md`.
- Not checked: a phone, and a real purchase (the products do not exist yet).

## v0.302 (27.12.2026), branch `release/1.1`: every screen fills the phone, the living main menu (1.1, step 2)
- **The canvas is as tall as the phone from the start** (`screenHeight`, 640 to 800 logical px) and never changes its size between a menu and a match. On 9:16 screens nothing but the main menu looks different.
- **Menus are still laid out on 360 x 640.** On a taller phone that box stands in the middle; `menuFrame(scene)` (`src/screen.ts`) says where the screen really begins and ends and where the notch and the gesture bar are. `screenHeader` goes up to the edge. `spread(this)` (`src/layout.ts`, tested) at the end of a menu's drawing finds its rows (a card with everything on it is one row) and shares the extra height out between them; it may be called again after a redraw. Something drawn later at a height of the 640 layout uses `spreadAt(this, y)`. Columns side by side that must not come apart: the `whole` argument (GEAR).
- **A new menu:** lay it out for 640, use `applyLightScreen` + `screenHeader`, end with `spread(this)`. A picture over the whole screen: `coverSize(menuFrame(this))`, a veil or a touch zone from `top` with height `h`.
- **Main menu** (`TitleScene`, `heroActor.ts`): the finals arena over the whole phone; the hero keeps the ball up, follows it with his eyes and celebrates when touched (three moves in turn, the stands cheer). CAREER says where it leads (`nextStep`). DAILY and the language on the left, PRACTICE / COLLECTION / SETTINGS on the right. On a slow phone his picture is painted every second or third frame. No beams, sparks or sway with reduced motion. The hidden Free Practice switch is gone.
- Checked in headless Chrome: 36 screens in English and Spanish, 780 and 640 high (`H=640 LANGS=es node tools/ui_audit/run.mjs`); scenes, ceremonies and dialogs; real touches on a 412 x 915 page from the start screen through every menu into a match. Contrast notes on GEAR and on the result screen are older. **Not checked: a real phone** (smoothness of the main menu, notch and gesture bar).

## v0.301 (27.12.2026), branch `release/1.1`: the feel of the big moments (1.1, step 1, part 2); camp players as big as in the match
- Rules, odds and difficulty are unchanged; nothing here runs in free practice.
- **Big points** (`src/game/bigPoint.ts`): a match point of either pair and the Star Point, not every game point. `src/scenes/matchMood.ts`: the light closes in on the court, a heart beats (felt in the hand only while the player chooses or the ring closes), the hall goes quiet; it is silent for the ring.
- **PERFECT** (ring quality 0.95 and up): the world stands still for 120 ms (70 on a serve) through `time.timeScale` / `tweens.timeScale` (`standStill`; the rigs' keys are held too), a gold burst at the racket itself, a deep layer under the shot, a double tap of the motor. No full-screen flash.
- **Replay** (`src/scenes/replay.ts`): the hero's own winner that wins a game or the match, and once a match a perfect special shot / Por Tres / Por Cuatro. About 3.7 s, a touch skips it. Settings > CUTSCENES: SHORT = only the match, OFF = none; none with the phone's reduced motion. It draws the last 6 s from memory with the match's own players, the hero in a sharper picture.
- **Hall** (`hallMurmur` in `audio.ts`): a quiet murmur that grows with the rally; stops in the background and at the end of the match. New files `hall_murmur_01`, `heartbeat_01`, `perfect_01` from the game's own recordings (`tools/make_match_feel.py`).
- **Training Camp** (owner: the players are tiny there). Measured: 15% smaller than in the match on tall phones (1.75 m drawn against 2.05 m), about 30% on 9:16 ones (another camera as well). Now one `PLAYER_HEIGHT_M` and the match's camera (`campView`); a test keeps them equal. Points and timing windows unchanged.
- Checked in headless Chrome: a match point frame by frame (English 780, Spanish 640 with a skipped replay), four whole matches played by themselves, all four camp drills on 780 and 640. The new effects cost about 0.2 ms a frame. **Not checked: a real phone (smoothness, how the sounds and the vibration feel).**
- For tests that skip drawing: Phaser ends its scene queue in `SceneManager.render`; a stub must set `isProcessing = false`, or `bringToTop` loops for ever.

## v0.300 (27.12.2026), branch `release/1.1`: players with a skeleton (1.1, step 1, part 1)
- Owner (27.12): elbows, arms and knees bent in unnatural ways. The players are still drawn, but on a 3D skeleton: `src/art/human/`. `skeleton.ts` (bones, two-bone limbs, elbows and knees that only bend one way and never fold flat), `strokes.ts` (the match poses, run and side-step on it), `spec.ts` (`toPose`: any flat `PoseSpec` becomes a skeleton pose, so timings, `rig.ts` and the balance are unchanged), `draw.ts` (the drawing), `figure.ts` (`buildToon` for a still picture, `Painter` for a moving player: used by `MatchScene`, `CampHero`, `StageActor`). The old flat drawing is gone from `toon/character.ts`.
- New to see: a player turns round instead of being swapped for another picture; the face shows effort in a stroke; right-handed everywhere (the front view used to be a mirrored picture, so no `setFlipX` any more); `REST`, a relaxed stance, on stage and in the ceremonies (the ready stance held the racket before the face).
- A pose built from the ready one must use `pose()` from `rig.ts`: `{ ...POSES.ready, ... }` keeps the ready pose's skeleton.
- Cost: one player's picture takes about a quarter more time than before on the court (0.7-0.9 ms -> 0.9-1.1 ms in headless Chrome); still two pictures a frame, within the same budget. Not measured on a phone.
- `clips.ts` and `motion.ts` (celebrations, a hero who breathes and juggles) are not used by the game yet: they are for the new menu and the locker room. `proto/human_lab.html`: contact sheets.

## Release 1.0.2 (25.12.2026): approved by the owner, merged into `main` and `ios`
- Game v0.254, Android 1.0.2 (`versionCode` 3), iOS `MARKETING_VERSION` 1.0.2. `build:app` checked in the cloud (live ad ids, 604 tests). The owner builds the AAB on Windows and starts `ios-release-live-ads` in Codemagic on the branch `ios`; tag `v1.0.2` on `main` (owner).
- Store: new screenshots and feature graphic (`node store/capture.mjs`, then `python3 store/compose.py`), texts in `store/whats-new-1.0.2.md`.
- **26.12:** Android and iOS 1.0.2 are out (Google Play published 25.12 12:30, App Store "Ready for Distribution" 26.12). The social queue (`dawjaz/portres-social`, `main` `58456a8`) and the website (below) now show the 1.0.2 look.

## Website rebuilt for 1.1.0 (30.12.2026, `main`, `public/landing/` only; the owner redeploys PorTres2 in Coolify)
- New page: hero with the Gran Willy loop (owner's choice), a picker of the six special shots, ten films with sound, the three steps of a point, career, locker room, store buttons. EN / PL / ES as before. No web version link and no e-mail form (owner's decision).
- Files: `shots/` (silent loops 720x1280, recorded with `films.mjs loop-sp_*` in `portres-social/tools/reels`, opening flash cut off), `film/` (the social reels at 608x1080; `preload="none"`, so they load only on a tap and play with sound), `screens/` (store shots and outfit frames), `fonts/` (Anton, Nunito), `logo.webp`, `og.jpg`.
- Media addresses end in `?v=1.1.0`: raise the number whenever a file is replaced.
- Checked in headless Chrome at 390, 820 and 1200 px in the three languages: files load, no sideways scroll, films play with sound.

## Website refreshed for the 1.0.2 look (26.12.2026, `main`, `public/landing/` only; the owner redeploys the site in Coolify)
- Screenshots: the eight store shots (`store/screenshots/play`, resized to 720 x 1280 JPEG), `03`, `05`, `06` are new in the strip. Clips (540 x 960, with sound, muted until the viewer unmutes): `1_sky_rocket`, `2_use_the_glass` (now the Contrapared clip), `3_time_the_smash` (Por Tres), `4_corner_lock`, recorded for the social queue (`portres-social/tools/README.md`). The header film `gameplay.mp4` is Sky Rocket + Rulo + Por Tres in a row, 720 x 1280, so the video box is 9:16 now (was 720/1160). `poster.jpg` is a frame of it.
- `og:image` is a new `og.jpg` (feature graphic at 1024 x 537) with an absolute address; added `og:url`, `og:image:width/height` and `twitter:card`. Before, `og:image` was the relative `poster.jpg`, which link previews often ignore.
- `public/landing` is dropped from the store build (`build:app`), so the apps do not grow. Page weight went from 6.1 MB to 3.9 MB. Checked in headless Chrome at 390 and 1200 px wide: all files load, no sideways scroll, nothing overlaps.
- **Site went stale after the 26.12 deploy (owner, incognito)**: two Coolify apps (PorTres, port 3000, and PorTres2, port 80) both held `portresgame.com` and `www`; PorTres sat on a build from early December. The owner stopped PorTres; **PorTres2 is the site app, redeploy only that one**. nginx gives images and videos 7 days of cache (`site/nginx.conf`) and the new files kept their old names, so every media address in `public/landing/index.html` now ends in `?v=1.0.2`: **bump that number whenever a landing image or clip is replaced under the same name**. `og:url` and `og:image` use the www address (the canonical one; Cloudflare redirects the bare domain to it). After a deploy, if the page is still old, Cloudflare > Caching > Purge Everything.

## v0.254 (25.12.2026), branch `test/1.0.2`: a new player starts dressed
- Owner: a new player owned the five basic Adaro items but wore nothing, and nothing said so. `newInventory` now wears them (+9 points: 5 from the items, 4 from the full set). Saves that have an inventory keep what they wear, also nothing (`sanitizeInventory`). CPU v CPU, 1500 matches per round of the first Club Cup: wins 50 / 31 / 18% -> 65 / 47 / 32%.

## v0.253 (25.12.2026), branch `test/1.0.2`: no CAMERA switch
- Owner: the CAMERA: LIVE / CALM setting is gone. `wantsLessMotion()` (`src/screen.ts`) reads the phone's own reduced-motion setting: then no zoom, punch or shake in the match and the camp. An old `camera` value in a save is dropped.

## v0.252 (25.12.2026), branch `test/1.0.2`: the camera waits on the server's side
- Owner's screenshot: serving from the left the court was panned the wrong way (the open menu held the camera where the last ball had ended). `cameraToServe` / `servePanFor`: from the walk to the serving spots until the ball is struck the camera stands on the side of the near team's server (left serve: he was at x 36 of 360, now about 140). The court still does not move under an open menu.

## v0.251 (25.12.2026), branch `test/1.0.2`: the court stands still when the choices slide in
- Owner: the picture moved for every menu and felt like a shaking screen. Measured: about 120 px (780 high) up and back per menu, plus zoom and pan. Now 0: `matchView(h, layout)` frames the court once, right under the scoreboard and at the same size, and the dock slides over the floor in front of it (`courtShift` and `cam.rise` are gone). `stepCamera` holds pan, zoom and height while a menu is open, unless the acting player is at the very edge. Vertical follow during a rally is 40% of what it was, pan at most 60 px (no separate limit while aiming).
- Price: a strip of floor under the court between menus, the point banner can cover the heads of far players deep in their court, a menu of 7-9 choices covers about the last metre of the court.

## v0.250 (24.12.2026), branch `test/1.0.2`: stutter, the camp plays like the match, the store number on the screen
- **Stutter (owner, web test build).** (1) `pageColor.ts` read the canvas back from the graphics chip three times a second (since v0.243, so in the store too; the moving camera made it repaint the page as well): now three reads after a change of screen, none during play. (2) v0.249 let every stroke wait for the speaker, up to 220 ms: the wait is capped at 40 ms (`MAX_STRIKE_WAIT`) and a computer player's sound starts 28 ms ahead instead; with a very slow device (Bluetooth) the racket is late rather than the game. (3) The cheering crowd: half resolution, read from ordinary memory (4 x 150 ms -> about 60 ms). (4) At most two players are painted per frame, the one in a stroke first (`RIGS_PER_FRAME`). (5) The dock is baked. Headless: mean 7.2 -> about 2.3-4.4 ms per frame, p95 17 -> 7-9.5 ms. Not measured on a phone.
- **Training Camp:** full screen (`campView(h, panel)`, panel 150 px instead of 174), two cameras like the match (depth >= 9000 = screen), camera follow / zoom / punch, ribbon, flashes, dust, hit-stop, vibration, the real stroke, floor, glass and net sounds, the near back wall. Shared drawing in `src/scenes/courtFx.ts`. Scoring and timing windows unchanged.
- **Version:** `APP_VERSION` in `config.ts` is what players see (`v1.0.2`); test builds and the web add our number, `v1.0.2 (0.250)`. `npm run build:app` first runs `src/version.test.ts` and stops when Android `versionName`, iOS `MARKETING_VERSION` and `APP_VERSION` differ. A new release = change all three.
- `tools/ui_audit/lib.mjs`: `Date.now` follows the stepped clock (tweens run on it).

## v0.249 (24.12.2026), branch `test/1.0.2`: sounds land with the picture
- Owner: hits, bounces and glass heard a fraction of a second late (web test build). Measured (virtual clock, a device delay of 70 ms): racket 72 ms late every time (v0.206 only covered bounces and walls), glass 5-21 ms. Now all within about 12 ms, also with 190 ms (Bluetooth).
- `playSample` skips the quiet before the blow (`attackStart` in `sfxKind.ts`: up to 250 ms in `power_smash_01`, 90 ms in `power_shot_01`, 18 ms in the glass). `leadMs`: 30 ms assumed when the browser does not report `outputLatency`, cap 250.
- Racket: the sound starts at once, the stroke and the flash follow by the device's delay (`strike`), the ball leaves a little later when the delay is long. A serve starts its sound during the drop; your own timed serve waits like a stroke. Contacts right after a flight's end (`playCoast`) are scheduled ahead.

## v0.248 (24.12.2026), branch `test/1.0.2`: the near back wall is hinted at
- Owner: on his side of the court it was not visible where the glass ends and the mesh begins; the lines must be very transparent and never cover the players. `NearWall` (`src/scenes/nearWall.ts`, picture `renderNearWall` in `arenaHd.ts`): glass to 3 m, rail, mesh to 4 m, no dark fill, depth 5010 (over players and ball, under effects). Columns with alpha per corner fade to 20% in front of the near pair (`nearWallFade` in `view.ts`, tested); 45% at rest, full while the ball is past z 17.8.
- Tutorial slides: a word that is still popping in already holds its place (a slow frame put WHAM! on the bubble).

## v0.246-v0.247 (24.12.2026), branch `test/1.0.2`: the match fills the phone, new colours everywhere (NOT on `main` yet: waits for the owner's approval)
- Why: an experienced game developer's notes (bottom panel too big, colours, game feel, camera depth); the owner chose variant B for 1.0.2 on both stores.
- **View (`src/view.ts`, pure, tested):** the match is 360 x 640..800 logical px (`fillScreen` in `src/screen.ts` resizes the canvas in `create`, `resetScreen` on shutdown); menus stay 360x640. `camera.ts` has a settable view (`setCameraView`): `matchView(h)` and `campView()`. The arena picture is 76 px wider on both sides (`ARENA_MARGIN`).
- **Two cameras in MatchScene:** the main one moves (pan towards the ball or the active player so play at the side glass is seen, zoom, punch on a hit, up while a dock is open), `ui` never moves. Depth >= `UI_DEPTH` (8000) = screen, below = court. New court effects must stay below 8000.
- **Dock:** no fixed panel; `showButtons` builds a dock only as high as its content. Text rows: commentary, `dockRow2` (ball height / serve read), buttons, `dockExtra`. Banners have one slot under the scoreboard (`announce`), the ring's hint and grade one at the foot. Names move apart and hide under the scoreboard, dock and banners (`placeLabels`).
- **Pause button** instead of GO TO MAIN MENU / END THE GAME; quick match and practice ask before leaving.
- **Settings:** VIBRATION (new plugin `@capacitor/haptics`, `src/haptics.ts`), CAMERA: LIVE / CALM (calm: no zoom, no shaking, still follows sideways).
- **Colours:** courts deep and clear, surroundings dark and warm, lime only for the ball (`courtThemes.ts`, contrast tested); city `blue` is now sea blue-green and `teal` cobalt. Menus: dark hall, light cards, orange = the next action or the chosen thing, blue-green = other buttons, gold = coins and rewards (`TC` in `theme.ts`; text on the hall uses `TC.onBg*`).
- **Layout bugs fixed on the way (also in 1.0.0):** HOW TO PLAY > CAREER ran over the buttons; Spanish titles ran into the coins; Spanish point endings with a colon were not translated; `(dev)` gone from the version line.
- **`tools/ui_audit/`** finds overlaps by itself; run it after every layout change.
- Android `versionCode` 3, `versionName` 1.0.2. iOS: branch `test/1.0.2-ios` (`ios` + this branch, `MARKETING_VERSION` 1.0.2).
- To check on a phone: frame rate, notch and gesture bar, aiming by touch, vibration, 1.0.1 save kept. Store screenshots and clips show the old look.

## iOS 1.0.1 (22.12.2026): the iPhone build gets the same game as Android (v0.245)
- Why: the iOS 1.0.0 (1) build that Apple approved was made on 14.12 from game v0.204; Android 1.0.0 (2) is v0.245. Branch `ios` already holds all of `main`, so only a new build was missing.
- `ios/App/App.xcodeproj/project.pbxproj`: `MARKETING_VERSION` 1.0.0 -> 1.0.1 (both configurations). `CURRENT_PROJECT_VERSION` is set by Codemagic from `$BUILD_NUMBER` (workflow `ios-release-live-ads` counts on from 1, so the next build is 2).
- Checked on `ios`: typecheck 0 errors, vitest 582/582, `npm run build:app` (live ads, iOS interstitial ID present, no FPS meter).
- Owner steps: Codemagic -> `padel-champ` -> branch `ios` -> workflow **ios-release-live-ads** (NOT `ios-testflight`) -> start build. In App Store Connect, after 1.0.0 is "Ready for Sale", create version 1.0.1, pick the new build (check it says 1.0.1 (2) and not a TestFlight test-ads build), paste What's New, add the review note, submit.
- Do not click live ads on own phone.

## Release candidate 1.0 (20.12.2026): Android `versionCode` 2, `versionName` 1.0.0
- `android/app/build.gradle`: `versionCode` 2, `versionName "1.0.0"` (was 1 / "1.0"). Game code is v0.245 (all of today's changes). Checked: `npm run build:app` (live ads) builds; the web bundle holds the live AdMob ids and Google's test ids only as the fallback of `adUnit` (`forceTest` is false without `VITE_TEST_ADS`); the manifest has the live app id `ca-app-pub-3861747062379806~2486579331`; no FPS meter in `src`. `targetSdkVersion` 36.
- Owner builds the AAB (docs/RELEASE.md, docs/APP.md): `git pull`, `npm install`, `npm run build:app`, `npx cap open android`, Build > Generate Signed App Bundle; upload to the INTERNAL track first; tag `v0.245-production-1` (owner creates it on the commit the AAB was built from). Never click live ads.

## v0.245 (20.12.2026): Club Cup and Regional Open get a short title ceremony
- Owner: more than half of a season's tournaments (24 Club + 12 Regional of 71) had no title ceremony, but the player starts in them. New `CeremonyKind` 'cup' (`ceremonyOf`: club and regional): one short picture (the pair lifts the cup, confetti, CHAMPIONS! and the tournament and city), no newspaper, no reward, no new honours. Regional Open uses the Rise clip (first title: the whole 8 s, then its last 3 s; `clipDivision` in `CeremonyScene.ts`); Club Cup is the drawn picture only (3.2 s) and has no clip. It replaces the plain champion cutscene for these two divisions; CUTSCENES OFF still skips it. Tests in `honours.test.ts`. The drawn picture was checked in the browser; the cups screen (CupsScene) already counts the cups.
- BACKLOG for 1.1: own Blender clips for Club (bronze cup) and Regional (silver); then drop the `clipDivision` mapping.

## v0.244 (20.12.2026): RUN OUT: the LOB / DOOR choice stays on screen
- Owner: after RUN OUT! the LOB and DOOR buttons were visible only for a fraction of a second. Cause: they were drawn when the sprint began and removed when the runner arrived (`lead = hitMs - 900 ms`, often 200-600 ms). Now the choice comes BEFORE the sprint, while the ball still hangs and the match waits: tap RUN OUT!, then `runOutChoice` (HOW DO YOU PLAY IT? LOB / DOOR, 3.5 s bar, no touch = lob), then the run starts. Without an open angle for the door there is no question (lob at once). Same code in the match and in Practice. Checked in the browser (practice > RUN OUT): the buttons are still there 2.7 s later and DOOR starts the run.

## v0.243 (20.12.2026): bars above and below the game take the colour of the screen edge
- Owner: the dark navy bars on tall phones (game is 360x640 FIT, phones about 9:20) look unprofessional. Option 1 chosen: `followScreenEdges(game)` in `src/pageColor.ts` (called from `main.ts`): every 350 ms, right after a frame is drawn (POST_RENDER), two pixels (top row and bottom row, middle) are copied from the canvas and the page background becomes a hard two-colour split (top colour above, bottom colour below) and `theme-color`. A scene that calls `setPageColor(colour)` (Studio: black) keeps its own colour; `setPageColor(null)` hands control back. NOTE: `Scale.FIT` unchanged, so there is still a bar, only coloured like the screen. Check on phones: Android (edge-to-edge) and iPhone.
- BACKLOG for 1.1 (owner, 20.12): option 2, a real full-screen layout (variable logical height, backgrounds and HUD anchored top/bottom in all scenes). See `docs/BACKLOG.md`.

## v0.242 (20.12.2026): a winning vibora never flies back over the net
- Owner: a well hit vibora won the point, the ball bounced in the court, came off the back glass and flew back into his court. Same cure as for the volley (v0.232/v0.233): `vibora` got `noReboundBack: true` + `keepReboundWin: true` in `shots.json`: it keeps those winners (same chance), the step has no `reboundBack` flag, so it is drawn as a normal winner on the far side. Simulation (400 matches): vibora winner 33.4% / 24.6% and error 13.9% / 13.0% (default / even 4v4), avg rally 6.89 / 7.15, identical before and after. Check: 0 of 600 winner flights cross the net again. Tests: new vibora test, the two old "rebound" tests now use the other hard glass shots (`point.test.ts`); Free Practice > result REBOUND now shows a normal winner for the vibora.

## v0.241 (20.12.2026): lost balls are minimal misses (low in the glass)
- Owner: many errors end high in the glass or in the top mesh, as if the player hit the ball into the sky. Measured with the new `scripts/simErrors.ts` (2164 errors): 47% of errors go to a wall; 21% of those met the wall above 2.5 m (mesh), 41% of them climbed above 4 m first (slow shots: a chiquita error flew 8 m up because the flight time came from the shot's own slow speed).
- Changes (visual + error-kind weights only, no change to who wins the point): `buildFlight` error branch: back-glass misses meet the glass at 0.35-1.75 m (was 0.35-1.25), side-wall misses hit the mesh only 8% of the time (was 25%), mesh misses at 3.1-3.45 m; the flight is flat: speed at least `ERROR_MIN_SPEED` 18 m/s (apex under 4 m for every shot). `point.ts`: `MESH_ERROR_SCALE` 0.35 -> 0.15. After: wall misses above 2.5 m 21% -> 8.5%, apex above 4 m 41% -> 0%, mean apex of a lob error 4.3 -> 2.7 m. Tests in `ballPath.test.ts`.

## v0.240 (20.12.2026): Practice > RUN OUT can be played every time
- Owner: after the opponents' Por Tres he never reached the ball in the drill. Cause: the hero stands at the baseline, the door by the net is far, and `findRunOutContact` found no contact (needs stretch <= 2.3). Fix (practice only): (1) `MatchScene.runOutOffer` extracted from `playStep` (same logic) and `courtRunOut` makes a dry run with the real flight (same seed) and lets the opponents smash another ball when no plan exists (up to 12 tries); (2) in this drill the runner sprints 35% faster (`RUN_OUT_PRACTICE_PACE` 0.65) and the ball may float up to `RUN_OUT_PRACTICE_STRETCH` 3.4x (new `maxStretch` option). The match is unchanged. Browser probe: 10 of 10 drills reach the RUN OUT! phase (before: 0 of 13 tries). Test in `runOutContact.test.ts`.

## v0.239 (20.12.2026): Bajada High Speed really fast
- Owner: still too slow, should be hard to receive and give a few winners. `bajada_fast` in `shots.json`: `flight.speed` 42 -> 56, `topSpeed` 48 -> 62 (the old cap was never reached: power multiplier is only 0.92-1.1), `power` 1.25 -> 1.35, `winnerMargin` 51 -> 50. Ball reaches the first bounce in about 0.28 s (was 0.37; smash x4 0.47).
- NOTE: speed alone changes only the picture (the defender's reach time factor is already at its floor); the difficulty and winners come from `power` and `winnerMargin`. Simulation (600 matches, `scripts/simShots.ts`): default teams winners 8.1% -> 20.6%, even 4v4 0.0% -> 0.2%, errors 15.5% -> 15.9%, avg rally 7.00 -> 6.96 (not longer). Usage unchanged (3.4%).

## v0.238 (20.12.2026): tips are easy to switch off
- Owner: QUIT on a tip only skipped THAT tip (only a small "DON'T SHOW TIPS" below switched all off, and Settings had no switch). Now: (1) QUIT asks SKIP THIS TIP / TURN OFF ALL TIPS / KEEP WATCHING (`TipScene.askQuit`; for the first-run lessons SKIP THE TUTORIAL); (2) the bottom button is a big TURN OFF ALL TIPS (also in the first-run lessons: `openLessons(..., offer)`); (3) Settings: HOW TO PLAY and a TIPS: ON/OFF switch side by side; (4) the very first start asks NEW TO PADEL? (SHOW ME THE BASICS / I KNOW PADEL: NO TIPS, `TutorialScene.askFirst`). The switch is `tips.off` in the save (same as before). Spanish strings added.

## v0.237 (20.12.2026): the fence rattle of a rulo that stays in play is heard
- Owner: the rulo's fence rattle was silent when the ball dropped onto the opponent's racket. Cause (reproduced in the browser with hooked audio, practice mode): a rulo that stays in play has `glassChance` 0, so the defender plays it right off the bounce by the fence, 0.01-0.08 s BEFORE the ball would touch the mesh; the flight ends there and `buildFlight` dropped the mesh event, so no fence sound was scheduled (only winning rulos, which fly on, had it). Now a rulo keeps a mesh contact that falls within 0.2 s after the end of the flight, clamped to the end (`RULO_MESH_LATE` in `ballPath.ts`); the sound is the existing hard rattle (`RULO_MESH_POWER`). Test added (`ballPath.test.ts`, 20 seeds). The visual path is unchanged (the ball still meets the racket at the fence).
- Debug note: in the browser harness a Tip pauses the scene (`showTip` -> `scene.pause()`), so timers never fire; set `tips.off` in the save (`padel-champ-26:save`) before probing.

## v0.236 (20.12.2026): the fence sounds from the owner's close recording, in three strengths
- Owner recorded the fence from close (`krata_sound1.ogg`); old v0.187 sound (crate.mp3 boosted) replaced. `tools/make_mesh_v236.py` makes `mesh_soft_01` / `mesh_01` / `mesh_hard_01` (rumble cut, glassy highs down, an arena hall added; four takes were offered, the lightest was rejected, the "cleaned" variant too).
- Glass and fence can no longer be mixed up: `wallSound(kind, power)` in `src/sfxKind.ts` picks the sample per material (glass: glass_soft / glass / glass_hard; fence: mesh_soft below 0.3, mesh, mesh_hard from 0.65, louder with the ball's speed); a test runs every speed for both. The event kind itself comes from the wall's material at the hit height (`ballPath.ts`: glass below, mesh above).
- Item 17 of the corrections list closed (sound). Tests 575.

## v0.235 (19.12.2026): achievement text on the match result fits the card
- iPhone screenshot (owner, 19.12): after a won tournament round the orange ACHIEVEMENT block (header + 2 trophies + "+N MORE" = 4 lines from y 594) ran past the bottom of the card. Now two lines at most from y 596: `ACHIEVEMENT: <first>` and `<second> (+N MORE)`. `ResultScene.ts` only.

## 19.12.2026: `main` (v0.234) merged into the `ios` branch (later v0.235 too)
- `ios` was at v0.205 (+ its Codemagic, Info.plist and monetization changes, and the temporary FPS readout), 43 commits behind `main`. Merged `main` in (only conflict: the header of this file). The FPS readout is gone again (main removed it in v0.206). Typecheck, tests and `npm run build` pass. `ios` has everything up to v0.234 (Blender animations, rulo/contrapared, camp XP, partner news, camp visibility, ...).
- iOS 1.0 build 1 (v0.204, live ads) is still in App Review; do NOT replace it. For TestFlight testing: Codemagic -> Start new build, branch `ios`, workflow `ios-testflight` (Google test ads). `ios-release-live-ads` is the store build: its build number must stay above 1.
- Heads-up for tools: in this repo `ios` is also a directory name, so use `refs/heads/ios` in git commands; and `remote.origin.fetch` only lists `main`, so fetch `ios` explicitly (`git fetch origin +refs/heads/ios:refs/remotes/origin/ios`), otherwise `origin/ios` is stale.

## v0.234 (18.12.2026): the Training Camp is much more visible (it brings the rewarded-ad income)
- Owner: after a tournament one could click straight through and never notice the camp. Three changes (no "x2 with an ad" wording anywhere, on purpose):
  1. **Career screen:** the camp is a big blue button on top of the events (232x44, "TRAINING CAMP (n)" + a pulsing star while tries are left), SKIP THIS WEEK beside it (the row moved from the bottom to the top; same height budget, checked with the 6-event week 24).
  2. **Once-a-week reminder:** tapping a tournament while the camp is untouched this week (all tries, no extra try) and no reminder yet this week opens a ConfirmScene "TRAINING CAMP FIRST?" with TRAIN FIRST (opens the camp) and ENTER ANYWAY. `camp.ts`: `campUntouched`, `shouldNudgeCamp`, `markCampNudged`, new `CampState.nudgeWeek` (sanitized; old saves ''). ConfirmScene got `onNo` and `titleColor`.
  3. **Tournament result screen:** a blue "TRAINING CAMP (n)" button with a star right above CONTINUE (when the camp is open after the tournament); the buttons below are a bit smaller to make room. Goes through the same forced-ad exit as the other buttons.
- Checked in a browser (week 2, week 24 with six events, the dialog, the result screen). Spanish strings and tests added (572).
- Not done from the proposal: the star on the main-menu career button, "+1 TRY (AD)" on the career screen.

## v0.233 (18.12.2026): the volley keeps the winners it lost in v0.232
- v0.232 (`noReboundBack`) removed the volley's glass winners together with the flying-back arc: simulation (1500 matches CPU vs CPU, `playMatch` + `onStep`) showed the volley winner rate falling from 0.96% to 0.74% of volleys (the owner: the percentage was fine, only the ball's behaviour was wrong).
- New `ShotDef.keepReboundWin` (volley: true): with `noReboundBack` the shot still gets the "rebound" winners at the same chance, but the step has no `reboundBack` flag, so it is drawn as a normal winner off the glass (kick damped, stays on the far side, tumbles and rolls out). Simulation after: winner 0.96% (as before), flying back 0.00%, error 10.4% (as before). Other shots with `noReboundBack` (flat shot, bajadas) unchanged.

## v0.232 (18.12.2026): a winning volley no longer flies back over the net
- Owner: a light winning volley bounced, hit the glass and flew a whole arc back into his own court. Cause (by reading the code; I could not reproduce it with the plain physics, which never crossed the net in 120 flights): the volley (speed 26 >= `REBOUND_BACK_SPEED` 22) could become a "rebound back" winner (`stepHit`: next ball off the glass, 15% `glassChance`, lead above 0.8 x `winnerMargin`), and that winner is drawn as a big arc over the net into the hitter's half (`buildFlight`, `reboundBack`), meant for hard shots like the vibora.
- Fix: volley `noReboundBack: true` (the flag the flat shot already has: no rebound-back winner, and `buildFlight` damps the kick off the glass so the ball stays on the far side, then tumbles and rolls out through `buildCoast`). Test: a volley never gets `reboundBack`.
- Owner to look: a winning volley that touches the back glass (it should come off short and roll out). If it still comes back, send the situation (where he stood, height of the ball).

## v0.231 (18.12.2026): the x2 ad on the tournament result now updates the rows and the total
- Bug (owner): after the rewarded ad on the tournament summary only a small "+N COINS" appeared at the button; the MATCHES and TOTAL rows kept the old numbers. The coins were already added to the save (`profile.coins`), only the screen was stale.
- Fix (`ResultScene.ts`): `drawMatches` / `drawTotal` redraw the two rows with the doubled coins after the ad (checked in a browser: matches 120 -> 240, total 420 -> 540; XP unchanged, the placing prize is never doubled).

## v0.230 (18.12.2026): Contrapared costs 3 guts (was 1)
- Owner: a technically hard shot should cost more. `shots.json` contrapared `cost` 1 -> 3 (same as rulo and Bajada High Speed). Nothing else changed.

## v0.229 (18.12.2026): a level-up that opens a partner says so
- Before: only a special shot had a toast after a level-up; a new partner (every 3 levels, 3..27, must be bought with coins) was silent.
- `src/career/unlocks.ts` (`unlocksBetween(before, after)`: special shots + partners) and `src/scenes/unlockToast.ts` (`announceUnlocks(scene, before, after)`: gold card for the special shots, then one for the partners with price, the coins the player has and a SEE PARTNERS button to `PartnerScene`; tap anywhere else closes). Used by `ResultScene` (replaces its own `specialToast`) and by `CampResultScene` (a level from camp XP now announces too).
- NEW marker: `Career.partnersSeen` (season.ts; `newPartners(career, level)`, `markPartnerSeen`); a pulsing star on the partner button in the Career screen (only between tournaments) and next to the name on the partner's card; touching the card clears it. Old saves: everything the level already opened counts as seen (sanitizeCareer gets the level). Spanish strings added; tests in `unlocks.test.ts`.
- Checked in a browser here (camp result at level 3: special-shot card, then partner card; career screen star; partner screen star).
- Not done (idea for after launch): a reminder when the player can afford a partner he has not bought; the same for gear (it has stars in Collection/Hero but no card after a level-up).

## v0.228 (18.12.2026): Bajada High Speed really fast (owner: "too slow, not much different from Low Speed")
- Measured: speed 33 was in practice capped by `MAX_SHOT_SPEED` = 35 m/s (a general limit for all shots), so raising `speed` alone changed nothing. Hit to first bounce took 0.44 s (276 ms on screen) vs 0.96 s for Low Speed.
- New `flight.topSpeed` (per-shot limit, default 35). Bajada High Speed: `speed` 42, `topSpeed` 48: hit to first bounce 0.34 s (213 ms on screen, -23%), still 1.0 m over the net at its lowest. Other shots unchanged. Test added. Tuning: `speed`/`topSpeed` in `shots.json`; Low Speed untouched (15 m/s, could be slowed to widen the gap further).
- Owner to look: does it feel fast enough, and is it still readable on screen (ball ~210 ms to the bounce).

## v0.227 (18.12.2026): Training Camp pays XP; a winning volley no longer dies on the floor
- Camp XP (owner's request, to make players watch the rewarded ad): a try pays fixed XP by stars, `camp.json` `xpByStars` = [0, 12, 18, 25]; the rewarded ad doubles coins AND XP. `finishTry` now goes through `award` (so a level-up gives its pack, `reward.levelUp`), the result screen shows coin + XP rows, the "LEVEL UP!" line, "x2 COINS + XP" on the ad button (es strings updated). Fixed, not scaled with the level (like a match's pay); an idea for later if the ad should stay attractive at high levels: +3% per level.
- Winning volley: the volley's `deaden` 0.5 (so that the defender can still play it) killed a winner right after its bounce: second bounce 0.4 s later, ~1 m of coast, then it stopped. New `flight.winDeaden` (volley: 0.9) replaces `deaden` only when the shot wins the point (`ballPath.ts` `simShot`): 75-100% of winning volleys now reach the back wall (before 0%). The ball the defender plays is unchanged (test).
- Owner to look at: a winning volley (the ball carries on after the bounce), the camp result screen with the XP row.

## v0.226 (18.12.2026): the defender runs for a rulo / contrapared that wins (owner: "they did not even move, as if they knew the result")
- Cause: for any winner `MatchScene` sends the defender towards where the ball is finally hit, stopping `WINNER_MISS_M` (1.8 m) short. With the rulo's chaotic bounce that final spot is often within 1.8 m of him, so he stood still (measured with `buildFlight` on 60 flights: nearly still in 9 of 60 rulos, 10 of 60 contrapareds).
- Fix: for a winning shot with `trickWin` (rulo, contrapared) he sets off at once for where the ball LANDS (first `bounce` event, by the fence / in his court) and covers `TRICK_RUN_SHARE` = 0.9 of the way, then lunges for the ball as it jumps away (`planLunge` to the real hit spot, `endPose` Hit). Never still (0 of 60), average run of a rulo 4.5 m (was 2.5 m). Continue-balls unchanged.
- Not run in a browser here (the scene code is not unit-tested); the owner to look at a rulo that wins.

## v0.225 (18.12.2026): the contrapared (owner: "I never met it in a match; in practice the opponent returns it every time")
- Measured with `scripts/simContra.ts` (new; `EXPERIMENT=n` tries other rules): 12% of balls come down by a side wall, but the contrapared was playable on **0.00%** of hits in CPU matches. Reasons: it needed the player's formation `back` (only ~25% of those balls), a ball that is not taken out of the air (~30%), low or mid height, and no glass; the four never held together.
- New rules (`shots.json`): formation back OR mid, any height (high keeps the 0.7 fit), off the glass too, the ball must still bounce (`air: false`), `nearWall`, and it must come down at the back of the court (`zones: ['back']`: the side wall is glass only in the back 4 m; `ballPath` hits the wall there). Now playable on 2.3-3.5% of all hits (about 1 in 30 balls), played by the CPU on ~1% of hits. Practice `side_wall` setup uses zone back (`practice.ts`).
- Harder: `risk` 0.14 -> 0.2 (errors 24-27% in the sim). Spectacular: `flight.side` 0.6 -> 1.8, the flight after the glass bows about 1 m sideways (measured with `buildFlight`: 0.35 m before). A trick shot: new `ShotDef.trickWin` (generalises the rulo rule of v0.224: `trickChance(base, lead)` in `point.ts`; rulo 0.25, contrapared 0.32) and `pressureMult` 1.6. Sim: winner 10-15%, reply error 9-14%.
- Texts: hint and description updated (EN and ES). Tests: availability rules, trick shot outcome mix, `trickChance`.
- Owner to feel it in a real match and say whether it appears often enough, is hard enough and looks right (the lateral curve). Tuning: `risk`, `trickWin`, `flight.side`, `zones`.
- Fence sound: owner rejected both rounds of prototypes (18.12). The fence sound still has to be redone (plan item 17); the v0.187 sound stays until then.

## v0.224 (18.12.2026): the rulo is tricky (owner: "opponents return every rulo, and so do I")
- Cause: the unpredictable bounce off the mesh was only a picture (`ballPath`, "visual only"). In the game logic the ball always came to the defender: measured with `scripts/simRulo.ts`, a rulo won the point on its own **0.0%** of the time and the reply to a played-on rulo went as for any ball (error 10% / 5%).
- `point.ts` `stepHit`: a fence shot (rulo) that would have been played on now comes off the mesh where nobody can reach it with the chance `ruloChaosChance(lead)` = 0.25 + lead / 300 (8% to 45%; lead = attack score minus defence score) and becomes a winner (the existing flight shows a mesh bounce that stays in the court). Not when the outcome is forced (practice). New text: "...rulo comes off the mesh where nobody can reach it. Point!" (was "out over the fence").
- `shots.json` rulo: `pressureMult` 2.5 (the defender's reply to a played-on rulo is under more pressure).
- Result (simRulo, 250 matches per set): winner 18-19%, error 19-21%, played on 61-62% (before: 0 / 18-19 / 81%); reply error 13% / 12% / 10% (before 10 / 11 / 5%). Tuning: `RULO_CHAOS_BASE`, `RULO_CHAOS_LEAD`, rulo `pressureMult`, `winnerMargin` (35).
- Owner to feel it in real matches (rulo against the hero and the hero's own rulo) and say if it is too much or too little.
- Fence (mesh) hit sound: owner dislikes the v0.187 sound (his recording boosted +30 dB: "breaking glass" and a sigh of the crowd from the room noise). `tools/make_mesh_proto.py` makes three synthesised prototypes (A tight wire, B steel frame, C loose fence; each file = soft, medium, hard) for him to compare; he has not chosen yet, nothing changed in the game.
- Round 1 (modal ring, `make_mesh_proto.py`) was rejected: "not even close to how a fence behaves". Round 2: `tools/make_mesh_proto2.py`, granular rattle (dense grains of band-passed noise, 1-12 ms) + a dull thud + a slow shake (6-11 Hz): `1_plot_siatkowy` (chain-link), `2_panel_stalowy` (welded panel, firmer bonk, shorter), `3_trzesaca_sie_krata` (big loose panel that keeps shaking). Owner's own recordings (`crate`, `fence1`) are steady rattle plus voices and room noise, so they are not usable as a source. Waiting for his choice.

## v0.223 (18.12.2026): the rival no longer plays most balls at the hero's partner (corrections list item 10, owner approved B = 6)
- Tester remark (8.12): "most balls from the rival go to my partner". Analysis (`claude/portres-balans-celowanie-ai.md`): not a dice roll; the CPU aims at the gap furthest from both opponents and the hero's pair shifts after the hero's shot, so the hole opens on the partner's side (about 55% to the partner, 65% when the hero plays only cross).
- `ai.ts`: `pickHit(..., opp, humanIdx?)`; with positions known, a ball landing in the human's lane (x < 0 is lane 0, else lane 1) gets `CPU_TACTICS.humanAttention` = 6 added to the direction score (the gap counts 14 per metre). Only for rival hits against the hero's pair (`MatchScene`: `other(side) === HUMAN_SIDE ? HUMAN_IDX : undefined`); partner and rival-vs-rival hits unchanged. `src/proto/three/rally.ts` unchanged.
- Test in `point.test.ts` (share of balls into the human lane goes up in both lanes). Expected from the 8.12 simulation: about 50/50 with a random hero, the hero's win rate barely changes at 6 (the simulated hero is weaker than a real player; owner to feel the difficulty in real matches and say better or worse; tune `humanAttention`, 0 = old behaviour).
- Owner (18.12): item 8 (beginner hints) stays parked for later (prototype on `draft/shot-hints`); applied for production access in Play Console 18.12.

## v0.222 (17.12.2026): after the match in the Blender look (Blender list item 11, the last one; owner approved both demos)
- `CutsceneScene` after the match: `matchWon:jump` the arena close-up (no drawn crowd), the new `burst_matchwon` (gold, more rays, rings, stars; `portres_packs.py`), confetti, gold "MATCH WON!", `match_won`; `matchWon/matchLost:handshake` the arena (greyer after a loss), gold WELL PLAYED or quiet NEXT TIME, `handshake_won` / `handshake_lost`; `matchLost/earlyExit:walkoff` the tunnel cold and grey (`tunnelBackdrop(true)`), the cold drizzle, `match_lost`; `earlyExit:rain` the dimmed arena with the drawn rain, `rain_out`. Sound and title start with the light (`withLight`). Without the pictures the old look and sounds stay.
- `ResultScene`: owner first saw a top band only and called the rest "artificially cut off"; now `broadcastHeader` makes the whole screen: the arena (win) or the cold grey tunnel (loss) as backdrop (darkened, drifting closer), YOU WIN! (gold) / YOU LOSE / RETIRED (cold white) in the broadcast type with a rule and the light behind it (masked to the top 146 px), and a light panel (0xeef4ff, 0.93, rounded, gold or steel border, slides up) from y 146 to the bottom carrying everything else unchanged (score, cup, prizes, XP, rival line, buttons). Checked: a round, a loss, a tournament won with cup and prizes, a quick match. Without the pictures: the old light screen.
- Sounds (`make_celebration_sounds.py`, `ONLY=`): `match_won` (air, the racket's crack, a deep hit, a long glass sparkle, a bell, the whole hall), `handshake_won` (warm applause, a soft bell), `handshake_lost` (quieter, darker applause, piano), `match_lost` (a low chord sinking like a stopping tape, two thuds, the sigh dying away), `rain_out` (rain on the court, a held minor chord). Loaded with `loadGameCues()` at the match's start.
- The Blender list (items 1 - 11) is done; everything still needs a look on a phone.

## v0.221 (17.12.2026): before the match in the Blender look (Blender list item 9, owner approved the demo)
- Owner (17.12): letters in the chat type faster; no sound on the letters (a soft note per word was tried and rejected), instead "a slow rising sound of the coming match"; the rest of the demo approved as it was.
- `speech.ts` (`rivalTalk`, the bracket face-off and the rival on the result screen): 18 ms a letter (was 34), silent (the `sfx('type')` tick is gone).
- `BracketScene.faceOff`: the players' tunnel behind the rival (`public/assets/cuts/tunnel.jpg`, key `cut_tunnel`, new `tools/blender/portres_cuts.py`: LED strips, brand panels, the bright arena at the end), darkened 0.5 and drifting closer; `playCue('faceoff')` (7.4 s: a low drone swelling, the stands murmuring far away and coming closer, heartbeats, a timpani roll, an open fifth left hanging), faded (`fadeCelebration(0.6)`) by the tap that starts the match. `loadPreMatchCues()` (faceoff, versus, walk_on) in `BracketScene.create` and at the match's start.
- `CutsceneScene` `preMatch:versus`: the arena close-up washed orange on our side and blue on theirs (`versusBackdrop`), the rendered clash `burst_versus` (orange and blue rays, `portres_packs.py`), the VS in Anton tinted gold slams in with the light and the sound `versus` (air from both sides, a metallic clang, a deep hit, the stands' "ooh"), broadcast caption. `preMatch:walkon`: the tunnel (`tunnelBackdrop`, pushing in) instead of the drawn crowd, `walk_on` (heartbeats, the stands rising to a roar), broadcast caption. `withLight(video, fn)` is the shared "start with the light, 0.7 s at most" (also used by the between-games cuts). Without the pictures the old look and sounds stay.
- Testing note: after editing modules with the Vite dev server running, a harness that imports `/src/...` itself can get a different module instance than the game (HMR `?t=`); restart the server before recording.

## v0.220 (17.12.2026): the cutscenes between games in the Blender look (Blender list item 10, owner approved the demo)
- Owner (17.12): items 9 - 11 (pre-match chat, between games, after the match) get the Blender treatment too, made by Claude; the drawn players stay (the 3D hero was rejected). Item 10 first. Owner on the demo: "Animacje super"; the first sounds were fanfares, he asked for "less fanfare, something more characteristic": the approved v2 are short broadcast stingers made of padel itself.
- `CutsceneScene`, the four between-games cuts (`gameWon:fist`, `gameWon:highfive`, `gameLost:headshake`, `gameLost:encourage`): `gameBackdrop(won)` puts the finals arena of the start screen behind the players as a close-up with the stands far out of focus (`public/assets/cuts/game_backdrop.jpg`, key `cut_game_bg`, `tools/blender/portres_title.py --concept arena --cut`), drifting closer; after a lost game it is greyer (ColorMatrix saturate -0.45) and darker (navy layer 0.45). `gameMoment` adds the rendered light behind the players with `fxVideo.playCutBurst` (no dimming, ADD at depth 10): `burst_gamewon` (gold rays, ring, sparks) or `burst_gamelost` (a cold drizzle of blue specks; both `tools/blender/portres_packs.py`, 540x540, 1.2 s), the broadcast title (GAME! tinted gold like the ceremony titles; GAME TO THEM, COME ON!) and the sound. Sound and title wait for the light to really start (a video can take a moment), 0.7 s at most. Without the backdrop texture the old caption and `pointGame` stay.
- Sounds (`tools/make_celebration_sounds.py`, new `ONLY=name,...` writes just those files so the other mp3s stay byte for byte): `game_won_a` rising air, the racket's own crack (`flat_01`) with a low thump, a glass sparkle up, the stands roar; `game_won_b` the ball cracks into the glass (`glass_hard_01`), a metallic zing, one bell, applause; `game_lost_a` a warm chord sinking like a stopping tape, a thud, the crowd's soft "ooh" as a sigh; `game_lost_b` the sigh, two heartbeats, then the hall claps together three times (synthesised claps). `loadGameCues()` at the match's start.
- The demo video recorded here stuttered (headless Chrome without a GPU, about 5 frames a second while recording); the clips are 30 fps like the pack bursts. Check on a phone.

## v0.219 (17.12.2026): the title ceremony clips are in (Blender list items 2 and 3 done)
- The owner rendered all nine clips on his PC with `tools/blender/portres_ceremony.py --all` and sent them; they are in `public/assets/ceremony/ceremony_<division>.mp4` (rise, bronze, silver, gold, platinum, p2, p1, major, finals): 8 s each, 240 frames, 540x960, H.264 High, no sound, 0.95 to 2.4 MB, 12 MB together. Checked: metal by name, division colour on the ribbon, Premier II racket, Premier I gold ball, Finals wings.
- No code change: `CeremonyScene` (v0.208) already plays a clip when the file exists (full 8 s on a division's first title, the last 3 s on repeats) and falls back to the drawn shots when it does not.
- Checked in headless Chrome on the preview page (`/proto/celebrations.html`): tour (Gold), premier (Premier I), slam and finals: the clip plays, the gold titles come in on time, no errors. Not yet checked on phones.

## v0.218 (17.12.2026): the start screen in the finals arena (Blender list item 8, the owner chose concept B)
- Owner (17.12): the drawn start background did not fit the new Blender look. Three concepts were shown as mockups and motion previews (A club court at night, B finals arena, C brand light bars); the owner picked **B**. A 3D hero on the MakeHuman base mesh was also tried (`tools/blender/portres_hero.py`) and **rejected by the owner: the drawn hero stays**, do not use that script.
- `public/assets/brand/start_loop.mp4` (6 s seamless loop, 540x960, no sound): a full house with phone lights that twinkle, six spot beams sweeping the court and the stands, LED boards scrolling the brand's red, orange and gold, a slow camera drift. From `tools/blender/portres_title.py --concept arena` (every motion has a period that divides the 180 frames). Rendered here (16 samples, CPU). `start_bg.jpg` is now the same arena's first frame (720x1280, 40 samples).
- `StartScene`: the still shows at once; the loop (prefetched at boot with the intro, `START_VIDEO`, waited for up to 4 s) plays muted and looping over it and is revealed once it really moves; without it (error, locked, no H.264) the still stays. The drawn beams, the rallying ball and the sparkles round the logo are gone (the loop replaces them). Hero, logo pulse and TAP TO PLAY are unchanged.
- Checked in headless Chrome: the loop plays and wraps, the still alone when the video is blocked, no errors. Not yet checked on phones.

## v0.217 (17.12.2026): Smash Show, a wrong smash can fail even with perfect timing
- Owner: Por Cuatro marked VERY HARD still gave the full 165 every time. Cause: difficulty was only a narrower timing window, and `SMASH_MIN_WINDOW` (150 ms) clamped it, so a good tap always paid full.
- `career/camp.ts`: `smashCleanChance` = fit of the smash to the lob (+0.01 per accuracy), `smashResult(..., rng)` rolls it for a tap in the green core; a failed roll comes back off the glass for `SMASH_SPOILED_POINTS` (50). Por Cuatro off a deep lob is clean about 1 time in 3 (fit 0.25), off a mid lob 1 in 2, a Vibora off a deep lob always. Average value: Cuatro deep < Vibora deep. Default `rng` = always clean (old tests). `MinigameScene` passes `Math.random`.
- Tests added (`camp.test.ts`). Tune the fit table `SMASH_FIT` / `SMASH_SPOILED_POINTS` if it feels too harsh. Stars thresholds (`camp.json`, 250/450/600) not changed, check if 600 is still reachable (6 rounds).

## v0.215 (17.12.2026): the season starts with a globe (Blender list item 7, as the owner chose)
- Owner (17.12): the week map stays as it is; instead of fly-overs between cities, one clip at the start of each season. `public/assets/season/season_start.mp4` (1.5 MB, 6 s, 540x960, no sound, no text): the earth at night turns from the Americas to Europe and the calendar's 24 cities light up one by one in their court colours (a dot, a beam, a ripple), from `tools/blender/portres_season.py` (whole-world land mask from NOAA GLOBE, public domain, via `global-land-mask`; city positions from `cityMap.json`; the map's own outlines stop at 65 E, which cut Asia off in the first demo). Rendered here (12 samples are enough: it is mostly light).
- `fxVideo.playSeasonIntro(scene, season, cities, done)`: the clip full screen (prefetched at boot with the other effect videos), `cup_rise` when it moves, then at 4.1 s (video clock) `title_tour` + a boom and "SEASON N" / "N CITIES · ONE CHAMPION" in the broadcast type (Anton, gold gradient, gold rule); a tap skips; never longer than 9 s; false when the clip is missing.
- `CalendarScene`: in week 1 of a season whose clip has not played (`save.seasonIntro < season`, new save field, sanitised, tested) it plays once and the season is recorded at once; the career tip follows the clip. A player who updates mid-season gets it at the next season's start. New phrase "{0} CITIES  ·  ONE CHAMPION" (es: "{0} CIUDADES  ·  UN CAMPEÓN").
- Checked in headless Chrome on a fresh save: clip, title, calendar with the week map, the career tip, no clip on the second visit.

## v0.214 (17.12.2026): pack opening clips, rarity bursts, level-up burst (Blender list items 5 and 6)
- Files (owner's renders of `tools/blender/portres_packs.py --all`, ~1.8 MB): `public/assets/packs/pack_gear.mp4`, `pack_premium.mp4` (540x960, 2.67 s), `burst_rare/epic/legendary/levelup.mp4` (540x540, 1.2 s, on black), and the owner's `icon_gear/premium.png` (cropped like ours).
- `src/fxVideo.ts`: BootScene prefetches all six as blobs (`prefetchFxVideos`); `introVideo.ts` gained `readyVideo(url)` (a blob already there, no waiting). `playBurst(scene, name, x, y, size, above)`: the screen dims (scrim at depth 40), the burst plays over it with ADD blending (black = nothing) at depth 41, `above` (the card or the level line) is raised to 42; a colour matrix crushes the render's dark grey glow to black (black point 0.22) and a vignette fades the square's edges (both WebGL preFX), so only the light shows; never longer than 1.7 s.
- `PackScene`: the pack's clip (by `packId`) plays full screen over the cards (cover + video at depth 1000+; a tap skips; taps do not reveal cards while it plays), a boom (`playCue('firework')`) at the tear (1.73 s), then it fades into the card screen. A rare, epic or legendary reveal plays its burst behind the card; without the video the drawn ring and dots (and the flash for epic/legendary) as before.
- `ResultScene`: the first new level in the XP bar plays `levelup` behind the "LEVEL UP!" line and the bar.
- Checked in headless Chrome: clip, fade to the cards, legendary reveal, level-up burst. Not yet on a phone.

## v0.213 (16.12.2026): the Map in weeks with five or six tournaments
- Week 24 (six events) pushed the Season Finals card off the screen and the footer ran over the fifth card. The list now takes its row step from the number of events (58 px up to four, 52 px for five, 43 px for six); up to four events looks as before.

## v0.212 (16.12.2026): the city at every tournament start (owner: Doha and Sao Paulo did not show)
- Cause: `tourStart` has two variants and `cutDecision` never repeats the last one, so with two variants they strictly alternate; the city backdrop was only in `city`, so every other tournament (Doha, Sao Paulo in the owner's test) showed none. Now `broadcast` shows the city too (the pair seen from behind, looking at the skyline, the band on top, the caption in the broadcast type).
- Loading: `preloadCityBackdrop` (CutsceneScene) is called by `CalendarScene` for the week's events, so the picture is usually there before the tournament starts; `playCutscene` waits for it up to 2 s (was 0.7 s, too short for a cold fetch over a phone network on the web build) and then plays with the drawn crowd if it is still missing.

## v0.211 (16.12.2026): the owner's city renders
- `public/assets/cities/`: the 24 backdrops replaced by the owner's own renders (`portres_cities.py --all --samples 128`, GPU), the same look with cleaner skies. No code change; the version moves so the phone shows which pictures it has. Rule kept: every push that changes what the player sees raises `GAME_VERSION`, assets included.

## v0.210 (16.12.2026): the packs are foil packs (Blender), owner's choice over the ball tubes
- Owner (16.12) prefers the rendered foil pack of the opening clips to the drawn tube of balls, so the game shows the same pack everywhere: `public/assets/packs/icon_gear.png` and `icon_premium.png` (transparent stills from `tools/blender/portres_packs.py`, `--only icon_gear`) in the shop's pack cards (`ShopScene`) and on the face-down cards (`PackScene`, in a container so the card's absolute-scale pulse still works). `PackScene` gets `packId` from the shop. The drawn tube stays as the fallback when a picture is missing. Loaded at boot (~200 KB).
- Still to come with the owner's renders: the opening clips (`pack_gear/premium.mp4`) and the bursts (`burst_rare/epic/legendary/levelup.mp4`) in `public/assets/packs/`, and their code (play the clip before the cards; dim the screen and lay the burst over it additively on a rare+ reveal and on a level up).

## v0.209 (16.12.2026): rendered city backdrops (Blender list, item 4)
- `public/assets/cities/city_<slug>.jpg` (24 cities, 720x1280 JPG, slug: lower case, spaces to `-`): the view from an outdoor padel terrace (court floor in the city's court colour, glass railing, two floodlights) across the city at sunset, dusk or night, with generic landmark shapes evocative of the city (not copies of real buildings). Rendered with `tools/blender/portres_cities.py` (Cycles, physical sky, lit windows, bloom; `--all`, `--city X`). Our own renders (docs/ASSETS.md).
- Composition for 360x640: the horizon at ~56-60 %, the terrace edge at ~68 % (the players' feet at 440 px stand just in front of it), the landmark rises between and above the players, the floor below takes the caption.
- `CutsceneScene` `tourStart:city`: `playCutscene` loads the city's picture into the calling scene's loader on first use (at most 0.7 s, then the cutscene starts anyway) and the scene shows it over the dimmed screen with a slow push-in; the city name is in the broadcast type (Anton slanted, white, gold rule, event underneath). No picture (missing file, slow load): the drawn crowd and the old caption, as before. Loaded per tournament, not at boot (~3 MB for all 24).
- Checked in headless Chrome (Paris): picture, players, caption, transition back.
- Second pass (16.12, owner): Amsterdam, Valencia, Gdansk, Bordeaux and Brussels rebuilt with new parts (`canal_row`, `guild_houses`, `stone_bridge`, `rib_vault`, a richer `town_hall`) and a per-city `z` (cities with close buildings sit only 7-12 m below the terrace, so the near rows rise above the railing). The owner re-renders all 24 on his PC at 128 samples.

## v0.208 (16.12.2026): title ceremonies take rendered clips; broadcast title type
- Owner's answers (16.12): one clip per titled division (9), **8 s**, the **cup's metal follows the division's name** (bronze, silver, gold, platinum; Rise steel; P2 platinum; P1 platinum with a gold ball; Grand Slam and Finals gold), a repeat title shows the **last 3 s**, the city is named in the text only, everything ships inside the app, the owner renders the clips himself on his PC with `tools/blender/portres_ceremony.py` (instructions: `tools/blender/README.md` and the project doc). The drawn pictures after the clip stay (newspaper, headband, Sky Salute, kit, numbers, Hall of Fame).
- `CeremonyScene`: the first picture now waits (as it did for the sounds, at most 2.5 s) for `public/assets/ceremony/ceremony_<division>.mp4` (fetched as a blob, `prefetchVideo` in `introVideo.ts`; MatchScene starts the fetch when the final is won). With a clip, `beatsOf(info, clip)` swaps the main drawn picture for the clip: tour and premier picture 0, slam picture 1 ("GRAND SLAM!"), finals picture 2 ("LEGENDS!", and the drawn rising cup, picture 1, is dropped from the full show). First title: the whole 8 s; repeat (or CUTSCENES short): from 5.0 s. Music in time with the clip's own clock: `cup_rise` at 0, `spotlight` at 0.57 s (its hit on the lights-on at 1.5 s), the title cue at 1.43 s (repeat: at once). No clip, a clip that errors, autoplay blocked or no movement within 1.5 s: the drawn picture, as before. **No clip files are in the repo yet** (the game plays the drawn ceremonies until they come).
- New title type for every ceremony picture (`goldTitle` over clips, `title` on the drawn pictures): Anton (SPORT) slanted, gold gradient, shadow, a crop wipe (crop is in texture pixels: HD_SCALE times the screen size), a growing gold rule, a widely spaced subtitle that tightens, the city line, and a glint (WebGL bitmap mask). The preview page `proto/celebrations.html` loads Anton and finds the clips through `setCeremonyClipBase('../assets/')`.
- Checked in headless Chrome with a draft Gold clip (270x480, not committed): the clip plays, titles at 2.15 s, then the newspaper picture; Premier and Finals without a clip play the drawn pictures with the new titles.
- `tools/blender/`: `portres_ceremony.py` (ceremonies) and `intro/` (the v0.207 intro scripts), README.

## v0.207 (16.12.2026): the intro is a rendered video (Blender), owner's decision for 1.0
- Owner (16.12): the Blender look goes into **1.0**, starting with the intro; the whole list (title ceremonies, city backdrops, packs) follows. Plan, status and the ceremony design: project doc `claude/portres-blender-animacje.md`.
- `public/assets/brand/intro_bg.mp4` (744 KB, 540x960, H.264 Main 3.1, 30 fps, 4.0 s, **no sound, no logo**): night court seen through the back glass, a burning ball smashes the glass at the camera (frame 38 = 1.267 s), the shards hang in slow motion. Rendered in Blender 5.3 (Cycles CPU, motion blur, AgX) and graded in post (bloom, flash, chromatic hit, scrim behind the logo, vignette, grain). Our own render: no licence issue (docs/ASSETS.md). The scripts are not in the repo yet (to move to `tools/blender/` with the ceremony scripts).
- `src/introVideo.ts`: BootScene fetches the video into a blob URL **outside the Phaser loader** (iOS may hold back a video element's data, which would hang the loader). `SplashScene` waits for it up to 1.2 s (the studio board usually covers that), plays it muted inline (Phaser Video, `loadURL(blob, noAudio)`), and builds the logo from its layers **in code, timed by the video's own clock** (`getCurrentTime` in `update`): glass sound at the impact, TRES slams with a boom (`playCue('firework')`, `firework_1` preloaded in BootScene), POR drops, the burning ball flies in, the shards pop, PADEL CAREER wipes in (crop), a glint runs over the logo (WebGL bitmap mask; skipped on CANVAS). Video end + 250 ms: fade to StartScene; a touch skips as before.
- **Fallback:** no video in time, an error, autoplay blocked (`VIDEO_LOCKED`) or no movement within 1.2 s: the classic 1.8 s intro (unchanged code, `classic()`). Hard cap 7 s. Pitfalls found: the scene clock is stale in `create()`, so guards use `performance.now()`; Phaser 3.90 emits `play`, not `playing`, here.
- Checked in headless Chrome (H.264): stills at 0.5-4.0 s, transition to StartScene at video end; with the mp4 blocked, the classic intro plays. **Not yet on a phone:** check on the Motorola (Android WebView) and on an iPhone (WKWebView, muted inline autoplay) that the video version plays and not the classic one.
- New content for 1.0: iOS needs a new build (build 1 is in App Review) once the ceremonies are in too.

## v0.206 (15.12.2026): sound in time with the picture, FPS readout removed
- Owner heard ball sounds (floor, glass, fence, net) slightly late in the browser. Measured with a Playwright probe (virtual clock, hooks on
  `AudioBufferSourceNode.start` and `setBall`): the game starts them within one frame of the ball event, so the rest is the audio device's
  latency. Fix: `audioLeadMs()` (`audio.ts`: outputLatency + baseLatency + 8 ms, 8-150) and `scheduleImpactSound` in MatchScene start these
  sounds that much EARLY; dust and flashes stay on the event. AudioContext now created with `latencyHint: 'interactive'`.
- Racket hits are still played at the start of the step (with the swing), not changed; if they still feel late, trim or delay the visual.
- `src/fpsMeter.ts` and its test deleted, RELEASE.md updated. Tests 556.
- Item 8 (shot hints for beginners) PARKED by the owner 2026-12-16. Prototype on branch `draft/shot-hints` (not main): first tap on a shot shows a dashed flight line plus one plain sentence, second tap plays it. Owner is not convinced; the "hint under the name" variant was rejected. Sound fix confirmed OK by the owner 2026-12-16.

## 2026-12-14 afternoon: iOS 1.0 submitted to App Review (no code change)
- The owner submitted iOS version 1.0 to App Review at about 13:40 (status Waiting for Review): **build 1** of workflow `ios-release-live-ads` (v0.204, live ads; this workflow has its own counter, separate from `ios-testflight` builds 2-4, which have test ads) plus the in-app purchase `portres_pro`, in one Draft Submission. Release is **manual**. Tested on an iPhone before submitting: consent form, a whole tournament (no hang before the first serve), purchase and restore, privacy options, camp, Collection, sound: all OK.
- **Build number caution:** the next live-ads build of version 1.0.0 must have a number above 1, or Apple rejects the duplicate. If Codemagic reports it, fix the numbering in `codemagic.yaml`.
- Android smoothness (item 14 of the post-test list) measured with the v0.205 FPS readout on a Motorola Edge 60: 60 FPS, worst frame 40-50 ms (one 100 ms), about 1 slow frame per second: fine, no render-scale change. **The FPS readout (`src/fpsMeter.ts`) still has to be removed before the 1.0 production build.**

## v0.205 (2026-12-14, owner: measure the Android smoothness before the 1.0 production build)
- **FPS readout, a TEMPORARY test aid. TAKE IT OUT BEFORE THE 1.0 PRODUCTION BUILD** (owner, 2026-12-14). `src/fpsMeter.ts`: a small text in the top-left corner, updated every second: `FPS`, `worst` frame in ms, `slow` (frames over 33 ms, the visible stutter), and a line with the version, renderer (WEBGL or CANVAS), canvas size and device pixel ratio. Counts the game's own frames (Phaser `postrender`). Shown only in builds made with `npm run build:app:testads` (VITE_TEST_ADS=1) and in debug mode (dev server or `?debug`); a production `npm run build:app` does not show it (checked: the overlay is absent in a build without the flag). Pure part `summarizeFrames` tested in `fpsMeter.test.ts`.
- **To remove:** delete `src/fpsMeter.ts`, `src/fpsMeter.test.ts` and the import and the `attachFpsMeter(game)` call in `src/main.ts`; `grep -rn fpsMeter src` must print nothing. Listed in `docs/RELEASE.md` and in the RC list of the project schedule.
- **How to use (owner):** `npm run build:app:testads` on the Android phone (Motorola Edge 60) and play a match, the camp and the menus; note `FPS`, `worst` and `slow` in a quiet menu and in a match, on Android and (TestFlight `ios-testflight`, test ads) on the iPhone, and send a screenshot. Then the plan of item 14 of the post-test list: if Android sits well under 60 FPS with high `slow`, try a lower render scale (`HD_SCALE`) on Android only, and `chrome://inspect` profiling.

## v0.204 (2026-12-11, owner's test of v0.195 on Android and v0.203 on iPhone)
- **Hang before the first serve (owner saw it on iPhone, tournament match, after the coin toss): FIXED.** Cause: Phaser reuses the MatchScene object, and `create()` did not reset `coastRunning`. When a match ends (or is left) while the last ball is still rolling, the coast tween dies with the scene and its `onComplete` never sets the flag back; in the next match `startServe` waits for that ball (`place()` every 80 ms) forever: players stand in their serve spots, no ball, no ring, no menu. Not iPhone-specific and already in v0.195 (the closed-test AAB has it too). Reproduced in Chrome by setting the flag before a restart; WebKitGTK and Chrome both serve normally otherwise. `create()` now also resets `coastTween`, `crowdFor`, `powerStyle`, `lastSaid`, `serveSpots`, `stance`, `hitHeight`, `lunge`, `ballH`. Candidate for build 2 of the closed test (`docs/RELEASE.md`: urgent fix on `main`).
- **TRAINING DONE card** (`MinigameScene.trainingDone`) ran into the navy bottom panel (card to y 400, panel from 392): now y 112-364 with a faint outline.
- **Collection type:** one face (Baloo 2) and four sizes (`TYPE` in `CollectionScene`: brand 18, section 13, label 11, caption 10); the set-bonus lines and the footer were Nunito. State is shown by colour only (navy label, grey inactive, orange active). Other screens still mix Baloo 2 and Nunito: same treatment possible.
- **Smoothness, iPhone v0.203 vs Android v0.195 (owner: iPhone much smoother):** nothing between v0.195 and v0.203 touches match rendering (sounds, ceremonies, camp, racket shape only), so the difference is the device / WebView, not the version. Measured in headless Chrome: match update ~1 ms per frame, ~0.5-1.5 texture uploads per frame (~0.02-0.05 MPix): light on the CPU side; the likely Android cost is GPU fill of the 720x1280 canvas (see v0.97 notes). Next step: an FPS readout on the phone (none in the game yet) and `chrome://inspect` profiling on the Android test phone; then try a lower render scale on Android only.


## v0.203 (2026-12-09, owner: the basic racket looked like a toy paddle on the store screenshots)
- The starter racket (`adaro_racket_1`, the free one) is now a **teardrop** (was round), and a hero with no racket item equipped gets a teardrop too (`applyLook` in `src/career/gear.ts`; the shape used to be picked from the colours, which is still how CPU players get theirs). Shapes are cosmetic only, no stat changes. Test adjusted in `gear.test.ts`.
- Store screenshots retaken (v0.203 look, teardrop racket, hero Dani level 14): `store/raw/` captures made with headless Chrome driving the dev server (seeded save: xp 34000, tips off), then `python3 store/compose.py` for both `play/` and `ios-6.9/`. compose.py needs Baloo 2 as a TTF at `/home/claude/brand/ttf/baloo-2-latin-800-normal.ttf` (convert `node_modules/@fontsource/baloo-2/files/baloo-2-latin-800-normal.woff` with fontTools). The smash shot (`r_special_7`) is a CPU smash with the caption line painted over; retake it with the hero winning if wanted.

## v0.202 (2026-12-09, tester feedback: the owner's wife got lost in the camp minigames)
- First visit to each minigame is a free TRAINING round: 2 rounds, no try used, no reward, allowed even with 0 tries (not while a tournament is on). Stored in `CampState.trained` (`markTrained`, `isTrained`, `needsTraining`, `canPlay` in `src/career/camp.ts`; old saves with a `best` count as trained; tested in `camp.test.ts`).
- The automatic 3-2-1 is replaced by a START panel (`startPanel` in `MinigameScene`): short description, START button and a HOW TO button that reopens the lesson card. After training, `trainingDone()` shows TRAIN AGAIN / BACK TO CAMP.
- Camp cards show "FIRST TIME: FREE TRAINING ROUND" and a TRAIN button until the game is trained.
- Checked headless (Playwright): camp, tip, START, 2 training rounds, end card. Not played on a phone yet.
- Owner declined the other camp proposals (3, 4, 5). To record as item 11 in `claude/portres-poprawki-po-tescie.md`.
- iOS follow-ups still open: second Codemagic workflow with live ads (`build:app`, not before consent is proven), 6.9" App Store screenshots (`store/compose.py`), Android UMP `debugGeography` test, Apple DSA "In Review".

## iOS setup (2026-12-07, branch `ios`, no game change: still v0.201)
- Owner decisions: iPhone only, portrait, iOS 15+, **no ATT prompt in 1.0** (UMP/GDPR only; revisit at the next update with real revenue data), test on a borrowed iPhone through TestFlight, build in the cloud on Codemagic. Details and the checklist: `docs/IOS.md`.
- Changed: `ios/App/App/Info.plist` (Google's 50 SKAdNetwork ids, `ITSAppUsesNonExemptEncryption` false, `arm64`, iPad orientations removed), `ios/App/App.xcodeproj/project.pbxproj` (iPhone only, version 1.0.0), `src/monetization.ts` (`REVENUECAT_KEYS.ios`, public `appl_...` key), `src/monetization.test.ts` (3 new tests on the iOS config), `codemagic.yaml` (workflow `ios-testflight`), `docs/IOS.md`. The app ids and units for iOS were already in place.
- Not done: the first Codemagic build (needs a start in the Codemagic panel, expect fixes to signing/Xcode), a second workflow with live ads for the store release, TestFlight test on the iPhone, App Store Connect listing (screenshots 6.9", App Privacy, age rating), a real PRO screenshot for the in-app purchase review. Merge the shared changes (`src/monetization.ts`) into `main` before the 1.0 release candidate. `docs/APP.md` still says iOS needs a Mac: it does not, see `docs/IOS.md`.
- Tests: `npm test` 556 passed, `npm run typecheck` clean (7.12).

## v0.201 (2026-12-07, owner's bug report): the run-out ball is taken out of the air, before it bounces outside
- Rule (FIP): a Por Tres has bounced once in the court and left over the side wall; the runner must take it out of the air. A bounce on the ground outside would be the second bounce and ends the point.
- Bug: `runOutPlan` scanned the whole coast path for a sample at hitting height (0.5 to 1.4 m) and took the first one he could reach in time, so a slower runner met the ball on its REBOUND after the bounce outside (he "saved" a ball that had bounced twice).
- Fix: the search is now `findRunOutContact` in `src/art/runOutContact.ts` (pure, tested in `runOutContact.test.ts`): only samples before the first `bounce` event of the coast count (`firstBounceT`); no contact before the bounce = no RUN OUT! button and the point stays won. `MatchScene.runOutPlan` just calls it (`RunOutPlan` type moved there too).
- Effect, measured on 720 real Por Tres flights (runner starting at the door, fresh, both sides, crosses and parallels; before the fix 100% had a run-out, 23% of those with the contact after the bounce): now speed 5 gets a run-out on about 60% of Por Tres, speed 6.5 on 80%, speed 8 on 90%. Speed already decides the chance of making the shot (`runOutChance`); now it also decides whether the ball can be reached at all.
- To tune if the run-out feels too rare for slow players: `RUN_OUT_MAX_STRETCH` (how much slower than life the ball may float, 2.3), the window `RUN_OUT_H_MIN` / `RUN_OUT_H_MAX` (0.5 / 1.4 m), or the runner's pace (`runOutPace`).
- Goes into the 1.0 production build (the closed-test AAB stays frozen). Not checked in a running match here: the owner to play the RUN OUT situation in Practice and a real match.

## v0.200 (2026-12-07, owner): new coin toss sound, two versions picked at random
- The old toss recording did not suit the owner. Now two short, own-synthesis versions (house style, `docs/SOUNDS.md`): `coin_toss_a` (a thumb flick and a metal coin ringing while it spins, 1.3 s, the ring flutters with the animation's Sine.easeInOut turn) and `coin_toss_b` (soft thump, rising air, a glass glitter in D major up to one bell, 1.6 s). The toss only: no landing sound (the synthesised `coinLand` is no longer played; `sfx('coinFlip')` is no longer used either, the old `coin_flip_01` file stays in the manifest, unused).
- Code: `playCoinToss()` and `loadCoinToss()` in `src/celebrationAudio.ts` (new `loadCues`/`loadOne`; the toss menu in `MatchScene.coinToss` preloads the two files, `flipCoinAnimation` plays one at random). Files in `public/assets/audio/celebration/`, made by the last section of `tools/make_celebration_sounds.py` (needs no soundfont; own random generator, so the files do not change when the sections above change). Proposal script with the same code: `tools/proposals/make_coin_toss_proposals.py` (untracked folder).
- To check by ear on the phone: level of the two versions against the match sounds and the crowd (volume via `playCue`, default 0.9 x file).
- Goes into the 1.0 production build (the closed-test AAB stays frozen).

## v0.199 (2026-12-04, owner accepted the prototype and the new sounds): title ceremonies in the game
- A won tournament from PT Rise up plays `CeremonyScene` instead of the champion cutscene: Rise-Gold (cup, newspaper, headband), Platinum-Premier (night, fireworks, Sky Salute), Grand Slam (4 pictures, champion's kit), Season Finals (6 pictures, real career numbers, Hall of Fame, golden kit). Full show for the first title that unlocks a reward, short for repeats; CUTSCENES setting: SHORT = short show, OFF = none (rewards are still granted). SKIP ends it. Club and Regional unchanged.
- **Rewards** (looks only, never sold): `src/career/honours.ts`. Unlocks follow from the golden cups, so old saves have them; the choice is `profile.honours`, put on automatically with the first unlock. New screen TROPHIES > TITLE REWARDS (`RewardsScene`). Sky Salute plays in matches (games and match); the crown floats over the hero in the main menu.
- **Sounds:** `public/assets/audio/celebration/`, `src/celebrationAudio.ts`, house style in `docs/SOUNDS.md` (and the rule in CLAUDE.md).
- `proto/celebrations.html` now shows the game's own scene with example data.
- Not done: SHARE button (needs the Capacitor share plugin and a native rebuild). Small fix on the way: the title-prize row on the result screen no longer runs off the screen for big prizes.
- Checked: unit tests, EN/ES screenshots, one end-to-end Grand Slam final in the browser. To check on the phone: sound volume, the whole flow on a real title.
- Goes into the 1.0 production build (the closed-test AAB stays frozen).
- Owner (4.12): title rewards stay looks only, no bonuses of any kind.
- Owner (4.12): NO new AAB during the closed test; v0.196-v0.199 go into the 1.0 production build. The title SHARE button is planned for 1.1 (with wardrobe, cosmetic shop, Starter Pack).

## v0.198 (2026-12-04, owner approved): upper divisions made easier after v0.197
- Opponent ratings in `divisions.json`: rise 5.1->4.9, bronze 5.8->5.5, silver 6.4->6.1, gold 7.0->6.7, platinum 7.8->7.3, p2 8.4->7.9, p1 9.0->8.5, major 9.6->9.1, finals 10.0->9.6. Club and regional unchanged. This closes the OPEN point below.
- Match win % on the engine with a full set (`GEAR=1 ... career 2000`): 68 / 70 / 74 / 78 / 70 / 78 / 64 / 63 / 64 / 62 / 50 (club to finals), close to the values before v0.197 except finals (58 before).
- To check on the phone: the feel of Platinum and above.

## v0.197 (2026-12-04, owner): longer progression, heroes have to specialise
- Why: skill points ran out of room: at level 30 every hero had 20 in all seven attributes, and levels came at a steady pace (about 4-5 tournaments each).
- **Skill points:** 4 at the start, then **2 per level** (was 3): 62 at level 30 of the 84 needed for 20 everywhere.
- **XP curve:** unchanged up to level 10; from there every step also grows by 8% per level (`xpLateFrom`, `xpLateGrowth` in `levels.json`). Level 30: 164k XP (was 94k). Rough pace model: about 217 tournaments to level 30 for a slightly-better-than-CPU player (was 121).
- **Gear:** adds at most **+4** to an attribute (`gearMax`), on top of the skill points; the old rule (up to level cap + 4, `gearCap`) is gone. HERO footnote and tutorial texts (EN/ES) updated.
- Old saves: points are trimmed evenly to the new budget; the level can drop above level 10 because of the new curve.
- **Division difficulty on the match engine** (`GEAR=1 npx vite-node scripts/simBalance.ts career 2000`, CPU vs CPU, balanced hero, full set), match win % before -> after: club 68->68, regional 73->70, rise 76->66, bronze 80->66, silver 70->56, gold 81->68, platinum 67->45, p2 64->44, p1 64->46, major 66->48, finals 58->44. Without gear from platinum up: 19-31% (was 48-60%).
- **OPEN (owner to decide):** lower the ratings in `divisions.json`: rise 4.9, bronze 5.5, silver 6.1, gold 6.7, platinum 7.3, p2 7.9, p1 8.5, major 9.1, finals 9.6. Measured with gear: 68 / 70 / 74 / 78 / 70 / 78 / 64 / 63 / 64 / 62 / 50 %. NOT applied.
- `scripts/simEconomy.ts` moved to the 1-20 scale (it still counted the old one).

## 2026-12-04 (owner): Spanish shot names stay Spanish, Bajada shortened
- The owner first asked for identical shot names in every language, then reverted that (commit `355eded` is reverted): in Spanish the names stay Cristal duro, Cristal con efecto, Al rival, Saque a la T, Globo, Volea, Bloqueo, Golpe plano, Resto plano, Víbora. Change: "Bajada High Speed" = **Bajada alta** and "Bajada Low Speed" = **Bajada baja** (not "alta/baja velocidad"), also the two-line versions. English unchanged. The owner mentioned a second remark; it is not known yet.

## v0.196 (2026-12-04): fixes from the post-test list (project doc `claude/portres-poprawki-po-tescie.md`; the closed-test AAB `v0.195-closed-test-1` stays frozen, these are on `main` for the 1.0 build)
- **Serve side (#1):** every game now starts from the server's RIGHT, cross to the receiver's left, and alternates every point. Root cause: the side came from `points[0] + points[1]`, which stays at 6 from 40-40 on, so deuce / advantage points never alternated; and the old rule started on the left. New `pointsInGame(score)` in `src/game/scoring.ts` counts deuce (6 + 2 per extra deuce) and advantage (+1); `serveLane` (src/game/court.ts) is right-first. Used by MatchScene and the 3D proto rally. Tests in scoring / court / point tests.
- **Camp result (#2):** `campCoins(stars, double)` in src/career/camp.ts; the result screen shows `+N` coins before the ad, after the ad the amount counts up N -> 2N with a pop and "COINS x2!". Tournament result: the "+N COINS" after the x2 ad pops too.
- **New-item stars (#3):** the Gear screen already had them (row, brand tab, slot; a tap on the model marks it seen). Added to the Collection: a pulsing star on each new model (owned, wearable, not looked at), a tap marks it seen; a star on the brand arrows when another brand has something new.
- **Quit question, Android only (#4):** `askToQuit(game)` in src/native.ts: the back button / back gesture asks "CLOSE THE GAME?" on every screen (also in a match; the scene is paused meanwhile), only YES calls `App.exitApp()`. A small quiet cross in the title bar of the main screen (TitleScene) does the same. iOS: neither (the functions return early when the platform is not Android). `ConfirmScene` got an optional `onYes`. Needs a rebuilt native app: not testable in a browser.
- Fix-list #5 (sound volume) was REMOVED by the owner on 4.12.2026 ("not now"); nothing open on the post-test list.
- Next build for Google Play: raise `versionCode` (2), `versionName` 1.0.0 at the RC, new tag; live ads (`build:app`) only after the AdMob message is checked (published 4.12).

## 2026-12-04: closed test running, ASO texts, consent check
- Closed test is live (3.12), testers added 4.12. No game code changed; the closed-test build `v0.195-closed-test-1` stays frozen. Fixes wait in the project doc `claude/portres-poprawki-po-tescie.md`.
- Store texts reworked for search (project doc `claude/portres-aso.md`): short description now says "game", Play "Offline" tag and "offline" / "sin conexión" keywords removed (rewards need an ad, so a connection), Apple keywords no longer repeat words already in the name/subtitle, "Single player. English and Spanish." line added. New `store/listing-pl.md` (the game UI is still English and Spanish only). `python3 store/check.py` passes.
- Consent: `src/adsNative.ts` already asks with Google's UMP form before the SDK starts and Settings has PRIVACY OPTIONS. Still to do by the owner: publish the GDPR message in AdMob (Privacy & messaging) before the live-ads build. iOS later needs the ATT prompt decision (not in the code yet).

## 2026-12-02 (evening): closed-test build made, release workflow
- The owner built and signed the AAB from `7ec5812` (v0.195, test ads), created the app and the closed-test track in Play Console and filled all 12 dashboard tasks. Release draft saved, NOT sent for review; testers are added on 4.12. Rules for tags and branches: `docs/RELEASE.md`. Project doc: `claude/portres-play-console-stan.md`.

## v0.195: pre-build UI review for the closed test (owner, 2.12)
- Screens checked in EN and ES at 360x640 and in 13 window sizes (phones 320x568..430x932, 360x800, a fold, tablets 600x960..1024x1366, landscape 1024x768 / 1280x800): the 360x640 layout is scaled to fit (FIT), so only the letterbox differs; no overlaps. Tablets: the game is a centred portrait column with dark / light side bars (page colour per scene).
- Fixed (Spanish): tip title overflowing the card (now shrinks to fit), entry-fee number overlapping the label on the Map, untranslated "N DAYS LEFT" (Weekly), entry reasons on the Calendar ("needs level 6" etc.), set-bonus lines and brand tags in the Collection.
- Windows: `build:app` and `build:app:testads` now work in cmd / PowerShell too (`cross-env` for the variable, a Node one-liner instead of `rm -rf`); the owner hit this on his first build.
- `build:app` now also removes `dist/proto` and `dist/sounds.html` (dev pages) from the app. Practice stays in the main menu (owner decision 2.12); `SHOW_FREE_PRACTICE` stays false (it is only the hidden tuning tool).

## v0.194: serve in three strengths and a full volley (owner, 2.12: "serve and volley are still the old sounds")
- `tools/make_serve_volley.py` (from the odbicie1..3 recordings, helpers from make_hall_hits.py). The old `serve_01/02` and `volley_01/02` are
  removed from the game (git history has them; `ui_select_*` were made from them earlier and stay).
- Serve: by the serve speed (p = speed / 30): p >= 0.8 `serve_hard_01/02` (Hard glass, At opponent: heavy, long, low body), p < 0.66
  `serve_soft_01/02` (T-serve: darker, a little lower), otherwise `hit_serve` = `serve_mid_01/02` (Spin glass). Volume 0.6 + 0.4 p, never quiet.
- Volley and block (`hit_volley`): `volley_full_01/02/03` (higher pitch, short, tight, loud, with presence) + `hall_mid_01`; volume 0.6 + 0.4 p,
  so even the block is not quiet. `hit_volley` removed from `HARD_HITS` / `SOFT_HITS` (it has its own pool now).
- Not checked by ear in the game here; levels are in `impactSound` (src/audio.ts) and the offsets in the script.

## v0.193: owner's hall hit recordings (odbicie1..3, 2.12) for strength and technique
- Sources `tools/sounds_src/owner_2026-12-02_odbicie{1,2,3}.mp3`, script `tools/make_hall_hits.py`: the hit is found (loudest sample), the
  room noise removed (spectral subtraction, noise profile = the part before the hit), loudness of the first 60 ms set to the median of
  the old hits (+ an offset per character). Measured: the recordings carry MORE hall echo than the old hits (tail 60-300 ms is 3-8 dB
  under the hit, old ones 8-14 dB), so NO reverb was added.
- `hall_mid_01` (odbicie2) joins hit_flat, hit_volley, hit_bandeja, hit_bajada; `hall_mid_02` (odbicie3, a softer hit with a smooth tail)
  joins hit_volley, hit_dejada, hit_lob. New pools `hit_hard` (hall_hard_01 heavy + presence, hall_hard_02 brighter and harder) and
  `hit_soft` (hall_soft_01, hall_soft_02: darker, shorter, quieter): `impactSound` uses them in 50% of the hits when p >= 0.8 for
  flat / volley / bajada / vibora / smash (`HARD_HITS`) or p <= 0.4 for dejada / lob / bandeja / volley / bajada / flat (`SOFT_HITS`).
  Serve and Por Tres / Cuatro unchanged. Not checked by ear in the game here.
- Fence: `fence1.mp3` (owner, 2.12) cleaned in `tools/make_fence_clean.py`, the owner listened and decided NOT to add it. The v0.187 fence stays.

## v0.192: black studio board, crowd sounds in one piece (owner, 2.12)
- **Studio board:** the bars above and below the picture (tall screens, and under the status / navigation bars of the app) were the navy of the page. `StudioScene` now sets the page colour to black (`src/pageColor.ts`, also the `theme-color` meta) and puts it back on shutdown.
- **Crowd reaction timing:** `pointCrowd(winner, hits)` is scheduled in the flight code (`MatchScene`, after the impact events) at the deciding event + `CROWD_REACTION_MS` (140 ms): the first `bounce` of a winner / ace (the ball lands where nobody reaches it), the first event of an error (e.g. the net). Out errors into the glass / fence have no event in the flight (the hit is in the roll-out): the fallback in `afterStep` now fires 140 ms after the end of the flight instead of `min(coast, 600)` ms. `crowdFor` stops the fallback from doubling the reaction. Measured in a simulated match: 130-170 ms after the deciding bounce / net / wall hit (was up to 600 ms after the flight, so it sounded like "after the ball stopped").
- **No more second applause:** (1) every crowd clip now swells from silence (S-curve `attack`, 0.25-0.5 s; `playSample(..., attack, offset)`); they were cut out of the middle of recordings and started loud. (2) The applause after an "ooh" joins it: it starts 0.4 s into the clip, swells over 0.5 s, the "ooh" dies away over 1.5 s (one reaction, no restart). (3) The GAME! cut-in (`pointGame`) and the VS cut-in (`pointCrowd`) no longer start their own applause when the match crowd reacted in the last 8 s (`lastCrowdAt`): that was the second burst from the beginning after a game point. (4) A stray clap in the "ooh" recording (2.68 s, 3x louder than the crowd) is dipped: it sounded like a new reaction.
- **"Ooh" in three strengths** (`tools/make_crowd_v192.py`, from the owner's `crowd2_surprised`; each swells from silence and has its own fade-out): `crowd_ooh_soft_01/02` (quiet, short, darker; a special shot that stays in play or fails), `crowd_ooh_01/02` (the usual), `crowd_ooh_big_01/02` (two layers, bigger; a special shot that wins the point). One file is chosen at random per use (`crowdOoh`). Manifest updated.
- Idea, not done: also use the soft "ooh" after the hero's ordinary errors (now only after special shots / Por Tres / Por Cuatro).

## 2026-12-01: store name decided, docs only (owner, 1.12)
- App Store title: **PorTres: Padel Career** ("PorTres" alone is taken in the App Store, Apple refused it). Google Play uses the same title.
- The short name under the icon stays "PorTres" (`capacitor.config.ts`, Android `strings.xml`, iOS `Info.plist`). No code or version change.
- `docs/NAMING.md` updated with the store check. Apple developer account created, paid (99 USD) and confirmed 1.12; App Store Connect app entry is next (bundle ID `studio.davj.portres`).
- Store accounts, status 1.12 (owner): Apple app entry "PorTres: Padel Career" created, agreements done. Google Play: identity verification passed, trader status (EU DSA) declared, Android device and contact phone number verified. Public developer name in Google Play is currently "PorTres Games" (can differ from the legal name and can be changed in Account details > About you; Google also shows the legal name, country and developer email).
- Still to do (owner): app entry in Play Console, testers list (15-20) by 6.12, first Android build 4.12, iOS build method. Schedule: `claude/portres-harmonogram.md` in the project docs.
- Decision 1.12 (owner): the Google Play developer name stays "PorTres Games".

## v0.191: the v3 "giant steps" sound belongs to the special-shot cut-in, not to the Powerful Smash (owner, 30.11)
- Misunderstanding in v0.190: "Powerful Smash: the screen" meant the yellow / red cut-in band with the special's name. `special_01`
  is now the v3 sound (bang at ~0.98 s, inside the 1.25 s cut-in); the Powerful Smash shot is back on its earlier recordings
  (`power_smash_01/02`, restored from git). The v0.189 `proposal_special` is no longer used.
- Net (tape) stays synthesised: owner marked it done. The sound list is complete.

## v0.190: new Powerful Smash sound (owner chose v3 of three proposals, 30.11)
- `power_smash_01` = `tools/make_power_smash.py` v3: three heavy "giant steps" getting closer, a whoosh, the bang at ~0.98 s (owner's
  power shot + deep boom + smash an octave down + hard glass), an earthquake shudder and the crowd's "ooh". `power_smash_02` removed.
- Played by `powerSmashFx` at the hit as before (owner: no timing change, so the bang comes ~1 s after the hit animation);
  `playJingle` at 0.85, flight glass quiet for 2.2 s. Not checked by ear in the game here.

## v0.189: jingles chosen by the owner (30.11), no square waves left in win / lose / point / special / tournament / retire
- Made in `tools/make_ui_jingles.py` (mallet and bell partials, warm pad, noise swells, the game's own smash / floor / crowd recordings,
  hall reverb; proposals go to `tools/proposals/`, git-ignored). Owner listened and approved each one, some after a second round.
- Files: `jingle_win_01` (arpeggio into a bell chord, applause and an "ooh" under it), `jingle_lose_01` (three falling notes, polite
  applause), `jingle_point_01` (two warm notes), `special_01` (whoosh into a deep smash hit with a shimmer; replaces the old cut-in),
  `tour_intro_01` (crowd only: applause and cheering swell up), `retire_01` (a muffled hit, two low notes, polite thank-you applause).
- `playJingle` plays them at their own pitch (no random rate). `sfx('win' | 'lose' | 'retire' | 'tourIntro')` have no synth fallback.
- Where: win/lose as before (match end, camp end, cut-ins); `retire` at the end of a retired match (instead of lose); `tourIntro` in the
  cut-ins tourStart:city and tourStart:broadcast (was the coinLand chime). `point` = the jingle alone (single daily / weekly task,
  common duplicate in a pack); `pointCrowd` = the jingle + a short, quiet clap (camp minigames incl. GO!, the VS cut-in);
  `pointGame` = the jingle + louder applause (GAME! cut-ins). Not checked by ear in the game here.

## v0.188: the rulo's fence rattle is heard (owner, 30.11: "why no fence sound on a rulo?")
- The rulo did play `impactSound('mesh')`, but the ball reaches the mesh at only 2.5-5 m/s (topspin, after the bounce; measured with
  `speedAt`), so p = v/24 ~ 0.2 gave the short, quiet soft rattle. Now the mesh hit of a rulo plays at least `RULO_MESH_POWER` = 0.75
  (`impactFx(e, path, meshMin)`), i.e. the hard rattle. Other fence hits still follow the ball speed.
- Crowd on showy shots (owner: Venom and Corner Lock got no reaction; only shots whose base is smash_x3/x4 had the "ooh"): every
  special shot and every Por Tres / Por Cuatro (incl. Sky Rocket, Powerful Smash) now calls `crowdOoh` from MatchScene at the hit:
  `full` when that hit wins the point at once (then `crowdSound('showy')` = strong applause, 0.8, faded after 2.4 s, and the stands
  cheer like after a game), `light` when the ball stays in play (quiet, 0.7 s, faded). audio.ts no longer starts the ooh by itself.

## v0.187: fence (mesh) from the owner's recording, three strengths (owner, 30.11)
- Source `tools/sounds_src/owner_2026-11-30_crate.mp3` (very quiet, peak -32 dBFS), script `tools/make_mesh_v187.py`: boosted
  ~30 dB and compressed, cut into `mesh_soft` (0.4 s, darker), `mesh` (0.8 s), `mesh_hard` (full rattle, harder attack, saturated).
- `impactSound('mesh', p)`: p < 0.3 soft, p >= 0.65 hard (1.05x), else medium; the volume also follows p inside each band.
  Replaces the owner's earlier mesh clip. Not checked by ear here.

## v0.186: crowd timing (owner, 30.11)
- The applause and the cheering stands now start when the point is decided (`pointCrowd`, called from `afterStep` after
  `max(120, min(coastMs, 600))` ms, while the ball still rolls), not in `endPoint` after the pause. The moment (point / rally / game /
  match) is worked out ahead with `awardPoint` on a copy of the score; endPoint still changes the score.
- (v0.192: now a joined swell, see above) A running crowd "ooh" (Por Tres / Por Cuatro / Powerful Smash) fades out over 0.6 s as the applause starts, so there is no gap
  followed by a loud restart (owner heard a ~0.5 s pause after a Powerful Smash winner).

## v0.185: coin toss in the hall (owner, 30.11)
- `coin_flip_01` rebuilt from the owner's file "Coin Toss Flip - Sounds Effect" (backgroundsoundeffect; source
  `tools/sounds_src/owner_2026-11-30_coin_toss.mp3`, script `tools/make_coin_hall.py`): the flick ping at 0, its ring through the flight,
  the landing and a short clatter at 1.5 s (where the coin lands in MatchScene), all with a sports-hall reverb, top softened.
  Replaces Freesound 677853. The synthesised `coinLand` stays quiet (the recording includes the landing). Not checked by ear here.

## v0.184: owner's crowd, power-shot and glass recordings (owner, 30.11)
- Four files from the owner (sources `tools/sounds_src/owner_2026-11-30_*.mp3`, script `tools/make_owner_sounds_v184.py`).
  Licence: the owner's own files (supplied in chat), see docs/ASSETS.md.
- Crowd applause (`crowd_game`, replaces the Freesound auditorium clips `crowd_point` / `crowd_match`, deleted): one recording, volume
  and fade-out per moment in `CROWD` (audio.ts): point quiet, faded after 0.6 s; long rally a bit more; game louder, faded after 1.9 s;
  match the whole clip at full volume. No separate set moment exists (matches are one set).
- Crowd "ooh" (`crowd_ooh`): 0.25 s after a Por Tres / Por Cuatro hit and after a Powerful Smash, quiet, faded out, at most every 4 s.
- Por Tres / Por Cuatro (`smash_x3`, `smash_x4`): new `HitKind` `hit_power` = the owner's power-shot recording (falls back on `hit_smash`).
  The Powerful Smash (x4 off a rebound or the net) keeps its own `power_smash` recording for now.
- Glass in three strengths (`impactSound('glass', p)`): p < 0.35 `glass_soft` (short, darker), middle `glass` (gated recording),
  p >= 0.7 `glass_hard` (longer ring, more body, slight saturation, 1.1x louder). Replaces the owner's earlier glass clip.
- Not checked by ear here: owner to listen at `/sounds.html` and in a match; volumes are in `CROWD` and `crowdOoh`.

## v0.183: reward sound = a fast, hard ball hit (owner, 30.11)
- New `sfx('reward')`: the smash recording at 1.12x rate (snappier, brighter than in a match) plus a quiet floor bounce 160 ms later.
  Silent until the files have loaded, never the square-wave notes.
- Used for: gear pack reveal of a non-common or new item (common duplicates keep the "puk-puk"), daily login CLAIM, daily
  all-3-tasks bonus, weekly bonus CLAIM. Single daily task claims keep `sfx('point')`.
- Owner's new replacement items (30.11) are in docs/SOUNDS.md "ZAMIANA DŹWIĘKÓW": special-shot cut-in (now a dull glass), tournament
  intro chime, tournament RETIRE (3 notes). Still synthesised: `win`, `lose`.

## v0.182: live AdMob ids (owner created the AdMob account, 30.11)
- `ADMOB_LIVE` filled in (publisher `pub-3861747062379806`, Android + iOS, Rewarded + Interstitial); app ids in AndroidManifest.xml
  and Info.plist. A test checks the format and that the native app ids match. Builds now request live ads.
- `npm run build:app:testads` (VITE_TEST_ADS=1) forces Google's test units: use it for the owner's own phone builds.
- `public/app-ads.txt` + `site/Dockerfile` copy. Owner: Redeploy the site in Coolify.
- Still owner: payments profile / account approval, phones as AdMob test devices (iPhone id from the logs at the first iOS build),
  GDPR message in Privacy & messaging (EN + ES), linking the apps to the store listings once they exist.

## v0.181: no square-wave beeps left on buttons, countdown, camp points, speech (owner, 29.11)
- `sfx('select')` never falls back to the beep (silent until `ui_select` has loaded); all sample files now load in parallel,
  the UI tap first (it used to wait behind the crowd recordings, so early taps beeped, e.g. SURE? in a match).
- `sfx('point')` = two warm taps (second at 1.33x rate, 90 ms later): camp scoring, GO! of the camp countdown, cut-in points.
  Interim until a real point jingle is recorded. `sfx('type')` = the tap at 5% gain, 1.3x rate. Camp glass hit = `impactSound('glass')`.
- `playSample` got `rate` and `delay`. Still synthesised: `win`, `lose`, coin landing fallback, net, racket fallback (docs/SOUNDS.md).


## v0.180: warm UI tap, serve bounce, recorded camp hits (owner, 29.11: everything synthetic must go)
- Buttons and screen changes (`sfx('select')`): two recorded "puk" taps (`ui_select_01/02`, first 90 ms of a soft hit, low-passed at
  1.1 kHz, gated; `tools/make_ui_click.py`). The square-wave beep only plays until the files have loaded.
- Serve: the ball dropping before the hit plays a soft floor bounce (`impactSound('floor', 0.22)`) instead of a low beep.
- `sfx('hit')` (camp drills, run-out) plays the flat-shot recording.
- Owner's replacement list (crowd sounds like a concert, power smash, glass, mesh, coin flip, net, point/win/lose jingles, speech tick):
  **docs/SOUNDS.md, section "ZAMIANA DŹWIĘKÓW"**. They need new recordings.


## v0.179: new shot sounds from "Paddle SFX. Indoors reverb" (owner, 29.11)
- Every shot kind (flat, smash, serve, vibora, bandeja, bajada, lob, volley, dejada) now plays cuts from the YouTube video
  m0jBiL0jfMA; the ball also has real floor bounces (4 low thuds, at 0.6 volume so they never cover a shot).
  **Licence: the owner says "free to use in commercial projects" and checked it himself; not verified here.** Recorded in docs/ASSETS.md.
- Shots sorted by measured loudness, brightness and tail: loudest = smash, strong clean = flat, strong isolated = serve,
  brightest = vibora, medium bright = bandeja, round = lob, short medium-soft = volley, softest = dejada.
- Script `tools/make_paddle_sfx_sounds.py` (keeps the hall reverb of the recording, gates each tail). Power smash, glass, mesh and
  the special cut-in are still the owner's recordings; net stays synthesised.
- Owner to check by ear at `/sounds.html` and in a match; a clip in the wrong group moves in `manifest.json`.


## v0.178: social media icons in Settings (owner, 29.11)
- A row of four brand icons at the bottom of Settings (Instagram, TikTok, YouTube, X), under a small "FOLLOW PORTRES" label
  (ES "SIGUE A PORTRES"; the label is hidden in debug mode, where the extra rows leave no room). A tap opens the profile with `openUrl`
  (in-app browser in the app, a new tab on the web). Links in `SOCIAL_LINKS` (SettingsScene), same as the landing page.
- Tiles: `public/assets/social/*.png` (128 px, loaded by BootScene from `ASSETS`), built from `design/social/*.svg` with rsvg-convert.
  Glyphs from Simple Icons 16.39 (CC0), official brand shapes and colours; brand logos used only to link to our own profiles
  (allowed by their brand guidelines, not game content, so the "original content only" rule is not touched).
- Checked in 360x640 screenshots (player mode and debug mode); typecheck clean, tests 537 pass.

## v0.177: one forced ad after a tournament (owner, 29.11: from v1.0, mild limits)
- Full-screen AdMob interstitial when the player leaves the tournament summary, only if one is already loaded (never a wait).
  Limits (`INTERSTITIAL` in `src/monetization.ts`, tested): from the 3rd finished tournament, at most every 2nd tournament, 15 min apart,
  not within 3 min of a rewarded ad, never for Pro, never in a match or between rounds. Counters: `adPacing` in the save.
- Code: `adUnit()` + Google test interstitial ids, `InterstitialAd` in `ads.ts`, preload/show in `adsNative.ts`, `noteTournamentEnd` /
  `leaveWithAd` in `adFlow.ts`, ResultScene routes its tournament-end buttons through it.
- PorTres Pro is now "no ads, every reward" (ProScene texts, ES). Privacy policy (html + md) mentions the occasional ad after a tournament.
- Owner: also create an **Interstitial** ad unit per app in AdMob (docs/MONETIZATION.md).

## v0.176: rewarded ads (AdMob) and PorTres Pro (RevenueCat)
- Model: free game, rewarded ads only, one-time purchase **PorTres Pro** (every ad reward without the ad). All details,
  the owner's checklist and the store form answers: **docs/MONETIZATION.md**.
- New: `src/monetization.ts` (ids, keys, products; tested), `src/adsNative.ts` (AdMob + Google UMP consent), `src/purchases.ts`
  (RevenueCat), `src/adFlow.ts` (button flow), `src/scenes/ProScene.ts`. `src/ads.ts` now gives Pro players the reward at once.
- Placements: camp +1 try and x2 coins (existed, now real ads), new "x2" on the match coins in the tournament summary.
- Settings: PORTRES PRO row; AD CONSENT next to PRIVACY POLICY where UMP requires it (app only). Debug mode drops the reset note (room).
- Save: `purchases` (kept by RESET SAVE). Native: AdMob app id (Google TEST id) in AndroidManifest and Info.plist, SKAdNetwork id;
  `npm run build:app` synced both plugins (Package.swift, gradle).
- **Test ads until the owner has an AdMob account**; purchases off until the RevenueCat keys are set (PRO screen says COMING SOON).
- Privacy policy (html + both md) and store listings updated for AdMob and RevenueCat; target audience 13+.
- Tests 532 pass, typecheck clean; Settings, Pro and Result screens checked in 360x640 screenshots. Not built natively here.

## 2026-11-29: Terms of Service page, privacy note on PorTres HQ
- New **`public/terms.html`** (served at `https://portresgame.com/terms.html`, copied by `site/Dockerfile`): short terms for the game,
  the website and PorTres HQ. Needed as the Terms of Service URL for the TikTok developer app (HQ's TikTok collector).
- Privacy policy (html + both store md files): new section "Our social media accounts" about PorTres HQ (stats of our own accounts,
  public usernames and text of comments under our posts, kept on our EU server, never shared, removal on request).
- `.dockerignore` must list every file the site Dockerfile copies (the first site deploy with terms.html failed because it was missing).
- Landing footer and the privacy page link the terms (`terms` i18n key: en/pl/es).
- Needs a **Redeploy of the site** in Coolify after the push.

## v0.171: website on portresgame.com (own server)
- The owner bought **portresgame.com** (Cloudflare) and runs a Contabo VPS (Germany) with **Coolify**; Cloudflare proxies the domain
  (SSL Full strict). Server notes live in the owner's project doc `claude/portres-serwer.md`, not in the repo.
- **`site/`**: `Dockerfile` (nginx) + `nginx.conf` serve `public/landing/` as the site root and `public/privacy.html` at `/privacy.html`.
  The files stay in `public/` so GitHub Pages still publishes them under `/landing/`. `.dockerignore` keeps the Docker context to
  those files. nginx keeps no access log (the privacy policy says so). Checked locally with nginx: pages, media and 404 work.
  Coolify setup: build pack "Dockerfile", base directory `/`, Dockerfile `/site/Dockerfile`, port 80, domains
  `https://portresgame.com,https://www.portresgame.com`.
- **Privacy policy** (html + both store md files): the Network section now describes the website (Contabo server in the EU, Cloudflare,
  legitimate interest, no visit log, no own cookies, a possible Cloudflare security cookie); the GitHub Pages paragraph stays for the web game.
- **Privacy URL is now `https://portresgame.com/privacy.html`** (Settings button `PRIVACY_URL`, store listings, store README).
- Landing: the "Play the web version" link is **removed** (owner, 28.11: the test build must not be offered on the site); the privacy
  link stays `../privacy.html`, which works both at the domain root and under `/landing/`.
- Privacy policy: contact `portresgame@gmail.com` and website `https://portresgame.com` filled in (html, both md files); only the
  effective date is still a placeholder. Store listings: contact email filled in, Support URL `https://portresgame.com`.
- Email signup ("Get notified at launch") **removed** from the landing page (owner, 28.11: not needed, no mail service will be set up); contact is the mailto link only.
- Landing (owner, 2.12): the sentence "Plays offline, no ads, no accounts." (EN/PL/ES) and the press-kit download (button, `presskit` text and `portres-press-kit.zip`) are **removed**; the "Press and contact" section keeps the mailto and the four social links.
- **Live** at https://portresgame.com since 2026-11-28 (Coolify app from this repo, Ports Exposes 80; the first try gave Bad Gateway
  because Coolify's default port was 3000). Updates are manual for now: press Redeploy in Coolify after pushing (no webhook yet).
- Favicons: the landing (`../icons/...`) and `privacy.html` (`icons/...`) link `public/icons/` (16, 32, apple-touch); the Dockerfile copies
  `public/icons/` to `/icons/` on the site.
- 2026-11-28 evening: the site gave 502 because the Coolify app had Ports Exposes 3000 again, and the owner could not reach that field
  in Coolify on his phone. nginx now **listens on 80 and 3000**, so the site works with either setting (Redeploy needed after the push).
  The admin panel tool for social media (PorTres HQ) lives in its own repo `dawjaz/portres-hq` on `hq.portresgame.com`.

## v0.175: coin toss, crowd and special cut-in recordings
- `sfx('coinFlip')` plays `coin_flip` (Freesound 677853, CC0, made louder with a soft limiter); the synthesised landing stays quiet 3 s after it.
- `crowdSound(moment)` replaces `sfx('point')` after a point: `crowd_point` (Freesound 859009, CC0, hall reverb, ~3.6 s with fade; quieter after a plain point, full after a game), `crowd_match` at the end of the match (the same applause layered four times, ~6 s).
- `specialSound()` replaces the jingle of the special cut-in (gold band): `special_01`, the owner's smash reversed-reverb swell into the hit.
- All fall back on the old synthesised sounds when a file is missing. Licences in docs/ASSETS.md.

## v0.174: the owner's own hit sounds
Two phone recordings from the owner (his own, WhatsApp 16 kHz) cut into single hits, labelled by the owner: flat a00/a01/a06, vibora b01/a02, bajada a02, dejada a03, smash b06/a06, bandeja b02, lob b03, volley b04, mesh a10 (lengthened, steady fade), glass b07 (longer echo), Powerful Smash = a 8.3-9.5 s (Por Tres: hit, glass, out) and a08. Every sound got a short echo tail.
- Code: `hitKind(shotId, isServe, speed)` in `src/sfxKind.ts` (one kind per shot, tested); `src/audio.ts` falls back hit_* -> racket_* -> synth; `powerSmashSound` plays the recording and keeps the separate glass quiet 1.4 s; MatchScene skips the normal racket sound on a Powerful Smash.
- Old Freesound #345759 cuts (licence never confirmed) removed, `tools/cut_sounds.py` deleted. Floor and net bounces are synthesised again (no recording yet). Serve uses a01 and b04 (no dedicated recording).
- Limits: WhatsApp voice audio (no highs above 8 kHz) and talk in the background; each hit is gated after its peak. Better: original recorder files sent as documents.

## v0.173: HERO screen on one grid
MALE/FEMALE pills (72x20) now line up with the name and XP bar (x 100..250); TROPHIES / RANKS / ACHIEVEMENTS, LEFT / RIGHT and RESET / SPECIAL / GEAR share three columns (centres 64, 180, 296, 108 px wide, 10 px margins; before, ACHIEVEMENTS touched the right edge). Side switch `makeSideSwitch(..., 108, 24)`.

## v0.172: drawn pictures instead of letters (owner request 28.11)
Goal: as few words and signs as possible, drawn padel pictures instead. Three versions per element were shown, the owner picked one each.
- New `src/art/uiArt.ts` (pure Graphics drawing): `drawBall`, `drawBallTube` (pack; `lid` = rarity colour), `drawSparkle`, `drawStar`/`drawStarRow`, `drawMedal` (done / today / future / pack), `drawBallArrow`, `drawTileIcon` (racket, trophy, cog).
- `src/theme.ts`: `makeArrowButton` (ball with chevron, replaces the "<" and ">" letter buttons in Achievements, Collection, Cups, Partner, Shop) and `makeIconTile` (blue court tile with drawn icon and short caption).
- PackScene: face-down card = a tube of balls lying down with sparkles (same for every card, rarity stays hidden); "TAP TO REVEAL" replaced by a bouncing ball. ShopScene: a tube in each pack card, cap colour by tier (`TUBE_TINT`).
- DailyScene: seven medals on a path (done = ball with tick, today = gold with dashed ring, later = white, pack day = purple), coins as numbers; "DAY n" and "OK" words gone (keys left in `es.ts`, harmless).
- Camp: `starText` removed; stars drawn (CampScene rows, CampResultScene big stars and the star thresholds). The info lines in CampScene still contain the character "★" (translated keys), left on purpose.
- TitleScene: Practice / Collection / Settings are court tiles (112x38 at y 603); the four big tiles above are slightly lower (62 px high, rows at 446 and 516), note at y 582.
- Not done yet (ideas): CharacterScene (SPECIAL, GEAR, RESET, plus and minus), Result and SeasonEnd screens, Cups button ACHIEVEMENTS.
- Checked on 360x640 with Playwright screenshots (Title, Daily, Camp, CampResult, Cups, Shop, Pack); tests 525 pass, typecheck clean. Not committed or pushed. Version 0.172 chosen because another chat already used 0.171.

## v0.169: Capacitor
- `capacitor.config.ts`, `android/`, `ios/` (projects added, icons from `design/brand/`), `src/native.ts` (system browser for the privacy page, Android back button, splash hide).
  How to build and sign: `docs/APP.md`. The APK was NOT built here (no Android SDK or Gradle download in this workspace), so the first build on the owner's machine is untested.
- Next: owner builds the debug APK and tests on the phone (sound after first tap, saves, back button, notch, privacy link).

## v0.168: studio mark (Turbo), Corner Lock buttons
- Owner chose the "Turbo" studio mark: a heavy forward-leaning D with a small j cut out (square dot). `src/art/studioMark.ts` draws it
  (Canvas2D, white on transparent); `StudioScene` glides it in from the left with the name `DAVJ STUDIO` below, then fades out.
- Corner Lock menu: LEFT CORNER on the left, RIGHT CORNER on the right (wide buttons), BACK alone below (`showButtons`, `corner` layout).
- Owner report: a flat return from deep after a lob "wins 100% of points". Not reproduced: `scripts/simFlatDeep.ts` shows the flat is never
  a direct winner (winnerMargin 60) and wins about as many points as any other shot (me 4 v 4: 45%; me 8 v opp 4: about 70% with a flat,
  chiquita or lob alike), so a strong hero against weak rivals wins most points whatever he plays. If it still looks wrong in play, get the
  hero's level, the opponents' division and the aim point, then compare with the sim.

## v0.167: loading screen and studio board
- `BootScene`: the loading text was drawn small in a corner because `applyHd` ran only in `create()`; it now runs first in `preload()`.
  New loader in the app palette: night gradient, a hopping ball with a squashing shadow, a rounded orange progress bar, `LOADING n%`.
- `StudioScene` (new, between Boot and Splash): black screen, `DAVJ STUDIO` fades up to pure white, holds, fades out; a touch skips it.
  The studio icon is not in yet: the owner is choosing between three proposals (A slash D, B hexagon signet, C pixel D); sheet in
  `/home/claude/studio/sheet.svg` (not in the repo). Once chosen, draw it above the name in `StudioScene`.

## v0.166: camp tasks, tutorial, privacy button, division names, living start screen
- **Camp:** smash show star thresholds are now 250 / 450 / 600 (`camp.json`). A finished trial counts for daily and weekly tasks
  (`campTrials`, `campStars`; `addCampTrial`, `addWeeklyCampTrial`; tasks `camp1`, `campstars3`, `w-camp3`, `w-campstars6`). Possible issue to
  watch: the camp is closed while a tournament is in progress, so these tasks may be unreachable then (the daily bonus needs all three).
  Camp sounds wait for the final sound pass.
- **Tutorial:** new lessons `cups`, `ranking`, `collection` (with slide scripts); tasks and camp lesson texts updated; the cups, ranking and
  collection screens show their tip on first visit. Spanish lesson texts are tested to fit a card (<= 52 characters per line).
- **Settings:** PRIVACY POLICY button opens `https://dawjaz.github.io/padel-champ/privacy.html` (`#es` in the Spanish edition).
- **Division names (owner chose the PorTres own-brand set):** PT Rise / Bronze / Silver / Gold / Platinum, PT Premier II / I (were Premier
  P2 / P1), Grand Slam Cup (was Major). Ids and balance unchanged. `currentEventName()` in `career/tournament.ts` maps names saved in older
  histories (used by `lastTrophies` and the history loader). Gear brands stay as they are (owner decision).
- **Start screen:** sweeping light beams, a rallying ball with a shadow, sparkles round the logo (`StartScene.addLife`).
- **Still to do (in this order, at the very end before release):** all sounds (including the camp's), then hide the Practice Court
  (`SHOW_FREE_PRACTICE`). Before release ask the owner for the developer name, contact e-mail and release date in the privacy policy.
  The studio icon and studio board are next (owner will ask).

## v0.165: Spanish edition completed (owner: translate everything; nicknames yes; MENÚ instead of MENÚ PRINCIPAL)
- All texts now have a Spanish version: tutorial lessons and slides, cutscene captions, shots and their descriptions, tasks, goals, cups,
  rivals' lines, shop items, match texts. Spanish padel names stay (Bandeja, Víbora, Bajada, Dejada, Chiquita, Rulo, Por Tres, Por Cuatro,
  Contrapared, Bloqueo, Sky Rocket, Corner Lock, Freeze Drop).
- `src/i18nPhaser.ts`: in Spanish mode every `Text.setText` (and so every `add.text`) is translated with `show()`, so the commentary and
  labels built without a `T` call are covered too. English mode returns the text untouched.
- `src/i18n/phrases.ts`: sentence patterns for the match commentary (`Bruno: Bajada Low Speed middle!`, point endings, run out, coin
  toss, practice labels). Captures are translated again; names stay. `src/i18n.ts` `lookup()` also matches the same words in another case,
  translates several lines one by one, and gear names by pattern (`patternEs`: `Bavolé Pro Shirt` -> `Camiseta Pro Bavolé`).
- Tests: `src/i18n.data.test.ts` (every shown text of the data files has a Spanish version), `src/i18n.source.test.ts` (every `T('...')`
  literal has one), more cases in `src/i18n.test.ts`. 523 passing.
- Checked: a real match in Spanish (toss, serve, menu, commentary, ball height banner) and the screen walks; no gaps except names.
- Not checked on a full rally to the end of a match (point endings, game and match texts are covered by pattern tests only).
- The `DEBUG.` hints in Settings are only shown with the dev server or `?debug`, players never see them.
- Spanish store texts done (no game change): `store/listing-es.md`, `store/privacy-policy-es.md`, `public/privacy.html` has both languages (`#es`). Still to do: new store screenshots in both languages, a Spanish check of the final build on a phone, a native speaker reading the texts.

## v0.164: Spanish edition (owner: we release in Spanish too; Spanish padel shot names stay in both languages)
- Language is a setting (`settings.language`, default `en`, kept on reset). Switch: TITLE (small button under the coins) and SETTINGS > IDIOMA.
  Settings restarts the scene so the change shows at once.
- `src/i18n.ts`: `T(text, ...args)` returns the Spanish text in Spanish mode, the English text otherwise (English is unchanged). The key is
  the English text, `{0}`, `{1}` are placeholders. `done(text)` marks a composed string that is already final. `N(en, es)` for two-language
  literals. Dev only: `window.__i18nDev` gives the missing-text list used by the walk test.
- `src/i18n/es.ts`: the Spanish dictionary (about 600 entries). Translation happens at display sinks (`themeText`, `screenHeader`,
  MatchScene announcements and labels, CutsceneScene, tutorial text helper, speech bubbles), so code comparisons never see Spanish.
- Kept in Spanish in both languages (special names of padel shots and game features): CORNER LOCK, SKY ROCKET, VENOM, FREEZE DROP,
  Bandeja, Víbora, Bajada, Dejada, Chiquita, Rulo, Por Tres, Por Cuatro, Contrapared, Bloqueo.
- Nicknames from the data (`Thunder`, `Lightning`, `Tank`, `Rocket`, `The Wall`, `Pixie`, `Clutch`) are translated in Spanish. Player-chosen
  nicknames that happen to match one of them are translated too (a known small edge; say if you want it limited to data nicknames).
- Walk test (`/home/claude/i18n/walk.py`, `walk2.py`, not in the repo): every screen visited in Spanish; no missing texts except names,
  brands, numbers and the kept special names. Screenshots checked: title, settings, results, shop, character.
- Not translated yet (next session): full tutorial lesson texts (`src/tutorial/lessons.ts`, only the first lesson was walked), cutscene
  bubbles, rival dialogue, the Spanish match announcements during a real rally (only menus and practice were walked), store listing text.
- `missingTexts` cannot see texts built from parts unless they go through `T`; a static check of all `T('...')` literals was done.
- Known, not changed (English build): the settings hints start with `DEBUG.` (for example `DEBUG. Directions: Parallel / Middle / Cross.`).
  It is in the English source. Looks like a leftover; decide before release.
- Hide Practice before release (owner reminder, see BACKLOG).
- Tests: `src/i18n.test.ts` (9 tests); the whole suite 508 passing; `npm run typecheck` clean.

## v0.163: padel rackets at real proportions (owner: they looked like tennis rackets, too cartoonish)
- `src/art/racketShape.ts` (pure, tested): one racket model in centimetres for every picture. FIP limits: 45.5 cm long, 26 cm wide,
  grip 13 cm (handle max 20), solid face with 11 mm holes (9-13 allowed), an open throat (two arms around the heart), frame
  protector on top, wrist cord. Shapes from the right-half profiles in `HALF`: round widest at 30.6 cm, teardrop 34.2, diamond 36.6
  (diamond: straighter sides, flatter top). `shapeFor` gives CPU players a stable shape from their colours.
- Character (`racketOps` in toon/character.ts): `TOON_CM` 2.4 units per cm (head about 60% of the shoulders), thin outlines, frame
  colour, carbon or fibreglass face, a diagonal sweep in the frame colour, an accent stripe, holes, protector, grip with overgrip.
  `racketEnds` (smear) uses the same face range. `Appearance.racketFace` / `racketAccent` come from the equipped racket
  (`applyLook`: technical and elite = carbon, basic and pro = fibreglass; accent = brand accent).
- Gear art (`drawGear`, collection, gear list, packs): same geometry; tiers differ (basic plain, pro + sweep, technical carbon weave,
  elite gold stripe and face trim). Slot icon and the shape icon in the GEAR list use it too.
- Preview tools: `npx vite-node scripts/racketPreview.ts out.svg` (the three shapes), `scripts/toonPreview.ts out.svg <shape>` (poses).
- Store screenshots now show the old rackets and the old 1-10 HERO screen: retake them right before release (see the plan).


## v0.162: attributes on a 1-20 scale (owner: power maxed at level 6)
- Cause: gear and boosts were added on top of the level cap (total clamped only at 10), so a full set filled the 1-10 scale early
  (in `simBalance` with gear a balanced hero reached 10 everywhere at level 15; one stat could hit 10 around level 6).
- The player sees 1-20; the mechanics keep 1-10 in half steps. `STAT_SCALE` 2, `shownStat`, `statFromShown` in `game/attributes.ts`.
  `PlayerDef.stats` stays on the mechanics scale: the hero's points and gear are divided once in `heroFrom`; partners and opponents
  keep their data and are doubled only on screen (PARTNERS cards, the OPPONENT / YOU line in the bracket).
- `levels.json`: startStat 8 (= old 4), statMax 20, startPoints 4, pointsPerLevel 3, capBase 10, levelsPerCap 3 (cap 10 + level/3: 20
  only at level 30), new `gearHeadroom` 4. Earned points match the cap room at every level (test), so points never pile up.
- New rule (`heroPoints`, `gearCap` in profile.ts): skill points up to the level cap; gear adds only up to cap + 4 (never above 20);
  a match boost goes on top. HERO shows the counting gear (`+4` in orange), the footnote says `GEAR UP TO n`. GEAR shows 1-20.
- Gear numbers unchanged (now worth half on the mechanics scale); set bonus `SET_BONUS` 2 (= old +1); boosts Grip Tape / Fresh Balls
  +4 (= old +2). Tutorial texts: 3 skill points per level, cap levels 3, 6, 9.
- Old saves (`profile.statScale` missing): every old point becomes two, then `fitAlloc` fits them under the new caps and budget
  in proportion; returned points show as free skill points. Checked with an old level-14 save: 9 points came back, no errors.
- `scripts/simBalance.ts career` got `GEAR=1` (a full set of the best models allowed) and sets the hero's XP. Match wins per division
  with gear, before -> after: Club 76 -> 64, Rise 88 -> 79, Bronze 90 -> 78, Silver 85 -> 72, Gold 87 -> 83, Platinum 61 -> 71,
  P2 52 -> 71, P1 59 -> 69, Major 57 -> 68. Flatter curve; late game a bit easier because the hero still has room for gear there.
  Tune with `gearHeadroom` or the division ratings after play.


## Store materials (2026-11-27, no game change except `public/privacy.html`)
- `store/`: English listing for Google Play and the App Store (limits checked by `store/check.py`), privacy policy (source + hosted
  page `public/privacy.html`; placeholders for the developer's name, email and date), 8 captioned screenshots for Google Play
  (1080 x 1920) and for iPhone 6.9" (1320 x 2868), the Play feature graphic (1024 x 500); `store/compose.py` rebuilds them from
  `store/raw/` (canvas snapshots taken with a demo level-14 save in the dev build; start and title screens from the production build).
- The privacy policy is true for the current build: no account, no analytics, no ads, no purchases, saves only on the device.
  Update it before ads, purchases or an online ranking ship.
- Flagged for the owner before release: divisions named after real organisations (FIP ..., Premier P2/P1, Major) and gear brands
  that read like real padel brands (Bavolé, Toropad, Noctra, Adaro, Hedron, Syrix). Screenshots avoid screens that show them.

## v0.161: Settings trimmed (debug mode keeps AIM / TIMING / SHOT MENU); QUIT in the tutorial
- Owner: remove AIM, TIMING and SHOT MENU from Settings but keep them for debugging. New `src/debug.ts`: `DEBUG` = dev server or
  `?debug` in the address; `playSettings()` = the saved choices in debug mode, otherwise `PLAY_DEFAULTS` (tap the spot, ring,
  list). MatchScene reads aim / timing / shot menu through it. Settings lays its rows out top to bottom (no fixed y), the three
  rows only in debug mode (marked DEBUG). Fixed on the way: the SHOT MENU toggle wrote `settings.menu` (it never switched).
- TipScene (lessons, first-run tutorial, HOW TO PLAY, tips): a QUIT button at the card's top right asks "SKIP THE TUTORIAL?" (or
  "SKIP THIS LESSON?" for a single one): YES, SKIP closes the lessons as if finished (first run: tutorialSeen, on to the title);
  KEEP WATCHING restarts the page. Unseen lessons stay unseen, so their tips still come in play.


## v0.160: timing rings judge the moment the finger landed; Smash Show takes a touch anywhere
- Owner: in Smash Show (Por Tres / Por Cuatro) a touch when the ring was green or at the ball gave MISSED or TOO LATE.
- Two bugs, measured in the browser (MinigameScene tap at the due time):
  1. The Smash Show (and Timing) tap zone covered only the court (y < 392): a touch lower on the screen, where the thumb rests and the
     smash buttons had been, was ignored -> MISSED. Now the whole screen above QUIT (`TAP_ZONE_H` 600).
  2. Every timing ring read `scene.time.now` in the touch handler, which runs when the browser gets to the event: 128 ms after the touch
     in a slow headless browser, tens of ms on a busy phone -> good touches judged late. New `src/touchTime.ts`: the DOM event's
     `timeStamp` (same performance clock as Phaser's scene clock, which is performance.now() at each frame start), with a fallback
     for stamps that look foreign or stale. Used by Smash Show, Timing, Serve, Return and the match's timing ring. Smash Show keeps
     its 50 ms display-lag allowance (`SMASH_INPUT_LAG`).
- Check: tap at the due time -> before BACK IN PLAY (and +100 ms TOO LATE), now the full Por Cuatro (+165); a tap at y 560 counts.


## v0.159 (small): Corner Lock aims at a corner, not anywhere on the court
- Owner: Corner Lock is a bandeja that dies in a back corner, so the player should choose the left or the right corner, not a spot.
- MatchScene.showDirectionMenu: for a shot with `edgeX` (Corner Lock) the menu is LEFT CORNER / RIGHT CORNER (-> the player on that
  side; button tone from the reach), in both aiming modes; the heat map shows only the two corner markers (`drawReach(..., only)`).
  `reachMap` measures such a shot at the corners.
- point.stepHit: an `edgeX` shot lands at laneSign(target) x edgeX (before: anywhere in the aimed lane, or the tapped spot; the corner
  was only drawn). Corner Lock winners in CPU play 70-74% -> about 68% (noise level). Test added.


## v0.158 (small): the flat drive puts half the pressure on the next player
- Owner: three flats from the back into the deep middle against a pair at the net, three points. Simulation (thousands of such
  flats): the flat itself never wins (winnerMargin 60), the net player usually volleys it; but the reply ended in an error 13-17% of
  the time (forced 8-10%), about twice real padel (balls from the back: 90%+ stay in play).
- `pressureMult` (so far serves only) now also scales the pressure of rally hits (engine.ts resolveHit); `flat.pressureMult` 0.5.
  Replies to a flat into the deep middle: errors 13-17% -> 9-12.5% (forced 2-5%); points won after a flat -3 to -8 points.
  Whole game unchanged within noise (simRealism). Test added.


## v0.157: forced errors, a smaller stat-gap effect, fewer CPU lobs, answerable specials, gaps back on the aiming map
- Owner's brief: forced errors about 15%; fast bajada errors 25-30% (were about 40% for the player); smaller effect of stat gaps;
  somewhat fewer CPU lobs; specials a little more answerable at low levels; and (after the v0.156 phone test) the aiming heat map was
  almost all red against a pair at the net: bring the gaps back. All tuned with `scripts/simRealism.ts` (new, kept; CPU v CPU, 5
  set-ups; env overrides GAP / FORCED / SPREAD / LOB / FAST_R).
- engine.ts `DUEL` = { statGap 0.5, statPivot 5, forcedPerPressure 1.3, spread 20 }:
  - `duelPlayer`: in a rally duel attributes count as 5 + (v - 5) x 0.5 (serves unchanged).
  - `forcedErrorChance`: a ball that comes in under pressure adds 1.3 x pressure x handling (1.3 - 0.06 x avg(defence, technique),
    0.75..1.2) to the error chance; such an error is flagged (`HitResult.forced`, `Step.forcedError`), the log says "Forced error!".
- point.ts `REACH_TUNE` = { cover 0.5, volleyGapMul 3 }: a ball that flies past a volleying defender counts as 3x further than it
  passes (gaps beside and between net players are back; a ball straight at him is still his); the second defender closes half of
  what he can reach (was all).
- point.ts `specialAnswerChance` = 0.03 x (defence + speed) - 0.09 (15% at 8, 21% at 10, 33% at 14, 39% at 16; was 0/10/30/40%).
- ai.ts `CPU_TACTICS.lobWeight` 0.7 (lob share of CPU hits 43-45% -> 36-38%).
- shots.json: bajada_fast risk 0.14 (was 0.26), winnerMargin 51; bajada_slow winnerMargin 27.
- Results (simRealism, 300 matches per set-up; before = v0.156): default teams W 42.9 -> 33.6%, unforced errors 56.8 -> 47.1%,
  forced 0 -> 19.0%, shots/point 8.5 -> 7.8; even 4v4 forced 14.6%, 7v7 12.2%, 5v6 14.4%, 7v4 24.2%. Real pro men: W 38-48,
  UE 29-45, FE 13-29, 8-11 shots. Ordinary shots at a 3-level edge (7v4): volley 19.8 -> 6.7% winners, bandeja 22.3 -> 12.8,
  dejada 28.6 -> 4.7, vibora 39 -> 32.5, bajadas 28-29 -> 7-9. Point win rate of the weaker pair barely moved (5v6 40.9 -> 39.3%,
  7v4 18 -> 20%): better players now win points by forcing errors instead of by easy winners.
- Hero spamming bajadas aimed middle-deep (full matches): slow 15-24% winners, 5-12% errors; fast 9-24% winners, 22-32% errors.
- Heat map against a net pair (green/yellow/red share, fast bajada): before v0.156 43/33/24, v0.156 0/19/81, now 26/35/39.
- Guts: tired-hit share between the v0.155 and v0.156 levels (simBalance).
- Next: phone test; then maybe the point-level stat gap if the owner still finds stronger opponents too dominant.


## v0.156: the bajada is no longer a free point; reach to the ball's path; a winner visibly passes the defender
- Owner's choice after the realism analysis (`docs/analysis/`): points 1 and 4 first, with the slow bajada at about 20% winners like
  the fast one (not 7%).
- `reachAgainst` (point.ts): a defender who takes the ball out of the air (pair at the net: `netVolley`; mid-court: `airTake`) is
  measured to the nearest point of the ball's path between the net and the landing spot (`trackGap`, court.ts), with the time to that
  point; before, a deep ball past a net pair was measured to its bounce 4 to 7 m behind them (reach floor 0.55). Both defenders cover:
  `reach = hi + (1 - hi)(lo - floor)/(1 - floor)` (the middle is no longer a gap neither can reach). Applies to every shot.
- Data: `bajada_fast` winnerMargin 62 -> 45, risk 0.30 -> 0.26; `bajada_slow` winnerMargin 26 -> 18.
- Effect (hero plays the bajada at every chance, aimed middle-deep, full matches): slow Dani+Lucy v Bruno+Ines 60.7 -> 7.8% winners,
  v a level-5 pair 77.1 -> 21.7%, level 7 (power 9) v level 6 84.3 -> 15.0%; fast 8 to 18% winners, about 40% errors (real padel:
  bajada 8-17% winners, 7-15% errors: the fast one's errors are still high, see next steps). Equal stats: 0% winners with either.
- Whole game (simMatrix match level, 4000 points each): default teams winners 55.8 -> 42.4% of points, shots per point 7.3 -> 8.5;
  even 7v7 46.3 -> 36.3%, 9.2 -> 10.0; even 4v4 18.7 -> 12.7%; 7v4 69.8 -> 60.0%. Real pro men: 38-48% winners, 8-11 shots. Longer
  rallies also mean more tired hits (simBalance: tired-hit share +4 to +13 points).
- MatchScene, winner: the beaten defender stops at least `WINNER_MISS_M` (1.8 m) short of the ball (at most 70% of the way) and lunges,
  instead of reaching the spot "a moment too late".
- Tests: reach to the path and two-defender cover; the old "fast bajada cross v net pair wins > 5%" now > 2% (the net player volleys it).
- Next (owner to decide): forced errors (error chance rising with the incoming pressure), a smaller stat-gap effect, fewer CPU lobs,
  answerable specials at low levels, fast bajada errors (40% vs real 7-15%).


## Realism analysis (no game change, 2026-11-26): how points and shots end vs real padel
- Owner: points feel too easy (e.g. Bajada Low Speed to the middle, deep, is never returned). Three analyses in `docs/analysis/`:
  `engine.md` (+ `engine_tables.md`; script `scripts/simMatrix.ts`, full CSV regenerated by it), `real.md` (published match
  statistics, pro and amateur, with sources), `bajada.md` (root causes and simulated fixes).
- Main findings: no forced errors (the error roll ignores incoming pressure, engine.ts resolveHit); a one-to-two stat-point gap decides
  everything (random spread 0-20 vs ~10 attack points per stat point); lobs are 42-45% of all hits; rallies 9 shots at even levels;
  bajada_slow winnerMargin 26 (fast 62) and against a net pair: reach measured to the bounce spot behind them, REBOUND_POSITION.net 0.75,
  middle hesitation 0.88, so a power-8 hero wins 60-85% with it. Proposals in the owner reply / bajada.md; nothing applied yet.

## v0.155 (small): a deep lob played before the glass is met within reach
- The case noted in v0.154: a good lob that the engine plays before the glass bounced 1.5 m from the glass, climbed and was met at the
  glass at 1.8 to 2.9 m. `simulateAfterBounce` now moves any play point above `REACH_MAX_H` (balls not played off the back glass) to
  the nearest moment the ball is within reach, here on the rise just after the bounce (about 1.9 to 2.3 m). Visual only.
  Scan of 3402 rally flights before the glass and 3402 off it: none played above 2.3 m. New test.


## v0.154: the crowd cheers in groups; a ball off the back glass is never played far over the head
- Owner after the phone test: not the whole crowd at once after every point. The crowd is split into 4 random groups
  (`CHEER_GROUPS`, venueHd.ts); `ensureCheerTexture(scene, theme, group)` renders each group cheering and keeps only the pixels that
  differ from the plain picture, so groups can be faded in together and the walls stay in front. `crowdCheer(moment, heroWon)`:
  after a point 0 / 1 / 2 / 3 groups (28 / 36 / 26 / 10 %, a little more when the hero's team won it), at least 2 after a rally of 8+
  hits, 3 or 4 after a game, all after the match; each group stands up a little after the other, flashes only on bigger moments.
  The 4 renders are made one by one 0.6 to 1.8 s after the match opens.
- Owner's screenshot: after the opponents' smash the ball came off his back glass and was played about 3 m high (1.5 to 2 m over the
  head) by the player at the net. Cause: a high rebound that flies back towards the net is cut where it leaves the half, still high.
  Fix in `buildFlight` (visual only): when the play point off the back glass is above `REACH_MAX_H` (2.3 m), the rebound peak is
  lowered step by step (same speed, flatter) until it is within reach. A scan of 3402 rally flights off the glass found 122 such
  balls (smash x3/x4, fast bajada, sky rocket, all with high rebounds); now 0. New test; the rebound-class test allows the capped peak.
- Noticed then, fixed in v0.155: a good lob played before the glass was met at the glass at 1.8 to 2.9 m.


## v0.153: the venue around the court (stands, crowd, boards, courtside), the crowd cheers after points
- Owner's brief: the match view should look attractive (surroundings, crowd, lights, details) without distracting from play.
- New `src/art/hd/venueHd.ts`, drawn into the arena picture in court metres with the match camera: stands on three sides (9 stepped rows,
  aisles, a seated crowd in the game's big-head proportions: shirts, skin, hair or caps, some empty seats), barriers with LED boards
  (POR TRES / PADEL CAREER / WORLD TOUR) behind the far glass and along both sides, a dark run-off carpet lit near the court, and
  courtside details: umpire on a high chair at the net (left), two team benches with towels, bottles, bags (right), ball kids at the far
  corners, a TV camera with operator (far right), a photographer (far left), a ball basket.
- Readability: the stands are drawn on their own layer and softened (down- and up-sampled, a depth of field that works without canvas
  filters), darker and hazier the higher they go; nothing new stands inside the walls; colours come from the city theme (boards, seats,
  carpet, crowd accents), so every city still looks different. The ad board at the foot of the far glass is gone (the barrier boards
  behind it took its place). Theme fields `crowdStep`/`crowdAlpha` removed (unused).
- Crowd reaction: `ensureCheerTexture` (hdTextures.ts) renders the same crowd standing with arms up, scarves and flags, cut to the top
  160 px strip; MatchScene fades it in after every point (`crowdCheer`: 0.65 s, 1 s after a rally of 8+ hits, 1.3 s after a game, 1.8 s
  after the match) with camera flashes in the stands on bigger moments (`standHeads()`). Nothing moves in the stands during a rally.
- Cost: arena render about 120 ms at 6x CPU throttling (was about 30 ms), once per city theme; the cheer render (same cost) runs 0.6 s
  after the match opens.
- Checked in desktop Chrome at 360x640: all six themes, the match view with HUD and players, the cheer. Not checked on a phone yet.


## v0.152: brand C (fireball) in the game: intro, start screen, icons, title bar
- Owner chose direction C from round 2 (the fireball). Assets and icon sets: `design/brand/README.md`.
- Launch flow: BootScene -> **SplashScene** (about 1.9 s, a touch skips: the fireball flies in, glass cracks with a flash and a shake, TRES slides in, the POR tag drops, PADEL CAREER slides in; built from logo layers in one frame) -> **StartScene** (night court, the logo, the player's own hero in the smash pose, pulsing TAP TO PLAY) -> TitleScene.
- TitleScene: the one-line logo (`logo_bar`) in the bar; CAREER in the sport lettering (Anton, slanted, red shadow). Anton is loaded (`@fontsource/anton`, `SPORT` in theme.ts) and is meant only for brand moments.
- Palette: `TC.orangeLight` = the logo orange #ff5a1f, `TC.gold` #ffc21f. Web: favicons, apple-touch-icon, `manifest.webmanifest`, theme colour #0a0f2e.
- Left for the end (owner): the studio splash ("<studio> presents") before the intro, once the owner has a studio name.
- Checked in desktop Chrome at 360x640: intro frames, start screen, title screen. Not checked on a phone yet.

## Brand proposals (no game change): logo and app icon, four directions
- `design/brand-proposals/` (README there): A modern (Unbounded, navy + lime, the por tres path), B retro 8-bit (pixel title, pixel racket), C dynamic sport (Anton skewed, fireball through glass), D comic (the real game hero smashing, comic POR TRES! in the game colours). SVG sources, PNG previews and the generators.
- Shown to the owner on a design canvas (claude.ai artifact "PorTres – logo i ikona (4 kierunki)"): overview, home-screen and store-row comparison, one detail board per direction with small-size tests.
- Round 2 (owner: A and B out, C liked most, D not liked): C2 esports crest, C3 championship gold with the numeral 3, C4 urban brush, D2 pop-art comic panel; on page "Runda 2" of the same canvas.
- Round 3 (owner: keep only C and C2, mix them): H1 crest in C colours (navy/orange), H2 crest in C2 colours (black/lime) with the fireball; page "Runda 3".
- Next: the owner picks one (or a mix); then a transparent logo for the title screen, the store icon set (iOS/Android sizes, Android adaptive foreground/background) and the splash.

## v0.151 (small): the all-capitals UI writes POR TRES with a space (`GAME_TITLE`), the logo and store keep PorTres

## v0.150: the game is called PorTres
- Owner's decision (2026-11-26): name **PorTres**, store title **PorTres: Padel Career**. Reasons, rejected names and the web check are in DECISIONS.md; the checklist for trademark, domains, stores and social handles (to be done by hand) is `docs/NAMING.md`.
- In the game: `GAME_TITLE = 'PORTRES'`, new `GAME_SUBTITLE = 'PADEL CAREER'` (config.ts); title bar, footer line, court banners (`arenaHd.ts`), `index.html` title, README and CLAUDE.md heading. Repository, `package.json` name and the save key `padel-champ-26:save` are unchanged on purpose (the key would erase every save).
- Open: logo and icon design, animated title and studio splash (needs the studio name), store texts. Name has not been searched in the trademark registers (only the web).

## v0.149: tutorial matched to the current game
- Lessons: THE TIMING RING and SPECIAL SHOTS now say that special shots need the ring too (green = full shot, otherwise a normal shot); RECEIVING says the opponent drops the ball and serves after the bounce. The `special` slide shows the ball, the ring, the tap on green and only then the four level chips (they hid the ring at the top before). Serve slide and menu lesson were already right (bounce first, knee-hip bubble, plain list).
- Checked in the browser (desktop Chrome, 360x640): special and serve slides. Not checked: receive page 2 text on a phone.

## v0.148 (small): the serve takes 700 ms (was 1000) and the knee-hip marker is gone; see v0.147 below

## v0.147: the serve is struck after a bounce, everywhere; the shot menu is the list again
- Owner's brief: a padel serve is underarm, after one bounce, with the ball between the knee and the hip. Rules checked (FIP rules and club guides): both feet behind the service line, the ball dropped and bounced inside the server's own area, struck at or below waist height, sent diagonally into the opposite box; a fault gives the slower second serve (already in the engine).
- `src/art/serveDrop.ts` (pure + tested): `serveBallH(ms)` is the one ball path (hand 1.15 m, bounce, peak at the hip 0.95 m, struck at ~0.78 m after `SERVE_DUE_MS` 700 ms), `KNEE_M`, `HIP_M`, `inServeZone` (the zone marker was tried and removed at the owner's request; the serve was shortened from 1000 to 700 ms).
- Match / career / quick match / Practice Court: `timingRing('serve')` uses the shared path (the zone marker is gone since v0.148); every other serve (opponents', partner's, yours with TIMING: AUTO) goes through `MatchScene.serveDrop` first (`performServe` with `dropped`, `previewServe(shot, dropped)` for a human receiver). Camp Serve & Return: your serve uses the same path and zone, and the rival drops the ball before his serve (`MinigameScene.dropBall`). Tutorial: serve and receive slides show the drop and the bounce; lesson texts say it.
- Shot menu: default back to the plain list (setting renamed `shotMenu`, default `'list'`, so the old stored value is ignored); SETTINGS > SHOT MENU still switches to the columns if wanted. Tutorial menu lesson describes the list again.

## v0.146: season trophies in the trophy cabinet
- `CupsScene` has a third mode (CUPS -> SEASONS -> SETS): one trophy per finished season from `career.seasons` (gold top 3, silver top 10, bronze the rest; grey for seasons still to play), details on touch. `SeasonEndScene` says a trophy was added. Reached from HERO > TROPHIES.
- Owner's decisions (18:31): the other ring games keep the current timing (maybe a cosmetic input-lag compensation later, see BACKLOG idea); balance stays as is; tutorial to be extended/updated only after he decides on the shot menu layout (v0.145). Next topic: how and when to move to Unity or Unreal.

## v0.145: shot menu in columns by intent (owner's test, easy to undo)
- `MatchScene.showShotMenu` draws the menu in three columns: DEFENCE (left, blue), NEUTRAL (middle, grey), ATTACK (right, orange), each shot in a fixed order inside its column (`FAMILY_OF`), the specials in a gold row on top with a fixed slot each. Quality of the shot (good / poor / tired) stays in the edge colour and the RISKY mark. The rows shrink when a column is long (`showButtons` layout `'columns'`).
- SETTINGS > SHOT MENU: COLUMNS / LIST switches back to the old plain list (`settings.menu`), so the owner can compare on the phone. Practice Court and other menus still use the list. Prototype page: `proto/menus.html` (layouts A fixed grid, B columns, C two steps).
- Tutorial: the menu lesson describes the columns.

## v0.144: tutorial slides corrected after the owner's look
- Serve slide: all three spots (T, the opponent, the glass) are inside the far court; the glass serve bounces in the court first and then goes on to the side glass. Receive slide: the chips LOB / CHIQUITA / DRIVE no longer hide behind the speech bubbles (bubbles got a `ttl`). After the glass: the ball bounces in the court, then hits the side glass, then goes over the fence. Lob or door: new stage `'outside'` and cast `'side'` (the player stands outside the court beside the side glass with a door in it; LOB goes over the glass, DOOR flat through the opening).
- Open question for the owner: the shot menu changes places as the playable shots change (`showShotMenu`: `playableShots` in catalog order, specials unshifted). Three layouts proposed (fixed grid, columns by intent, two-step categories); waiting for his choice.

## v0.143: owner's test round (spin, Smash Show, Settings, Hero, seasons) and tutorial stage 2
- Camp balls turn: `MinigameScene` keeps the ball's orientation like the match (`ballR`, `ballOmega`, `redrawBall`); serves spin by kind (flat little, kick hard topspin, slice backspin + side), smashes by kind. The camp ball is a bit larger (min 9 px) so the turning shows.
- Smash Show "MISS": the timing window was as narrow as 90 ms while the ring shrinks slowly, so a human could not tell. `SMASH_MIN_WINDOW` 150, and a touch is judged `SMASH_INPUT_LAG` (50 ms) earlier (screen and finger lag). A bad touch now says TOO EARLY or TOO LATE instead of NET. The other camp timing games were not changed (same lag idea may apply).
- Settings: buttons and captions re-spaced (they overlapped). Hero: TROPHIES, RANKS, ACHIEVEMENTS in a row under the attributes (rows are 46 px now); `RankingScene` takes `from` and has a SEASONS tab (history from `career.seasons`).
- Owner decided: no change to seasons for now (same calendar, level-gated events); season-end rewards stay. Ideas left: season trophy in the hero room.
- Tutorial stage 2: lessons toss (+ leaving a match), partner, shop, tasks, season; tips hooked in `coinToss`, PartnerScene, ShopScene, DailyScene/WeeklyScene, SeasonEndScene. HOW TO PLAY has WATCH ALL LESSONS and SHOW EVERY TIP AGAIN IN PLAY (resets seen tips only; achievements untouched).

## v0.142: special shots need the ring, and the season has an end (recap + rewards)
- Specials (`sp_*`, smash-type) went in ~85-95% against defense <=5 by design, and the timing ring did almost nothing for them. `specialTimingError(q)` in `game/engine.ts` now adds an error: clean touch ~2-7%, no ring (AUTO/CPU) 8%, mistimed up to 45%. A strong defender (7) still answers more. Numbers are in `calendar`-independent engine code; tune the constants there.
- Season end: `career/seasonEnd.ts` (pure, tested): `seasonPay(place, events, titles)` from `calendar.json -> seasonRewards` (tiers by world place: 1 / 3 / 10 / 30 / complete, +150 coins per title, needs `minEvents` 8 tournaments, else nothing). `closeSeason` is called from `finish()` and `skipWeek()` when `advanceWeek` crosses into a new season: pays coins and packs (`inventory.packs`), stores `career.recap` and a line in `career.seasons` (last 10). `career.log` counts the season (events, titles, finals, rank points) and resets.
- `SeasonEndScene`: the recap (place, numbers, pay, carry-over of 50% points), shown by `CalendarScene` before anything else while `career.recap` is set; START SEASON N clears it.
- Not done / ideas: season 2 difficulty step, shuffled cities/hosts, a season-trophy in the hero's room, a seasons history screen (data is in `career.seasons`).

## v0.141: graphic tutorial, stage 1 (comic slides, tips in context, lesson list)
- Owner's brief: the tutorial is for the whole game, not only the minigames, and it must be comic slides with the cutscene characters (preparing, striking), not empty diagrams. The first attempt (flat schematics in `art/tutorialArt.ts`) was rejected and removed.
- `src/tutorial/lessons.ts` (pure, tested): 15 lessons in 5 groups (MATCH, SHOTS, HERO, CAREER, CAMP), each 1-3 pages {head, text, art}; `TipState` in `save.tips` ({seen, off}), `tipDue/markTip/setTipsOff`, `sanitizeTips` (a player of the old tutorial has the basics and serve as seen). `FIRST_RUN` = basics, serve (played in a row before the very first match from QUICK MATCH, via `TutorialScene {first:true}`).
- `src/scenes/tutorialSlides.ts`: the slides. A framed comic panel (court / sunburst / gold stage) with `StageActor`s (the hero as he looks in the game, a partner, an opponent) playing a looped script (`SCRIPTS`: `Kit.at/ball/bubble/shout/tap/ring/burst/flash/chip/icon/bar/glow/cross/head/walk`), local coordinates 312x232. To add a slide: add an `ArtId` in lessons.ts and a `Script` here.
- `src/scenes/TipScene.ts`: the overlay (like ConfirmScene: the scene under it is paused and resumed), pages with NEXT / GOT IT, queue of lessons, DON'T SHOW TIPS on contextual tips. `src/tutorial/tips.ts`: `showTip(scene, id, done?)` (once, only if tips are on, never over another tip) and `openLessons`.
- `TutorialScene` is now the HOW TO PLAY list (SETTINGS): lessons by group with SEEN/NEW, PLAY/AGAIN, TIPS DURING PLAY on/off.
- Tips are hooked at: the first timing ring (`timingRing`), the first RUN OUT (`runOutPhase`, human runner), the first rally/return menu (`shots`: what can I play, aiming) and the first menu with a special (`special`), Practice Court, Hero, Gear, Career (calendar), Camp and each camp minigame before its countdown.
- Scripts in tests/automation: set `tips.off = true` (or `tutorialSeen` plus filled `tips.seen`) or the tips will pause the scenes.
- Next stages: more lessons (shop and packs, partners, daily and weekly tasks, quitting and retiring from a match, coin toss), a short pass on the slides after the owner's look (pacing, wording), maybe voice-less "sound" effects with the rest of the sounds.

## v0.140: owner's test round (Gear tiers, serve pace and spin, Smash Show ring, camp counters, big-draw layout, skill points)
- Skill points (fixes the v0.138 misreading): the owner wanted the same pace as before (the cap rises every 5 levels, 2 points a level); the bug was an off-by-one: the new room opened on level 6, 11, ... while the hero screen promised level 5. `statCap(level) = capBase + floor(level / levelsPerCap)` now (opens ON 5, 10, 15, 20, 25), `levelsPerCap` is back to 5, `nextCapLevel` feeds the hint under the stat rows ("unlocks at level N"). Supersedes the v0.138 note about caps every 3 levels.
- Gear: every worn-item tile shows its grade (Basic / Pro / Technical / Elite, `tierOf` from the id suffix _1.._4) under the brand.
- Camp minigames: serves (hero's and the opponent's) fly at `SERVE_MS_PER_M` 48 (about 75 km/h; before 85, which the owner found slow in both); `AFTER_BOUNCE_MS_PER_M` 90. Side spin: `SERVE_SPIN` (swerve = bow in the air via `flyArc(..., swerve)`, kick = line bent off the bounce via `kickedFrom` + `rollOn`); the hero's serve kind follows the spot (`serveKindOfSpot`: wide slice, body kick, T flat), the opponent's follows the round's kind.
- Smash Show: the ring went green within +-60 ms of the due time while the real full-smash window was `0.4 x smashWindow` (as low as ~19 ms for a Por Cuatro off a deep lob), hence "green but missed". The ring is now green exactly inside `smashCore`, and `SMASH_MIN_WINDOW` 90 ms keeps even the hardest smash hittable.
- Camp header: the number beside the fragments was all stars ever earned in trials (they pay the fragments), unrelated to the best stars of the four games; now reads "N EARNED, +F FRAGMENTS AT M" (`nextMilestone`).
- Big draw (16): tree pitch 19 -> 17 so the side switch, boost buttons and PLAY MATCH no longer overlap; the boost block is positioned from the tree bottom.

## v0.139: camp goals (daily and weekly goals from the minigames)
- `src/career/campGoals.ts` (pure, tested in `campGoals.test.ts`; lists and coins in `src/data/campGoals.json`): two goals a day (30 coins each) and two a week (100 each), drawn from a pool (seeded by the day / the Monday, no two of the same kind). Kinds: `trials` (play n), `stars` (earn n in total), `best` (n stars in one trial, optionally in one named game), `perfect` (n three-star trials), `games` (n different games). State in `save.campGoals` (a log of the day's and the week's trials, ids already paid); real days and weeks like the daily tasks (`dayKey`, `weekKey`).
- Deliberately NOT part of the daily tasks / daily bonus: the camp is closed while a tournament is on, so a camp goal could be unreachable and must never hold back the daily bonus.
- A trial counts when its reward is collected (`CampResultScene.collect`). New scene `CampGoalsScene` (progress bars, CLAIM); the camp screen has a GOALS button next to the fragments card, orange when a goal is waiting.
- Not done (owner: later with all the sounds): camp sounds. The star thresholds were judged OK after the owner's play.

## v0.138: owner fixes (Por Cuatro ball, skill points at level 5, new-gear stars)
- **Ball off the screen:** a hard Por Cuatro that bounced and left over the back wall rose to 14 m outside (the coast kept its upward speed). `buildCoast` now also scales the vertical speed when the ball leaves over a fence (`OVER_FENCE_KEEP`) and caps it at 2 m/s up (`OVER_FENCE_MAX_UP`): the highest point outside is now about 4.7 m, in view.
- **Skill points stuck at level 5:** the cap rose every 5 levels but 2 points a level fill 7 attributes faster, so the hero at level 5 had 3 points and every attribute at the cap. `levelsPerCap` 5 -> 3 (cap 6 at level 4, 10 at level 16) and `pointsEarned` is clamped to what the attributes can hold at the top (42), so no point is ever stuck; test: at every level the room under the cap >= points earned. Balance note: heroes are a little stronger at levels 4 to 15 than before (the cap used to bind); `simBalance` / `simEconomy` use the same functions.
- **Gear stars:** a new model (owned, wearable, not yet tapped) now shows a star on its row, on its brand tab (of the six) and on its slot; the star goes when the model is tapped (`isNewItem`, `hasNewInBrand`, `markItemSeen`; opening a slot no longer marks everything seen).

## v0.137: 2D cutscenes, special shots as a portfolio, run-out reworked
- **Cutscenes** (`src/art/cutscenes.ts` pure + tested; `src/scenes/CutsceneScene.ts`, `src/scenes/stageActor.ts`): occasions `tourStart`, `preMatch`, `gameWon`, `gameLost`, `matchWon`, `matchLost`, `champion`, `runnerUp`, `earlyExit`, two variants each (never the same twice in a row), rig-driven big-head actors on a 2D stage (crowd, confetti, rain, spotlight, cup). Always skippable by touch (after 250 ms). `cutDecision(occ, history, mode, rng)`: game scenes always the first 2 times, then 1 in 3; pre-match the first 3 times, then 1 in 2; the rest always; short version (1.5 s instead of 2.6 s) from the 3rd viewing or with the setting SHORT; setting OFF plays nothing. History in `save.cuts` (`n`, `last` per occasion), mode in `settings.cutscenes` (Settings: CUTSCENES FULL / SHORT / OFF).
- **Triggers:** `tourStart` when you enter a tournament from the Calendar (`BracketScene` `{fresh: true}`); `preMatch` at the start of a career match (before the coin toss); `gameWon`/`gameLost` after each game (the pause after a game is kept); at the end of a match `matchWon`/`matchLost`, or when the tournament ends `champion`/`runnerUp`/`earlyExit` (`tournamentEnd(champion, lostFinal)`, `Finished.lostFinal` is new), before the result screen; none after a retirement. Quick matches get the game and match scenes too. `playCutscene(scene, occasion, cast, done)` pauses the calling scene and resumes it.
- **Special shots are a portfolio:** the hero plays EVERY special he has unlocked (nothing expires when a new one unlocks; levels 3, 6, 10, 15). `PlayerDef.specials: string[]` replaces `special` (a CPU player still has one, `cpuSpecial`); `specialsFor(player, state)` lists every one the ball allows (gold buttons at the top of the menu); the CPU picks one at random among those it can afford. `Profile.special` and the USE button are gone (an old save's value is ignored); the HERO > SPECIAL screen shows the portfolio (YOURS / LEVEL n).
- **Run-out reworked** (owner's test):
  - the ball now HANGS in the air at the side wall and the match waits while the RUN OUT! button is up (2.6 s bar, a pulsing ring round the ball); the CPU decides after a beat.
  - the runner runs at an ordinary match pace (about 3 m/s at speed 5, a little faster with speed; slower when tired), no longer 2x; the ball carries on in the same time and comes down by the spot where he meets it, and the timing ring takes it from there (the ball is in the air all the way, never lands and pops up).
  - the meeting spot follows the ball's own path (`buildCoast`: a ball off the glass drifts towards the net), so it is often near the door.
  - **two ways to play it back** (buttons LOB / DOOR while he runs; no touch = lob): the lob over the wall (safe), or flat and low through the opening by the net, only where `doorShot(runSide, contact)` says the angle allows it (the door must look wide enough from the contact point, the line must cross the net inside the posts and land in court); a narrow door is harder to make (`runOutReturn(..., mode, window)`: x (0.45 + 0.4 window) x (0.8 + 0.04 accuracy)).
  - a ball from outside is hard to keep in play: after a made lob the hitting pair gets pressure 0.3, after a door shot 0.4 to 0.7 (above `MAX_PRESSURE` 0.25, so the pair errs more); the door ball is low, fast (22 m/s) and goes to the one of the pair closer to where it lands.
  - Practice Court RUN OUT feeds only parallel/cross Por Tres (a ball down the middle never leaves over the side wall). Tests in `runout.test.ts` (pressure, door vs lob rates, door geometry on both sides).
- **Follow-up after the owner's second test (same v0.137):**
  - The ball outside no longer drops straight down: it carries on along the real physics path (`buildCoast`: the parabola it had off the glass, the fence's speed loss, bounces outside), and the timing ring rides the same path (`timingRing(..., pathAt)`). Because a real ball outside is dead in about 1.2 s, the ball may move up to 2.3x slower than life (it floats a little, like a high lob) and the runner sprints at about 3.8 m/s (`runOutPace`); the runner also sets off for the door while the Por Tres is still in the air (his target is moved towards the door for that flight), so he is by the door when it hangs.
  - `runOutPlan` decides before the hang whether the ball can be reached (hitting height 0.5 to 1.4 m outside the wall, in his half, ring closing as he arrives); if not, no RUN OUT! button and the point is simply lost. The ball is kept at most 6 m from the centre line (the screen ends there).
  - The meeting spot now comes from the ball's own path (near the door, z about 12 near side), so the DOOR shot is offered ("wide angle") in the browser checks; it was never open before.
  - A clean touch on the ring now nearly always gets the ball back: `runOutChance` with timing is `base x (0.6 + 0.8 q) + (1 - base) x 0.95 x clean` (clean = (q - 0.6) / 0.4 over 0.6), at most 97%; PERFECT is about 97% (before: at most 75% even on green). The DOOR shot is still scaled by the width of the door and accuracy.
- Checked in the browser: hang (ball position identical 0.8 s later), choice buttons, door open (wide angle) and made / missed, speed about 4 m/s peak; a full quick match with the cutscenes (game lost, game won, match won) to the result screen without errors; career pre-match and match-end scenes with history saved.
- Tuning to watch after the owner's play: how often the game scenes show up, run-out and door rates, the pressure after a run-out, special answer chance now that there can be several specials.

## v0.136: running out of the court (out-of-court play)
- **Rule** (FIP, see v0.95): a ball that bounced in the receivers' half and left over a side wall stays in play; the receiver may run out and play it back. In the game that is the **Por Tres** winner (it leaves over the side wall; a Por Cuatro leaves over the back wall and is lost whatever happens). `canRunOut(step)`: a Por Tres winner that is not a rebound.
- **Engine** (`point.ts`, tested in `runout.test.ts`): `RUN_OUT_COST` 3 guts (paid made or not); `runOutChance(p, guts, timing)` = (0.25 + 0.07 x (speed - 5), 0.08..0.6) x (0.7 + 0.3 x guts share) x timing (0.6..1.4; undefined 1), at most 75%, 0 without the guts; `runOutReturn(teams, done, step, rng, timing)`: made = the point goes on with a defensive lob (high, medium, out of the air, zone back) to the hitting pair, which drops to mid-court (vibora, bandeja, volley); the runner's pair at the back; not made = the point stays won.
- **Scene** (`MatchScene.runOutPhase`, from the end of the Por Tres flight, while the ball rolls outside): yours = a big orange **RUN OUT! [3 G]** button for 1.5 s (with a bar), then the run through the opening by the net (z 10.65 near / 9.35 far, x +-4.95) to just outside the wall (x 5.7 near / 6.2 far: as far as the screen shows), the timing ring for the shot outside, and the result: RUN OUT! (the lob flies back over the wall, the runner comes back in through the opening, everybody to their places, the rally goes on with `hitTurn`) or TOO FAR (a lunge; the point ends as before with WINNER!). The CPU and your partner go for it on their own (40% + 8% per speed point). No run-out without the guts.
- **Practice Court:** new situation **RUN OUT** (the opponents at the net smash a Por Tres past you: press RUN OUT!); scoreboard GOT IT BACK / TOO FAR. Your own Por Tres that the CPU gets back counts as IN PLAY, not as a winner.
- Checked in the browser: your run-out (made and not), the CPU's run-out after your Por Tres (Bruno out through the far opening; 1 of 4 made), the rally going on after a made one (the opponents then smashed again); an automated full match without errors.

## v0.135: special shots
- **Four special shots** (`shots.json`, kind `special`, so no ordinary menu, AI pool or test sees them; `SPECIALS`, `baseId` in catalog.ts). Each is a version of an ordinary shot (`base`: its stroke, sound, look, daily counts) with the same ball rules, much stronger and much dearer:
  - **Sky Rocket** (Por Cuatro, 6 G, level 3): like a Por Cuatro but off any high ball out of the air at the net or mid-court (no short lob needed); harder to answer (`answerMul` 0.5).
  - **Venom Vibora** (vibora, 6 G, level 6): dies on the side glass.
  - **Corner Lock** (bandeja, 5 G, level 10): into the back corner (`edgeX` 4.3, deep, dead).
  - **Freeze Drop** (dejada, 5 G, level 15): stops dead behind the net.
  Measured (scripts, level-1 hero vs the default CPU, own situations): winners 75-86% (their base shots 0-2%, the Por Cuatro off a short lob 86%), errors 4-10%. Against a 9/9 defence only the Sky Rocket still gets through.
- **They can be answered:** a special that would win can be got back by the defender (`specialAnswerChance`: 0.05 x (defence + speed - 8), at most 40%, times his guts share; none below `SPECIAL_ANSWER_COST` 3 guts, which he pays). The ball comes back under the heaviest pressure; never as a Por Cuatro rebound winner or an early-take fumble. The scene calls it SAVED!. About 13% of specials vs the default CPU.
- **Who has one:** the hero the one he chose (`Profile.special`, null = the first unlocked; `heroSpecial`, `unlockedSpecials`; **HERO > SPECIAL** screen, `SpecialScene`: locked / USE / IN USE, link to the Practice Court); a level-up that unlocks one shows a gold card on the result screen. CPU players and partners with attributes averaging 5+ (`cpuSpecial`: the special of their best of power / spin / technique / accuracy; `withSpecial` in MatchScene for the partner and the opponents). The CPU goes for it 45% of the time when the ball allows and it has the cost plus 3 guts in reserve (`SPECIAL_USE`).
- **In a match:** the special is the gold button at the top of the shot menu (RISKY when the guts are short); aim as usual, timing ring for the overhead ones, then the **cut-in** (`specialCutIn`: the court dims, a gold band for your pair / red for the opponents sweeps in with the player's live picture winding up and the shot's name; 1.25 s, a touch skips), then the shot. CPU specials get the cut-in too.
- **Practice Court:** every special the ball allows is offered (gold) whatever the level. EXIT left the court shot menu (GO TO MAIN MENU is at the top); a menu of 10-12 buttons is a little flatter to stay on the screen.
- Development builds expose `window.__shots` next to `window.__game` (automated checks). An automated quick match (bot taking every special, tapping rings on time) ran to the end without errors: 133 shots, 29 rings, 6 specials.

## v0.134: timing ring in matches, Practice Court
Owner (26.11): keep both halves of Serve & Return; do the cutscenes (lean: one system, ~2 variants per occasion), the special shots with run-out, and a training field to test them. Order: ring + Practice Court (this), special shots, run-out, cutscenes.
- **Timing ring on key shots** (`ShotDef.timed`: the four serves, vibora, bandeja, Por Tres, Por Cuatro). Your own shot only (the CPU and AUTO stay neutral): after the choice of shot and aim the ball comes to the racket (down from above for an overhead, dropped and up off its bounce for a serve), a ring closes on it, touch anywhere (`MatchScene.timingRing`; the hero loads the smash meanwhile; PERFECT! / GOOD / LATE / MISTIMED flashes). Engine: `ringWindow` (150 + 6 technique + 4 accuracy ms), `ringQuality` (1 in the inner 40%, 0.3 at the edge, 0 beyond or no touch), `timingEffect(q, serve)`: risk x(1.3 - 0.6q), attack x(0.94 + 0.12q), serves x(0.97 + 0.06q); q 0.5 = neutral. `HitOptions.timing`, `stepServe(..., timing)`, `resolveServe(..., timing)`. Measured (level-1 hero vs the default CPU): Por Tres winners 59% AUTO / 76% clean / 35% mistimed; hard serve aces 1.8% / 4.8%, faults 18% / 12%. A first version (x1.12 attack) was too strong (88% Por Tres winners, 23% aces) and was halved. **Settings > TIMING: RING / AUTO** (`settings.timing`, default ring). The ring makes matches a little easier for a good timer: watch the career difficulty.
- **Practice Court** (title: PRACTICE, bottom row with COLLECTION and SETTINGS; `MatchScene` with `practice: 'court'`): pick a situation, play the shot again and again; nothing counts. Situations (`src/game/practice.ts`, `SITUATIONS`, tested against the engine rules): SHORT LOB (smashes, vibora, bandeja), MID LOB, DEEP LOB (bajadas), OFF THE GLASS, AT THE NET (volley, block, dejada), SIDE WALL (contrapared), YOUR SERVE (sides alternate), RETURN (they serve at you). The shots are the match's own (aim setting, timing ring, flights); the situation's signature shots are green; CHANGE / EXIT. Scoreboard: WINNERS / IN PLAY / ERRORS since the situation was chosen. After each ball everybody goes back in place, guts full. `practicePoint` replaces the old `practiceState` body (the hidden developer Free Practice still works).
- `MatchScene.ringDueAt` is public for automated checks.

## v0.133: Serve & Return kept whole; harder aces; the opponent fights for every ball
- Owner: keep both halves. Sounds later with all the others.
- **Aces rarer:** pressure 0.2 + 0.35 gap / 0.2 body + 0.3 timing + noise +-0.1, ace from 0.9: into the gap on time about one in four is an ace (tested 15-35%), at the body never. Stars unchanged (200 / 320 / 430).
- **No freezing:** the opponent goes for every ball, as in a match. On an ace he runs at the ball's line and dives a step short (`CampHero.dive`: a late stroke with the lunge legs). On the hero's return he moves for it: back for a lob, in and low for a chiquita, across for a drive or a ball off the glass, and volleys it (or the lob overhead); against a winner he gets most of the way and dives. `flyArc` returns its duration (for timing the chase). The drive return now has its own line (down the side).

## v0.132: the walls are a hard limit for the camp players
- A receiver went into the side glass to play a wide serve with his forehand. `CampHero` keeps every player 0.45 m inside the glass (`WALL_ROOM`, `clampX`, in `runTo` and `teleport`), and `stanceFor(ball)` picks where to stand: forehand if there is room between the ball and the glass, else backhand (both the hero and the opponent; mirrored for the front view). Used for the receiver in serve rounds and the hero in return rounds.

## v0.131: no more balls through the net in the camp; serves at one pace
- **Bug:** a CHIQUITA return flew through the net and still scored GOOD +70 (its low arc was drawn below the net top; the score was right, the picture wrong). `flyArc` now lifts any arc that crosses the net so it clears it at 1.1 m (`netClearApex`); arcs meant to end in the net stop at it and are left alone. Covers every minigame.
- **Serve pace:** the opponent's serve flies at the same pace as the hero's (`SERVE_MS_PER_M` 85, was a slow 220). After the choice of return, the ball waits at its bounce for a short beat (450 ms, the ring already closing), then comes on at the after-bounce pace (`AFTER_BOUNCE_MS_PER_M` 115), so the ring's close is still readable. `ReturnRound.closeMs` is gone (the timing comes from the distance).

## v0.130: Serve & Return ball physics after the bounce
- After the bounce a serve **keeps its line** (`rollOn(from, land, toZ)` in camp.ts, tested): straight on in the direction it came, off a side glass like a mirror only if it gets there first (`wall`). Before, it turned towards the receiver after the bounce, which looked like a glass contact. The receiver now moves to where the ball comes (`flyVia`: through the glass point when there is one); an ace runs on to the back glass on its line.
- Return rounds: **OFF GLASS is offered only when the serve is going into the side glass** before it reaches the hero (`returnShotsFor(toGlass)`); a serve at you offers LOB / CHIQUITA / DRIVE (drive fit: flat 0.9, kick 0.6, slice 0.5). The big word says it: "FAST & FLAT · TO THE GLASS" / "HIGH KICK · AT YOU". The ball follows the same straight line (met before the glass, or after it when OFF GLASS is chosen).

## v0.129: Serve & Return made easier and simpler (owner: never hit a ball, too much to read)
- Timing windows about doubled: serve `tossWindow` 170 + 6 technique + 4 accuracy, return `returnWindow` 160 + 6 technique + 4 speed (were ~90/80 base); full quality in the inner 40% (was 30%), 0.3 at the edge. The serve is slower (ball dropped, bounce, hit at 1.15 s, was 0.76 s), the return ball takes 1.3-1.5 s from the bounce.
- **The ring now closes on the ball itself** (follows it, `ringOn`), green in the sweet part, like Timing; before it sat at a fixed point the ball was still flying to.
- The whole screen takes the tap while the ring runs (it was only the court).
- Less to read: **serve** = the receiver stands off-centre and leaves a gap (middle or wide, `openSpotOf` / `receiverX`); "SERVE INTO THE GAP", touch one of three spots, then the timing. No serve kinds, no weakness text. Pressure = 0.25 + 0.4 gap / 0.2 body + 0.3 timing (+-0.08). **Return** = one big word for the serve (HIGH KICK / LOW SLICE / FAST & FLAT) and three answers: LOB / CHIQUITA / OFF GLASS (drive and the spot effects dropped).

## v0.128: Serve & Return (replaces Serve Zones), trophy tooltips
- **Serve & Return** (camp game id still `serve`, so best scores carry over; 6 rounds, stars 200 / 320 / 430). Rounds alternate, sides change every two rounds (`lane()`); the opponent is a second `CampHero` seen from the front (`CampHero` takes `{ key, front }` now; `makeAppearance` exported from tournament.ts).
  - **Serve rounds:** the receiver's weak spot and the serve he dislikes are told (`receiverOf`); the player picks FLAT / KICK / SLICE and one of three spots in his box (MIDDLE / BODY / WIDE, `serveSpotAt`), then hits the padel serve as the ball comes up off its bounce (ring; `tossWindow` 90 + 6 technique + 5 accuracy ms, `tossQuality`). `serveOutcome`: fault risk by serve (flat riskiest, wide adds) and timing; pressure = 0.2 + 0.22 weak ball + 0.22 weak spot + pair bonus (kick wide, flat body, slice middle) + 0.2 timing + noise: ACE 100 / WEAK RETURN 70 / RETURNED 30 / STRONG RETURN 0 / FAULT 0. The receiver reacts (misses an ace, pops up a weak return, drives a strong one back).
  - **Return rounds:** he serves (`returnRound`: kind and spot); the ball comes in slow motion to its bounce, the serve is named (FLAT & FAST / KICK: JUMPS HIGH / SLICE: LOW, SKIDDING · DOWN THE MIDDLE / AT THE BODY / OUT WIDE), the player picks LOB / CHIQUITA / DRIVE / OFF GLASS, then hits on time. `returnResult` = 100 x `returnFit` (kick -> lob, slice -> chiquita, flat -> off the glass; wide helps the drive, body hurts all but the glass) x timing quality (`returnWindow` 80 + 6 technique + 4 speed).
  - The owner will compare the two halves and pick one (or keep both).
- **Career, LAST TROPHIES:** a touch on a cup shows a bubble with the tournament and the season ("REGIONAL OPEN WARSAW / CHAMPION · SEASON 1"), gone after 2.6 s. `lastTrophies` returns the season too.

## v0.127: Target Practice easier
- Stars 220 / 340 / 440 -> 160 / 260 / 350 (owner: too hard at level 5-6). Serve Zones redesign proposed to the owner (receive the opponent's serve and pick the return, or score the serve by the pressure it puts on the receiver); waiting for the choice.

## v0.126: UI fixes after the owner's review
- **Title:** the "x played x won" line is gone (the spot is used for the locked-button flash message only); COLLECTION and SETTINGS are centred as a pair.
- **Shop, BOOSTS:** each button shows a drawn icon of the item (`src/art/boostArt.ts`: isotonic bottle, gel sachet, grip tape roll, balls) on a disc, what it gives (`short`: "+2 MAX G") and the price with a coin; the names are gone (the bag line below still names what you hold).
- **Career:** the map takes the room the events leave (112-176 px, a 6-event week gets the shortest); event rows 45 px. LAST RESULTS removed; **LAST TROPHIES** instead: the cups of the last titles (champion entries of the history matched to cups by name, `lastTrophies` in cups.ts, tested), newest first, up to six, 32 px, one row (hidden when there is none). Note: history keeps only the last 12 tournaments (`HISTORY_LIMIT`).
- **SKIP THIS WEEK** asks first (ConfirmScene, event `skip-confirmed`): "You sit this week out: no tournament, no entry fee. The calendar moves on and this week's events are gone for good."

## v0.125: week map on the Career screen, minigame countdown, tap-the-spot aim by default
- **Career screen (CalendarScene):** the week's tournaments on a compact map card (touch: the full Map screen with the other weeks); the map is shared code now (`src/scenes/weekMap.ts`: `drawWeekMap(scene, events, card, compact)`, `courtColour`), MapScene uses it too. Event rows are slimmer (44 px) with a dot in the court colour, matching the map; RANKS and the partner (`WITH <NAME>`) moved into the season card; LAST RESULTS shows as many as fit (a 6-event week fits on 640 px).
- **Minigames:** a 3, 2, 1, GO! countdown (with the game's description) before the first round.
- **Aim:** tap-the-spot (`settings.aim = 'point'`) is the default now. Saves from before v0.125 move to it, unless the player chose in Settings (`settings.aimPicked`, set by the AIM toggle). The directions mode stays in Settings.

## v0.124: camp after the owner's second test: Smash Show, moving targets, animated hero
- **Read the Glass is gone** (owner: "na razie" - maybe later in another form; the v0.123 logic is in git history).
- **Target Practice:** the zone moves across, in depth or on a slant at a **steady speed** of its own each round (`Zone.move = { dir, amp, speed, phase }`, `zoneAt` is a triangle wave: constant speed, turning at the ends), faster and smaller as the rounds go; judged where it is when the ball lands. Stars 220 / 340 / 440.
- **Serve Zones easier:** zone r 1.25 -> 1.0, steady 0.7-2.4 m/s (was a fast sine). Stars 200 / 320 / 420.
- **The hero is animated in every minigame** (`src/scenes/campHero.ts`, `CampHero`): the match rig (glides, strokes, the jumping smash), run cycle (profile for a long run sideways) and side-step shuffle, split step, breathing / lean / squash from bodyDynamics, the head follows the ball, a fist pump after a great shot. Timing: he moves to a new spot each round, split-steps as the ball comes, loads forehand or backhand, hits on the tap.
- **New minigame Smash Show** (`smash`, 6 rounds, stars 300 / 520 / 720): the lob's meeting point is marked (short / mid / deep), the player picks POR TRES / POR CUATRO / VIBORA (tags GOOD / RISKY / SAFE ...), the hero runs under the lob and loads the smash, taps as the ring closes. Logic `smashRound`, `smashWindow` (110 + 8 power + 6 technique ms, times the fit of smash to lob: x4 off a deep lob 0.25), `smashResult`: inner 40% of the window = out of the court (x3 140, x4 165) or a Vibora winner (110), with the real flights (buildFlight winner: the ball leaves over the fence / glass), a big "POR TRES!" / "POR CUATRO!" call, flash and shake; rest of the window = back in play off the glass (60..30); beyond = net. `MinigameScene.hitDueAt` is public for automated checks.

## v0.123: camp minigames reworked after the owner's test
- **Read the Glass** is now a call: the ball flies in slow motion (x2.2) to its bounce in the hero's half, the shot and its spin are shown (FLAT SHOT / VIBORA ... · TOPSPIN LIGHT / HEAVY, SLICE, FLAT; the ball turns with the spin), the player picks LOW / MEDIUM / HIGH for the rebound off the back glass, the flight goes on and shows it. The class follows visible cues (`glassCue`: pace and steepness at the bounce plus spin; limits 0.95 / 1.73 give about a third each), the flight is built with that rebound class (`glassFlight`). 100 right, 40 the neighbouring class, 0 low vs high; 6 rounds, stars 330 / 450 / 560. Shots: flat shot, bajada fast, vibora, bandeja, lob, bouncing deep (6.8-8.8 m) so they reach the glass; spin x0.4-1.7.
- **Serve Zones:** the zone moves across the box (or in depth), faster each round (`Zone.move`, `zoneAt`); the serve goes at the touch and is judged where the zone is when the ball lands. Stars 150 / 260 / 360. Bug fixed: the ball of the last round stayed on the court (hidden at every new round now).
- **Timing:** every ball differs (`timingRound(hero, round, rng)`): flat and fast, a lob, or a curling ball with spin, from another place, the hero somewhere else; the window scales with the ball's time. Finer scale (`timingPoints`): 100 within a fifth of the window, then 90 down to 10 at its edge (GREAT / GOOD / OK), 0 beyond. Stars 380 / 540 / 680.
- **Target Practice:** the shot choice is gone (it changed nothing); a redesign is proposed to the owner (see the reply of 25.11 and the plan).

## v0.122: training camp screens
- Career (Calendar) in a week without a tournament: TRAINING CAMP (tries left) next to SKIP THIS WEEK.
- `CampScene`: week and tries, Gear Pack fragments bar, total stars, the four minigames (description, rounds, star thresholds, best stars, PLAY; PLAY uses a try via `startTry`); with no tries left: "+1 TRY: WATCH AN AD" (once a week) or "come back next week".
- `MinigameScene` (`{ game }`), on the match's court art and camera (`applyHd`, arena texture, net strip, toon hero from the back): target practice (shot buttons: flat shot, lob, dejada; drag a ring on the far half, release to hit; the ball lands with the hero's real spread `landShot`; a miss goes into the glass, side wall or net), serve zones (lanes alternate, the service box outlined, outside it a FAULT), read the glass (a far hitter's real flight into the near back glass stops at the glass, the player taps on the near half, the flight goes on, the real spot and the distance are shown), timing (the ball comes in, the ring closes, green inside the perfect window, a tap anywhere). Popups with points, QUIT ends the try with the score so far. Pointer positions use world coordinates.
- `CampResultScene`: stars, score, thresholds; COLLECT or "x2 COINS: WATCH AN AD" (`finishTry`), then the reward (coins, boost, fragments, a completed pack with OPEN PACKS) and BACK TO CAMP.
- `src/ads.ts`: `RewardedAd` interface, `stubRewardedAd` (grants after 350 ms), `setRewardedAd` for the release SDK.
- Not yet: daily / weekly facts for the camp, star thresholds of glass and timing tuned on the owner's play, sounds of their own.

## v0.121: training camp logic (no screens yet)
- Owner (25.11): the 3D look of `/proto/three.html` is dropped (a later realistic version would be Unreal or Unity, a separate stage after the 2D release); the 2D game is finished and released first. Minigame logic now, the screens later.
- `src/career/camp.ts` + `src/data/camp.json` (pure, `camp.test.ts`): `Profile.camp` (`CampState`: tries of the career week "season:week", extra tries from a rewarded ad, best stars per game, total stars, fragments, paid milestones; `sanitizeCamp`).
  - Tries: 3 per week (`campNow` refills on a new week), +1 per week for an ad (`grantExtraTry`); open only with no tournament in progress (`campOpen`, `canTry`, `startTry` uses a try at the start).
  - Rewards (`finishTry`, free pool only): coins = 70 x share by stars (0 / 15 / 20 / 25%, x2 with the ad), on 3 stars a 50% chance of a basic boost (isotonic or gel) if the bag has room, fragments from star milestones (3, 8, 15, 25 stars, then 5 every 10 stars), 10 fragments = a Gear Pack (added to `inventory.packs`).
  - Games: `targets` (zones shrinking towards the lines, `targetZone`, `zonePoints`, the ball lands through the match's spot-aim spread `landShot`), `serve` (zones in the service box, `serveZone`, a ball outside the box is a fault, `serveLanding`), `glass` (a hard ball into the near back glass, the player taps where it will be played, `glassRound` / `glassAnswer` via `buildFlight`, `glassPoints`), `timing` (a closing ring, window from technique and accuracy, faster each round, `timingRound`, `timingPoints`). Star thresholds in `camp.json`; targets and serve checked with perfect centre aim: accuracy 5 gives 3 stars in about 20-25%, accuracy 9 in nearly all. Glass and timing to be tuned when the screens exist.
- Next: `CampScene` (week view, tries, best stars, fragments), the four minigame screens, `MinigameResult` (stars, reward, ad buttons through a `RewardedAd` stub), the career entry (a week without a tournament: CAMP next to SKIP WEEK), daily / weekly facts.

## 3D prototype page (proto/three.html), not part of the game yet
- Owner (25.11) is considering 3D characters and match, plus short 3D cut-ins between events. Decision gate: this prototype, published at `/proto/three.html` (third Vite input; `three` 0.170 added as a dependency, only this page imports it).
- `src/proto/three/arena.ts`: court and arena from the game's own measurements (`walls.ts`: back walls glass 3 + mesh 1, side wall segments, the two openings, net), court colours from the city theme, stands with an instanced crowd that can cheer, ad boards, light towers. Court metres map to three.js as `P(x, z, h) = (x, h, z - 10)`.
- `player3d.ts`: toon characters from simple solids (big comic head, outline by inverted hull, 3-step toon gradient), the same `Appearance` as the 2D game; a small skeleton of groups posed from `Pose3D` (joint angles); poses for strokes, smash in the air (take-off left leg), landing, split step, reactions, celebration, trophy; run cycle. Hip height comes from the leg geometry.
- `rally.ts`: CPU vs CPU points with the real engine (`pickServe`, `stepServe`, `pickHit`, `stepHit`, scoring) and the real flights (`buildFlight`, `ballPoint`), actors run to the hit point, swing (track of poses with snap, hit-stop, follow-through), jump for high balls, split step, never turn their back on the net when running back.
- `main.ts`: broadcast camera, a live slow-motion close-up on a winning smash, reactions after each point, and cut-ins with 2-3 random variants each: tournament intro, before the match (pairs / face-off), game won, game lost, match won, tournament won (cup), second place (silver cup), early exit; letterbox bars, titles, tap to skip. FPS counter.
- Headless (software GL) runs at ~10-12 FPS, which says nothing: measure on the owner's phone.

## v0.120: no "OUT n%" label
- The owner tested the spot aim (v0.119): fine; the out-chance label over the ellipse is not wanted (the ellipse colours stay).

## v0.119: aiming at a spot, real spread and real misses
- Owner (25.11): with the spot aim every ball went in, even tired, a lob right at the glass. Causes: the rolled landing point was clamped to the court; the error was a separate roll that did not depend on where the ball fell; tiredness hardly changed anything; the ellipse was 0.6 x 0.9 m.
- `targetSpread` (court.ts): base 0.9 m across, 1.3 m in depth (triangular, either way) times accuracy (1.6 - 0.12 x accuracy, 0.5..1.45), tiredness (from half the guts bar down, up to x2 on an empty one), the incoming ball's pressure (1 + 1.5 x pressure), the shot (0.8 + speed/50; a lob x1.3 in depth; dejada 0.7). `targetSpreadFor(hitter, state, shot)` in point.ts, the scene draws the same.
- `targetLanding` no longer clamps a miss: past the back line (10 m) = straight into the back glass, past a side line = side wall, under 0.35 m = net; `stepHit` turns such a hit into an `error` with that `errorKind`. In spot mode the side-wall `edgeRisk` and the old `targetRisk` are not added (the geometry decides); the skill error roll stays.
- Ellipse = the real spread; it turns orange from 5% and red from 15% out chance (`targetMissChance`, analytic) and shows "OUT n%".
- Measured (4000 hits each, Dani vs Bruno/Ines, back formation): lob fresh: middle 6%, (3.5, 8.5) 7%, corner (4.3, 9.2) 22%, corner on 10% guts 48% errors; bounce shot corner tired 51%; bajada fast corner tired 80%. Winners like-for-like (same defender): spot vs directions within a few points (cross 24% vs 25-28%, parallel 16% vs 18%); an earlier "62% winners" was a measuring mistake (target on the weaker defender's side with the parallel direction's attack).

## v0.118: no jump when a ball comes off the glass towards the net
- A hard ball (bajada fast and others, after the back glass with a high/mid rebound) could fly back past the receivers towards and even over the net before the point where it was played; `clampHit` then moved the hit point back to 0.5 m from the net, so the last step of the path jumped 1 to 2.7 m (it looked like a drop of half a metre or a metre in the TV view). `SimOpts.playZ` (from `buildFlight`): the hit window of `simulateAfterBounce` ends before the ball leaves the receivers' half on the net side, so the player (at the net) takes it out of the air there. Checked over 16,200 rally flights (both sides, all rally shots, positions, glass on/off, rebound classes): 77 jumps before, 0 after; no hit point above 2.7 m.

## v0.117: aiming at a spot hits the spot
- Bug in v0.116: the tap used `pointer.x/y`, which are in the canvas's resolution (`HD_SCALE` 2, the camera zooms it), so every point was read twice as far from the top-left corner (a tap left of the middle could land on the right, a tap deep in the court near the net). Now `pointer.worldX/worldY`. Checked in the browser: a tap deep on the left gives target (-4.6, 8.2 m) and the ball lands there (with the accuracy spread). Note for other scenes: use world coordinates for pointer positions.
- Kept as before: a weak lob (forced by pressure, `nextBall` sets `landDepth`) still falls short of the chosen depth; the x is kept.

## v0.116: aiming at a spot (test mode, switchable)
- **Settings > AIM:** `settings.aim` 'directions' (default, as before) or 'point' (testing). Switch any time; the owner tests 'point' and decides later which one stays.
- **Point mode** (`MatchScene.showTargetMenu`): after choosing the shot the heat map of the opponents' reach is shown (without the three direction markers); touching the opponents' half shows a ring and an ellipse of the likely spread (colour = reach there), dragging moves it, letting go hits. Shots with a fixed target (smash x3/x4, rulo) keep the old menu. The direction passed to the engine (attack, risk, hesitation) is the one whose usual landing point is nearest to the spot.
- **Engine:** `HitOptions.target` {x, depth}: `targetLanding` (court.ts) rolls the real landing point around it (triangular, `TARGET_SPREAD_X` 0.6 m, `TARGET_SPREAD_DEPTH` 0.9 m at accuracy 5, scaled by `aimSpreadMul`, tiredness included); `targetRisk` adds error risk for a spot right behind the net or at the back glass (side walls already have `edgeRisk`); reach is measured at the rolled point; the defender nearer to it plays the ball. Without `target` nothing changes (CPU, directions mode, tests).
- `unproject` in `camera.ts` (screen -> floor), tested.

## v0.115: Por Cuatro always leaves over the back glass
- A winning Por Cuatro (`exitVia: 'back'`, not `reboundBack`) went out sideways in ~7% of cases (low, through a side opening, after a sharp diagonal from a corner) and over the hitter's own half in ~4% (the fallback "any exit" in `buildFlight`). Its aim is now straightened so that the ball's line meets the back wall within `X4_BACK_X` 3 m of the middle (`buildFlight`, after the ±2.6 m clamp). Checked over 1404 flights (both sides, hitter x -4..4, 3 depths, landX -4.5..4.5): 100% over the back glass, `reboundBack` unchanged. Visual only (the engine's result does not depend on the path).

## v0.114: characters stage D, emotions
- **Reactions after a point** (`reactToPoint`, ~0.4 s after it ends or when the ball has stopped): the winner of the point pumps a fist (`fistSteps`), his partner a smaller one; a pair standing within 3.4 m slaps hands instead (`highFiveSteps`, the hand on the partner's side, a star at the hands, `slapFx`). The player who made the error or double fault holds his head, then drops his shoulders (`frustrationSteps`); the other losers drop their shoulders (`disappointSteps`), an exhausted one puts his hands on his knees (`tiredSteps`). `MatchScene.react` (not over a stroke; sets `reactUntil` so a plain return to ready does not cut it).
- **Celebrations:** a game won: rackets up and a hop (`celebrateSteps(false)`); the match: both arms up, two jumps, the losers hang their heads.
- **Fatigue:** `tiredness` (below a third of the guts bar, 0..1): the ready pose is lower with the head down (`tiredReady`), breathing deeper and faster (`stepBody(..., tired)`).
- **Eyes on the ball:** `Rig.setLook` turns the head towards the ball (eased, in steps of 0.5) while a player waits; not in a stroke, run or reaction.
- **Face:** `PoseSpec.mood: 'sad'` (front view: frown, brows up in the middle) in the losing reactions.
- Note: in the front and back views `lean` tilts the body SIDEWAYS; a forward bend is shown by the hips (`crouch`) and a lowered head (`head`).
- `Rig` keeps the raw pose apart from the look and head lag it adds (`raw`), so a look does not stick.

## v0.113: characters stage C, footwork and contact
- **Lunge** (`lungePose` in rig.ts): a run longer than `LUNGE_FROM_M` 2.4 m ends in a lunge (full 2.4 m further): front foot planted out on the run's side, knee over it, back leg stretched from its hip (worked out from the leg length), hips low, body leaning in. A ball the defender cannot reach (winner, ace) always ends in a full lunge. `MatchScene.planLunge` / `lungeOf` (direction in the picture's own x, mirrored for the front view); the stroke keeps the lunge's legs until the recovery (`withLegs`, `strokeSteps(..., legs)`).
- **Ball height:** `forHeight` bends the knees and lowers the racket for a low ball (below 0.75 m), stretches up for a high one (above 1.2 m); used for the prep (`loadPose(name, height)`), the arrival pose and the stroke; `MatchScene.hitHeight` from `flight.hitH` (1 m for a ball off the back glass). Serve: low.
- **Split step** as a pose sequence (`splitSteps`: feet together in a small hop, landing wide and low, ready) with a 7 px jump, for the receiving pair when the opponent hits (not while they are running). The old `hop` is gone.
- **Contact:** the ball stays on the racket for `HIT_STOP` + 60 ms before it flies (not on a serve; the flight and its impact effects start that much later); `hitFlash` at the racket: a flash for every hit, plus a ring and sparks for hard shots (speed / smash).

## v0.112: characters stage B, the rig in the match
- **Live rig** (`src/art/rig.ts`, tested): `Rig` per player builds the pose every frame: `to` (glide with easing), `play` (a sequence of steps), `drive` (follows a changing pose: run and shuffle cycles, smoothed with a 45 ms time constant); the head trails the racket hand (`PoseSpec.head`). `loadPose` (wind-up beyond the prep pose; the smash is loaded on the left leg), `strokeSteps` (60 ms ease-in snap to the hit pose, 50 ms hit-stop, overshooting follow-through, settle, ready), `smashSteps` (in the air after a take-off from the LEFT leg with the right knee up, landing on the left foot first). `poseSignature` decides when a picture must be drawn again; `racketEnds` feeds the smear.
- **MatchScene** draws each player into his own `CanvasTexture` (`rig:<id>`, 0.55 px/unit near pair, 0.42 far pair) in `drawRig` when the pose signature or the view changes; `stepRigs` (from `update`) has a budget of `RIG_BUDGET_MS` 6 ms per frame, players take turns. The pose textures, `prewarmPoses`, `warmQueue` and `blendTo` are gone. Run / shuffle phase follows the distance run (`RUN_CYCLE_M` 1.7, `SHUFFLE_CYCLE_M` 0.9) instead of a clock. A smash is a real jump (`jump`: 24 px, 330 ms, quick take-off, slower fall) with a small camera shake; the serve is a forehand stroke without a jump. Measured in headless Chrome: ~1.4 ms per picture, ~1.3 pictures per frame in rallies.
- **Pose fixes (owner's review):** seen from behind, an arm whose hand crosses to the left half of the body is in front of it (hidden by the torso), override `PoseSpec.front`; front view: `racketBehind` puts the racket of an over-the-shoulder follow-through behind the head. `bhFollow` now ends over the RIGHT shoulder (it ended over the left one and looked like hands on the back). `smashHit`: left leg straight down, right knee up. `ovFollow` (bandeja/vibora) cuts across to the left side. Run cycle: `runFrame(frame, profile)`: profile with a long stride, foot in the air only on its way forward (it moved backwards in the air before), heel kick, knee drive, arm pump; front/back view with knees driven up in turn and arms pumping up and down. Shuffle: the lifted foot now moves the way the player goes.
- `proto/rig.html` shows "before (v0.111)" against the game's rig (it uses the same `rig.ts` sequences).

## v0.111: characters stage A, weight and momentum
- `src/art/bodyDynamics.ts` (pure, tested): per player springs for lean (into the run, back when braking: `LEAN_PER_SPEED`, `LEAN_PER_ACCEL`, max 0.24 rad), squash and stretch (volume kept), step bob, breathing when idle; `runEase` is the run's position curve (trapezium speed: 18% accelerating, 30% braking) replacing `Sine.easeInOut` in `movePlayers` (same durations, so the engine timing is unchanged).
- MatchScene `update` -> `stepBodies` measures each player's feet on the screen (metres via `p.scale`), steps the body and re-places the sprite (`placeView` applies rotation about the feet, scale and bob). Kicks: crouch before a chaser starts, stretch on a hit, take-off/landing on the smash hop. `brakeDust`: two sand puffs when a fast run stops.
- Measured in a rally: lean up to 0.25 rad, scaleY 0.95..1.07, ~14 hard stops.
- **Stage B prototype: `proto/rig.html`** (`src/proto/rig.ts`, second Vite input, published at `/proto/rig.html`). Top panel = today's animation (pose pictures, 3-step `blendTo`, run frames every 62 ms, sine glide); bottom = the same toon rebuilt every frame from keyframes: anticipation (wind-up beyond the prep pose), ease-in snap, 50 ms hit-stop, overshooting follow-through, racket smear, body springs, continuous run cycle with a braking pose and dust, smash with a load, a real jump arc and a knee-bending landing, waiting with toe bounce and head following the ball. Clips: run + brake, forehand, backhand, smash, waiting; slow motion; hero (back) / rival (front) view.
- `PoseSpec.head` (optional shift of the head, lerped by `mixPose`) for head lag.
- Cost measured on desktop Chrome: 0.38 ms to build + draw one figure. In the game a live rig would mean a canvas texture per player re-uploaded each frame (or a cache of quantised poses); to be measured on a phone before deciding.

## v0.110: the hero's side of the court
- `Profile.heroSide` ('left' | 'right', default left), `heroLane`, tested. Default is set on the HERO screen (row "I PLAY ON THE", the stat rows are 4 px tighter to make room); `makeSideSwitch` in `theme.ts` is the shared switch.
- Before every match: the tournament pre-match screen (BracketScene) has the switch; a quick match has it on the coin-toss panel (it restarts the scene; not offered in tournament matches because the match's boost is consumed when the scene is created).
- MatchScene: `HUMAN_IDX` is now a variable set from the profile; `TEAMS[0]` is `[partner, hero]` when the hero plays on the right; the team label, the first server (`serverIdx`) and the guts boost use it. The hero still walks to the serving lane for his serve (first serve from the left lane) and back.
- Free practice (hidden) uses the same side.

## v0.109: lobs never win by themselves, TROPHIES on HERO (on top of v0.107 trophy cabinet)
- One cup per city + division of the calendar (35, `CUPS` in `career/cups.ts`): gold for a title, silver for losing the final (not for a withdrawal before it). Stored in `Profile.cups` (`CupShelf`: gold/silver counts, last season) and `Profile.cupClaims`; filled in `careerFlow.finish`, which returns `cup` and `cupBonuses` (also in the ResultScene payload).
- Challenges (`src/data/cups.json`): golds of a whole division, of a region (cities) or a number of different golden cups (10 / 25 / 35); **only gold counts** (owner's choice). Each pays coins + gear/premium packs once.
- Art: `src/art/cupArt.ts` draws a cup procedurally (shape by division tier, gold/silver/locked metal, ribbon in the city's court colour, emblem per city from `cups.json` `symbols`); paint it inside `bakedShape`.
- `CupsScene` (title menu TROPHIES): 3x4 grid per page, grey until won, tap for details, SETS view with progress, button to ACHIEVEMENTS (the old trophies screen, now titled Achievements). ResultScene shows the cup and the first set bonus.
- HERO screen has a TROPHIES button (the cabinet and achievements go back to HERO when opened from there).
- Lobs (v0.108 first tried "never a winner when in reach", `LOB_OUT_OF_REACH`; replaced in v0.109): **a lob is never a winner by itself** (`resolveHit`, `LOB_APEX` 3). The reach is measured from where the defenders stood when the ball was hit, but a lob (plus bounce and glass) takes 2-4 s and they are running meanwhile, so the owner saw lobs into a corner score while the opponent was already there. A good lob still builds pressure (`pressure` of the next hit); points come from the answering mistakes. Lob flight time adds up to `REACH_LOB_TIME_MAX` 1.6 to the reach (heat map). CPU sim: rally_lob winners 4.7% -> 0%, average rally 6.3 -> 6.7 hits, 13% -> 16% rallies of 12+.
- Cups of tournaments won before this version are not recorded.
- Ball leaves a side wall inwards (por tres fix from v0.106.1).

## v0.106: lag at the coin toss, CPU pause, hero gender, letterbox colour
- Coin toss: the coin is two pre-rendered textures (`ensureCoinTexture`), not shapes tessellated every frame.
- Pose warm-up is a queue (`warmQueue`, `runWarmQueue` from `update`): about 4 ms of drawing per frame, essential poses first. `blendTo` no longer draws in-between pictures during a rally (it queues them and skips the step). `toonPoseKey` tells whether a pose texture exists.
- `CPU_DELAY` 56 -> 28 ms, partner/opponent next-hit delay halved (it was ~0.12 s in total already; ball flight speed is unchanged, ask the owner if they meant that).
- Hero gender: `Profile.gender`, `heroLook`, `withGender`, `HERO_DEFAULTS` (players.json `heroDefaults`: Dani/Thunder male, Lena/Blaze female). MALE/FEMALE buttons on the HERO screen; a default name follows the gender, a custom name stays.
- The dark band above the scoreboard is the letterbox of phones taller than 9:16 (FIT scaling). The page background now takes the colour of the arena's top edge and of the command panel during a match (`paintLetterbox`). A real taller logical height would need a layout pass (not done).
- Por tres fix: a ball that meets a side wall almost along it (after the back glass) now leaves it with at least `SIDE_MIN_INWARD` 1.4 m/s inwards (`ballPath.ts`), so it no longer drops straight down along the glass and looks outside the court. Shot sim unchanged.
- 385 tests.

## v0.105: reach step 2 (time of flight) and the real positions of the players
- **Real positions**: `HitOptions.positions` (`ReachPositions`: both defenders and the hitter). `reachAgainst(..., at)` measures the reach from where the players really stand; without `at` (CPU simulation, tests) it still uses the places of the formation (`restPos`). `MatchScene.reachPositions()` passes `this.pos` into every `stepHit` and into the reach hints, so the engine and the screen no longer disagree about who is "in reach" (the suspected cause of "the opponent seemed to have it and did not play it").
- **Time of flight** (`court.ts`): `flightTime(speed, apex, dist)` (an arc counts at least its free-fall time) and `reachTimeFactor` = (t / 0.8)^0.35 kept in 0.8..1.3 scale the defender's radius: a slow or high ball can be run down, a hard flat one cannot. Without a hitter position the run is assumed `REACH_DEFAULT_RUN` 16 m. First tries (exponent 0.6, 0.7..1.5) shifted shots too much (volley winners 8% to 15%, bajada_slow 19% to 9%, dejada 7% to 2%).
- **Retuned `winnerMargin`** so the winner rates are back near the old ones (CPU sim, default teams): volley 28 (8.3%), bounce_shot 26 (12.3%), bandeja 22 (20%), bajada_slow 26 (20.7%), dejada 24 (6.9%), bajada_fast 62 (11% winners, 25% errors, cross vs net still below 40%). Vibora 47% winners (was 41%). Average rally after the serve 6.3 (default teams), 8.0 (even 4v4).
- Tests: time factor, a defender away from his formation spot, a far hitter gives more time.

## v0.104: Hard Glass serve, weekly dot on the Daily screen, reach heat map
- **Hard Glass**: new `ShotDef.aceMargin` (default `ACE_MARGIN` 48), `aceMargin 56` and `pressureMult 0.8` for hard_glass. Aces when the receiver bounces: 20% to 3% (with the CPU's receive choice 5% to 1%); the hero wins 67% to 65% of in-serves and 28% to 23% of those points end within 2 hits (the other serves are 22-25%).
- **Daily screen**: the WEEKLY CHALLENGES button gets the same pulsing red dot as the main menu when `weeklyWaiting`.
- **Reach hints** (`drawReach(shot, aim)`): the red circles around the opponents are replaced by a heat map of their half, baked once into a texture (`bakedShape`, 0.34 m cells, alpha 0.42): green = a gap, yellow = stretched, red = within reach (`reachAgainst` per cell). The landing markers stay.

## v0.103: harder opponents each round, vibora, CPU shot choice, one tournament summary, less CPU work per frame
- **Tournament difficulty** (`toughen` in `tournament.ts`, `roundBonus 0.45` in `divisions.json`): the hero's opponent in round r gets +0.45 x r attribute levels (whole part to every stat, the rest to a fixed share of them); the field's own ratings spread +-0.8 (was +-0.5). Average opponent rating by round, regional: 4.4, 4.9, 5.5, 6.0 (it was flat); the top divisions saturate near 10.
- **Vibora**: flight speed 27 to 22, side spin 1.3 to 1.9.
- **Lob cross check**: a lob is never a winner by itself (0% in all formations); points after it come from the CPU's reply. The CPU used to pick the fast bajada (30% error) as often as safe shots, so replies to lobs ended in errors ~9%. `pickHit` now scales shot weights by `max(0.35, 1 - risk x 2)` (`RISK_AVERSION`), ~6-7% now. The case "the defender seemed in reach but did not play it" could not be reproduced in the logic; the engine takes the defender's position from the formation spots (`restPos`), not from the real positions on screen, which can differ (see reach step 2).
- **Result screen** after a tournament: one card with PRIZE (placing), MATCHES (n) and TOTAL (coins, XP), then the level bar. `rewardRow` got `left` and `gap` options.
- **Lag** (coin toss, shots): Phaser triangulates every Graphics again on every frame (earcut was ~4 ms/frame on desktop). `bakedShape` in `theme.ts` paints a shape once into a RenderTexture (HD_SCALE x pixels, `repaint` for changes). Used for themed buttons, the match control sheet, scoreboard, games boxes, guts bars and the match menu buttons. Headless software-GL run: frames in 9 s 95 to 155, earcut and Graphics renderer time ~240 ms to ~16 ms. Other scenes still use plain Graphics cards (not time critical); texture uploads (texImage2D, ~2 ms/frame) remain.

## v0.102: bajada fixes, tournament bracket as a tree
- **Bajada winners** (`noReboundBack` on bajada_fast and bajada_slow): the ball no longer comes off the back glass and returns over the net. `buildFlight` damps the back-wall rebound (`backDamp` in `simulateAfterBounce`, tried 0.7 down to 0.08) until the ball stays at least 1.5 m beyond the net on the receiving side. A rare exit through a side opening near the net remains (still on the opponent's side).
- **Bajada balance**: high speed `winnerMargin` 32 to 56, low speed 24 to 30. Vs players at the net (hero at the back, `ignoreRequires`): fast was 67/75/80% winners (parallel/cross/middle), now 65/20/39%; vs mid-court players 64/16/55 now 12/0/1; errors unchanged (33/25/20%). Slow vs net 68/8/38 now 43/0/19. Parallel stays high against net players (reach floor). Test: cross vs net below 40%.
- **Bracket view** (`BracketScene.drawTree`): the list of pairs is replaced by a tree, one column per round, winners move right, the hero's path and slots are orange, unplayed rounds are empty boxes; names are shortened (`Orte/Duar`) so 16 pairs fit 360 px.

## v0.101: por tres / contrapared fixes, dejada balance, GEAR stats, coins open the shop
- **Contrapared** is only played off the glass: `requires.formations` is `["back"]` and `buildContrapared` clamps the wall hit to `CONTRAPARED_GLASS_END` (16.4 m), so never off the mesh.
- **Por tres** (smash_x3): `winnerMargin 8`, `noReboundBack`. Every winning por tres uses `scriptedSideExit` (bounce, back glass with spin, out over the side glass). Strongly level dependent (5v5 ~69% winners, 5 vs 7 ~0%).
- **Nothing lands on the crowd**: `OUTSIDE_LIMIT` in `ballPath.ts`; `buildCoast` keeps the ball within ~3 m outside the court (`OVER_FENCE_KEEP`). Leftover fixed in v0.115 (smash_x4 exits).
- **Dejada**: the reach model had pushed it to 83-91% winners vs back defenders; `winnerMargin 30` now gives ~49% vs back and 6-14% vs mid.
- **GEAR**: stats table (real totals incl. gear) next to the hero; tapping a model previews the change (green/orange deltas), WEAR/REMOVE button on the row wears it. The set text moved above the sheet (no longer hidden).
- **Coins**: tapping the coin pill on any screen opens the shop (`coinPill` in `theme.ts`; not in the shop, not during a tournament). The shop's back button returns to the screen it was opened from.

## v0.100: reach of the defenders and shots hit from above
- **Reach (engine, `court.ts`, `point.ts`, `engine.ts`):** the defenders now have a reach. `reachRadius(speed)` = 2.2 + 0.14 x speed (about 2.9 m at speed 5). The ball comes down at (landX, nominal depth); `reachGap` is the distance to a defender at his rest place (`restPos`, depth counts 0.6), `reachFactor` keeps his whole defence within 0.5 radius and takes it down evenly to 0.55 at 1.5 radii (`REACH_*` constants). `reachAgainst` (in `point.ts`) takes the nearer defender; a lob never goes below 0.75; fixed-aim shots (smash x3/x4 over the fence, rulo) are 1. `resolveHit` multiplies the defence by `reach` (new optional `HitInput.reach`). Serves are not affected.
- **Balance** (`scripts/simShots.ts`, CPU against CPU, 20k points): average rally after the serve 7.6 to 5.2 hits (default teams), 8.3 to 7.3 (even teams); the CPU aims at gaps, so it uses the reach too. Constants were tuned with a grid over base, per speed, full, far, min and depth weight; the rally got shorter by about a third. Step 2 (reach from the time of flight: speed x time) is still to do.
- **Aiming UI** (`showDirectionMenu` in `MatchScene.ts`): `reachMap` / `drawReach`: the opponents' comfortable reach is shown as soft red areas on the court and each direction has a marker where it lands: green = a gap (the opponents keep under 75% of their defence), yellow, orange = right at them (97% or more); the direction buttons are tinted the same way (green / white / orange). Not drawn for fixed-aim shots.
- **Shots from above:** `ShotDef.downward` (volley, dejada, bajada fast and slow, bandeja, vibora, smash x3 and x4). New poses `fhv*`, `bhv*` (racket raised before the shoulder, the stroke ends below the hand: volley, dejada, bajada) and `ov*` (overhead on the ground, no jump: bandeja, vibora); the smash jumps as before; the hop now only for smashes and serves. Players at the net wait in the volley poses. Bajada is now hit from above too (still from the side of the ball).
- **Flight:** a downward ball that the opponent takes out of the air (net block or air take) lands `DOWNWARD_CARRY` = 1.1 m behind his place (`ballPath.ts`), so it comes down steeply at his feet: a volley from 1.6 m used to be taken at 0.86 m (belly height), now below 0.65 m; the ball's arrival height for such a block is 'low' (`point.ts`), a flat fast ball is still 'mid'.
- Tests: reach (factor, speed, middle and short balls, lob floor), downward flights, block heights; the pair balance test is looser (0.38 to 0.62; the left player has always hit about 43%).

## v0.99.1: rest after a game
- `GAME_BREAK_RECOVERY_MUL` = 2 (`engine.ts`): the recovery after the last point of a game (the "set" of the owner's talk; a match is first to 2 games) is doubled: 4 guts at stamina 5 instead of 2 (still scaled by stamina and by the hero's recovery bonus). Used in `endPoint` of `MatchScene.ts` when `awardPoint` reports `gameWon`.
- **Finding for the reach discussion (not changed):** the engine has no spatial reach. `resolveHit` compares the attack score with the defender's stat-based defence; the aimed landing point (`landX`, depth) only adds edge risk; the "gap in the set-up" is used by the CPU to choose an aim point but does not change the defence. So a ball aimed into an empty corner is defended exactly like one aimed at the defender. See the proposal in the chat of 2026-11-24 (reach by distance of the aim point from the defender).

## v0.99: side-step shuffle and a head that follows the ball
- `PoseSpec.look` (-1..1, in the picture's own sideways direction): the head (and the hair behind it) turns up to 7 degrees and shifts 5 units (`headGroup` in `character.ts`; front and back views; `mixPose` blends it). Not in the profile view.
- `shuffleFrame(frame, dir, look)` (`SHUFFLE_FRAMES` = 4): a low, wide stance, feet alternately lifting and moving in the direction, a small lean, racket in front. Used by `movePlayers` for every non-chaser who moves more sideways than forwards (`setShuffleFrame`, `shufflePose`: the front view is mirrored, so directions and look flip there); `lookToward(id)` turns the head towards the ball when it is more than 1.3 m to the side. Everybody else (and forward or backward moves of non-chasers) still uses the run cycle in the team view.
- `prewarmPoses` also draws the shuffle pictures (4 frames x 2 directions x 3 looks per player).
- Tests: shuffle frames differ by frame, direction and look; `mixPose` blends look.
- **Still to do for 3b:** braking and lunge when a chaser stops, squash and stretch, crossing hands in the run cycle, a 3/4 view for diagonal runs, the head follows the ball also in a standing ready pose and in profile.

## v0.98: players keep their eyes on the ball; split step
- **Facing while moving** (`movePlayers` in `MatchScene.ts`): only a *chaser* (a player with an end pose, i.e. the one who is going to hit, or the defender in `chaseBall`) turns to run (profile for sideways, front or back otherwise). Everyone else (partner covering, pair returning to its places, hitters following their shot, formation changes) shuffles in his team's view (face to the court and the ball) and never turns his back on it. New optional parameter `chasers: string[]` (default: the ids in `endPose`).
- **Split step:** when a rally ball is hit, both opponents hop 5 units (`hop`) 40 ms later if they are idle.
- Known limits: the head does not turn towards the ball (front and back views have a fixed head); a near-team player facing the net while the ball is behind him (a lob that bounces over him) still faces the net.
- **Still to do for 3b:** braking and lunge when a chaser stops, squash and stretch, crossing hands in the run cycle, a 3/4 view for diagonal runs, a head that follows the ball.

## v0.97: less work per frame (lag on a phone, Motorola Edge 60 Pro)
- **Measured** (headless Chrome, CPU profile and per-frame timers; the GPU of a phone cannot be measured here): per frame the match re-drew Phaser `Graphics` that are triangulated on the CPU (earcut): 4 player shadows, the ball shadow and ring, 14 trail circles, 4 rounded guts bars (3 to 4 shapes each); it redrew and re-uploaded the 96 px ball texture every frame; and pose textures were drawn lazily in the middle of a rally (about 2.5 ms each on a desktop, 3 views now).
- **Fixed:** shadows, ring and trail are pooled images of tiny flat textures (`ensureFlatTextures`, `SHADOW_KEY`, `RING_KEY`, `DOT_KEY` in `hdTextures.ts`); the guts bar is drawn around its own origin and only redrawn when the width changes (`barShown`); the ball picture is redrawn at most every 50 ms; `prewarmPoses` draws all poses of the team view and the run cycle (team view and profile) two per 16 ms tick during the coin toss; `powerPreference: 'high-performance'`.
- **Result:** logic time per frame in a match about 3.2 ms down to 0.9 ms (after the prewarm), no vector shapes triangulated per frame. Render submit time (about 5 ms headless) is unchanged.
- **If it still lags:** next suspects are GPU fill rate (the 720x1280 canvas, full-screen alpha layers, the additive ball glow), text objects, and the number of textures (about 180 in a match); try `HD_SCALE` 1.5 for a test, and look at `chrome://inspect` remote profiling on the phone.

## v0.96: profile view for sideways running
- `ToonView` now has `'side'` (profile, facing right): `buildSide` in `src/art/toon/character.ts`, built from the same `PoseSpec`s as front/back (stride from the ankle offsets x2, knees bend forward, near arm with the racket, far arm and leg shaded, racket narrowed and tilted up when held in front so it does not cover the face, all hair styles, band, cap, wristband, skirt).
- `toonViewOf` in `MatchScene.ts` returns `'side'` for facing left/right; `showSprite` mirrors the front view and the profile when facing left. `movePlayers` already sets left/right facing for mostly sideways moves, so runners are shown in profile; they return to the team view when they stop. The rulo already turned the player sideways and now shows the profile too.
- Tests: all hair styles in all three views, profile differs from front/back. Pose sheet: `npx vite-node scripts/poseSheet.ts you:0 side /tmp/side.html`.
- Not done (next for characters): split step, braking, lunge, squash and stretch, racket follow-through variants, crossing hands in the run cycle, a 3/4 view for diagonal runs, prewarming the profile textures.

## v0.95: real openings in the side walls (replace the v0.94 "door")
- **What a real court has** (FIP Rules of Padel, 2026 edition, and the LTA court guidance; summarised on padel-rules.pages.dev): access is in the **side** walls, never the back walls, symmetric about the centre, one or two per side, with or without a door. Single: 1.05 to 2.20 m wide, 2.00 to 2.20 m high. Double (each): 0.72 to 1.10 m wide, same height. Without a door a beam or duct lies on the floor in the opening; handles are outside; posts and the net post are padded (at least 2 cm). Out-of-court play (tournament courts, two openings per side, free space outside at least 3 m deep and 4 m either side of the net, 3 m high): a ball that **bounced in the receiver's half** and leaves through an opening or over a side wall ("por 3") stays in play: the receiver may chase it until it bounces a second time or touches something outside, and must return it so that it bounces in the opponents' court (over the net, round the net post, touching the net or posts is allowed). Over the back wall ("por 4") the point is lost even then; a ball that leaves without bouncing in the receiver's half loses the point for the hitter. Only one of a pair plays the ball. A served ball that bounces in the box and leaves through a door is a fault on a court without out-of-court play, otherwise the receiver may chase it. Above 0.92 m a player may touch the door post (not the net).
- **Now in the game:** `SIDE_OPENINGS` in `src/art/walls.ts`: two openings per side, z 8.85 to 9.85 and 10.15 to 11.15 (symmetric about the net, net post between), 1.0 m wide, `OPENING_HEIGHT` 2.05 m, in the mesh-only part of the wall; `isSideOpening(z, h)`, `openingsIn`. Drawn in `arenaHd.ts`: no mesh in the opening, mesh above it, a beam on the floor, padded dark-blue posts, the net post stands between the two openings.
- **Ball physics:** `sideWallMaterial` in `ballPath.ts` returns 'out' inside an opening, so a ball that reaches the wall there flies out ('out' event) and the existing code for balls leaving over the fence takes over. In 6048 simulated rally flights none left through an opening (the rally shots do not hit the wall near the net); only a faulted serve can now roll out through one (test `serve faults stay in the court` allows exactly that).
- **Not done (needs an engine design, belongs with the special shots):** the rules above as play: a ball that bounced in the receiver's half and leaves through an opening stays in play; the receiver runs out through the opening, returns it over the net or round the post, and runs back (players, formation, the choice of a shot, CPU behaviour, camera, animation). Today the engine decides every point before the flight is drawn; a ball that leaves through an opening is only a picture. Players still stay inside the court.
- Tests: `walls.test.ts` (openings symmetric, 0.72 to 1.10 m wide, 2.0 to 2.2 m high, in the mesh part; `isSideOpening`).

## v0.94: entrance doors on the court and item pictures in pack opening
- **(Replaced by v0.95: a padel court has open gaps, not doors.)** Doors (visual only): `SIDE_DOOR` in `src/art/walls.ts` (z 11.5 to 12.5, 2.05 m high, in the mesh-only part of each side wall, on the near side of the net); `door()` in `arenaHd.ts` draws a dark gap, bars, steel frame, hinges and a gold latch on both side walls. Physics, ball paths and shots are untouched: the ball treats the door like the rest of the fence. Running out through the door comes with the special shots, after the shot physics, characters and movement are settled (owner's order: physics first, then characters and movement, then special shots).
- **PackScene** shows the item with `drawGear` (rarity colour frame as before). The shop itself only lists packs, so it has no item pictures to change.
- Tests: `walls.test.ts` checks the door lies in the mesh-only segment (358 in total).

## v0.93: real item pictures in the collection
- `src/art/gearArt.ts`: `drawGear(g, item, cx, cy, size)` draws a shirt, shorts, shoes, racket (head shape of the item, strings) or bag in the colour of the item with the accent of its brand (`brands.json` colour 4); `shade` mixes a colour with white or black.
- **CollectionScene**: every tile shows the item. Owned: full colour, tile tinted by rarity with a rarity bar and the bonus under the picture, a WORN tag on the one in use. Not owned: the picture at 36% opacity on a pale tile with its LVL. Tiles are 76 px high now.
- **GearScene** rows use the same pictures (faded when not owned or the level is too low). Slot buttons and the other icons are unchanged.
- Not done: the shop and pack screens still use flat icons; there is no test for the drawing (visual only).

## v0.92: nicknames, editable hero name, retirement wording, XP icon and animated XP bar
- **Nicknames**: `PlayerDef.nick`; data in `players.json`, `partners.json` and `opponents.json` (`nicks`, keyed by first name; `makePlayer` looks it up). `src/game/names.ts`: `cleanName` (safe Title Case, max `MAX_NAME` 10 / `MAX_NICK` 14), `withNick` (`Adam "Anvil"`). Shown in the face-off (two lines, one per opponent), the rival bubble (`rivalTalk` option `nick`), the title plate, the HERO screen and the partner cards. In-court labels and the scoreboard still use first names only (no room).
- **Hero name**: `Profile.name` / `Profile.nick` (defaults Dani / Thunder, sanitized), `heroFrom` applies them. `NameEditScene` (EDIT button on the HERO card): on-screen keyboard plus physical keyboard, first key replaces the old text, Tab/Enter switch fields. The world ranking row uses the hero's name.
- **Retirement**: the walkover wording is gone; giving up a match is "RETIRE" (dialog RETIRE FROM THE MATCH?, result RETIRED, THE OPPONENTS WIN BY RETIREMENT, `retired` flag in `ResultData`, `endMatch(winner, retired)`). The old "games when you stopped" line is removed. The match menu button text is centred.
- **XP icon**: `drawXp` (white star on a blue disc) and `rewardRow` (icon plus amount, centred) in `theme.ts`; used for the tournament prize, the matches row and the HERO and title XP bars.
- **XP bar on the result screen** (`ResultScene.xpBar`): starts at the XP before the tournament and fills (1.5 s) to now; over a level-up it fills, the label flashes LEVEL UP! and it goes on in the new level.
- Tests: `names.test.ts` (357 in total).
- Not done: nicknames in the match HUD; nicknames of the world ranking pairs; renaming the partner.

## v0.91: sounds and the way out of a match
- **Sounds** (`audio.ts`): `coinFlip` (rising glitter at the throw) and `coinLand` (two bright tings) in the coin toss; `type` (a very quiet 18 ms tick) in `speech.ts`, every second letter, not for spaces, pitch varied. `sfx(name, pitch = 1)`; `STYLE` table sets wave and gain per effect.
- **Quick match / practice**: the button says GO TO MAIN MENU, tap twice (SURE?), then `leaveTo` fades the camera to the light menu colour (380 ms) before `TitleScene`.
- **Career match**: before the coin is called the button is TOURNAMENT MENU (back to `BracketScene`, the boost of the match is given back from `inventoryBefore`). After the call it is END THE GAME, which opens `ConfirmScene` (a generic yes/no scene over a paused scene; the answer comes back as an event on the scene underneath) and on YES calls `endMatch(1, true)`.
- **Walkover**: runs through the normal career pipeline (loss recorded, tournament result, daily/weekly facts) but pays no XP and coins; `ResultScene` gets `walkover` and shows FORFEIT and THE OPPONENTS WIN BY WALKOVER; the rival bubble is not shown.
- `over` flag in `MatchScene` stops a second `endMatch`/exit.
- Not done: a forfeit still counts the games played so far only as a display; no penalty beyond the loss and the lost fee.

## v0.90: local rankings and records (world and gamification), ready for online later
- **RankingScene** (button RANKS on the Career screen, next to MAP): tabs WORLD, RECORDS, ONLINE.
  - **WORLD** (`src/career/ranking.ts`): a field of 60 CPU pairs (surname pairs from `opponents.json`, deterministic) whose points follow the season: `SEASON_POINTS` 2200 for the best pair, weaker pairs less (strength 1 down to 0.06), a luck factor 0.85 to 1.15 per pair and season, half carried to the next season (`rankCarry`), earned linearly over the 24 weeks. The hero is inserted by his ranking points; on a tie he is after the CPU pairs (a new hero starts last, #61). The list shows the top 8, or the top 6, a gap and the hero with the pair above and below (`visibleRows`). Retune `SEASON_POINTS` after play (compare the hero's points at the end of season 1 and 2 with the CPU leaders).
  - **RECORDS** (`src/career/recordsView.ts`): 13 rows (matches, win rate, streaks, shutouts, longest rally, most aces and smash winners in a match, titles, ranking points now/best, world position now/best, level). Every row has an `id`; an online board can use the same ids.
  - **ONLINE**: a locked tab with a COMING SOON card. `RankingSource` in `ranking.ts` is the seam: `WORLD_SOURCE` (computed here, `available: true`) and `ONLINE_SOURCE` (`available: false`, `load` rejects). A server version only has to return `RankRow[]` (`pos`, `name`, `points`, `you`) and set `available`; the scene will then need to await `load` (today the world tab reads `worldRanking` directly).
- **Records** (`achievements.ts`) got `bestRank`, `bestPosition`, `maxAces`, `maxSmashes`; `recordMatch` takes them from `MatchScene` (aces and smash winners of the match, ranking points, and the world position when a tournament has just ended).
- Tests: `ranking.test.ts`, `recordsView.test.ts`, records tests updated.
- Not done yet: the data for a server (accounts, anti-cheat, name entry), per-division boards, monthly resets. Needs a decision before the online step: what is uploaded (only records and ranking points, no raw save), and how a player gets a name.

## v0.89: entry fee with a coin icon on the Career screen
- `CalendarScene`: the event buttons show the name on the first line and a centred row on the second: pairs, ENTRY FEE, a gold coin with the amount, and the status (TAP TO ENTER or why you cannot enter). `feeRow` in the scene, `drawCoin` in `theme.ts`.

## v0.88: owner fixes after v0.87 (navy court, talking rivals, coin-toss ball, better map)
- **Court colour:** the brick/orange theme `clay` is now `navy` (a dark navy court, `courtThemes.ts`; `cities.json` updated). Rome, Doha, Riyadh, Paris and Sevilla use it.
- **Rivals talk** (`src/speech.ts`, `rivalTalk`): the rival's head (portrait cropped at the chin, `addToonHead`) with a speech bubble; the line is typed letter by letter (clock-based, 34 ms a letter, so slow phones type at the same speed), the head bobs while he talks. PLAY MATCH in `BracketScene` opens a face-off overlay (`faceOff`: your next opponent, names, head and bubble; the first tap skips the typing, the next starts the match). `ResultScene` shows the after-match line the same way (small head on the left, bubble on the right) between rounds of a tournament.
- **Ball at the coin toss:** the ball sprite and its glow are hidden until `setBall` places them (they showed at full texture size in the top left corner before the first serve).
- **Map:** real coastlines (Natural Earth 1:50m through the npm package `world-atlas`, simplified with Douglas-Peucker 0.1 degrees and clipped to -110..70 E, -45..72 N, `src/data/land.json`, 47 KB; lakes and inland seas are drawn as holes). `worldMap.ts` now has two views: the world, and Europe when every tournament of the week is in Europe (zoom, so neighbouring cities are apart). `placeLabels` puts every city name beside its dot (above, below, right, left, then further away with a leader line) so that no name covers any dot or another name and all stay inside the card (tests for Paris/Brussels/Amsterdam and others). Dots are smaller in the world view (r 5) than in the Europe view (r 7).
- **Entry fee** in the map's tournament list: "ENTRY FEE" with the number and a gold coin icon (`drawCoin` in `theme.ts`). The Career screen buttons still show "FEE 40" as text.
- To regenerate the land data: in a temp folder `npm i world-atlas topojson-client`, take `land-50m.json`, convert with `feature()`, clip, simplify (the script was a 60-line Node file; the output format is `[{outer: [[lon,lat]...], holes: [[...]]}]`).
- Not checked on a device.

## v0.87: weekly challenges, rivals, city arenas, calendar map (world and gamification, steps 4 to 7)
- **Weekly challenges** (`src/career/weekly.ts`, `src/data/weekly.json`, `WeeklyScene`, save field `weekly`): three bigger tasks a week (Monday to Sunday, picked from 10 by the week, distinct stats), 150 coins each, bonus for all three: 250 coins + a gear pack. Same match facts as the daily tasks (`mergeFacts` in `daily.ts` is shared), career matches only. Reached from a WEEKLY CHALLENGES button in `DailyScene`; the DAILY badge on the title screen also waits for weekly rewards.
- **Rivals** (`src/career/rivals.ts`, `src/data/rivals.json`): the first opponent says a short line before the match (`BracketScene`, under the strength comparison) and after it (`ResultScene`, between rounds of a tournament only, where the progress block is empty). The line is picked from the rival's name (stable), so it does not flicker.
- **Arena per city** (`courtThemes.ts`, `arenaHd.ts`): besides the court, each theme tints the sky above the stands, the ground, the LED board, the spotlights and the crowd (fullness and strength). Still dark and calm, as the owner wanted in v0.78. Preview: a throwaway page that calls `renderArena(1, theme)` for every theme (see the git history of this note for the snippet idea: vite dev server plus headless Chrome).
- **Calendar map** (`MapScene`, `src/art/worldMap.ts`, `src/data/cityMap.json`): a stylised 2D world map, arrows move through the 24 weeks, the cities of the week's tournaments are big dots in the colour of their court, with a list below. Button MAP in `CalendarScene`. Rough hand-made continents; replace with better shapes if wanted. A real 3D globe is still a separate decision.
- Tests: `weekly.test.ts`, `rivals.test.ts`, `worldMap.test.ts` (every calendar city has a map position, a theme and a rival line pool).
- Scene screenshots: with `npx vite --port 5199` running and the dev-only `window.__game`, a Playwright script can open a scene (`getScenes(true).forEach(s => s.scene.start('MapScene'))`) and save a PNG.
- Not checked on a device. Retune after play: weekly numbers and rewards, rival lines (English, max 60 characters each).
- Not done yet: minigames between tournaments, local rankings, other audience per city (people, flags), real globe.

## v0.86: the serve ball in the server's hand, in front of the body
- Owner report: at the serve the ball is behind the player. It was put at the server's own court position (inside his body, 0.9 m up).
- `MatchScene.putServeBall`: before a serve (match and practice) the ball is held in the server's free hand: 0.5 m in front of him (towards the net) and 0.4 m to the side of that hand (opposite sides for the hero seen from behind and for opponents seen from the front), at waist height (padel serves are hit low, after a bounce). The pose of the serve preparation is `fhPrep` (racket back, free arm out) instead of the tennis-style `smashPrep` toss pose with the arm up.
- Not checked in a match on a device. The flight of the serve still starts at the server's court position, so the ball jumps about half a metre at the hit; if it looks bad, start `Flight` from the same spot (`ballPath.ts`).

## v0.85: more natural arms and legs (characters and animation, step 2)
- Owner report (after v0.84): arm layout still unnatural, the backhand looked as if the right arm was pulled behind the back, legs bowed out and looked comical; they should run on straighter legs and go a little lower at the hit.
- Reference (tennis, not padel): ready stance = feet a bit wider than the shoulders, knees only slightly bent, racket in front with both hands; running = upright legs; groundstrokes = bend the knees a little more at the hit; two-handed backhand = both hands on the racket, shoulders and hips turn toward the ball and both hands stay on the racket in the follow-through.
- Legs (`POSES`, `runFrame` in `src/art/toon/character.ts`): ankles are about 70 units apart instead of 90 to 100 (no more diamond-shaped knees); crouch: ready 10 (was 22), run 5 (was 16, cycle 2..8), strokes 14 to 20 (was 24 to 28) so the hit is the lowest point of the stroke; leg lift in the run cycle 18 (was 30), swing 13 (was 15).
- Back view layering: an arm that reaches in front of the body (hand lower than the shoulders and not out at the side: ready, run, backhand, across-the-chest arms) is drawn BEHIND the torso and head, so only the part that sticks out at the side shows (`inFrontR`, `inFrontO`). The racket held upright in front is also moved 22 units to the side (`BACK_VIEW_SIDE_SHIFT`).
- Backhand: hand moved out to the left of the body (bhPrep x 54, bhHit x 32); bhFollow keeps both hands on the racket (the free off arm that crossed the chest is gone).
- Check: `npx vite-node scripts/poseSheet.ts you:0 back,front`, then a Chrome screenshot of `/tmp/poses.html`. Not checked in the match on a device. Open: the front view (opponents) was not retuned for arms, only legs; run-cycle arms still cross the chest slightly.

## v0.84: racket in front of the body, seen from behind (characters and animation, step 1)
- Owner report: the hero and the partner (back view) looked like they held the racket behind their back. Cause: in the back view the hands and racket were drawn on top of the torso, i.e. on the back, although the racket is in front of the body.
- Fix in `buildToonLook` (`src/art/toon/character.ts`): when the racket is held in front (`frontHeld`: back view, hand in front of the torso, racket upright: ready stance, run, run frames) the racket arm, racket, hands and the off arm are drawn BEFORE the torso and head (hidden where the body covers them), and the hand is moved 22 units to the side (`BACK_VIEW_SIDE_SHIFT`) so the racket shows beside the body. Swing poses and the front view are unchanged.
- Check: `npx vite-node scripts/poseSheet.ts you:0 back`, then open `/tmp/poses.html`. Not checked on a device: whether the racket is easy enough to see in the ready stance (it is partly behind the head and torso, as in a real view from behind); raise `BACK_VIEW_SIDE_SHIFT` if it hides too much.
- Next: side views for running sideways, squash/stretch, new clips (split step, braking), pre-warming; figure size vs court (question only).

## v0.83: court colours by tournament city (world and gamification, step 3)
- `src/art/hd/courtThemes.ts`: 6 muted court themes (blue = default, teal, green, clay, plum, steel): court surface, slab faces and crowd tones. `src/data/cities.json` maps each of the 24 calendar cities to a theme (balance-like data, change it there); `themeIdOfCity` falls back to blue for sparring, practice and unknown cities. Test: every calendar city is mapped, at least 5 themes in use.
- `renderArena(scale, theme)`; `ensureArenaTextures(scene, themeId)` renders the back picture once per theme (key `hd:arena-back:<id>`, older themes are removed) and keeps one shared net strip. `CareerMatch.city` is set in `BracketScene` from the active event; `MatchScene` picks the theme from it.
- Surroundings (stands, floor, ad strip) stay navy as the owner wanted in v0.78; only the court and the crowd tones change.
- Not checked on a device yet: how the colours look with the ball and the toon characters (clay and steel are the ones to look at first). Not done yet: other audience/surroundings per city, globe calendar, weekly challenges, minigames.

## v0.82: collection screen, brand set bonus, brand packs (world and gamification, step 2)
- **Set bonus** (`setBonusOf` in `career/gear.ts`, `set` stats per brand in `brands.json`): the brand with most equipped pieces gives +1 to its first stat with 3 pieces, +1 to both with 5; it is included in `gearBonus`, so Hero and Gear show it in the totals (Gear also names the set).
- **`CollectionScene`** (button COLLECTION on the title screen): per brand, a grid of 5 slots x 4 models (owned with bonus, worn, or ? with the needed level), set bonus lines, total x/120.
- **Brand packs in the shop:** a brand selector above the packs; a pack of one brand only drops that brand's items and costs +50% (`brandSurcharge` in `packs.json`, `priceOf`). Free level-up packs are never limited. Pity works as before.
- Title screen: stats line shortened, COLLECTION and SETTINGS buttons moved up 2 px. Tests added for set bonus and brand packs (retune the numbers after play-testing).

## v0.81: daily rewards and tasks (world and gamification, step 1)
- `src/career/daily.ts` (pure, tested) + `src/data/daily.json`: login reward on a 7-day streak (coins 30..80, day 7 = 100 coins + a gear pack; a missed day restarts the streak), three tasks a day picked from a pool of 10 by the date (same for everybody, distinct stats), 30 coins per task, 100 coins bonus for all three. Only career matches count (quick match = sparring).
- Save: `daily` field (sanitized). `MatchScene` counts the hero side's winners/aces by shot kind (`countDailyWin`) and `endMatch` calls `addFacts`. New `DailyScene` (claim buttons) and a DAILY badge with a red dot on the title screen while something waits.
- Dates use the device's local day (`dayKey`); changing the clock can cheat it (accepted for an offline game).
- Not done yet: collection screen + set bonus, per-city courts, globe calendar, minigames, weekly challenges.

## Next session (agreed 2026-11-22)
1. World and gamification (plan point 4): start by discussing which item first (daily login reward and daily tasks, collection screen with set bonus, per-city court colours; globe and minigames need decisions).
2. Then characters and animation (plan point 3b): owner reports that the hero and the partner (seen from behind) look like they hold the racket behind their back; they should hold it in front of the body. Probably the back view draws racket and hands behind the torso: draw them in front of it (check with `scripts/poseSheet.ts you:0 back`). Also side views for running, squash/stretch, texture pre-warming, figure size vs court (question only).
3. Graphic tutorial only after the characters are settled (track drawings can come earlier).

## v0.80: three fixes from the owner
- **Ball into the stands:** a ball that left the court over the fence (e.g. `side` error of a bajada) kept flying up to 29 m. Now `buildCoast` keeps 45% of its speed when it clears the fence (`OVER_FENCE_KEEP`) and the air outside is draggier (`OUTSIDE_AIR_DRAG`): it drops within about 4 m. Regression test in `ballPath.test.ts`.
- **Ball glitch after a point:** the ball kept spinning at its launch spin while lying still, and it was always drawn above the players, so it looked stuck on a leg. Now spin on the ground scales with the roll speed, and a ball lower than 0.4 m is depth-sorted with the players.
- **White sheet under the court** is navy now (status text white), matching the arena.

## v0.79: smoother character animation
- `mixPose(a, b, t)` blends two `PoseSpec`s; `buildToon` now accepts a `PoseSpec` as well as a pose name. `runFrame(n)` is an 8-frame run cycle (legs swing and lift, body bobs and leans, arms swing against the legs); `RUN_FRAMES = 8`.
- `MatchScene`: running steps the cycle every 62 ms (`setRunFrame`); strokes glide prep -> hit -> follow -> ready through 3 in-betweens (`blendTo`); end of a run blends to ready. In-between pictures are cached textures (key from the blend), made on first use.
- `scripts/poseSheet.ts` also prints the run frames. Not done yet: side views, squash/stretch, texture pre-warming (watch for hitches on a phone).

## v0.78: calmer surroundings
- Owner: the light court is good, but the light surroundings distract. Stands, ground and vignette in `arenaHd.ts` are now mid-dark navy again (court stays light blue), spotlights and crowd softer.
- Open questions from the owner: toon animation looks stiff (see plan doc), figure size vs. court (is it too small?), and whether to build the graphic tutorial before the final character look.

## v0.77: phase 5a, lighter arena
- `src/art/hd/arenaHd.ts`: daylight stands (light sky, softer crowd bokeh and spotlights), light studio ground, lighter court blue, much weaker vignette, navy menu strip under the court. Court geometry unchanged.
- Next (5b): graphic tutorial (plan point 9); optional per-city court colours (plan point 4).

## v0.76: phase 4b, toon characters in the match
- `MatchScene` now draws the toon characters (`ensureToonPoseTexture`, `placeToonSprite` in `src/art/toonTexture.ts`); textures have no baked shadow (`buildToon(..., shadow=false)`), the scene draws it.
- New `src/art/pose.ts` holds `Facing`, `PoseName`, `Stance`, `poseOf` (was in the old pixel code).
- Retired the old pixel character code: `art/character.ts`, `characterTexture.ts`, `hd/characterHd.ts`, `character.test.ts`.
- No profile views: runners keep their team's front/back view. Front view is mirrored in the match so everybody is right-handed.
- Next: phase 5 (lighter court/arena, graphic tutorial); possibly real side views.

## v0.75: toon poses redone from photos of pro players
- The owner sent reference photos (forehand, backhand, smash). Lessons used: wide base and deep knee bend in every stroke, the racket held in front of the body (both hands in the ready stance), the free arm out or up for balance, smash side-on with the free arm pointing up at the ball and the racket behind the head.
- New pose `idle` = the old relaxed arms-down pose (default of `buildToon`, so the title, Hero, Gear and Partners screens are unchanged); `ready` is now the athletic match stance. All other poses retuned in `POSES` (`src/art/toon/character.ts`).
- Check with `npx vite-node scripts/poseSheet.ts you:0 front,back` then open `/tmp/poses.html`.

## v0.74: scoreboard centring, guts bar under the hero's name
- Scoreboard rows (names, games boxes, points, serve dot) were 5 px too low in the navy bar; now centred (rows at y 18 and 38 of a bar that spans 5 to 51).
- The hero side's guts bar sat on its name label; it is now 18 px below the label's top (was 13).

## v0.73: serving order and scoreboard names
- **Serving order fixed.** After a game the code flipped the serving player of the team that was about to serve, so the hero's second-game turn came before his first (Lucy served first in the hero's pair when the CPU won the toss). Now the team that has just served hands its next service game to its partner, and each team starts with its first player: the hero serves first in his pair.
- **Scoreboard** shows the pair names instead of YOU / CPU: opponents on the top row (`Bruno/Ines`), your pair below (`YOU/Lucy`), the same order as on the court; the serve dot follows the server. Long names are shrunk to fit.

## v0.72: toon poses (phase 4a, not yet used in the match)
- `buildToon(appearance, view, pose)` now takes a pose with the same names as the old pixel characters (`ready, runA, runB, fhPrep/fhHit/fhFollow, bhPrep/..., smashPrep/...`; `TOON_POSES`). A pose is a `PoseSpec` in `POSES` (`src/art/toon/character.ts`): racket hand + racket tilt, off hand (or `'grip'` = on the racket handle for the two-handed backhand), lean of the upper body about the waist, crouch (negative = jump) and the two ankles. Arms and legs are two-bone limbs solved from those targets; sock and shoe follow the ankle. Default pose = ready (unchanged look).
- `VIEW` (the picture frame) is bigger now (x -80..280, y -130..346) so a racket held high or swung wide fits; `addToon` and `addToonHead` use it, nothing changes on screen.
- Only front and back views exist. The racket is always on the viewer's right (so a far-team player in front view holds it in his left hand: a known quirk, same as the title screen).
- `npx vite-node scripts/poseSheet.ts you:0 back` writes `/tmp/poses.html` (all poses of one character) for a visual check.
- Tests: all poses in both views and all hair styles, every pose differs from ready, hand and feet stay in the frame.
- Still to do in phase 4: left/right (side) views for running sideways, per-pose texture size (use a smaller TEXTURE_UNIT for the match: 4 players x ~10 poses x 2 views), swapping the toon characters into `MatchScene` (names, guts bars, shadows, scale and camera for the bigger figures), then removing `character.ts` and `hd/characterHd.ts`.

## v0.71: new look, step 3 (match interface)
- **MatchScene HUD** now uses the broadcast theme (`src/theme.ts`): TV scoreboard (navy bar, a row per side with games in a white box and points in gold, orange dot by the server, DEUCE note; in Free Practice it shows the mode instead), a light control sheet under the court (y 392 and down) holding the status line and the buttons, themed MENU button (tap twice to leave), button cards coloured by tone (white normal, green good fit, orange poor, red RISKY, grey off), navy-outlined guts bars and name labels, Baloo/Nunito for the announcements (WINNER!, FAULT, POWERFUL SMASH banner), coin toss texts, big HIGH/MID/LOW BALL text and the receive screen (km/h, SPEED and SPIN pills, countdown bar).
- Logic untouched (state, shots, serve receive). Court, arena and the old pixel characters are unchanged until phases 4 and 5.
- Depths: sheet 8000, buttons 9100-9102, announcements 9995, scoreboard 9990-10000.
- Checked in headless Chromium: toss, serve menu, rally menus, receive decision, announcements, Free Practice. Not checked on a phone; the direction menu and the second page of the practice setup use the same `showButtons` code.
- Next: phase 4 (toon characters in the match: run, forehand, backhand, smash poses and sizes on the court).

## v0.70: worn gear shows on the title screen and the Hero screen
- Title and Hero drew the hero from the base appearance; now both use `applyLook(HERO.appearance, profile.inventory)` like Gear and the match. Verified in headless Chromium (equipped shirt and shorts change the title hero's colours).

## v0.69: minus buttons on the Hero screen
- Every stat row has a `-` button next to `+` (`unspend` / `canUnspend` in `profile.ts`, test added). It takes one skill point back (never below the start value, 4) and frees the point; RESET POINTS still takes everything back.
- The coins and XP the owner saw on the hero are real earnings from earlier career matches kept in the browser's save (quick matches pay nothing since v0.62). They are not a bug. Settings > RESET SAVE (tap twice) wipes the whole save, profile included.

## v0.68: fix: a faulted serve no longer flies off the glass into the net
- **Cause:** `buildCoast` (the ball's free flight after a fault or error) took its start velocity from the last two samples of the flight. For a serve fault of kind `long` (and some wall balls) the flight path ends with a tiny "snap" segment that moves the ball to the hit point in one frame, so the fake speed was 30+ m/s. The ball left the back corner at that speed, crossed the court and hit the net at up to 18 m/s.
- **Fix:** the start velocity is now the median-speed segment of the last three, which ignores a snapped last segment (`src/art/ballPath.ts`). Worst net-hit speed after a serve fault: 18.5 → about 5 m/s. Wall physics itself (glass restitution 0.76, mesh 0.3, speed-dependent normal restitution in rallies) was checked and is fine: after every wall hit the ball is slower than before.
- **Tests:** two regression tests in `ballPath.test.ts` (no serve fault hits the net faster than 8 m/s; a coast never leaves faster than its flight plus 8 m/s of gravity gain, for every shot, fault/error and error kind). The first fails on the old code.
- **Tool:** `scripts/simFault.ts` (`npx vite-node scripts/simFault.ts`) prints end-of-flight speed, speed after the walls and net-hit speed for each serve and fault kind.
- Not changed: fault kinds and their probabilities. Check on the phone that faults now look calm; if the ball still feels too lively off the glass, lower `GLASS_E` or `GLASS_KEEP`.
- Next: phase 3 (match UI in the new look).

## v0.67: new look, step 2 (all menu screens) + Spanish/English names
- **Names**: players, partners and opponents renamed to Spanish/English names (display names only; ids and stats unchanged, so saves keep working).
- **Phase 2 done**: Hero (stat rows with bars, gear bonus in orange, level-cap shading), Gear (slot tiles beside the hero in the toon look, brand tabs and model cards in a sheet below), Partners (tiles with head portraits, rating, four bars, action button in a footer), Shop, Packs, Calendar, Bracket, Result, Settings, Tutorial and Trophies all use `src/theme.ts`. Game logic untouched. Only the Match scene (and the old pixel characters in it) still has the old look.
- New helper `addToonHead(scene, cx, top, width, appearance, view, heightFrac)` in `toonTexture.ts` (portrait crop of the toon texture).
- Dev server only: `window.__game` is exposed in `main.ts` so screenshot scripts can start any scene (`g.scene.start(name, data)`).
- Screens were checked in headless Chromium at 360x640 (no page errors). Hero, Gear and Partners were adjusted after the first look; the other screens got only one pass, so expect small spacing tweaks after a look on the phone.
- Next: **priority 0 bug** (ball after a serve fault bounces off the glass and hits the net fast), then phase 3 (match UI).

## v0.66: new "broadcast" look, step 1 (theme, toon characters, new title screen)
The owner chose style **E** from the mock-ups (light sports-TV look: navy outlines with a hard offset shadow, rounded cards, orange/blue accents, Baloo 2 + Nunito, characters about 4.5 heads tall with flat cel shading, Mario-Tennis-ish cartoon, not "jelly"). Details and the migration plan: `docs/STYLE.md`. Mock-ups: row E of https://claude.ai/artifact/S7BKaxH2Wxz9Kv8nwzVFTM .
- **`src/art/toon/`** (pure, no Phaser): `ops.ts` (path ops, `drawOps` via Path2D, `toSvg`, colour helpers), `character.ts` (`buildToon(appearance, 'front'|'back')`; so far only the ready pose; hair styles, skirt/shorts, headband, cap, wristband, racket shapes all supported; women drawn 10% narrower), tests in `toon.test.ts`. `src/art/toonTexture.ts` has `ensureToonTexture` and `addToon(scene, x, feetY, bodyHeight, appearance, view)` (the only Phaser part).
- **`src/theme.ts`**: palette `TC`, fonts, `themeText`, `applyLightScreen`, `makeThemeButton` (primary/blue/secondary), `drawCard`, `drawBar`, `coinPill`, `screenHeader`, `drawStage`, `iconChip`. Fonts are npm packages (`@fontsource/baloo-2`, `@fontsource/nunito`, imported in `main.ts`), so the game stays offline-capable; `BootScene` waits for them (`loadThemeFonts`).
- **`TitleScene`** redone like the mock-up (title bar with coins, hero on a stage with a name plate showing level and XP, CAREER button, four tiles, SETTINGS). Free Practice is still behind `SHOW_FREE_PRACTICE`.
- **Not converted yet** (still the old dark look, so the game is temporarily mixed): Hero, Gear, Shop, Packs, Calendar, Bracket, Partner, Result, Settings, Tutorial, Achievements, and the whole Match scene. The old pixel-grid characters (`src/art/character.ts`, `hd/characterHd.ts`) are still used everywhere except the title screen.
- Next steps are in `docs/STYLE.md` (phases 2 to 5).

## v0.65: direction buttons side by side; medium lob (more vibora and bandeja)
- **Direction menu layout.** The three directions are in one row in the order the ball goes on the screen, BACK alone below (`showButtons(..., 'directions')`). From the left-hand player (idx 0, the hero) it is PARALLEL, MIDDLE, CROSS; from a right-hand hitter it would be CROSS, MIDDLE, PARALLEL (so left is always left). Same in free practice.
- **Medium lob (new `LobQuality` 'medium').** The owner found vibora and bandeja too rare (0.4% of hits in the CPU simulation: they need a high ball out of the air, which only a weak lob gave, and the smash was offered then too). A lob is now deep 55% (bounces; bajada after the glass), medium 25% (lands 5.8 to 7.4 m from the net, played out of the air, the receiving pair goes to mid-court) or weak 20% (smash), from a high or mid ball deep 75%, medium 15%, weak 10% (`LOB_*` constants in `point.ts`, `mediumDepth` per shot optional). A medium lob offers vibora and bandeja, not the smash (the smash still needs a weak lob). Simulation: vibora 2.9% and bandeja 2.4% of hits (together 13 times more than before), rally 7.6 hits (was 7.2), smashes 2.7% (was 4.2%), bajada 7.6% (was 9.1%). Raise `LOB_MEDIUM_CHANCE` if they should be even more frequent. Not checked on a phone: the ball hit out of the air after a medium lob uses the existing weak-lob animation (`airHit`).
- Practice mode: the WEAK LOB toggle still means a weak lob only.

## v0.64: balance pass: shots, serve receive, career pace
Tools (all CPU-driven, rest positions, no gear; see the header of each file): `scripts/simShots.ts` (rally length, shot shares, winners and errors), `scripts/simReceive.ts` (receiver's results per serve for AFTER BOUNCE vs WAIT FOR THE GLASS), `scripts/simEconomy.ts [edge] [seasons] [runs]` (career pace: the player plays the best event he can enter every week, spreads points evenly, buys the best partner he can; env `XPS`, `CS` scale XP and coins as what-ifs), `scripts/simBalance.ts` (fatigue, divisions), shared loop in `scripts/simCore.ts`.
- **Shots (no number changed).** Avg rally 7.2 hits (default teams), 7.9 (even 4), 9.0 (even 7). Volley 13% of hits with 6.7% winners, dejada 4% with 17% winners and 11% errors, smashes 61-73% winners, bajada_fast 17% winners but 32% errors. Fine, left as is. Vibora, bandeja and contrapared are only 0.1-0.2% of hits because they are rarely available (a high ball in the air from mid-court or the back only comes after a weak lob, and the smash is offered then too); the CPU now favours them x3 when it can play them (`NICHE_WEIGHT` in `ai.ts`).
- **Serve receive.** The choice matters only when the serve is much stronger than the receiver: at equal levels AFTER BOUNCE and WAIT FOR THE GLASS give identical results (no ace is possible, the pressure never decides). With a gap, it works as intended: against `hard_glass` (28 m/s) AFTER BOUNCE gives aces in 42% of the points against 19% when waiting, and the receiver wins 43% vs 45%; against the slow `t_serve` (19 m/s) taking it off the bounce is better (52.5% vs 49%). The CPU receiver now uses this too (`pickReceive(..., shot)`: waits for the glass from 26 m/s, takes the ball early up to 20 m/s). Open idea: make the choice matter at equal levels too (e.g. the pressure of the serve could also decide in even matches).
- **Partners need a level** (`minLevel` in `partners.json`: olek 1, lena 3, tomek 6, marco 9, mia 12, kasia 15, sofia 18, ivan 21, diego 24, ana 27; the partner screen shows `LEVEL n` until then; `buyPartner` checks it). Reason: prizes bought the strongest partner (Ana, 9000 coins) around season 3 at level ~11, which made the lower divisions trivial.
- **XP curve slowed:** `xpBase` 300 to 600 (all XP, prizes included, counts half as much; the level formula is `xpBase * (level-1)^1.5`). Simulated pace for a player who plays a bit better than the CPU AI (edge 0.5, 24 weeks per season, one tournament a week): level 6 after season 1, 11 after 2, 16 after 3, 20 after 4, 26 after 5, 30 (and the top division) in season 6, so about 144 tournaments or 25 to 30 hours. A player as good as the AI (edge 0): level 30 in season 7. Before: level 30 in season 3.
- **Top prizes trimmed** (coins of the title): p2 3800 to 2900, p1 5500 to 3200, major 9000 to 4500, finals 6000 to 3500. Reason: nothing to spend that much on (all partners cost 27750 together). The coins still pile up in the simulation (about 40000 in season 5, packs are not modelled), so **watch the coin flow in play** and use the shop (more things to buy, packs per brand) as the sink rather than cutting prizes further.
- Not touched: attribute caps (`capBase` 5, +1 every 5 levels), division level gates, gear levels. With the slower XP the hero reaches them later, which fits the new pace. Gear bonuses are not in the simulation: if the final divisions turn out too easy in play, look at gear first.

## v0.63: result screen of a quick match shows no sparring text
- The `SPARRING / NO XP, COINS OR ACHIEVEMENTS` line added in v0.62 is removed (the owner finds it redundant): the quick-match result shows only YOU WIN / YOU LOSE and the games. Behaviour unchanged (still no XP, coins, stats or achievements).

## v0.62: quick match is a sparring; Vibora only on high balls; weaker Lena
- **Quick match changes nothing:** no XP, coins, played/won/lost stats, records or achievements (`MatchScene.endMatch` only calls `updateSave` for career matches). The result screen of a quick match shows `SPARRING / NO XP, COINS OR ACHIEVEMENTS` and no level bar. The title screen's PLAYED/WON/LOST line now counts career matches only.
- **Vibora is offered only on a high ball** (was mid and high), like Bandeja (`heights: ['high']` in `shots.json`, still only out of the air from mid-court or the back). Tests and GDD updated. Balance not re-tuned for this: Vibora is used less, watch the length of rallies and the smash/bandeja share.
- **Partner Lena (200 coins) weakened** from all 5s (avg 5.0) to avg 4.4 (technique, stamina, defense 5, the rest 4), so buying her at level 3 is no longer a big jump; the CPU-driven hero still wins about 64% in Regional with her. Tomek (450) is the next step at 5.1.

## v0.61: balance: opponents share the work evenly; first divisions harder
- **Uneven fatigue (reported in play): fixed.** Cause found with a CPU-vs-CPU simulation (`scripts/simBalance.ts fatigue`): the CPU plays ~85% of its balls down the middle, aimed at the centre line, and ties were resolved in a fixed order (`gapX` in `ai.ts`, nearest aim point in `court.ts`, and `landX < 0 ? 0 : 1` in `stepHit`), so those balls always went to the right-hand player. With identical stats the right-hand player hit 42 balls per match and the left-hand one 24. Now ties are random (`gapX`, `aimX`) and a ball exactly on the centre line goes to the player it was aimed at. Result with identical stats: 34 to 36 hits per player. Differences that remain come from stats (the AI aims at the weaker defender, low stamina tires faster) and are intended. Test: `point.test.ts` (shared work inside a pair).
- **Career too easy at the start: division ratings raised.** The simulation (`scripts/simBalance.ts career`, hero with evenly spread points plus the partner a player usually has at that level, both played by the CPU AI) gave 77% match wins in Club Cup and 82-85% in Regional and Rise. New ratings: club 3.0 to 3.7, regional 3.8 to 4.4, rise 4.6 to 5.1, bronze 5.4 to 5.8, silver 6.2 to 6.4; later divisions unchanged. New win rates for the CPU-driven hero: club 53%, regional 64%, rise 62%, bronze 66%, silver 57%, gold 49%, platinum 36%. A human plays better than the CPU AI, so his real win rate is higher: **check in the game that Club Cup now takes effort without being unfair, and move the numbers in `divisions.json` if not.**
- Start points of the hero are `startStat` 4 plus `startPoints` 2 (the plan wrongly said 6 free points). Partner Olek averages 3.4; buying Lena (200 coins) at level 3 is a big jump (the sim shows 85% before the change), consider a cheaper or weaker Lena.
- Simulation tool: `npx vite-node scripts/simBalance.ts fatigue|career [matches] [rating offset]`. Limits: players stand at rest positions (no movement), the human is replaced by the CPU AI, gear and boosts are ignored.

## v0.60: coin toss before every match
- New `src/game/toss.ts` (`flipCoin(rng)`, `tossWinner(call, result, caller)`, tested in `toss.test.ts`). `MatchScene.coinToss()` runs at the start of every quick and career match (not in practice): the player calls HEADS or TAILS, the coin flies up and spins (flat gold coin with an H/T face, shadow on the court), then the result is announced and the winner serves first (`this.server = winner`; before this the human always served first).
- Practice mode has no toss. Match data, scoring and the rest of the serve rotation are unchanged (the server swaps after each game as before).
- Checked in headless Chromium (screens: call buttons, coin in flight, result, first point served by the toss winner). Sound is only the existing placeholder `select`/`point` beeps: a coin sound and a nicer coin (rim/edge) are open polish items.

## v0.59: receive decision: SPEED and SPIN chips
- Under the km/h number two colour-coded chips: `SPEED: SLOW/MEDIUM/FAST` (km/h < 78 / < 95 / above) and `SPIN: LOW/MEDIUM/HIGH` (`hypot(spin, side) x spinMul(server)` < 0.6 / < 1.2 / above). Green = easy, yellow = medium, red = hard. The owner rejected a third GLASS chip (too much to read in a few seconds) and the per-button risk word for now.
- Thresholds are first guesses: check on a phone that all four serves land in different classes (hard glass: fast/low-medium, spin glass: medium/high, at opponent: medium-fast/low, T-serve: slow/medium).

## v0.58: receiving a serve off the glass: clearer buttons, no hint line
- The two receive buttons are now `AFTER BOUNCE` (fast, clean) and `WAIT FOR THE GLASS` (more time) (were ON THE BOUNCE / OFF THE GLASS). The line under the km/h (`HARD GLASS  WIDE, OFF THE LEFT GLASS`) is removed.
- Owner clarification: the `bouncemesh` serve fault is meant as is: the serve bounces in the service box, but is too short and then hits the side fence (the mesh), not the glass. Kept (v0.57 only stopped it leaving the court).
- Open: what to show instead of the removed line so the receiver can judge the risk (speed, spin, how close to the glass, how much time). Proposal discussed in the chat (risk chips and a risk word per button); nothing built yet. Numbers behind the choice: `BOUNCE_DEFENSE` 0.9 / `WALL_DEFENSE` 1.1 in the receiver's defence, `BOUNCE_PRESSURE_RELIEF` 0.5 (a serve taken after the bounce puts half the pressure on the return), decision time `receiveDecisionMs` (6.2 s x 40..100% by guts).

## v0.57: second serve from the baseline, faulted serves stay in the court
- Bug (screenshot, 22.11): on the second serve the server stood at the net. While the first serve was in the air everybody walked to the formation after the serve (the server up to the net), and after a fault `serveTurn()` was called without sending them back. Fix: `startServe` remembers the serving spots (`serveSpots`), a fault now calls `backToServeSpots()` (all four walk back in 450 ms, the ball of the fault is stopped, then `serveTurn()`).
- Bug (22.11): a serve that went out flew off into the crowd. Cause: the `bouncemesh` fault (bounces in the court, then hits the side mesh) ran on 0.5 * vz * t2 metres after the bounce (about 7 m) and left through the back glass (z beyond 0 / 20), and it hit the wall at 3.2-3.7 m, which is above the fence where the side wall is lower. Now the run stops 0.4 m before the back glass and the ball meets the wall on the mesh of that wall segment (`sideWallSegments()`), so the coast bounces it back into the court.
- New test: no faulted serve (every serve shot, both sides, all fault kinds, many aims) leaves the court, neither in the flight nor in the rolling coast.
- The other fault kinds (net, low back glass, low side glass first, long) were already inside the court (checked by that test). Open question for the owner: `bouncemesh` still hits the mesh above the glass (owner's earlier design); the owner said a faulted serve should bounce low off the glass: say if that variant should be dropped or lowered.

## v0.56: Powerful Smash (a Por Cuatro that stays in the court)
- Owner report (22.11): a Por Cuatro whose ball bounced and then came back off the back glass into the opponents' court was still called Por Cuatro. A real Por Cuatro bounces flat in the front of the court and flies out over the back glass.
- Rule (`isPowerfulSmash` / `shotLabel` in `src/game/point.ts`): `smash_x4` with `reboundBack` (the deeper winner, or a hard ball that comes off the glass) or `netReturn` (a mishit that the defender plays back from the net) is shown as **Powerful Smash**; every other `smash_x4` result (nail over the glass, early-take error, error) stays Por Cuatro. The shot itself, its numbers and its flight are unchanged.
- `MatchScene`: the headline and the winner banner chip use `shotLabel(step)`. At the hit a `POWERFUL SMASH!` banner (orange, above the court), a ring of rays, an orange camera flash and a shake are played (`powerSmashFx`), with `powerSmashSound()` in `src/audio.ts` (rising sweep, deep boom, crack, ring of the glass). The old impact flash at the bounce stays.
- Tests: label rules (both Powerful Smash cases, Por Cuatro otherwise, no other shot renamed). Not checked on a phone: the look and the length of the banner and the sound.

## v0.55: new shots (dejada, contrapared, block), stronger volley, shot rules tightened
- Owner decisions (22.11): **Bandeja** now needs `formations: [mid, back]` (not at the net) on top of `air`; **Flat shot** (`bounce_shot`) gets `air: false` (only after a bounce). Vibora already had mid/back + air.
- New `ShotRequires` fields: `air: false`, `oppFormations`, `minBallSpeed`, `nearWall`. `BallState.nearWall` is set in `stepHit` when the ball is aimed at |x| >= `NEAR_WALL_X` (3 m). New `ShotDef` flags: `drop`, `ignorePressure`, `ownWall`.
- **Dejada** (`dejada`, technique, cost 1, lands 1.2 m behind the net, `winnerMargin` 8): hitter at the net or mid, ball low/mid, not off the glass, opponents' formation back or mid. `drop` makes the defender's rating speed-heavy (`defense 3, speed 7`) and position-dependent (`DROP_POSITION`: back 0.75, mid 0.95, net 1.2). **Deviation from the chat:** the owner asked for "at least one opponent at the back", but `formation` is per team and a team is `back` only before it has hit (start of the point), so `back` alone made the shot almost never available. Offered against `back` or `mid` (not both at the net).
- **Contrapared** (`contrapared`, spin, cost 1, always cross, `ownWall`): hitter in `mid` or `back` (not at the net), ball bounced (`air: false`), low/mid, not off the glass, `nearWall`. Same deviation: the owner said "at the back of the court by a side", but a hitter in `back` with a low/mid bounced ball almost never happens (back only after a lob = high ball), so mid-court is allowed. In a CPU sim it is offered on about 0.7% of rally hits (every near-wall ball), the CPU picks it rarely.
- Flight: `buildContrapared` in `ballPath.ts`: a short leg into the hitter's own side wall (3.2 m ahead, closer when hit from further up), a `glass` event, then the normal flight from that spot (errors included).
- **Block** (`bloqueo`, defense, cost 0, `ignorePressure`, lands 2.8 m from the net): hitter at the net, ball in the air, low/mid, ball speed >= 21 m/s (`minBallSpeed`). The volley stays available against a hard ball.
- **Volley is stronger** (owner): power 1.05 -> 1.15, risk 0.07 -> 0.08, speed 21 -> 26 m/s. CPU-vs-CPU sim (8000 points): avg hits 7.7 -> 7.0, server wins 52.5%, volley winners about x2.7 (312 -> ~850 per 6000 points). Power 1.25 was too much (avg hits 6.7, 1247 volley winners). Tune together with the balance task (plan point 1).
- Practice SETUP got a second page: AFTER BOUNCE, HARD BALL, BY THE WALL (needed to test the flat shot, block, contrapared).
- Menu size: at most 7 rally shots are offered at once (3 compact columns hold 9); typically 4-5.
- Tests: availability of every changed shot, near-wall balls after a parallel shot, dejada vs back/net defenders, contrapared flight (both sides). 282 tests pass.
- Not checked on a phone: the three new buttons, the contrapared animation (the hitter plays the usual stroke), the 3D branch (`strokeFor` in the 3D demo has no entries for the new shots: rebase `style/3d` and map dejada/bloqueo to volley/chiquita strokes, contrapared to the forehand).

## v0.54: shots from the air never after a bounce
- Owner decision (22.11, replaces the v0.43 rule): vibora, bandeja, volley, rulo and both smashes need `requires.air` (the ball has not bounced). `BallState.air` is set for balls a net or mid-court defender takes out of the air (block, net return) and for weak lobs (short, taken out of the air). A deep lob (bounced, with or without the glass) offers only bajadas (glass), flat shot, lob, chiquita.
- Tests in `point.test.ts`: availability after a deep lob, after a weak lob, and 400 random lobs (nothing from the air after a bounce). `noLob` was removed. The test helper `rallyState` now defaults to an air ball.

## v0.53: brand gear (plan point 3, first part)
- 6 invented brands, 5 slots (shirt, shorts, shoes, racket, bag), 4 models each = 120 items; cap, wristband and balls removed. Mapping to real makers and racket shapes: `docs/BRANDS.md`. Starter set: the five basic Adaro items.
- Rackets have a head shape (diamond, teardrop, round) drawn on the character (`racketHead` in `art/character.ts`, `Appearance.racketShape`).
- GEAR screen: five slot tabs, six brand tabs, four models per brand (racket silhouette icons). Old saves: old items dropped, better ones paid back in coins. Achievements Collector 15 and Equipment Room 40.
- Open: brand sets, brand packs / shop filter, brand colours and logos on the outfit, collection screen (plan point 4). Not checked on a phone.

## Plan for next sessions (agreed 2026-11-21, owner chats in Polish)
Order is a proposal; the owner can reorder.
1. **Balance after the latest changes (do first).** The XP curve was slowed (`xpBase` 300) but stat caps (`levelsPerCap`), gear and division `minLevel` gates, shop prices and prizes were NOT rescaled: re-tune them together. Play-test RISKY (+15 pp per missing G), rally length after INTERCEPT was removed, and guts at +2 per point. Tune opponent difficulty per division (never tuned).
2. **Check on a phone** what was changed without a device test: ResultScene button rows (GO TO SHOP / MAIN MENU), ShopScene boost grid, BracketScene boost picker, the new guts bar.
3. **New gamification.** Daily and weekly challenges and streaks (coins or packs as rewards); a collection screen with gear sets and legendary items (builds on the "new" stars); rivals with short dialogue in the career; one special move per player with a short animation.
4. **Look and sound.** More hair styles and accessories in the editor, hero animations (run, celebrate), hit effects; real SFX and music instead of the Web Audio beeps; app icon and splash screen.
5. **Release.** Capacitor for Android and iOS, a Playwright smoke test (title -> match -> result), Google Play and Apple accounts, privacy policy, store screenshots. Keep signing material out of git.
6. **3D stays a prototype on `style/3d`** (`/3d/3d.html`, `/3d/char.html`). The owner is not sure about it yet; `main` keeps the stylised 2D/3D look.
Workflow reminders: gameplay changes go to `main` first, then rebase `style/3d` onto it and push both (3D-look-only changes go to `style/3d` only); Pages deploys only from `main`, so push `style/3d` before `main` when `/3d/` should update; bump `GAME_VERSION` in `src/config.ts` with every section here.

## v0.52: 3D character (branch style/3d only)
- `src/art/three/player3d.ts` is now a jointed skeleton (hips, waist, neck, shoulders, elbows, wrist, knees, ankles), driven by pure pose functions: `READY`, `runPose(phase)`, `strokePose(stroke, t)` with nine strokes (forehand, backhand, volley, lob, serve, smash, bandeja, vibora, bajada). Feet stay planted when he crouches; `strokeContact()` says when the racket meets the ball.
- `char.html` (+ `charviewer.ts`) is a viewer for one character: buttons per stroke, IDLE, RUN, SLOW; `?stroke=smash&t=0.36&yaw=0.7&nobar=1` freezes a pose for screenshots. Published at `/3d/char.html`; the match demo is `/3d/3d.html`.
- The demo maps shots to strokes (`strokeFor`). Known rough spots: the forehand follow-through puts the racket in front of the face, the ball leaves at the start of the swing (contact comes 0.1-0.5 s later), right-handed only, no leg motion for side steps.
- Stylised, not realistic: realistic would need modelled characters and padel animations as assets (see the chat notes: three paths).

**Version label**: the title screen shows `GAME_VERSION` from `src/config.ts` (it was stuck at 0.47 until v0.52, now 0.52). Bump it with every HANDOFF section; the number in brackets is the commit of the deployed build.

## v0.51: second batch of owner notes (main and style/3d)
- **Flat return** after a cross on serve receive was too easy a winner: `flat.winnerMargin` 24 -> 60 in `shots.json` (test in `point.test.ts`).
- Result screen: after a tournament there is **GO TO SHOP**, and TITLE is now **MAIN MENU**.
- **Start SP is 2** (`levels.json: startPoints`); `pointsPerLevel` is still 2.
- **Slower XP curve** (owner's choice): `xpBase` 60 -> 300 (exponent still 1.5), so a won tournament gives about 1 level (2 SP) at entry level instead of 3-6. Level 30 now needs 46,851 XP. Existing saves keep their XP, so their level drops; stat caps (`levelsPerCap`) and gear/division `minLevel` gates were NOT rescaled, so progression through them is now much slower: re-tune together if the pace feels wrong.
- **Guts recovery back to +2 per point at stamina 5** (`1 + 0.2 * stamina`, rounded).
- **GEAR**: a gold star on a category button when it holds gear not yet seen (`Inventory.seen`, `hasNewIn`, `markSeen`). Old saves treat all owned gear as seen.
- **Boosts moved to the shop** (`consumables.json`, price and short label each; no boost pack any more). Bought one by one with `buyBoost`, bag max 2 (`MAX_BOOSTS`). Before each tournament match the BRACKET screen lets you pick one boost from the bag (`Inventory.queued`, max 1, consumed with the match). `queued` is cleared when the tournament ends. Boosts apply only in tournament matches.
- Not yet checked on a phone: ResultScene button rows, ShopScene boost grid, BracketScene picker.
- **RISKY shots** (owner's choice): a shot the hitter cannot pay for is still playable, but no longer loses attack (`TIRED_FACTOR` removed). Instead error/fault chance gets `RISKY_PER_G` (0.15) for every missing G point (`errorChance`/`faultChance` take `missingGuts`, clamped by `MAX_ERROR` 0.6). The button is red with the label RISKY (was 'tired'). The CPU does not take guts into account when choosing a serve (`ai.ts`).
- **Guts bar**: the "G 10/10" text next to the player names is now a rounded bar (`drawGutsBar`, `gutsBarColor` in MatchScene): green from 75%, lime from 50%, orange from 30%, red below 30%. Checked in a headless screenshot (name above the bar for opponents, below the feet for the hero).
- **Publishing**: Pages now also builds `style/3d` and serves it under `/3d/` (open `/3d/3d.html`). The workflow only deploys from `main` (a push to `style/3d` is rejected by the environment rule); to refresh `/3d/` after pushing `style/3d`, re-run the workflow on `main`.

## v0.49: owner changes after play-tests (main and style/3d)
- **Flat shot** (`bounce_shot`) no longer flies back over the net off the back glass: new `ShotDef.noReboundBack` (set in shots.json, checked
  in `stepHit`). The generic rule (shots >= 22 m/s that come off the glass) is unchanged for the others (vibora, bajada, smashes); in the
  CPU sim it fell from 4.1% to 0.9% of points.
- **Receiving a serve to a wall**: decision time is `receiveDecisionMs(guts, maxGuts)` (attributes.ts): 6.2 s at full G (was 5.2 s), down to 40%
  of that (2.5 s) at empty G. When the bar runs out the receiver never touches the ball: `stepServe(..., late = true)` turns a serve that is in
  into an ace (`step.late`, text "did not decide in time"); a fault stays a fault. The scene rebuilds the ace flight (same path up to the bounce,
  longer after it) and converts the resume point (`progress * in.duration / ace.duration`).
- **Guts recovery** is `max(1, round(0.2 * stamina))` per point: 1 at stamina 5 (2 only from stamina 8), was 2. **Balance warning**: in a
  CPU-vs-CPU sim (CPU does not manage its G) 70% of player-points are below half G by point 11 and 86% by point 21 (with +2: about 31% / 37%),
  so fatigue (power, accuracy, speed down to x0.7) now dominates the second half of a match. Decide with the owner: more max G, cheaper shots,
  or recovery on game change.
- **Tournaments** (`career/careerFlow.ts`, `season.ts`): while `career.active` is set, match rewards are NOT paid per match. They are kept in
  `active.pending {xp, coins}` and paid with the prize in `finish()` (also on withdraw), so level ups, free packs and the summary come after the
  tournament (`Finished.matches`). ResultScene hides reward, level, bar and HERO after a tournament match, and shows "MATCHES +xp +coins" in the
  final summary. HERO, SHOP (title buttons greyed, note "FINISH THE TOURNAMENT FIRST"), GEAR, PARTNER (calendar button locked) are closed until
  the tournament ends (scenes also redirect). A quick match played meanwhile still pays and shows its reward, but a free pack says "after the tournament".
- **INTERCEPTED removed** (owner: it did not look natural): `INTERCEPT_MARGIN`, the `intercept` outcome, its flight in `ballPath.ts`, the banner and
  the Free Practice result are gone. A defence that beats the attack by a lot now just keeps the rally going. CPU sim: avg hits 6.7 -> 8.5, server
  wins 52.8%, 2% of points above 20 hits (longest 31): watch the rally length and the tiredness (see the guts note) when play-testing.

## v0.34: B1, seven attributes in the engine
- `src/game/attributes.ts`: power, spin, technique, accuracy, stamina, speed, defense (5 = neutral, all multipliers 1 there).
- Power -> ball speed (`speedMul`); spin -> `FlightDef.spin/side` via `FlightOpts.spinMul` and the vibora attack stat; accuracy -> `AIM_SKILL`, aim spread, side-wall risk; stamina -> `maxGuts`, guts recovery, fatigue start; technique/speed/defense as before.
- players.json has all seven; `maxGuts = gutsFor(stamina)`. Sim at defaults unchanged: avg hits 7.4, server wins 53.8%. 193 tests pass.
- Next: B2 (profile, XP, levels, skill points, save v2, character screen). docs/CAREER.md updated with the owner's decisions (13+, coins, 8 gear slots, consumables, real-tour calendar).

## v0.47: icons and pack opening
- `src/art/icons.ts`: vector icons (8 gear slots, 7 attributes, coin, boost, trophy) drawn with Graphics. Used on HERO (attribute rows), GEAR (slot buttons now show the item name and a rarity-coloured icon), SHOP (coin) and the pack cards.
- Pack opening: face-down cards pulse, tap flips a card (scaleX), rare+ gets a ring and sparkles, epic/legendary also a screen flash; item or boost icon on the card.
- Not checked on a phone: icon sizes and positions on HERO and GEAR.

## v0.46: shared look for the menu screens
- `applyScreen(scene, fade)` in `src/hd.ts` (replaces `applyHd` in every menu scene; the match still uses `applyHd`): night gradient, lit court in perspective, drifting lights, vignette, 220 ms fade-in. Buttons sink on press (`ui.ts`).
- Owner: play-tests of v0.43/v0.44 are fine; prices and opponent difficulty come later. Next topic: visuals and a more attractive layout, then three.js.
- three.js plan (needs network for `npm install three`, so a NEW chat after the network setting is changed): branch `style/3d`; keep `src/game/` untouched; replace the court and player drawing in MatchScene with a three.js scene behind the Phaser UI (or a Phaser-free scene), reuse `buildFlight` ball paths for the ball, the camera from `art/camera.ts` as the starting TV view; menus stay Phaser. Priorities from the owner: menus/screens, court and players, effects (replays, crowd, broadcast captions).

## v0.45: menu exit, 10 partners
- MATCH has a MENU button (top left, tap twice) in quick match and practice; a career match has no exit.
- 10 partners in `partners.json`, ordered by rating and price: Olek (free default, weakest), Lena 200, Tomek 450, Marco 800, Mia 1300, Kasia 2000, Sofia 3000, Ivan 4200, Diego 6000, Ana 9000. Different profiles (power hitter, defender, technician). PartnerScene pages 5 per screen. Old saves that own Mia keep her.

## v0.44: owner tweaks
- Serve-receive decision time doubled (crawl 2.6 s -> 5.2 s). The point banner on the court stays 1/3 longer (1100 -> 1470 ms; the point pause grew by the same).

## v0.43: B6 achievements, tutorial
- `src/career/achievements.ts` + `src/data/achievements.json` (17 goals, coin rewards); `SaveData` has `achievements` and `records` (streak, best streak, longest rally, shutouts) and `settings.tutorialSeen`. Checked in `MatchScene.endMatch`; the result screen lists new trophies; `AchievementsScene` (menu TROPHIES).
- `TutorialScene`: 5 pages, shown once before the first QUICK MATCH, again via SETTINGS > HOW TO PLAY.
- Balance: no change (no play-test data yet). Pacing: level 10 about 13 matches, level 30 about 75.

## v0.42: volley only from the air, volley goes down, no overheads after a lob
- `ShotRequires.air` (ball must not have bounced) and `ShotRequires.noLob` (not off a deep lob); `BallState.air` is set only for balls a net player or a mid-court defender takes out of the air (block / net return).
- Correction (same session, owner): bandeja and vibora ARE offered after a deep lob that did not touch the glass (`noLob` is no longer used by the data; the code stays). After a glass rebound only bajadas, flat shot, lob.
- Volley requires `air: true`: never offered after a bounce. Bandeja and vibora require `noLob`: after a deep lob (bounced, off the glass or not) only both bajadas (glass), flat shot, lob (+ chiquita on low/mid) are offered.
- Volley flight: `deaden 0.5`, `landDepth 4.8`: steep descent, dead bounce, stays low (test in `ballPath.test.ts`).
- Open: Chiquita is still limited to low/mid balls; the owner listed it for the high ball after the glass too: decide.

## v0.41: Star Point, receive decision in the air, power impact, layout
- Scoring: the FIP **Star Point** rule replaces the golden point (`scoring.ts`: `deuce` 0..3, `advantage`; at 40-40 advantage is played twice, the third deuce is one deciding point and the receivers choose the side; score line shows DEUCE 1/2, ADVANTAGE, STAR POINT). `pickGoldenReceiver` -> `pickStarReceiver`, `isGoldenPoint` -> `isStarPoint`.
- Receiving a serve that goes to a wall: the human no longer decides before the serve. The serve is played (racket sound, swing), the ball flies until just before its bounce and then crawls for 2.6 s with the speed in km/h, where it goes (T / body / wide off a glass), pulsing rings at the bounce and at the glass, and a bar that runs out (default: on the bounce). The same seed rebuilds the same flight, which resumes from where it stopped (`previewServe`, `playStep(..., {seed, from, startH})`, `performServe` with a seed). A fault plays without a decision. CPU receivers still decide at once. Serves with no wall (at the opponent, T) never had a choice.
- The CPU serves with all four serves (hard glass, spin glass, at the opponent, T) chosen by stat x power x safety weights (`pickServe`); it does not yet choose by the receiver's position.
- Por Cuatro and a strong Por Tres (winner or glass rebound back over the net) mark the court at the bounce: white core flash, glow, shock rings, sparks, a scuff and a small camera shake (`powerImpact`, `powerStyle`).
- Layout: title menu spacing (the stats line no longer sits on SETTINGS), Boost Bundle text in the shop anchored at the top.
- Check on a phone: the pause in the serve (does the slow crawl feel right? is 2.6 s enough?) and the strength of the court mark.

## v0.40: nobody freezes, calmer status line
- When a ball ends the point (winner, ace, error) or a serve is a fault, nobody stands still any more: the defender runs for the ball (all the way on a winner, about two thirds of the way on an error, a few steps on a fault), the partner covers, the hitting pair follows its shot into the new formation (`performHit` in MatchScene: `movePartner`, `shiftHitters`).
- Status line: removed "X is going to serve", "X serves: ...", "to return" and the "Point to X" overwrite. The last text (how the point ended, now with "POINT TO YOU/CPU") stays until the next shot replaces it; a won game appends "GAME TO ...".
- Aiming grid (unchanged): 10 points across x 20 in depth = 200 aim points per shot, about 18 cm apart; the real limit is the aim spread (+-0.9 m across, +-1.5 m in depth), not the density.

## v0.39: second serve, what the guts do, faster pace, shop layout
- Second serve (after a fault): attack x0.82 (fewer aces), pressure on the return x0.5, fault chance x0.75, ball speed x0.8 (scene); the receiver returns it with power and accuracy x1.2 (`SECOND_SERVE_*` in engine.ts, `Step.second`).
- Guts now have a practical effect (`fatigueFactor`/`fatigued` in attributes.ts): from half the bar up nothing changes; below that power, accuracy and speed fall to x0.7 on an empty bar (applied to attacker and defender in `stepHit`, receiver in `stepServe`; ball speed via `Step.powerFactor`; players run up to 30% slower in the animation). The old rule stays: a shot you cannot pay for loses 40% attack. In the sim about 17% of player-points are played below half guts; avg hits 7.05, server wins 52.9%.
- Pace: the pause before a hit is halved (CPU_DELAY 56 ms, NEXT_HIT_DELAY 88, CPU 44).
- Shop: the Boost Bundle text no longer runs under the price button; the footer note no longer overlaps BACK.
- Next: UI polish pass on the other screens (owner's screenshots), then B6.

## v0.38: B5, career calendar, tournaments, partners
- `src/career/tournament.ts` (+ tests): 11 divisions in `src/data/divisions.json` (Club, Regional, FIP Rise/Bronze/Silver/Gold/Platinum, Premier P2/P1, Major, Season Finals): level gate, ranking gate, fee, opponent rating (1-10), title prize (coins, XP, ranking points, pack); round shares 8-draw [.2,.5,1], 16-draw [.08,.2,.45,1]. Opponents are generated pairs (`opponents.json`); the bracket is rebuilt from `{event, seed, hero results}` so the save is tiny; other matches are simulated by rating (logistic, slope 0.8).
- `src/career/season.ts` (+ tests): 24-week season (`calendar.json`, 71 events), ranking points (half carry over to the next season), `Career {season, week, rankPoints, partner(s), active, titles, history}` in the profile (sanitised). `careerFlow.ts`: enter (fee), report match, finish (prize, rank, pack, week), withdraw, skip week, buy/choose partner.
- Partners (`partners.json`): Mia (free), Lena 400, Marco 900, Sofia 2000, Diego 4500 coins; fixed attributes.
- Scenes: CAREER hub (CalendarScene), BracketScene (round, pairings, next opponent, strength comparison, play/withdraw), PartnerScene; ResultScene has CONTINUE in career; MatchScene takes `{career: {opponents, name}}` (always pass `career: null` for other matches; the CPU team is reset every match). The title menu is now QUICK MATCH, CAREER, HERO, SHOP, SETTINGS (and Free Practice when `SHOW_FREE_PRACTICE`).
- Balance data (sim, uniform attributes, point win rate of the first team): 5v5 51%, 6v5 67%, 7v5 91%, 8v5 97%, 4v3 57%. One point of average attribute is worth a lot, so the division ratings step 0.8 and are about the hero's level cap at the level gate (hero cap 5 at levels 1-5, +1 per 5 levels). Tune `rating` and the prize numbers after the owner's play-test.
- Next: B6 (achievements, tutorial, balance pass) and a UI polish pass for all menu screens (the owner will send screenshots of overlaps).

## v0.37: B4, coins, shop, packs; Free Practice hidden
- Free Practice is hidden from the title menu (`SHOW_FREE_PRACTICE = false` in config.ts; all code is kept; the menu re-lays out for 4 or 5 buttons).
- `src/career/packs.ts` (+ tests) and `src/data/packs.json`: Gear Pack (150 coins, 2 items: 70% common, 26% rare, 4% epic; sure rare+ every 6 packs), Premium Pack (500, 3 items: 70% rare, 26% epic, 4% legendary; sure epic+ every 5), Boost Bundle (80, 3 consumables). A duplicate pays coins (15/40/100/250). Odds and the pity counter are shown in the shop.
- gear.json: 8 legendary items added (minLevel 20, +4 bonus). Rare/epic/legendary are now pack-only (no level unlock; commons are owned from the start). An owned item still needs its `minLevel` to be equipped.
- Every level up brings one free Gear Pack (`inventory.packs`, opened from the top of the SHOP); ResultScene shows FREE PACK. Inventory also keeps `pity`.
- New scenes: SHOP (title menu) and PackScene (tap to turn the cards one by one). Real money is still not involved.
- Economy to review with the owner: about 40-70 coins per match; a Gear Pack is 2-4 matches.
- Next: B5 career calendar (divisions, knockout draws, opponents from the division, rewards, ranking, partner roster).

## v0.36: B3, gear and consumables; vibora not at the net
- Vibora has `formations: [mid, back]`: not offered to a team that stands at the net (test in point.test.ts).
- `src/career/gear.ts` (+ tests), `src/data/gear.json` (8 slots x common/rare/epic = 24 items; bonus total 1/2/3 by rarity, e.g. Power Sprint Shoes +2 Power), `src/data/consumables.json` (isotonic +10% guts recovery, gel +2 max guts, grip tape +2 technique, fresh balls +2 spin; 2 of each at the start, max 3 queued).
- Rules: total attribute = base + skill points + gear + boost, capped at `statMax` (10); an item needs its `minLevel` (common 1, rare 5, epic 12) to be equipped; items with `unlock` arrive in the inventory at that level (ResultScene shows NEW GEAR); packs in B4 add the rest. Sets and legendary items are not done yet.
- `Profile.inventory {owned, equipped, stock, queued}` is part of the save (sanitised on load). `heroFrom(base, profile, boost)` applies gear, boost and the look.
- Look: `Appearance.cap` (new drawing, all four views) and `Appearance.wristband`; shirt/shorts/shoes/racket colours come from the gear; bag and balls have no look yet (only bonuses).
- MatchScene: queued consumables boost the match and are used up at its start (not in Free Practice); guts can be fractional (shown floored).
- New GEAR screen (from HERO): hero preview with the look, 8 slots, items of the chosen slot, boosts. HERO shows gear bonuses in yellow.
- Next: B4 coins, shop, packs and pack opening, drop tables (odds visible).

## v0.35: B2, profile, XP, levels, hero screen
- `src/career/profile.ts` (+ tests) and `src/data/levels.json`: XP curve (60 x (L-1)^1.5), 30 levels, hero starts at 4 in every attribute with 6 free points, +2 points per level, attribute cap 5 at level 1 rising to 10 at level 26 (one step per 5 levels); match rewards (XP and coins by played/win/points/long rally) all in JSON.
- Save is v2: `profile {xp, coins, alloc}`; v1 saves migrate to a fresh profile; `sanitizeProfile` cuts cheating (points above earned or above the cap).
- MatchScene: the human hero (Toro, idx 0) now plays with the profile attributes (`heroFrom`), so quick matches and Free Practice use the hero you build; the match tracks points and the longest rally and pays XP and coins at the end. Mia and the CPU team keep their fixed stats.
- New HERO screen (CharacterScene): level, XP bar, coins, seven attribute bars with + buttons, RESET (free respec for now). Title menu got a HERO button; ResultScene shows the reward, the level bar and LEVEL UP.
- Tunables to review with the owner: start at 4 (weaker than the old Toro 8/5/5/5), rewards, cap steps.
- Next: B3 gear (8 slots, inventory, appearance layers, caps, consumables).

## Planning (2026-11-21): career mode
- `docs/CAREER.md` = design of attributes (power, spin, technique, accuracy, stamina, speed), XP/levels, gear with bonuses, packs, tournament calendar, code structure and steps B1-B6. Waiting for the owner's answers to its 4 questions before B1. Owner decisions so far: mechanics done, three.js later, online/monetisation later (offline first), gear gives attribute points but tournaments are capped.

## v0.33: Free Practice shows only playable shots; roadmap
- Free Practice ATTACKING lists only the shots that can be played with the SETUP ball (the match rules, no `*` any more), so e.g. no vibora off the glass or on a low ball. New SETUP switch WEAK LOB (needed for Por Tres / Cuatro). DEFENDING still lists every shot the opponents can play.
- `docs/ROADMAP.md`: proposed plan (A mechanics, B progression core, C online, D monetisation and compliance, E 3D later). Waiting for the owner's three decisions listed at its end.

## v0.32: bug: START MATCH after Free Practice
- Phaser re-uses the data of the previous `scene.start` when a scene is started without data, so START MATCH / REMATCH after a practice session opened Free Practice again. Both now start `MatchScene` with `{ practice: null }`. Rule: always pass data explicitly when starting MatchScene.

## v0.31: rulo on high balls only, more kinds of serve faults
- Rulo `requires.heights` ['high'].
- Faulted serves (`SERVE_ERRORS`, point.ts): net 30%, back glass low 12%, side glass low first 18% (`side`), **long** 25% (bounce beyond the service line, ball runs on), **bouncemesh** 15% (bounces in the court, then lands on the mesh over the side glass). Serves with wall 'none' skip side/bouncemesh. New `ErrorKind`s 'long' and 'bouncemesh' (ballPath.ts error branch; the log/banner text in MatchScene `faultWhere`/`errorText`).

## v0.30: Por Cuatro defence choice, low glass errors, side-wall errors
- **Por Cuatro defender judges the ball** (point.ts, continue branch): `EARLY_TAKE` 35% go for it before the glass (volley 2.4 m from the net, `EARLY_TAKE_DIST`), which can be fumbled: `EARLY_TAKE_ERROR` 0.62 minus 0.04 x technique (28-44%), the hitter wins (`step.earlyError`). The rest wait for the glass and run to the net (`netReturn`, v0.28). The deep rebound winner (out of reach) share is still `reboundWin` 0.45.
- **Errors into the back glass are low** (0.35-1.25 m, was 1.4-2.7); mesh errors weigh x0.35 (`MESH_ERROR_SCALE`).
- **Side wall**: new `ErrorKind` 'side'. A ball aimed past |x| 2.2 m goes straight into the side wall (glass, 25% mesh) with up to 55% of its errors, and the error chance rises up to +9% at the edge (`EDGE_RISK`, `HitInput.landX`). `ErrorKinds` is a Partial now.

## v0.29: rulo and bajada high speed are defensible
- **Rulo**: power 1.5 -> 1.02, winnerMargin 16 -> 35. Winners vs the CPU pair: strongest hitter 20% (was 86%), the others 0-4%; most rulos stay in play. The bounce off the mesh is more random: wider speed and direction ranges, and 30% of them are "swallowed" by the mesh (drops a short way off the fence, nearly all speed gone). Visual only (seeded), the outcome does not depend on it.
- **Bajada high speed**: power 1.6 -> 1.25, winnerMargin 16 -> 32: winners 73% -> about 33% for the strongest hitter (rebound winners included), 24% for the next, the rest less (error rate unchanged, 26%).
- `REBOUND_BACK_SHARE` 0.5 -> 0.8: the generic rebound-over-the-net winner was too frequent after the vibora change (14% of CPU points); now about 6%, mostly Por Cuatro.

## v0.28: Por Tres / Por Cuatro
- Both need a **mid or high** ball (not low) plus the existing weak-lob / net-or-mid conditions.
- **Por Cuatro = the nail.** Winners are one of two kinds (`reboundWin` 0.45 = share of the second): (1) nail: lands in the front of the court (`winLandDepth` 4.6 m from the net), bounces and flies out over the full 4 m of glass + mesh (the exit must be at h >= 4 m, otherwise the boost search falls back to any exit: about 2 of 18 test cases); (2) deeper (`REBOUND_WIN_DEPTH` 8 m): hard bounce, off the back glass, back over the opponents' heads into the attackers' half (`reboundBack`, return arc now has 1.8 m of apex). Badly hit (continue off the glass): `netReturn`: the defender goes to the net (formation 'net') and plays the returning ball as a volley (mid ball) 3.5 m or less from the net.
- CPU-vs-CPU: rebound winners about 10% of points (was 5%): lower `reboundWin` or `REBOUND_BACK_SHARE` if too many.

## v0.27: rulo
- Rulo flies slow and in a high parabola with topspin: speed 25 -> 15, apex 1.2 -> 2.6, spin 1.6 -> 1.8 (peak about 3.9 m, flight about 1.3 s to the bounce). The hitter plays it overhead (smash stance) with the body turned sideways towards the fence it is played to (`swing(id, shot, aimDx)`; profile facing, there is no three-quarter view in the sprites).

## v0.26: vibora
- Vibora playable on a **mid or high** ball (never low, never off the glass): `requires.heights` ['mid','high']. In Free Practice the `*` shots (not normally playable) stay available on purpose.
- Flatter and cut: speed 23 -> 27, backspin -0.5 -> -0.2, new `flight.bounceMul` 0.75 (floor bounce height only, speed along the court kept) and `flight.reboundMul` 0.6 (rebound height off the back glass). First-bounce height from the baseline 1.36 -> about 0.8 m; the ball still reaches the glass. `deaden` (speed + bounce) would have stopped it short of the glass, hence the separate knobs.

## v0.25: fewer winners against defenders who volley
- A defender who takes the ball out of the air (net volley or mid-court `airTake`) now defends `AIR_DEFENSE` better (engine.ts: net x1.2, mid x1.12; `HitInput.airTake`). Flat return cross from the net at a mid-court pair: winners 44% -> 15% (net pair: 4%); vs a back pair unchanged (44%). CPU-vs-CPU rallies are longer (avg hits 4.9 -> 5.9). Tune the two multipliers.

## v0.24: more air balls, lob from the net
- **Air take** (`airTake`, point.ts): a defender in mid-court plays a ball that lands no deeper than `AIR_TAKE_DEPTH` 7 m from the net out of the air (not lobs, rulo, serves) at `airDist` 2.2 to 4.2 m from the net, as a volley (reuses `block`; `buildFlight({airDist})`). Net defenders already volleyed everything. The rest of the court (deep balls) still bounces. Tune: `AIR_TAKE_DEPTH`, the 0.6 factor.
- Lob (`rally_lob`) is now offered from the net too (the formation restriction is gone).

## v0.23: tuning from Free Practice (owner's notes)
- Chiquita (both variants): speed 9 -> 7.5, spin -0.9 -> -0.55 (flatter), new `flight.deaden` 0.72 (multiplies floor bounce height and kept speed; generic knob for any shot). First-bounce height about halved (1.0 -> 0.46 m from the baseline).

## v0.22: rebound winner, Free Practice
- **Rebound back over the net** (`stepHit`, point.ts): a hard shot (flight speed >= `REBOUND_BACK_SPEED` 22, not a lob/rulo) that comes off the glass (`next.glass`) and beats the defence by >= half the winner margin ends the point for the hitter (`step.reboundBack`, outcome 'winner'). `buildFlight({reboundBack})`: after the first back-wall contact the ball flies on in a new arc and lands in the hitter's own half (nobody touches it). CPU-vs-CPU: about 5% of points.
- **Free Practice** (title menu: ATTACKING / DEFENDING; `MatchScene` with `scene.start('MatchScene', {practice})`): ATTACKING = you pick any shot (also ones the ball does not allow, marked `*`) and direction, SETUP sets ball height, off-glass, both teams' positions and RESULT (auto, continue, winner, error, intercept, rebound); DEFENDING = you pick the shot the opponents play at you (serves too), then return it with the normal menu. After every exercise the menu comes back, guts refilled. `stepHit(..., options: HitOptions)` has `force` and `ignoreRequires`. Not unit-testable (scene), checked in CI build only: play it on the phone.

## v0.21: real impact sounds, Por Tres lands halfway
- **Sounds** cut from the owner's recording (Freesound #345759 by "refrain", **licence not confirmed yet: ask the owner / check the page before any store release**) with `tools/cut_sounds.py` (`python3 tools/cut_sounds.py IN.wav OUTDIR`): ball clicks are found in the 4-14 kHz band, denoised (spectral subtraction, moderate: the hall is noisy), trimmed, 32 kHz mono WAV. 38 clips in `public/assets/audio/sfx/` with `manifest.json`: racket_strong/soft/spin/serve, floor, glass, mesh (net stays synthesised).
- The classification is an automatic spectral heuristic, **not verified by ear**. `/sounds.html` is an audition page; fix wrong clips by moving the name between lists in manifest.json.
- `src/sfxKind.ts` (`racketKind`, tested) maps shot to racket recording (serve; soft: chiquita, lobs, bandeja, bajada_slow; spin: vibora, spin_glass, rulo, bounce_shot, bajada_fast; smashes strong; others by speed). A kind without files falls back to the synthesised racket. Samples now pitch only +-4% with power.
- **Por Tres** first bounce prefers 1.5 m from the back glass (`POR_TRES_UB`; results 1.2 to 2.5 m depending on the geometry); non-winning smash_x3 `landDepth` 8.5.

## v0.20: hitters look for gaps, volley at the net, pace by ball height
- **Gap seeking** (`pickHit(teams, state, rng, opp)` in ai.ts; CPU and the human's partner only, the human still chooses): `opp` are the
  opponents' real positions (`MatchScene.hitTurn`). The hitter scores each direction by its distance from both opponents (`gapX`), prefers
  lobs against two net players and chiquitas against two players at the back, and returns an `AimPreference` (x and depth) that `stepHit`
  uses to choose among the 10 x aim points and 20 depths (`aimX`/`aimDepth` `prefer`, kept with probability `AIM_SKILL` 0.75).
- **Net player volleys** (`netVolley` in point.ts): a defender at the net takes every reachable ball out of the air (not lobs, smashes,
  rulo): `step.block`, the ball is MID (fast shot) or LOW (soft shot) and he stays at the net. `blockAtNet` in shots.json is now unused.
  CPU-vs-CPU: volley share of shots 21% -> 36%, avg 5.4 hits, server wins 53%.
- **Flat shot is not offered at the net** (`requires.formations` mid/back); the volley is.
- **Pace** (`src/game/pace.ts`, `paceFactor`, passed to `buildFlight` as `speedMul`, speed capped at 35 m/s): LOW ball = 15% slower; MID/HIGH =
  +8% / +15% when the hitter is not under pressure; a volley on a slow incoming ball (`BallState.speed`, <= 14 m/s) gets up to +30%, on a fast
  one (>= 20 m/s) no change. Serves, lobs, chiquitas and the rulo are unchanged. The pace is visual (flight); win/lose is still `engine.ts`.
- Tests: pace.test.ts, and new suites in point.test.ts (net volley, flat shot hidden at the net, CPU gap seeking).

## v0.19: bajada stance, both defenders move, Por Tres flight
- **Bajada / ball off the back glass**: no more turning to the glass. The player keeps his face to the net, stands `REBOUND_BEHIND_BALL`
  (0.55 m) behind the ball (`standingSpot(..., behindBall)`) and plays a forehand/backhand from the side (ball at about 1-2 o'clock),
  never the overhead pose (`MatchScene.playStep`, the old `rebound` facing set is gone).
- **Both defenders move** after every hit: the partner slides 55% of the way towards the ball, keeps at least 1.8 m from his partner,
  drops back or comes forward (60% of the defender's depth change) and takes a small step if he would not move at all. The hitting pair
  shifts together towards the side the ball was sent to (25% of landX, max 1.2 m).
- **Por Tres, winning version** (`scriptedSideExit` in ballPath.ts): medium-hard topspin ball (25 m/s) into the court near the end line,
  floor bounce, back glass, then over the top of the side wall. Built from three ballistic legs with the contact rules of the simulation
  (each surface cuts speed: tested), the aim point is searched so that the ball really clears the wall; falls back to the old simulation
  if no aim works. New shot fields: `winLandDepth` (unused by the script, kept for the simulation fallback), `wallKick` 1.0, side spin 1.1.
  A non-winning Por Tres is unchanged (stays in play off glass/mesh).
- Side spin now kicks the ball along the back glass (against the way it bends in the air).
- Sound: see docs/ASSETS.md; the game plays real files as soon as they are in `public/assets/audio/sfx/` and listed in `manifest.json`.

## v0.18: glass rebounds, stronger spin curvature, smaller ball, faster hits, no captions
- **No caption above the buttons** (`showButtons` ignores its `title`; the golden-point question is still said in the message line).
- **Glass rebound** (`ballPath.ts`): `glassNormalE` (the faster the ball arrives the more it loses along the normal: 0.76 -> ~0.55), `wallVertical`
  (friction + spin kick: topspin kicks UP off a wall, backspin pushes down; limited by `GLASS_MU` and `SPIN_SURFACE`). Spin turns over at
  every wall (`lift *= -0.7`). The rebound class (low/mid/high) now **tilts the physical rebound instead of inventing speed**: the ball keeps the
  speed the contact left it with and leaves at most ~44 degrees steep (`0.7 * total`), so a hard flat ball comes off fast at an angle.
- **Spin curvature**: `MAGNUS_LIFT` 9, `MAGNUS_SIDE` 9, and the Magnus force now also acts AFTER the first bounce (spin fades 30%/s, a floor
  bounce keeps 60%). Spin/side values in shots.json raised (e.g. vibora side 1.3, bandeja -1.1, rulo 1.6, bajada_fast 0.9, bajada_slow -0.9).
- Winning smashes must leave over the receiving half (they used to be able to come back past the net).
- **Ball** drawn ~25% smaller (`p.scale * 0.3`, min 6 px). **Hit pauses halved**: `CPU_DELAY` 112 ms, `NEXT_HIT_DELAY` 175 ms (CPU hits 87 ms).
- Tests: new "glass rebound physics" and "spin curvature" suites. Research notes: pros hit smashes at 80+ km/h and control shots at 40-60 km/h;
  the glass studies found were not detailed enough to take constants from, so the contact model uses textbook friction/spin physics, tuned by eye.
  Owner should play-test: does the ball feel natural off the back glass? Tune `GLASS_MU`, `SPIN_SURFACE`, `MAGNUS_*`.

## v0.17: golden point, the receiving pair chooses
- At 40-40 the **receiving pair chooses who receives**, which sets the serving lane (the serve is always cross; partners keep their halves).
  `serveLane` / `serveSetup` / `startPoint` take an optional `receiverChoice` (receiver index). `MatchScene.beginPoint` shows a
  "who receives?" menu when the human pair receives; `pickGoldenReceiver` (ai.ts) decides for the CPU (weights: defense x7 + speed x3).
- Tests added in court.test.ts and point.test.ts. Checked locally only as far as the sandbox allows: game files typecheck and the new
  logic was run in a node script; `MatchScene` and vitest are checked by CI. **Play a golden point on a phone** (30-30 -> 40-40).
- Owner plans to play-test and then rework shot types and shot mechanics.

## Owner decisions, 2026-11-20
Defence stays automatic; the receiving pair picks the side at the golden point (done in v0.17); partners keep their halves on serve
(confirmed); three.js 3D prototype later, as a separate branch. **Current focus: deepen the match mechanics** (no new art
direction, no Capacitor yet). See DECISIONS.md.

## v0.16: bajada can be run down, smaller characters
- **Bajada rebound** (`ShotDef.reboundChase`): the defender's rating counts speed more (4 defence + 8 speed) and his position
  (`REBOUND_POSITION`: back 1.25, mid 1.0, net 0.75). A fast player at the back can return a bajada; a player at the net hardly can.
- Characters shrunk from 2.0 to 1.75 m on screen (`VISUAL_HEIGHT_M` in MatchScene): the scale was physically right for a 10x20 m court,
  but the comic big head and the wide racket sprite made players fill too much of it. Change the constant to taste.
- Checked: vibora and bandeja are never offered after the back glass (`requires.glass: false`) and a flight with `glass: false` never touches
  the back glass before the hit (swept over 1,680 random flights).

## v0.15: ball height banner, lob/net rules, rulo stays in court, sound samples
- **Height banner**: big HIGH (green) / MID (blue) / LOW (yellow) BALL text in the lower court while the human chooses a shot.
- **Lob**: 85% deep from a high or mid ball (70% from a low one); not offered at the net (`requires.formations`).
- **Volley** gets `flight.netBoost` 0.3: +30% speed right at the net (within 2 m, none from 4.5 m) and a lower net clearance there.
- **Rulo winner** no longer climbs out of the court: it comes off the mesh unpredictably and the free ball stays inside the court.
- **Sounds**: `audio.ts` now plays real recordings listed in `public/assets/audio/sfx/manifest.json` and falls back to the synthesis.
  **No recordings are in the repo yet**: the sandbox has no internet access to download any. Drop CC0 files in and fill the manifest
  (see docs/ASSETS.md).

## v0.14: Magnus flight, bajada speeds, lost-ball variety, nearest partner, ball never stops
- **Magnus effect** (`magnus()` in ballPath): topspin raises the effective gravity (steeper dip), backspin lowers it (float), side spin bows the
  flight sideways, the aim point stays the same. Constants `MAGNUS_LIFT`, `MAGNUS_SIDE` (stronger than reality on purpose, as asked).
  Rotation on screen doubled (`SPIN_RATE` 52, flat shots turn too).
- **Bajada** split in `bajada_fast` (33 m/s, topspin, risk 0.3, mistakes go into the net or the back glass: out) and `bajada_slow` (15 m/s,
  backspin + side spin, always off the back glass, 85% low rebound). Menu buttons use `menuLabel`.
- **Lost balls** (`errorKind`): net / back glass without bounce (out) / mesh above the glass (out), weights per shot (`errorKinds`).
  Also for serve faults. The contact itself is played by the free-flight (`buildCoast`).
- **Who plays the ball**: the aim x is rolled first and the player on that side of the court takes it (partner closer to the ball).
- **The ball is never stopped** after a point: it rolls out (outside ground is softer) and the next serve ball is put down only afterwards.

## v0.13: win banner, padel sounds, rulo rule, side views, chasing
- **Point banner**: WINNER / ACE / ERROR plus a yellow chip with the shot name (e.g. "Por Cuatro"), a camera flash and shock rings.
- **Sounds** (`audio.ts` `impactSound(kind, power)`): synthesised racket, floor, glass, mesh and net. Power comes from the ball speed at the
  contact (`speedAt` in ballPath): a smash cracks, a chiquita is a dull pop, a soft bounce is quiet.
- **Rulo** needs `glass: false` and the new `zones: ['mid']`: only from the air, on a ball that falls in the middle of the court
  (`BallState.zone`, set from the landing depth: <3.5 m net, <7 m mid, else back).
- **Serve to the side glass**: the receiver takes it after the side glass, before the back glass.
- **Losing defender** runs for the ball to the end (to the hit spot, then after the rolling ball: `chaseBall`).
- **Facing**: new profile views `'left'` / `'right'` (`buildProfile` in character.ts, 12 poses). Players run in profile, and a player who
  waits for a ball off the back glass turns to the glass, then hits side-on (`MatchScene.rebound`).

## v0.12: visible ball spin, blocks at the net, overhead on weak lobs
- **Ball rotation** (`src/art/spin.ts`, `ballHd.drawBall`): the ball is drawn each frame with a band, a seam and two dots, turning with
  its angular velocity. `FlightDef.spin` = top/back spin, new `FlightDef.side` = side spin (vibora 1.0, spin glass 1.0, rulo 0.8,
  smash x3 0.5, t-serve 0.5, bandeja 0.4, ...). The vector is fixed in the world at the hit, so topspin turns into backspin after a
  rebound off the back glass. Values are an estimate from real shots: slice/backspin for serve, volley, bandeja, chiquita; heavy
  top+side for rulo; side+back for vibora; flat/topspin for bajada and smashes.
- **Block**: shots with `blockAtNet` (flat shot, flat return, vibora, bandeja, bajada) are blocked out of the air by a defender at the
  net (`Step.block`; next ball is mid, off no glass; the defender holds the volley pose).
- **Weak lob**: the defender takes it out of the air at about 2 m (`airHit`), so Smash/Vibora/Bandeja are played before a bounce.
- **Chiquita** lands 1.1-2.1 m behind the net (`landDepth` 1.6, `depthSpread` 0.5). Bounce shot is now called **Flat shot**.

## v0.11: net play, partner movement, backhand, aim points
- **Net fight** (`nextFormation`): after a lob the hitter goes to the net (weak lob: mid-court); after other shots from the back to
  mid-court; from mid-court to the net when the opponents are back. Net shots keep the net.
- **Partner** follows the player who runs for the ball: half of the depth change, 30% of the sideways move (`MatchScene.playStep`).
- **Backhand poses** redrawn: racket arm across the chest, racket out on the far side, other hand on the throat, follow-through up and out.
- **Aim points** (`aimX`, `aimDepth` in court.ts): 10 random x points per direction, 20 random depths around the shot's usual depth
  (not for rulo/smashes that leave the court). Values arrive in `Step.landX` / `Step.landDepth`.
- CPU shots start half as late (`CPU_DELAY`, `CPU_NEXT_HIT_DELAY`).

## v0.10: rules rework, free ball, slower pace
- **Ball state** (`BallState`): height, pressure, `lob` (`'deep' | 'weak'`) and `glass` (the ball is played after it came off the back glass).
- **Lob** is random: 70% good (deep), 30% weak (lands 2.5-5.5 m past the net, `weakDepth` in shots.json). A weak lob does not push
  the opponents back: players at the net stay there, the others come to mid-court.
- **Back glass**: shots with `glassChance` can reach it; the rebound is low/mid/high (`rebound` weights per shot). The flight
  steers the rebound peak (`REBOUND_PEAK`) so the next ball really has that height.
- **Availability** (`ShotDef.requires`, only playable shots are shown in the menu, the CPU obeys the same rules):
  Por Tres / Por Cuatro (renamed smashes): net or mid-court + weak lob, not off the glass. Vibora and Bandeja: high ball, not off the glass.
  Volley: not off the glass. Bajada (new): off the glass, mid or high rebound. After a low rebound: Lob (risky, `lowGlassRisk`),
  Flat shot (id `bounce_shot`) or Chiquita (new rally shot `rally_chiquita`).
- **Free ball**: after a point `buildCoast` lets the ball fall, bounce (spin decides how much it keeps), hit glass/mesh/net, fly on
  over the fence or roll out. `MatchScene.playCoast` plays it before the next point.
- **Pace**: `TIME_SCALE` 0.62, flight 450-2000 ms, longer CPU/point/game pauses.
- Next: play-test the balance (glassChance, rebound weights, weak lob share) and tune in `src/data/shots.json`.

## v0.9: rulo physics, player animation, labels removed
- Removed the GLASS/MESH text labels on the near back wall (the faint wall and the dashed 3 m line stay).
- Rulo (`rulo` in shots.json: `edgeX` 4.55, `landDepth` 4.2): the ball bounces on the floor right beside the side fence,
  in the mesh-only part of the wall (z 4-10 from the back), then hits the mesh. Clean + winner: it climbs the fence and
  leaves over the top. Clean + in play: unpredictable bounce off the loose mesh (random speed, sideways, sometimes back;
  `seed` in `buildFlight`, visual only, kept on the receiving half). Mishit (`error`): straight into the mesh with no
  bounce, drops dead. Based on how the real shot works (topspin ball played at the side fence).
- Player animation: 12 poses in `art/character.ts` (`PoseName`: ready, runA/B, fh/bh/smash x Prep/Hit/Follow). The sprite
  is now 56 px wide (racket reach). `art/stance.ts` (tested) picks forehand/backhand/overhead from where the ball lands
  (racket in the right hand: screen right for the near team, left for the far team) and where the player stands.
  MatchScene: running (two leg poses) while moving, the player stands beside the ball in the prep pose while you pick the
  shot, then the stroke (hit, follow-through; overhead shots with a jump); the server tosses (smashPrep). A defender who
  cannot reach a winner lunges late.

## v0.8: stylized 2D/3D look is now the main version
- The owner chose the faux-3D look (see docs/3D.md). `main` now has it; the HD pipeline (720x1280 canvas, `HD_SCALE`,
  `src/art/hd/*`, `src/hd.ts`) is the base of that look. Rules, physics and data are unchanged.
- The old pixel-art 16-bit version is kept on branch `style/16bit` (title shows `v0.7-16bit`) and published by CI under
  `/16bit/`. Branches `style/hd`, `style/retro` and `style/3d` were deleted (retro and plain HD were dropped; 3d is in main).
- Next idea: real 3D (three.js) as a separate prototype branch; see docs/BACKLOG.md.

## State
Game name: **PADEL CHAMP 26**, NES look, portrait 360x640.

Flow: `BootScene` -> `TitleScene` -> (`SettingsScene` | `MatchScene` -> `ResultScene` -> rematch/title).

- v0.1: prototype match (see docs/GDD.md for the rules). Owner played it in the browser: buttons, ball movement,
  full match and replay all work. Owner says shot choice, partner position and shot types will need a lot of
  changes; details to come (see docs/BACKLOG.md).
- v0.2 (this session): title screen, settings (sound on/off, reset save), result screen, save system
  (`src/save.ts`, localStorage, with tests), placeholder 8-bit SFX (`src/audio.ts`), shared UI helpers
  (`src/ui.ts`), palette/config (`src/config.ts`), asset manifest (`src/assets.ts`, `docs/ASSETS.md`).
- CI deploys every push to `main` to GitHub Pages: https://dawjaz.github.io/padel-champ/ (Pages source = GitHub Actions).

## v0.3: 16-bit broadcast view (this session)
Owner changed the art direction (see docs/GDD.md "Visual direction"): 16-bit, TV-broadcast perspective,
comic big-head characters with diverse skin/gender/outfits; equipment in career mode comes later.
- `src/art/camera.ts`: fake-3D projection (metres -> screen), tested
- `src/art/character.ts` + `characterTexture.ts`: generated pixel characters (front/back view), tested;
  previewed as a PNG in the session and looked right (diverse looks, readable rackets)
- `MatchScene` rewritten: perspective court, glass walls, net with depth sorting, ad board, crowd, sprites,
  ball flying in an arc with a shadow, hop on hit
- `TitleScene`: the two heroes flank the bouncing ball
- 4 players with `appearance` in `src/data/players.json` (Toro, Mia vs Bruno, Ines)
- NOT visually verified in a browser by the agent (sandbox cannot reach github.io). The owner should look at the
  match view first: check court proportions, label overlap, menu fit, ball visibility.

## v0.4: new shot mechanics (this session)
Implements the owner's shot spec (docs/GDD.md has the full rules): serve always cross, server's partner in the middle
of the half; serves hard glass / spin glass / at opponent / T; returns chiquita / lob / flat; rally shots vibora /
bandeja / volley / flat shot / rulo; direction parallel / middle / cross; rulo always cross into the mesh fence.
- Pure logic: `src/game/{court,engine,point,ai,catalog,rng}.ts`, data in `src/data/{shots,directions}.json`
  (old moves/responses removed). 84 local tests pass via a shim runner; balance checked by 20k CPU-vs-CPU points.
- Art maths: `src/art/walls.ts` (real wall layout: back 3 m glass + 1 m mesh, stepped side walls, mesh centre),
  `src/art/ballPath.ts` (flight with glass/fence bounces).
- `MatchScene` rewritten: glass drawn translucent with panel joints, mesh as a wire grid, two-step menu
  (shot, then direction showing the target defender), colour hints (green good fit, orange poor, red tired).
- NOT visually verified in a browser and NOT typechecked against Phaser locally: CI is the first real check.
  Owner should check glass/mesh proportions, menu fit, label overlap, ball visibility.
- Smash and bajada come later (they depend on several factors); see BACKLOG.

## v0.5: owner feedback on v0.4 (this session)
Owner wanted a faster, more believable game. Done:
- Pace: you control ONE player; partner and CPU hit automatically after ~120 ms; shorter flights and pauses.
- Serve: first point of a game from the LEFT, then alternating; 2nd serve after a fault from the same side.
  Server's partner stands in the centre of his own quarter (other lane), not the middle of the court.
- Ball: `landDepth` was inverted for several shots (lob/bandeja landed next to the net, chiquita deep): fixed, it is
  metres from the net. `buildFlight` now returns `{path, hit}`; the defender walks to `hit` (after bounce, or where
  the ball comes down after glass/fence) instead of the ball flying into wherever he stood.
- Glass serve: receiver chooses ON THE BOUNCE or OFF THE GLASS (`ReceiveMode`, engine constants in `engine.ts`;
  menu for your receiver, `pickReceive` for the CPU).
- 91 tests pass; MatchScene typechecks against a Phaser stub; balance re-simulated (avg ~4.9 hits, aces ~0.8%).
- Still NOT seen in a browser by the agent. Later: per-player parameters that ease or complicate these shots.

## v0.6: ball physics, lob, partner position (this session)
- `rally_lob` ("Lob") added to the rally menu (owner missed it on LOW balls); 6 rally shots now.
- Server's partner stands 10/3 m from the net (`SERVE_PARTNER_DEPTH`), for both teams and every server.
- `src/art/ballPath.ts` is now a small physics simulation (see docs/GDD.md): arcs with gravity and net clearance,
  floor bounce with spin, glass vs mesh, drag. `buildFlight` returns `{path (time samples), hit, hitH, events,
  duration}`; the scene passes `startH` (ball height when hit) and keeps `ballH`. Shot data has a `flight` block.
  `ARRIVAL_HEIGHT` sets the height the next player meets the ball at. Rally balls that reach the glass are played
  after it; serves to the glass follow the receiver's choice. Cross landing x is now +-2.5 (parallel 3.6).
- 93 tests, balance re-simulated (avg ~4.9 hits, server wins ~52%). Visuals not seen in a browser by the agent:
  check lob height on screen (apex 6 m) and defenders near the glass corners.

## v0.7: smash, bandeja after a lob, partners, version label (this session)
- Title screen showed a hardcoded "v0.2" (the owner thought the old build was running). Now `GAME_VERSION` +
  `BUILD_ID` (git hash from `GITHUB_SHA`, set in `vite.config.ts`) are shown; `index.html` has a no-cache meta.
- New shots `smash_x3` ("przez 3") and `smash_x4` ("przez 4"), menu button "Smash" opens the x3/x4 choice, then
  the direction. Allowed only when the hitter's team is at the net or mid-court AND the ball is high or mid
  (`ShotDef.requires`, `unavailableReason`, `playableShots` in point.ts; CPU respects it). New formation `mid`:
  a lob that did not beat its defender (`attackScore < defenseScore`) only pushes the opponents to mid-court.
  x3: lands next to the back glass, kicks high to the side glass/mesh; a winning x3 leaves over the side wall.
  x4: hard into the court; a winning x4 clears the back glass (`exitVia: 'back'`); otherwise both come back off
  the glass or mesh and stay in play. Winning smash/rulo flights are boosted until the ball really leaves
  (`overFence`, `exitVia`, `boost` in ballPath.ts). Balance: smash wins ~57-62% of points where used.
- Bandeja now needs an incoming lob that did not rush the hitter (`ball.lob`, pressure <= 0.12), else the
  button is greyed out with a hint. Unavailable shots are shown greyed instead of hidden. With more than 6
  buttons the menu uses 3 compact columns.
- Serve set-up: partners keep their own halves. `serveSetup(side, points, serverIdx)`: the partner always stays
  in their own lane; a server who must serve from the other half stands beside the centre mark
  (`CENTRE_SERVE_X`) instead of swapping with the partner. (Owner's wording was ambiguous: confirm.)
- Near back wall: drawn faint, with a dashed line + labels where the glass (3 m) ends and the mesh (to 4 m) begins.
- HD branch: the per-element canvas blur on the crowd froze browsers (2.6 s per arena render); removed.
- 101 tests.

## Verification status
The v0.1 code passed CI (install, tests, typecheck, build). The v0.2 changes were written in a session
without network access, so only the Phaser-free files were typechecked locally; the rest relies on CI.
**First thing next session: check the latest Actions run** (`gh run list`), fix anything red, and play through
title -> match -> result -> rematch once.

## Constraints to know
- A session without network cannot `npm install`, so it cannot add Capacitor or new packages.
  Network settings are changed by the claude.ai organization owner and apply to NEW chats.
- No `package-lock.json` yet (CI uses `npm install`). Generate it on first install, commit it, then use `npm ci`.

## Next steps
1. Check the latest Actions run, play a full match on a phone, fix anything red or odd
2. Owner play-tests v0.17 (golden point) and gives feedback on shot types and shot mechanics
3. Balance pass in `src/data/shots.json` (glassChance, rebound weights, weak-lob share, bajada speeds)
4. Further match mechanics with the owner (per-player parameters, special moves, fatigue/guts use)
5. Real SFX files (CC0) into `public/assets/audio/sfx/` + manifest; `package-lock.json` and `npm ci`
6. Later: Capacitor, career mode and equipment, three.js prototype branch, release prep

## Owner
Chats in Polish. Wants: Android + iPhone release, browser build for testing, everything kept in GitHub so
the project can move between Claude accounts.

## Landing page + clips (2026-11-28, no version bump)
- `public/landing/index.html` (live at `/landing/` after deploy): name, pitch, gameplay video, screenshots, no email signup (removed 28.11). Move to site root when a domain exists.
- Social clips: recorded with Playwright (`scripts/recordClips.py`, needs dev server on :5199 and `/home/claude/store_shots/common.py`). NOTE: Playwright video ignores device scale factor, so crop `360:640` from the top-left and upscale to 720x1280 with ffmpeg.
- Name check written to `docs/NAMING.md` ("por tres" is a padel term; no PorTres conflict found; not a formal trademark search).

## v0.170: layout fixes from the 17-viewport device test (2026-11-28)
Test reports (4 testers, EN+ES, 17 sizes) were in `/home/claude/devtest/A-D` (not in the repo). Fixed:
- **Portrait only.** `AndroidManifest.xml` `screenOrientation="portrait"`; iOS `Info.plist` portrait only (iPhone and iPad, `UIRequiresFullScreen` so iPad may skip rotation); web manifest already portrait; `lockPortrait()` in `src/native.ts` (Screen Orientation API, best effort); `index.html` covers touch phones in landscape with a rotate hint (`#rotate`, not shown on desktop or tablets).
- **Tap targets:** `src/hitArea.ts` `enforceMinHitArea()` (called in `main.ts`) grows every rectangular hit area to at least 40x40 logical px, art unchanged.
- **Text:** `themeText` now has a minimum size `MIN_FONT = 10` (was 7-9 in places).
- **Spanish:** shorter ES strings (Entrenamiento, +N eq., consejos, paquetes), missing tutorial bubble translated, Calendar event rows shrink to 10 px when long.
- **Settings:** production layout already fit; debug rows are now compact so RESET SAVE is reachable in dev too.
- **index.html:** `100dvh` with `100vh` fallback; rotate overlay respects safe-area insets.
- Title bottom row moved up a few px, version line 10 px.
- NOT verified on real devices (URL bar, real insets, real touch): test on one iPhone and one Android before release. After `npm run build` run `npx cap sync` so the native apps get the new web files.
- Still open from the device test (low): hard seam between light scenes and the dark letterbox bars; Result scene sparse; Match top bar flat grey. Landing page: trim the empty lower half of the video, 2x screenshots, bigger footer links.

## Social clips: smooth recording (2026-11-28)
- `scripts/recordFrames.py` (needs the dev server on :5199 and `/home/claude/store_shots/common.py`): steps the Phaser game by a fixed 1/30 s (`game.loop.sleep()` + `game.step`) and saves every canvas frame, so clips are smooth whatever the speed of the machine (Playwright video lagged under software rendering). It overrides `performance.now` with the virtual clock; the bot clicks the timing ring about 10 ms before it closes. Usage: `python3 recordFrames.py NAME SECONDS mix|specials|glass 10`.
- The bot answers the serve-return choice (AFTER BOUNCE / WAIT FOR THE GLASS) at once. Known flaw: when the bot itself serves ("Hard glass" and similar) it logs MISTIMED/FAULT, so pick clip windows without its own serves.
- Frames to clip: ffmpeg `-framerate 30 -start_number N -i frames/%05d.jpg`, crop `720:1160:0:0`, scale to 972x1566 on the 1080x1920 branded background (`brand.py` outside the repo).

- 4.12.2026: RevenueCat public Google key (`goog_...`) added to `REVENUECAT_KEYS.android` in `src/monetization.ts`. Purchases only work in a native build after the Play product `portres_pro` is active and the Google credentials are uploaded to RevenueCat. ios key still empty.
