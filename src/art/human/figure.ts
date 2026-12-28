// The player's picture, everywhere in the game: a pose put on the skeleton, solved and drawn. `buildToon` gives one still picture;
// `Painter` keeps a moving player's canvas: he turns round instead of being swapped for another picture, and a fast racket leaves a smear.
import type { Appearance } from '../../game/types';
import { poseSignature } from '../rig';
import { lookOf, POSES, type PoseSpec, type ToonLook, type ToonPose, type ToonView } from '../toon/character';
import { drawOps, VIEW, type Op } from '../toon/ops';
import { drawHuman, racketAt, type Mood } from './draw';
import type { Motion } from './motion';
import { lookInto, neckTurn, type Gaze } from '../running';
import { solve } from './skeleton';
import { toPose } from './spec';

type P2 = [number, number];
const PI = Math.PI;
/** How far he is turned from the camera: from the front, from behind, or in profile (to the right, or to the left). */
export const yawOf = (view: ToonView, left = false): number => (view === 'front' ? 0 : view === 'back' ? PI : left ? -PI / 2 : PI / 2);

/** One still picture. A right-handed player seen from the front has the racket on the picture's left. */
export function buildToon(a: Appearance, view: ToonView = 'front', pose: ToonPose | PoseSpec = 'idle', shadow = true): Op[] {
  const L = lookOf(a), s = typeof pose === 'string' ? POSES[pose] : pose;
  return drawHuman(L, solve(toPose(s), { female: L.female }), { yaw: yawOf(view), mood: s.mood === 'sad' ? 'sad' : 'smile', shadow });
}

/** The middle and the ends of the racket of a pose, in figure units (soles at 100, 334). */
export const racketOf = (s: PoseSpec, yaw: number, female = false): { face: P2; near: P2; far: P2 } => racketAt(solve(toPose(s), { female }), yaw);

const rimOf = (k: { face: P2; far: P2 }): P2 => [k.face[0] + (k.far[0] - k.face[0]) * 0.7, k.face[1] + (k.far[1] - k.face[1]) * 0.7];

/** Fraction of the way he turns per ms: a quarter turn is over in about an eighth of a second. */
const TURN = 0.016;
/** The most he turns from one picture to the next: a turn right round is seen as a turn. */
const STEP = 0.8;
/** Speed of the racket's tip (figure units per ms) from which it leaves a smear. */
const FAST = 0.9;

export interface PaintOpts {
  /** Now, even if nothing changed. */
  force?: boolean;
  /** He plays a stroke: a fast racket leaves a smear. */
  swing?: boolean;
  mood?: Mood;
  /** Where he looks (the ball); null or nothing: as the pose says. */
  gaze?: Gaze | null;
  /** He is running: the head turns further than when he waits. */
  running?: boolean;
  /** Small on the screen: details nobody can see are left out. */
  small?: boolean;
}

export class Painter {
  yaw: number;
  /** The middle of the racket's face in the last picture (figure units). */
  face: P2 = [100, 200];
  /** Near the top of its face: where a ball behind the racket still shows. */
  rim: P2 = [100, 180];
  private look: ToonLook;
  private drawn = '';
  private at: number;
  /** The head as it is: turned so far from the body, raised so far, and how much the look counts (0: the pose's own). */
  private neck = 0;
  private up = 0;
  private looks = 0;
  private cut = false;
  private tip: P2 | null = null;
  private smear: Array<{ near: P2; far: P2 }> = [];

  constructor(private canvas: Phaser.Textures.CanvasTexture, private unit: number, a: Appearance, yaw: number, now: number) {
    this.look = lookOf(a);
    this.yaw = yaw;
    this.at = now;
  }

  /** Draws from now on into another picture (a sharper one for a close-up). */
  useCanvas(canvas: Phaser.Textures.CanvasTexture, unit: number): void {
    this.canvas = canvas;
    this.unit = unit;
    this.drawn = '';
  }

  /** Turned that way at once (a cut to another moment). */
  turnAt(yaw: number): void {
    this.yaw = yaw;
    this.smear = [];
    this.tip = null;
    this.drawn = '';
    this.cut = true;
  }

