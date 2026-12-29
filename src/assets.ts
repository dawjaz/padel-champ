import { COURTS, courtKey } from './art/specialMoves';
/**
 * Asset manifest. Files live in `public/assets/` and are loaded once by BootScene.
 * To swap a placeholder rectangle for a sprite: drop the PNG into public/assets/sprites/,
 * add it to `images` below, then use `this.add.image(x, y, key)` in the scene.
 * See docs/ASSETS.md.
 */
export interface AssetEntry {
  key: string;
  /** Path relative to public/assets/ */
  path: string;
}

export const ASSETS: { images: AssetEntry[]; audio: AssetEntry[] } = {
  images: [
    // Brand (PorTres, direction C, see design/brand-proposals): the logo layers share one frame, so they stack for the intro.
    ...['all', 'word', 'por', 'tag', 'flame', 'shards', 'ball'].map((k) => ({ key: `logo_${k}`, path: `brand/logo_${k}.png` })),
    { key: 'logo_bar', path: 'brand/logo_bar.png' },
    { key: 'brand_cracks', path: 'brand/cracks.png' },
    { key: 'start_bg', path: 'brand/start_bg.jpg' },
    // The cutscenes between games: the finals arena from the start screen as a close-up, stands far out of focus (Blender,
    // tools/blender/portres_title.py --concept arena --cut).
    { key: 'cut_game_bg', path: 'cuts/game_backdrop.jpg' },
    // Before a match: the players' tunnel, the bright arena at its end (tools/blender/portres_cuts.py), behind the rival's chat and
    // the walk-on.
    { key: 'cut_tunnel', path: 'cuts/tunnel.jpg' },
    // The real court behind the special shots (tools/blender/portres_title.py --concept arena --tile all), 480x480.
    ...COURTS.map((c) => ({ key: courtKey(c), path: `specials/${c}.jpg` })),
    // The packs as rendered in Blender (tools/blender/portres_packs.py): the shop and the face-down cards.
    ...['gear', 'premium'].map((k) => ({ key: `pack_icon_${k}`, path: `packs/icon_${k}.png` })),
    // Links to the PorTres social accounts (Settings); brand tiles built from design/social/.
    ...['instagram', 'tiktok', 'youtube', 'x'].map((k) => ({ key: `social_${k}`, path: `social/${k}.png` })),
  ],
  audio: [],
};

/** The intro's rendered background (Blender, 540x960 H.264, no sound): fetched by BootScene outside the loader, see introVideo.ts. */
export const INTRO_VIDEO = 'brand/intro_bg.mp4';

/**
 * The start screen's living background (Blender, tools/blender/portres_title.py --concept arena): a seamless 6 s loop, 540x960
 * H.264, no sound. `start_bg.jpg` is its first frame, shown at once and kept when the video cannot play.
 */
export const START_VIDEO = 'brand/start_loop.mp4';

/** The rendered backdrop of a city (Blender, tools/blender/portres_cities.py): 720x1280 JPG, loaded when its tournament starts. */
export const cityBackdropPath = (city: string): string => `cities/city_${city.toLowerCase().replace(/ /g, '-')}.jpg`;
export const cityBackdropKey = (city: string): string => `city_${city.toLowerCase().replace(/ /g, '-')}`;

export function assetUrl(path: string): string {
  return `${import.meta.env.BASE_URL}assets/${path}`;
}
