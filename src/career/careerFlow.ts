// Profile-level career actions: entering an event, reporting a match, finishing a tournament, the partner. Pure, tested.

import { award, levelOf, type Profile, type Reward } from './profile';
import { closeSeason } from './seasonEnd';
import { advanceWeek, entryProblem, eventById, eventName, HISTORY_LIMIT, partnerById, type CalendarEvent } from './season';
import { cupOfEvent, recordCup, unclaimed, type CupKind } from './cups';
import { afterTitle } from './wardrobe';
import { ceremonyOf, grantTitle, titlesIn, unlockedHonours, type CeremonyKind } from './honours';
import { buildBracket, divisionById, prizeFor, type Bracket, type Prize } from './tournament';

/** The bracket of the tournament in progress, or null. */
export function activeBracket(p: Profile): Bracket | null {
  const a = p.career.active;
  const event = a ? eventById(a.eventId) : undefined;
  return a && event ? buildBracket(event.division, a.seed, a.results) : null;
}

/** True while a tournament is in progress: the hero, gear, shop and partner are locked until it ends. */
export const tournamentActive = (p: Profile): boolean => p.career.active !== null;

export const entryCheck = (p: Profile, event: CalendarEvent): string | null => entryProblem(p.career, levelOf(p.xp), p.coins, event);

/** Pays the fee and starts the tournament (`seed` makes the draw), or returns null when the hero cannot enter. */
export function enterEvent(p: Profile, eventId: string, seed: number): Profile | null {
  const event = eventById(eventId);
  if (!event || entryCheck(p, event) !== null) return null;
  const div = divisionById(event.division)!;
  return { ...p, coins: p.coins - div.fee, career: { ...p.career, active: { eventId, seed: Math.floor(seed), results: [] } } };
}

export interface Finished {
  profile: Profile;
  event: string;
  roundsWon: number;
  champion: boolean;
  prize: Prize;
  /** XP and coins of the matches of this tournament, paid out now together with the prize. */
  matches: Reward;
  /** The cup won (gold) or lost in the final (silver), if the event has one. */
  cup?: { id: string; city: string; division: string; kind: CupKind };
  /** Cup challenges completed by this cup, paid out already. */
  cupBonuses: Array<{ id: string; name: string; coins: number; packs: Record<string, number> }>;
  /** Lost in the final (the runner-up), as opposed to out before it. */
  lostFinal: boolean;
  /** A title from PT Rise up has its ceremony. `first`: this title unlocked its reward. `season` and `rankPoints`: at the moment of the win. */
  ceremony?: { kind: CeremonyKind; division: string; city: string; first: boolean; season: number; rankPoints: number };
}

