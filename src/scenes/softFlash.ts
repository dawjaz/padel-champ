import type Phaser from 'phaser';
import { WIDTH } from '../config';

/** A breath of light over the court. Never the camera's own flash: that one covers the whole picture, and with it the ball at its best moment. */
export function softFlash(scene: Phaser.Scene, color: number, strength = 0.2, ms = 260): void {
  const r = scene.add.rectangle(WIDTH / 2, 400, WIDTH * 3, 2400, color, 1).setAlpha(strength).setDepth(8900);
  scene.tweens.add({ targets: r, alpha: 0, duration: ms, ease: 'Quad.easeOut', onComplete: () => r.destroy() });
}
