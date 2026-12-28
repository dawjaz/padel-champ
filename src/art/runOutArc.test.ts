import { describe, expect, it } from 'vitest';
import { SHOTS } from '../game/catalog';
import { landingX } from '../game/court';
import { doorShot } from '../game/point';
import { buildCoast, buildFlight, flightDuration } from './ballPath';
import { glide, runOutArc, type RunOutArc } from './runOutArc';
import { findRunOutContact, RUN_OUT_PRACTICE_STRETCH } from './runOutContact';

const shot = SHOTS.find((s) => s.id === 'smash_x3')!;

function arcs(maxStretch?: number): Array<{ arc: RunOutArc; exitMs: number; startMs: number }> {
  const out = [];
  for (const hitterSide of [0, 1] as const) for (const dir of ['cross', 'parallel'] as const) for (const fx of [-3, 0, 3]) for (const far of [0, 3]) for (const seed of [1, 2, 3]) {
    const f = buildFlight({ from: { x: fx, z: hitterSide === 0 ? 15 : 5 }, startH: 2.2, hitterSide, shot, landX: landingX(dir, 0), outcome: 'winner', seed });
    const exit = f.events.find((e) => e.kind === 'out' && Math.abs(e.x) >= 4.7 && e.t >= f.duration * 0.97);
    if (!exit) continue;
    const runSide = (1 - hitterSide) as 0 | 1;
    const sgn = Math.sign(exit.x);
    const gate = { x: sgn * 4.95, z: doorShot(runSide, { x: sgn * 5.5, z: 12 }).gate.z };
    const plan = findRunOutContact(buildCoast(f, shot.flight.spin), { runSide, from: { x: gate.x - sgn * far, z: gate.z }, per: 200, fresh: 1, maxX: 6, maxStretch });
    if (!plan) continue;
    const flightMs = flightDuration(f);
    const from = Math.max(...f.events.filter((e) => e.kind !== 'out').map((e) => e.t));
    const exitMs = (exit.t / f.duration) * flightMs;
    out.push({ arc: runOutArc({ path: f.path, flightMs, from, contact: { ...plan.contact, h: plan.h }, hitMs: exitMs + plan.hitMs, maxX: 6 }), exitMs, startMs: (from / f.duration) * flightMs });
  }
  return out;
}

describe('the flight of a ball somebody runs after', () => {
  for (const [name, all] of [['a match', arcs()], ['the practice', arcs(RUN_OUT_PRACTICE_STRETCH)]] as const) {
    it(`${name}: never stands still in the air and never jumps`, () => {
      expect(all.length).toBeGreaterThan(5);
      for (const { arc } of all) {
        let last = 0;
        for (let ms = 40; ms <= arc.hitMs + 200; ms += 20) {
          const p = arc.at(ms - 20);
          const q = arc.at(ms);
          const step = Math.hypot(q.x - p.x, q.z - p.z, q.h - p.h);
          expect(step).toBeGreaterThan(0.008); // 0.25 m/s, at the top of the arc
          expect(step).toBeLessThan(1.6);
          last = q.h;
        }
        expect(last).toBeLessThan(1.4);
      }
    });
    it(`${name}: goes up once, over the wall, and comes down where he meets it`, () => {
      for (const { arc, startMs } of all) {
        let turns = 0;
        let rising = true;
        let crossed = false;
        let top = 0;
        for (let ms = startMs + 20; ms <= arc.hitMs; ms += 10) {
          const p = arc.at(ms - 10);
          const q = arc.at(ms);
          if (q.h > p.h !== rising) { turns++; rising = !rising; }
          top = Math.max(top, q.h);
          if (!crossed && Math.abs(q.x) >= 5) { crossed = true; expect(q.h).toBeGreaterThan(3); }
        }
        expect(turns).toBe(1);
        expect(crossed).toBe(true);
        expect(top).toBeLessThan(9);
        const end = arc.at(arc.hitMs);
        expect(end.h).toBeGreaterThanOrEqual(0.45);
        expect(end.h).toBeLessThanOrEqual(1.45);
        expect(arc.bounces.length).toBeGreaterThan(0);
      }
    });
  }
  it('glide keeps the speeds of both ends and never goes back', () => {
    expect(glide(3, 9, 1, 1, 0.5)).toBeCloseTo(6);
    for (let u = 0; u < 1; u += 0.05) expect(glide(0, 1, 0.1, 1, u + 0.05)).toBeGreaterThan(glide(0, 1, 0.1, 1, u));
  });
});
