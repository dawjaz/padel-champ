import type Phaser from 'phaser';
import { CLIPS } from '../art/human/clips';
import { drawHuman } from '../art/human/draw';
import { along, solve, STAND } from '../art/human/skeleton';
import { lookOf, racketOps } from '../art/toon/character';
import { drawOps } from '../art/toon/ops';
import type { LookItem } from '../career/wardrobe';
import { kitLook, type Kit } from '../career/honours';
import type { Appearance } from '../game/types';

const SIZE = 160;
const PREFIX = 'look:';
/** The moment of a celebration that says most about it. */
const MOMENT: Record<string, [keyof typeof CLIPS, number]> = { classic: ['fist', 0.82], archer: ['archer', 1.4], serenade: ['serenade', 0.78], torero: ['torero', 1.0], maestro: ['maestro', 2.1], salute: ['salute', 1.1] };
const FLAME: Record<string, string[]> = { classic: ['#7a4a16', '#ffa53d', '#f6ffb0'], fire: ['#c81e00', '#ff6a00', '#ffd84a'], ice: ['#1b6fd6', '#7fd8ff', '#ffffff'], neon: ['#ff3d9a', '#7a3dff', '#2bd4ff'] };

const over = (base: Appearance, it: LookItem): Appearance => (it.from === 'title' && it.slot === 'outfit' ? kitLook(base, it.id as Kit) : { ...base, ...(it.look ?? {}) });

/** The picture of a look on the hero himself (`own`: his gear alone, for the outfits and rackets; `now`: as he stands there, for the celebrations). */
export function lookThumb(scene: Phaser.Scene, it: LookItem, own: Appearance, now: Appearance = own): string {
  const key = `${PREFIX}${it.slot}:${it.id}`;
  if (scene.textures.exists(key)) return key;
  const c = scene.textures.createCanvas(key, SIZE, SIZE)!;
  const g = c.getContext();
  if (it.slot === 'outfit') {
    const k = 1.16;
    g.setTransform(k, 0, 0, k, SIZE / 2 - 100 * k, -84);
    drawOps(g, drawHuman(lookOf(over(own, it)), solve(STAND, { female: own.gender === 'female' }), { yaw: 0, racket: false, mood: 'smile' }));
  } else if (it.slot === 'cele') {
    const [clip, at] = MOMENT[it.id];
    const k = 0.52;
    g.setTransform(k, 0, 0, k, SIZE / 2 - 100 * k, -16);
    drawOps(g, drawHuman(lookOf(now), solve(along(CLIPS[clip].keys, at), { female: own.gender === 'female' }), { yaw: 0, mood: 'grin' }));
  } else if (it.slot === 'racket') {
    g.setTransform(1.18, 0.5, -0.5, 1.18, 46, 148);
    drawOps(g, racketOps(lookOf(over(own, it))));
  } else {
    FLAME[it.id].forEach((col, i) => {
      const w = [30, 19, 8][i];
      g.fillStyle = col;
      g.globalAlpha = 0.95;
      g.beginPath();
      g.moveTo(14, 134);
      g.quadraticCurveTo(62, 116 - w * 0.4, 112 - w * 0.35, 48 - w * 0.5);
      g.lineTo(112 + w * 0.55, 48 + w * 0.5);
      g.quadraticCurveTo(70, 124 + w * 0.4, 14, 134);
      g.fill();
    });
    g.globalAlpha = 1;
    g.fillStyle = '#d9f23c';
    g.beginPath();
    g.arc(114, 44, 20, 0, Math.PI * 2);
    g.fill();
    g.strokeStyle = '#fff';
    g.lineWidth = 3.4;
    g.beginPath();
    g.arc(94, 34, 21, -0.4, 1.3);
    g.stroke();
    g.strokeStyle = '#14213D';
    g.lineWidth = 3;
    g.beginPath();
    g.arc(114, 44, 20, 0, Math.PI * 2);
    g.stroke();
  }
  c.refresh();
  return key;
}

/** The pictures belong to this hero in this gear: they are made anew every time a screen opens. */
export function dropLookThumbs(scene: Phaser.Scene): void {
  for (const k of scene.textures.getTextureKeys()) if (k.startsWith(PREFIX)) scene.textures.remove(k);
}
