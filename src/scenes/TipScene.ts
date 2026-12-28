import { menuFrame } from '../screen';
import Phaser from 'phaser';
import { HEIGHT, WIDTH } from '../config';
import { applyHd } from '../hd';
import { makeAppearance } from '../career/tournament';
import { heroLook } from '../career/profile';
import { seededRng } from '../game/rng';
import { buildSlide, SLIDE_H, SLIDE_W, type Slide } from './tutorialSlides';
import { getSave, updateSave } from '../save';
import { lessonById, markTip, setTipsOff, type Lesson } from '../tutorial/lessons';
import type { Appearance } from '../game/types';
import { drawCard, makeThemeButton, TC, themeText } from '../theme';

export interface TipData {
  /** Lessons to show one after the other (each is marked as seen). */
  queue: string[];
  /** The scene underneath: paused while this one is open, resumed when it closes. */
  under: string;
  /** Called (on the scene underneath, after it is resumed) when the last page is closed. */
  done?: () => void;
  /** Contextual tip (offers to switch tips off) rather than a lesson opened from the list. */
  tip?: boolean;
  /** The first-run lessons also offer to switch all tips off (a lesson opened from the list does not). */
  offer?: boolean;
}

/**
 * A lesson over another scene: a drawing that moves, a few lines under it, NEXT / GOT IT. Tips show it once, the first time the
 * player reaches a place; the list under SETTINGS > HOW TO PLAY shows it again.
 */
export class TipScene extends Phaser.Scene {
  private d!: TipData;
  private lesson!: Lesson;
  private page = 0;
  private slide: Slide | null = null;
  private body: Phaser.GameObjects.GameObject[] = [];
  private inQueue = 0;
  private closing = false;
  private asking = false;

  constructor() {
    super('TipScene');
  }

  init(data: TipData): void {
    this.d = data;
    this.inQueue = 0;
    this.closing = false;
    this.asking = false;
    this.page = 0;
    this.lesson = lessonById(data.queue[0])!;
    this.body = [];
  }

  create(): void {
    applyHd(this);
    this.add.rectangle(WIDTH / 2, HEIGHT / 2, WIDTH, menuFrame(this).h, TC.navyDark, 0.82).setInteractive().on('pointerdown', () => undefined);
    this.markSeen();
    this.render();
  }

  update(time: number, delta: number): void {
    if (this.asking) return;
    this.slide?.update(time, delta);
  }

  private markSeen(): void {
    updateSave((s) => ({ ...s, tips: markTip(s.tips, this.lesson.id) }));
  }

  private render(): void {
    this.slide?.destroy();
    this.slide = null;
    for (const o of this.body) o.destroy();
    this.body = [];
    const add = <T extends Phaser.GameObjects.GameObject>(o: T): T => {
      this.body.push(o);
      return o;
    };
    const pg = this.lesson.pages[this.page];
    const card = add(this.add.graphics().setPosition(14, 44));
    drawCard(card, WIDTH - 28, 556, { radius: 22, shadow: 5 });
    add(themeText(this, WIDTH / 2, 68, this.lesson.title, { size: 12, color: TC.sub, font: 'display' }));
    const head = add(themeText(this, WIDTH / 2, 94, pg.head, { size: 21, color: TC.orange, font: 'display' }));
    // A longer language: shrink the title until it fits inside the card.
    for (let fs = 20; head.width > WIDTH - 52 && fs >= 14; fs--) head.setFontSize(fs);
    const ox = (WIDTH - SLIDE_W) / 2;
    const oy = 116;
    const cast = this.cast();
    this.slide = buildSlide(this, pg.art, ox, oy, cast);
    const body = add(themeText(this, WIDTH / 2, oy + SLIDE_H + 14, pg.text, { size: 13, color: TC.navy, align: 'center', weight: '700', origin: [0.5, 0] }).setLineSpacing(3));
    // (up to the page dots, whatever the language)
    if (body.height > 94) body.setFontSize(12).setLineSpacing(1);
    if (body.height > 94) body.setScale(94 / body.height);
    // page dots
    const n = this.lesson.pages.length;
    for (let i = 0; i < n; i++) {
      const dot = add(this.add.graphics());
      dot.fillStyle(i === this.page ? TC.orange : TC.sky, 1).fillCircle(WIDTH / 2 + (i - (n - 1) / 2) * 18, 466, 5);
      dot.lineStyle(1.5, TC.navy, 1).strokeCircle(WIDTH / 2 + (i - (n - 1) / 2) * 18, 466, 5);
    }
    // QUIT: leave the lessons at any moment (asks first)
    const quit = makeThemeButton(this, WIDTH - 52, 66, 60, 24, 'QUIT', () => this.askQuit(), 'secondary', 11);
    this.body.push(...(quit.parts as Phaser.GameObjects.GameObject[]));
    const last = this.page === n - 1;
    const more = this.inQueue < this.d.queue.length - 1;
    const label = !last ? 'NEXT' : more ? 'NEXT LESSON' : 'GOT IT';
    const next = makeThemeButton(this, WIDTH / 2, 508, 250, 50, label, () => this.advance(), 'primary', 22);
    this.body.push(...(next.parts as Phaser.GameObjects.GameObject[]));
    if (this.d.tip || this.d.offer) {
      const off = makeThemeButton(this, WIDTH / 2, 566, 250, 38, getSave().tips.off ? 'TIPS ARE OFF (TAP TO TURN ON)' : 'TURN OFF ALL TIPS', () => {
        updateSave((s) => ({ ...s, tips: setTipsOff(s.tips, !s.tips.off) }));
        off.text.setText(getSave().tips.off ? 'TIPS ARE OFF (TAP TO TURN ON)' : 'TURN OFF ALL TIPS');
      }, 'blue', 14);
      this.body.push(...(off.parts as Phaser.GameObjects.GameObject[]));
    }
  }

