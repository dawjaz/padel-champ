import { describe, expect, it } from 'vitest';
import { CUPS, emptyShelf, recordCup, type CupShelf } from './cups';
import { ceremonyOf, grantTitle, noHonours, sanitizeHonours, titlesIn, unlockedHonours } from './honours';
import { dressed, newWardrobe } from './wardrobe';
import { enterEvent, reportMatch } from './careerFlow';
import { newProfile, sanitizeProfile, xpToReach, type Profile } from './profile';
import { EVENTS } from './season';
import playersData from '../data/players.json';
import type { Appearance } from '../game/types';

const won = (division: string, shelf: CupShelf = emptyShelf()): CupShelf => recordCup(shelf, CUPS.find((c) => c.division === division)!.id, 'gold', 1);
const base = playersData.you[0].appearance as Appearance;

/** Enters the first event of a division and wins every round. */
function winEvent(p: Profile, division: string): ReturnType<typeof reportMatch> {
  const event = EVENTS.find((e) => e.division === division)!;
  const ready: Profile = { ...p, xp: xpToReach(30), coins: 100000, career: { ...p.career, week: event.week, rankPoints: 50000, active: null } };
  let r: ReturnType<typeof reportMatch> = { profile: enterEvent(ready, event.id, 5)! };
  while (!r.finished) r = reportMatch(r.profile, true);
  return r;
}

describe('title rewards', () => {
  it('every division has a ceremony, the two lowest the short "cup" one', () => {
    expect(['club', 'regional'].map(ceremonyOf)).toEqual(['cup', 'cup']);
    expect(['rise', 'gold', 'platinum', 'p1', 'major', 'finals'].map(ceremonyOf)).toEqual(['tour', 'tour', 'premier', 'premier', 'slam', 'finals']);
  });

  it('are unlocked by golden cups', () => {
    expect(unlockedHonours(emptyShelf())).toEqual({ headbands: [], salute: false, champion: false, golden: false });
    const shelf = won('finals', won('p2', won('silver')));
    expect(unlockedHonours(shelf)).toEqual({ headbands: ['silver'], salute: true, champion: false, golden: true });
    expect(titlesIn(shelf, 'silver')).toBe(1);
  });

  it('the first title puts its reward on, a repeat leaves the choice alone', () => {
    const first = grantTitle(noHonours(), emptyShelf(), 'gold');
    expect(first.headband).toBe('gold');
    expect(grantTitle(noHonours(), won('gold'), 'gold')).toEqual(noHonours());
    expect(grantTitle(noHonours(), emptyShelf(), 'major').kit).toBe('champion');
    expect(grantTitle({ ...noHonours(), kit: 'golden' }, won('finals'), 'major').kit).toBe('golden');
    expect(grantTitle(noHonours(), emptyShelf(), 'p1').salute).toBe(true);
    expect(grantTitle(noHonours(), emptyShelf(), 'club')).toEqual(noHonours());
  });

  it('change the look only', () => {
    expect(dressed(base, noHonours(), newWardrobe())).toEqual(base);
    expect(dressed(base, { ...noHonours(), kit: 'golden' }, newWardrobe()).shirt).toBe('#f5c542');
    expect(dressed(base, { kit: 'champion', headband: 'rise', salute: false }, newWardrobe()).headband).toBe('#2fbf71');
  });

  it('a stored choice that is not unlocked is dropped', () => {
    expect(sanitizeHonours({ kit: 'golden', headband: 'gold', salute: true }, emptyShelf())).toEqual(noHonours());
    expect(sanitizeHonours({ kit: 'golden', salute: true }, won('finals')).kit).toBe('golden');
    expect(sanitizeProfile({ ...newProfile(), honours: { kit: 'champion' } }).honours).toEqual(noHonours());
  });

  it('a won tournament reports its ceremony: full the first time, and the reward stays in the save', () => {
    const a = winEvent(newProfile(), 'major');
    expect(a.finished!.ceremony).toMatchObject({ kind: 'slam', division: 'major', first: true });
    expect(a.profile.honours.kit).toBe('champion');
    expect(sanitizeProfile(JSON.parse(JSON.stringify(a.profile))).honours.kit).toBe('champion');
    const b = winEvent(a.profile, 'major');
    expect(b.finished!.ceremony!.first).toBe(false);
  });

  it('a Club Cup title has the short cup ceremony and gives no reward', () => {
    const f = winEvent(newProfile(), 'club');
    expect(f.finished!.ceremony).toMatchObject({ kind: 'cup', division: 'club', first: true });
    expect(f.profile.honours).toEqual(newProfile().honours);
  });
});
