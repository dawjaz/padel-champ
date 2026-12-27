// The shop's looks (1.1): the Starter pack, outfits, rackets, celebrations and ball trails. Looks only, never stats; every thing can be
// tried on in the locker room (a touch on its card) before it is bought.
import Phaser from 'phaser';
import { CLIPS } from '../art/human/clips';
import { heroLook } from '../career/profile';
import { contentsOf, lookItem, wear, type LookItem, type Slot } from '../career/wardrobe';
import { sfx } from '../audio';
import { WIDTH } from '../config';
import { rhythm } from '../haptics';
import { spread } from '../layout';
import { ownsAnything, PRODUCT, type LookProduct } from '../monetization';
import { isNative } from '../native';
import { toast } from '../adFlow';
import { buyLook, offerOf, restore, storeReady } from '../purchases';
import { getSave, updateSave } from '../save';
import { applyLightScreen, bakedShape, drawCard, makeThemeButton, screenHeader, TC, themeText } from '../theme';
import { HeroActor } from './heroActor';
import { dropLookThumbs, lookThumb } from './lookThumb';
import { shopTabs } from './shopTabs';

export class LooksScene extends Phaser.Scene {
  private hero: HeroActor | null = null;
  private from = 'TitleScene';
  private busy = false;
  private next = 0;

  constructor() {
    super('LooksScene');
  }

  init(data: { from?: string }): void {
    this.from = data?.from ?? 'TitleScene';
  }

