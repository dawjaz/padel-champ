// The faces of the buttons on the dock of a match: painted once on a plain canvas and kept for the rest of the session. A menu opens at every
// ball the hero plays; a render texture for each of its buttons made the phone build new frame buffers just then (a stutter in 1.0.2).
import type Phaser from 'phaser';
import { HD_SCALE } from '../config';

export interface KeyFace {
  fill: number;
  /** The stripe on the left; null: none. */
  stripe: number | null;
  line: number;
  lineAlpha: number;
  pressed: boolean;
}

const css = (c: number, a = 1): string => `rgba(${(c >> 16) & 255},${(c >> 8) & 255},${c & 255},${a})`;

function round(c: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number): void {
  c.beginPath();
  c.moveTo(x + r, y);
  c.arcTo(x + w, y, x + w, y + h, r);
  c.arcTo(x + w, y + h, x, y + h, r);
  c.arcTo(x, y + h, x, y, r);
  c.arcTo(x, y, x + w, y, r);
  c.closePath();
}

/** The key of the picture of a button `w` x `h` (logical px); drawn at 1 / HD_SCALE with its top-left corner at the button's. */
export function keyFace(scene: Phaser.Scene, w: number, h: number, f: KeyFace): string {
  const key = `key:${Math.round(w * 10)}x${Math.round(h * 10)}:${f.fill}:${f.stripe}:${f.line}:${f.lineAlpha}:${f.pressed ? 1 : 0}`;
  if (scene.textures.exists(key)) return key;
  const t = scene.textures.createCanvas(key, Math.ceil(w * HD_SCALE), Math.ceil((h + 2) * HD_SCALE))!;
  const c = t.getContext();
  c.scale(HD_SCALE, HD_SCALE);
  const y = f.pressed ? 1.5 : 0;
  c.fillStyle = css(f.fill);
  round(c, 0, y, w, h, 10);
  c.fill();
  if (f.pressed) {
    c.fillStyle = css(0xffffff, 0.14);
    c.fill();
  }
  if (f.stripe !== null) {
    c.fillStyle = css(f.stripe);
    round(c, 3, 8, 4, h - 16, 2);
    c.fill();
  }
  c.strokeStyle = css(f.line, f.lineAlpha);
  c.lineWidth = 1.5;
  round(c, 0.75, 0.75, w - 1.5, h - 1.5, 10);
  c.stroke();
  t.refresh();
  return key;
}
