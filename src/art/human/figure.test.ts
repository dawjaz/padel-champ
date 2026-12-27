import { describe, expect, it } from 'vitest';
import { REST } from '../rig';
import { POSES } from '../toon/character';
import { racketOf, yawOf } from './figure';

describe('figure', () => {
  it('at ease the racket hangs by the side, away from the face', () => {
    const r = racketOf(REST, yawOf('front'));
    expect(r.face[1]).toBeGreaterThan(190);
    expect(r.face[0]).toBeLessThan(80);
  });
  it('is right-handed from the front and from behind', () => {
    expect(racketOf(POSES.fhHit, yawOf('front')).face[0]).toBeLessThan(60);
    expect(racketOf(POSES.fhHit, yawOf('back')).face[0]).toBeGreaterThan(140);
  });
  it('a smash meets the ball above the head', () => {
    expect(racketOf(POSES.smashHit, yawOf('back')).face[1]).toBeLessThan(0);
  });
});