  create(): void {
    this.busy = false;
    this.next = 900;
    dropLookThumbs(this);
    applyLightScreen(this);
    const p = getSave().profile;
    const own = heroLook({ gender: p.gender, inventory: p.inventory });
    screenHeader(this, 'Shop', { onBack: () => this.scene.start(this.from) });
    shopTabs(this, 66, 'looks', this.from, (msg) => toast(this, msg, 612));

    // the Starter pack: the hero wears it and lives in it
    const starter = this.card(12, 102, WIDTH - 24, 134, PRODUCT.starter, true);
    const debut = heroLook(wear(wear({ ...p }, 'outfit', 'debut'), 'racket', 'debut'));
    themeText(this, 136, 121, 'DEBUT PACK', { size: 21, font: 'display', color: TC.gold, origin: [0, 0.5] });
    ['OUTFIT', 'RACKET', 'CELEBRATION'].forEach((s, i) => {
      const y = 144 + i * 16;
      this.add.circle(142, y, 3, TC.gold);
      themeText(this, 152, y, s, { size: 11, color: TC.white, origin: [0, 0.5] });
    });
    const only = themeText(this, 336, 144, 'ONLY HERE', { size: 11, font: 'display', color: 0xffb27a, origin: [1, 0.5] });
    if (only.width > 90) only.setScale(90 / only.width);
    this.button(236, 209, 200, 38, PRODUCT.starter, 18);

    const outfits: LookProduct[] = [PRODUCT.marea, PRODUCT.solera, PRODUCT.nocturno];
    outfits.forEach((id, i) => {
      const x = 12 + i * 114;
      this.card(x, 246, 108, 130, id);
      const it = contentsOf(id)[0];
      this.add.image(x + 54, 287, lookThumb(this, it, own)).setDisplaySize(78, 78);
      themeText(this, x + 54, 336, it.name, { size: 13, font: 'display' });
      this.button(x + 54, 358, 92, 26, id, 13);
    });
    const sets: Array<[LookProduct, string]> = [[PRODUCT.rackets, '3 RACKETS'], [PRODUCT.celebrations, '3 CELEBRATIONS'], [PRODUCT.trails, '3 BALL TRAILS']];
    sets.forEach(([id, name], i) => {
      const y = 386 + i * 66;
      this.card(12, y, WIDTH - 24, 60, id);
      contentsOf(id).forEach((it, k) => this.add.image(42 + k * 46, y + 30, lookThumb(this, it, own, heroLook(p))).setDisplaySize(48, 48));
      const t = themeText(this, 290, y + 14, name, { size: 12, font: 'display' });
      if (t.width > 106) t.setScale(106 / t.width);
      this.button(290, y + 38, 100, 28, id, 13);
    });
    themeText(this, WIDTH / 2, 594, 'Looks only. Your stats stay the same.', { size: 12, font: 'display', color: TC.onBg });
    if (isNative() && storeReady()) {
      const r = themeText(this, WIDTH / 2, 616, 'RESTORE PURCHASES', { size: 11, font: 'display', color: TC.onBgSub });
      this.add.zone(WIDTH / 2, 616, r.width + 40, 32).setInteractive({ useHandCursor: true }).on('pointerdown', () => this.restore());
    } else themeText(this, WIDTH / 2, 616, 'Touch a card to try it on first', { size: 11, color: TC.onBgSub });

    // (after the layout: the hero stands where his card has gone)
    spread(this);
    const feet = starter.y + 4 + 120;
    this.hero = new HeroActor(this, debut, 72, feet, 98, 3, 1);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.hero?.destroy();
      this.hero = null;
      dropLookThumbs(this);
    });
  }

  private card(x: number, y: number, w: number, h: number, id: LookProduct, dark = false): Phaser.GameObjects.RenderTexture {
    const rt = bakedShape(this, x, y, w, h, (g) => {
      drawCard(g, w, h, { radius: 14, ...(dark ? { fill: 0x0c3b33, stroke: 0xffc21f } : {}) });
      if (dark) g.fillStyle(0xfff3dc, 0.1).fillEllipse(60, 116, 100, 22).fillStyle(0xfff3dc, 0.06).fillTriangle(60, 4, 8, 118, 112, 118);
    }).rt;
    this.add.zone(x + w / 2, y + h / 2, w, h).setInteractive({ useHandCursor: true }).on('pointerdown', () => {
      const it: LookItem = contentsOf(id)[0];
      sfx('select');
      rhythm([[0, 'light']]);
      this.tweens.add({ targets: rt, y: '+=2', duration: 45, yoyo: true, onComplete: () => this.scene.start('WardrobeScene', { from: 'LooksScene', show: { slot: it.slot as Slot, id: it.id } }) });
    });
    return rt;
  }

  private button(x: number, y: number, w: number, h: number, id: LookProduct, size: number): void {
    const mine = getSave().purchases.looks.includes(id);
    const offer = offerOf(id);
    const open = !mine && offer.open;
    const b = makeThemeButton(this, x, y, w, h, mine ? 'YOURS' : offer.label, () => { if (open) this.buy(id); }, open ? 'primary' : 'secondary', size);
    if (!open && !mine) b.text.setAlpha(0.65);
  }

  /** Bought: he puts it on, and the locker room shows it. */
  private buy(id: LookProduct): void {
    if (this.busy) return;
    this.busy = true;
    void buyLook(id).then((r) => {
      this.busy = false;
      if (!this.sys.isActive() || r === 'cancelled') return;
      if (r === 'failed') {
        toast(this, 'THE PURCHASE DID NOT GO THROUGH', 612);
        return;
      }
      const items = contentsOf(id);
      const seen = new Set<Slot>();
      updateSave((d) => ({ ...d, profile: items.reduce((q, it) => (seen.has(it.slot) ? q : (seen.add(it.slot), wear(q, it.slot, lookItem(it.slot, it.id).id))), d.profile) }));
      sfx('win');
      rhythm([[0, 'heavy'], [90, 'medium'], [180, 'light']]);
      this.scene.start('WardrobeScene', { from: 'LooksScene', show: { slot: items[0].slot, id: items[0].id } });
    });
  }

  private restore(): void {
    if (this.busy) return;
    this.busy = true;
    void restore().then((ok) => {
      this.busy = false;
      if (!this.sys.isActive()) return;
      if (ok && ownsAnything(getSave().purchases)) this.scene.restart({ from: this.from });
      else toast(this, ok ? 'NO PURCHASES FOUND' : 'COULD NOT REACH THE STORE', 612);
    });
  }

  update(_t: number, dt: number): void {
    this.hero?.update(dt);
    // now and then he shows the celebration of the pack
    this.next -= dt;
    if (this.next > 0 || !this.hero) return;
    this.next = 9000;
    this.hero.play(CLIPS.maestro);
  }
}
