# Assets

Files live in `public/assets/` (served as-is by Vite, copied into `dist/`).

```
public/assets/
  sprites/   PNG sprite sheets and images
  audio/     music and sound effects (ogg + mp3 for cross-browser support)
```

## Brand
`public/assets/brand/`: the PorTres logo and its layers, the bar logo, intro and start-screen art (see `design/brand/README.md`).

## Adding an image
1. Put `toro.png` in `public/assets/sprites/`.
2. Register it in `src/assets.ts`:
   `images: [{ key: 'toro', path: 'sprites/toro.png' }]`
3. Use it in a scene: `this.add.image(x, y, 'toro')`.

`BootScene` loads everything listed in the manifest before the title screen opens.

## Pixel art rules
- Logical screen is 360x640; `pixelArt: true` is on, so images scale with nearest-neighbour (no blur).
- Draw sprites at small native sizes (e.g. 32x48) and scale by integers in code if needed.
- Target look is 16-bit (see docs/GDD.md). The UI palette lives in `src/config.ts`.
- Characters are generated from code for now (`src/art/character.ts`); the ball, court and UI are drawn in `MatchScene`.

## Sound
`src/audio.ts` plays the ball contacts (`impactSound(kind, power)`: racket, floor, glass, mesh, net).
- **Real recordings**: put the files in `public/assets/audio/sfx/` and list them per kind in `public/assets/audio/sfx/manifest.json`,
  e.g. `{ "racket": ["racket_1.ogg", "racket_2.ogg"], "floor": ["floor_1.ogg"], "glass": [...], "mesh": [...], "net": [...] }`.
  Several files per kind are chosen at random; `power` sets the volume and a little pitch. Short mono clips (50-400 ms), ogg or mp3.
- **No files for a kind**: the synthesised sound plays instead (so the game always has sound).
- Sound ideas (check the licence of each file, CC0 or CC-BY, and record it below): padel/tennis ball hits, a ball bouncing on a
  court, a glass door/wall knock, a chain-link fence rattle, a tennis net cord. Good sources: OpenGameArt ("100 CC0 metal and wood SFX",
  "100 CC0 SFX"), Kenney "Impact Sounds" (CC0), Freesound (filter by CC0).
- **Full wish list (Polish, owner searches the libraries): `docs/SOUNDS.md`** (sections A-H, priorities 1-3, search terms; owner decided against synthesised and the old Freesound #345759 cuts).
- Current recordings (v0.174): the owner's own padel recordings (Dawid Jaz, 28.11.2026; sources in `tools/sounds_src/`, processed by `tools/make_owner_sounds.py`). Kinds: hit_flat, hit_vibora, hit_bajada, hit_dejada, hit_smash, hit_bandeja, hit_lob, hit_volley, hit_serve, power_smash (Por Tres sequence a 8.3-9.5 s, ducks the glass sound 1.4 s), mesh, glass. Floor and net are still synthesised. The old Freesound #345759 cuts are removed. Audition at `/sounds.html`.
- Licence register (v0.175): `coin_flip_01` from Freesound 677853 "coin flip ping" by el_boss (CC0); `crowd_point_01` and `crowd_match_01` from Freesound 859009 "Small Auditorium Crowd Applause and Cheering" by ElevatorFan2020 (CC0), with a hall reverb (point: shortened, fades out; match: four layered copies, louder); `special_01` made from the owner's smash recording (reverse swell into the hit). Sources in `tools/sounds_src/`, scripts `tools/make_freesound_sounds.py`, `tools/make_special_sound.py`.
- UI beeps (`sfx('select')`, `sfx('point')`, ...) are still square-wave placeholders.

## Licensing
Everything must be original or properly licensed (record the licence next to the file or in this doc).
No assets from Captain Tsubasa, Tecmo, or any other game.
