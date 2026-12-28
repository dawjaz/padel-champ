// The one flight of a Por Tres that somebody runs after outside the court (pure, tested): from its last touch in the court (the bounce, or the
// back glass) up over the side wall and down to the place where the runner can meet it, and on to the ground when nobody does. It never
// stops in the air: it leaves that touch with the speed it had and only falls a little more slowly than a real ball, so that he gets there.
import { ballPoint, type Sample } from './ballPath';

export interface OutBounce { ms: number; x: number; z: number; /** Speed downwards (m/s). */ v: number }
export interface RunOutArc {
  /** All times: ms on the screen since the blow. */
  hitMs: number;
  endMs: number;
  at(ms: number): { x: number; z: number; h: number };
  bounces: OutBounce[];
}

export interface RunOutArcOpts {
  path: Sample[];
  /** Length of the flight on the screen (ms). */
  flightMs: number;
  /** The last touch in the court (s, on the clock of the path). */
  from: number;
  contact: { x: number; z: number; h: number };
  hitMs: number;
  /** The ball is kept this far (m) from the centre line. */
  maxX: number;
}

const G = 9.81;
/** The slowest fall that still looks like a ball and not like a balloon (m/s^2). */
export const SOFT_G = 4.4;
/** Share of the way outside that is covered evenly; the rest is quick at first and dies away in the air. */
const EVEN = 0.25;
const clamp = (v: number, a: number, b: number): number => Math.max(a, Math.min(b, v));

export function runOutArc(o: RunOutArcOpts): RunOutArc {
  const { path, contact } = o;
  const long = path[path.length - 1].t;
  const perSec = o.flightMs / long;
  const p0 = ballPoint(path, o.from / long);
  // the speed it leaves with, read a moment after the touch
  const a = ballPoint(path, (o.from + 0.02) / long);
  const b = ballPoint(path, (o.from + 0.08) / long);
  const v0 = { x: (b.x - a.x) / 0.06, z: (b.z - a.z) / 0.06, h: (b.h - a.h) / 0.06 + G * 0.05 };
  const T = Math.max(0.2, o.hitMs / perSec - o.from);
  const g = clamp((2 * (v0.h * T + p0.h - contact.h)) / (T * T), SOFT_G, G);
  const up = (contact.h - p0.h) / T + (g * T) / 2;
  const way = (from: number, to: number, v: number): ((u: number) => number) => {
    const d = to - from;
    const p = Math.abs(d) < 0.05 ? 1 : clamp(((v * T) / d - EVEN) / (1 - EVEN), 1, 5);
    return (u) => from + d * ((1 - EVEN) * (1 - (1 - u) ** p) + EVEN * u);
  };
  const xAt = way(p0.x, contact.x, v0.x);
  const zAt = way(p0.z, contact.z, v0.z);
  const inAir = (t: number): Sample => ({ t, x: xAt(t / T), z: zAt(t / T), h: Math.max(0, p0.h + up * t - (g * t * t) / 2) });

  // nobody met it: it falls, bounces and rolls on
  const D = 0.01;
  const tail: Sample[] = [{ t: 0, ...contact }];
  const bounces: OutBounce[] = [];
  const e = inAir(T - D);
  let { x, z, h } = contact;
  let vx = (contact.x - e.x) / D;
  let vz = (contact.z - e.z) / D;
  let vh = up - g * T;
  let rolls = false;
  for (let t = D; t < 1.9; t += D) {
    if (!rolls) {
      vh -= G * D;
      h += vh * D;
      if (h <= 0) {
        h = 0;
        bounces.push({ ms: o.hitMs + t * perSec, x, z, v: -vh });
        vh = -vh * 0.5;
        vx *= 0.7;
        vz *= 0.7;
        if (vh < 1.2) rolls = true;
      }
    } else {
      vx *= 1 - 1.6 * D;
      vz *= 1 - 1.6 * D;
    }
    x = Math.sign(x) * Math.min(Math.abs(x + vx * D), o.maxX);
    z += vz * D;
    tail.push({ t, x, z, h });
  }
  const tailLong = tail[tail.length - 1].t;
  return {
    hitMs: o.hitMs,
    endMs: o.hitMs + tailLong * perSec,
    bounces,
    at: (ms) => {
      const s = ms / perSec;
      const p = s <= o.from ? ballPoint(path, s / long) : ms < o.hitMs ? inAir(s - o.from) : ballPoint(tail, (ms - o.hitMs) / perSec / tailLong);
      return { x: p.x, z: p.z, h: p.h };
    },
  };
}

/** From `a` to `b` in one smooth go (u 0..1), beginning at `va` and ending at `vb` (both as shares of the average speed). */
export function glide(a: number, b: number, va: number, vb: number, u: number): number {
  const d = b - a;
  const u2 = u * u;
  const u3 = u2 * u;
  return a + d * ((u3 - 2 * u2 + u) * va + (3 * u2 - 2 * u3) + (u3 - u2) * vb);
}
