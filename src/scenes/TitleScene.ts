import Phaser from 'phaser';
import { DIP, CLIPS, JUGGLE } from '../art/human/clips';
import { mix } from '../art/human/skeleton';
import { BALL_KEY, ensureBallTextures, ensureFlatTextures, SHADOW_KEY } from '../art/hdTextures';
import { drawCrown } from '../art/crown';
import type { IconKind } from '../art/icons';
import { drawTileIcon, type TileIcon } from '../art/uiArt';
import { celeClipOf } from '../career/wardrobe';
import { cheerSound, hallMurmur, hallOff, juggleSound, sfx } from '../audio';
import { activeBracket, entryCheck, tournamentActive } from '../career/careerFlow';
import { dayKey, hasWaiting } from '../career/daily';
import { unlockedHonours } from '../career/honours';
import { heroLook, levelOf, xpToReach, type Profile } from '../career/profile';
import { eventName, eventsOfWeek, WEEKS } from '../career/season';
import { weekKey, weeklyWaiting } from '../career/weekly';
import { GAME_SUBTITLE, GAME_TITLE, versionLabel, WIDTH } from '../config';
import { rhythm } from '../haptics';
import { applyHd } from '../hd';
import { done, getLang, LANG_LABEL, T, type Lang } from '../i18n';
import { askToQuit, isAndroid } from '../native';
import { getSave, updateSave } from '../save';
import { fillScreen, safeInsets, wantsLessMotion } from '../screen';
import { bakedShape, coinPill, drawBar, drawCard, iconChip, makeThemeButton, SPORT, TC, themeText } from '../theme';
import { HeroActor } from './heroActor';

/** One touch of the ball to the next (ms), and how high it goes (px for a hero 330 px tall). */
const PERIOD = 640;
const RISE = 93;
const BEAM_KEY = 'home:beam';
/** What he does when he is touched, in turn. */
const MOVES = [CLIPS.fist, CLIPS.racket, CLIPS.shirt];
let move = 0;
/** A shirt on the button of the locker room. */
const SHIRT: ReadonlyArray<[number, number]> = [[-4, -9], [-2, -6.5], [2, -6.5], [4, -9], [8, -7.5], [12, -2], [8.5, 1], [6.5, -1], [6.5, 10], [-6.5, 10], [-6.5, -1], [-8.5, 1], [-12, -2], [-8, -7.5]];

/** What the CAREER button leads to: the tournament in progress, the best one he may enter this week, or just the week. */
export function nextStep(p: Profile): string {
  const b = activeBracket(p);
  if (b) return T('CONTINUE: {0}', b.division.name.toUpperCase());
  const open = eventsOfWeek(p.career.week).filter((e) => entryCheck(p, e) === null);
  const best = open[open.length - 1];
  return best ? T('NEXT: {0}', eventName(best).toUpperCase()) : T('SEASON {0}   WEEK {1}/{2}', p.career.season, p.career.week, WEEKS);
}

/**
 * The main menu: the whole phone is the arena and the hero is alive in it. He keeps the ball up while he waits, follows it with his eyes
 * and celebrates when he is touched. Laid out from the top and from the bottom edge of the phone (like the match), not on the 640 screen.
 */
export class TitleScene extends Phaser.Scene {
  private hero!: HeroActor;
  private ball!: Phaser.GameObjects.Image;
  private ballShadow!: Phaser.GameObjects.Image;
  private back!: Phaser.GameObjects.Image;
  private crown: Phaser.GameObjects.Graphics | null = null;
  private calm = false;
  /** Time in the juggle, how long he is still busy celebrating, how deep he dips for the ball (0..1). */
  private t = 0;
  private busy = 0;
  private dip = 0;
  private touches = 0;
  private high = 0;
  private ballX = 0;
  private sway = 0;
  private swayTo = 0;
  private feet = 0;
  private size = 0;

  constructor() {
    super('TitleScene');
  }

