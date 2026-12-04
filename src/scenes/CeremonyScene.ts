// Title ceremonies: after a won tournament from PT Rise up, a short show that grows with the rank (club and regional keep the usual
// champion cutscene). A show is a list of pictures ("beats"); each is a fresh start of the scene, a touch goes to the next one, SKIP
// ends it. The first title that unlocks a reward gets the full show, a repeat the short one. Sounds: celebrationAudio.ts.
import Phaser from 'phaser';
import { drawCrown } from '../art/crown';
import { cityAccent, drawCup } from '../art/cupArt';
import { celebrateSteps, easeOut, fistSteps, highFiveSteps, skySaluteSteps, type Step } from '../art/rig';
import { POSES, type PoseSpec } from '../art/toon/character';
import { HEADBANDS, kitLook, type CeremonyKind } from '../career/honours';
import { fadeCelebration, loadCelebrationAudio, playCue } from '../celebrationAudio';
import { HD_SCALE, HEIGHT, WIDTH } from '../config';
import type { Appearance } from '../game/types';
import { applyHd } from '../hd';
import { done, T } from '../i18n';
import { DISPLAY } from '../theme';
import { StageActor } from './stageActor';

type Player = { name: string; appearance: Appearance };

export interface CeremonyInfo {
  kind: CeremonyKind;
  division: string;
  divisionName: string;
  city: string;
  season: number;
  /** The first title that unlocks this reward: the full show; otherwise (or with CUTSCENES set to SHORT) only the main picture. */
  first: boolean;
  short: boolean;
  hero: Player;
  mate: Player;
  rival: Player;
  /** The career in numbers (Season Finals). */
  numbers: { won: number; titles: number; longestRally: number; rankPoints: number };
}

interface CeremonyData {
  info: CeremonyInfo;
  /** The scene paused underneath (none on the preview page: the show starts again). */
  under?: string;
  beat?: number;
}

/** Plays the ceremony over `scene` (paused meanwhile), then calls `after`. */
export function playCeremony(scene: Phaser.Scene, info: CeremonyInfo, after: () => void): void {
  scene.events.once('cutscene-done', after);
  scene.scene.launch('CeremonyScene', { info, under: scene.scene.key });
  scene.scene.pause();
}

const HEADLINES: Record<string, string> = { rise: 'ON THE RISE!', bronze: 'BRONZE ARMOUR!', silver: 'SILVER STORM!', gold: 'GOLDEN PAIR!' };

const ARMS_UP: PoseSpec = { ...POSES.ready, hand: [124, 6], racket: -8, off: [76, 6], crouch: -6, lean: 0 };
/** Standing proud: the racket hangs low, so it never covers the face. */
const PROUD: PoseSpec = { ...POSES.ready, hand: [150, 196], racket: 168, off: [56, 188], crouch: 0, lean: 0 };
const GOLDS = [0xffd23f, 0xf5c542, 0xffeb9a, 0xffffff];
const PARTY = [0xffd23f, 0xff6b4a, 0x4ade80, 0x5db4ff, 0xffffff, 0xc77dff];

type Beat = { ms: number; run: (s: CeremonyScene) => void };

export class CeremonyScene extends Phaser.Scene {
  private actors: StageActor[] = [];
  private data0!: CeremonyData;
  private over = false;

  constructor() {
    super('CeremonyScene');
  }

