# Assets

Files live in `public/assets/` (served as-is by Vite, copied into `dist/`).

```
public/assets/
  sprites/   PNG sprite sheets and images
  audio/     music and sound effects (ogg + mp3 for cross-browser support)
```

## Brand
`public/assets/brand/`: the PorTres logo and its layers, the bar logo, intro and start-screen art (see `design/brand/README.md`).
`brand/intro_bg.mp4` (v0.207): the intro's video background, our own Blender render (2026-12-16), no third-party material; sounds of the intro are the game's own (glass, `firework_1`).
`brand/start_loop.mp4` + `brand/start_bg.jpg` (v0.218): the start screen's finals arena (seamless 6 s loop, 540x960, no sound) and its first frame (720x1280 still, also the fallback), our own Blender render from `tools/blender/portres_title.py --concept arena` (2026-12-17); the crowd, beams and boards are built in the script, no third-party material. They replace the drawn start background.
`cuts/game_backdrop.jpg`, `packs/burst_gamewon.mp4`, `packs/burst_gamelost.mp4` (v0.220): the between-games cutscenes' backdrop (the finals arena close-up) and lights, our own Blender renders (`portres_title.py --cut`, `portres_packs.py`), 2026-12-17; no third-party material.
`audio/celebration/game_won_a/b.mp3`, `game_lost_a/b.mp3` (v0.220): our own, from `tools/make_celebration_sounds.py`: FluidR3 GM (MIT) bell and celesta, our synthesis, the game's own recordings (`flat_01`, `glass_hard_01`, `crowd_game_01`, `crowd_ooh_soft_01`).
`cuts/tunnel.jpg`, `packs/burst_versus.mp4` (v0.221): the players' tunnel (`tools/blender/portres_cuts.py`) and the VS clash (`portres_packs.py`), our own Blender renders, 2026-12-17; no third-party material.
`audio/celebration/faceoff.mp3`, `versus.mp3`, `walk_on.mp3` (v0.221): our own, from `tools/make_celebration_sounds.py` (FluidR3 GM, MIT; our synthesis; the game's own recordings `crowd_game_01`, `crowd_ooh_01`, `flat_01`).
`packs/burst_matchwon.mp4` (v0.222): the match-won burst, our own Blender render (`portres_packs.py`), 2026-12-17.
`audio/celebration/match_won.mp3`, `handshake_won.mp3`, `handshake_lost.mp3`, `match_lost.mp3`, `rain_out.mp3` (v0.222): our own, from `tools/make_celebration_sounds.py` (FluidR3 GM, MIT; our synthesis; the game's own recordings `flat_01`, `crowd_game_01`, `crowd_ooh_soft_01`).
`cities/city_<slug>.jpg` (v0.209): city backdrops of the tournament-start cutscene, our own Blender renders made with `tools/blender/portres_cities.py` (generic shapes, no third-party material).
`packs/icon_<pack>.png` (v0.210), `packs/pack_<pack>.mp4` and `packs/burst_<rarity|levelup>.mp4` (v0.214): the foil packs, their opening clips and the reveal bursts, our own Blender renders (`tools/blender/portres_packs.py`, rendered by the owner).
`season/season_start.mp4` (v0.215): the season-start globe, our own Blender render (`tools/blender/portres_season.py`); land from NOAA GLOBE (public domain) via the MIT-licensed `global-land-mask` package.
`ceremony/ceremony_<division>.mp4` (v0.208 code, clips since v0.219): the nine title ceremony clips (rise, bronze, silver, gold, platinum, p2, p1, major, finals; 8 s, 540x960, no sound, 12 MB together), our own Blender renders made with `tools/blender/portres_ceremony.py` (rendered by the owner on his PC, 2026-12-17); no third-party material. Since v0.304 also `ceremony_club.mp4` and `ceremony_regional.mp4` (5 s, the same script, rendered in the cloud on 2026-12-27).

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
- Licence register (v0.200, coin toss): `public/assets/audio/celebration/coin_toss_a.mp3` and `coin_toss_b.mp3`, own synthesis only (no samples, no soundfont), made by the last section of `tools/make_celebration_sounds.py`. Accepted by the owner 2026-12-07 (he chose to use both at random). They replace the owner's `coin_flip_01` recording in the game (file still in the manifest, unused).
- Licence register (v0.199, title ceremonies): `public/assets/audio/celebration/*.mp3`, made by `tools/make_celebration_sounds.py`. Music = our own short pieces rendered with the FluidR3 GM soundfont (MIT licence, (c) 2000-2002, 2008 Frank Wen; (c) 2008 Toby Smithe; Debian package `fluid-soundfont-gm`); fireworks, whooshes and deep hits = our own synthesis; applause = the owner's `crowd_game_01`. Accepted by the owner 2026-12-04. Style: `docs/SOUNDS.md`.
- Licence register (v0.193): `hall_hard_01/02`, `hall_mid_01/02`, `hall_soft_01/02` from the owner's files odbicie1..3 of 2026-12-02 (supplied in
  chat, his responsibility for the licence). Sources `tools/sounds_src/owner_2026-12-02_odbicie*.mp3`, script `tools/make_hall_hits.py`.
- Licence register (v0.191): `special_01` is our own (`tools/make_power_smash.py` v3, synthesis + the game's recordings). `power_smash_01/02` are the owner's earlier recordings again.
- Licence register (v0.189): `jingle_win_01`, `jingle_lose_01`, `jingle_point_01`, `special_01`, `tour_intro_01`, `retire_01` are our own,
  generated by `tools/make_ui_jingles.py` (synthesis + the game's own recordings listed below, incl. the owner's crowd files).
- Licence register (v0.236): `mesh_soft_01`, `mesh_01`, `mesh_hard_01` REPLACED by three takes of the owner's close recording
  `krata_sound1.ogg` of 2026-12-20 (supplied in chat, his responsibility for the licence): rumble cut, glassy top taken down, the hall of a full
  arena added. Source `tools/sounds_src/owner_2026-12-20_krata_sound1.ogg`, script `tools/make_mesh_v236.py` (the v0.187 files from
  `crate.mp3` are gone; `tools/make_mesh_v187.py` stays as history). A "cleaned" variant (spectral subtraction + expander) was rejected.
- Licence register (v0.187): `mesh_soft_01`, `mesh_01`, `mesh_hard_01` from the owner's file "crate.mp3" of 2026-11-30 (supplied
  in chat, his responsibility for the licence). Source `tools/sounds_src/owner_2026-11-30_crate.mp3`, script `tools/make_mesh_v187.py`.
- Licence register (v0.301): `hall_murmur_01`, `heartbeat_01`, `perfect_01` are made only of recordings already listed here (`crowd_ooh_*`, `crowd_game_01`, `floor_01`, `power_smash_01`). Script `tools/make_match_feel.py`.
- Licence register (v0.192): `crowd_ooh_01/02`, `crowd_ooh_soft_01/02`, `crowd_ooh_big_01/02` re-cut from the owner's `crowd2_surprised.mp3` (30.11, his responsibility for the licence), soft attack, pitch / layer variants. Script `tools/make_crowd_v192.py`; replace `crowd_ooh_01` of v0.184.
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

- Serve and volley (v0.194): `serve_hard/mid/soft_01-02` and `volley_full_01-03` made from the owner's own recordings `odbicie1..3` (2026-12-02, in `tools/sounds_src/`) by `tools/make_serve_volley.py`. Own recordings, no third-party licence.
