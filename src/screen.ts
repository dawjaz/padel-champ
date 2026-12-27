import type Phaser from 'phaser';
import { HD_SCALE, HEIGHT, WIDTH } from './config';
import { matchHeight } from './view';

/** The size of the box the game is fitted into (CSS px). */
function box(): { w: number; h: number } {
  const el = document.getElementById('game');
  return { w: el?.clientWidth || window.innerWidth, h: el?.clientHeight || window.innerHeight };
}

/** Logical height of the game on this phone: 640 on 9:16 and wider screens, up to 800 on tall ones. The same for every screen, so the canvas never changes its size between a menu and a match. */
export function screenHeight(): number {
  const b = box();
  return matchHeight(b.w, b.h);
}

/** Makes the canvas as tall as the phone (it is already, unless the window has changed); returns its logical height. */
export function fillScreen(scene: Phaser.Scene): number {
  const h = screenHeight();
  if (scene.scale.gameSize.height !== h * HD_SCALE) scene.scale.setGameSize(WIDTH * HD_SCALE, h * HD_SCALE);
  return h;
}

/**
 * The frame of a menu screen. Menus are laid out on 360 x 640; on a taller phone that box stays in the middle and the screen goes on above
 * and below it, from `top` (0 or less) to `bottom` (640 or more).
 */
export interface MenuFrame {
  h: number;
  top: number;
  bottom: number;
  /** The first line clear of the notch and the last one clear of the gesture bar. */
  safeTop: number;
  safeBottom: number;
  /** Where the content below the title bar (58 px on the 640 screen) begins. */
  head: number;
}

export function frameOf(h: number, inset: { top: number; bottom: number }): MenuFrame {
  const extra = Math.max(0, h - HEIGHT) / 2;
  const tall = Math.min(1, (h - HEIGHT) / 140);
  const top = extra === 0 ? 0 : -extra;
  // a tall phone has a notch and a gesture bar even when it does not say so
  const safeTop = Math.min(h > HEIGHT ? top + Math.max(inset.top, tall * 30) : 0, 0);
  const safeBottom = Math.max(HEIGHT, HEIGHT + extra - Math.max(inset.bottom, tall * 18));
  return { h, top, bottom: HEIGHT + extra, safeTop, safeBottom, head: safeTop + 58 };
}

let insets: { key: string; v: { top: number; bottom: number } } | null = null;
export function menuFrame(scene: Phaser.Scene): MenuFrame {
  const h = scene.scale.gameSize.height / HD_SCALE;
  const b = box();
  const key = `${b.w}x${b.h}`;
  if (insets?.key !== key) insets = { key, v: safeInsets() };
  return frameOf(h, insets.v);
}

/** Size of a 9:16 picture or video that covers the whole of a taller phone (it stands in the middle, its sides are cut). */
export const coverSize = (f: MenuFrame): [number, number] => [Math.max(WIDTH, (f.h * 9) / 16), Math.max(HEIGHT, f.h)];

/** Draws something and moves all of it by `dy`. */
export function shifted<R>(scene: Phaser.Scene, dy: number, draw: () => R): R {
  if (dy === 0) return draw();
  const before = new Set(scene.children.list);
  const out = draw();
  for (const o of scene.children.list) if (!before.has(o)) (o as unknown as { y: number }).y += dy;
  return out;
}

/** The safe areas (notch, gesture bar) in logical px of a 360 px wide screen. */
export function safeInsets(): { top: number; bottom: number } {
  try {
    const d = document.createElement('div');
    d.style.cssText = 'position:fixed;visibility:hidden;padding-top:env(safe-area-inset-top,0px);padding-bottom:env(safe-area-inset-bottom,0px)';
    document.body.appendChild(d);
    const cs = getComputedStyle(d);
    const k = WIDTH / box().w;
    const out = { top: (parseFloat(cs.paddingTop) || 0) * k, bottom: (parseFloat(cs.paddingBottom) || 0) * k };
    d.remove();
    return out;
  } catch {
    return { top: 0, bottom: 0 };
  }
}

/**
 * The player asked the phone for less motion (iOS: Reduce Motion, Android: Remove animations): the camera then neither zooms, punches nor
 * shakes; it only travels sideways when it has to. No switch in the game (owner, 2026-12-25). Read when a scene starts.
 */
export function wantsLessMotion(): boolean {
  try {
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  } catch {
    return false;
  }
}
