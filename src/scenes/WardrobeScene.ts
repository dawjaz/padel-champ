// The locker room (1.1): the hero in front of his own bay. You choose by looking at him: he puts it on at once and answers, you can try
// everything on the court before you buy it. Looks only (career/wardrobe.ts); laid out from the edges of the phone, like the home screen.
import Phaser from 'phaser';
import { CLIPS, SMASH_HIT } from '../art/human/clips';
import { BALL_KEY, ensureBallTextures, ensureFlatTextures, SHADOW_KEY } from '../art/hdTextures';
import { paintRoom } from '../art/lockerRoom';
import { drawTileIcon } from '../art/uiArt';
import { cheerSound, impactSound, sfx } from '../audio';
import { heroLook } from '../career/profile';
import { celeClipOf, contentsOf, lookItem, looksOf, owns, SLOTS, trailOf, wear, worn, type LookItem, type Slot } from '../career/wardrobe';
import { HD_SCALE, WIDTH } from '../config';
import { rhythm } from '../haptics';
import { applyHd } from '../hd';
import { done, T } from '../i18n';
import type { LookProduct } from '../monetization';
import { buyLook, offerOf } from '../purchases';
import { getSave, updateSave } from '../save';
import { fillScreen, safeInsets } from '../screen';
import { bakedShape, DISPLAY, makeThemeButton, TC, themeText, type BakedShape } from '../theme';
import { HeroActor } from './heroActor';
import { dropLookThumbs, lookThumb } from './lookThumb';
import type { TryOn } from './MatchScene';
import { TrailPainter, type TrailPt } from './trails';

const TAB: Record<Slot, [string, number]> = { outfit: ['OUTFIT', 74], racket: ['RACKET', 74], trail: ['TRAIL', 66], cele: ['CELEBRATION', 112] };
const CARD_W = 78;
const CARD_STEP = 86;
/** How long the ball flies in the smash that shows a trail (ms), and when it hits the floor (part of it). */
const FLIGHT = 760;
const BOUNCE = 0.42;

/** What a product holds, in words, under the cards. */
export function contentsText(product: LookProduct): string {
  const items = contentsOf(product);
  if (product === 'portres_starter') return T('DEBUT PACK: OUTFIT + RACKET + CELEBRATION');
  const s = items[0].slot;
  return s === 'outfit' ? T('OUTFIT: SHIRT, SHORTS, SHOES, BANDS') : s === 'racket' ? T('YOU GET ALL 3 RACKET LOOKS') : s === 'trail' ? T('YOU GET ALL 3 BALL TRAILS') : T('YOU GET ALL 3 CELEBRATIONS');
}

export class WardrobeScene extends Phaser.Scene {
  private hero!: HeroActor;
  private tab: Slot = 'outfit';
  /** What he has on here: what is worn, plus what is only tried on. */
  private on!: TryOn;
  private from = 'TitleScene';
  private H = 640;
  private floorY = 400;
  private size = 288;
  private feet = 0;
  /** The parts that change with the tab, and with every choice. */
  private tabUi: Phaser.GameObjects.GameObject[] = [];
  private footUi: Phaser.GameObjects.GameObject[] = [];
  private strip!: Phaser.GameObjects.Container;
  private cards!: BakedShape;
  private thumbs: Phaser.GameObjects.Image[] = [];
  private items: LookItem[] = [];
  private cardH = 100;
  private minX = 0;
  private slide = 0;
  private dragging = false;
  private painter: TrailPainter | null = null;
  private trail: TrailPt[] = [];
  private gfx!: Phaser.GameObjects.Graphics;
  private ball!: Phaser.GameObjects.Image;
  private fly = 0;
  private hitAt: { x: number; y: number } | null = null;
  private buying = false;

  constructor() {
    super('WardrobeScene');
  }

  init(data: { from?: string; trying?: TryOn; show?: { slot: Slot; id: string } }): void {
    const p = getSave().profile;
    this.on = data?.trying ?? { honours: p.honours, wardrobe: p.wardrobe };
    if (data?.show) {
      this.on = wear(this.on, data.show.slot, data.show.id);
      this.tab = data.show.slot;
    } else if (!data?.trying) this.tab = 'outfit';
    // (back from the court: the tab and the way out are still the ones from before)
    if (!data?.trying) this.from = data?.from ?? 'TitleScene';
  }

