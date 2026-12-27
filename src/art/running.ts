// How a player turns and moves his legs while he runs. Pure, tested. Angles as in the drawing: 0 looks at the viewer, a quarter turn to the
// right of the picture, a half turn away from the viewer; on the court x goes to the right and z towards the viewer.
import type { SideIndex } from '../game/types';
import type { Pose, V3 } from './human/skeleton';
import { runFrame, RUN_FRAMES, shuffleFrame, SHUFFLE_FRAMES, type PoseSpec } from './toon/character';

const { PI, abs, max, min, hypot, cos, atan2 } = Math;
const clamp = (v: number, a: number, b: number): number => max(a, min(b, v));
/** An angle as the shorter way round (-PI..PI). */
export const wrap = (a: number): number => { const v = (a + PI) % (2 * PI); return (v < 0 ? v + 2 * PI : v) - PI; };
export const yawTo = (dx: number, dz: number): number => atan2(dx, dz);
/** Facing the net. */
export const netYaw = (side: SideIndex): number => (side === 0 ? PI : 0);

/** A shorter way than this is a few steps with the face to the net, not a run. */
export const SHORT_RUN_M = 1.7;
/** Who covers the court never turns further from the ball than this (about 77 degrees). */
export const OPEN_TO_BALL = 1.35;
/** So far he turns the body to the ball while he waits or adjusts his place. */
export const WAIT_TURN = 0.35;
/** The most he turns away from the net to keep an eye on a ball behind him. */
export const SIDEWAYS = 0.5;
const RUN_CYCLE_M = 1.7;
const SHUFFLE_CYCLE_M = 0.9;

export interface Run {
  side: SideIndex;
  /** The whole way (court metres), and how much of it is behind him (0..1). */
  dx: number;
  dz: number;
  t: number;
  /** He runs for the ball himself; false: he covers the court while his partner (or the ball) is somewhere else. */
  chasing: boolean;
  /** A blow comes at the end of the run. */
  hits: boolean;
  /** From him to the ball. */
  ballX: number;
  ballZ: number;
  /** How he is turned right now. */
  now?: number;
}

/** What a player really does with his head: the eyes do the first part, the head follows a little, and he keeps the court in front of him. */
const EYES = 0.28;
const FOLLOW = 0.7;
/** The most he turns the head from the body: while he waits, while he runs, and with the ball at his racket (he looks forward over it). */
export const NECK = { wait: 0.6, run: 0.95, near: 0.32 } as const;
const NEAR_M = 2.2;
const LOOK_UP = 0.7;
const LOOK_DOWN = -0.3;
const EYES_M = 1.6;

/** Where the ball is from his eyes: which way (as the other angles here), how high (0: level, positive: up) and how far (metres). */
export interface Gaze { yaw: number; up: number; far: number }
export function gazeAt(dx: number, dz: number, h: number): Gaze {
  const far = hypot(dx, dz), up = atan2(h - EYES_M, max(0.9, far));
  return { yaw: yawTo(dx, dz), up: clamp((abs(up) < 0.12 ? 0 : up - Math.sign(up) * 0.12) * 0.85, LOOK_DOWN, LOOK_UP), far };
}

/** How far he turns the head from the body (`yaw`) for a ball over there. `was`: how far it is turned now; for a ball behind his back he stays with the shoulder he looks over. */
export function neckTurn(yaw: number, g: { yaw: number; far: number }, running: boolean, was = 0): number {
  const d = wrap(g.yaw - yaw), s = abs(d) > 2.3 && abs(was) > 0.2 ? Math.sign(was) : Math.sign(d);
  return s * min(g.far < NEAR_M ? NECK.near : running ? NECK.run : NECK.wait, max(0, abs(d) - EYES) * FOLLOW);
}

/** Puts the look into a pose. `w`: how much of it (0..1). */
export function lookInto(p: Pose, turn: number, up: number, w: number): Pose {
  const hy = clamp(turn - p.cy, -1.2, 1.2) + p.cy * 0.2, hp = -up - p.cp * 0.55;
  return { ...p, hy: p.hy + (hy - p.hy) * w, hp: p.hp + (hp - p.hp) * w };
}

