import { coverSize, menuFrame } from '../screen';
import Phaser from 'phaser';
import { HEIGHT, WIDTH } from '../config';
import { applyHd } from '../hd';
import { impactSound } from '../audio';
import { playCue } from '../celebrationAudio';
import { introVideoWithin } from '../introVideo';

/** Width of the intro logo on the 360 px screen; the layer PNGs share one frame (900 px wide). */
const LOGO_W = 300;
const NAVY = 0x0a0f2e;

/** The logo over the video: the same frame and place as in the rendered preview (86 % of the width, top at 19 % of the height). */
const V_LOGO_W = (WIDTH * 0.86 * 900) / 886;
const V_LOGO_Y = HEIGHT * 0.19 + ((615 * V_LOGO_W) / 900) / 2;
/** On a taller phone the video is enlarged round the middle of the screen: the same point of it lies there. */
const inVideo = (y: number, h: number): number => HEIGHT / 2 + ((y - HEIGHT / 2) * h) / HEIGHT;
/** Moments of the video (s): the ball hits the glass; the letters follow it. */
const T_IMPACT = 38 / 30;
/** How long the video may take to start before the classic intro takes over (ms). */
const START_WAIT = 1200;
/** Whatever happens, the intro never lasts longer than this (ms). */
const MAX_MS = 7000;

/**
 * The intro, played once per launch (BootScene starts it), a touch skips it, then StartScene.
 * Video version (v0.207, about 4 s): the rendered night court behind the glass (`intro_bg.mp4`, no logo, no sound); the ball smashes
 * the glass, and the logo builds itself from its layers in time with the video (TRES slams, POR drops, the burning ball flies in, the
 * shards pop, PADEL CAREER wipes in, a glint runs over it). The sounds are the game's own (glass, a boom).
 * Classic version (about 1.8 s), when the video cannot play: the fireball flies in, the glass cracks, the shards fly, TRES slides in,
 * the POR tag drops, the PADEL CAREER strip slides in.
 */
export class SplashScene extends Phaser.Scene {
  private leaving = false;
  private video: Phaser.GameObjects.Video | null = null;
  private cues: Array<{ t: number; run: () => void }> = [];
  private startedAt = 0;
  private videoAt = 0;
  private videoMoving = false;
  private videoFallback: (() => void) | null = null;

  constructor() {
    super('SplashScene');
  }

  create(): void {
    applyHd(this);
    this.leaving = false;
    this.video = null;
    this.cues = [];
    this.videoFallback = null;
    // the scene clock is not running yet in create(), so the guard uses the page clock
    this.startedAt = performance.now();
    this.add.rectangle(WIDTH / 2, HEIGHT / 2, WIDTH, menuFrame(this).h, 0x000000);
    this.input.once('pointerdown', () => this.leave());
    void introVideoWithin(START_WAIT).then((url) => {
      if (!this.scene.isActive() || this.leaving) return;
      if (url) this.playVideo(url);
      else this.classic();
    });
  }

  update(): void {
    if (this.leaving) return;
    if (performance.now() - this.startedAt > MAX_MS) {
      this.leave();
      return;
    }
    const v = this.video;
    if (!v) return;
    const t = v.getCurrentTime();
    if (!this.videoMoving) {
      if (t > 0.05) {
        this.videoMoving = true;
        v.setDisplaySize(...coverSize(menuFrame(this)));
      } else if (performance.now() - this.videoAt > START_WAIT) {
        this.videoFallback?.();
        return;
      }
    }
    while (this.cues.length > 0 && t >= this.cues[0].t) this.cues.shift()?.run();
  }

  // ---------- the video intro ----------

  private playVideo(url: string): void {
    const v = this.add.video(WIDTH / 2, HEIGHT / 2);
    this.video = v;
    let fallen = false;
    const fallback = (): void => {
      if (fallen || this.leaving) return;
      fallen = true;
      this.video = null;
      this.cues = [];
      v.destroy();
      this.classic();
    };
    v.on(Phaser.GameObjects.Events.VIDEO_CREATED, () => v.setDisplaySize(...coverSize(menuFrame(this))));
    v.on(Phaser.GameObjects.Events.VIDEO_ERROR, fallback);
    v.on(Phaser.GameObjects.Events.VIDEO_LOCKED, fallback);
    v.on(Phaser.GameObjects.Events.VIDEO_COMPLETE, () => this.time.delayedCall(250, () => this.leave()));
    // started = the video really moves (the play events differ between browsers); checked in update()
    this.videoAt = performance.now();
    this.videoMoving = false;
    this.videoFallback = fallback;
    v.loadURL(url, true);
    v.play(false);
    this.buildLogo();
  }

