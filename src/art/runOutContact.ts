// Where the runner of a RUN OUT meets the ball outside the court (pure, tested). The rule (FIP): the ball has bounced once, in the
// court, and then left over the side wall; the runner has to take it out of the air, BEFORE it bounces on the ground outside (a second
// bounce ends the point). So the contact is only looked for on the way down, up to the first bounce of the coast.
import { NET_Z } from '../game/court';
import { doorShot } from '../game/point';
import type { SideIndex } from '../game/types';
import { TIME_SCALE, type Coast } from './ballPath';

export interface CourtXZ {
  x: number;
  z: number;
}

export interface RunOutPlan {
  contact: CourtXZ;
  /** Height of the ball there (m). */
  h: number;
  stretch: number;
  hitMs: number;
  m1: number;
  m2: number;
}

export interface RunOutContactOpts {
  runSide: SideIndex;
  /** Where the runner is when the ball leaves the court (by the door, or on his way there). */
  from: CourtXZ;
  /** Milliseconds per metre of the runner (see `runOutPace`) and his freshness (0.77..1). */
  per: number;
  fresh: number;
  /** The ball is kept this far (m) from the centre line: the screen ends there. */
  maxX: number;
  /** How much slower than life the ball may float (default `RUN_OUT_MAX_STRETCH`; the practice is more generous). */
  maxStretch?: number;
}

/** Hitting height window outside the wall (m), distance from the wall (m), and how much slower than life the ball may float. */
export const RUN_OUT_H_MIN = 0.5;
export const RUN_OUT_H_MAX = 1.4;
export const RUN_OUT_MAX_STRETCH = 2.3;
/** Practice > RUN OUT: the ball floats up to this much slower than life, so that the drill can be played from the baseline. */
export const RUN_OUT_PRACTICE_STRETCH = 3.4;

/** Time of the first bounce on the ground outside (the end of what can still be played out of the air); Infinity when there is none. */
export function firstBounceT(coast: Coast): number {
  const b = coast.events.find((e) => e.kind === 'bounce');
  return b ? b.t : Infinity;
}

/**
 * The first point of the ball's descent where he can be, in time and in the hitting window, or null: then no RUN OUT is offered and the
 * point stays won. Nothing after the first bounce outside counts, however well the ball rises again.
 */
export function findRunOutContact(coast: Coast, o: RunOutContactOpts): RunOutPlan | null {
  const zMin = o.runSide === 0 ? NET_Z + 1.0 : 1.2;
  const zMax = o.runSide === 0 ? 18.6 : NET_Z - 1.0;
  const bounceT = firstBounceT(coast);
  const path = coast.path;
  for (let i = 2; i < path.length; i++) {
    const s = path[i];
    if (s.t >= bounceT) break; // it has touched the ground outside: too late
    if (s.h < RUN_OUT_H_MIN || s.h > RUN_OUT_H_MAX) continue;
    if (Math.abs(s.x) < 5.25 || s.z < zMin || s.z > zMax) continue;
    const sgn = Math.sign(s.x);
    const cx = sgn * Math.min(Math.abs(s.x), o.maxX);
    const gate: CourtXZ = { x: sgn * 4.95, z: doorShot(o.runSide, { x: cx, z: s.z }).gate.z };
    const spot: CourtXZ = { x: cx + sgn * 0.45, z: s.z + (o.runSide === 0 ? 0.4 : -0.4) };
    const m1 = Math.max(260, Math.hypot(gate.x - o.from.x, gate.z - o.from.z) * o.per) / o.fresh;
    const m2 = Math.max(240, Math.hypot(spot.x - gate.x, spot.z - gate.z) * o.per) / o.fresh;
    const natural = s.t * TIME_SCALE * 1000;
    const stretch = Math.max(1, (m1 + m2 + 300) / natural);
    if (stretch <= (o.maxStretch ?? RUN_OUT_MAX_STRETCH)) return { contact: { x: cx, z: s.z }, h: s.h, stretch, hitMs: natural * stretch, m1, m2 };
  }
  return null;
}
