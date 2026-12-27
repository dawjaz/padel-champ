// The locker room (1.1): what the hero wears over his gear and how he plays and celebrates in it. Looks only: the stats always come
// from the equipped gear (see gear.ts), whatever is worn here. A look is a title reward (honours.ts, never for sale), a bought set
// (monetization.ts) or his own. Pure, tested.

import type { Appearance } from '../game/types';
import { PRODUCT, type LookProduct, type Purchases } from '../monetization';
import { HEADBANDS, kitLook, unlockedHonours, type Honours, type Kit } from './honours';
import type { Profile } from './profile';

export type Slot = 'outfit' | 'racket' | 'trail' | 'cele';
export const SLOTS: readonly Slot[] = ['outfit', 'racket', 'trail', 'cele'];
export type TrailId = 'classic' | 'fire' | 'ice' | 'neon';
/** The celebrations with a clip of their own (art/human/clips.ts); 'classic' and 'salute' are played by the match's rig. */
export type CeleClip = 'archer' | 'serenade' | 'torero' | 'maestro';

export interface LookItem {
  id: string;
  slot: Slot;
  name: string;
  /** 'own': everybody has it; 'title': won, never sold; otherwise the product that holds it. */
  from: 'own' | 'title' | LookProduct;
  /** How a title reward is won. */
  how?: string;
  look?: Partial<Appearance>;
}

const P = PRODUCT;
export const LOOKS: readonly LookItem[] = [
  { slot: 'outfit', id: 'own', name: 'YOUR GEAR', from: 'own' },
  { slot: 'outfit', id: 'marea', name: 'MAREA', from: P.marea, look: { shirt: '#f4f1e8', print: { id: 'waves', a: '#27a7b8', b: '#0f4c75' }, bottom: '#0f4c75', shoes: '#27a7b8', wristband: '#27a7b8', headband: '#0f4c75' } },
  { slot: 'outfit', id: 'solera', name: 'SOLERA', from: P.solera, look: { shirt: '#c43d2b', print: { id: 'sun', a: '#ffd58a', b: '#7c1f22' }, bottom: '#7c1f22', shoes: '#ffd58a', wristband: '#ffd58a', headband: '#ffd58a' } },
  { slot: 'outfit', id: 'nocturno', name: 'NOCTURNO', from: P.nocturno, look: { shirt: '#1d1838', print: { id: 'slash', a: '#ff4fa3', b: '#39d0ff' }, bottom: '#1d1838', shoes: '#ff4fa3', wristband: '#39d0ff', headband: '#ff4fa3' } },
  { slot: 'outfit', id: 'debut', name: 'DEBUT', from: P.starter, look: { shirt: '#0f6b50', print: { id: 'chevron', a: '#fff3dc', b: '#e2894a' }, bottom: '#fff3dc', shoes: '#e2894a', wristband: '#fff3dc', headband: '#e2894a' } },
  { slot: 'outfit', id: 'champion', name: "CHAMPION'S KIT", from: 'title', how: 'Win the Grand Slam Cup' },
  { slot: 'outfit', id: 'golden', name: 'GOLDEN KIT', from: 'title', how: 'Win the Season Finals' },

  { slot: 'racket', id: 'own', name: 'YOUR RACKET', from: 'own' },
  { slot: 'racket', id: 'ola', name: 'OLA', from: P.rackets, look: { racket: '#0f4c75', racketAccent: '#7fe3e6', racketShape: 'teardrop', faceArt: { id: 'wave', bg: '#e9f6f4', a: '#1c7fa0', b: '#7fd6d6' } } },
  { slot: 'racket', id: 'feria', name: 'FERIA', from: P.rackets, look: { racket: '#b7322a', racketAccent: '#ffcf5c', racketShape: 'round', faceArt: { id: 'sun', bg: '#fff0cf', a: '#d8452e', b: '#f2a92e' } } },
  { slot: 'racket', id: 'voltio', name: 'VOLTIO', from: P.rackets, look: { racket: '#241c4d', racketAccent: '#39d0ff', racketShape: 'diamond', faceArt: { id: 'bolt', bg: '#171233', a: '#ffe066', b: '#ff4fa3' } } },
  { slot: 'racket', id: 'debut', name: 'DEBUT', from: P.starter, look: { racket: '#0f6b50', racketAccent: '#e2894a', racketShape: 'teardrop', faceArt: { id: 'star', bg: '#fff3dc', a: '#e2894a', b: '#0f6b50' } } },

  { slot: 'trail', id: 'classic', name: 'CLASSIC', from: 'own' },
  { slot: 'trail', id: 'fire', name: 'FUEGO', from: P.trails },
  { slot: 'trail', id: 'ice', name: 'HIELO', from: P.trails },
  { slot: 'trail', id: 'neon', name: 'NEON', from: P.trails },

  { slot: 'cele', id: 'classic', name: 'CLASSIC', from: 'own' },
  { slot: 'cele', id: 'archer', name: 'ARCHER', from: P.celebrations },
  { slot: 'cele', id: 'serenade', name: 'SERENADE', from: P.celebrations },
  { slot: 'cele', id: 'torero', name: 'TORERO', from: P.celebrations },
  { slot: 'cele', id: 'maestro', name: 'MAESTRO', from: P.starter },
  { slot: 'cele', id: 'salute', name: 'SKY SALUTE', from: 'title', how: 'Win a Platinum or Premier title' },
];