  create(): void {
    const H = (this.H = fillScreen(this));
    const inset = safeInsets();
    applyHd(this, H);
    this.tabUi = [];
    this.footUi = [];
    this.thumbs = [];
    this.painter = null;
    this.trail = [];
    this.buying = false;
    this.slide = 0;
    this.dragging = false;
    this.floorY = Math.round(H * 0.565);
    this.size = Math.round(H * 0.385);
    this.feet = this.floorY + 36;
    dropLookThumbs(this);
    ensureFlatTextures(this);
    ensureBallTextures(this);

    const key = `room:${H}`;
    if (!this.textures.exists(key)) {
      const t = this.textures.createCanvas(key, WIDTH * HD_SCALE, H * HD_SCALE)!;
      const g = t.getContext();
      g.scale(HD_SCALE, HD_SCALE);
      paintRoom(g, H, this.floorY);
      t.refresh();
    }
    this.add.image(0, 0, key).setOrigin(0, 0).setScale(1 / HD_SCALE);
    const plate = this.add.text(180, 109.5, done(getSave().profile.name.toUpperCase()), { fontFamily: DISPLAY, resolution: HD_SCALE, fontSize: '15px', color: '#ffd58a' }).setOrigin(0.5).setLetterSpacing(3);
    if (plate.width > 116) plate.setScale(116 / plate.width);
    // dust in the light
    for (let i = 0; i < 14; i++) {
      const x = 100 + ((i * 47) % 160);
      const y = 130 + ((i * 83) % 240);
      const c = this.add.circle(x, y, 0.8 + (i % 3) * 0.5, 0xffe2b0, 0.16 + (i % 4) * 0.08);
      this.tweens.add({ targets: c, x: x + (i % 2 ? 16 : -14), y: y - 34, alpha: 0.03, duration: 4200 + i * 420, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
    }

    this.add.image(180, this.feet + 1, SHADOW_KEY).setDisplaySize(118, 24).setAlpha(0.6).setDepth(9);
    this.hero = new HeroActor(this, this.look(), 180, this.feet + 6, this.size, 10);
    this.gfx = this.add.graphics().setDepth(9.6).setBlendMode(Phaser.BlendModes.ADD);
    this.ball = this.add.image(0, 0, BALL_KEY).setDisplaySize(15, 15).setDepth(9.7).setVisible(false);
    this.touchHero();
    this.header(Math.max(34, inset.top + 26));
    this.panel(H - Math.max(inset.bottom, 8));
    this.cameras.main.fadeIn(260, 6, 16, 24);
    this.time.delayedCall(420, () => { if (this.hero.motion.clipTime < 0) this.react(); });
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.hero.destroy();
      dropLookThumbs(this);
    });
  }

  private look(): HeroActor['appearance'] {
    return heroLook({ ...getSave().profile, ...this.on });
  }

  private header(y: number): void {
    themeText(this, 180, y - 4, 'LOCKER ROOM', { size: 19, font: 'display', color: TC.white }).setDepth(20);
    const note = themeText(this, 180, y + 14, 'Looks only. Your stats stay the same.', { size: 10, color: 0xbfd6dd }).setDepth(20);
    if (note.width > 196) note.setScale(196 / note.width);
    const disc = (x: number, paint: (g: Phaser.GameObjects.Graphics) => void, go: () => void): Phaser.GameObjects.RenderTexture => {
      const rt = bakedShape(this, x - 20, y - 20, 40, 40, (g) => {
        g.fillStyle(TC.navyDark, 0.8).fillCircle(20, 20, 20).lineStyle(1.5, 0x9fd3dc, 0.55).strokeCircle(20, 20, 20);
        paint(g);
      }).rt.setDepth(20);
      this.add.zone(x, y, 56, 52).setDepth(23).setInteractive({ useHandCursor: true }).on('pointerdown', () => {
        sfx('select');
        rhythm([[0, 'light']]);
        this.tweens.add({ targets: rt, y: '+=3', duration: 50, yoyo: true, onComplete: go });
      });
      return rt;
    };
    disc(32, (g) => g.lineStyle(4, 0xffffff, 1).beginPath().moveTo(24, 12).lineTo(15, 20).lineTo(24, 28).strokePath(), () => this.scene.start(this.from));
    // the shop with the looks: a price tag
    disc(WIDTH - 32, (g) => {
      g.fillStyle(0xffc21f, 1).fillPoints([[9, 13], [23, 13], [32, 20], [23, 27], [9, 27]].map(([px, py]) => new Phaser.Math.Vector2(px, py)), true);
      g.fillStyle(TC.navyDark, 1).fillCircle(24.5, 20, 2.4);
    }, () => this.scene.start('LooksScene', { from: this.from }));
  }