  create(data: CeremonyData): void {
    applyHd(this);
    // a new start: no fade or shake carried over
    this.cameras.main.resetFX();
    this.cameras.main.setAlpha(1).setRotation(0);
    this.scene.bringToTop();
    this.actors = [];
    this.over = false;
    this.data0 = data;
    const { info } = data;
    const beats = beatsOf(info);
    const index = Math.min(data.beat ?? 0, beats.length - 1);
    const last = index === beats.length - 1;
    this.add.rectangle(0, 0, WIDTH, HEIGHT, 0x03060f).setOrigin(0, 0);
    const begin = (): void => {
      const b = beats[index];
      fadeCelebration();
      b.run(this);
      this.cameras.main.fadeIn(220, 3, 6, 15);
      const next = (): void => {
        if (!last) this.scene.restart({ ...data, beat: index + 1 });
        else this.finish();
      };
      const hint = last ? T(data.under ? 'TAP TO CONTINUE' : 'TAP TO REPLAY') : `${T('TAP: NEXT')}  ${index + 1}/${beats.length}`;
      this.text(WIDTH - 10, HEIGHT - 10, done(hint), 10, '#ffffff').setOrigin(1, 1).setAlpha(0.7).setDepth(100);
      if (!last) {
        const skip = this.text(34, HEIGHT - 16, T('SKIP'), 12, '#ffffff').setAlpha(0.7).setDepth(103);
        this.add.zone(skip.x, skip.y, 70, 36).setDepth(104).setInteractive({ useHandCursor: true }).on('pointerdown', () => this.finish());
      }
      this.time.delayedCall(700, () => {
        this.add.zone(0, 0, WIDTH, HEIGHT).setOrigin(0, 0).setDepth(102).setInteractive().once('pointerdown', next);
      });
      if (!last) this.time.delayedCall(b.ms, next);
    };
    // the first picture waits for its sounds (never longer than a moment)
    if (index === 0) {
      let started = false;
      const go = (): void => {
        if (started || !this.scene.isActive()) return;
        started = true;
        begin();
      };
      void loadCelebrationAudio().then(() => this.time.delayedCall(1, go));
      this.time.delayedCall(2500, go);
    } else begin();
  }

  private finish(): void {
    if (this.over) return;
    this.over = true;
    fadeCelebration(0.6);
    const under = this.data0.under;
    this.cameras.main.fadeOut(180, 3, 6, 15);
    this.cameras.main.once(Phaser.Cameras.Scene2D.Events.FADE_OUT_COMPLETE, () => {
      if (!under) {
        this.scene.restart({ info: this.data0.info });
        return;
      }
      const u = this.scene.get(under);
      this.scene.resume(under);
      this.scene.stop();
      u.events.emit('cutscene-done');
    });
  }

  update(time: number, delta: number): void {
    for (const a of this.actors) a.update(time, delta);
  }

  // ---------- building blocks ----------

  /** A move that ends standing proud again. */
  move(a: StageActor, steps: Step[]): void {
    a.play(steps);
    this.later(steps.reduce((n, st) => n + st[0], 0) + 40, () => a.to(PROUD, 220));
  }

  later(ms: number, fn: () => void): void {
    this.time.delayedCall(ms, fn);
  }

  actor(a: Appearance, x: number, y: number, h = 200, depth = 20): StageActor {
    const s = new StageActor(this, a, x, y, h, 'front', depth);
    this.actors.push(s);
    s.to(PROUD, 1);
    return s;
  }

  text(x: number, y: number, s: string, size: number, color = '#ffffff'): Phaser.GameObjects.Text {
    const t = this.add.text(x, y, s, { fontFamily: DISPLAY, resolution: HD_SCALE, fontSize: `${size}px`, color, align: 'center' }).setOrigin(0.5).setDepth(60);
    if (t.width > WIDTH - 24) t.setFontSize(Math.floor((size * (WIDTH - 24)) / t.width));
    return t;
  }

  title(main: string, sub: string, y = 66, color = '#ffe066', delay = 150): void {
    const t = this.text(WIDTH / 2, y, main, 36, color).setStroke('#0b2a5b', 8).setScale(1.8).setAlpha(0);
    this.tweens.add({ targets: t, scale: 1, alpha: 1, delay, duration: 300, ease: 'Back.easeOut' });
    const s = this.text(WIDTH / 2, y + 36, sub, 14).setAlpha(0);
    this.tweens.add({ targets: s, alpha: 1, delay: delay + 250, duration: 250 });
  }

