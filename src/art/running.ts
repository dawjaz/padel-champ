// How a player turns and moves his legs while he runs. Pure, tested. Angles as in the drawing: 0 looks at the viewer, a quarter turn to the
// right of the picture, a half turn away from the viewer; on the court x goes to the right and z towards the viewer.
import type { SideIndex } from '../game/types';
import type { V3 } from './human/skeleton';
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

/** The part of a turn that is left when the thing to look at is behind his back: nobody snaps from one shoulder to the other. */
const fade = (d: number, most: number): number => { const far = 2.4; return (abs(d) > far ? (PI - abs(d)) / (PI - far) : 1) * clamp(d, -most, most); };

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
  if (r.chasing) return dist < SHORT_RUN_M || (r.hits && r.t > 0.8) ? netYaw(r.side) : way;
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

/** How far he turns the head from the body to see the ball. */
export const headTurn = (yaw: number, ballX: number, ballZ: number): number => fade(wrap(yawTo(ballX, ballZ) - yaw), 1.2);

/** The legs that fit: running forward, side steps, or dropping back. */
export function gait(yaw: number, way: number): 'run' | 'side' | 'back' {
  const d = abs(wrap(way - yaw));
  return d < 1.2 ? 'run' : d > 2.2 ? 'back' : 'side';
}

/** The pose after `stride` metres. `yaw`: how he is turned, `way`: where he goes, `head`: see `headTurn`. */
export function runPose(yaw: number, way: number, stride: number, head: number): PoseSpec {
  const g = gait(yaw, way);
  // (his right hand is on the side the angle gets smaller)
  const s = g === 'side' ? shuffleFrame((stride / SHUFFLE_CYCLE_M) * SHUFFLE_FRAMES, wrap(way - yaw) < 0 ? 1 : -1) : runFrame((stride / RUN_CYCLE_M) * RUN_FRAMES * (g === 'back' ? -1 : 1), abs(cos(yaw)) < 0.8);
  if (!s.pose3) return s;
  const p = { ...s.pose3.p };
  p.hy = clamp(head - p.cy * 0.8, -1.3, 1.3);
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