/** Which way a player who waits is turned: to the net, opened a little to the ball; for a ball behind him he turns a little further. */
export function waitYaw(side: SideIndex, ballX: number, ballZ: number, now = netYaw(side)): number {
  const net = netYaw(side);
  if (hypot(ballX, ballZ) < 1.2) return net;
  const d = wrap(yawTo(ballX, ballZ) - net), a = abs(d), is = wrap(now - net);
  // straight behind him: over the shoulder he is already looking over
  const s = a > 2.5 && abs(is) > 0.3 ? (is > 0 ? 1 : -1) : d >= 0 ? 1 : -1, far = s * d < 0 ? 2 * PI - a : a;
  return net + s * min(SIDEWAYS, max(min(WAIT_TURN, a * 0.4), far - 1.15));
}

/** Which way a running player is turned. */
export function runYaw(r: Run): number {
  const dist = hypot(r.dx, r.dz), way = yawTo(r.dx, r.dz);
  if (r.chasing) {
    if (dist < SHORT_RUN_M || (r.hits && r.t > 0.8)) return netYaw(r.side);
    // the ball is still behind him: a little sideways, so that he can look over his shoulder for it
    const off = wrap(yawTo(r.ballX, r.ballZ) - way), lean = clamp(abs(off) - 1.6, 0, 0.35), is = wrap((r.now ?? netYaw(r.side)) - way);
    return way + (abs(off) > 2.5 && abs(is) > 0.1 ? Math.sign(is) : Math.sign(off)) * lean;
  }
  if (dist < SHORT_RUN_M || r.t > 0.86) return waitYaw(r.side, r.ballX, r.ballZ, r.now);
  if (hypot(r.ballX, r.ballZ) < 1.2) return netYaw(r.side);
  // the way he runs, but never with his back to the ball: then as far as he can still see it, on the side that is nearer to his way, to the
  // net, and to how he is turned already (so he does not change his mind halfway)
  const ball = yawTo(r.ballX, r.ballZ), d = wrap(way - ball), net = netYaw(r.side);
  if (abs(d) <= OPEN_TO_BALL) return way;
  const cost = (c: number): number => abs(wrap(c - way)) + abs(wrap(c - net)) + 0.8 * abs(wrap(c - (r.now ?? net))) - 0.01 * wrap(c - net) * Math.sign(r.dx) * (r.side === 0 ? -1 : 1);
  const a = ball + OPEN_TO_BALL, b = ball - OPEN_TO_BALL;
  return cost(a) < cost(b) ? a : b;
}

/** The legs that fit: running forward, side steps, or dropping back. */
export function gait(yaw: number, way: number): 'run' | 'side' | 'back' {
  const d = abs(wrap(way - yaw));
  return d < 1.2 ? 'run' : d > 2.2 ? 'back' : 'side';
}

/** The pose after `stride` metres. `yaw`: how he is turned, `way`: where he goes,*/
export function runPose(yaw: number, way: number, stride: number): PoseSpec {
  const g = gait(yaw, way);
  // (his right hand is on the side the angle gets smaller)
  const s = g === 'side' ? shuffleFrame((stride / SHUFFLE_CYCLE_M) * SHUFFLE_FRAMES, wrap(way - yaw) < 0 ? 1 : -1) : runFrame((stride / RUN_CYCLE_M) * RUN_FRAMES * (g === 'back' ? -1 : 1), abs(cos(yaw)) < 0.8);
  if (!s.pose3) return s;
  const p = { ...s.pose3.p };
  // coming at the viewer he carries the racket lower and to the side: it must not hide his face
  const k = g === 'side' ? 0 : clamp((cos(yaw) - 0.1) / 0.6, 0, 1);
  if (k > 0) {
    const m = (a: V3, b: V3): V3 => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
    p.R = m(p.R, [-0.62, 0.2, 0.75]);
    p.n = m(p.n, [0.35, 0.9, 0.1]);
    p.rh = m(p.rh, [-0.34, p.rh[1] - 0.1, p.rh[2] * 0.8]);
  }
  return { ...s, pose3: { ...s.pose3, p } };
}
