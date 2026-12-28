import { coverSize, menuFrame } from '../screen';
import Phaser from 'phaser';
import { T } from '../i18n';
import { GAME_SUBTITLE, GAME_TITLE, versionLabel, HEIGHT, WIDTH } from '../config';
import { applyHd } from '../hd';
import { heroLook } from '../career/profile';
import { getSave } from '../save';
import { buildToon } from '../art/human/figure';
import { FIG } from '../art/toon/character';
import { renderOpsCanvas, VIEW } from '../art/toon/ops';
import { sfx } from '../audio';
import { SPORT, themeText, TC } from '../theme';
import { assetUrl, START_VIDEO } from '../assets';
import { videoWithin } from '../introVideo';

/** Pixels per character unit of the big hero on this screen. */
const UNIT = 1.6;

/**
 * The start screen ("tap to play"): the finals arena from Blender (a seamless video loop: a full house with phone lights, sweeping
 * spot beams, LED boards), the logo, the hero in the smash pose, a pulsing TAP TO PLAY.
 * Shown once per launch, after the intro; a touch opens the main menu (TitleScene). Without the video the loop's first frame stays.
 */
export class StartScene extends Phaser.Scene {
  private video: Phaser.GameObjects.Video | null = null;

  constructor() {
    super('StartScene');
  }

  create(): void {
    applyHd(this);
    const bg = this.add.image(WIDTH / 2, HEIGHT / 2, 'start_bg').setDepth(-2);
    bg.setDisplaySize(...coverSize(menuFrame(this)));
    this.video = null;
    void videoWithin(assetUrl(START_VIDEO), 4000).then((url) => {
      if (url && this.scene.isActive()) this.playLoop(url);
    });

    // The hero (the player's own look and gear) in the smash pose, big, standing on the court.
    const look = heroLook(getSave().profile);
    const key = `start-hero:${JSON.stringify(look)}`;
    if (!this.textures.exists(key)) this.textures.addCanvas(key, renderOpsCanvas(buildToon(look, 'front', 'smashHit', true), UNIT));
    const f = menuFrame(this);
    /** On a taller phone the hero and the call stand lower and he is bigger, the logo higher. */
    const low = (f.safeBottom - HEIGHT) * 0.75;
    const height = 300 + (f.h - HEIGHT) * 0.3;
    const k = height / (FIG.feet - FIG.top);
    const hero = this.add.image(WIDTH / 2 - 10, 624 + low, key);
    hero.setOrigin((FIG.cx - VIEW.x) / VIEW.w, (FIG.feet + 2 - VIEW.y) / VIEW.h);
    hero.setDisplaySize(VIEW.w * k, VIEW.h * k);
    this.tweens.add({ targets: hero, y: hero.y - 4, duration: 900, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });

    const logo = this.add.image(WIDTH / 2 - 6, 124 + f.safeTop * 0.6, 'logo_all');
    logo.setScale(300 / logo.width);
    this.tweens.add({ targets: logo, scale: logo.scale * 1.03, duration: 1100, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });

    this.add.rectangle(WIDTH / 2, 576 + low, WIDTH, 42, 0x0a0f2e, 0.72);
    const tap = this.add.text(WIDTH / 2, 576 + low, T('TAP TO PLAY'), { fontFamily: SPORT, fontSize: '26px', fontStyle: 'italic', color: '#ffffff', resolution: 2 })
      .setOrigin(0.5).setPadding(8, 4, 14, 4).setShadow(3, 3, '#e8261c', 0, true, true).setLetterSpacing(2);
    this.tweens.add({ targets: tap, alpha: 0.35, duration: 620, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
    themeText(this, WIDTH / 2, f.safeBottom - 8, `${GAME_TITLE}: ${GAME_SUBTITLE}  ${versionLabel()}`, { size: 8, color: TC.white, weight: '600' }).setAlpha(0.6);

    this.cameras.main.fadeIn(220, 10, 15, 46);
    this.input.once('pointerdown', () => {
      sfx('select');
      this.cameras.main.fadeOut(200, 5, 10, 20);
      this.cameras.main.once('camerafadeoutcomplete', () => this.scene.start('TitleScene'));
    });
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

  update(): void {
    const v = this.video;
    if (v && v.alpha < 1 && v.getCurrentTime() > 0.05) {
      v.setDisplaySize(...coverSize(menuFrame(this)));
      v.setAlpha(1);
    }
  }
}
