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

/**
 * Which recording a hit on a wall of the court uses. The glass and the fence (mesh) are different materials with their own files and
 * NEVER share one: a fence ball must not ring like glass (and the other way round). `power` is the ball's speed (0.05 - 1).
 * Three strengths each: soft (short and dark), medium, hard (the whole panel shakes, plays loudest). `volume` is the playSample power.
 */
export type WallKind = 'glass' | 'mesh';
export type WallSample = 'glass_soft' | 'glass' | 'glass_hard' | 'mesh_soft' | 'mesh' | 'mesh_hard';
export interface WallSound { sample: WallSample; volume: number; boost: number }

export function wallSound(kind: WallKind, power: number): WallSound {
  const p = Math.max(0.05, Math.min(1, power));
  if (kind === 'glass') {
    if (p >= 0.7) return { sample: 'glass_hard', volume: 1, boost: 1.1 };
    if (p < 0.35) return { sample: 'glass_soft', volume: 0.3 + p, boost: 1 };
    return { sample: 'glass', volume: p, boost: 1 };
  }
  // the fence: soft below 0.3 (a quiet, short rattle), hard from 0.65 (the owner's close recording of 2026-12-20, three takes)
  if (p >= 0.65) return { sample: 'mesh_hard', volume: 0.75 + 0.25 * p, boost: 1.05 };
  if (p < 0.3) return { sample: 'mesh_soft', volume: 0.25 + p, boost: 1 };
  return { sample: 'mesh', volume: 0.35 + 0.6 * p, boost: 1 };
}

/**
 * How early (ms) a sound must be started to be heard with the picture: the device's own delay plus about half a frame of timer rounding.
 * Some browsers do not report `outputLatency`; a phone's speaker then counts as 30 ms. Bluetooth headphones reach 200 ms and more.
 */
export function leadMs(outputLatency?: number, baseLatency?: number): number {
  const out = outputLatency !== undefined && outputLatency > 0 ? outputLatency * 1000 : 30;
  return Math.min(250, out + (baseLatency ?? 0) * 1000 + 8);
}

/** The start (s) of the blow in a recording: just before it first reaches a quarter of its peak (looked for in the first 0.4 s). */
export function attackStart(data: ArrayLike<number>, rate: number): number {
  const n = Math.min(data.length, Math.round(rate * 0.4));
  let peak = 0;
  for (let i = 0; i < n; i++) peak = Math.max(peak, Math.abs(data[i]));
  if (peak === 0) return 0;
  let i = 0;
  while (Math.abs(data[i]) < peak * 0.25) i++;
  return Math.max(0, i / rate - 0.002);
}
