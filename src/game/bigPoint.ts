// Which points of a match are big, and which won ones are worth seeing again. Pure, tested. They change nothing in the rules.
import type { CutMode } from '../art/cutscenes';
import { awardPoint, isStarPoint, type MatchScore } from './scoring';
import type { SideIndex } from './types';

/** `side`: who can win the match with the next point (null: a Star Point that decides only the game, for either pair). */
export interface BigPoint { kind: 'match' | 'star'; side: SideIndex | null }

/** The next point is big when it can win the match (for either pair) or is the Star Point; an ordinary game point is not, or it would wear out. */
export function bigPoint(s: MatchScore): BigPoint | null {
  if (s.winner !== null) return null;
  const wins = ([0, 1] as SideIndex[]).filter((side) => awardPoint(s, side).score.winner === side);
  if (wins.length === 1) return { kind: 'match', side: wins[0] };
  if (wins.length === 2) return { kind: 'match', side: null };
  return isStarPoint(s) ? { kind: 'star', side: null } : null;
}

export interface PlayedPoint {
  /** The hero's own winner or ace ended it. */
  mine: boolean;
  /** What the point won. */
  won: 'point' | 'game' | 'match';
  /** Hit perfectly with a Por Tres / Por Cuatro or a special shot. */
  showy: boolean;
}

/**
 * Is the point shown again? Always when the hero's own winner won the match, also when it won a game, and once a match for a perfect
 * special shot. Settings > CUTSCENES: SHORT keeps only the match, OFF none.
 */
export function worthReplay(p: PlayedPoint, showySeen: number, mode: CutMode): boolean {
  if (!p.mine || mode === 'off') return false;
  if (p.won === 'match') return true;
  if (mode === 'short') return false;
  return p.won === 'game' || (p.showy && showySeen === 0);
}