/** Ends the tournament: prizes, ranking points, history, and the week moves on. */
function finish(p: Profile, bracket: Bracket): Finished {
  const a = p.career.active!;
  const event = eventById(a.eventId)!;
  const prize = prizeFor(bracket.division, bracket.roundsWon);
  const champion = bracket.status === 'won';
  // The matches of the tournament paid nothing until now: they are paid out here, so level ups and free packs come after it.
  const matches: Reward = { xp: a.pending?.xp ?? 0, coins: a.pending?.coins ?? 0 };
  let next = award(p, { xp: prize.xp + matches.xp, coins: prize.coins + matches.coins });
  if (prize.pack) {
    next = { ...next, inventory: { ...next.inventory, packs: { ...next.inventory.packs, [prize.pack]: (next.inventory.packs[prize.pack] ?? 0) + 1 } } };
  }
  // The cup: gold for the title, silver for the lost final (not for a withdrawal before it). Sets of golds pay a bonus once.
  const reachedFinal = a.results.length === bracket.roundNames.length;
  const kind: CupKind | null = champion ? 'gold' : bracket.status === 'lost' && reachedFinal ? 'silver' : null;
  const cupDef = cupOfEvent(event.city, event.division);
  const cup = cupDef && kind ? { id: cupDef.id, city: cupDef.city, division: cupDef.division, kind } : undefined;
  const cupBonuses: Finished['cupBonuses'] = [];
  const kindOfShow = champion ? ceremonyOf(event.division) : null;
  let first = false;
  if (cup && kindOfShow) {
    // the title rewards: looks only, put on with the first title that unlocks them
    const had = unlockedHonours(next.cups);
    first = kindOfShow === 'tour' || kindOfShow === 'cup' ? titlesIn(next.cups, event.division) === 0 : kindOfShow === 'premier' ? !had.salute : kindOfShow === 'slam' ? !had.champion : !had.golden;
    const honours = grantTitle(next.honours, next.cups, event.division);
    next = { ...next, honours, wardrobe: afterTitle(next.wardrobe, next.honours, honours) };
  }
  if (cup) {
    next = { ...next, cups: recordCup(next.cups, cup.id, cup.kind, next.career.season) };
    for (const ch of unclaimed(next.cups, next.cupClaims)) {
      const packs = { ...next.inventory.packs };
      for (const [id, n] of Object.entries(ch.packs)) packs[id] = (packs[id] ?? 0) + n;
      next = { ...next, coins: next.coins + ch.coins, cupClaims: [...next.cupClaims, ch.id], inventory: { ...next.inventory, packs } };
      cupBonuses.push({ id: ch.id, name: ch.name, coins: ch.coins, packs: ch.packs });
    }
  }
  next = { ...next, inventory: { ...next.inventory, queued: [] } }; // a boost picked for a match that was never played stays in the bag
  const history = [...next.career.history, { season: next.career.season, event: eventName(event), division: event.division, roundsWon: bracket.roundsWon, champion }].slice(-HISTORY_LIMIT);
  const log = { events: next.career.log.events + 1, titles: next.career.log.titles + (champion ? 1 : 0), finals: next.career.log.finals + (reachedFinal ? 1 : 0), rankGained: next.career.log.rankGained + prize.rank };
  const pre = { ...next.career, active: null, rankPoints: next.career.rankPoints + prize.rank, titles: next.career.titles + (champion ? 1 : 0), history, log };
  next = { ...next, career: advanceWeek(pre) };
  next = closeSeason(next, pre);
  return { profile: next, event: eventName(event), roundsWon: bracket.roundsWon, champion, prize, matches, cup, cupBonuses, lostFinal: !champion && bracket.status === 'lost' && reachedFinal, ...(kindOfShow ? { ceremony: { kind: kindOfShow, division: event.division, city: event.city, first, season: pre.season, rankPoints: pre.rankPoints } } : {}) };
}

export interface Reported {
  profile: Profile;
  /** Set when the tournament is over (the hero lost or won the final). */
  finished?: Finished;
}

/** The hero's match of the current round is over; its reward is kept until the tournament ends. */
export function reportMatch(p: Profile, won: boolean, reward: Reward = { xp: 0, coins: 0 }): Reported {
  const a = p.career.active;
  if (!a) return { profile: p };
  const pending = { xp: (a.pending?.xp ?? 0) + reward.xp, coins: (a.pending?.coins ?? 0) + reward.coins };
  const next: Profile = { ...p, career: { ...p.career, active: { ...a, results: [...a.results, won], pending } } };
  const bracket = activeBracket(next)!;
  if (bracket.status === 'active') return { profile: next };
  const finished = finish(next, bracket);
  return { profile: finished.profile, finished };
}

/** Leaves the tournament: the prize for the rounds won so far, then the week moves on. */
export function withdraw(p: Profile): Finished | null {
  const bracket = activeBracket(p);
  if (!bracket) return null;
  return finish(p, { ...bracket, status: 'lost' });
}

/** Skips a week without playing (only with no tournament in progress). */
export function skipWeek(p: Profile): Profile {
  if (p.career.active) return p;
  return closeSeason({ ...p, career: advanceWeek(p.career) }, p.career);
}

export function buyPartner(p: Profile, id: string): Profile | null {
  const def = partnerById(id);
  if (!def || p.career.partners.includes(id) || p.coins < def.price || levelOf(p.xp) < def.minLevel) return null;
  return { ...p, coins: p.coins - def.price, career: { ...p.career, partners: [...p.career.partners, id], partnerId: id } };
}

export function choosePartner(p: Profile, id: string): Profile {
  return p.career.partners.includes(id) ? { ...p, career: { ...p.career, partnerId: id } } : p;
}
