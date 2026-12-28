// The title card (1.1): what a won tournament leaves in your hand. It flies in after the first title of a rank, and is always there
// from the summary of a won tournament and from a golden cup in the cabinet. It tilts under the finger; SHARE sends the picture.
import Phaser from 'phaser';
import { cityAccent, drawCup } from '../art/cupArt';
import { cardPictures, CUP_SIZE, paintTitleCard } from '../art/titleCard';
import { loadCues, playCue } from '../celebrationAudio';
import { cupOfEvent } from '../career/cups';
import { heroLook, levelOf } from '../career/profile';
import { divisionById } from '../career/tournament';
import { sfx } from '../audio';
import { WIDTH } from '../config';
import { rhythm } from '../haptics';
import { applyHd } from '../hd';
import { getLang, T } from '../i18n';
import { getSave } from '../save';
import { fillScreen, safeInsets, wantsLessMotion } from '../screen';
import { fileNameOf, shareImage } from '../share';
import { makeThemeButton, TC, themeText } from '../theme';

export interface TitleCardInfo {
  division: string;
  city: string;
  season: number;
}

const FACE = 'title:card';
const GLOSS = 'title:gloss';
const BACK = 'title:back';
const SITE = 'portresgame.com';
/** The card turns this far under the finger, and this much by itself (radians). */
const TILT = 0.34;
const SWAY = 0.07;

/** Shows the card over `scene` (paused meanwhile), then goes back to it and calls `after`. */
export function showTitleCard(scene: Phaser.Scene, info: TitleCardInfo, after: () => void = () => undefined): void {
  scene.events.once('title-card-done', after);
  scene.scene.launch('TitleCardScene', { info, under: scene.scene.key });
  scene.scene.pause();
}

export class TitleCardScene extends Phaser.Scene {
  private info!: TitleCardInfo;
  private under = '';
  private plane: Phaser.GameObjects.Plane | null = null;
  private gloss: Phaser.GameObjects.Plane | null = null;
  private back: Phaser.GameObjects.Plane | null = null;
  private file: Promise<Blob | null> = Promise.resolve(null);
  /** Turned (radians): now, wanted, and the spin of its entrance, which runs out. */
  private turn = { x: 0, y: 0 };
  private want = { x: 0, y: 0 };
  private spin = { y: 0, shine: 0 };
  private held = false;
  private busy = false;
  private closing = false;
  private calm = false;

  constructor() {
    super('TitleCardScene');
  }

