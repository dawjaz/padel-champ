# Backlog

Dump ideas and feedback here in any order. A future session sorts them.

## Gameplay feedback from the owner (to refine later)
The owner played the v0.1 prototype and said much needs to change. Details are not collected yet.
Areas named so far:
- Choice of shots and how they interact
- Partner position on the court
- Types of shots

Ask the owner for the full list before redesigning (they offered to write it out).

## Design
- Court positions (net / back) that change which shots and responses are strong
- Real glass-wall rebound mechanic
- Special moves with cutscenes
- Use the speed stat
- Career mode: tournament bracket, rivals, dialogue, player upgrades

## Career mode and equipment (owner request, later)
- Earn clothes, shoes, rackets; they change looks AND raise skills/attributes
- Open design questions: slots (racket/shoes/outfit/headband?), bonus ranges and caps, how items are earned
  (prizes, shop, drops), rarity tiers, whether bonuses are visible in match
- Outfit editor screen + character creator (gender, skin, hair, colours)
- Code hook: `Appearance` in `src/game/types.ts`; add an items data file and an `effectiveStats()` in `src/game/`

## Art and audio
- Upgrade the generated characters: animation frames (swing, run, celebrate), more hair styles, accessories, body types
- Proper 16-bit court art: textured floor, real ad boards, crowd, lighting; the ball needs a clearer look
- Screen-shake / impact effects, special-move cutscenes
- Pixel sprites for ball, court, UI frame (characters are generated for now)
- Bundle a pixel font (e.g. an OFL-licensed one) instead of Courier New, so it also works offline in the app
- Real chiptune music and SFX (FamiStudio, jsfxr) replacing the Web Audio beeps in `src/audio.ts`
- App icon and splash screen

## Shots
- Bajada (depends on ball height, position, lob quality). Smash is done (v0.7).
- Let walls affect the maths (rebounds, wall-first returns)
- Per-shot animations, equipment bonuses (rackets, shoes) on stats

## Technical
- First real run: `npm install`, `npm run typecheck`, `npm test`, `npm run dev`; commit `package-lock.json`
- Switch CI from `npm install` to `npm ci`
- Capacitor for Android and iOS (needs network access for npm; see HANDOFF)
- Playwright smoke test (title -> match -> result)
- Landscape support (maybe)

## Release
- Google Play Console account (closed-testing requirement may apply to new personal accounts)
- Apple Developer Program account
- Privacy policy, age rating, store screenshots
- Back up Android keystore and Apple certificates outside git
- Look: main is the stylized 2D/3D version; the 16-bit pixel version is on `style/16bit` (/16bit/). A true 3D version would need three.js.

## 3D prototype (owner: yes, but later)
Separate prototype branch with three.js. Not before the match mechanics are developed further.

## Later, cosmetic (owner, 2026-11-26)
- Touch-lag compensation (`SMASH_INPUT_LAG`, 50 ms) is only in Smash Show. The other ring games (camp Timing, Serve & Return, the match ring) feel right to the owner for now; if "good timing but a miss" is reported there, apply the same idea.
- Tutorial: extend and update the lessons for anything new, but only after the owner has chosen the shot menu layout (columns or list, v0.145).

## Before release (decided 2026-11-27)
- Hide the Practice Court button on the title screen (keep the code, bring it back with a flag like `SHOW_FREE_PRACTICE`) and centre COLLECTION and SETTINGS in the bottom row.
- Settings: add a PRIVACY POLICY button that opens https://dawjaz.github.io/padel-champ/privacy.html; fill in developer name, email and date in `store/privacy-policy.md` and `public/privacy.html`.
- Online ranking: login is not built yet. Decided: play without an account by default; Sign in with Apple + Google; backend Supabase (owner's choice); upload only records and ranking points; delete-account button; extend the privacy policy first.
- Attribute scale: done in v0.162 (1-20 on screen, gear headroom).
- Rackets: redesign the racket art (shapes, faces, colours, grips) after real padel rackets (diamond, teardrop, round), original designs only.
- Monthly editions (after release): themed seasons, rotating challenges, limited cosmetics, a monthly online ranking.

## 1.1: fill tall phone screens (owner, 20.12.2026)
Screens taller than 9:16 show bars above and below the 360x640 game (v0.243 only paints them in the colour of the screen edge). Real fix: variable logical height (Scale.EXPAND or RESIZE, about 640 to 800), scene backgrounds extended past the edges, HUD and buttons anchored to the top and bottom, court view re-framed in MatchScene, safe areas (notch, gesture bar) respected. About 35 scenes to check; do it on its own branch, not in the 1.0 line.

## 1.1: own title clips for Club Cup and Regional Open (owner, 20.12.2026)
Since v0.245 the two lowest divisions have a short drawn ceremony (Regional reuses the Rise clip). Render two more clips with `tools/blender/portres_ceremony.py` (Club: bronze cup, Regional: silver cup; 8 s, 540x960, as the nine others), copy to `public/assets/ceremony/ceremony_club.mp4` and `ceremony_regional.mp4`, then remove `clipDivision` (`src/scenes/CeremonyScene.ts`) and let the Club Cup use the clip (a repeat shows the last 3 s). With 24 Club Cups a season keep the repeat short.
