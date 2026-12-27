import Phaser from 'phaser';
import { WIDTH } from '../config';
import { T } from '../i18n';
import { getSave } from '../save';
import { sfx } from '../audio';
import { unlocksBetween } from '../career/unlocks';
import { TC, themeText } from '../theme';

interface Card {
  head: string;
  name: string;
  foot: string;
  /** A button on the card (it opens a screen), when the card has one. */
  button?: { label: string; go: () => void };
}

const SHOW_MS = 3600;

/**
 * Says what a level-up opened: a gold card per special shot (all in one) and one for the partners (all in one), one after the other. A touch
 * anywhere closes a card; the button on the partner card opens the partners.
 */
export function announceUnlocks(scene: Phaser.Scene, levelBefore: number, levelAfter: number): void {
  const { specials, partners } = unlocksBetween(levelBefore, levelAfter);
  const cards: Card[] = [];
  if (specials.length > 0) {
    cards.push({ head: 'NEW SPECIAL SHOT!', name: specials.map((sp) => sp.name.toUpperCase()).join(' & '), foot: 'It is yours from now on: see HERO > SPECIAL.' });
  }
  if (partners.length > 0) {
    const coins = getSave().profile.coins;
    const cheapest = Math.min(...partners.map((d) => d.price));
    const foot = coins >= cheapest ? T('Price {0} coins. You have {1}.', cheapest, coins) : T('Price {0} coins. You have {1}: play on!', cheapest, coins);
    cards.push({
      head: partners.length > 1 ? 'NEW PARTNERS!' : 'NEW PARTNER!',
      name: partners.map((d) => d.name.toUpperCase()).join(' & '),
      foot,
      button: { label: 'SEE PARTNERS', go: () => scene.scene.start('PartnerScene') },
    });
  }
  let delay = 0;
  for (const card of cards) {
    scene.time.delayedCall(delay, () => showCard(scene, card));
    delay += SHOW_MS + 300;
  }
}

function showCard(scene: Phaser.Scene, card: Card): void {
  const h = card.button ? 140 : 104;
  const box = scene.add.container(WIDTH / 2, 300).setDepth(50).setScale(0.6).setAlpha(0);
  const g = scene.add.graphics();
  g.fillStyle(0xffe9a8, 1).fillRoundedRect(-150, -h / 2, 300, h, 18);
  g.lineStyle(3, 0xc98a00, 1).strokeRoundedRect(-150, -h / 2, 300, h, 18);
  box.add(g);
  box.add(themeText(scene, 0, -h / 2 + 24, card.head, { size: 13, font: 'display', color: TC.orange }));
  box.add(themeText(scene, 0, -h / 2 + 54, card.name, { size: 20, font: 'display', color: TC.navy }));
  box.add(themeText(scene, 0, -h / 2 + 84, card.foot, { size: 10, color: TC.navy }));
  sfx('win');
  scene.tweens.add({ targets: box, scale: 1, alpha: 1, duration: 280, ease: 'Back.easeOut' });
  // a touch anywhere (below the card) closes it
  const zone = scene.add.zone(0, -100, WIDTH, 840).setOrigin(0, 0).setDepth(49).setInteractive();
  const hide = (): void => {
    if (zone.active) zone.destroy();
    if (box.active) scene.tweens.add({ targets: box, alpha: 0, duration: 250, onComplete: () => box.destroy() });
  };
  zone.once('pointerdown', hide);
  if (card.button) {
    const by = h / 2 - 26;
    const b = scene.add.graphics();
    b.fillStyle(TC.orange, 1).fillRoundedRect(-70, by - 14, 140, 28, 14);
    b.lineStyle(2, TC.navy, 1).strokeRoundedRect(-70, by - 14, 140, 28, 14);
    box.add(b);
    box.add(themeText(scene, 0, by, card.button.label, { size: 12, font: 'display', color: TC.white }));
    const bz = scene.add.zone(0, by, 140, 28).setInteractive({ useHandCursor: true });
    box.add(bz);
    bz.once('pointerdown', () => {
      hide();
      sfx('select');
      card.button!.go();
    });
  }
  scene.time.delayedCall(SHOW_MS, hide);
}
