import type Phaser from 'phaser';
import type { FlightEvent } from '../art/ballPath';

/** What a hit, a bounce and a flying ball look like: the same in a match and in the Training Camp. */

/** A flash where the racket meets the ball (`power` 0..1: a strong hit adds a gold ring and sparks). */
export function hitFlashFx(scene: Phaser.Scene, x: number, y: number, r: number, power: number, depth: number): void {
  const flash = scene.add.circle(x, y, r, 0xffffff, 0.9).setDepth(depth);
  scene.tweens.add({ targets: flash, scale: 2.2 + power * 1.5, alpha: 0, duration: 140 + 120 * power, ease: 'Quad.easeOut', onComplete: () => flash.destroy() });
  if (power < 0.6) return;
  const ring = scene.add.circle(x, y, r, 0xffffff, 0).setStrokeStyle(2, 0xffe066, 1).setDepth(depth);
  scene.tweens.add({ targets: ring, scale: 4 + power * 2, alpha: 0, duration: 300, ease: 'Quad.easeOut', onComplete: () => ring.destroy() });
  for (let i = 0; i < 5; i++) {
    const ang = (i / 5) * Math.PI * 2 + Math.random() * 0.6;
    const spark = scene.add.rectangle(x, y, r * 1.6, 1.6, 0xfff3b0, 1).setRotation(ang).setDepth(depth);
    scene.tweens.add({ targets: spark, x: x + Math.cos(ang) * r * 5, y: y + Math.sin(ang) * r * 5, alpha: 0, duration: 220, ease: 'Quad.easeOut', onComplete: () => spark.destroy() });
  }
}

/** Dust where the ball bounces, a flash where it hits the glass, the fence or the net. */
export function impactPicture(scene: Phaser.Scene, kind: FlightEvent['kind'], p: { x: number; y: number; scale: number }): void {
  if (kind === 'bounce') {
    const puff = scene.add.ellipse(p.x, p.y, Math.max(4, p.scale * 0.22), Math.max(2, p.scale * 0.09), 0xffffff, 0.55).setDepth(p.y);
    scene.tweens.add({ targets: puff, scaleX: 3.4, scaleY: 2, alpha: 0, duration: 340, ease: 'Quad.easeOut', onComplete: () => puff.destroy() });
  } else if (kind === 'glass' || kind === 'mesh') {
    const color = kind === 'glass' ? 0xcfeaff : 0xdde3f0;
    const flash = scene.add.ellipse(p.x, p.y, Math.max(4, p.scale * 0.2), Math.max(8, p.scale * 0.8), color, 0.85).setDepth(4000);
    scene.tweens.add({ targets: flash, scaleX: 2.6, scaleY: 1.3, alpha: 0, duration: 280, onComplete: () => flash.destroy() });
  } else if (kind === 'net') {
    const flash = scene.add.circle(p.x, p.y, Math.max(3, p.scale * 0.15), 0xffffff, 0.8).setDepth(4000);
    scene.tweens.add({ targets: flash, scale: 3, alpha: 0, duration: 260, onComplete: () => flash.destroy() });
  }
}

/** The ribbon behind a flying ball; `d`: the ball's size on the screen at that point. */
export function drawRibbon(g: Phaser.GameObjects.Graphics, trail: ReadonlyArray<{ x: number; y: number; d: number }>): void {
  g.clear();
  const n = trail.length;
  for (let i = 1; i < n; i++) {
    const u = i / n;
    const a = trail[i - 1], c = trail[i];
    if (Math.hypot(a.x - c.x, a.y - c.y) > 110) continue;
    g.lineStyle(c.d * (0.25 + 0.85 * u), 0xffa53d, 0.42 * u * u).lineBetween(a.x, a.y, c.x, c.y);
    g.lineStyle(c.d * 0.4 * u, 0xf6ffb0, 0.7 * u * u).lineBetween(a.x, a.y, c.x, c.y);
  }
}