  create(): void {
    const H = fillScreen(this);
    applyHd(this, H);
    const inset = safeInsets();
    const tall = Math.min(1, (H - 640) / 140);
    const top = Math.max(28, inset.top + 24, tall * 52);
    const foot = H - Math.max(inset.bottom, tall * 18);
    this.calm = wantsLessMotion();
    this.t = 0;
    this.busy = 0;
    this.touches = 0;
    this.ballX = 0;
    this.sway = 0;
    this.swayTo = 0;
    this.crown = null;
    ensureFlatTextures(this);
    ensureBallTextures(this);
    const save = getSave();
    const profile = save.profile;

    // from the bottom edge: four places, the one big next step, the name plate; the hero stands on the rest
    const tileH = Math.round(46 + 18 * tall);
    const tileY = Math.round(foot - 14 - tileH);
    const careerY = tileY - 38;
    const plateY = careerY - 78;
    this.feet = plateY - 34;
    this.size = Math.round(Math.min(H * 0.4, this.feet - top - 62));

    this.arena(H);
    this.topBar(top, profile);
    this.edges(top);
    this.stage(profile);
    this.plate(plateY, profile);
    this.career(careerY, profile);
    const note = themeText(this, WIDTH / 2, plateY - 13, '', { size: 12, font: 'display', color: TC.gold }).setDepth(24).setStroke('#07151f', 5);
    this.tiles(tileY, tileH, profile, (msg) => {
      note.setText(msg).setAlpha(1);
      this.tweens.killTweensOf(note);
      this.tweens.add({ targets: note, alpha: 0, delay: 1800, duration: 400 });
    });
    themeText(this, WIDTH / 2, foot - 1, done(`${T(GAME_TITLE)}: ${T(GAME_SUBTITLE)}  ${versionLabel()}`), { size: 8, color: TC.onBgSub, weight: '600', origin: [0.5, 1] }).setAlpha(0.6).setDepth(20);

    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      hallOff();
      this.hero.destroy();
    });
    this.cameras.main.fadeIn(320, 5, 10, 20);
  }

  /** The finals arena over the whole phone, two slow beams, phones flashing in the stands; darker where the buttons stand. */
  private arena(H: number): void {
    const scale = Math.max((H * 1.04) / 1280, (WIDTH + 40) / 720);
    this.back = this.add.image(WIDTH / 2, H / 2 - 14, 'start_bg').setScale(scale);
    if (!this.calm) {
      this.beamPicture();
      for (const d of [-1, 1]) {
        const beam = this.add.image(WIDTH / 2 + d * 148, H * 0.085, BEAM_KEY).setOrigin(0.5, 0).setDisplaySize(150, 500).setTint(d < 0 ? 0xbfe4ff : 0xffb46a).setAlpha(0.3).setBlendMode(Phaser.BlendModes.ADD);
        beam.setAngle(d * 26);
        this.tweens.add({ targets: beam, angle: d * 4, duration: 5200 + d * 600, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
      }
      for (let i = 0; i < 16; i++) {
        const s = this.add.circle(((i * 67) % 352) + 4, H * 0.36 + ((i * 29) % Math.round(H * 0.14)), 1.3, 0xffffff, 1).setAlpha(0);
        this.tweens.add({ targets: s, alpha: 0.95, scale: 2.1, duration: 90, yoyo: true, repeat: -1, delay: 300 + i * 340, repeatDelay: 2600 + ((i * 617) % 4100) });
      }
    }
    const shade = this.add.graphics();
    shade.fillGradientStyle(0x050a12, 0x050a12, 0x050a12, 0x050a12, 0.62, 0.62, 0, 0).fillRect(0, 0, WIDTH, 110);
    shade.fillGradientStyle(0x050a16, 0x050a16, 0x050a16, 0x050a16, 0, 0, 0.92, 0.92).fillRect(0, H * 0.6, WIDTH, H * 0.4);
  }

  /** A spotlight's beam: brightest in the middle and at the lamp, gone before it reaches the floor. */
  private beamPicture(): void {
    if (this.textures.exists(BEAM_KEY)) return;
    const t = this.textures.createCanvas(BEAM_KEY, 64, 256)!;
    const g = t.getContext();
    for (let y = 0; y < 256; y++) {
      const half = 3 + (y / 255) * 28;
      const a = (1 - y / 255) ** 1.4;
      const row = g.createLinearGradient(32 - half, 0, 32 + half, 0);
      row.addColorStop(0, 'rgba(255,255,255,0)');
      row.addColorStop(0.5, `rgba(255,255,255,${a})`);
      row.addColorStop(1, 'rgba(255,255,255,0)');
      g.fillStyle = row;
      g.fillRect(32 - half, y, half * 2, 1);
    }
    t.refresh();
  }

  private topBar(y: number, profile: Profile): void {
    const logo = this.add.image(12, y, 'logo_bar').setOrigin(0, 0.5).setDepth(20);
    logo.setScale(44 / logo.height);
    for (const o of coinPill(this, WIDTH - 12, y, profile.coins)) (o as Phaser.GameObjects.Graphics).setDepth(21);
    // Android only: a small, quiet cross that asks "close the game?" (iOS has none: Apple's guidelines).
    if (!isAndroid()) return;
    const x = 196;
    const cross = this.add.graphics().setDepth(20).setPosition(x, y);
    cross.fillStyle(0xffffff, 0.14).fillCircle(0, 0, 10);
    cross.lineStyle(2, 0xffffff, 0.6).lineBetween(-4, -4, 4, 4).lineBetween(-4, 4, 4, -4);
    this.add.zone(x, y, 40, 40).setDepth(22).setInteractive({ useHandCursor: true }).on('pointerdown', () => askToQuit(this.game));
  }

  /** The smaller places, at the edges, out of the hero's way: the daily rewards and the language on the left, three rounds on the right. */
  private edges(top: number): void {
    const save = getSave();
    const waiting = hasWaiting(save.daily, dayKey(new Date())) || weeklyWaiting(save.weekly, weekKey(new Date()));
    const y = top + 36;
    const card = bakedShape(this, 14, y, 72, 34, (g) => drawCard(g, 72, 34, { radius: 11 })).rt.setDepth(20);
    const label = themeText(this, 50, y + 18, 'DAILY', { size: 14, font: 'display', color: waiting ? TC.orange : TC.navy }).setDepth(21);
    if (label.width > 62) label.setScale(62 / label.width);
    this.press(this.add.zone(50, y + 17, 84, 44), [card, label], () => this.scene.start('DailyScene'));
    if (waiting) {
      const dot = this.add.graphics().setPosition(84, y + 3).setDepth(21);
      dot.fillStyle(0xe53935, 1).fillCircle(0, 0, 7).lineStyle(2, TC.navy, 1).strokeCircle(0, 0, 7);
      this.tweens.add({ targets: dot, scale: 1.25, duration: 500, yoyo: true, repeat: -1 });
    }
    const right = WIDTH - 36;
    // the language: the other one (the choice is kept in the save; Settings has it too)
    const other: Lang = getLang() === 'en' ? 'es' : 'en';
    const lang = makeThemeButton(this, 50, y + 56, 72, 22, LANG_LABEL[other], () => {
      updateSave((d) => ({ ...d, settings: { ...d.settings, language: other } }));
      this.scene.restart();
    }, 'dark', 10);
    for (const o of lang.parts) (o as Phaser.GameObjects.Text).setDepth(21);

    const places: Array<[TileIcon | 'shirt', string, () => void, number, number]> = [
      ['shirt', 'LOCKER ROOM', () => this.scene.start('WardrobeScene', { from: 'TitleScene' }), 50, top + 140],
      ['racket', 'PRACTICE', () => this.scene.start('MatchScene', { practice: 'court', career: null }), right, top + 56],
      ['trophy', 'COLLECTION', () => this.scene.start('CollectionScene'), right, top + 116],
      ['cog', 'SETTINGS', () => this.scene.start('SettingsScene'), right, top + 176],
    ];
    places.forEach(([icon, name, go, x, cy]) => {
      const disc = bakedShape(this, x - 20, cy - 20, 40, 40, (g) => {
        g.fillStyle(TC.navyDark, 0.72).fillCircle(20, 20, 20).lineStyle(1.5, 0x9fd3dc, 0.55).strokeCircle(20, 20, 20);
        if (icon === 'shirt') g.fillStyle(TC.white, 1).fillPoints(SHIRT.map(([sx, sy]) => new Phaser.Math.Vector2(20 + sx, 20 + sy)), true);
        else drawTileIcon(g, icon, 20, 20, 23, TC.white, undefined, TC.navyDark);
      }).rt.setDepth(20);
      const t = themeText(this, x, cy + 27, name, { size: 10, font: 'display', color: TC.white }).setDepth(21).setStroke('#07151f', 3);
      if (t.width > 68) t.setScale(68 / t.width);
      this.press(this.add.zone(x, cy + 9, 70, 52), [disc, t], go);
    });
  }

  private stage(profile: Profile): void {
    this.add.image(WIDTH / 2, this.feet + 2, SHADOW_KEY).setDisplaySize(this.size * 0.41, 26).setAlpha(0.6).setDepth(9);
    this.hero = new HeroActor(this, heroLook(profile), WIDTH / 2, this.feet + 6, this.size, 10);
    this.hero.motion.base = () => (this.busy > 0 ? JUGGLE : mix(JUGGLE, DIP, this.dip));
    this.ballShadow = this.add.image(0, 0, SHADOW_KEY).setDepth(9).setAlpha(0.3);
    this.ball = this.add.image(0, 0, BALL_KEY).setDisplaySize(this.size * 0.055, this.size * 0.055).setDepth(12);
    // the crown of a Season Finals champion floats over the hero for good
    if (unlockedHonours(profile.cups).golden) {
      this.crown = this.add.graphics({ x: WIDTH / 2, y: this.feet - this.size - 20 }).setDepth(13);
      drawCrown(this.crown);
    }
    this.add.zone(WIDTH / 2, this.feet - this.size / 2, 190, this.size).setDepth(8).setInteractive().on('pointerdown', () => this.cheer());
    this.input.on('pointermove', (p: Phaser.Input.Pointer) => {
      this.swayTo = Math.max(-1, Math.min(1, (p.x / this.scale.gameSize.width) * 2 - 1));
    });
  }

  /** Touched: he answers at once, the stands with him, then he goes back to his ball. */
  private cheer(): void {
    if (this.busy > 0) return;
    // his own celebration first, when he has chosen one in the locker room
    const own = celeClipOf(getSave().profile);
    const moves = own ? [CLIPS[own], ...MOVES] : MOVES;
    const c = moves[move++ % moves.length];
    const end = c.keys[c.keys.length - 1][0];
    this.busy = end * 1000 + 120;
    this.hero.play({ ...c, keys: [...c.keys.slice(0, -1), [end, JUGGLE]] });
    rhythm([[0, 'medium'], [60, 'light']]);
    cheerSound();
  }

  /** Name, level and the way to the next one. */
  private plate(y: number, profile: Profile): void {
    const level = levelOf(profile.xp);
    const into = Math.max(0, profile.xp - xpToReach(level));
    const next = xpToReach(level + 1) - xpToReach(level);
    bakedShape(this, 16, y, 328, 40, (g) => drawCard(g, 328, 40, { radius: 13 })).rt.setDepth(20);
    const name = themeText(this, 30, y + 21, done(profile.name.toUpperCase()), { size: 19, font: 'display', origin: [0, 0.5] }).setDepth(21);
    if (name.width > 118) name.setScale(118 / name.width);
    const lv = themeText(this, 30 + name.displayWidth + 9, y + 22, T('LVL {0}', level), { size: 13, font: 'display', color: TC.orange, origin: [0, 0.5] }).setDepth(21);
    const x = lv.x + lv.width + 12;
    const num = themeText(this, 332, y + 22, next > 0 ? `${into.toLocaleString('en-US')} / ${next.toLocaleString('en-US')}` : 'MAX', { size: 10, color: TC.sub, origin: [1, 0.5] }).setDepth(21);
    const w = num.x - num.width - 8 - x;
    if (w >= 24) bakedShape(this, x, y + 14, w, 12, (g) => drawBar(g, 0, 0, w, 12, next > 0 ? into / next : 1, TC.orange)).rt.setDepth(21);
  }

  /** The main button, in the brand's sport lettering, with where it leads. */
  private career(y: number, profile: Profile): void {
    const b = makeThemeButton(this, WIDTH / 2, y, 328, 58, 'CAREER', () => this.scene.start('CalendarScene'), 'primary', 29);
    b.text.setFontFamily(SPORT).setFontStyle('italic').setLetterSpacing(2).setPadding(8, 4, 12, 4).setShadow(3, 3, '#a81f14', 0, true, true).setY(y - 8);
    for (const o of b.parts) (o as Phaser.GameObjects.Text).setDepth(22);
    const sub = themeText(this, WIDTH / 2, y + 18, done(nextStep(profile)), { size: 11, font: 'display', color: 0xffe2cf }).setDepth(23);
    if (sub.width > 300) sub.setScale(300 / sub.width);
    b.bg.on('pointerdown', () => {
      rhythm([[0, 'medium']]);
      this.tweens.add({ targets: sub, y: sub.y + 3, duration: 45, yoyo: true });
    });
  }

  private tiles(y: number, h: number, profile: Profile, say: (msg: string) => void): void {
    const save = getSave();
    // the hero, his gear and the shop are closed while a tournament is on
    const closed = tournamentActive(profile);
    const entries: Array<{ label: string; icon: IconKind; color: number; lock?: boolean; go: () => void }> = [
      {
        label: 'MATCH', icon: 'speed', color: TC.blue,
        go: () => {
          const match = { practice: null, career: null };
          if (save.settings.tutorialSeen) this.scene.start('MatchScene', match);
          else this.scene.start('TutorialScene', { first: true, next: 'MatchScene', data: match });
        },
      },
      { label: 'HERO', icon: 'top', color: TC.orange, lock: true, go: () => this.scene.start('CharacterScene') },
      { label: 'SHOP', icon: 'coin', color: TC.blue, go: () => this.scene.start(closed ? 'LooksScene' : 'ShopScene') },
      { label: 'TROPHIES', icon: 'trophy', color: TC.orange, go: () => this.scene.start('CupsScene') },
    ];
    entries.forEach((e, i) => {
      const x = 16 + i * 83;
      const locked = closed && e.lock === true;
      const size = h > 54 ? 32 : 26;
      const face = bakedShape(this, x, y, 79, h, (g) => {
        drawCard(g, 79, h, { radius: 13 });
      }).rt.setDepth(20);
      const chip = this.add.graphics().setDepth(21);
      iconChip(chip, x + 39.5 - size / 2, y + 5, size, e.color, e.icon);
      const t = themeText(this, x + 39.5, y + h - 9, e.label, { size: 11, font: 'display' }).setDepth(21);
      if (t.width > 71) t.setScale(71 / t.width);
      if (locked) for (const o of [face, chip, t]) o.setAlpha(0.55);
      this.press(this.add.zone(x + 39.5, y + h / 2, 82, h + 4), [face, chip, t], () => {
        if (locked) say('FINISH THE TOURNAMENT FIRST');
        else e.go();
      });
    });
  }

  /** A touch is answered at once: the thing goes down, clicks and taps the hand, then it happens. */
  private press(zone: Phaser.GameObjects.Zone, parts: Phaser.GameObjects.GameObject[], go: () => void): void {
    let down = false;
    zone.setDepth(23).setInteractive({ useHandCursor: true }).on('pointerdown', () => {
      if (down) return;
      down = true;
      sfx('select');
      rhythm([[0, 'light']]);
      this.tweens.add({ targets: parts, y: '+=3', duration: 50, yoyo: true, onComplete: () => { down = false; go(); } });
    });
  }

  update(time: number, dt: number): void {
    hallMurmur(this.busy > 0 ? 0.85 : 0.28, this.busy > 0 ? 0.3 : 1.6);
    if (!this.calm) {
      this.sway += (this.swayTo + Math.sin(time / 2600) * 0.35 - this.sway) * (1 - Math.exp(-dt * 0.003));
      this.back.x = WIDTH / 2 - this.sway * 9;
    }
    if (this.crown) this.crown.y = this.feet - this.size - 20 + Math.sin(time / 420) * 2.5;
    const k = this.size / 330;
    if (this.busy > 0) {
      this.busy -= dt;
      if (this.busy <= 0) {
        // the ball comes back down to the racket
        this.t = PERIOD * 0.5;
        this.touches = 0;
        this.ballX = 0;
      }
    } else {
      this.t += dt;
      const n = Math.floor(this.t / PERIOD);
      const u = (this.t % PERIOD) / PERIOD;
      // the knees and the forearm give at the touch and send the ball up again
      const after = u * PERIOD;
      const before = (1 - u) * PERIOD;
      this.dip = before < 170 ? Math.sin(((170 - before) / 170) * (Math.PI / 2)) : after < 210 ? Math.cos((after / 210) * (Math.PI / 2)) ** 1.5 - 0.25 * Math.sin((after / 210) * Math.PI) : 0;
      this.high = 4 * u * (1 - u) * RISE * k;
      this.hero.motion.watch = [-0.75, 0.55 - 4 * u * (1 - u) * 1.25];
      if (n !== this.touches) {
        this.touches = n;
        juggleSound();
      }
    }
    this.hero.update(dt);
    const up = this.busy <= 0;
    this.ball.setVisible(up);
    this.ballShadow.setVisible(up);
    if (!up) {
      this.hero.motion.watch = null;
      return;
    }
    const face = this.hero.racketFace;
    this.ballX = this.ballX === 0 ? face.x : this.ballX + (face.x - this.ballX) * (1 - Math.exp(-dt * 0.02));
    this.ball.setPosition(this.ballX, face.y - 10 * k - this.high).setAngle(this.t * 0.4);
    this.ballShadow.setPosition(this.ballX, this.feet + 6).setDisplaySize(24 - this.high * 0.06, 6);
  }
}
