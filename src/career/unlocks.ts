// What a level-up opens: special shots and partners to buy. Pure (no Phaser), tested. The scenes that give XP (the result of a tournament,
// the camp) ask this after the XP is paid and say it to the player (scenes/unlockToast.ts).

import { SPECIALS } from '../game/catalog';
import type { ShotDef } from '../game/types';
import { PARTNERS, type PartnerDef } from './season';

export interface Unlocks {
  specials: ShotDef[];
  partners: PartnerDef[];
}

/** Everything whose level lies above `before` and up to `after`. */
export function unlocksBetween(before: number, after: number): Unlocks {
  if (after <= before) return { specials: [], partners: [] };
  return {
    specials: SPECIALS.filter((sp) => (sp.unlockLevel ?? 0) > before && (sp.unlockLevel ?? 0) <= after),
    // the first partner (level 1) is never news
    partners: PARTNERS.filter((d) => d.minLevel > before && d.minLevel <= after),
  };
}
