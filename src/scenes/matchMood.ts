import type Phaser from 'phaser';
import { hallMurmur, hallOff, heartbeatSound } from '../audio';
import { HD_SCALE, WIDTH } from '../config';
import { rhythm } from '../haptics';

const VEIL_KEY = 'match:veil';
/** Milliseconds between two beats of the heart: while the point is waited for or played, and while the ring closes. */
const BEAT_MS = 980;
const BEAT_RING_MS = 620;

export interface MoodNow {
  /** A big point is being played (see game/bigPoint.ts). */
  big: boolean;
  /** The timing ring is closing. */
  ring: boolean;
  /** The player has a choice to make: only then the heart is felt in the hand as well. */
  waiting: boolean;
  /** Shots of the rally so far (0: no ball in play). */
  hits: number;
  replay: boolean;
}

/**
 * The hall around the match: its murmur grows with the rally and falls silent for the ring; on a big point the light closes in on the
 * court and a heart beats. Only the edges get dark, the court and the ball stay readable.
 */
export class MatchMood {
  private veil: Phaser.GameObjects.Image;
  private dark = 0;
  private beat = 0;
  /** The hall's excitement after a point or a great hit; it calms down by itself. */
  private lift = 0;

  constructor(private scene: Phaser.Scene, private h: number) {
    if (!scene.textures.exists(VEIL_KEY)) {
      const t = scene.textures.createCanvas(VEIL_KEY, 180, 400)!;
      const g = t.getContext();
      const r = g.createRadialGradient(0, 0, 0.42, 0, 0, 1);
      r.addColorStop(0, 'rgba(4,8,20,0)');
      r.addColorStop(0.55, 'rgba(4,8,20,.42)');
      r.addColorStop(1, 'rgba(2,4,12,.93)');
      g.setTransform(112, 0, 0, 236, 90, 214);
      g.fillStyle = r;
      g.fillRect(-4, -4, 8, 8);
      t.refresh();
    }
    this.veil = scene.add.image(WIDTH / 2, h / 2, VEIL_KEY).setDepth(7985).setAlpha(0).setVisible(false);
  }

  /** The hall comes alive (0..1): a perfect hit, a point. */
  excite(level: number): void {
    this.lift = Math.max(this.lift, level);
    hallMurmur(Math.min(1, this.lift), 0.3);
  }

  /** The next point begins: the excitement of the last one is over. */
  settle(): void {
    this.lift = 0;
  }

  step(delta: number, now: MoodNow): void {
    this.lift *= Math.exp(-delta * 0.0009);
    const calm = now.ring ? 0.03 : now.big && now.hits === 0 ? 0.14 : Math.min(0.62, 0.28 + 0.045 * now.hits);
    hallMurmur(now.ring ? calm : Math.max(calm, this.lift), now.ring ? 0.4 : 1.2);

    const want = now.replay ? 0.42 : now.big ? (now.ring ? 1 : 0.74) : now.ring ? 0.5 : 0;
    this.dark += (want - this.dark) * (1 - Math.exp(-delta * 0.005));
    if (want === 0 && this.dark < 0.01) this.dark = 0;
    this.veil.setVisible(this.dark > 0);
    if (this.dark > 0) {
      const c = this.scene.cameras.main;
      this.veil.setAlpha(this.dark).setPosition(c.midPoint.x, c.midPoint.y).setDisplaySize(((WIDTH + 170) * HD_SCALE) / c.zoom, ((this.h + 90) * HD_SCALE) / c.zoom);
    }

    if (!now.big || now.replay) {
      this.beat = 0;
      return;
    }
    this.beat -= delta;
    if (this.beat > 0) return;
    this.beat = now.ring ? BEAT_RING_MS : BEAT_MS;
    heartbeatSound(now.ring ? 1 : 0.65);
    if (now.waiting || now.ring) rhythm(now.ring ? [[0, 'medium'], [190, 'light']] : [[0, 'light'], [190, 'light']]);
  }

  stop(): void {
    hallOff();
  }
}
