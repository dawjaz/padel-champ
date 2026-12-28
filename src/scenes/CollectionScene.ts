import { spread } from '../layout';
import Phaser from 'phaser';
import { done, T } from '../i18n';
import { WIDTH } from '../config';
import { BRANDS, GEAR, isNewItem, itemsOfBrand, markItemSeen, ownedOfBrand, setBonusOf, SET_BONUS, SET_PIECES, SLOT_LABEL, SLOTS, type Rarity } from '../career/gear';
import { levelOf } from '../career/profile';
import { drawIcon } from '../art/icons';
import { drawGear, shade } from '../art/gearArt';
import { STAT_KEYS } from '../game/attributes';
import { getSave, updateSave } from '../save';
import { showTip } from '../tutorial/tips';
import { applyLightScreen, drawCard, makeArrowButton, screenHeader, TC, themeText } from '../theme';

const RARITY_COLOR: Record<Rarity, number> = { common: 0x66768a, rare: 0x2f7fe0, epic: 0x9b3df0, legendary: 0xf2a900 };
const RARITIES: Rarity[] = ['common', 'rare', 'epic', 'legendary'];
const SHORT: Record<string, string> = { power: 'POW', spin: 'SPIN', technique: 'TECH', accuracy: 'ACC', stamina: 'STA', speed: 'SPD', defense: 'DEF' };
const FULL: Record<string, string> = { power: 'POWER', spin: 'SPIN', technique: 'TECHNIQUE', accuracy: 'ACCURACY', stamina: 'STAMINA', speed: 'SPEED', defense: 'DEFENSE' };

/** Every item of the game, by brand: what you own, what you wear, and the set bonus of the brand. */
/**
 * One typeface (Baloo 2, the display face) and four sizes on this screen, so it reads as one system: brand name, section titles,
 * labels and captions. Colour says the state (navy = label, grey = inactive or secondary, orange = active / worn), not the font.
 */
const TYPE = { brand: 18, section: 13, label: 11, caption: 10 } as const;

export class CollectionScene extends Phaser.Scene {
  private brand = 0;

  constructor() {
    super('CollectionScene');
  }

  create(): void {
    this.brand = 0;
    const worn = setBonusOf(getSave().profile.inventory);
    if (worn) this.brand = Math.max(0, BRANDS.findIndex((b) => b.id === worn.brand.id));
    this.render(true);
    this.time.delayedCall(250, () => showTip(this, 'collection'));
  }

