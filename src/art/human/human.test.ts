import { describe, expect, it } from 'vitest';
import { CLIPS } from './clips';
import { Motion } from './motion';
import { angleAt, apply, BONE, clamp, dot, len, norm, solve, sub, type Joints, type Pose, type V3 } from './skeleton';
import { toPose } from './spec';
import { mixPose, POSES, runFrame, shuffleFrame, type PoseSpec } from '../toon/character';
import { celebrateSteps, disappointSteps, fistSteps, frustrationSteps, highFiveSteps, lungePose, Rig, skySaluteSteps, smashSteps, splitSteps, strokeSteps, tiredSteps, type Step } from '../rig';

const DEG = 180 / Math.PI;
/** What a body can do: bones keep their length, an elbow opens to straight and never beyond, a knee bends forwards only. */
function human(J: Joints, what: string): void {
  for (const [a, b, l] of [[J.shR, J.elR, BONE.upper], [J.elR, J.wrR, BONE.fore], [J.shL, J.elL, BONE.upper], [J.elL, J.wrL, BONE.fore], [J.hipR, J.knR, BONE.thigh], [J.knR, J.anR, BONE.shin], [J.hipL, J.knL, BONE.thigh], [J.knL, J.anL, BONE.shin]] as Array<[V3, V3, number]>) expect(Math.abs(len(sub(a, b)) - l), what).toBeLessThan(1e-6);
  for (const [s, e, w] of [[J.shR, J.elR, J.wrR], [J.shL, J.elL, J.wrL]]) expect(angleAt(s, e, w) * DEG, `${what} elbow folded`).toBeGreaterThan(24);
  const fw = apply(J.mP, [0, 0, 1]);
  for (const [h, k, a, side] of [[J.hipR, J.knR, J.anR, -1], [J.hipL, J.knL, J.anL, 1]] as Array<[V3, V3, V3, number]>) {
    const u = norm(sub(a, h)), d = sub(k, h), off: V3 = [d[0] - u[0] * dot(d, u), d[1] - u[1] * dot(d, u), d[2] - u[2] * dot(d, u)];
    if (len(off) > 0.04) { const o = norm(off); expect(o[0] * fw[0] + o[2] * fw[2], `${what} knee ${side}`).toBeGreaterThan(-0.15); }
  }
}
const jointsAt = (J: Joints): Record<string, V3> => ({ elR: J.elR, elL: J.elL, knR: J.knR, knL: J.knL, wrR: J.wrR, wrL: J.wrL });

describe('human joints', () => {
  for (const [name, clip] of Object.entries(CLIPS)) it(`${name}: joints of a body, no jumps`, () => {
    const m = new Motion(); for (let i = 0; i < 30; i++) m.update(1 / 60);
    m.play(clip);
    let last = jointsAt(m.joints), top = 0, topName = '';
    for (let i = 0; i < 60 * 4.4; i++) {
      const J = m.update(1 / 60), now = jointsAt(J); human(J, `${name} ${(i / 60).toFixed(2)}`);
      for (const k of Object.keys(now)) { const v = len(sub(now[k], last[k])) * 60; if (v > top) { top = v; topName = `${k} ${(i / 60).toFixed(2)}`; } }
      last = now;
    }
    // a hand in a smash is the fastest thing a player does (about 12 m/s); everything else is slower
    expect(top, topName).toBeLessThan(name === 'smash' ? 14 : 7.5);
  });
  const steps: Record<string, Step[]> = { fh: strokeSteps('fh', 0.6), fhHigh: strokeSteps('fh', 1.6), bh: strokeSteps('bh', 0.4), ov: strokeSteps('ov'), fhv: strokeSteps('fhv', 1.2), bhv: strokeSteps('bhv', 0.8), lunge: strokeSteps('fh', 0.4, lungePose(POSES.ready, 1, 1)), smash: smashSteps(330), split: splitSteps(), fist: fistSteps(), five: highFiveSteps(1), fiveL: highFiveSteps(-1), head: frustrationSteps(), slump: disappointSteps(), tired: tiredSteps(), salute: skySaluteSteps(), arms: celebrateSteps(true) };
  for (const [name, st] of Object.entries(steps)) it(`match: ${name}`, () => {
    const r = new Rig(); r.play(0, st); const end = st.reduce((a, s) => a + s[0], 0);
    for (let t = 0; t < end + 100; t += 16) human(solve(toPose(r.update(t, 16))), `${name} ${t}`);
  });
  it('run and side step at every frame', () => {
    for (let f = 0; f < 8; f += 0.25) { human(solve(toPose(runFrame(f))), `run ${f}`); human(solve(toPose(runFrame(f, false))), `run away ${f}`); human(solve(toPose(shuffleFrame(f / 2, 1, 1))), `shuffle ${f}`); }
  });
  it('a hand anywhere in reach keeps the elbow low, back or outside, never through the chest', () => {
    for (let x = -0.6; x < 0.35; x += 0.12) for (let y = 0.75; y < 1.85; y += 0.12) for (let z = 0.1; z < 0.55; z += 0.12) {
      const p: Pose = { ...toPose(POSES.ready), on: 0, rh: [x, y, z], cy: 0, py: 0, cp: 0.05, pp: 0 }, J = solve(p);
      const c = sub(J.elR, J.chest), l: V3 = [dot(c, J.mC[0]), dot(c, J.mC[1]), dot(c, J.mC[2])];
      if (Math.hypot(l[0], l[2] / 0.7) < 0.085 && Math.abs(l[1]) < 0.12) throw new Error(`elbow in the chest at ${[x, y, z].map((v) => v.toFixed(2))}`);
    }
    expect(clamp(2, 0, 1)).toBe(1);
  });
  it('mixing a pose with and without a skeleton stays between them', () => {
    const flat: PoseSpec = { ...POSES.ready, pose3: undefined }, m = mixPose(POSES.fhHit, flat, 0.5);
    expect(m.pose3).toBeDefined(); human(solve(toPose(m)), 'mix');
  });
});
