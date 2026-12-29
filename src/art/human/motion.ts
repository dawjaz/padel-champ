// A hero who lives between the poses: he breathes, shifts his weight, blinks, looks where something happens, takes a step when a foot is
// wanted elsewhere, and plays the clips. Pure: `update` gives the skeleton to draw.
import { clamp, mix, smooth, solve, along, type FootNow, type Joints, type Pose } from './skeleton';
import { EASE, type Clip } from './clips';
import type { Mood } from './draw';

interface Foot extends FootNow { fx: number; fz: number; fyaw: number; tx: number; tz: number; t: number }
const { sin, PI, exp, hypot, abs, max, min } = Math;
const STEP = 0.24;

export class Motion {
  /** Seconds since the start. */
  t = 0;
  base: () => Pose = () => EASE;
  joints!: Joints;
  mood: Mood = 'smile';
  blink = false;
  gaze: [number, number] = [0, 0];
  jump = 0;
  private clip: Clip | null = null;
  private at = 0;
  private from: Pose = EASE;
  private pose: Pose = EASE;
  private feet: { L: Foot; R: Foot } | null = null;
  private blinkAt = 1.8;
  private seed = 5;
  private h = { x: EASE.h, v: 0 };
  /** Where something interesting is, in his own terms (-1..1 to his picture's right, down): the ball, a finger. */
  watch: [number, number] | null = null;
  /** How fast he travels over the floor (m/s, to his left and forwards): his feet stay where they stand while the body goes on, and step after it. */
  go: { x: number; z: number } = { x: 0, z: 0 };
  /** Running: the feet are the pose's own (a run has its flight and its steps in it). */
  runs = false;
  /** While he runs: how far the feet (left, right) point their toes down, and how high the whole man is off the floor. */
  toes: [number, number] = [0, 0];
  air = 0;
  constructor(private female = false) { this.update(0); }

  /** Seconds into the clip, or -1. */
  get clipTime(): number { return this.clip ? this.at : -1; }
  play(c: Clip): void { this.clip = c; this.at = 0; this.from = this.pose; }
  stop(): void { if (this.clip) { this.from = this.pose; this.clip = null; this.at = 0; } }

  private rnd(): number { this.seed = (this.seed * 16807) % 2147483647; return this.seed / 2147483647; }

  update(dt: number): Joints {
    dt = min(0.05, dt); this.t += dt; this.at += dt;
    const t = this.t, b0 = this.base(), br = sin(t * 1.9);
    // breathing lifts the chest and the shoulders; the weight goes from one leg to the other now and then
    const sway = smooth((sin(t * 0.55) + 0.5)) * 2 - 1;
    const idle: Pose = { ...b0, h: b0.h + br * 0.0022, cp: b0.cp - br * 0.014, px: b0.px + sway * 0.012, pr: b0.pr + sway * 0.022, cr: b0.cr - sway * 0.018, cy: b0.cy + sin(t * 0.4) * 0.035, rh: [b0.rh[0], b0.rh[1] + br * 0.004, b0.rh[2]], lh: [b0.lh[0] + sin(t * 0.8) * 0.004, b0.lh[1] + br * 0.004, b0.lh[2] + sin(t * 0.7) * 0.008], hr: b0.hr + sin(t * 0.47) * 0.022, hy: b0.hy + sin(t * 0.33) * 0.05 };
    let p = idle, mood: Mood = 'smile', look: string = 'you';
    this.jump = this.runs ? this.air : 0;
    if (this.clip) {
      const K = this.clip.keys, end = K[K.length - 1][0];
      if (this.at >= end) { this.clip = null; this.at = 0; this.from = p; }
      else {
        p = along(K, this.at);
        // the last stretch flows into the breathing hero, the first one out of whatever he was doing
        p = mix(p, idle, smooth((this.at - (end - 0.4)) / 0.4));
        p = mix(this.from, p, smooth(this.at / 0.22));
        for (const [a, m] of this.clip.moods ?? []) if (this.at >= a) mood = m;
        for (const [a, m] of this.clip.look ?? []) if (this.at >= a) look = m;
        for (const [a, d, h] of this.clip.hops ?? []) { const u = (this.at - a) / d; if (u > 0 && u < 1) this.jump = 4 * u * (1 - u) * h; }
      }
    }
    // the hips are heavy: they follow the pose a little late
    const w = 30, e = exp(-w * dt), d = this.h.x - p.h, q = (this.h.v + w * d) * dt; this.h.x = p.h + (d + q) * e; this.h.v = (this.h.v - w * q) * e;
    this.pose = p;
    const g: [number, number] = look === 'racket' ? [-0.8, 0.1] : look === 'shirt' ? [0.1, 0.9] : look === 'away' ? [-0.35, -0.15] : this.watch ? [clamp(this.watch[0], -1, 1), clamp(this.watch[1], -1, 1)] : [0, 0];
    this.gaze = [this.gaze[0] + (g[0] - this.gaze[0]) * (1 - exp(-dt * 16)), this.gaze[1] + (g[1] - this.gaze[1]) * (1 - exp(-dt * 16))];
    this.mood = mood;
    if (t > this.blinkAt + 0.12) { this.blinkAt = t + (this.rnd() < 0.18 ? 0.22 : 1.8 + this.rnd() * 3); }
    this.blink = t > this.blinkAt && t < this.blinkAt + 0.12;
    this.stepFeet(p, dt);
    this.joints = solve({ ...p, h: this.h.x, hy: p.hy + (look === 'you' && this.watch ? this.watch[0] * 0.22 : 0) }, { jump: this.jump, feet: this.feet!, female: this.female });
    return this.joints;
  }

