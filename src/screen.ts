import type Phaser from 'phaser';
import { HD_SCALE, HEIGHT, WIDTH } from './config';
import { matchHeight } from './view';

/** The size of the box the game is fitted into (CSS px). */
function box(): { w: number; h: number } {
  const el = document.getElementById('game');
  return { w: el?.clientWidth || window.innerWidth, h: el?.clientHeight || window.innerHeight };
}

/** Makes the canvas as tall as the phone (the match); returns its logical height. `resetScreen` puts the 640 of the menus back. */
export function fillScreen(scene: Phaser.Scene): number {
  const b = box();
  const h = matchHeight(b.w, b.h);
  if (scene.scale.gameSize.height !== h * HD_SCALE) scene.scale.setGameSize(WIDTH * HD_SCALE, h * HD_SCALE);
  return h;
}
export function resetScreen(scene: Phaser.Scene): void {
  if (scene.scale.gameSize.height !== HEIGHT * HD_SCALE) scene.scale.setGameSize(WIDTH * HD_SCALE, HEIGHT * HD_SCALE);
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