  create(data: { info: TitleCardInfo; under: string }): void {
    this.info = data.info;
    this.under = data.under;
    this.plane = null;
    this.gloss = null;
    this.back = null;
    this.turn = { x: 0, y: 0 };
    this.want = { x: 0, y: 0 };
    this.held = false;
    this.busy = false;
    this.closing = false;
    this.calm = wantsLessMotion();
    const H = fillScreen(this);
    applyHd(this, H);
    this.scene.bringToTop();
    this.cameras.main.resetFX();
    this.add.rectangle(0, 0, WIDTH, H, 0x050e18, 0.94).setOrigin(0, 0);
    // (under it nothing can be touched)
    this.add.zone(0, 0, WIDTH, H).setOrigin(0, 0).setInteractive();
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      for (const k of [FACE, `${FACE}:cup`]) if (this.textures.exists(k)) this.textures.remove(k);
    });
    // never left waiting: without the pictures the card is made with what is there
    void Promise.all([cardPictures(this.info.city), loadCues(['reward'])]).then(([pics]) => {
      if (this.scene.isActive()) this.show(H, pics);
    });
  }

  private paint(pics: Awaited<ReturnType<typeof cardPictures>>): HTMLCanvasElement {
    const p = getSave().profile;
    const { division, city, season } = this.info;
    const titles = Math.max(1, p.career.titles);
    const cupKey = `${FACE}:cup`;
    if (this.textures.exists(cupKey)) this.textures.remove(cupKey);
    const g = this.make.graphics({}, false);
    const side = Math.round(CUP_SIZE * 1.3);
    drawCup(g, side / 2, side / 2, CUP_SIZE, division, 'gold', cityAccent(city), cupOfEvent(city, division)?.symbol ?? 'star');
    g.generateTexture(cupKey, side, side);
    g.destroy();
    const event = `${T(divisionById(division)?.name ?? division)}  ·  ${T(city)}`;
    return paintTitleCard(pics, this.textures.get(cupKey).getSourceImage() as HTMLCanvasElement, heroLook(p), {
      title: getLang() === 'es' && p.gender === 'female' ? 'CAMPEONA' : T('CHAMPION'),
      name: p.name.toUpperCase(),
      event: event.toUpperCase(),
      stats: [[String(levelOf(p.xp)), T('LEVEL')], [String(titles), T(titles === 1 ? 'TITLE' : 'TITLES')], [String(season), T('SEASON')]],
      foot: 'PorTres: Padel Career  ·  Android & iPhone  ·  @portresgame',
    });
  }

  private show(H: number, pics: Awaited<ReturnType<typeof cardPictures>>): void {
    const inset = safeInsets();
    const full = this.paint(pics);
    // the file is made while the card is being looked at, so that SHARE answers at once
    this.file = new Promise((ok) => full.toBlob((b) => ok(b), 'image/jpeg', 0.92));

    const foot = H - Math.max(inset.bottom, 10);
    const top = Math.max(14, inset.top + 8);
    const h = Math.min(foot - 118 - top, (WIDTH - 60) * (16 / 9));
    const w = (h * 9) / 16;
    const cy = top + (foot - 118 - top) / 2;
    this.scenery(cy, H);

    // on the screen a smaller copy: sharp at its own size, and a quarter of the memory
    if (this.textures.exists(FACE)) this.textures.remove(FACE);
    const face = this.textures.createCanvas(FACE, 540, 960)!;
    const g = face.getContext();
    g.imageSmoothingQuality = 'high';
    g.beginPath();
    g.roundRect(0, 0, 540, 960, 26);
    g.clip();
    g.drawImage(full, 0, 0, 540, 960);
    g.lineWidth = 9;
    g.strokeStyle = '#ffd36a';
    g.beginPath();
    g.roundRect(4, 4, 532, 952, 23);
    g.stroke();
    face.refresh();
    this.glossPicture();
    this.backPicture(pics.logo);

    const put = (key: string, depth: number): Phaser.GameObjects.Plane => {
      const p = new Phaser.GameObjects.Plane(this, WIDTH / 2, cy, key, undefined, 6, 10);
      this.add.existing(p);
      return p.setDepth(depth).setScale(h / 960) as Phaser.GameObjects.Plane;
    };
    this.plane = put(FACE, 10);
    this.back = put(BACK, 10).setVisible(false) as Phaser.GameObjects.Plane;
    this.gloss = put(GLOSS, 11).setBlendMode(Phaser.BlendModes.ADD) as Phaser.GameObjects.Plane;

    this.add.zone(WIDTH / 2, cy, w + 20, h).setDepth(20).setInteractive().on('pointerdown', (p: Phaser.Input.Pointer) => {
      this.held = true;
      this.lean(p, cy, w, h);
      rhythm([[0, 'light']]);
    });
    this.input.on('pointermove', (p: Phaser.Input.Pointer) => { if (this.held) this.lean(p, cy, w, h); });
    const free = (): void => {
      this.held = false;
      this.want = { x: 0, y: 0 };
    };
    this.input.on('pointerup', free);
    this.input.on('pointerupoutside', free);

    this.enter(cy);
    this.buttons(foot);
  }

  /** It comes up from the hand's side, turns once round itself and settles with a flash along its face. */
  private enter(cy: number): void {
    const parts = [this.plane!, this.gloss!, this.back!];
    if (this.calm) {
      for (const p of parts) p.setAlpha(0);
      this.tweens.add({ targets: this.plane, alpha: 1, duration: 260 });
      return;
    }
    this.spin = { y: -Math.PI * 2, shine: 0 };
    for (const p of parts) p.y = cy + 620;
    this.tweens.add({ targets: parts, y: cy, duration: 720, ease: 'Cubic.easeOut' });
    this.tweens.add({ targets: this.spin, y: 0, duration: 980, ease: 'Cubic.easeOut' });
    playCue('reward');
    this.time.delayedCall(560, () => {
      rhythm([[0, 'heavy'], [110, 'light']]);
      this.stars(cy);
    });
    this.tweens.add({ targets: this.spin, shine: 1, delay: 620, duration: 260, yoyo: true, ease: 'Sine.easeInOut' });
  }

  private stars(cy: number): void {
    for (let i = 0; i < 18; i++) {
      const a = (i / 18) * Math.PI * 2;
      const s = this.add.star(WIDTH / 2 + Math.cos(a) * 110, cy + Math.sin(a) * 200, 4, 2, 6, i % 2 ? 0xffe066 : 0xffffff).setDepth(9);
      this.tweens.add({ targets: s, x: WIDTH / 2 + Math.cos(a) * 200, y: cy + Math.sin(a) * 300, angle: 160, alpha: 0, duration: 700, ease: 'Cubic.easeOut', onComplete: () => s.destroy() });
    }
  }

  /** Slow light and paper behind the card. */
  private scenery(cy: number, H: number): void {
    const g = this.add.graphics({ x: WIDTH / 2, y: cy }).setDepth(1).setBlendMode(Phaser.BlendModes.ADD);
    for (let i = 0; i < 14; i++) {
      const a = (i / 14) * Math.PI * 2;
      g.fillStyle(0xffc24a, 0.055).fillTriangle(0, 0, Math.cos(a - 0.11) * 560, Math.sin(a - 0.11) * 560, Math.cos(a + 0.11) * 560, Math.sin(a + 0.11) * 560);
    }
    if (this.calm) return;
    this.tweens.add({ targets: g, angle: 360, duration: 60000, repeat: -1 });
    const col = [0xffc21f, 0xd93f00, 0x27a7b8, 0xffffff, 0xff7a3d];
    for (let i = 0; i < 22; i++) {
      const c = this.add.rectangle((i * 67) % WIDTH, -12, 6, 4, col[i % 5]).setDepth(2).setAlpha(0.85);
      this.tweens.add({ targets: c, y: H + 12, x: c.x + ((i % 5) - 2) * 22, angle: 540, delay: i * 210, duration: 4600 + ((i * 331) % 2200), repeat: -1 });
    }
  }

  /** The laminate's shine, seen when the card is turned to the light. */
  private glossPicture(): void {
    if (this.textures.exists(GLOSS)) return;
    const t = this.textures.createCanvas(GLOSS, 540, 960)!;
    const g = t.getContext();
    g.beginPath();
    g.roundRect(0, 0, 540, 960, 26);
    g.clip();
    const band = g.createLinearGradient(0, 180, 540, 780);
    for (const [at, a] of [[0, 0], [0.3, 0.05], [0.44, 0.5], [0.5, 0.85], [0.56, 0.5], [0.7, 0.05], [1, 0]] as const) band.addColorStop(at, `rgba(255,244,214,${a})`);
    g.fillStyle = band;
    g.fillRect(0, 0, 540, 960);
    t.refresh();
  }

  /** The back of the card, seen while it turns (drawn mirrored: the plane shows it from behind). */
  private backPicture(logo: HTMLImageElement | null): void {
    if (this.textures.exists(BACK)) return;
    const t = this.textures.createCanvas(BACK, 540, 960)!;
    const g = t.getContext();
    g.beginPath();
    g.roundRect(0, 0, 540, 960, 26);
    g.clip();
    const fill = g.createLinearGradient(0, 0, 540, 960);
    fill.addColorStop(0, '#174a5c');
    fill.addColorStop(1, '#0a1c2a');
    g.fillStyle = fill;
    g.fillRect(0, 0, 540, 960);
    g.lineWidth = 16;
    g.strokeStyle = 'rgba(255,194,31,.10)';
    for (let i = -10; i < 16; i++) {
      g.beginPath();
      g.moveTo(i * 64, 0);
      g.lineTo(i * 64 + 420, 960);
      g.stroke();
    }
    g.lineWidth = 9;
    g.strokeStyle = '#ffd36a';
    g.beginPath();
    g.roundRect(4, 4, 532, 952, 23);
    g.stroke();
    if (logo) {
      const w = 340;
      const h = (w * logo.height) / logo.width;
      g.translate(270, 480);
      g.scale(-1, 1);
      g.drawImage(logo, -w / 2, -h / 2, w, h);
    }
    t.refresh();
  }

  /** The side under the finger goes down. */
  private lean(p: Phaser.Input.Pointer, cy: number, w: number, h: number): void {
    const k = (v: number): number => Phaser.Math.Clamp(v, -1, 1) * TILT;
    this.want = { x: k(((p.worldY - cy) / h) * 2), y: k(((p.worldX - WIDTH / 2) / w) * 2) };
  }

  private buttons(foot: number): void {
    const share = makeThemeButton(this, WIDTH / 2, foot - 80, 300, 50, 'SHARE YOUR TITLE', () => void this.share(), 'primary', 20);
    const next = makeThemeButton(this, WIDTH / 2, foot - 24, 300, 38, 'CONTINUE', () => this.close(), 'secondary', 16);
    // the sign of the phone's share sheet, by the words
    const x = WIDTH / 2 - share.text.displayWidth / 2 - 14;
    share.text.x += 12;
    const g = this.add.graphics({ x, y: foot - 79 });
    g.lineStyle(2.4, TC.white, 1).lineBetween(-4, 0, 6, -6).lineBetween(-4, 0, 6, 6);
    g.fillStyle(TC.white, 1).fillCircle(-5, 0, 3.6).fillCircle(6, -6.5, 3.6).fillCircle(6, 6.5, 3.6);
    const parts = [...share.parts, ...next.parts, g] as Phaser.GameObjects.Text[];
    share.bg.on('pointerdown', () => {
      rhythm([[0, 'medium']]);
      this.tweens.add({ targets: g, y: '+=3', duration: 45, yoyo: true });
    });
    for (const o of parts) o.setDepth(30).setAlpha(0);
    this.tweens.add({ targets: parts, alpha: 1, delay: this.calm ? 0 : 620, duration: 240 });
  }

  private async share(): Promise<void> {
    if (this.busy || this.closing) return;
    this.busy = true;
    const { division, city } = this.info;
    const name = T(divisionById(division)?.name ?? division);
    const blob = await this.file;
    const r = blob ? await shareImage(blob, fileNameOf(name, city), T('I won the {0} in {1}! PorTres: Padel Career, free on Android and iPhone: {2}', name, T(city), SITE)) : 'failed';
    this.busy = false;
    if (!this.sys.isActive()) return;
    if (r === 'saved') this.say('PICTURE SAVED');
    if (r === 'failed') this.say('COULD NOT SHARE THE PICTURE');
  }

  private say(text: string): void {
    const t = themeText(this, WIDTH / 2, (this.plane?.y ?? 300) + 190, text, { size: 16, font: 'display', color: TC.gold }).setDepth(40).setStroke('#07151f', 6);
    this.tweens.add({ targets: t, alpha: 0, delay: 1700, duration: 400, onComplete: () => t.destroy() });
  }

  private close(): void {
    if (this.closing) return;
    this.closing = true;
    sfx('select');
    if (this.plane && this.gloss && !this.calm) this.tweens.add({ targets: [this.plane, this.gloss, this.back], y: '-=640', duration: 260, ease: 'Cubic.easeIn' });
    this.cameras.main.fadeOut(240, 5, 14, 24);
    this.cameras.main.once(Phaser.Cameras.Scene2D.Events.FADE_OUT_COMPLETE, () => {
      const u = this.scene.get(this.under);
      this.scene.resume(this.under);
      this.scene.stop();
      u.events.emit('title-card-done');
    });
  }

  update(time: number, dt: number): void {
    if (!this.plane || !this.gloss || !this.back) return;
    const e = 1 - Math.exp(-dt * (this.held ? 0.016 : 0.007));
    const sway = this.held || this.calm ? 0 : SWAY;
    this.turn.x += (this.want.x + Math.sin(time / 1300) * sway * 0.6 - this.turn.x) * e;
    this.turn.y += (this.want.y + Math.sin(time / 1700) * sway - this.turn.y) * e;
    const y = this.turn.y + this.spin.y;
    for (const p of [this.plane, this.gloss, this.back]) p.modelRotation.set(this.turn.x, y, 0);
    const front = Math.cos(y) > 0;
    this.plane.setVisible(front);
    this.gloss.setVisible(front);
    this.back.setVisible(!front);
    this.gloss.setAlpha(Math.min(0.6, Math.abs(this.turn.y) * 1.3 + this.spin.shine * 0.55));
  }
}