  /** Feet stand where they were put. The one that is further from its place lifts, travels and comes down, while the other carries him. */
  private stepFeet(p: Pose, dt: number): void {
    const want = { L: { x: p.fl[0], z: p.fl[1], yaw: p.splay }, R: { x: p.fr[0], z: p.fr[1], yaw: -p.splay } };
    if (!this.feet) { const mk = (w: { x: number; z: number; yaw: number }): Foot => ({ x: w.x, z: w.z, yaw: w.yaw, y: 0, pitch: 0, fx: w.x, fz: w.z, fyaw: w.yaw, tx: w.x, tz: w.z, t: 1 }); this.feet = { L: mk(want.L), R: mk(want.R) }; }
    const F = this.feet;
    if (this.runs) { for (const k of ['L', 'R'] as const) { const f = F[k], w = want[k], y = k === 'L' ? p.ly : p.ry; f.x = w.x; f.z = w.z; f.yaw = w.yaw; f.y = y; f.pitch = this.toes[k === 'L' ? 0 : 1]; f.t = 1; } return; }
    if (this.go.x !== 0 || this.go.z !== 0) {
      for (const k of ['L', 'R'] as const) { const f = F[k]; f.x -= this.go.x * dt; f.fx -= this.go.x * dt; f.z -= this.go.z * dt; f.fz -= this.go.z * dt; want[k].x += this.go.x * STEP * 0.6; want[k].z += this.go.z * STEP * 0.6; }
    }
    for (const k of ['L', 'R'] as const) {
      const f = F[k], w = want[k], own = k === 'L' ? p.ly : p.ry;
      if (this.jump > 0.01) { const e = 1 - exp(-dt * 14); f.x += (w.x - f.x) * e; f.z += (w.z - f.z) * e; f.yaw += (w.yaw - f.yaw) * e; f.y = 0; f.pitch = min(0.42, this.jump * 5); f.t = 1; continue; }
      if (f.t < 1) {
        f.t = min(1, f.t + dt / STEP); const u = f.t, e = smooth(u), dist = hypot(w.x - f.fx, w.z - f.fz);
        f.x = f.fx + (w.x - f.fx) * e; f.z = f.fz + (w.z - f.fz) * e; f.yaw = f.fyaw + (w.yaw - f.fyaw) * e;
        f.y = sin(u * PI) * (0.028 + 0.10 * dist); f.pitch = sin(min(1, u * 1.5) * PI) * 0.4 * min(1, dist / 0.12);
      } else { f.y = 0; f.pitch *= exp(-dt * 18); }
      if (own > 0.004) { f.y = max(f.y, own); f.x += (w.x - f.x) * (1 - exp(-dt * 14)); f.z += (w.z - f.z) * (1 - exp(-dt * 14)); f.pitch = min(0.5, own * 3.4); }
    }
    if (this.jump > 0.01) return;
    const err = (k: 'L' | 'R'): number => (F[k].t < 1 ? -1 : hypot(want[k].x - F[k].x, want[k].z - F[k].z) + abs(want[k].yaw - F[k].yaw) * 0.08);
    const a = err('L'), b = err('R'), k = a > b ? 'L' : 'R', o = k === 'L' ? 'R' : 'L';
    if (max(a, b) > 0.03 && (F[o].t >= 1 || F[o].t > 0.7)) { const f = F[k]; f.fx = f.x; f.fz = f.z; f.fyaw = f.yaw; f.t = 0; }
  }
}