  /** Turned with a finger, touched for his celebration. */
  private touchHero(): void {
    const z = this.add.zone(180, this.feet - this.size * 0.5, 230, this.size * 1.02).setInteractive();
    let x0 = 0;
    let yaw = 0;
    let moved = false;
    let notch = 0;
    z.on('pointerdown', (p: Phaser.Input.Pointer) => {
      x0 = p.x;
      yaw = this.hero.turnTo;
      moved = false;
      notch = 0;
      rhythm([[0, 'light']]);
    });
    z.on('pointermove', (p: Phaser.Input.Pointer) => {
      // the smash that shows a trail is played one way only: nothing to turn on that tab
      if (!p.isDown || this.tab === 'trail') return;
      const d = (p.x - x0) / HD_SCALE;
      if (Math.abs(d) > 8) moved = true;
      if (!moved) return;
      this.hero.turnTo = yaw + d * 0.022;
      if (Math.abs(d - notch) > 24) {
        notch = d;
        rhythm([[0, 'light']]);
      }
    });
    z.on('pointerup', () => { if (!moved) this.react(this.tab === 'trail' ? 'trail' : 'cele'); });
  }

  // ---------- the panel ----------
  private top = 0;
  private foot = 0;

  private panel(foot: number): void {
    const H = this.H;
    this.top = this.floorY + 66;
    this.foot = foot;
    bakedShape(this, 0, this.top, WIDTH, H - this.top + 20, (g) => {
      g.fillStyle(0x07151f, 0.92).fillRoundedRect(0, 0, WIDTH, H - this.top + 20, { tl: 20, tr: 20, bl: 0, br: 0 });
      g.lineStyle(1.2, 0x9fd3dc, 0.25).lineBetween(20, 0.6, WIDTH - 20, 0.6);
    }, 0).rt.setDepth(20);
    const line = this.add.rectangle(0, this.top + 37, 10, 3, 0xffc21f).setDepth(22);
    let x = 17;
    const labels = SLOTS.map((id) => {
      const [name, w] = TAB[id];
      const cx = x + w / 2;
      x += w;
      const t = themeText(this, cx, this.top + 21, name, { size: 13, font: 'display' }).setDepth(22);
      if (t.width > w - 6) t.setScale((w - 6) / t.width);
      this.add.zone(cx, this.top + 20, w, 40).setDepth(23).setInteractive({ useHandCursor: true }).on('pointerdown', () => {
        if (this.tab === id) return;
        this.tab = id;
        sfx('select');
        rhythm([[0, 'light']]);
        mark(true);
        this.fillTab();
        this.react();
      });
      return { id, t, cx, w };
    });
    const mark = (glide: boolean): void => {
      for (const l of labels) {
        l.t.setColor(l.id === this.tab ? '#ffc21f' : '#9fb9c2');
        if (l.id !== this.tab) continue;
        const to = { x: l.cx, displayWidth: l.w - 16 };
        if (glide) this.tweens.add({ targets: line, ...to, duration: 160, ease: 'Cubic.easeOut' });
        else line.setX(to.x).setDisplaySize(to.displayWidth, 3);
      }
    };
    mark(false);
    this.stripTouch();
    this.fillTab();
  }

  private current(): number {
    return Math.max(0, this.items.findIndex((i) => i.id === worn(this.on, this.tab)));
  }
  private owned(it: LookItem): boolean {
    const s = getSave();
    return owns(it, s.purchases, s.profile.cups);
  }

