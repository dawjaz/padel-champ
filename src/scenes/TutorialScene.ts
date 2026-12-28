import { spread } from '../layout';
import Phaser from 'phaser';
import { T } from '../i18n';
import { WIDTH } from '../config';
import { getSave, updateSave } from '../save';
import { FIRST_RUN, LESSONS, newTips, setTipsOff, type LessonGroup } from '../tutorial/lessons';
import { openLessons } from '../tutorial/tips';
import { applyLightScreen, drawCard, makeThemeButton, screenHeader, TC, themeText } from '../theme';

const GROUPS: LessonGroup[] = ['MATCH', 'SHOTS', 'HERO', 'CAREER', 'CAMP'];

/**
 * HOW TO PLAY: the list of lessons by topic (a tick on the ones seen); a touch opens one over this screen (TipScene). On the very
 * first game the basics play in a row before the first match (`first`).
 */
export class TutorialScene extends Phaser.Scene {
  private group: LessonGroup = 'MATCH';
  private first = false;
  private next: { scene: string; data?: object } = { scene: 'SettingsScene' };

  constructor() {
    super('TutorialScene');
  }

  init(data: { first?: boolean; next?: string; data?: object }): void {
    this.first = data.first === true;
    this.next = { scene: data.next ?? 'SettingsScene', data: data.data };
    this.group = 'MATCH';
    this.sys.settings.data = {};
  }

  create(): void {
    if (this.first) {
      applyLightScreen(this, false);
      this.askFirst();
      return;
    }
    this.render();
  }

  /** The very first start: a short question, so a player who knows padel can switch all the tips off at once. */
  private askFirst(): void {
    const card = this.add.graphics().setPosition(30, 190);
    drawCard(card, WIDTH - 60, 250, { radius: 22, shadow: 5 });
    themeText(this, WIDTH / 2, 226, 'NEW TO PADEL?', { size: 22, color: TC.orange, font: 'display' }).setOrigin(0.5, 0.5);
    themeText(this, WIDTH / 2, 272, 'Short tips pop up while you play.\nIf you know the game, skip them all.', { size: 13, color: TC.navy, align: 'center', weight: '700' }).setOrigin(0.5, 0.5);
    makeThemeButton(this, WIDTH / 2, 330, 250, 46, 'SHOW ME THE BASICS', () => {
      this.children.removeAll(true);
      applyLightScreen(this, false);
      openLessons(this, FIRST_RUN, () => this.finish(), true);
    }, 'primary', 17);
    makeThemeButton(this, WIDTH / 2, 386, 250, 40, 'I KNOW PADEL: NO TIPS', () => {
      updateSave((d) => ({ ...d, tips: setTipsOff(d.tips, true) }));
      this.finish();
    }, 'blue', 15);
  }

  private finish(): void {
    updateSave((d) => ({ ...d, settings: { ...d.settings, tutorialSeen: true } }));
    this.scene.start(this.next.scene, this.next.data);
  }

  private render(): void {
    this.children.removeAll(true);
    applyLightScreen(this, false);
    screenHeader(this, 'How to play', { onBack: () => this.scene.start(this.next.scene, this.next.data) });
    const seen = getSave().tips.seen;
    GROUPS.forEach((g, i) => {
      const w = 62;
      const b = makeThemeButton(this, 18 + w / 2 + i * (w + 4), 92, w, 30, g, () => { this.group = g; this.render(); }, g === this.group ? 'primary' : 'secondary', 11);
      void b;
    });
    // the cards share the room above the three buttons (a long list gets flatter cards)
    const list = LESSONS.filter((l) => l.group === this.group);
    const step = Math.min(70, Math.floor((486 - 116) / Math.max(1, list.length)));
    const h = step - 8;
    list.forEach((l, i) => {
      const y = 116 + i * step;
      const ok = seen.includes(l.id);
      const card = this.add.graphics().setPosition(14, y);
      drawCard(card, WIDTH - 28, h, { radius: 14, stroke: ok ? TC.navy : TC.orange });
      themeText(this, 28, y + h * 0.34, l.title, { size: 15, font: 'display', origin: [0, 0.5] });
      themeText(this, 28, y + h * 0.73, `${l.pages.length} ${l.pages.length === 1 ? 'PAGE' : 'PAGES'}${ok ? '  ·  SEEN' : '  ·  NEW'}`, { size: 10, color: ok ? TC.sub : TC.orange, origin: [0, 0.5] });
      makeThemeButton(this, WIDTH - 64, y + h / 2, 76, Math.min(36, h - 12), ok ? 'AGAIN' : 'PLAY', () => openLessons(this, [l.id], () => this.render()), ok ? 'blue' : 'primary', 13);
    });
    makeThemeButton(this, WIDTH / 2, 510, 290, 40, 'WATCH ALL LESSONS', () => openLessons(this, LESSONS.map((l) => l.id), () => this.render()), 'primary', 16);
    makeThemeButton(this, WIDTH / 2, 557, 290, 34, 'SHOW EVERY TIP AGAIN IN PLAY', () => {
      updateSave((d) => ({ ...d, tips: { ...newTips(), off: false } }));
      this.render();
    }, 'secondary', 12);
    const tipsLabel = (): string => T('TIPS DURING PLAY: {0}', T(getSave().tips.off ? 'OFF' : 'ON'));
    const t = makeThemeButton(this, WIDTH / 2, 604, 290, 40, tipsLabel(), () => {
      updateSave((d) => ({ ...d, tips: setTipsOff(d.tips, !d.tips.off) }));
      t.text.setText(tipsLabel());
    }, 'secondary', 14);
    spread(this);
  }
}
