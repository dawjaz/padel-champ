import type Phaser from 'phaser';
import { DEBUG } from './debug';
import { GAME_VERSION, HD_SCALE, HEIGHT, WIDTH } from './config';

/**
 * TEMPORARY TEST AID, TAKE IT OUT BEFORE THE 1.0 PRODUCTION BUILD (owner, 2026-12-14; docs/HANDOFF.md, lista RC).
 *
 * A small FPS readout in the top-left corner, to measure the smoothness of the game on the Android test phone against the iPhone
 * (item 14 of the post-test list). It is shown only in builds made with `npm run build:app:testads` (VITE_TEST_ADS=1) and in debug
 * mode (dev server or ?debug), so a normal `npm run build:app` (the production build, live ads) never shows it. To remove it:
 * delete this file, `fpsMeter.test.ts` and the two lines in `main.ts` that mention it.
 */
const SHOW: boolean = import.meta.env.VITE_TEST_ADS === '1' || DEBUG;

export interface FrameSummary {
  /** Frames drawn per second over the window. */
  fps: number;
  /** The longest frame in the window, in ms. */
  worstMs: number;
  /** Frames longer than 33 ms (below 30 FPS): the visible stutter. */
  slow: number;
}

/** Summary of the gaps between frames (ms) collected over `windowMs`. Pure, tested. */
export function summarizeFrames(gaps: readonly number[], windowMs: number): FrameSummary {
  if (gaps.length === 0 || windowMs <= 0) return { fps: 0, worstMs: 0, slow: 0 };
  let worst = 0;
  let slow = 0;
  for (const g of gaps) {
    if (g > worst) worst = g;
    if (g > 33) slow++;
  }
  return { fps: Math.round((gaps.length * 1000) / windowMs), worstMs: Math.round(worst), slow };
}

/** Call once after the game is created. Does nothing in production builds. */
export function attachFpsMeter(game: Phaser.Game): void {
  if (!SHOW || typeof document === 'undefined') return;
  const el = document.createElement('div');
  el.style.cssText =
    'position:fixed;left:4px;top:calc(env(safe-area-inset-top,0px) + 2px);z-index:99999;pointer-events:none;' +
    'font:10px/1.3 ui-monospace,Menlo,Consolas,monospace;color:#9dff6a;background:rgba(0,0,0,.55);padding:2px 5px;border-radius:4px;' +
    'white-space:pre';
  document.body.appendChild(el);
  const renderer = game.renderer.type === 2 ? 'WEBGL' : 'CANVAS';
  const info = `v${GAME_VERSION} ${renderer} ${WIDTH * HD_SCALE}x${HEIGHT * HD_SCALE} dpr ${(window.devicePixelRatio || 1).toFixed(1)}`;

  let gaps: number[] = [];
  let last = performance.now();
  let windowStart = last;
  game.events.on('postrender', () => {
    const now = performance.now();
    gaps.push(now - last);
    last = now;
    if (now - windowStart < 1000) return;
    const s = summarizeFrames(gaps, now - windowStart);
    el.textContent = `FPS ${s.fps}  worst ${s.worstMs} ms  slow ${s.slow}\n${info}`;
    gaps = [];
    windowStart = now;
  });
}
