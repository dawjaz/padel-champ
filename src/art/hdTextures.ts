import type Phaser from 'phaser';
import { renderArena, renderNearWall } from './hd/arenaHd';
import { themeById } from './hd/courtThemes';
import { drawBall, renderBallCanvas, renderGlowCanvas } from './hd/ballHd';
import type { Mat3 } from './spin';
import { HD_SCALE, WIDTH } from '../config';
import { cameraView } from './camera';
import { ARENA_MARGIN } from '../view';

export const BALL_KEY = 'hd:ball';
export const GLOW_KEY = 'hd:glow';
export const ARENA_BACK_PREFIX = 'hd:arena-back:';
export const ARENA_NET_KEY = 'hd:arena-net';
export const ARENA_CHEER_PREFIX = 'hd:arena-cheer:';
/** Logical height of the top strip of the arena picture that holds the crowd (the cheering crowd only changes this strip). */
export const cheerStripH = (): number => Math.round(cameraView().y0 + 50);
/** The arena pictures start left of the screen and are wider than it (the camera travels sideways). */
export const ARENA_X = -ARENA_MARGIN;
export const ARENA_W = WIDTH + 2 * ARENA_MARGIN;

/** Logical y (in the 360x640 screen) of the top of the net strip, filled in by `ensureArenaTextures`. */
let netTopY = 0;

/** The live ball: a canvas texture that is drawn again for every orientation of the ball. */
export function ensureBallTextures(scene: Phaser.Scene): { redrawBall: (m: Mat3) => void } {
  if (!scene.textures.exists(BALL_KEY)) scene.textures.addCanvas(BALL_KEY, renderBallCanvas());
  if (!scene.textures.exists(GLOW_KEY)) scene.textures.addCanvas(GLOW_KEY, renderGlowCanvas());
  const tex = scene.textures.get(BALL_KEY) as Phaser.Textures.CanvasTexture;
  return {
    redrawBall: (m: Mat3): void => {
      const canvas = tex.getSourceImage() as HTMLCanvasElement;
      const g = canvas.getContext('2d');
      if (!g) return;
      drawBall(g, canvas.width, m);
      tex.refresh();
    },
  };
}

/**
 * Renders the arena once per court theme (about a quarter of a second) and keeps it as two textures: the back picture of
 * the theme (older themes are dropped) and the net strip. Each camera view (match height, camp) has its own.
 */
export function ensureArenaTextures(scene: Phaser.Scene, themeId = 'blue'): { netY: number; backKey: string } {
  const backKey = `${ARENA_BACK_PREFIX}${cameraView().id}:${themeId}`;
  if (!scene.textures.exists(backKey) || !scene.textures.exists(ARENA_NET_KEY)) {
    const arena = renderArena(HD_SCALE, themeById(themeId));
    for (const key of scene.textures.getTextureKeys()) {
      if (key.startsWith(ARENA_BACK_PREFIX)) scene.textures.remove(key);
    }
    if (scene.textures.exists(ARENA_NET_KEY)) scene.textures.remove(ARENA_NET_KEY);
    scene.textures.addCanvas(backKey, arena.back);
    scene.textures.addCanvas(ARENA_NET_KEY, arena.net);
    netTopY = arena.netY;
  }
  return { netY: netTopY, backKey };
}

export const NEAR_WALL_PREFIX = 'hd:near-wall:';
/** The near back wall of this camera view (glass, mesh, rails), drawn once. */
export function ensureNearWallTexture(scene: Phaser.Scene): { key: string; y: number; split: number } {
  const key = `${NEAR_WALL_PREFIX}${cameraView().id}`;
  const known = nearWalls.get(key);
  if (known && scene.textures.exists(key)) return { key, ...known };
  const { c, y, split } = renderNearWall(HD_SCALE);
  for (const k of scene.textures.getTextureKeys()) if (k.startsWith(NEAR_WALL_PREFIX)) scene.textures.remove(k);
  scene.textures.addCanvas(key, c);
  nearWalls.set(key, { y, split });
  return { key, y, split };
}
const nearWalls = new Map<string, { y: number; split: number }>();

/** The plain crowd the cheering groups are compared with (kept for the theme and camera view of the last one). */
let cheerPlain: { prefix: string; data: Uint8ClampedArray } | null = null;

/**
 * One group of the crowd celebrating (see venueHd.ts, CHEER_GROUPS): the arena picture rendered with that group standing and
 * cheering, cut down to the strip that holds the stands, and made transparent wherever it matches the plain picture. So several
 * groups can be faded in together over the arena, and the walls in front of the stands stay as they are. Rendered on demand (a second
 * arena render each), so call it while nothing moves.
 */