  /** The player as he looks in the game, his partner and an opponent (always the same two faces). */
  private cast(): { hero: Appearance; mate: Appearance; rival: Appearance } {
    const p = getSave().profile;
    return { hero: heroLook(p), mate: makeAppearance(seededRng(11), p.gender === 'male'), rival: makeAppearance(seededRng(5), p.gender !== 'male') };
  }

  /** Confirmation over the lesson: skip the rest of the tutorial, or keep watching. */
  private askQuit(): void {
    if (this.closing) return;
    const parts: Phaser.GameObjects.GameObject[] = [];
    // the drawing goes while he decides (its labels would show through), and starts again if he stays
    this.asking = true;
    this.slide?.destroy();
    this.slide = null;
    const close = (): void => {
      for (const o of parts) o.destroy();
      this.asking = false;
    };
    const stay = (): void => {
      close();
      this.render();
    };
    parts.push(this.add.rectangle(WIDTH / 2, HEIGHT / 2, WIDTH, menuFrame(this).h, TC.navyDark, 0.7).setDepth(9000).setInteractive().on('pointerdown', () => undefined));
    const card = this.add.graphics().setPosition(36, 218).setDepth(9001);
    parts.push(card);
    const many = this.d.queue.length > 1;
    const offerOff = this.d.tip === true || this.d.offer === true;
    const cardH = offerOff ? 252 : 204;
    drawCard(card, WIDTH - 72, cardH, { radius: 20, shadow: 5 });
    parts.push(themeText(this, WIDTH / 2, 252, many ? 'SKIP THE TUTORIAL?' : 'SKIP THIS LESSON?', { size: 19, color: TC.orange, font: 'display' }).setDepth(9002));
    parts.push(
      themeText(this, WIDTH / 2, 292, 'You can watch every lesson later\nin Settings > HOW TO PLAY.', { size: 12, color: TC.navy, align: 'center', weight: '700' }).setDepth(9002),
    );
    const buttons: Array<{ parts: unknown[] }> = [];
    buttons.push(makeThemeButton(this, WIDTH / 2, 338, 236, 40, many ? 'SKIP THE TUTORIAL' : 'SKIP THIS TIP', () => {
      close();
      this.leave();
    }, 'primary', 16));
    // the choice that was missing: one tap switches ALL the tips off (it can be switched on again in Settings)
    if (offerOff) {
      buttons.push(makeThemeButton(this, WIDTH / 2, 384, 236, 40, 'TURN OFF ALL TIPS', () => {
        updateSave((d) => ({ ...d, tips: setTipsOff(d.tips, true) }));
        close();
        this.leave();
      }, 'blue', 16));
    }
    buttons.push(makeThemeButton(this, WIDTH / 2, offerOff ? 430 : 386, 236, 32, 'KEEP WATCHING', stay, 'secondary', 13));
    for (const b of buttons) {
      for (const o of b.parts as Phaser.GameObjects.GameObject[]) {
        (o as unknown as Phaser.GameObjects.Components.Depth).setDepth?.(9002);
        parts.push(o);
      }
    }
  }

  /** Closes the lessons and goes back to the scene underneath (the rest of the queue is left unseen: tips still come in play). */
  private leave(): void {
    if (this.closing) return;
    this.closing = true;
    const { under, done } = this.d;
    this.slide?.destroy();
    this.slide = null;
    this.scene.stop();
    this.scene.resume(under);
    done?.();
  }

  private advance(): void {
    if (this.closing) return;
    if (this.page < this.lesson.pages.length - 1) {
      this.page++;
      this.render();
      return;
    }
    if (this.inQueue < this.d.queue.length - 1) {
      this.inQueue++;
      this.lesson = lessonById(this.d.queue[this.inQueue])!;
      this.page = 0;
      this.markSeen();
      this.render();
      return;
    }
    this.leave();
  }
}