  /** The cards of a tab, in one row that slides under the finger. */
  private fillTab(): void {
    for (const o of this.tabUi) o.destroy();
    this.items = looksOf(this.tab);
    this.cardH = Math.min(130, this.foot - (this.top + 48) - 76);
    const w = this.items.length * CARD_STEP - 8;
    this.minX = Math.min(12, WIDTH - 12 - w);
    this.strip = this.add.container(12, this.top + 48).setDepth(21);
    this.cards = bakedShape(this, 0, 0, w, this.cardH, () => undefined);
    this.strip.add(this.cards.rt);
    const own = heroLook({ gender: getSave().profile.gender, inventory: getSave().profile.inventory });
    const side = Math.min(CARD_W - 4, this.cardH - 30);
    this.thumbs = this.items.map((it, i) => {
      const cx = i * CARD_STEP + CARD_W / 2;
      const im = this.add.image(cx, (this.cardH - 24) / 2 + 2, lookThumb(this, it, own, this.look())).setDisplaySize(side, side);
      const t = themeText(this, cx, this.cardH - 13, it.name, { size: 10.5, font: 'display', color: TC.white });
      t.setScale(Math.min(1, (CARD_W - 8) / t.width));
      this.strip.add([im, t]);
      return im;
    });
    this.tabUi = [this.strip];
    const i = this.current();
    this.strip.x = Phaser.Math.Clamp(WIDTH / 2 - (i * CARD_STEP + CARD_W / 2), this.minX, 12);
    this.slide = 0;
    this.paintCards();
    this.fillFoot();
  }

  private paintCards(): void {
    const at = this.current();
    this.cards.repaint((g) => this.items.forEach((it, i) => {
      const x = i * CARD_STEP;
      const on = i === at;
      g.fillStyle(on ? 0x1f5a6b : 0x12303d, 1).fillRoundedRect(x, 0, CARD_W, this.cardH, 12);
      g.lineStyle(on ? 2.4 : 1, on ? 0xffc21f : 0x9fd3dc, on ? 1 : 0.25).strokeRoundedRect(x + 0.5, 0.5, CARD_W - 1, this.cardH - 1, 12);
      if (this.owned(it)) return;
      // not his yet: a price tag, or the cup that brings it
      if (it.from === 'title') {
        drawTileIcon(g, 'trophy', x + CARD_W - 13, 14, 15, 0xffc21f);
        return;
      }
      const a = x + CARD_W - 22;
      g.fillStyle(0xffc21f, 1).fillPoints([[a, 8], [a + 10, 8], [a + 16, 14], [a + 10, 20], [a, 20]].map(([px, py]) => new Phaser.Math.Vector2(px, py)), true);
      g.fillStyle(0x12303d, 1).fillCircle(a + 10, 14, 1.9);
    }));
  }

  /** One touch area for the whole row: a short touch chooses, a drag slides it and it runs on a little. */
  private stripTouch(): void {
    const y = this.top + 48;
    const h = this.foot - y - 74;
    const z = this.add.zone(WIDTH / 2, y + h / 2, WIDTH, h).setDepth(22).setInteractive();
    let x0 = 0;
    let s0 = 0;
    let last = 0;
    let lastT = 0;
    let moved = false;
    let hit = -1;
    const free = (): void => {
      const im = this.thumbs[hit];
      if (im?.active) this.tweens.add({ targets: im, y: (this.cardH - 24) / 2 + 2, duration: 90, ease: 'Back.easeOut' });
    };
    z.on('pointerdown', (p: Phaser.Input.Pointer) => {
      x0 = last = p.x / HD_SCALE;
      lastT = this.time.now;
      s0 = this.strip.x;
      moved = false;
      this.dragging = true;
      this.slide = 0;
      const u = x0 - this.strip.x;
      hit = u >= 0 && u % CARD_STEP <= CARD_W + 4 ? Math.floor(u / CARD_STEP) : -1;
      if (hit >= this.items.length) hit = -1;
      if (hit < 0) return;
      // answered at once: the thing under the finger gives way
      this.thumbs[hit].y += 3;
      rhythm([[0, 'light']]);
    });
    this.input.on('pointermove', (p: Phaser.Input.Pointer) => {
      if (!this.dragging) return;
      const x = p.x / HD_SCALE;
      if (!moved && Math.abs(x - x0) > 8) {
        moved = true;
        free();
      }
      if (!moved) return;
      const to = s0 + x - x0;
      // past the end it goes with half the finger
      this.strip.x = to > 12 ? 12 + (to - 12) * 0.4 : to < this.minX ? this.minX + (to - this.minX) * 0.4 : to;
      const dt = this.time.now - lastT;
      if (dt > 8) {
        this.slide = (x - last) / dt;
        last = x;
        lastT = this.time.now;
      }
    });
    const end = (): void => {
      if (!this.dragging) return;
      this.dragging = false;
      if (this.time.now - lastT > 90) this.slide = 0;
      if (moved) return;
      free();
      if (hit >= 0) this.pick(this.items[hit]);
    };
    this.input.on('pointerup', end);
    this.input.on('pointerupoutside', end);
  }

