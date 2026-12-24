import { attackStart, leadMs } from './sfxKind';
import { describe, expect, it } from 'vitest';
import { hitKind, racketKind, wallSound } from './sfxKind';

describe('racketKind', () => {
  it('uses the serve recording for a serve whatever the shot', () => {
    expect(racketKind('t_serve', true, 20)).toBe('racket_serve');
  });
  it('maps smashes to strong, spin shots to spin, touch shots to soft', () => {
    expect(racketKind('smash_x3', false, 25)).toBe('racket_strong');
    expect(racketKind('vibora', false, 22)).toBe('racket_spin');
    expect(racketKind('chiquita', false, 12)).toBe('racket_soft');
  });
  it('falls back on speed for other shots', () => {
    expect(racketKind('flat', false, 28)).toBe('racket_strong');
    expect(racketKind('volley', false, 14)).toBe('racket_soft');
  });
});

describe('hitKind', () => {
  it('maps each padel shot to its own recording', () => {
    expect(hitKind('flat', false, 28)).toBe('hit_flat');
    expect(hitKind('vibora', false, 22)).toBe('hit_vibora');
    expect(hitKind('bajada_slow', false, 18)).toBe('hit_bajada');
    expect(hitKind('dejada', false, 10)).toBe('hit_dejada');
    expect(hitKind('smash_x3', false, 30)).toBe('hit_power');
    expect(hitKind('smash_x4', false, 30)).toBe('hit_power');
    expect(hitKind('rulo', false, 30)).toBe('hit_smash');
    expect(hitKind('bandeja', false, 18)).toBe('hit_bandeja');
    expect(hitKind('lob', false, 14)).toBe('hit_lob');
    expect(hitKind('volley', false, 14)).toBe('hit_volley');
    expect(hitKind('t_serve', true, 20)).toBe('hit_serve');
  });
  it('goes by speed for an unknown shot', () => {
    expect(hitKind('new_shot', false, 30)).toBe('hit_flat');
    expect(hitKind('new_shot', false, 10)).toBe('hit_volley');
  });
});

describe('wallSound', () => {
  const FENCE = new Set(['mesh_soft', 'mesh', 'mesh_hard']);
  const GLASS = new Set(['glass_soft', 'glass', 'glass_hard']);
  it('never mixes the fence and the glass, at any speed', () => {
    for (let p = 0; p <= 1.0001; p += 0.01) {
      expect(FENCE.has(wallSound('mesh', p).sample)).toBe(true);
      expect(GLASS.has(wallSound('glass', p).sample)).toBe(true);
    }
  });
  it('plays the fence in three strengths by the ball speed and louder the harder it hits', () => {
    expect(wallSound('mesh', 0.1).sample).toBe('mesh_soft');
    expect(wallSound('mesh', 0.45).sample).toBe('mesh');
    expect(wallSound('mesh', 0.9).sample).toBe('mesh_hard');
    expect(wallSound('mesh', 0.1).volume).toBeLessThan(wallSound('mesh', 0.45).volume);
    expect(wallSound('mesh', 0.45).volume).toBeLessThan(wallSound('mesh', 0.9).volume);
  });
  it('keeps the glass as it was (three strengths, hard at 0.7)', () => {
    expect(wallSound('glass', 0.2).sample).toBe('glass_soft');
    expect(wallSound('glass', 0.5).sample).toBe('glass');
    expect(wallSound('glass', 0.7).sample).toBe('glass_hard');
  });
});

describe('sound with the picture', () => {
  it('skips the quiet before the blow, never the blow', () => {
    const rate = 1000;
    const d = new Float32Array(300).fill(0.01);
    for (let i = 90; i < 200; i++) d[i] = 0.8;
    expect(attackStart(d, rate)).toBeCloseTo(0.088);
    expect(attackStart(new Float32Array(300).fill(0.5), rate)).toBe(0);
    expect(attackStart(new Float32Array(300), rate)).toBe(0);
  });
  it('knows the delay of the device, or guesses a phone speaker', () => {
    expect(leadMs(0.06, 0.01)).toBeCloseTo(78);
    expect(leadMs(undefined, undefined)).toBeCloseTo(38);
    expect(leadMs(0, 0.01)).toBeCloseTo(48);
    expect(leadMs(0.6, 0)).toBe(250);
  });
});
