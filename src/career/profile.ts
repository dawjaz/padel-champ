// The hero's career profile: XP, level, coins and the skill points spent on the seven attributes. Pure (no Phaser), tested.
// All numbers live in src/data/levels.json.

import { dressed, newWardrobe, type Wardrobe } from './wardrobe';
import { noHonours, sanitizeHonours, type Honours } from './honours';
import levels from '../data/levels.json';
import playersData from '../data/players.json';
import { cleanName, MAX_NAME, MAX_NICK } from '../game/names';
import packsData from '../data/packs.json';
import { newCareer, sanitizeCareer, type Career } from './season';
import { applyLook, gearBonus, legacyRefund, newInventory, sanitizeInventory, syncUnlocks, type Boost, type Inventory } from './gear';
import { newCamp, sanitizeCamp, type CampState } from './camp';
import { emptyShelf, sanitizeClaims, sanitizeShelf, type CupShelf } from './cups';
import { gutsFor, statFromShown, STAT_KEYS } from '../game/attributes';
import { SPECIALS } from '../game/catalog';
import type { Appearance, Gender, PlayerDef, StatKey } from '../game/types';

/** The side of the court the hero plays on, as the TV camera sees it: left (lane 0) or right (lane 1). */
export type HeroSide = 'left' | 'right';

export type Alloc = Record<StatKey, number>;

export interface Profile {
  /** The hero's name and nickname (the player can change both). */
  name: string;
  nick: string;
  /** Male or female hero: the look and the default name (see `HERO_DEFAULTS`). */
  gender: Gender;
  /** The preferred side of the court (can be changed before every match). */
  heroSide: HeroSide;
  xp: number;
  coins: number;
  /** Skill points put into each attribute (on top of `levels.startStat`), on the shown 1-20 scale. */
  alloc: Alloc;
  /** The attribute scale of `alloc`: 20 since v0.162 (older saves had none and a 1-10 scale; `sanitizeProfile` converts them). */
  statScale: 20;
  /** Gear, consumables (see gear.ts). */
  inventory: Inventory;
  /** The cup cabinet and the cup challenges already paid (see cups.ts). */
  cups: CupShelf;
  cupClaims: string[];
  /** What he wears of his title rewards (see honours.ts). */
  honours: Honours;
  /** What he wears of the bought looks (see wardrobe.ts). */
  wardrobe: Wardrobe;
  /** The training camp: tries this week, best stars, fragments (see camp.ts). */
  camp: CampState;
  /** Calendar, ranking, the tournament in progress and the partner (see season.ts). */
  career: Career;
}

export interface MatchSummary {
  won: boolean;
  /** Points won / lost by the hero's team. */
  pointsWon: number;
  pointsLost: number;
  /** Longest rally of the match, in hits. */
  longestRally: number;
}

export interface Reward {
  xp: number;
  coins: number;
}

export const emptyAlloc = (): Alloc => Object.fromEntries(STAT_KEYS.map((k) => [k, 0])) as Alloc;

const BASE_HERO = playersData.you[0];
export const DEFAULT_NAME = BASE_HERO.name;
export const DEFAULT_NICK = BASE_HERO.nick;

export const HERO_DEFAULTS = playersData.heroDefaults as Record<Gender, { name: string; nick: string; hairStyle: Appearance['hairStyle'] }>;

/** The hero's look: the base look of the hero in the chosen gender, with the colours of the equipped gear. */
export const heroLook = (p: Pick<Profile, 'gender' | 'inventory'> & Partial<Pick<Profile, 'honours' | 'wardrobe'>>, base: Appearance = BASE_HERO.appearance as Appearance): Appearance =>
  dressed(applyLook({ ...base, gender: p.gender, hairStyle: HERO_DEFAULTS[p.gender].hairStyle }, p.inventory), p.honours ?? noHonours(), p.wardrobe ?? newWardrobe());

/** The lane (player index in the team, 0 = left, 1 = right) the hero plays in. */
export const heroLane = (p: Pick<Profile, 'heroSide'>): number => (p.heroSide === 'right' ? 1 : 0);

/** Switches the hero's gender; a name or nickname that is still the default of the other gender becomes the default of the new one. */
export function withGender(p: Profile, gender: Gender): Profile {
  if (p.gender === gender) return p;
  const from = HERO_DEFAULTS[p.gender];
  const to = HERO_DEFAULTS[gender];
  return { ...p, gender, name: p.name === from.name ? to.name : p.name, nick: p.nick === from.nick ? to.nick : p.nick };
}

