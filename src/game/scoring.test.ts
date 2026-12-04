import { describe, expect, it } from 'vitest';
import { awardPoint, deuceLabel, isStarPoint, newScore, pointLabels, pointsInGame } from './scoring';
import { serveLane } from './court';

describe('scoring', () => {
  it('counts 0/15/30/40', () => {
    let s = newScore();
    expect(pointLabels(s)).toEqual(['0', '0']);
    s = awardPoint(s, 0).score;
    s = awardPoint(s, 0).score;
    s = awardPoint(s, 1).score;
    expect(pointLabels(s)).toEqual(['30', '15']);
  });

  it('wins a game from 40 and resets points', () => {
    let s = newScore();
    for (let i = 0; i < 3; i++) s = awardPoint(s, 0).score;
    const res = awardPoint(s, 0);
    expect(res.gameWon).toBe(true);
    expect(res.score.games).toEqual([1, 0]);
    expect(res.score.points).toEqual([0, 0]);
  });

  const toDeuce = (): ReturnType<typeof newScore> => {
    let s = newScore();
    for (let i = 0; i < 3; i++) {
      s = awardPoint(s, 0).score;
      s = awardPoint(s, 1).score;
    }
    return s;
  };

  it('plays advantage at the first deuce: the point after the advantage wins the game', () => {
    let s = toDeuce();
    expect(s.deuce).toBe(1);
    expect(isStarPoint(s)).toBe(false);
    expect(deuceLabel(s)).toBe('DEUCE 1');
    s = awardPoint(s, 0).score;
    expect(pointLabels(s)).toEqual(['AD', '40']);
    expect(deuceLabel(s)).toBe('ADVANTAGE YOU');
    const res = awardPoint(s, 0);
    expect(res.gameWon).toBe(true);
    expect(res.score.games).toEqual([1, 0]);
    expect(res.score.deuce).toBe(0);
  });

  it('a lost advantage goes back to deuce, and the third deuce is the Star Point', () => {
    let s = toDeuce();
    s = awardPoint(s, 0).score; // advantage 1
    s = awardPoint(s, 1).score; // deuce 2
    expect(s.deuce).toBe(2);
    expect(s.advantage).toBeNull();
    expect(pointLabels(s)).toEqual(['40', '40']);
    s = awardPoint(s, 1).score; // advantage 2
    expect(pointLabels(s)).toEqual(['40', 'AD']);
    s = awardPoint(s, 0).score; // deuce 3
    expect(isStarPoint(s)).toBe(true);
    expect(deuceLabel(s)).toBe('STAR POINT');
    const res = awardPoint(s, 1); // one point decides
    expect(res.gameWon).toBe(true);
    expect(res.score.games).toEqual([0, 1]);
  });

  it('the Star Point can be won by either side, and the next game starts clean', () => {
    let s = toDeuce();
    s = awardPoint(awardPoint(s, 0).score, 1).score;
    s = awardPoint(awardPoint(s, 1).score, 0).score;
    expect(isStarPoint(s)).toBe(true);
    const res = awardPoint(s, 0);
    expect(res.score.games).toEqual([1, 0]);
    expect(res.score.points).toEqual([0, 0]);
    expect(res.score.deuce).toBe(0);
    expect(res.score.advantage).toBeNull();
  });

  it('ends the match when a side reaches gamesToWin', () => {
    let s = newScore(2);
    for (let g = 0; g < 2; g++) {
      for (let i = 0; i < 4; i++) s = awardPoint(s, 1).score;
    }
    expect(s.winner).toBe(1);
    // No more points after the match is over.
    expect(awardPoint(s, 0).score).toBe(s);
  });
});

describe('serve side through a game', () => {
  it('counts every point of a game, also at deuce and advantage', () => {
    let s = newScore();
    expect(pointsInGame(s)).toBe(0);
    for (let i = 0; i < 3; i++) s = awardPoint(s, 0).score; // 40-0
    for (let i = 0; i < 3; i++) s = awardPoint(s, 1).score; // 40-40: 6 played
    expect(pointsInGame(s)).toBe(6);
    s = awardPoint(s, 0).score; // advantage: 7
    expect(pointsInGame(s)).toBe(7);
    s = awardPoint(s, 1).score; // deuce 2: 8
    expect(pointsInGame(s)).toBe(8);
    s = awardPoint(s, 1).score; // advantage: 9
    expect(pointsInGame(s)).toBe(9);
    s = awardPoint(s, 0).score; // deuce 3, the Star Point: 10
    expect(pointsInGame(s)).toBe(10);
  });

  it('alternates the serving side at every point, deuce included, and every new game starts from the right', () => {
    for (const side of [0, 1] as const) {
      const right = serveLane(side, 0);
      let s = newScore();
      let prev = serveLane(side, pointsInGame(s));
      expect(prev).toBe(right);
      // a long game: 3-3, then advantage and deuce back and forth
      const winners: (0 | 1)[] = [0, 1, 0, 1, 0, 1, 0, 1, 1, 0];
      for (const w of winners) {
        s = awardPoint(s, w).score;
        if (s.winner !== null || isStarPoint(s)) break;
        const lane = serveLane(side, pointsInGame(s));
        expect(lane).toBe(-prev);
        prev = lane;
      }
      // after a won game the points are zero again: the next game starts from the right
      const won = awardPoint(awardPoint(awardPoint(awardPoint(newScore(3), 0).score, 0).score, 0).score, 0);
      expect(won.gameWon).toBe(true);
      expect(serveLane(side, pointsInGame(won.score))).toBe(right);
    }
  });
});