  private buildLogo(): void {
    const cx = WIDTH / 2, cy = inVideo(V_LOGO_Y, menuFrame(this).h);
    const s = V_LOGO_W / 900;
    const layer = (k: string): Phaser.GameObjects.Image => this.add.image(cx, cy, `logo_${k}`).setScale(s).setAlpha(0).setDepth(10);
    const word = layer('word');
    const tag = layer('tag');
    const por = layer('por');
    const flame = layer('flame');
    const ball = layer('ball');
    const shards = layer('shards');
    const at = (frame: number, run: () => void): void => void this.cues.push({ t: frame / 30, run });

    at(T_IMPACT * 30, () => impactSound('glass', 1));
    // TRES slams down from big, with the boom
    at(42, () => {
      playCue('firework', 2.2);
      word.setAlpha(0).setScale(s * 1.9);
      this.tweens.add({ targets: word, scale: s, duration: 300, ease: 'Back.easeOut', easeParams: [2.2] });
      this.tweens.add({ targets: word, alpha: 1, duration: 160 });
      this.cameras.main.shake(140, 0.006);
    });
    // POR drops in
    at(47, () => {
      por.setAlpha(0).setY(cy - 48);
      this.tweens.add({ targets: por, y: cy, duration: 300, ease: 'Back.easeOut', easeParams: [2.6] });
      this.tweens.add({ targets: por, alpha: 1, duration: 140 });
    });
    // the burning ball flies in from the top right
    at(51, () => {
      for (const o of [flame, ball]) {
        o.setAlpha(0).setPosition(cx + 175, cy - 80);
        this.tweens.add({ targets: o, x: cx, y: cy, duration: 300, ease: 'Quart.easeOut' });
        this.tweens.add({ targets: o, alpha: 1, duration: 120 });
      }
    });
    // the shards pop
    at(53, () => {
      shards.setAlpha(1).setScale(s * 0.05);
      this.tweens.add({ targets: shards, scale: s, duration: 300, ease: 'Back.easeOut', easeParams: [3] });
    });
    // PADEL CAREER wipes in from the left
    at(56, () => {
      const full = tag.width;
      tag.setCrop(0, 0, full * 0.05, tag.height).setAlpha(1);
      this.tweens.addCounter({
        from: 0.05,
        to: 0.72,
        duration: 300,
        ease: 'Cubic.easeOut',
        onUpdate: (tw) => tag.setCrop(0, 0, full * (tw.getValue() ?? 0.72), tag.height),
      });
    });
    // a glint runs over TRES, POR and the strip (WebGL only: it needs a bitmap mask)
    at(72, () => this.glint([word, por, tag], cx, cy));
  }

  private glint(targets: Phaser.GameObjects.Image[], cx: number, cy: number): void {
    if (this.game.renderer.type !== Phaser.WEBGL) return;
    const key = 'intro_glint';
    if (!this.textures.exists(key)) {
      const c = this.textures.createCanvas(key, 64, 256);
      if (!c) return;
      const ctx = c.getContext();
      const g = ctx.createLinearGradient(0, 0, 64, 0);
      g.addColorStop(0, 'rgba(255,255,255,0)');
      g.addColorStop(0.5, 'rgba(255,255,255,0.9)');
      g.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, 64, 256);
      c.refresh();
    }
    for (const t of targets) {
      const band = this.add.image(cx - V_LOGO_W * 0.7, cy, key).setDepth(11).setAngle(18).setBlendMode(Phaser.BlendModes.ADD).setAlpha(0.85);
      band.setMask(t.createBitmapMask());
      this.tweens.add({ targets: band, x: cx + V_LOGO_W * 0.7, duration: 600, ease: 'Sine.easeInOut', onComplete: () => band.destroy() });
    }
  }

  // ---------- the classic intro (no video) ----------

  private classic(): void {
    const cx = WIDTH / 2 - 8, cy = HEIGHT / 2 - 30;
    this.add.rectangle(cx, HEIGHT / 2, WIDTH + 40, menuFrame(this).h, NAVY);
    const layer = (k: string): Phaser.GameObjects.Image => {
      const img = this.add.image(cx, cy, `logo_${k}`);
      img.setScale(LOGO_W / img.width);
      return img;
    };
    const s = LOGO_W / 900;
    // the ball's centre inside the logo frame (900x615 px), for the cracks and the camera shake
    const ballAt = { x: cx + (730 - 450) * s, y: cy + (158 - 307) * s };
    const cracks = this.add.image(ballAt.x, ballAt.y, 'brand_cracks').setScale(0.2).setAlpha(0);
    const word = layer('word').setAlpha(0);
    const por = layer('por').setAlpha(0);
    const tag = layer('tag').setAlpha(0);
    const flame = layer('flame').setAlpha(0);
    const shards = layer('shards').setAlpha(0);
    const ball = layer('ball');
    const scale0 = ball.scale;

    // 1. the fireball comes in from the bottom left
    for (const o of [ball, flame]) { o.x -= 260; o.y += 420; }
    flame.setAlpha(1);
    this.tweens.add({ targets: [ball, flame], x: cx, y: cy, duration: 380, ease: 'Quad.easeIn' });
    // 2. impact: flash, cracks, shards, a small shake
    this.time.delayedCall(380, () => {
      impactSound('glass', 1);
      this.cameras.main.flash(120, 255, 255, 255);
      this.cameras.main.shake(160, 0.01);
      this.tweens.add({ targets: cracks, alpha: 0.55, scale: 0.36, duration: 160, ease: 'Quad.easeOut' });
      shards.setAlpha(1).setScale(scale0 * 0.7);
      this.tweens.add({ targets: shards, scale: scale0, duration: 260, ease: 'Back.easeOut' });
      this.tweens.add({ targets: ball, scale: { from: scale0 * 1.25, to: scale0 }, duration: 220, ease: 'Quad.easeOut' });
    });
    // 3. the letters
    this.time.delayedCall(480, () => {
      word.setAlpha(1).x -= 420;
      this.tweens.add({ targets: word, x: cx, duration: 300, ease: 'Back.easeOut' });
    });
    this.time.delayedCall(700, () => {
      por.setAlpha(1).y -= 220;
      this.tweens.add({ targets: por, y: cy, duration: 260, ease: 'Bounce.easeOut' });
    });
    this.time.delayedCall(900, () => {
      tag.setAlpha(1).x += 420;
      this.tweens.add({ targets: tag, x: cx, duration: 260, ease: 'Quad.easeOut' });
    });
    this.time.delayedCall(1900, () => this.leave());
  }

  private leave(): void {
    if (this.leaving) return;
    this.leaving = true;
    this.cameras.main.fadeOut(220, 10, 15, 46);
    this.cameras.main.once('camerafadeoutcomplete', () => this.scene.start('StartScene'));
  }
}
