import type Phaser from 'phaser';
import { tournamentActive } from '../career/careerFlow';
import { WIDTH } from '../config';
import { rhythm } from '../haptics';
import { sfx } from '../audio';
import { getSave } from '../save';
import { bakedShape, TC, themeText } from '../theme';

/** The two halves of the shop: packs and boosts for coins, looks from the store. `say`: why the packs are closed right now. */
export function shopTabs(scene: Phaser.Scene, y: number, on: 'packs' | 'looks', from: string, say: (msg: string) => void = () => undefined): Phaser.GameObjects.GameObject[] {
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
      if (id === 'packs' && tournamentActive(getSave().profile)) say('FINISH THE TOURNAMENT FIRST');
      else scene.scene.start(id === 'packs' ? 'ShopScene' : 'LooksScene', { from });
    });
    out.push(z);
  });
  return out;
}