  /** What he has on, whose it is, and what can be done with it. */
  private fillFoot(): void {
    for (const o of this.footUi) o.destroy();
    const it = this.items[this.current()];
    const mine = this.owned(it);
    const y = this.foot - 28;
    const text = mine ? (it.from === 'own' ? '' : it.from === 'title' ? 'YOU WON IT' : 'IT IS YOURS') : it.from === 'title' ? done(T(it.how ?? '').toUpperCase()) : done(contentsText(it.from as LookProduct));
    const note = themeText(this, WIDTH / 2, y - 34, text, { size: 11, font: 'display', color: mine ? 0xffd58a : TC.white }).setDepth(22);
    const parts: Phaser.GameObjects.GameObject[] = [note];
    const sale = !mine && it.from !== 'title';
    const court = makeThemeButton(this, sale ? 96 : WIDTH / 2, y, sale ? 164 : 336, 46, 'TRY IT ON COURT', () => this.court(), sale ? 'secondary' : 'primary', sale ? 16 : 19);
    parts.push(...court.parts);
    if (sale) {
      const id = it.from as LookProduct;
      const offer = offerOf(id);
      const b = makeThemeButton(this, 264, y, 164, 46, offer.open ? T('BUY  {0}', offer.label) : offer.label, () => { if (offer.open) this.buy(id); }, offer.open ? 'primary' : 'secondary', 18);
      if (!offer.open) b.text.setAlpha(0.6);
      parts.push(...b.parts);
    }
    for (const o of parts) (o as Phaser.GameObjects.Text).setDepth(22);
    this.footUi = parts;
  }

  // ---------- choosing ----------
  private pick(it: LookItem): void {
    const same = worn(this.on, it.slot) === it.id;
    this.on = wear(this.on, it.slot, it.id);
    // what is his is worn from now on; the rest is only tried on
    if (this.owned(it)) updateSave((d) => ({ ...d, profile: wear(d.profile, it.slot, it.id) }));
    sfx('select');
    if (!same) {
      if (it.slot === 'outfit' || it.slot === 'racket') this.change();
      const im = this.thumbs[this.items.indexOf(it)];
      const k = im.scale;
      this.tweens.add({ targets: im, scale: { from: k * 0.86, to: k }, duration: 220, ease: 'Back.easeOut' });
      this.paintCards();
      this.fillFoot();
    }
    this.react();
  }

  /** The cloth changes in a blink: he is white for a moment and lands in the new look. */
  private change(): void {
    const h = this.hero;
    h.sprite.setTintFill(0xffffff);
    this.tweens.add({ targets: h, y: this.feet - 1, duration: 90, yoyo: true, ease: 'Quad.easeOut', onComplete: () => { h.y = this.feet + 6; } });
    this.time.delayedCall(80, () => { h.appearance = this.look(); });
    this.time.delayedCall(140, () => h.sprite.clearTint());
    this.stars(12);
    rhythm([[0, 'medium'], [80, 'light']]);
  }

  private stars(n: number): void {
    const cy = this.feet - this.size * 0.5;
    for (let k = 0; k < n; k++) {
      const a = (k / n) * Math.PI * 2;
      const far = 1 + (k % 3) * 0.16;
      const s = this.add.star(180, cy, 5, 1.7, 4, k % 2 ? 0xffe066 : 0xffffff).setDepth(12);
      this.tweens.add({ targets: s, x: 180 + Math.cos(a) * 92 * far, y: cy + Math.sin(a) * 116 * far, alpha: 0, angle: 120, duration: 520, ease: 'Cubic.easeOut', onComplete: () => s.destroy() });
    }
  }

  /** He turns to you and shows it. */
  private react(what: Slot = this.tab): void {
    const turn = Math.PI * 2;
    this.hero.turnTo = Math.round(this.hero.yaw / turn) * turn;
    this.painter = null;
    this.trail = [];
    this.gfx.clear();
    this.ball.setVisible(false);
    if (what === 'outfit') this.hero.play(CLIPS.shirt);
    else if (what === 'racket') this.hero.play(CLIPS.racket);
    else if (what === 'cele') {
      const clip = celeClipOf(this.on);
      this.hero.play(CLIPS[clip ?? (worn(this.on, 'cele') === 'salute' ? 'salute' : 'fist')]);
      cheerSound();
      rhythm([[0, 'medium'], [60, 'light']]);
    } else {
      this.hero.play(CLIPS.smash);
      this.painter = new TrailPainter(trailOf(this.on));
      this.fly = -SMASH_HIT * 1000;
      this.hitAt = null;
    }
  }