export function ensureCheerTexture(scene: Phaser.Scene, themeId: string, group: number): string {
  const prefix = `${ARENA_CHEER_PREFIX}${cameraView().id}:${themeId}:`;
  const key = `${prefix}${group}`;
  if (scene.textures.exists(key)) return key;
  for (const k of scene.textures.getTextureKeys()) if (k.startsWith(ARENA_CHEER_PREFIX) && !k.startsWith(prefix)) scene.textures.remove(k);
  // Half the resolution of the arena: the crowd is drawn soft anyway, and four full-size pictures cost four stutters of 150 ms each.
  const scale = HD_SCALE / 2;
  const w = Math.ceil(ARENA_W * scale);
  const h = Math.ceil(cheerStripH() * scale);
  const pixels = (cheerGroup?: number): ImageData => {
    const c = renderArena(scale, themeById(themeId), { cheerGroup, read: true, top: cheerStripH() }).back;
    return c.getContext('2d')!.getImageData(0, 0, w, h);
  };
  if (cheerPlain?.prefix !== prefix) cheerPlain = { prefix, data: pixels().data };
  const strip = document.createElement('canvas');
  strip.width = w;
  strip.height = h;
  const img = pixels(group);
  const ref = cheerPlain.data;
  const d = img.data;
  for (let i = 0; i < d.length; i += 4) {
    const diff = Math.abs(d[i] - ref[i]) + Math.abs(d[i + 1] - ref[i + 1]) + Math.abs(d[i + 2] - ref[i + 2]);
    d[i + 3] = Math.min(255, diff * 24);
  }
  strip.getContext('2d')?.putImageData(img, 0, 0);
  scene.textures.addCanvas(key, strip);
  return key;
}

export const SHADOW_KEY = 'flat:shadow';
export const RING_KEY = 'flat:ring';
export const DOT_KEY = 'flat:dot';

/** Flat white-on-clear pictures (a filled ellipse, an ellipse outline, a dot) that the match tints and scales instead of redrawing vector shapes every frame. */
export function ensureFlatTextures(scene: Phaser.Scene): void {
  const make = (key: string, w: number, h: number, draw: (g: CanvasRenderingContext2D) => void): void => {
    if (scene.textures.exists(key)) return;
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    const g = c.getContext('2d');
    if (g) draw(g);
    scene.textures.addCanvas(key, c);
  };
  make(SHADOW_KEY, 64, 24, (g) => {
    g.fillStyle = '#000000';
    g.beginPath();
    g.ellipse(32, 12, 32, 12, 0, 0, Math.PI * 2);
    g.fill();
  });
  make(RING_KEY, 96, 40, (g) => {
    g.strokeStyle = '#ffe066';
    g.lineWidth = 4;
    g.beginPath();
    g.ellipse(48, 20, 45, 17, 0, 0, Math.PI * 2);
    g.stroke();
  });
  make(DOT_KEY, 32, 32, (g) => {
    g.fillStyle = '#fff4a0';
    g.beginPath();
    g.arc(16, 16, 16, 0, Math.PI * 2);
    g.fill();
  });
}

/** A coin face for the coin toss ('H' or 'T'), painted once: a shape drawn every frame is triangulated every frame. */
export function ensureCoinTexture(scene: Phaser.Scene, face: 'H' | 'T'): string {
  const key = `hd:coin:${face}`;
  if (scene.textures.exists(key)) return key;
  const S = HD_SCALE * 2;
  const size = 60;
  const canvas = document.createElement('canvas');
  canvas.width = size * S;
  canvas.height = size * S;
  const g = canvas.getContext('2d');
  if (g) {
    g.scale(S, S);
    const disc = (r: number, fill: string, stroke: string, line: number): void => {
      g.beginPath();
      g.arc(size / 2, size / 2, r, 0, Math.PI * 2);
      g.fillStyle = fill;
      g.fill();
      g.lineWidth = line;
      g.strokeStyle = stroke;
      g.stroke();
    };
    disc(26, '#b8860b', '#5a3d00', 3);
    disc(21, '#ffd447', '#fff2a8', 2);
    g.fillStyle = '#7a5200';
    g.font = '800 28px "Baloo 2", "Trebuchet MS", sans-serif';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText(face, size / 2, size / 2 + 2);
  }
  scene.textures.addCanvas(key, canvas);
  return key;
}
