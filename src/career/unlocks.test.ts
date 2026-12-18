import { describe, expect, it } from 'vitest';
import { unlocksBetween } from './unlocks';
import { markPartnerSeen, newPartners, PARTNERS, sanitizeCareer, newCareer } from './season';
import { buyPartner } from './careerFlow';
import { newProfile } from './profile';

describe('what a level-up opens', () => {
  it('lists the partners (and special shots) between two levels, never the first partner', () => {
    expect(unlocksBetween(1, 1)).toEqual({ specials: [], partners: [] });
    expect(unlocksBetween(5, 3)).toEqual({ specials: [], partners: [] });
    expect(unlocksBetween(2, 3).partners.map((d) => d.id)).toEqual(['lena']);
    expect(unlocksBetween(1, 7).partners.map((d) => d.id)).toEqual(['lena', 'tomek']);
    expect(unlocksBetween(0, 99).partners.length).toBe(PARTNERS.length);
    expect(unlocksBetween(3, 5).partners).toEqual([]);
  });
  it('a special shot level shows up too', () => {
    const all = unlocksBetween(0, 99);
    expect(all.specials.length).toBeGreaterThan(0);
    const lv = all.specials[0].unlockLevel!;
    expect(unlocksBetween(lv - 1, lv).specials.map((s) => s.id)).toContain(all.specials[0].id);
  });
});

describe('NEW partners', () => {
  it('a partner the level opened is new until it is looked at or bought', () => {
    const c = newCareer();
    expect(newPartners(c, 1)).toEqual([]);
    expect(newPartners(c, 3).map((d) => d.id)).toEqual(['lena']);
    expect(newPartners(markPartnerSeen(c, 'lena'), 3)).toEqual([]);
    expect(newPartners(c, 7).map((d) => d.id)).toEqual(['lena', 'tomek']);
    const rich = { ...newProfile(), coins: 5000, xp: 1e6 };
    const bought = buyPartner(rich, 'lena')!;
    expect(newPartners(bought.career, 99).map((d) => d.id)).not.toContain('lena');
  });
  it('an old save without the seen list counts everything its level opened as seen; a new one keeps news', () => {
    const old = sanitizeCareer({ ...newCareer(), partnersSeen: undefined }, 7);
    expect(newPartners(old, 7)).toEqual([]);
    expect(newPartners(old, 9).map((d) => d.id)).toEqual(['marco']);
    const bad = sanitizeCareer({ ...newCareer(), partnersSeen: ['nobody', 'lena', 5] }, 1);
    expect(bad.partnersSeen).toContain('lena');
    expect(bad.partnersSeen).not.toContain('nobody');
  });
});