  backdrop(top: number, bottom: number, floor: number): void {
    const g = this.add.graphics().setDepth(0);
    g.fillGradientStyle(top, top, bottom, bottom, 1).fillRect(0, 0, WIDTH, HEIGHT);
    g.fillStyle(floor, 1).fillRect(0, 430, WIDTH, HEIGHT - 430);
    g.lineStyle(2, 0xffffff, 0.25).lineBetween(WIDTH / 2, 430, WIDTH / 2, HEIGHT).lineBetween(0, 520, WIDTH, 520);
  }

  /** Stands full of people who jump in waves, with camera flashes. */
  stands(rows: number, top: number, cols: number[], flashes: number): void {
    for (let r = 0; r < rows; r++) {
      for (let i = 0; i < 17; i++) {
        const x = 6 + i * 22 + (r % 2) * 11;
        const y = top + r * 22;
        const c = this.add.container(x, y).setDepth(2 + r * 0.01);
        const g = this.add.graphics();
        g.fillStyle(cols[(i * 3 + r) % cols.length], 1).fillRoundedRect(-9, 6, 18, 18, 5);
        g.fillStyle([0xf1c9a5, 0xd9a577, 0xa8714a][(i + r * 2) % 3], 1).fillCircle(0, 1, 6.5);
        c.add(g);
        this.tweens.add({ targets: c, y: y - 7, duration: 230, delay: i * 55 + r * 40, yoyo: true, repeat: -1, repeatDelay: 500, ease: 'Quad.easeOut' });
      }
    }
    for (let i = 0; i < flashes; i++) {
      this.later(200 + Math.random() * 4000, () => {
        const f = this.add.circle(Math.random() * WIDTH, top + Math.random() * rows * 22, 4, 0xffffff).setDepth(3);
        this.tweens.add({ targets: f, scale: 4, alpha: 0, duration: 280, onComplete: () => f.destroy() });
      });
    }
  }

  confetti(n: number, cols: number[] = PARTY, spread = 1400): void {
    for (let i = 0; i < n; i++) {
      const c = this.add.rectangle(Math.random() * WIDTH, -12, 5, 9, cols[i % cols.length]).setDepth(40);
      this.tweens.add({ targets: c, y: HEIGHT + 20, x: c.x + (Math.random() - 0.5) * 100, angle: 360 + Math.random() * 600, scaleX: { from: 1, to: -1 }, delay: Math.random() * spread, duration: 2200 + Math.random() * 1400, repeat: 1, onComplete: () => c.destroy() });
    }
  }

  firework(x: number, y: number, color: number): void {
    playCue('firework');
    const flash = this.add.circle(x, y, 8, 0xffffff).setDepth(6).setBlendMode(Phaser.BlendModes.ADD);
    this.tweens.add({ targets: flash, scale: 5, alpha: 0, duration: 380, onComplete: () => flash.destroy() });
    for (let i = 0; i < 38; i++) {
      const a = (i / 38) * Math.PI * 2;
      const d = (i % 2 ? 44 : 78) + Math.random() * 14;
      const p = this.add.circle(x, y, 2.6, i % 5 === 0 ? 0xffffff : color).setDepth(5).setBlendMode(Phaser.BlendModes.ADD);
      this.tweens.add({ targets: p, x: x + Math.cos(a) * d, y: y + Math.sin(a) * d, duration: 620, ease: 'Cubic.easeOut' });
      this.tweens.add({ targets: p, y: y + Math.sin(a) * d + 36, alpha: 0, scale: 0.3, delay: 620, duration: 700, onComplete: () => p.destroy() });
    }
  }

  fireworks(n: number, every: number, from = 300): void {
    const cols = [0xffd23f, 0xff5a7a, 0x5db4ff, 0x4ade80, 0xc77dff];
    for (let i = 0; i < n; i++) this.later(from + i * every, () => this.firework(50 + ((i * 137) % 260), 80 + ((i * 71) % 150), cols[i % cols.length]));
  }

