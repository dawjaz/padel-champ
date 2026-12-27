// Rendered effect videos (Blender, tools/blender/portres_packs.py, public/assets/packs/): the pack opening clips and the reveal
// bursts. They are fetched at boot (introVideo.ts, outside the Phaser loader) and played only when already there; without them the
// scenes keep their drawn effects.
import { coverSize, menuFrame } from './screen';
import Phaser from 'phaser';
import { HD_SCALE, HEIGHT, WIDTH } from './config';
import { assetUrl } from './assets';
import { prefetchVideo, readyVideo } from './introVideo';
import { SPORT } from './theme';

import { T } from './i18n';
import { loadCelebrationAudio, playCue } from './celebrationAudio';

export type BurstName = 'rare' | 'epic' | 'legendary' | 'levelup' | 'gamewon' | 'gamelost' | 'versus' | 'matchwon';
const BURSTS: BurstName[] = ['rare', 'epic', 'legendary', 'levelup', 'gamewon', 'gamelost', 'versus', 'matchwon'];
const PACKS = ['gear', 'premium'];

export const packClipUrl = (pack: string): string => assetUrl(`packs/pack_${pack}.mp4`);
const burstUrl = (b: BurstName): string => assetUrl(`packs/burst_${b}.mp4`);

/** BootScene: fetch the pack clips and the bursts in the background (~1.6 MB). */
const seasonClipUrl = (): string => assetUrl('season/season_start.mp4');

export function prefetchFxVideos(): void {
  void prefetchVideo(seasonClipUrl());
  for (const p of PACKS) void prefetchVideo(packClipUrl(p));
  for (const b of BURSTS) void prefetchVideo(burstUrl(b));
}

/** The pack's opening clip if it is ready (blob URL), else null. */
export const packClip = (pack: string): string | null => readyVideo(packClipUrl(pack));

/**
 * A burst over the screen: the screen dims for a moment and the burst (rendered on black) is laid over it with additive blending,
 * centred on (x, y), `size` px square. The objects in `above` stay bright above the dimming (raised to depth 42). Returns false
 * when the burst video is not there (the caller then draws its own).
 */
export function playBurst(scene: Phaser.Scene, name: BurstName, x: number, y: number, size: number, above: Phaser.GameObjects.GameObject[] = []): boolean {
  const url = readyVideo(burstUrl(name));
  if (!url) return false;
  const scrim = scene.add.rectangle(WIDTH / 2, HEIGHT / 2, WIDTH, menuFrame(scene).h, 0x02040c, 1).setDepth(40).setAlpha(0);
  scene.tweens.add({ targets: scrim, alpha: name === 'rare' ? 0.45 : 0.62, duration: 110 });
  for (const o of above) (o as Phaser.GameObjects.GameObject & { setDepth: (d: number) => unknown }).setDepth(42);
  const v = scene.add.video(x, y).setDepth(41).setBlendMode(Phaser.BlendModes.ADD);
  // crush the dark grey glow of the render to black (levels: black point 0.22), then fade the square's edges, so only the light
  // itself is added and nothing outlines the square (WebGL only)
  const k = 1 / (1 - 0.22), o = -0.22 * k * 255;
  v.preFX?.addColorMatrix().set([k, 0, 0, 0, o, 0, k, 0, 0, o, 0, 0, k, 0, o, 0, 0, 0, 1, 0]);
  v.preFX?.addVignette(0.5, 0.5, 0.5, 1.0);
  v.on(Phaser.GameObjects.Events.VIDEO_CREATED, () => v.setDisplaySize(size, size));
  const end = (): void => {
    scene.tweens.add({ targets: [scrim, v], alpha: 0, duration: 260, onComplete: () => { scrim.destroy(); v.destroy(); } });
  };
  v.once(Phaser.GameObjects.Events.VIDEO_COMPLETE, end);
  v.once(Phaser.GameObjects.Events.VIDEO_ERROR, end);
  // never leave the screen dimmed
  scene.time.delayedCall(1700, () => { if (scrim.active) end(); });
  v.loadURL(url, true);
  v.play(false);
  return true;
}

/**
 * A burst inside a cutscene: no dimming (the cutscene has its own backdrop), the light added at `depth` (behind the players).
 * Returns the video (null when the clip is not there), so the caller can start its sound when the light really starts.
 */
export function playCutBurst(scene: Phaser.Scene, name: BurstName, x: number, y: number, size: number, depth: number): Phaser.GameObjects.Video | null {
  const url = readyVideo(burstUrl(name));
  if (!url) return null;
  const v = scene.add.video(x, y).setDepth(depth).setBlendMode(Phaser.BlendModes.ADD);
  const k = 1 / (1 - 0.22), o = -0.22 * k * 255;
  v.preFX?.addColorMatrix().set([k, 0, 0, 0, o, 0, k, 0, 0, o, 0, 0, k, 0, o, 0, 0, 0, 1, 0]);
  v.preFX?.addVignette(0.5, 0.5, 0.5, 1.0);
  v.on(Phaser.GameObjects.Events.VIDEO_CREATED, () => v.setDisplaySize(size, size));
  const end = (): void => void scene.tweens.add({ targets: v, alpha: 0, duration: 240, onComplete: () => v.destroy() });
  v.once(Phaser.GameObjects.Events.VIDEO_COMPLETE, end);
  v.once(Phaser.GameObjects.Events.VIDEO_ERROR, end);
  v.loadURL(url, true);
  v.play(false);
  return v;
}