export const newProfile = (): Profile => ({ name: DEFAULT_NAME, nick: DEFAULT_NICK, gender: 'male', heroSide: 'left', cups: emptyShelf(), honours: noHonours(), wardrobe: newWardrobe(), cupClaims: [], camp: newCamp(), xp: 0, coins: 0, alloc: emptyAlloc(), statScale: 20, inventory: newInventory(), career: newCareer() });

/** The special shots the hero has unlocked at his level (in the order they unlock). */
export const unlockedSpecials = (level: number): string[] =>
  [...SPECIALS].sort((a, b) => (a.unlockLevel ?? 0) - (b.unlockLevel ?? 0)).filter((s) => level >= (s.unlockLevel ?? 0)).map((s) => s.id);


/**
 * Total XP needed to reach `level` (level 1 = 0). Up to `xpLateFrom` the total is `xpBase * (level - 1) ^ xpExp`; from there on
 * the step to every next level also grows by `xpLateGrowth` per level (+8% on 10 -> 11, +16% on 11 -> 12, ...), so the top levels
 * take clearly longer.
 */
export function xpToReach(level: number): number {
  let total = 0;
  for (let l = 2; l <= level; l++) {
    const step = levels.xpBase * (Math.pow(l - 1, levels.xpExp) - Math.pow(l - 2, levels.xpExp));
    total += step * (1 + levels.xpLateGrowth * Math.max(0, l - levels.xpLateFrom));
  }
  return Math.round(total);
}

export function levelOf(xp: number): number {
  let level = 1;
  while (level < levels.maxLevel && xp >= xpToReach(level + 1)) level++;
  return level;
}

/** Progress inside the current level, 0..1 (1 at the max level). */
export function levelProgress(xp: number): number {
  const level = levelOf(xp);
  if (level >= levels.maxLevel) return 1;
  const lo = xpToReach(level);
  return (xp - lo) / (xpToReach(level + 1) - lo);
}

/**
 * Highest value one attribute may have at this level (before gear). The cap rises every `levelsPerCap` levels and the new room opens
 * ON the level itself (5, 10, 15, ...), so a hero who reaches level 5 can spend the points that were waiting.
 */
export const statCap = (level: number): number =>
  Math.min(levels.statMax, levels.capBase + Math.floor(Math.max(1, level) / levels.levelsPerCap));

/** The next level at which the cap rises (null once the cap is at its maximum). */
export const nextCapLevel = (level: number): number | null =>
  statCap(level) >= levels.statMax ? null : (Math.floor(Math.max(1, level) / levels.levelsPerCap) + 1) * levels.levelsPerCap;

/** Skill points earned up to this level; never more than the attributes can take at the top. */
export const pointsEarned = (level: number): number =>
  Math.min(levels.startPoints + (Math.max(1, level) - 1) * levels.pointsPerLevel, STAT_KEYS.length * (levels.statMax - levels.startStat));

export const pointsSpent = (alloc: Alloc): number => STAT_KEYS.reduce((n, k) => n + alloc[k], 0);

export const freePoints = (p: Profile): number => pointsEarned(levelOf(p.xp)) - pointsSpent(p.alloc);

export const statValue = (p: Profile, key: StatKey): number => levels.startStat + p.alloc[key];

export function canSpend(p: Profile, key: StatKey): boolean {
  return freePoints(p) > 0 && statValue(p, key) < statCap(levelOf(p.xp));
}

export function spend(p: Profile, key: StatKey): Profile {
  return canSpend(p, key) ? { ...p, alloc: { ...p.alloc, [key]: p.alloc[key] + 1 } } : p;
}

export const canUnspend = (p: Profile, key: StatKey): boolean => p.alloc[key] > 0;

/** Takes one skill point back from a stat (never below the starting value). */
export function unspend(p: Profile, key: StatKey): Profile {
  return canUnspend(p, key) ? { ...p, alloc: { ...p.alloc, [key]: p.alloc[key] - 1 } } : p;
}

/** Takes the whole allocation back (free for now; a cost can come with the shop). */
export const respec = (p: Profile): Profile => ({ ...p, alloc: emptyAlloc() });

export function matchReward(m: MatchSummary): Reward {
  const r = levels.reward;
  const rallyBonus = Math.max(0, m.longestRally - r.rallyHitsFrom + 1) * r.xpPerRallyHit;
  return {
    xp: r.xpPlayed + (m.won ? r.xpWin : 0) + m.pointsWon * r.xpPerPoint + Math.min(rallyBonus, 20),
    coins: r.coinsPlayed + (m.won ? r.coinsWin : 0) + m.pointsWon * r.coinsPerPoint,
  };
}