  beam(x: number, color: number, alpha: number, sway: number, toX = x): Phaser.GameObjects.Graphics {
    const g = this.add.graphics({ x, y: -20 }).setDepth(4).setBlendMode(Phaser.BlendModes.ADD);
    for (let i = 4; i >= 1; i--) g.fillStyle(color, alpha / 3).fillTriangle(0, 0, toX - x - 22 * i, 500, toX - x + 22 * i, 500);
    if (sway) this.tweens.add({ targets: g, angle: { from: -sway, to: sway }, duration: 1500, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
    return g;
  }

  rays(x: number, y: number, color: number): void {
    const g = this.add.graphics({ x, y }).setDepth(7).setBlendMode(Phaser.BlendModes.ADD);
    for (let i = 0; i < 14; i++) {
      const a = (i / 14) * Math.PI * 2;
      g.fillStyle(color, 0.11).fillTriangle(0, 0, Math.cos(a - 0.09) * 230, Math.sin(a - 0.09) * 230, Math.cos(a + 0.09) * 230, Math.sin(a + 0.09) * 230);
    }
    g.setScale(0.1);
    this.tweens.add({ targets: g, scale: 1, duration: 700, ease: 'Cubic.easeOut' });
    this.tweens.add({ targets: g, angle: 360, duration: 14000, repeat: -1 });
  }

  cup(x: number, y: number, size: number, division: string, city: string, depth = 30): Phaser.GameObjects.Graphics {
    const g = this.add.graphics({ x, y }).setDepth(depth);
    drawCup(g, 0, 0, size, division, 'gold', cityAccent(city), 'crown');
    return g;
  }

  /** The pair lifting the cup, the picture of every title. */
  lift(division: string, city: string, size: number, y: number, kit: Appearance, mate: Appearance): void {
    const a = this.actor(kit, 122, y, 200);
    const b = this.actor(mate, 238, y, 200);
    a.to(ARMS_UP, 300).hop(16, 320, 700).hop(16, 320, 1500);
    b.to(ARMS_UP, 360).hop(16, 320, 780).hop(16, 320, 1580);
    const c = this.cup(WIDTH / 2, y - 236, size, division, city);
    c.setScale(0.2).setAlpha(0);
    this.tweens.add({ targets: c, scale: 1, alpha: 1, delay: 200, duration: 420, ease: 'Back.easeOut' });
    this.tweens.add({ targets: c, y: c.y - 12, delay: 800, duration: 300, yoyo: true, repeat: 5 });
  }

  card(y: number, h: number, fill = 0xffffff, edge = 0x0b2a5b): Phaser.GameObjects.Graphics {
    const g = this.add.graphics().setDepth(45);
    g.fillStyle(fill, 1).fillRoundedRect(18, y, WIDTH - 36, h, 16);
    g.lineStyle(3, edge, 1).strokeRoundedRect(18, y, WIDTH - 36, h, 16);
    return g;
  }

  reward(y: number, name: string, how: string, delay = 600): void {
    const g = this.card(y, 82, 0xffe9a8, 0xc98a00).setAlpha(0);
    const parts = [this.text(WIDTH / 2, y + 17, T('REWARD UNLOCKED'), 11, '#d9570a'), this.text(WIDTH / 2, y + 40, name, 20, '#0b2a5b'), this.text(WIDTH / 2, y + 64, how, 10, '#0b2a5b')];
    parts.forEach((p) => p.setAlpha(0));
    this.tweens.add({ targets: [g, ...parts], alpha: 1, delay, duration: 300 });
    this.later(delay, () => playCue('reward'));
  }

  /** The cover of the game's own newspaper with the champions on the front. */
  newspaper(headline: string, line: string, division: string, city: string, kit: Appearance, mate: Appearance): void {
    const g = this.card(40, 440, 0xf6f1e3, 0x2b2b2b).setDepth(10);
    g.fillStyle(0xcfe0f5, 1).fillRect(34, 170, WIDTH - 68, 250);
    g.lineStyle(2, 0x2b2b2b, 1).lineBetween(34, 92, WIDTH - 34, 92).lineBetween(34, 160, WIDTH - 34, 160);
    const items = [
      this.text(WIDTH / 2, 68, 'THE COURT TIMES', 26, '#1d1d1d'),
      this.text(WIDTH / 2, 116, headline, 32, '#c4241a'),
      this.text(WIDTH / 2, 145, line, 12, '#1d1d1d'),
      this.text(WIDTH / 2, 446, T('"We never stopped believing," says the champion.'), 11, '#1d1d1d'),
    ];
    items.forEach((t) => t.setDepth(25));
    const a = this.actor(kit, 130, 416, 200);
    this.actor(mate, 230, 416, 190, 19);
    this.move(a, fistSteps(false));
    this.cup(292, 366, 66, division, city, 24);
    this.cameras.main.setZoom(HD_SCALE * 1.35).setRotation(-0.16);
    this.tweens.add({ targets: this.cameras.main, zoom: HD_SCALE, rotation: 0, duration: 520, ease: 'Cubic.easeOut' });
  }

  podium(): void {
    const g = this.add.graphics().setDepth(8);
    const step = (x: number, y: number, w: number, c: number): void => void g.fillStyle(c, 1).fillRect(x, y, w, HEIGHT - y).fillStyle(0xffffff, 0.35).fillRect(x, y, w, 8);
    step(8, 520, 66, 0x8a99ad);
    step(286, 540, 66, 0x9a6a3a);
    step(74, 482, 212, 0xc99a1e);
    this.text(WIDTH / 2, 530, '1', 54, '#fff3c4').setDepth(9);
  }

  bubble(x: number, y: number, s: string, delay: number): void {
    const t = this.add.text(x, y, s, { fontFamily: DISPLAY, resolution: HD_SCALE, fontSize: '17px', color: '#0b2a5b', align: 'center', wordWrap: { width: 260 } }).setOrigin(0.5).setDepth(60).setAlpha(0);
    const b = t.getBounds();
    const g = this.add.graphics().setDepth(55).fillStyle(0xffffff, 1).fillRoundedRect(b.x - 14, b.y - 10, b.width + 28, b.height + 20, 14);
    g.fillTriangle(x - 12, b.bottom + 8, x + 12, b.bottom + 8, x, b.bottom + 28).setAlpha(0);
    this.tweens.add({ targets: [t, g], alpha: 1, delay, duration: 250 });
  }

  count(y: number, label: string, to: number, delay: number): void {
    const g = this.card(y, 62).setAlpha(0);
    const l = this.text(40, y + 31, label, 15, '#0b2a5b').setOrigin(0, 0.5).setAlpha(0);
    const v = this.text(320, y + 31, '0', 30, '#d9570a').setOrigin(1, 0.5).setAlpha(0);
    this.tweens.add({ targets: [g, l, v], alpha: 1, delay, duration: 220 });
    this.tweens.addCounter({ from: 0, to, delay: delay + 100, duration: 900, ease: 'Cubic.easeOut', onUpdate: (tw) => v.setText(Math.round(tw.getValue() ?? 0).toLocaleString('en-US')) });
    this.later(delay, () => playCue(`count_${((delay - 400) / 350 + 1) as 1 | 2 | 3 | 4 | 5}`, 0.8));
  }

  crown(x: number, y: number, k: number): void {
    const g = this.add.graphics({ x, y }).setDepth(56).setScale(0);
    drawCrown(g);
    this.tweens.add({ targets: g, scale: k * 2.1, delay: 500, duration: 420, ease: 'Back.easeOut' });
  }

}

/** The pictures of the show of `i`: all of them for a first title, only the main one (two for the Finals) for a repeat. */
export function beatsOf(i: CeremonyInfo): Beat[] {
  const HERO = i.hero.appearance;
  const MATE = i.mate.appearance;
  const RIVAL = i.rival.appearance;
  const CHAMPION_KIT = kitLook(HERO, 'champion');
  const GOLD_KIT = kitLook(HERO, 'golden');
  const GOLD_MATE: Appearance = { ...MATE, shirt: '#f5c542', bottom: '#14110a' };
  const city = i.city.toUpperCase();
  const event = done(`${i.divisionName.toUpperCase()}  ·  ${city}`);
  const pairName = done(`${i.hero.name.toUpperCase()}  &  ${i.mate.name.toUpperCase()}`);
  const headband: Appearance = { ...HERO, headband: HEADBANDS[i.division] ?? HERO.headband };
  const band = i.divisionName.replace('PT ', '').toUpperCase();
  const full = i.first && !i.short;
  const pick = (beats: Beat[], main: number[]): Beat[] => (full ? beats : main.map((n) => beats[n]));
  switch (i.kind) {
    case 'tour': {
      const beats: Beat[] = [
    {
      ms: 4500,
      run: (s) => {
        s.backdrop(0x0e2350, 0x2a5ea8, 0x1c6db0);
        s.stands(8, 150, [0xd94f3d, 0xf5c542, 0x3a78c9, 0xffffff, 0x2f9e68], 30);
        s.lift(i.division, i.city, 92, 500, headband, MATE);
        s.confetti(120);
        s.title(T('CHAMPIONS!'), event);
        s.cameras.main.flash(220, 255, 236, 170);
        playCue('title_tour');
      },
    },
    {
      ms: 0,
      run: (s) => {
        s.backdrop(0x0e2350, 0x1a3f7a, 0x14325f);
        s.newspaper(T(HEADLINES[i.division] ?? 'CHAMPIONS!'), T('{0} and {1} take the {2} title in {3}', i.hero.name, i.mate.name, i.divisionName, i.city), i.division, i.city, headband, MATE);
        playCue('newspaper');
        if (i.first) s.reward(500, T('{0} HEADBAND', band), T('Only for winning a {0} title', i.divisionName), 900);
      },
    },
  ];
      // a short show of a new headband still names the reward
      return full ? beats : [beats[i.first ? 1 : 0]];
    }
    case 'premier': {
      const beats: Beat[] = [
    {
      ms: 6000,
      run: (s) => {
        s.backdrop(0x02040c, 0x1a1450, 0x151040);
        s.stands(5, 270, [0x2a3d63, 0x34507d, 0x4b3a7a], 36);
        s.beam(40, 0x7fb4ff, 0.16, 16);
        s.beam(320, 0xff8ad0, 0.16, 16);
        s.beam(180, 0xfff0b0, 0.14, 0);
        s.podium();
        s.lift(i.division, i.city, 96, 486, HERO, MATE);
        s.fireworks(11, 460);
        s.confetti(60, GOLDS, 2600);
        s.title(T('CHAMPIONS!'), event, 52);
        playCue('title_premier');
      },
    },
    {
      ms: 0,
      run: (s) => {
        s.backdrop(0x02040c, 0x1a1450, 0x151040);
        s.beam(180, 0xfff0b0, 0.2, 0);
        const a = s.actor(HERO, 180, 440, 270);
        const dance = (): void => {
          s.move(a, skySaluteSteps());
          a.hop(40, 420, 200);
          s.firework(70, 190, 0xff5a7a);
          s.later(300, () => s.firework(292, 170, 0x5db4ff));
        };
        s.later(500, dance);
        s.time.addEvent({ delay: 2200, loop: true, callback: dance });
        s.title(T('NEW MOVE'), T('your hero celebrates like this from now on'), 58);
        s.reward(480, 'SKY SALUTE', T('Only for Platinum and Premier winners'), 700);
      },
    },
  ];
      return full ? beats : [beats[i.first ? 1 : 0]];
    }
    case 'slam': {
      const beats: Beat[] = [
    {
      ms: 2800,
      run: (s) => {
        s.backdrop(0x1a0610, 0x7a1f3a, 0x1d4f8f);
        s.stands(7, 160, [0x7a1f3a, 0xffffff, 0xf5c542, 0x23305c], 40);
        const a = s.actor(HERO, 180, 520, 290);
        a.play(celebrateSteps(true)).hop(70, 620, 120);
        s.title(T('IT IS YOURS!'), T('CHAMPIONSHIP POINT WON'), 68, '#ffffff', 350);
        s.cameras.main.flash(300, 255, 255, 255);
        s.cameras.main.zoomTo(HD_SCALE * 1.08, 2600);
        s.later(450, () => s.cameras.main.shake(260, 0.012));
        playCue('match_point');
      },
    },
    {
      ms: 5000,
      run: (s) => {
        s.backdrop(0x1a0610, 0x7a1f3a, 0x3a1020);
        s.stands(8, 150, [0x7a1f3a, 0xffffff, 0xf5c542, 0x23305c], 44);
        s.rays(180, 262, 0xffd23f);
        s.lift(i.division, i.city, 120, 515, HERO, MATE);
        s.confetti(170, GOLDS);
        s.fireworks(8, 550, 700);
        s.title(T('GRAND SLAM!'), T('GRAND SLAM CUP CHAMPIONS'), 62);
        playCue('title_slam');
      },
    },
    {
      ms: 3800,
      run: (s) => {
        s.backdrop(0x050b1a, 0x1b2f5c, 0x16305a);
        s.beam(110, 0xfff0b0, 0.14, 0);
        const r = s.actor(RIVAL, 100, 520, 260);
        const h = s.actor(HERO, 270, 520, 240);
        s.later(200, () => r.play([[400, { ...POSES.ready, hand: [150, 150], racket: 150, off: [64, 190] }, easeOut]]));
        s.later(1700, () => s.move(h, fistSteps(false)));
        s.bubble(180, 150, T('"Today you were the best pair on the planet. See you next season."'), 400);
        s.text(WIDTH / 2, 570, T('{0}, YOUR BEATEN FINALIST', i.rival.name.toUpperCase()), 14, '#a9c6ff');
        playCue('respect');
      },
    },
    {
      ms: 0,
      run: (s) => {
        s.backdrop(0x1a0610, 0x4a1426, 0x2a0c18);
        s.rays(180, 270, 0xffd23f);
        const a = s.actor(CHAMPION_KIT, 180, 440, 270);
        s.later(600, () => s.move(a, celebrateSteps(false)));
        s.confetti(50, GOLDS);
        s.title(T("CHAMPION'S KIT"), T('worn only by Grand Slam winners'), 58);
        playCue('golden', 0.7);
        s.reward(480, T('GRAND SLAM OUTFIT'), T('Cannot be bought. Only won.'), 700);
      },
    },
  ];
      return i.first && i.short ? [beats[3]] : pick(beats, [1]);
    }
    case 'finals': {
      const beats: Beat[] = [
    {
      ms: 3200,
      run: (s) => {
        s.backdrop(0x000000, 0x02030a, 0x05070f);
        const a = s.actor(HERO, 180, 500, 230);
        a.sprite.setAlpha(0);
        playCue('spotlight');
        s.later(900, () => {
          s.beam(180, 0xfff0c4, 0.3, 0);
          a.sprite.setAlpha(1);
        });
        s.later(1900, () => s.move(a, fistSteps(false)));
        s.title(T('SEASON FINALS'), T('one court, one name'), 100, '#ffffff', 1300);
      },
    },
    {
      ms: 4200,
      run: (s) => {
        s.backdrop(0x000000, 0x120d02, 0x0d0a04);
        s.beam(60, 0xfff0c4, 0.12, 10);
        s.beam(300, 0xfff0c4, 0.12, 10);
        const c = s.cup(180, 760, 230, i.division, i.city, 15);
        s.tweens.add({ targets: c, y: 270, delay: 200, duration: 1900, ease: 'Cubic.easeOut' });
        s.later(1500, () => s.rays(180, 262, 0xffd23f));
        const a = s.actor(HERO, -40, 545, 175);
        const b = s.actor(MATE, 400, 545, 175);
        a.walkTo(92, 1500, 545, () => a.to(PROUD, 200));
        b.walkTo(268, 1500, 545, () => b.to(PROUD, 200));
        s.later(2000, () => {
          s.move(a, highFiveSteps(1));
          s.move(b, highFiveSteps(-1));
          s.cameras.main.shake(200, 0.008);
        });
        s.confetti(40, GOLDS, 3000);
        playCue('cup_rise');
      },
    },
    {
      ms: 5800,
      run: (s) => {
        s.backdrop(0x05030f, 0x3b2606, 0x241803);
        s.stands(8, 160, [0xf5c542, 0xffffff, 0xb98410, 0x14325f], 60);
        s.beam(30, 0xffe9a8, 0.14, 18);
        s.beam(330, 0xffe9a8, 0.14, 18);
        s.rays(180, 262, 0xffd23f);
        s.podium();
        s.lift(i.division, i.city, 136, 486, GOLD_KIT, GOLD_MATE);
        s.fireworks(16, 330, 100);
        s.confetti(220, GOLDS, 2800);
        s.title(T('LEGENDS!'), T('SEASON FINALS CHAMPIONS'), 52);
        s.cameras.main.flash(400, 255, 240, 180);
        s.later(900, () => s.cameras.main.shake(300, 0.01));
        playCue('title_finals');
      },
    },
    {
      ms: 4600,
      run: (s) => {
        s.backdrop(0x050b1a, 0x14306a, 0x0e2350);
        s.title(T('YOUR ROAD HERE'), T('the whole career in numbers'), 70);
        s.count(160, T('MATCHES WON'), i.numbers.won, 400);
        s.count(234, T('TITLES'), i.numbers.titles, 750);
        s.count(308, T('LONGEST RALLY'), i.numbers.longestRally, 1100);
        s.count(382, T('SEASONS'), i.season, 1450);
        s.count(456, T('RANKING POINTS'), i.numbers.rankPoints, 1800);
      },
    },
    {
      ms: 4000,
      run: (s) => {
        s.backdrop(0x000000, 0x1d1503, 0x120d02);
        s.rays(180, 300, 0xf5c542);
        const g = s.card(150, 300, 0x2a1f06, 0xf5c542).setDepth(12);
        g.lineStyle(1.5, 0xf5c542, 0.7).strokeRoundedRect(28, 160, WIDTH - 56, 280, 12);
        s.title(T('HALL OF FAME'), T('your name stays here forever'), 74);
        s.text(180, 200, `${T('SEASON {0}', i.season)}  ·  ${city}`, 13, '#ffe9a8');
        s.cup(180, 285, 110, i.division, i.city, 30);
        const n = s.text(180, 378, pairName, 30, '#ffd23f').setAlpha(0).setScale(2);
        s.tweens.add({ targets: n, alpha: 1, scale: 1, delay: 1100, duration: 300, ease: 'Back.easeOut' });
        playCue('hall_of_fame');
        s.later(1350, () => s.cameras.main.shake(180, 0.01));
        s.text(180, 418, T('WORLD CHAMPIONS'), 14, '#ffffff');
        s.confetti(40, GOLDS);
      },
    },
    {
      ms: 0,
      run: (s) => {
        s.backdrop(0x05030f, 0x3b2606, 0x241803);
        s.rays(180, 262, 0xffd23f);
        const a = s.actor(GOLD_KIT, 180, 414, 216);
        s.later(800, () => s.move(a, celebrateSteps(false)));
        s.crown(180, 150, 0.9);
        playCue('golden');
        s.title(T('THE GOLDEN ONE'), T('the crown also shows in the main menu'), 50);
        s.reward(480, T('GOLDEN KIT + GOLDEN RACKET'), T('Only for the Season Finals champion'), 700);
        s.confetti(70, GOLDS);
      },
    },
  ];
      return i.first && i.short ? [beats[2], beats[5]] : pick(beats, [2, 4]);
    }
  }
}