  private court(): void {
    this.scene.start('MatchScene', { practice: 'court', career: null, tryOn: this.on });
  }

  private buy(id: LookProduct): void {
    if (this.buying) return;
    this.buying = true;
    void buyLook(id).then((r) => {
      this.buying = false;
      if (!this.sys.isActive()) return;
      if (r === 'cancelled') return;
      if (r === 'failed') {
        this.say('THE PURCHASE DID NOT GO THROUGH');
        return;
      }
      // everything he has on that is his now stays on
      updateSave((d) => {
        let profile = d.profile;
        for (const s of SLOTS) {
          const it = lookItem(s, worn(this.on, s));
          if (owns(it, d.purchases, profile.cups)) profile = wear(profile, s, it.id);
        }
        return { ...d, profile };
      });
      sfx('win');
      rhythm([[0, 'heavy'], [90, 'medium'], [180, 'light']]);
      this.stars(24);
      this.paintCards();
      this.fillFoot();
      this.react('cele');
      this.say('IT IS YOURS!');
    });
  }

  private say(text: string): void {
    const t = themeText(this, WIDTH / 2, this.top - 18, text, { size: 16, font: 'display', color: TC.gold }).setDepth(24).setStroke('#07151f', 5);
    this.tweens.add({ targets: t, alpha: 0, delay: 1700, duration: 400, onComplete: () => t.destroy() });
  }

  update(_time: number, dt: number): void {
    this.hero.update(dt);
    if (!this.dragging && this.strip.active) {
      // the row runs on, slows down, and comes back from past its ends
      this.strip.x += this.slide * dt;
      this.slide *= Math.exp(-dt * 0.006);
      const to = Phaser.Math.Clamp(this.strip.x, this.minX, 12);
      if (to !== this.strip.x) {
        this.slide *= 0.8;
        this.strip.x += (to - this.strip.x) * (1 - Math.exp(-dt * 0.018));
      }
    }
    if (this.painter) this.stepBall(this.painter, dt);
  }

  /** The smash that shows a trail: a ball drops from the lamp, he hits it into the floor and it leaves the room. */
  private stepBall(painter: TrailPainter, dt: number): void {
    const before = this.fly;
    this.fly += dt;
    const face = this.hero.racketFace;
    if (before < 0 && this.fly >= 0) {
      this.hitAt = face;
      impactSound('hit_hard', 0.85);
      rhythm([[0, 'heavy']]);
      this.cameras.main.shake(70, 0.003);
    }
    const from = this.hitAt ?? face;
    const wall = 318;
    const floor = this.floorY + 30;
    if (this.fly < 0) {
      const u = Math.max(0, 1 + this.fly / (SMASH_HIT * 1000));
      const x = 180 - this.size * 0.17;
      const y = this.feet - this.size * 1.12 - 210 * (1 - u) * (1 - u * 0.4);
      const m = (u > 0.86 ? (u - 0.86) / 0.14 : 0) ** 2;
      this.ball.setVisible(true).setPosition(x + (face.x - x) * m, y + (face.y - y) * m);
    } else if (this.fly < FLIGHT) {
      const u = this.fly / FLIGHT;
      const k = u < BOUNCE ? u / BOUNCE : (u - BOUNCE) / (1 - BOUNCE);
      const x = u < BOUNCE ? from.x + (wall - from.x) * k : wall + (40 - wall) * k;
      const y = u < BOUNCE ? from.y + (floor - from.y) * k : floor - Math.sin(k * 2.2) * 250;
      if (before / FLIGHT < BOUNCE && u >= BOUNCE) {
        painter.land(this, { x: wall, y: floor, scale: 40 });
        impactSound('floor', 0.8);
        rhythm([[0, 'light']]);
      }
      this.ball.setPosition(x, y);
      this.trail.push({ x, y, d: 15 });
      if (this.trail.length > 16) this.trail.shift();
    } else {
      this.ball.setVisible(false);
      this.trail.shift();
    }
    painter.draw(this.gfx, this.trail, Math.min(0.05, dt / 1000), this.fly > 0 && this.fly < FLIGHT);
    if (this.fly > FLIGHT + 900) {
      this.painter = null;
      this.gfx.clear();
    }
  }
}
