import type Phaser from 'phaser';
import { sfx } from '../audio';
import { rhythm } from '../haptics';
import { bakedShape, drawCard, TC, themeText } from '../theme';

/** A small card with the share sign: "the title card is one touch away". */
export function shareButton(scene: Phaser.Scene, x: number, y: number, go: () => void): void {
  const w = 74;
  const h = 62;
  const rt = bakedShape(scene, x - w / 2, y - h / 2, w, h, (g) => {
    drawCard(g, w, h, { radius: 14, fill: 0xfff3d6 });
    const cx = w / 2;
    const cy = 24;
    g.lineStyle(3, TC.orange, 1).lineBetween(cx - 7, cy, cx + 8, cy - 9).lineBetween(cx - 7, cy, cx + 8, cy + 9);
    g.fillStyle(TC.orange, 1).fillCircle(cx - 8, cy, 5).fillCircle(cx + 8, cy - 9, 5).fillCircle(cx + 8, cy + 9, 5);
  }).rt;
  const t = themeText(scene, x, y + 20, 'SHARE', { size: 11, font: 'display' });
  if (t.width > w - 10) t.setScale((w - 10) / t.width);
  let down = false;
  scene.add.zone(x, y, w + 6, h + 6).setInteractive({ useHandCursor: true }).on('pointerdown', () => {
    if (down) return;
    down = true;
    sfx('select');
    rhythm([[0, 'light']]);
    scene.tweens.add({ targets: [rt, t], y: '+=3', duration: 50, yoyo: true, onComplete: () => { down = false; go(); } });
  });
}
