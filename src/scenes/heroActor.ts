import Phaser from 'phaser';
import { drawHuman, racketAt } from '../art/human/draw';
import { Motion } from '../art/human/motion';
import type { Clip } from '../art/human/clips';
import { lookOf } from '../art/toon/character';
import { drawOps, VIEW } from '../art/toon/ops';
import type { Appearance } from '../game/types';

let serial = 0;
/** The hero big on a menu screen: the skeleton of art/human, drawn into a picture of his own. Soles at (x, y), `height` px from sole to crown. */
export class HeroActor {
  readonly sprite: Phaser.GameObjects.Image;
  readonly motion: Motion;
  /** Which way he is turned (0: to you); `turnTo` is where he is turning. */
  yaw = 0;
  turnTo = 0;
  lift = 0;
  private gone = false;
  private canvas: Phaser.Textures.CanvasTexture;
  private key = `hero:${serial++}`;
  constructor(private scene: Phaser.Scene, public appearance: Appearance, public x: number, public y: number, private height: number, depth = 10, private unit = 1.6) {
    this.motion = new Motion(appearance.gender === 'female');
    this.canvas = scene.textures.createCanvas(this.key, Math.round(VIEW.w * unit), Math.round(VIEW.h * unit))!;
    this.sprite = scene.add.image(x, y, this.key).setDepth(depth).setOrigin((100 - VIEW.x) / VIEW.w, (334 - VIEW.y) / VIEW.h).setScale(height / 330 / unit);
    this.draw();
  }
  /** Nearer or further away: `height` px from sole to crown, as in the constructor. */
  setHeight(h: number): void { this.height = h; this.sprite.setScale(h / 330 / this.unit); }
  play(c: Clip): this { this.motion.play(c); return this; }
  update(dtMs: number): void {
    if (this.gone) return; // the screen can still get one tick after it was closed
    this.yaw += (this.turnTo - this.yaw) * (1 - Math.exp(-dtMs * 0.009));
    this.motion.update(dtMs / 1000);
    // his picture is painted and sent to the graphics chip: on a phone that cannot keep up he is drawn every second or third frame
    this.pace += (dtMs - this.pace) * 0.05;
    this.waited++;
    if (this.waited >= (this.pace > 26 ? 3 : this.pace > 19 ? 2 : 1)) {
      this.waited = 0;
      this.draw();
    }
    this.sprite.setPosition(this.x, this.y - this.lift);
  }
  /** The usual length of a frame (ms) and the frames since his last picture. */
  private pace = 16;
  private waited = 0;
  /** A point of the picture (figure units) on the screen. */
  at(p: [number, number]): { x: number; y: number } { const k = this.height / 330; return { x: this.x + (p[0] - 100) * k, y: this.y - this.lift + (p[1] - 334) * k }; }
  get racketFace(): { x: number; y: number } { return this.at(racketAt(this.motion.joints, this.yaw).face); }
  private draw(): void {
    const c = this.canvas.getContext(), u = this.unit, m = this.motion;
    c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, this.canvas.width, this.canvas.height); c.setTransform(u, 0, 0, u, -VIEW.x * u, -VIEW.y * u);
    drawOps(c, drawHuman(lookOf(this.appearance), m.joints, { yaw: this.yaw, mood: m.mood, blink: m.blink, gaze: m.gaze }));
    this.canvas.refresh();
  }
  destroy(): void { this.gone = true; if (this.sprite.active) this.sprite.destroy(); if (this.scene.textures.exists(this.key)) this.scene.textures.remove(this.key); }
}
