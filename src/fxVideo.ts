// Rendered effect videos (Blender, tools/blender/portres_packs.py, public/assets/packs/): the pack opening clips and the reveal
// bursts. They are fetched at boot (introVideo.ts, outside the Phaser loader) and played only when already there; without them the
// scenes keep their drawn effects.
import Phaser from 'phaser';
import { HEIGHT, WIDTH } from './config';
import { assetUrl } from './assets';
import { prefetchVideo, readyVideo } from './introVideo';

export type BurstName = 'rare' | 'epic' | 'legendary' | 'levelup';
const BURSTS: BurstName[] = ['rare', 'epic', 'legendary', 'levelup'];
const PACKS = ['gear', 'premium'];

export const packClipUrl = (pack: string): string => assetUrl(`packs/pack_${pack}.mp4`);
const burstUrl = (b: BurstName): string => assetUrl(`packs/burst_${b}.mp4`);

/** BootScene: fetch the pack clips and the bursts in the background (~1.6 MB). */
export function prefetchFxVideos(): void {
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
  const scrim = scene.add.rectangle(WIDTH / 2, HEIGHT / 2, WIDTH, HEIGHT, 0x02040c, 1).setDepth(40).setAlpha(0);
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
