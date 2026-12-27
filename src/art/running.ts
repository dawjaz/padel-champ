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
export const WAIT_TURN = 0.55;
/** The most he turns away from the net to keep an eye on a ball behind him. */
export const SIDEWAYS = 1.7;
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

/** The furthest he looks round, neck and shoulders together (about 106 degrees), and how high and how low. */
export const LOOK_ROUND = 1.85;
const LOOK_UP = 0.95;
const LOOK_DOWN = -0.55;
const EYES_M = 1.6;

/** Where the ball is from his eyes: which way (as the other angles here) and how high (0: level, positive: up). */
export interface Gaze { yaw: number; up: number }
export const gazeAt = (dx: number, dz: number, h: number): Gaze => ({ yaw: yawTo(dx, dz), up: clamp(atan2(h - EYES_M, max(0.7, hypot(dx, dz))), LOOK_DOWN, LOOK_UP) });

/** How far he turns the head from the body (`yaw`) to look there. `was`: how far it is turned now; behind his back he stays with the shoulder he looks over. */
export function neckTurn(yaw: number, to: number, was = 0): number {
  const d = wrap(to - yaw);
  return abs(d) > 2.3 && abs(was) > 0.3 && was * d < 0 ? (was > 0 ? LOOK_ROUND : -LOOK_ROUND) : clamp(d, -LOOK_ROUND, LOOK_ROUND);
}

/** Puts the look into a pose: the neck, and the shoulders for the last part of it (not in a stroke: they have work to do). `w`: how much of it (0..1). */
export function lookInto(p: Pose, turn: number, up: number, w: number, shoulders: boolean): Pose {
  const more = shoulders ? clamp(abs(turn) - 0.9, 0, 0.5) * (turn > 0 ? 1 : -1) * w : 0, cy = p.cy + more, hy = clamp(turn - cy, -1.5, 1.5) + cy * 0.2, hp = -up - p.cp * 0.55;
  return { ...p, cy, hy: p.hy + (hy - p.hy) * w, hp: p.hp + (hp - p.hp) * w };
}

/** Which way a player who waits is turned: to the net, opened a little to the ball; for a ball behind him he turns sideways, as far as the head needs to see it. */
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
    const off = wrap(yawTo(r.ballX, r.ballZ) - way), lean = clamp(abs(off) - 1.6, 0, 0.6), is = wrap((r.now ?? netYaw(r.side)) - way);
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
