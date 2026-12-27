// What the hero wears of his title rewards (reached from TROPHIES). Looks only; what is not won yet says how to win it.
import { spread } from '../layout';
import Phaser from 'phaser';
import { addToon } from '../art/toonTexture';
import { HEADBANDS, HEADBAND_IDS, unlockedHonours, type Honours, type Kit } from '../career/honours';
import { heroLook } from '../career/profile';
import { wear, worn } from '../career/wardrobe';
import { divisionById } from '../career/tournament';
import { WIDTH } from '../config';
import { done } from '../i18n';
import { getSave, updateSave } from '../save';
import { applyLightScreen, drawCard, drawStage, makeThemeButton, screenHeader, TC, themeText } from '../theme';

export class RewardsScene extends Phaser.Scene {
  private from = 'TitleScene';

  constructor() {
    super('RewardsScene');
  }

  init(data: { from?: string }): void {
    this.from = data?.from ?? 'TitleScene';
  }

  create(): void {
    this.render(true);
  }

  private headband(id: Honours['headband']): void {
    updateSave((d) => ({ ...d, profile: { ...d.profile, honours: { ...d.profile.honours, headband: id } } }));
    this.render();
  }

  private put(slot: 'outfit' | 'cele', id: string): void {
    updateSave((d) => ({ ...d, profile: wear(d.profile, slot, id) }));
    this.render();
  }

  private render(first = false): void {
    this.children.removeAll(true);
    applyLightScreen(this, first);
    const p = getSave().profile;
    const u = unlockedHonours(p.cups);
    const h = p.honours;
    screenHeader(this, 'Title rewards', { onBack: () => this.scene.start('CupsScene', { from: this.from }) });
    drawStage(this, WIDTH / 2, 150, 84);
    addToon(this, WIDTH / 2, 226, 156, heroLook(p), 'front');

    const section = (y: number, title: string): void => void themeText(this, 16, y, title, { size: 13, font: 'display', color: TC.onBg, origin: [0, 0.5] });
    const row = (y: number, name: string, how: string, open: boolean, on: boolean, pick: () => void): void => {
      const g = this.add.graphics().setPosition(12, y);
      drawCard(g, WIDTH - 24, 44, { radius: 12, stroke: on ? TC.orange : TC.navy, fill: on ? 0xfff3d6 : TC.white, shadow: 2 });
      themeText(this, 24, y + (open ? 22 : 15), name, { size: 13, font: 'display', color: open ? TC.navy : TC.sub, origin: [0, 0.5] });
      if (!open) themeText(this, 24, y + 32, how, { size: 10, color: TC.sub, origin: [0, 0.5] });
      else if (on) themeText(this, WIDTH - 28, y + 22, 'WORN', { size: 12, font: 'display', color: TC.orange, origin: [1, 0.5] });
      else makeThemeButton(this, WIDTH - 60, y + 22, 80, 28, 'WEAR IT', pick, 'blue', 11);
    };

    section(250, 'OUTFIT');
    const kits: Array<{ id: Kit; name: string; how: string; open: boolean }> = [
      { id: 'own', name: 'YOUR GEAR', how: '', open: true },
      { id: 'champion', name: "CHAMPION'S KIT", how: 'Win the Grand Slam Cup', open: u.champion },
      { id: 'golden', name: 'GOLDEN KIT + GOLDEN RACKET', how: 'Win the Season Finals', open: u.golden },
    ];
    kits.forEach((k, i) => row(264 + i * 50, k.name, k.how, k.open, worn(p, 'outfit') === k.id, () => this.put('outfit', k.id)));

    section(430, 'HEADBAND');
    const bands = [null, ...HEADBAND_IDS];
    bands.forEach((id, i) => {
      const x = 44 + i * 68;
      const open = id === null || u.headbands.includes(id);
      const on = h.headband === id;
      const g = this.add.graphics().setPosition(x - 30, 444);
      drawCard(g, 60, 62, { radius: 12, stroke: on ? TC.orange : TC.navy, fill: on ? 0xfff3d6 : TC.white, shadow: 2 });
      const dot = this.add.graphics();
      if (id) dot.fillStyle(parseInt(HEADBANDS[id].slice(1), 16), open ? 1 : 0.25).fillRoundedRect(x - 18, 458, 36, 14, 7).lineStyle(1.5, TC.navy, open ? 1 : 0.3).strokeRoundedRect(x - 18, 458, 36, 14, 7);
      else themeText(this, x, 465, 'OWN', { size: 11, font: 'display', color: TC.navy });
      const name = id ? done((divisionById(id)?.name ?? id).replace('PT ', '').toUpperCase()) : '';
      themeText(this, x, 490, open ? name : done(`${name} ?`), { size: 10, color: open ? TC.navy : TC.sub });
      if (open) this.add.zone(x, 475, 60, 62).setInteractive({ useHandCursor: true }).on('pointerdown', () => this.headband(id));
    });
    themeText(this, WIDTH / 2, 520, 'A headband for the first title of PT Rise, Bronze, Silver and Gold', { size: 10, color: TC.onBgSub });

    section(548, 'CELEBRATION');
    const g = this.add.graphics().setPosition(12, 562);
    drawCard(g, WIDTH - 24, 52, { radius: 12, stroke: h.salute ? TC.orange : TC.navy, fill: h.salute ? 0xfff3d6 : TC.white, shadow: 2 });
    themeText(this, 24, 580, 'SKY SALUTE', { size: 13, font: 'display', color: u.salute ? TC.navy : TC.sub, origin: [0, 0.5] });
    themeText(this, 24, 598, u.salute ? 'In matches, after a game you win' : 'Win a Platinum or Premier title', { size: 10, color: TC.sub, origin: [0, 0.5] });
    if (u.salute) makeThemeButton(this, WIDTH - 60, 588, 80, 30, h.salute ? 'ON' : 'OFF', () => this.put('cele', h.salute ? 'classic' : 'salute'), h.salute ? 'primary' : 'secondary', 12);
    spread(this);
  }
}