export const looksOf = (slot: Slot): LookItem[] => LOOKS.filter((i) => i.slot === slot);
export const lookItem = (slot: Slot, id: string): LookItem => LOOKS.find((i) => i.slot === slot && i.id === id) ?? LOOKS.find((i) => i.slot === slot)!;
/** What a product holds. */
export const contentsOf = (product: string): LookItem[] => LOOKS.filter((i) => i.from === product);

/** What was chosen of the bought looks; null: nothing, so his own (or a title reward, kept in `honours`). */
export type Wardrobe = Record<Slot, string | null>;
export const newWardrobe = (): Wardrobe => ({ outfit: null, racket: null, trail: null, cele: null });

type Dressed = Pick<Profile, 'honours' | 'wardrobe'>;

/** The item worn in a slot, title rewards included. */
export function worn(p: Dressed, slot: Slot): string {
  const id = p.wardrobe[slot];
  if (id) return id;
  if (slot === 'outfit') return p.honours.kit;
  if (slot === 'cele') return p.honours.salute ? 'salute' : 'classic';
  return slot === 'racket' ? 'own' : 'classic';
}

/** Puts an item on. A slot holds one thing: a bought outfit takes the title kit off and the other way round. Does not ask who owns it. */
export function wear<T extends Dressed>(p: T, slot: Slot, id: string): T {
  const item = lookItem(slot, id);
  const wardrobe = { ...p.wardrobe, [slot]: item.from === 'own' || item.from === 'title' ? null : item.id };
  let honours = p.honours;
  if (slot === 'outfit') {
    honours = { ...honours, kit: item.from === 'title' ? (item.id as Kit) : 'own', headband: null };
    // the golden kit comes with its golden racket
    if (item.id === 'golden') wardrobe.racket = null;
  }
  if (slot === 'cele') honours = { ...honours, salute: item.id === 'salute' };
  return { ...p, honours, wardrobe };
}

/** After a title reward has been put on (honours.ts, grantTitle): it takes the place of what was bought, so that the player sees what he has won. */
export function afterTitle(w: Wardrobe, before: Honours, after: Honours): Wardrobe {
  const next = { ...w };
  if (after.kit !== before.kit) next.outfit = null;
  if (after.kit === 'golden' && before.kit !== 'golden') next.racket = null;
  if (after.salute && !before.salute) next.cele = null;
  return next;
}

export const owns = (item: LookItem, bought: Pick<Purchases, 'looks'>, shelf: Profile['cups']): boolean => {
  if (item.from === 'own') return true;
  if (item.from !== 'title') return bought.looks.includes(item.from);
  const u = unlockedHonours(shelf);
  return item.id === 'champion' ? u.champion : item.id === 'golden' ? u.golden : u.salute;
};

/** The look over the gear: the title kit or the bought outfit, the racket, and a title's headband on top. */
export function dressed(base: Appearance, h: Honours, w: Wardrobe): Appearance {
  const outfit = w.outfit ? lookItem('outfit', w.outfit).look : undefined;
  const racket = w.racket ? lookItem('racket', w.racket).look : undefined;
  const a = { ...(outfit ? { ...base, ...outfit } : kitLook(base, h.kit)), ...(racket ?? {}) };
  return h.headband && HEADBANDS[h.headband] ? { ...a, headband: HEADBANDS[h.headband] } : a;
}

export const trailOf = (p: Dressed): TrailId => worn(p, 'trail') as TrailId;
export function celeClipOf(p: Dressed): CeleClip | null {
  const id = worn(p, 'cele');
  return id === 'classic' || id === 'salute' ? null : (id as CeleClip);
}

/** A stored choice, cleaned: only things that exist and that the player has bought. */
export function sanitizeWardrobe(raw: unknown, bought: Pick<Purchases, 'looks'>): Wardrobe {
  const o = (raw ?? {}) as Partial<Record<Slot, unknown>>;
  const w = newWardrobe();
  for (const slot of SLOTS) {
    const item = LOOKS.find((i) => i.slot === slot && i.id === o[slot]);
    if (item && item.from !== 'own' && item.from !== 'title' && bought.looks.includes(item.from)) w[slot] = item.id;
  }
  return w;
}