  /** Draws a hero who moves by himself (a celebration played from its clip), turning to `want`. */
  live(m: Motion, want: number, now: number): boolean {
    let d = (want - this.yaw) % (2 * PI);
    if (d > PI) d -= 2 * PI;
    if (d < -PI) d += 2 * PI;
    this.yaw = Math.abs(d) > 0.02 ? this.yaw + d * (1 - Math.exp(-Math.max(0, Math.min(60, now - this.at)) * TURN * 0.6)) : want;
    this.at = now;
    this.drawn = '';
    this.smear = [];
    this.tip = null;
    const k = racketAt(m.joints, this.yaw);
    this.face = k.face;
    this.rim = rimOf(k);
    const c = this.canvas.getContext();
    const u = this.unit;
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.clearRect(0, 0, this.canvas.width, this.canvas.height);
    c.setTransform(u, 0, 0, u, -VIEW.x * u, -VIEW.y * u);
    drawOps(c, drawHuman(this.look, m.joints, { yaw: this.yaw, mood: m.mood, blink: m.blink, gaze: m.gaze }));
    this.canvas.refresh();
    return true;
  }

  /** Draws him when something changed; says whether it drew. `want`: which way he should be turned. */
  paint(spec: PoseSpec, want: number, now: number, o: PaintOpts = {}): boolean {
    let d = (want - this.yaw) % (2 * PI);
    if (d > PI) d -= 2 * PI;
    if (d < -PI) d += 2 * PI;
    const turning = Math.abs(d) > 0.02;
    const mood = spec.mood === 'sad' ? 'sad' : (o.mood ?? 'smile');
    // the look first: it may need a new picture by itself
    const g = o.gaze ?? null;
    const f = this.cut ? 1 : 1 - Math.exp(-Math.max(0, Math.min(60, now - this.at)) * 0.008);
    this.cut = false;
    const neck = g ? neckTurn(this.yaw, g, o.running ?? false, this.neck) : this.neck;
    const up = g ? g.up : this.up;
    const looks = g ? 1 : 0;
    const moving = Math.abs(neck - this.neck) > 0.05 || Math.abs(up - this.up) > 0.05 || Math.abs(looks - this.looks) > 0.05;
    this.neck += (neck - this.neck) * f;
    this.up += (up - this.up) * f;
    this.looks += (looks - this.looks) * f;
    const sig = `${want}|${mood}|${poseSignature(spec)}|${Math.round(neck * 14)}|${Math.round(up * 14)}|${looks}`;
    if (!o.force && !turning && !moving && !this.smear.length && sig === this.drawn) {
      this.at = now;
      return false;
    }
    const dt = Math.max(0, Math.min(60, now - this.at));
    this.at = now;
    this.drawn = sig;
    this.yaw = turning ? this.yaw + Math.max(-STEP, Math.min(STEP, d * (1 - Math.exp(-dt * TURN)))) : want;
    const p = toPose(spec);
    const J = solve(this.looks > 0.02 ? lookInto(p, this.neck, this.up, this.looks) : p, { female: this.look.female });
    const k = racketAt(J, this.yaw);
    this.face = k.face;
    this.rim = rimOf(k);
    const speed = this.tip ? Math.hypot(k.far[0] - this.tip[0], k.far[1] - this.tip[1]) / Math.max(8, dt) : 0;
    this.tip = k.far;
    if (o.swing && speed > FAST) this.smear.push(k);
    else this.smear.shift();
    if (this.smear.length > 5) this.smear.shift();
    const c = this.canvas.getContext();
    const u = this.unit;
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.clearRect(0, 0, this.canvas.width, this.canvas.height);
    c.setTransform(u, 0, 0, u, -VIEW.x * u, -VIEW.y * u);
    c.fillStyle = '#ffffff';
    for (let i = 1; i < this.smear.length; i++) {
      const a = this.smear[i - 1];
      const b = this.smear[i];
      c.globalAlpha = (i / this.smear.length) * 0.4;
      c.beginPath();
      c.moveTo(a.near[0], a.near[1]);
      c.lineTo(a.far[0], a.far[1]);
      c.lineTo(b.far[0], b.far[1]);
      c.lineTo(b.near[0], b.near[1]);
      c.closePath();
      c.fill();
    }
    c.globalAlpha = 1;
    drawOps(c, drawHuman(this.look, J, { yaw: this.yaw, mood, small: o.small }));
    this.canvas.refresh();
    return true;
  }
}
