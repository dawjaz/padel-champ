import { describe, expect, it } from 'vitest';
import { bigPoint, worthReplay } from './bigPoint';
import { newScore, type MatchScore } from './scoring';

const s = (o: Partial<MatchScore>): MatchScore => ({ ...newScore(2), ...o });

describe('big points', () => {
  it('an ordinary point and an ordinary game point are not big', () => {
    expect(bigPoint(newScore(2))).toBeNull();
    expect(bigPoint(s({ points: [3, 1] }))).toBeNull();
    expect(bigPoint(s({ points: [1, 1], games: [1, 1] }))).toBeNull();
  });
  it('a match point for either pair', () => {
    expect(bigPoint(s({ points: [3, 2], games: [1, 0] }))).toEqual({ kind: 'match', side: 0 });
    expect(bigPoint(s({ points: [0, 3], games: [0, 1] }))).toEqual({ kind: 'match', side: 1 });
    expect(bigPoint(s({ points: [3, 3], deuce: 1, advantage: 1, games: [1, 1] }))).toEqual({ kind: 'match', side: 1 });
    // 40-40 without an advantage cannot win the match yet
    expect(bigPoint(s({ points: [3, 3], deuce: 1, games: [1, 1] }))).toBeNull();
  });
  it('the Star Point: for the game, or for the match of both', () => {
    expect(bigPoint(s({ points: [3, 3], deuce: 3 }))).toEqual({ kind: 'star', side: null });
    expect(bigPoint(s({ points: [3, 3], deuce: 3, games: [1, 1] }))).toEqual({ kind: 'match', side: null });
    expect(bigPoint(s({ points: [3, 3], deuce: 3, games: [1, 0] }))).toEqual({ kind: 'match', side: 0 });
  });
  it('nothing is big after the match', () => expect(bigPoint(s({ winner: 0, games: [2, 0] }))).toBeNull());
});

describe('replays', () => {
  const p = { mine: true, won: 'game' as const, showy: false };
  it('only your own winners, and never with the scenes off', () => {
    expect(worthReplay({ ...p, mine: false, won: 'match' }, 0, 'full')).toBe(false);
    expect(worthReplay({ ...p, won: 'match' }, 0, 'off')).toBe(false);
  });
  it('the match always, a game in full, a perfect special shot once a match', () => {
    expect(worthReplay({ ...p, won: 'match' }, 3, 'short')).toBe(true);
    expect(worthReplay(p, 0, 'full')).toBe(true);
    expect(worthReplay(p, 0, 'short')).toBe(false);
    expect(worthReplay({ ...p, won: 'point' }, 0, 'full')).toBe(false);
    expect(worthReplay({ ...p, won: 'point', showy: true }, 0, 'full')).toBe(true);
    expect(worthReplay({ ...p, won: 'point', showy: true }, 1, 'full')).toBe(false);
  });
});
