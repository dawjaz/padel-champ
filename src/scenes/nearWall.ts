import type Phaser from 'phaser';
import { project } from '../art/camera';
import { ARENA_W, ARENA_X, ensureNearWallTexture } from '../art/hdTextures';
import { HD_SCALE } from '../config';
import { NEAR_WALL_LIT, NEAR_WALL_REST, nearWallFade, type ScreenBox } from '../view';

const COL = 8;
/** Over the players and the ball, under the effects and everything on the screen layer. */
const DEPTH = 5010;
/** The ball is at the near back wall from here on (m along the court; the wall is at 20). */
const LIT_FROM_Z = 17.8;

/**
 * The back wall on the player's own side, in front of the near players: a faint border of glass (to 3 m) and mesh (3 to 4 m). It is cut into
 * columns whose corners have their own alpha, so it fades smoothly around the players; it gets clearer while the ball is at the wall.
 */
export class NearWall {
  private cols: Array<{ img: Phaser.GameObjects.Image; x0: number; x1: number; top: number; bottom: number; last: string }> = [];
  private glow = NEAR_WALL_REST;

  constructor(scene: Phaser.Scene) {
    const { key, y, split } = ensureNearWallTexture(scene);
    const tex = scene.textures.get(key);
    const h = tex.getSourceImage().height / HD_SCALE;
    for (const [row, y0, y1] of [['mesh', 0, split], ['glass', split, h]] as const) {
      for (let x = 0; x < ARENA_W; x += COL) {
        const w = Math.min(COL, ARENA_W - x);
        const name = `${row}${x}`;
        if (!tex.has(name)) tex.add(name, 0, x * HD_SCALE, y0 * HD_SCALE, w * HD_SCALE, (y1 - y0) * HD_SCALE);
        const img = scene.add.image(ARENA_X + x, y + y0, key, name).setOrigin(0, 0).setDisplaySize(w, y1 - y0).setDepth(DEPTH);
        this.cols.push({ img, x0: ARENA_X + x, x1: ARENA_X + x + w, top: y + y0, bottom: y + y1, last: '' });
      }
    }
  }

  /** Every frame. `ballZ`: where the ball is along the court, null when there is none in play. */
  step(dt: number, near: ReadonlyArray<{ x: number; z: number }>, ballZ: number | null): void {
    const target = ballZ !== null && ballZ > LIT_FROM_Z ? NEAR_WALL_LIT : NEAR_WALL_REST;
    this.glow += (target - this.glow) * (1 - Math.exp(-dt * (target > this.glow ? 0.02 : 0.004)));
    const boxes: ScreenBox[] = near.map((p) => {
      const f = project(p.x, p.z);
      return { x: f.x, half: f.scale * 0.62, top: f.y - f.scale * 2.1, bottom: f.y };
    });
    for (const c of this.cols) {
      const a = this.glow * nearWallFade(c.x0, c.top, c.bottom, boxes);
      const b = this.glow * nearWallFade(c.x1, c.top, c.bottom, boxes);
      const key = `${a.toFixed(2)}|${b.toFixed(2)}`;
      if (key === c.last) continue;
      c.last = key;
      c.img.setAlpha(a, b, a, b);
    }
  }
}
