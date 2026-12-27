import { describe, expect, it } from 'vitest';
import { CLIPS } from './clips';
import { add, along, dot, solve, sub, type V3 } from './skeleton';

/** Where the free forearm (elbow to fingertips) goes through the racket's plane, in shares of the head's half length and half width; null: it does not. */
export function through(clip: keyof typeof CLIPS, t: number, female: boolean): number | null {
  const J = solve(along(CLIPS[clip].keys, t), { female });
  const mid = add(J.haR, J.R, 0.36), a = J.elL, b = add(J.haL, sub(J.haL, J.wrL), 0.8);
  const da = dot(sub(a, mid), J.n), db = dot(sub(b, mid), J.n);
  if (da * db >= 0) return null;
  const at: V3 = sub(add(a, sub(b, a), da / (da - db)), mid), u = dot(at, J.R), w = Math.sqrt(Math.max(0, dot(at, at) - u * u));
  return Math.hypot(u / 0.19, w / 0.16);
}

describe('the free arm and the racket', () => {
  for (const clip of Object.keys(CLIPS) as Array<keyof typeof CLIPS>) it(`${clip}: the arm never goes through the face`, () => {
    const keys = CLIPS[clip].keys, end = keys[keys.length - 1][0], bad: string[] = [];
    for (let t = 0; t <= end; t += 0.04) for (const f of [false, true]) { const k = through(clip, t, f); if (k !== null && k < 0.9) bad.push(`${t.toFixed(2)}${f ? 'f' : 'm'} ${k.toFixed(2)}`); }
    expect(bad).toEqual([]);
  });
});
