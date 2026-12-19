# Blender renders (PorTres)

Rendered video for the big moments (owner's decision 2026-12-16: the Blender look goes into 1.0). Plan and status:
project doc `claude/portres-blender-animacje.md`. Blender **5.3** (the scripts use its 5.x API).

## Title ceremonies: `portres_ceremony.py`
One script for the nine titled divisions (rise, bronze, silver, gold, platinum, p2, p1, major, finals). 8 s clips (240 frames,
30 fps, 540x960, H.264, no sound, no text), written straight to MP4 by Blender (compositor does the bloom and the vignette).

    blender -b -P portres_ceremony.py -- --division gold --out ./clips
    blender -b -P portres_ceremony.py -- --all --out ./clips
    # options: --frames 0-239  --res 540x960  --samples 32  --png  --cpu

A graphics card (OptiX, CUDA, HIP, oneAPI, Metal) is picked up by itself. Copy the files to `public/assets/ceremony/`
(`ceremony_<division>.mp4`); `CeremonyScene` plays a clip when its file is there and the drawn picture when it is not.
The design (levels, metals by the division's name, timeline: lights on at 1.5 s, the last 3 s also work alone for a
repeat title) is described at the top of the script.

## City backdrops: `portres_cities.py`
One still per city (24), 720x1280 JPG, for the tournament-start cutscene: a padel terrace in the city's court colour in front of
a skyline at sunset, dusk or night with generic landmark shapes. Each city's recipe (mood, distance, water, hills, landmarks) is
in `CITIES` at the top.

    blender -b -P portres_cities.py -- --all --out ./cities      # or --city Paris; --res 720x1280 --samples 32

Copy the files to `public/assets/cities/`.

## Packs and bursts: `portres_packs.py`
Pack opening clips (`pack_gear.mp4`, `pack_premium.mp4`: 540x960, 2.67 s, the foil pack drops in, shakes, tears open, light and
sparks pour out, the picture flashes to the light card screen) and reveal bursts on pure black for additive blending
(`burst_rare/epic/legendary.mp4`, 540x540, 1.2 s; `burst_levelup.mp4` for the level up of the result screen).

    blender -b -P portres_packs.py -- --all --out ./packs        # or --only pack_premium; --samples 48 --png --frames a-b

Copy the files to `public/assets/packs/` (the game code for them comes with the files).

## Season start (demo): `portres_season.py`
The earth at night turns from the Americas to Europe and the calendar's 24 cities light up in their court colours (6 s, 540x960,
no text; the game would add "SEASON N"). City positions are the game's own data; the land is a whole-world mask from NOAA's GLOBE
data (public domain, via the `global-land-mask` package), both packed into the script.

    blender -b -P portres_season.py -- --out ./season      # --samples 12 is enough (mostly light), --png --frames a-b

## Start screen (proposals, 17.12): `portres_title.py` and `portres_hero.py`
Three backgrounds for the start screen ("TAP TO PLAY"), each a seamless 6 s loop (180 frames) or a still:
`night` (club court under floodlights), `arena` (finals arena, full house, moving beams), `brand` (the logo's stripes as light
bars over a black mirror floor, glass shards and balls in the air). Logo, hero and TAP TO PLAY stay in code on top.

    blender -b -P portres_title.py -- --concept arena --still 0 --out ./title     # a still; without --still: the MP4 loop

The hero in 3D: the player's hero in the smash pose, built on the MakeHuman base mesh, shape targets and skeleton (CC0, from
github.com/makehumancommunity/makehuman, `makehuman/data`; point `PORTRES_MH` at that folder or copy it to
`tools/blender/makehuman/`). Clothes, shoes, strand hair, brows, a smile and the padel racket are built by the script.
Tintable parts render white and write masks (AOVs `m_shirt`, `m_bottom`, `m_shoes`, `m_racket`, `m_accent`, `m_headband`,
`m_wristband`) to `*_masks.exr`, so the game can paint the player's own colours over one render.

    blender -b -P portres_hero.py -- --gender female --light arena --shape teardrop --face carbon --out ./hero

## Intro: `intro/`
`intro_scene.py` (scene, with `common.py`) renders the frames; `post_intro.py` (OpenCV, with `fx.py`) grades them and, with
`NOLOGO=1`, makes the background used by the game (`public/assets/brand/intro_bg.mp4`; the logo is animated in code):

    python3 intro_scene.py frames 0 119 540 960 20      # bpy module (pip install bpy) or Blender's Python
    NOLOGO=1 python3 post_intro.py frames graded
    ffmpeg -framerate 30 -i graded/f%04d.png -c:v libx264 -profile:v main -level 3.1 -crf 23 -pix_fmt yuv420p -an -movflags +faststart intro_bg.mp4
