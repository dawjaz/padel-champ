import { describe, expect, it } from 'vitest';
import { CLIPS } from '../art/human/clips';
import { PRODUCT, type LookProduct } from '../monetization';
import { emptyShelf, recordCup, CUPS } from './cups';
import { grantTitle } from './honours';
import { heroFrom, heroLook, heroPoints, newProfile } from './profile';
import { afterTitle, celeClipOf, contentsOf, dressed, looksOf, LOOKS, newWardrobe, owns, sanitizeWardrobe, SLOTS, trailOf, wear, worn } from './wardrobe';
import players from '../data/players.json';
import type { PlayerDef } from '../game/types';

const products = Object.values(PRODUCT).filter((p) => p !== PRODUCT.pro) as LookProduct[];
const all = { looks: products };

describe('the locker room', () => {
  it('changes looks only: the stats stay those of the gear', () => {
    const p = newProfile();
    const base = (players as unknown as { you: PlayerDef[] }).you[0];
    for (const i of LOOKS) {
      const q = wear(p, i.slot, i.id);
      expect(q.inventory).toBe(p.inventory);
      expect(heroPoints(q)).toEqual(heroPoints(p));
      const a = heroFrom(base, p);
      const b = heroFrom(base, q);
      expect({ ...b, appearance: null }).toEqual({ ...a, appearance: null });
    }
  });

  it('a slot holds one thing: a bought outfit and a title kit take each other off', () => {
    let p = wear(newProfile(), 'outfit', 'golden');
    expect([worn(p, 'outfit'), p.honours.kit]).toEqual(['golden', 'golden']);
    p = wear(p, 'outfit', 'marea');
    expect([worn(p, 'outfit'), p.honours.kit]).toEqual(['marea', 'own']);
    p = wear(wear(p, 'racket', 'ola'), 'outfit', 'golden');
    expect([worn(p, 'outfit'), worn(p, 'racket')]).toEqual(['golden', 'own']);
    p = wear(p, 'cele', 'archer');
    expect([celeClipOf(p), p.honours.salute]).toEqual(['archer', false]);
    p = wear(p, 'cele', 'salute');
    expect([celeClipOf(p), worn(p, 'cele'), p.honours.salute]).toEqual([null, 'salute', true]);
    p = wear(p, 'trail', 'ice');
    expect(trailOf(p)).toBe('ice');
    for (const s of SLOTS) p = wear(p, s, looksOf(s)[0].id);
    expect(p.wardrobe).toEqual(newWardrobe());
  });

  it('a title kit does not keep the print of the outfit or the picture of the racket under it', () => {
    const p = wear(wear(newProfile(), 'outfit', 'nocturno'), 'racket', 'voltio');
    const gold = dressed(heroLook(p), { kit: 'golden', headband: null, salute: false }, newWardrobe());
    expect([gold.print, gold.faceArt]).toEqual([undefined, undefined]);
    expect(dressed(heroLook(p), { kit: 'champion', headband: null, salute: false }, newWardrobe()).print).toBeUndefined();
  });

  it('a new title reward is put on over what was bought', () => {
    const slam = CUPS.find((c) => c.division === 'major')!;
    const p = wear(wear(newProfile(), 'outfit', 'marea'), 'racket', 'ola');
    const h = grantTitle(p.honours, emptyShelf(), 'major');
    expect(afterTitle(p.wardrobe, p.honours, h)).toEqual({ ...newWardrobe(), racket: 'ola' });
    // the second Grand Slam changes nothing
    const again = grantTitle(p.honours, recordCup(emptyShelf(), slam.id, 'gold', 1), 'major');
    expect(afterTitle(p.wardrobe, p.honours, again)).toEqual(p.wardrobe);
  });

  it('every sold thing is in one product, title rewards in none, and the starter pack holds nothing that is sold elsewhere', () => {
    for (const id of products) expect(contentsOf(id).length).toBeGreaterThan(0);
    expect(contentsOf(PRODUCT.starter).map((i) => i.slot).sort()).toEqual(['cele', 'outfit', 'racket']);
    for (const i of contentsOf(PRODUCT.starter)) expect(LOOKS.filter((j) => j.slot === i.slot && j.id === i.id)).toHaveLength(1);
    for (const i of LOOKS.filter((j) => j.from === 'title')) expect(owns(i, all, emptyShelf())).toBe(false);
  });

  it('every bought celebration has its clip', () => {
    for (const i of looksOf('cele')) if (i.from !== 'own' && i.from !== 'title') expect(CLIPS).toHaveProperty(i.id);
  });

  it('lime belongs to the ball', () => {
    const hue = (c: string): { h: number; s: number; v: number } => {
      const [r, g, b] = [1, 3, 5].map((k) => parseInt(c.slice(k, k + 2), 16) / 255);
      const v = Math.max(r, g, b);
      const d = v - Math.min(r, g, b);
      const h = d === 0 ? 0 : v === r ? ((g - b) / d + 6) % 6 : v === g ? (b - r) / d + 2 : (r - g) / d + 4;
      return { h: h * 60, s: v === 0 ? 0 : d / v, v };
    };
    for (const c of JSON.stringify(LOOKS).match(/#[0-9a-f]{6}/g) ?? []) {
      const { h, s, v } = hue(c);
      expect(h > 58 && h < 110 && s > 0.4 && v > 0.5, c).toBe(false);
    }
  });

  it('a stored choice keeps only what exists and was bought', () => {
    const raw = { outfit: 'marea', racket: 'ola', trail: 'lava', cele: 'salute' };
    expect(sanitizeWardrobe(raw, { looks: [PRODUCT.marea] })).toEqual({ ...newWardrobe(), outfit: 'marea' });
    expect(sanitizeWardrobe(null, all)).toEqual(newWardrobe());
  });
});
