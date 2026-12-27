import type Phaser from 'phaser';
import { tournamentActive } from '../career/careerFlow';
import { WIDTH } from '../config';
import { rhythm } from '../haptics';
import { sfx } from '../audio';
import { getSave } from '../save';
import { bakedShape, TC, themeText } from '../theme';

let shown: Phaser.GameObjects.Container | null = null;

/** The packs are closed during a tournament: a speech bubble that hangs from the tab. Another touch makes it hop. */
function closedBubble(scene: Phaser.Scene, tabX: number, y: number): void {
  if (shown?.active && shown.scene === scene) {
    scene.tweens.add({ targets: shown, y: y - 5, duration: 70, yoyo: true, ease: 'Quad.easeOut' });
    return;
  }
  const w = 268;
  const h = 62;
  const left = 12 - tabX;
  const g = scene.add.graphics();
  const path = (d: number): void => {
    g.fillRoundedRect(left - d, 10 - d, w + d * 2, h + d * 2, 14 + d);
    g.fillTriangle(-11 - d, 12, 11 + d, 12, 0, -2 - d * 1.4);
  };
  g.fillStyle(0x000000, 0.3).fillRoundedRect(left - 1, 15, w + 2, h + 1, 15);
  g.fillStyle(TC.navy, 1);
  path(2.5);
  g.fillStyle(0xfff3c4, 1);
  path(0);
  const head = themeText(scene, WIDTH / 2, 32, 'FINISH THE TOURNAMENT FIRST', { size: 16, font: 'display', color: TC.navy });
  const sub = themeText(scene, WIDTH / 2, 54, 'Packs open again after your last match.', { size: 12, color: TC.navy });
  for (const t of [head, sub]) t.setX(left + w / 2).setScale(Math.min(1, (w - 24) / t.width));
  const c = (shown = scene.add.container(tabX, y, [g, head, sub]).setDepth(9500).setScale(0.6).setAlpha(0));
  scene.tweens.add({ targets: c, scale: 1, alpha: 1, duration: 170, ease: 'Back.easeOut' });
  scene.tweens.add({ targets: c, alpha: 0, delay: 3200, duration: 260, onComplete: () => c.destroy() });
}

/** The two halves of the shop: packs and boosts for coins, looks from the store. While the packs are closed a bubble under their tab says why. */
export function shopTabs(scene: Phaser.Scene, y: number, on: 'packs' | 'looks', from: string): Phaser.GameObjects.GameObject[] {
  const w = 168;
  const bar = bakedShape(scene, 12, y, WIDTH - 24, 30, (g) => {
    g.fillStyle(TC.navyDark, 1).fillRoundedRect(0, 0, WIDTH - 24, 30, 11).lineStyle(1.5, 0x9fd3dc, 0.35).strokeRoundedRect(0, 0, WIDTH - 24, 30, 11);
    g.fillStyle(TC.white, 1).fillRoundedRect(on === 'packs' ? 3 : w + 3, 3, w - 6, 24, 9);
  }).rt;
  const out: Phaser.GameObjects.GameObject[] = [bar];
  (['packs', 'looks'] as const).forEach((id, i) => {
    const x = 12 + w / 2 + i * w;
    out.push(themeText(scene, x, y + 16, id === 'packs' ? 'PACKS' : 'LOOKS', { size: 14, font: 'display', color: id === on ? TC.navy : TC.white }));
    if (id === on) return;
    const z = scene.add.zone(x, y + 15, w, 30).setInteractive({ useHandCursor: true });
    z.on('pointerdown', () => {
      sfx('select');
      rhythm([[0, 'light']]);
      if (id === 'packs' && tournamentActive(getSave().profile)) closedBubble(scene, x, z.y + 19);
      else scene.scene.start(id === 'packs' ? 'ShopScene' : 'LooksScene', { from });
    });
    out.push(z);
  });
  return out;
}
