import { spread } from '../layout';
import Phaser from 'phaser';
import { WIDTH } from '../config';
import { isNative } from '../native';
import { getSave } from '../save';
import { ownsAnything, PRODUCT } from '../monetization';
import { buy, priceOf, restore, storeReady } from '../purchases';
import { toast } from '../adFlow';
import { sfx } from '../audio';
import { drawBall } from '../art/uiArt';
import { applyLightScreen, drawCard, makeThemeButton, screenHeader, TC, themeText } from '../theme';

/** PorTres Pro (one-time purchase): no forced ads, and every ad reward without the ad. Buy and RESTORE PURCHASES live here. */
export class ProScene extends Phaser.Scene {
  private busy = false;

  constructor() {
    super('ProScene');
  }

  create(): void {
    this.busy = false;
    applyLightScreen(this);
    screenHeader(this, 'PorTres Pro', { onBack: () => this.scene.start('SettingsScene') });
    const owned = getSave().purchases.pro;

    const card = this.add.graphics().setPosition(16, 78);
    drawCard(card, WIDTH - 32, 250, { radius: 18, fill: owned ? TC.gold : TC.white, shadow: 4 });
    drawBall(this.add.graphics(), WIDTH / 2, 118, 22);
    themeText(this, WIDTH / 2, 162, 'PORTRES PRO', { size: 26, color: TC.navy, font: 'display' });
    themeText(this, WIDTH / 2, 192, 'NO ADS, EVERY REWARD', { size: 13, color: TC.orange, font: 'display' });
    const perks = ['No ads after tournaments', 'Camp: +1 try and x2 coins, no ad', 'x2 tournament coins, no ad', 'Support a one-person studio'];
    perks.forEach((s, i) => {
      const y = 224 + i * 24;
      drawBall(this.add.graphics(), 52, y, 6);
      themeText(this, 66, y, s, { size: 12, color: TC.navy, origin: [0, 0.5] });
    });

    if (owned) {
      themeText(this, WIDTH / 2, 372, 'YOU HAVE PRO. THANK YOU!', { size: 16, color: TC.onBg, font: 'display' });
    } else if (!isNative()) {
      themeText(this, WIDTH / 2, 372, 'AVAILABLE IN THE APP', { size: 14, color: TC.onBgSub, font: 'display' });
    } else if (!storeReady()) {
      themeText(this, WIDTH / 2, 372, 'COMING SOON', { size: 14, color: TC.onBgSub, font: 'display' });
    } else {
      const price = priceOf(PRODUCT.pro);
      makeThemeButton(this, WIDTH / 2, 376, 260, 54, price ?? '...', () => {
        if (this.busy || !price) return;
        this.busy = true;
        void buy(PRODUCT.pro).then((r) => {
          this.busy = false;
          if (r === 'bought') {
            sfx('win');
            this.scene.restart();
          } else if (r === 'failed') toast(this, 'THE PURCHASE DID NOT GO THROUGH', 420);
        });
      }, 'primary', 22);
      themeText(this, WIDTH / 2, 414, 'One-time purchase, no subscription.', { size: 10, color: TC.onBgSub });
    }

    if (isNative() && storeReady()) {
      makeThemeButton(this, WIDTH / 2, 470, 260, 40, 'RESTORE PURCHASES', () => {
        if (this.busy) return;
        this.busy = true;
        void restore().then((ok) => {
          this.busy = false;
          if (!ok) toast(this, 'COULD NOT REACH THE STORE', 510);
          else if (getSave().purchases.pro) this.scene.restart();
          else if (ownsAnything(getSave().purchases)) toast(this, 'YOUR PURCHASES ARE BACK', 510);
          else toast(this, 'NO PURCHASES FOUND', 510);
        });
      }, 'secondary', 15);
    }
    themeText(this, WIDTH / 2, 600, 'Nothing in the game needs a purchase:\nPro only saves you time and ads.', { size: 10, color: TC.onBgSub, align: 'center' });
    spread(this);
  }
}
