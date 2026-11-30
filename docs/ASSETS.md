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
- Current shot recordings (v0.179): cut from the YouTube video "Sound Effects - Paddle SFX. Indoors reverb" (https://www.youtube.com/watch?v=m0jBiL0jfMA). **Licence as stated by the owner (29.11.2026): "free to use in commercial projects"**; the owner checked it, it was not verified here (the page does not open from the build environment). If the licence turns out to require credit, add it in the game. Source `tools/sounds_src/yt_m0jBiL0jfMA_paddle-sfx-indoors-reverb.mp3`, script `tools/make_paddle_sfx_sounds.py` (reverb is in the recording; each cut is gated after the peak). Kinds: hit_flat (4), hit_smash (2), hit_serve (2), hit_vibora (2), hit_bandeja, hit_bajada, hit_lob, hit_volley (2), hit_dejada (2), and floor (4, played at 0.6 volume). Audition at `/sounds.html`.
- UI tap (v0.180): `ui_select_01/02` made from `dejada_01`/`volley_01` above (same source and licence), `tools/make_ui_click.py`.
- Still from the owner's own padel recordings (Dawid Jaz, 28.11.2026; `tools/sounds_src/owner_*.aac`, `tools/make_owner_sounds.py`): power_smash (Por Tres sequence a 8.3-9.5 s, ducks the glass sound 1.4 s), mesh, glass, and `special_01`. The owner's shot cuts (v0.174-v0.178) were replaced in v0.179; the script still rebuilds them. Net is still synthesised.
- Licence register (v0.187): `mesh_soft_01`, `mesh_01`, `mesh_hard_01` from the owner's file "crate.mp3" of 2026-11-30 (supplied
  in chat, his responsibility for the licence). Source `tools/sounds_src/owner_2026-11-30_crate.mp3`, script `tools/make_mesh_v187.py`.
- Licence register (v0.185): `coin_flip_01` from the owner's file "Coin Toss Flip - Sounds Effect" (backgroundsoundeffect, supplied by
  the owner in chat, his responsibility for the licence; not verified here), hall reverb added; replaces Freesound 677853.
  Source `tools/sounds_src/owner_2026-11-30_coin_toss.mp3`, script `tools/make_coin_hall.py`.
- Licence register (v0.184): `crowd_game_01`, `crowd_ooh_01`, `power_shot_01`, `glass_soft_01`, `glass_01`, `glass_hard_01` from the
  owner's files of 2026-11-30 (crowd1, crowd2_surprised, powerful_shot, glass; supplied by the owner in chat, his responsibility for the
  licence). Sources in `tools/sounds_src/owner_2026-11-30_*.mp3`, script `tools/make_owner_sounds_v184.py`. The v0.175 crowd clips are removed.
- Licence register (v0.175): `coin_flip_01` from Freesound 677853 "coin flip ping" by el_boss (CC0); `crowd_point_01` and `crowd_match_01` from Freesound 859009 "Small Auditorium Crowd Applause and Cheering" by ElevatorFan2020 (CC0), with a hall reverb (point: shortened, fades out; match: four layered copies, louder); `special_01` made from the owner's smash recording (reverse swell into the hit). Sources in `tools/sounds_src/`, scripts `tools/make_freesound_sounds.py`, `tools/make_special_sound.py`.
- UI beeps (`sfx('select')`, `sfx('point')`, ...) are still square-wave placeholders.

## Licensing
Everything must be original or properly licensed (record the licence next to the file or in this doc).
No assets from Captain Tsubasa, Tecmo, or any other game.
