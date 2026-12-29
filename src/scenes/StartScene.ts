import { coverSize, menuFrame, wantsLessMotion } from '../screen';
import { Arena, makeShow, startVariant, type Show } from './startShow';
import Phaser from 'phaser';
import { T } from '../i18n';
import { GAME_SUBTITLE, GAME_TITLE, versionLabel, HEIGHT, WIDTH } from '../config';
import { applyHd } from '../hd';
import { sfx } from '../audio';
import { SPORT, themeText, TC } from '../theme';
import { assetUrl, START_VIDEO } from '../assets';
import { videoWithin } from '../introVideo';


/**
 * The start screen ("tap to play"): the finals arena from Blender (a seamless video loop: a full house with phone lights, sweeping
 * spot beams, LED boards), the logo, the hero in the smash pose, a pulsing TAP TO PLAY.
 * Shown once per launch, after the intro; a touch opens the main menu (TitleScene). Without the video the loop's first frame stays.
 */
export class StartScene extends Phaser.Scene {
  private show: Show | null = null;
  private arena!: Arena;
  private left = false;
  private bg!: Phaser.GameObjects.Image;
  private video: Phaser.GameObjects.Video | null = null;

  constructor() {
    super('StartScene');
  }

  create(): void {
    applyHd(this);
    const bg = this.add.image(WIDTH / 2, HEIGHT / 2, 'start_bg').setDepth(-2);
    this.bg = bg;
    bg.setDisplaySize(...coverSize(menuFrame(this)));
    this.video = null;
    void videoWithin(assetUrl(START_VIDEO), 4000).then((url) => {
      if (url && this.scene.isActive()) this.playLoop(url);
    });

    const f = menuFrame(this);
    this.arena = new Arena(coverSize(f)[1] / HEIGHT);
    const logo = this.add.image(WIDTH / 2 - 6, 124 + f.safeTop * 0.6, 'logo_all');
    logo.setScale(300 / logo.width);
    this.tweens.add({ targets: logo, scale: logo.scale * 1.03, duration: 1100, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });

    logo.setDepth(40);
    const tapY = f.safeBottom - 32;
    const tap = this.add.text(WIDTH / 2, tapY, T('TAP TO PLAY'), { fontFamily: SPORT, fontSize: '28px', fontStyle: 'italic', color: '#ffffff', resolution: 2 })
      .setOrigin(0.5).setPadding(8, 4, 14, 4).setShadow(3, 3, '#e8261c', 0, true, true).setStroke('#07151f', 7).setLetterSpacing(2).setDepth(41);
    this.tweens.add({ targets: tap, alpha: 0.45, duration: 620, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
    themeText(this, WIDTH / 2, f.safeBottom - 7, `${GAME_TITLE}: ${GAME_SUBTITLE}  ${versionLabel()}`, { size: 8, color: TC.white, weight: '600' }).setAlpha(0.6).setDepth(41);

    this.left = false;
    this.show = makeShow(startVariant.now, {
      scene: this, logo, arena: this.arena, frame: f, calm: wantsLessMotion(),
      hush: () => {
        sfx('select');
        this.tweens.killTweensOf(tap);
        this.tweens.add({ targets: tap, alpha: 0, scale: 1.25, duration: 200, ease: 'Quad.easeOut' });
      },
      leave: (ms) => {
        if (this.left) return;
        this.left = true;
        this.cameras.main.fadeOut(ms, 5, 10, 20);
        this.cameras.main.once('camerafadeoutcomplete', () => this.scene.start('TitleScene'));
      },
    });
    this.cameras.main.fadeIn(220, 10, 15, 46);
    this.time.delayedCall(180, () => this.input.on('pointerdown', () => this.show?.tap()));
  }

  /** The arena loop over the still (its first frame); shown once it really moves, so a stalled video never blanks the screen. */
  private playLoop(url: string): void {
    const v = this.add.video(WIDTH / 2, HEIGHT / 2).setDepth(-1).setAlpha(0);
    this.video = v;
    const drop = (): void => {
      if (this.video !== v) return;
      this.video = null;
      v.destroy();
    };
    v.on(Phaser.GameObjects.Events.VIDEO_CREATED, () => v.setDisplaySize(...coverSize(menuFrame(this))));
    v.on(Phaser.GameObjects.Events.VIDEO_ERROR, drop);
    v.on(Phaser.GameObjects.Events.VIDEO_LOCKED, drop);
    v.loadURL(url, true);
    v.play(true);
  }

  update(_t: number, dt: number): void {
    const v = this.video;
    if (v && v.alpha === 1) this.arena.phase = (v.getCurrentTime() / 6) % 1;
    this.show?.update(Math.min(50, dt));
    // when the eye goes forward, the hall grows a little (it is far away)
    const near = 1 + this.arena.walk * 0.09 + this.arena.near;
    for (const o of [this.bg, v]) if (o) { const [w, h] = coverSize(menuFrame(this)); o.setDisplaySize(w * near, h * near).setY(HEIGHT / 2 - 37 * (near - 1)); }
    if (v && v.alpha < 1 && v.getCurrentTime() > 0.05) {
      v.setDisplaySize(...coverSize(menuFrame(this)));
      v.setAlpha(1);
    }
  }
}
