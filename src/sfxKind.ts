// Which recording a racket hit uses. Pure (no audio), so it is tested.

export type RacketKind = 'racket_strong' | 'racket_soft' | 'racket_spin' | 'racket_serve';

const SOFT = new Set(['chiquita', 'rally_chiquita', 'lob', 'rally_lob', 'bandeja', 'bajada_slow', 'dejada', 'bloqueo']);
const SPIN = new Set(['vibora', 'spin_glass', 'rulo', 'bounce_shot', 'bajada_fast', 'contrapared']);

/** `isServe`: the hit is the serve. `speed`: the shot's flight speed, used for the shots that are not listed. */
export function racketKind(shotId: string, isServe: boolean, speed: number): RacketKind {
  if (isServe) return 'racket_serve';
  if (shotId.startsWith('smash_')) return 'racket_strong';
  if (SPIN.has(shotId)) return 'racket_spin';
  if (SOFT.has(shotId)) return 'racket_soft';
  return speed >= 22 ? 'racket_strong' : 'racket_soft';
}

/** The owner's own recordings, one kind per padel shot (docs/ASSETS.md). Missing kinds fall back on `racketKind`. */
export type HitKind = 'hit_flat' | 'hit_vibora' | 'hit_bajada' | 'hit_dejada' | 'hit_smash' | 'hit_bandeja' | 'hit_lob' | 'hit_volley' | 'hit_serve' | 'hit_power';

const HIT: Record<string, HitKind> = {
  flat: 'hit_flat', at_opponent: 'hit_flat', hard_glass: 'hit_flat', sp_cornerlock: 'hit_flat', contrapared: 'hit_flat',
  vibora: 'hit_vibora', spin_glass: 'hit_vibora', bounce_shot: 'hit_vibora', sp_venom: 'hit_vibora',
  bajada_fast: 'hit_bajada', bajada_slow: 'hit_bajada',
  dejada: 'hit_dejada', chiquita: 'hit_dejada', rally_chiquita: 'hit_dejada', sp_freeze: 'hit_dejada',
  smash_x3: 'hit_power', smash_x4: 'hit_power', rulo: 'hit_smash',
  bandeja: 'hit_bandeja',
  lob: 'hit_lob', rally_lob: 'hit_lob', sp_skyrocket: 'hit_lob',
  volley: 'hit_volley', bloqueo: 'hit_volley',
};

/** The recording a racket hit uses: by shot, the serve has its own; unknown shots go by speed. */
export function hitKind(shotId: string, isServe: boolean, speed: number): HitKind {
  if (isServe) return 'hit_serve';
  return HIT[shotId] ?? (speed >= 22 ? 'hit_flat' : 'hit_volley');
}
