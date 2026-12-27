/**
 * Where the camera stands and how the match screen is divided (v0.246). Pure, tested.
 * The menus keep the 360x640 screen; the match fills a tall phone (up to 360x800), so its camera, its dock and its HUD depend on
 * the height of the screen. The camp uses the same kind of camera over its instruction panel.
 */
export interface CameraView {
  id: string;
  /** Logical height of the picture. */
  h: number;
  /** Pixels per metre at the near baseline, camera distance (m) from it, screen y of the far and the near baseline. */
  near: number;
  dist: number;
  y0: number;
  y1: number;
}

/** How tall a player looks on the screen, in court metres (a big head, so a bit exaggerated): the same in the match and in the camp. */
export const PLAYER_HEIGHT_M = 2.05;

export const MIN_H = 640;
export const MAX_H = 800;
/** The arena picture is this much wider than the screen on both sides: room for the camera to travel along the side glass. */
export const ARENA_MARGIN = 76;

/** The logical height of a match on a screen of this size (CSS px): 9:16 and wider screens keep 640, taller ones get more court. */
export const matchHeight = (w: number, h: number): number => (w > 0 && h > 0 ? Math.max(MIN_H, Math.min(MAX_H, 2 * Math.round((360 * h) / w / 2))) : MIN_H);

/** The camp fills the phone like a match; under the court an instruction panel this high (plus the gesture bar of the phone). */
export const CAMP_PANEL_H = 150;
/** Top edge of the camp's instruction panel. */
export const campPanel = (h: number, insetBottom = 0): number => Math.round(h - CAMP_PANEL_H - Math.max(insetBottom, Math.min(1, (h - MIN_H) / 140) * 14));
/** The match's camera (same size of the court and of the players); only where the court lies on the screen differs. */
export function campView(h: number, panel = campPanel(h)): CameraView {
  const tall = Math.max(0, Math.min(1, (h - MIN_H) / 140));
  return { id: `camp${h}-${panel}`, h, near: 43, dist: 13.5, y0: Math.round(150 + 66 * tall), y1: panel - 10 };
}

/**
 * The match camera stands still when the choices slide in (v0.251): the court is framed once, high enough that the dock comes up over the
 * floor in front of it. (Before, the picture moved up by about 120 px for every menu and back again, which was felt as a shaking screen.)
 */
export function matchView(h: number, l: MatchLayout = matchLayout(h)): CameraView {
  const y0 = l.hudBottom + 62;
  return { id: `match${h}-${y0}`, h, near: 43, dist: 13.5, y0, y1: y0 + Math.round(h * 0.664) - 86 };
}

export interface MatchLayout {
  h: number;
  /** Top edge of the scoreboard, and its bottom. */
  hud: number;
  hudBottom: number;
  /** Centre lines of the big banner (WINNER!) and the chip under it, between the scoreboard and the far glass. */
  banner: number;
  bannerSub: number;
  /** Lowest line for texts and buttons (above the gesture bar). */
  bottom: number;
}

/** `insetTop` / `insetBottom`: the safe areas of the phone in logical px (0 when unknown: tall phones then get a sensible minimum). */
export function matchLayout(h: number, insetTop = 0, insetBottom = 0): MatchLayout {
  const tall = (h - MIN_H) / (780 - MIN_H);
  const hud = Math.round(Math.max(6, insetTop + 4, Math.min(1, tall) * 34));
  const hudBottom = hud + 42;
  return { h, hud, hudBottom, banner: hudBottom + 34, bannerSub: hudBottom + 65, bottom: Math.round(h - Math.max(8, insetBottom + 4, Math.min(1, tall) * 20)) };
}

export const DOCK_GAP = 6;
/** Columns, rows and button size of the dock for `n` buttons (`dirs`: three ways side by side and BACK). Buttons never get flatter than 38. */
export function dockGrid(n: number, dirs = false): { cols: number; rows: number; w: number; h: number } {
  const cols = n <= 2 ? Math.max(1, n) : n === 4 && !dirs ? 2 : 3;
  const rows = Math.ceil(n / cols);
  return { cols, rows, w: (360 - 20 - DOCK_GAP * (cols - 1)) / cols, h: rows <= 2 ? 46 : rows === 3 ? 42 : 38 };
}

/** Height of the dock: the text rows on top (`head`) and the buttons. */
export const dockHeight = (rows: number, btnH: number, head: number): number => 8 + head + rows * (btnH + DOCK_GAP);

/**
 * Sideways travel of the camera: the player or the ball at `x` (screen px of the resting camera) is brought towards the middle, so a ball
 * that comes off the side glass is played well inside the screen. Nothing moves for the middle of the court.
 */
export function panFor(x: number, max = 60): number {
  const d = x - 180;
  const off = Math.max(0, Math.abs(d) - 28);
  return Math.sign(d) * Math.min(max, off * 0.55);
}

/**
 * Where the camera waits for a serve from the near side: well over to the server's side (`x`: his screen px at the resting camera), so he
 * stands inside the picture. It is there before the choices open, because the court does not move under an open menu.
 */
export const servePanFor = (x: number, max = 60): number => Math.max(-max, Math.min(max, (x - 180) * 0.75));

/** The near back wall: how bright it is at rest and with the ball at it, and how much of it is left in front of a player. */
export const NEAR_WALL_REST = 0.45;
export const NEAR_WALL_LIT = 1;
export const NEAR_WALL_OVER_PLAYER = 0.2;
export interface ScreenBox { x: number; half: number; top: number; bottom: number }

/** Share (0..1) of the near wall shown at screen x, for a part of it between `top` and `bottom`: it fades softly in front of the players. */
export function nearWallFade(x: number, top: number, bottom: number, players: readonly ScreenBox[]): number {
  let k = 1;
  for (const p of players) {
    if (p.bottom < top || p.top > bottom) continue;
    const u = Math.max(0, Math.min(1, (Math.abs(x - p.x) - p.half) / (p.half * 0.8)));
    k = Math.min(k, NEAR_WALL_OVER_PLAYER + (1 - NEAR_WALL_OVER_PLAYER) * u * u * (3 - 2 * u));
  }
  return k;
}
