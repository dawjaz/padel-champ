import { describe, expect, it } from 'vitest';
import { hitKind, racketKind } from './sfxKind';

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