/**
 * The season's start: the rendered globe (the calendar's cities light up one by one, 6 s), then "SEASON N" and "N CITIES · ONE
 * CHAMPION" in the broadcast type, with the house sounds (the build-up, then the fanfare and a boom with the title). A tap skips.
 * Returns false (and does nothing) when the clip is not there; `done` runs when it is over.
 */
export function playSeasonIntro(scene: Phaser.Scene, season: number, cities: number, done: () => void): boolean {
  const url = readyVideo(seasonClipUrl());
  if (!url) return false;
  void loadCelebrationAudio();
  const cover = scene.add.rectangle(WIDTH / 2, HEIGHT / 2, WIDTH, menuFrame(scene).h, 0x000000, 1).setDepth(1000);
  const v = scene.add.video(WIDTH / 2, HEIGHT / 2).setDepth(1001);
  v.on(Phaser.GameObjects.Events.VIDEO_CREATED, () => v.setDisplaySize(...coverSize(menuFrame(scene))));
  const parts: Phaser.GameObjects.GameObject[] = [cover, v];
  let over = false;
  let titled = false;
  let music = false;
  const finish = (): void => {
    if (over) return;
    over = true;
    scene.events.off(Phaser.Scenes.Events.UPDATE, tick);
    zone.destroy();
    scene.tweens.add({ targets: parts, alpha: 0, duration: 380, onComplete: () => { for (const o of parts) o.destroy(); done(); } });
  };
  const title = (): void => {
    const scrim = scene.add.graphics().setDepth(1002).setAlpha(0);
    scrim.fillGradientStyle(0, 0, 0, 0, 0, 0, 0.6, 0.6).fillRect(0, HEIGHT * 0.62, WIDTH, menuFrame(scene).bottom - HEIGHT * 0.62);
    scene.tweens.add({ targets: scrim, alpha: 1, duration: 300 });
    const t = scene.add.text(WIDTH / 2, HEIGHT * 0.8, T('SEASON {0}', season), { fontFamily: SPORT, fontStyle: 'italic', fontSize: '50px', color: '#f5c542', resolution: HD_SCALE, padding: { x: 10, y: 4 } })
      .setOrigin(0.5).setDepth(1003).setShadow(0, 3, '#000000', 10, false, true);
    const grd = t.context.createLinearGradient(0, 0, 0, t.height);
    grd.addColorStop(0, '#fff1bf');
    grd.addColorStop(0.48, '#f5c542');
    grd.addColorStop(0.54, '#ffe79a');
    grd.addColorStop(1, '#a8740c');
    t.setFill(grd).setAlpha(0).setScale(1.15);
    scene.tweens.add({ targets: t, alpha: 1, scale: 1, duration: 420, ease: 'Cubic.easeOut' });
    const rule = scene.add.rectangle(WIDTH / 2, HEIGHT * 0.8 + 30, 200, 2, 0xf5c542).setDepth(1003).setScale(0, 1);
    scene.tweens.add({ targets: rule, scaleX: 1, delay: 200, duration: 450, ease: 'Cubic.easeOut' });
    const sub = scene.add.text(WIDTH / 2, HEIGHT * 0.8 + 48, T('{0} CITIES  ·  ONE CHAMPION', cities), { fontFamily: SPORT, fontSize: '13px', color: '#ffffff', resolution: HD_SCALE })
      .setOrigin(0.5).setDepth(1003).setAlpha(0);
    sub.setLetterSpacing(4);
    scene.tweens.add({ targets: sub, alpha: 0.95, delay: 380, duration: 380 });
    parts.push(scrim, t, rule, sub);
  };
  const tick = (): void => {
    const time = v.getCurrentTime();
    if (!music && time > 0.05) {
      music = true;
      playCue('cup_rise', 0.75);
    }
    if (!titled && time >= 4.1) {
      titled = true;
      playCue('title_tour');
      playCue('firework', 1.4);
      title();
    }
  };
  scene.events.on(Phaser.Scenes.Events.UPDATE, tick);
  v.once(Phaser.GameObjects.Events.VIDEO_COMPLETE, () => scene.time.delayedCall(700, finish));
  v.once(Phaser.GameObjects.Events.VIDEO_ERROR, finish);
  v.once(Phaser.GameObjects.Events.VIDEO_LOCKED, finish);
  scene.time.delayedCall(9000, finish);
  const zone = scene.add.zone(0, menuFrame(scene).top, WIDTH, menuFrame(scene).h).setOrigin(0, 0).setDepth(1004).setInteractive();
  zone.once('pointerdown', finish);
  v.loadURL(url, true);
  v.play(false);
  return true;
}
