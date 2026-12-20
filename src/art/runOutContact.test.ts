import { describe, expect, it } from 'vitest';
import { SHOTS } from '../game/catalog';
import { landingX } from '../game/court';
import { doorShot } from '../game/point';
import { buildCoast, buildFlight, TIME_SCALE, type Coast } from './ballPath';
import { findRunOutContact, firstBounceT, RUN_OUT_MAX_STRETCH, RUN_OUT_PRACTICE_STRETCH } from './runOutContact';

const shot = SHOTS.find((s) => s.id === 'smash_x3')!;
const DT = 0.02;

/** A ball falling outside the side wall: down to the ground at `tBounce`, then up again (a bounce event), x = 5.8, z = 12 (near side). */
function fallAndRebound(tBounce: number): Coast {
  const path = [];
  const events = [{ kind: 'bounce' as const, t: tBounce, x: 5.8, z: 12, h: 0 }];
  for (let i = 0; i <= 120; i++) {
    const t = i * DT;
    const h = t < tBounce ? 3 * (1 - t / tBounce) ** 2 : 1.6 * Math.sin(Math.min(1, (t - tBounce) / 0.6) * Math.PI);
    path.push({ t, x: 5.8, z: 12, h });
  }
  return { path, events, duration: 120 * DT };
}
const opts = { runSide: 0 as const, from: { x: 4.95, z: 10.75 }, per: 264, fresh: 1, maxX: 6 };

describe('run-out contact: the ball must be taken out of the air, before it bounces outside', () => {
  it('the first bounce of a coast is where the playable part ends', () => {
    expect(firstBounceT(fallAndRebound(0.6))).toBeCloseTo(0.6);
    expect(firstBounceT({ path: [], events: [], duration: 0 })).toBe(Infinity);
  });

  it('a runner who cannot reach the ball on its descent gets NO contact on the rebound (the old behaviour)', () => {
    const coast = fallAndRebound(0.5);
    // the rebound rises through 0.5-1.4 m after t = 0.5: the old loop would have met the ball there
    expect(coast.path.some((s) => s.t > 0.5 && s.h >= 0.5 && s.h <= 1.4)).toBe(true);
    expect(findRunOutContact(coast, opts)).toBeNull();
  });

  it('a runner who is in time meets it on the way down, in the hitting window', () => {
    const coast = fallAndRebound(1.4);
    const plan = findRunOutContact(coast, opts);
    expect(plan).not.toBeNull();
    const t = plan!.hitMs / plan!.stretch / (TIME_SCALE * 1000);
    expect(t).toBeLessThan(1.4);
    const at = coast.path.find((s) => Math.abs(s.t - t) < DT / 2)!;
    expect(at.h).toBeGreaterThanOrEqual(0.5);
    expect(at.h).toBeLessThanOrEqual(1.4);
  });

  it('real Por Tres flights: the contact is never after the first bounce outside, for slow and fast runners, both sides', () => {
    let offered = 0;
    let flights = 0;
    for (const hitterSide of [0, 1] as const) for (const dir of ['cross', 'parallel'] as const) for (const defIdx of [0, 1]) for (const fx of [-3, 0, 3]) for (const speed of [5, 8]) for (const seed of [1, 2]) {
      const f = buildFlight({ from: { x: fx, z: hitterSide === 0 ? 15 : 5 }, startH: 2.2, hitterSide, shot, landX: landingX(dir, defIdx), outcome: 'winner', seed });
      const exit = f.events.find((e) => e.kind === 'out' && Math.abs(e.x) >= 4.7 && e.t >= f.duration * 0.97);
      if (!exit) continue;
      flights++;
      const coast = buildCoast(f, shot.flight.spin);
      const runSide = (1 - hitterSide) as 0 | 1;
      const sgn = Math.sign(exit.x) || 1;
      const from = { x: sgn * 4.95, z: doorShot(runSide, { x: sgn * 5.5, z: 12 }).gate.z };
      const per = 0.88 * Math.max(220, Math.min(360, 300 - 12 * (speed - 5)));
      const plan = findRunOutContact(coast, { runSide, from, per, fresh: 1, maxX: 6 });
      if (!plan) continue;
      offered++;
      const t = plan.hitMs / plan.stretch / (TIME_SCALE * 1000);
      expect(t).toBeLessThan(firstBounceT(coast));
    }
    expect(flights).toBeGreaterThan(40);
    expect(offered).toBeGreaterThan(0.4 * flights); // a fast runner still gets most of them
  });
});

describe('run-out contact: the practice is more generous', () => {
  it('a runner who is a little too far for the match gets a contact with the practice stretch', () => {
    const coast = fallAndRebound(1.0);
    const far = { ...opts, from: { x: 4.95, z: 11 } };
    expect(RUN_OUT_PRACTICE_STRETCH).toBeGreaterThan(RUN_OUT_MAX_STRETCH);
    expect(findRunOutContact(coast, far)).toBeNull();
    const plan = findRunOutContact(coast, { ...far, maxStretch: RUN_OUT_PRACTICE_STRETCH });
    expect(plan).not.toBeNull();
    expect(plan!.stretch).toBeGreaterThan(RUN_OUT_MAX_STRETCH);
    expect(plan!.stretch).toBeLessThanOrEqual(RUN_OUT_PRACTICE_STRETCH);
  });
});
