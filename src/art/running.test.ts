import { solve } from './human/skeleton';
import { toPose } from './human/spec';
import { POSES } from './toon/character';
import { describe, expect, it } from 'vitest';
import { gait, gazeAt, lookInto, NECK, neckTurn, netYaw, OPEN_TO_BALL, runPose, runYaw, SIDEWAYS, waitYaw, WAIT_TURN, wrap, yawTo, type Run } from './running';

const run = (o: Partial<Run>): Run => ({ side: 0, dx: 0, dz: 5, t: 0.4, chasing: true, hits: true, ballX: 0, ballZ: -8, ...o });
const near = (a: number, b: number): void => expect(Math.abs(wrap(a - b))).toBeLessThan(1e-6);

describe('turning while running', () => {
  it('who runs for the ball looks where he runs, and turns to the net for the blow', () => {
    for (const side of [0, 1] as const) for (let a = -3; a < 3; a += 0.3) {
      const dx = Math.sin(a) * 5, dz = Math.cos(a) * 5;
      near(runYaw(run({ side, dx, dz, ballX: dx, ballZ: dz })), a);
      // with the ball behind him he turns a shoulder to it, never more than 35 degrees off his way
      expect(Math.abs(wrap(runYaw(run({ side, dx, dz, ballX: -dx, ballZ: -dz })) - a))).toBeLessThan(0.62);
      near(runYaw(run({ side, dx, dz, t: 0.9 })), netYaw(side));
      near(runYaw(run({ side, dx: dx / 5, dz: dz / 5 })), netYaw(side));
    }
  });
  it('who covers never turns his back on the ball, wherever he and the ball are', () => {
    for (const side of [0, 1] as const) for (let a = -3.1; a < 3.1; a += 0.17) for (let b = -3.1; b < 3.1; b += 0.13) {
      const y = runYaw(run({ side, chasing: false, dx: Math.sin(a) * 4, dz: Math.cos(a) * 4, ballX: Math.sin(b) * 6, ballZ: Math.cos(b) * 6 }));
      expect(Math.abs(wrap(y - b))).toBeLessThanOrEqual(OPEN_TO_BALL + 1e-6);
    }
  });
  it('waiting: to the net while the ball is there, and he only opens a little to it, also when it is behind him', () => {
    for (const side of [0, 1] as const) {
      let now = netYaw(side);
      for (let b = netYaw(side); b < netYaw(side) + 7; b += 0.05) {
        const y = waitYaw(side, Math.sin(b) * 6, Math.cos(b) * 6, now), off = Math.abs(wrap(b - netYaw(side)));
        if (off < 1.3) expect(Math.abs(wrap(y - netYaw(side)))).toBeLessThanOrEqual(WAIT_TURN + 1e-6);
        expect(Math.abs(wrap(y - netYaw(side)))).toBeLessThanOrEqual(SIDEWAYS + 1e-6);
        now = y;
      }
    }
  });
  it('the legs fit the way: forward, aside, back', () => {
    expect(gait(Math.PI, yawTo(0, -1))).toBe('run');
    expect(gait(Math.PI, yawTo(1, 0))).toBe('side');
    expect(gait(Math.PI, yawTo(0, 1))).toBe('back');
    for (let a = -3; a < 3; a += 0.5) expect(runPose(a, 1, 2.3).pose3).toBeTruthy();
  });
  it('the head: calm with the ball at the racket, a part of the way for a ball far off, up to a lob', () => {
    expect(gazeAt(0, 4, 5).up).toBeGreaterThan(0.4);
    expect(gazeAt(0, 4, 1.2).up).toBe(0);
    for (let b = -3.1; b < 3.1; b += 0.1) {
      expect(Math.abs(neckTurn(0, { yaw: b, far: 1 }, false))).toBeLessThanOrEqual(NECK.near);
      expect(Math.abs(neckTurn(0, { yaw: b, far: 7 }, false))).toBeLessThanOrEqual(NECK.wait);
      // never past the ball, never away from it
      expect(neckTurn(0, { yaw: b, far: 7 }, true) * b).toBeGreaterThanOrEqual(0);
      expect(Math.abs(neckTurn(0, { yaw: b, far: 7 }, true))).toBeLessThanOrEqual(Math.abs(b));
    }
    expect(neckTurn(0, { yaw: 0.2, far: 7 }, false)).toBeCloseTo(0);
    // who waits facing the net never shows his face in profile, whatever the ball does (draw.ts: from 1.85 on he is seen from behind)
    for (let b = -3.1; b < 3.1; b += 0.1) {
      const y = waitYaw(0, Math.sin(b) * 6, Math.cos(b) * 6), n = neckTurn(y, { yaw: b, far: 6 }, false);
      expect(Math.abs(wrap(y + n))).toBeGreaterThan(1.95);
    }
    for (const spec of [POSES.ready, POSES.fhPrep, runPose(0, 0, 1.1)]) for (const turn of [-0.6, 0, 0.6]) {
      // (a neck has its limit when the shoulders are turned the other way)
      if (Math.abs(turn - toPose(spec).cy) > 1.2) continue;
      const f = solve(lookInto(toPose(spec), turn, 0.4, 1)).mH[2];
      expect(Math.abs(wrap(Math.atan2(f[0], f[2]) - turn))).toBeLessThan(0.3);
      expect(Math.abs(Math.asin(f[1]) - 0.4)).toBeLessThan(0.05);
    }
  });
});
