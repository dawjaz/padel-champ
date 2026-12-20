// Title rewards: what winning the bigger tournaments gives the hero for good, and what he wears of it. Looks only, never stats, and
// never for sale. Which rewards are unlocked follows from the golden cups in the cabinet, so older saves get them too. Pure, tested.

import type { Appearance } from '../game/types';
import { CUPS, type CupShelf } from './cups';

/** The ceremony of a title: it grows with the rank. Club Cup and Regional Open have the short one, 'cup' (v0.245; before, only the usual champion cutscene). */
export type CeremonyKind = 'cup' | 'tour' | 'premier' | 'slam' | 'finals';

const KIND: Record<string, CeremonyKind> = { club: 'cup', regional: 'cup', rise: 'tour', bronze: 'tour', silver: 'tour', gold: 'tour', platinum: 'premier', p2: 'premier', p1: 'premier', major: 'slam', finals: 'finals' };

export const ceremonyOf = (division: string): CeremonyKind | null => KIND[division] ?? null;

/** The headbands of the Rise - Gold titles, one colour per rank. */
export const HEADBANDS: Record<string, string> = { rise: '#2fbf71', bronze: '#cd7f32', silver: '#e4ebf3', gold: '#f5c542' };
export const HEADBAND_IDS = Object.keys(HEADBANDS);

export type Kit = 'own' | 'champion' | 'golden';

export interface Honours {
  kit: Kit;
  /** The division whose headband is worn, or null (the kit's or the hero's own). */
  headband: string | null;
  /** The Sky Salute celebration in matches. */
  salute: boolean;
}

export const noHonours = (): Honours => ({ kit: 'own', headband: null, salute: false });

/** Golden cups of one division (all cities, all seasons). */
export const titlesIn = (shelf: CupShelf, division: string): number => CUPS.filter((c) => c.division === division).reduce((n, c) => n + (shelf[c.id]?.gold ?? 0), 0);

export interface Unlocked {
  headbands: string[];
  salute: boolean;
  champion: boolean;
  golden: boolean;
}

export function unlockedHonours(shelf: CupShelf): Unlocked {
  const won = (d: string): boolean => titlesIn(shelf, d) > 0;
  return {
    headbands: HEADBAND_IDS.filter(won),
    salute: ['platinum', 'p2', 'p1'].some(won),
    champion: won('major'),
    golden: won('finals'),
  };
}

/**
 * The first title that unlocks a reward puts it on at once: a headband for a new rank, the Sky Salute with the first Platinum /
 * Premier title, the champion's kit with the first Grand Slam (unless the golden one is worn), the golden kit with the first Finals.
 * `before` is the cabinet without the new cup.
 */
export function grantTitle(h: Honours, before: CupShelf, division: string): Honours {
  const had = unlockedHonours(before);
  switch (ceremonyOf(division)) {
    case 'tour':
      return had.headbands.includes(division) ? h : { ...h, headband: division };
    case 'premier':
      return had.salute ? h : { ...h, salute: true };
    case 'slam':
      return had.champion || h.kit === 'golden' ? h : { ...h, kit: 'champion', headband: null };
    case 'finals':
      return had.golden ? h : { ...h, kit: 'golden', headband: null };
    default:
      return h;
  }
}

const KITS: Record<Exclude<Kit, 'own'>, Partial<Appearance>> = {
  champion: { shirt: '#0b2a5b', bottom: '#ffffff', shoes: '#f5c542', headband: '#f5c542', wristband: '#f5c542', racketAccent: '#f5c542' },
  golden: { shirt: '#f5c542', bottom: '#14110a', shoes: '#ffe58a', headband: '#ffffff', wristband: '#ffffff', racket: '#f5c542', racketAccent: '#fff3b0', racketFace: 'glass' },
};

export const kitLook = (base: Appearance, kit: Kit): Appearance => (kit === 'own' ? base : { ...base, ...KITS[kit] });

/** The hero's look with what he wears of his title rewards. */
export function honourLook(base: Appearance, h: Honours): Appearance {
  const a = kitLook(base, h.kit);
  return h.headband && HEADBANDS[h.headband] ? { ...a, headband: HEADBANDS[h.headband] } : a;
}

/** A stored choice, cleaned: only what the cabinet has unlocked. */
export function sanitizeHonours(raw: unknown, shelf: CupShelf): Honours {
  const o = (raw ?? {}) as Partial<Record<string, unknown>>;
  const u = unlockedHonours(shelf);
  const kit: Kit = (o.kit === 'champion' && u.champion) || (o.kit === 'golden' && u.golden) ? (o.kit as Kit) : 'own';
  const headband = typeof o.headband === 'string' && u.headbands.includes(o.headband) ? o.headband : null;
  return { kit, headband, salute: o.salute === true && u.salute };
}