export function award(p: Profile, r: Reward): Profile {
  const xp = p.xp + r.xp;
  const gained = levelOf(xp) - levelOf(p.xp);
  const inv = syncUnlocks(p.inventory, levelOf(xp));
  // Every level up brings one free pack.
  const packs = gained > 0 ? { ...inv.packs, [packsData.levelUpPack]: (inv.packs[packsData.levelUpPack] ?? 0) + gained } : inv.packs;
  return { ...p, xp, coins: p.coins + r.coins, inventory: { ...inv, packs } };
}

/**
 * Fits wanted skill points under a per-attribute limit and a total budget. When the total is too big every attribute gives up
 * points in proportion (the largest remainders keep one more), so no attribute loses everything just because it comes last.
 */
export function fitAlloc(want: Alloc, perStat: number, budget: number): Alloc {
  const lim = Math.max(0, perStat);
  const clamped = Object.fromEntries(STAT_KEYS.map((k) => [k, Math.max(0, Math.min(lim, Math.floor(want[k] ?? 0)))])) as Alloc;
  const sum = STAT_KEYS.reduce((n, k) => n + clamped[k], 0);
  const room = Math.max(0, Math.floor(budget));
  if (sum <= room) return clamped;
  const share = STAT_KEYS.map((k) => ({ k, exact: (clamped[k] * room) / sum }));
  const out = Object.fromEntries(share.map(({ k, exact }) => [k, Math.floor(exact)])) as Alloc;
  let left = room - STAT_KEYS.reduce((n, k) => n + out[k], 0);
  for (const { k } of [...share].sort((a, b) => (b.exact - Math.floor(b.exact)) - (a.exact - Math.floor(a.exact)))) {
    if (left <= 0) break;
    out[k]++;
    left--;
  }
  return out;
}

/** Makes a stored profile safe: whole numbers, nothing above the level cap, never more points than earned. */
export function sanitizeProfile(raw: unknown): Profile {
  const o = (raw ?? {}) as Partial<Record<string, unknown>>;
  const n = (v: unknown): number => (typeof v === 'number' && Number.isFinite(v) && v >= 0 ? Math.floor(v) : 0);
  const xp = n(o.xp);
  const level = levelOf(xp);
  const src = (o.alloc ?? {}) as Partial<Record<string, unknown>>;
  // A save from before v0.162 counted on a 1-10 scale: every old point is two now (same strength), then the new caps apply.
  const legacy = o.statScale !== 20;
  const want = Object.fromEntries(STAT_KEYS.map((k) => [k, n(src[k]) * (legacy ? 2 : 1)])) as Alloc;
  const alloc = fitAlloc(want, statCap(level) - levels.startStat, pointsEarned(level));
  const gender: Gender = o.gender === 'female' ? 'female' : 'male';
  return { name: cleanName(o.name, MAX_NAME, HERO_DEFAULTS[gender].name), nick: cleanName(o.nick, MAX_NICK, HERO_DEFAULTS[gender].nick), gender, heroSide: o.heroSide === 'right' ? 'right' : 'left', cups: sanitizeShelf(o.cups), honours: sanitizeHonours(o.honours, sanitizeShelf(o.cups)), wardrobe: newWardrobe(), cupClaims: sanitizeClaims(o.cupClaims), camp: sanitizeCamp(o.camp), xp, coins: n(o.coins) + legacyRefund(o.inventory), alloc, statScale: 20, inventory: sanitizeInventory(o.inventory, level), career: sanitizeCareer(o.career, level) };
}

/**
 * The hero's attributes on the shown 1-20 scale: skill points plus gear (gear adds at most `levels.gearMax` to an attribute, so it
 * cannot stand in for points that were never spent), then the boost of the queued consumables for one match on top, never above
 * `statMax`.
 */
export function heroPoints(p: Profile, boost?: Boost): Record<StatKey, number> {
  const gear = gearBonus(p.inventory);
  return Object.fromEntries(
    STAT_KEYS.map((k) => [k, Math.min(levels.statMax, statValue(p, k) + Math.min(levels.gearMax, gear[k]) + (boost?.stats[k] ?? 0))]),
  ) as Record<StatKey, number>;
}

/** The playable hero: the base player with the attributes of `heroPoints` on the mechanics scale (halved), guts to match, the unlocked specials and the look of the equipped gear. */
export function heroFrom(base: PlayerDef, p: Profile, boost?: Boost): PlayerDef {
  const pts = heroPoints(p, boost);
  const stats = Object.fromEntries(STAT_KEYS.map((k) => [k, statFromShown(pts[k])])) as Record<StatKey, number>;
  const specials = unlockedSpecials(levelOf(p.xp));
  return { ...base, name: p.name, nick: p.nick, stats, maxGuts: gutsFor(stats.stamina) + (boost?.maxGuts ?? 0), appearance: heroLook(p, base.appearance), ...(specials.length > 0 ? { specials } : {}) };
}