  private render(first = false): void {
    this.children.removeAll(true);
    applyLightScreen(this, first);
    const save = getSave();
    const inv = save.profile.inventory;
    const level = levelOf(save.profile.xp);
    /** A star that pulses: something new (owned, can be worn, not looked at yet) is here. */
    const star = (x: number, y: number, size: number): void => {
      const st = this.add.graphics().setDepth(10).setPosition(x, y);
      drawIcon(st, 'star', 0, 0, size, TC.gold);
      this.tweens.add({ targets: st, scale: 1.25, duration: 520, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
    };
    const brandHasNew = (id: string): boolean => SLOTS.some((s) => itemsOfBrand(s, id).some((it) => isNewItem(inv, it, level)));
    screenHeader(this, 'Collection', { onBack: () => this.scene.start('TitleScene'), coins: save.profile.coins });
    const br = BRANDS[this.brand];
    const step = (d: number): void => {
      this.brand = (this.brand + d + BRANDS.length) % BRANDS.length;
      this.render();
    };

    // Brand switcher.
    makeArrowButton(this, 36, 90, 'left', () => step(-1));
    makeArrowButton(this, WIDTH - 36, 90, 'right', () => step(1));
    const head = this.add.graphics().setPosition(70, 70);
    drawCard(head, WIDTH - 140, 40, { radius: 12, fill: parseInt(br.colors[1].slice(1), 16), stroke: TC.navy });
    themeText(this, WIDTH / 2, 84, br.name.toUpperCase(), { size: TYPE.brand, font: 'display', color: TC.white });
    themeText(this, WIDTH / 2, 101, done(`${T(br.tag.toUpperCase())}   ${ownedOfBrand(inv, br.id)}/20`), { size: TYPE.caption, font: 'display', color: TC.white });
    // a star on an arrow when another brand has something new (it goes when every new model there has been looked at)
    if (BRANDS.some((o, i) => i !== this.brand && brandHasNew(o.id))) {
      star(36 + 15, 90 - 17, 14);
      star(WIDTH - 36 + 15, 90 - 17, 14);
    }

    // Set bonus of the brand.
    const worn = setBonusOf(inv);
    const pieces = worn?.brand.id === br.id ? worn.pieces : 0;
    const a = FULL[br.set[0]];
    const b = FULL[br.set[1]];
    const line = (n: number, y: number, text: string): void => {
      const on = pieces >= n;
      themeText(this, 16, y, T('{0} PIECES', n), { size: TYPE.label, font: 'display', color: on ? TC.onBgOrange : TC.onBgSub, origin: [0, 0.5] });
      themeText(this, 92, y, text, { size: TYPE.label, font: 'display', color: on ? TC.onBgOrange : TC.onBgSub, origin: [0, 0.5] });
      themeText(this, WIDTH - 16, y, on ? 'ACTIVE' : '', { size: TYPE.label, font: 'display', color: TC.onBgOrange, origin: [1, 0.5] });
    };
    themeText(this, 16, 128, T('SET BONUS  (WORN {0}/5)', pieces), { color: TC.onBg, size: TYPE.section, font: 'display', origin: [0, 0.5] });
    line(SET_PIECES[0], 146, done(`+${SET_BONUS} ${T(a)}`));
    line(SET_PIECES[1], 162, done(`+${SET_BONUS} ${T(a)}  +${SET_BONUS} ${T(b)}`));

    // Grid: a row per slot, a column per model (common to legendary). An item you own is drawn in full colour, one you do not own is faded.
    const gx = 78;
    const cw = 64;
    const th = 76;
    RARITIES.forEach((r, c) => themeText(this, gx + c * cw + 29, 184, r.toUpperCase(), { size: TYPE.caption, font: 'display', color: { common: 0xc3ccd9, rare: 0x7cc4ff, epic: 0xcf9bff, legendary: 0xffc21f }[r] }));
    SLOTS.forEach((s, row) => {
      const y = 194 + row * 80;
      themeText(this, 12, y + th / 2, SLOT_LABEL[s], { color: TC.onBg, size: TYPE.label, font: 'display', origin: [0, 0.5] });
      itemsOfBrand(s, br.id).forEach((it, c) => {
        const x = gx + c * cw;
        const own = inv.owned.includes(it.id);
        const wearing = inv.equipped[s] === it.id;
        const rc = RARITY_COLOR[it.rarity];
        const fresh = isNewItem(inv, it, level);
        const g = this.add.graphics().setPosition(x, y);
        drawCard(g, 58, th, { radius: 10, fill: own ? shade(rc, 0.85) : 0xf1f4f9, stroke: wearing ? TC.orange : own ? TC.navy : 0xb9c6da, shadow: own ? 3 : 1 });
        if (own) {
          g.fillStyle(rc, 1);
          g.fillRoundedRect(4, 4, 50, 5, 2.5);
        }
        const art = this.add.graphics();
        drawGear(art, it, x + 29, y + 31, 42);
        if (!own) art.setAlpha(0.36);
        if (own) {
          const bonus = Object.entries(it.bonus).filter(([, v]) => (v ?? 0) > 0).map(([k, v]) => done(`+${v} ${T(SHORT[k])}`));
          themeText(this, x + 29, y + 62, bonus.join('\n'), { size: TYPE.caption, font: 'display', color: TC.navy, align: 'center' }).setLineSpacing(-3);
          if (wearing) {
            const tag = this.add.graphics();
            tag.fillStyle(TC.orange, 1);
            tag.fillRoundedRect(x + 12, y - 6, 34, 13, 6);
            tag.lineStyle(1.5, TC.navy, 1);
            tag.strokeRoundedRect(x + 12, y - 6, 34, 13, 6);
            themeText(this, x + 29, y + 1, 'WORN', { size: TYPE.caption, font: 'display', color: TC.white });
          }
          if (fresh) {
            star(x + 49, y + 14, 16);
            // a tap on the model: it has been looked at, its star (and the brand's, when it was the last one) goes
            const zone = this.add.zone(x + 29, y + th / 2, 58, th).setInteractive({ useHandCursor: true });
            zone.on('pointerdown', () => {
              updateSave((d) => ({ ...d, profile: { ...d.profile, inventory: markItemSeen(d.profile.inventory, it.id) } }));
              this.render();
            });
          }
        } else {
          themeText(this, x + 29, y + 62, T('LVL {0}', it.minLevel), { size: TYPE.caption, font: 'display', color: 0x66768a });
        }
      });
    });
    const total = GEAR.filter((g) => inv.owned.includes(g.id)).length;
    themeText(this, WIDTH / 2, 606, T('COLLECTION  {0} / {1}', total, GEAR.length), { color: TC.onBg, size: TYPE.section, font: 'display' });
    themeText(this, WIDTH / 2, 626, 'GET MORE IN THE SHOP: PACKS CAN BE BOUGHT PER BRAND', { size: TYPE.caption, font: 'display', color: TC.onBgSub });
    void STAT_KEYS;
    spread(this);
  }
}
