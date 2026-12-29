// The special shots as little living pictures (HERO > SPECIAL): the player in the middle of the stroke, the sweep of his racket, the way of the ball
// and just as much of the court as it takes to see what the shot is for. Painted on a plain canvas, so that a tile costs nothing while it stands still.
import type { Appearance } from '../game/types';
import { SMASH_HIT, smash } from './human/clips';
import { drawHuman, racketAt } from './human/draw';
import { along, READY, solve, type Key, type Pose } from './human/skeleton';
import { STROKES3 } from './human/strokes';
import { lookOf } from './toon/character';
import { drawOps } from './toon/ops';
import { TRICKS, trickTurn } from './trickShots';

type P2 = readonly [number, number];
export interface Move {
  /** Moments in ms, 0: the contact. */
  keys: Key[];
  from: number;
  to: number;
  yaw: (ms: number) => number;
  /** Off the ground (metres). */
  air?: (ms: number) => number;
  /** Where he stands and how tall he is (shares of the picture). */
  x: number;
  tall: number;
  /** The ball's way to the racket (its start) and from it (shares of the picture); how big it is at the end. */
  into: P2;
  out: P2[];
  end: number;
  set: 'fence' | 'side' | 'corner' | 'drop' | 'net';
}
const S = STROKES3;
const stroke = (n: 'ov' | 'fhv', low = 0): Key[] => {
  const d = (p: Pose): Pose => ({ ...p, h: p.h - low });
  return [[-760, READY], [-330, d(S[`${n}Prep`])], [0, d(S[`${n}Hit`])], [150, d(S[`${n}Follow`])], [620, READY]];
};
const trick = (id: string): Pick<Move, 'keys' | 'from' | 'to' | 'yaw'> => {
  const t = TRICKS[id];
  return { keys: t.keys, from: -t.before, to: t.after, yaw: (ms) => Math.PI - trickTurn(t, ms) };
};
const HOP = smash.hops![0];
export const MOVES: Record<string, Move> = {
  sp_skyrocket: {
    keys: smash.keys.map(([t, p]) => [(t - SMASH_HIT) * 1000, p]), from: -720, to: 900, yaw: () => 0.35,
    air: (ms) => { const u = (ms / 1000 + SMASH_HIT - HOP[0]) / HOP[1]; return u > 0 && u < 1 ? 4 * u * (1 - u) * HOP[2] : 0; },
    x: 0.30, tall: 0.62, into: [0.42, 0.0], out: [[0.52, 0.52], [0.64, 0.66], [0.80, 0.30], [0.93, 0.07]], end: 0.7, set: 'fence',
  },
  sp_venom: { keys: stroke('ov'), from: -760, to: 700, yaw: () => 0.3, x: 0.30, tall: 0.66, into: [0.30, 0.0], out: [[0.50, 0.34], [0.72, 0.62], [0.905, 0.60], [0.885, 0.74], [0.90, 0.86]], end: 1, set: 'side' },
  sp_cornerlock: { keys: stroke('ov'), from: -760, to: 700, yaw: () => -0.25, x: 0.30, tall: 0.66, into: [0.22, 0.0], out: [[0.48, 0.20], [0.70, 0.40], [0.835, 0.715]], end: 0.85, set: 'corner' },
  sp_freeze: { keys: stroke('fhv', 0.05), from: -760, to: 700, yaw: () => 0.5, x: 0.31, tall: 0.68, into: [0.62, 0.30], out: [[0.50, 0.34], [0.66, 0.42], [0.80, 0.80]], end: 1, set: 'drop' },
  sp_granwilly: { ...trick('sp_granwilly'), x: 0.42, tall: 0.80, into: [0.12, 0.30], out: [[0.60, 0.60], [0.78, 0.42], [0.90, 0.30]], end: 0.6, set: 'net' },
  sp_scorpion: { ...trick('sp_scorpion'), x: 0.42, tall: 0.70, into: [0.52, 0.0], out: [[0.60, 0.30], [0.76, 0.30], [0.91, 0.36]], end: 0.6, set: 'net' },
};

const mix = (a: number, b: number, t: number): number => a + (b - a) * t;
const line = (g: CanvasRenderingContext2D, pts: ReadonlyArray<P2>, w: number, c: string): void => { g.lineWidth = w; g.strokeStyle = c; g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.stroke(); };
/** A smooth way through the points, u 0..1. */
function wayAt(pts: ReadonlyArray<P2>, u: number): P2 {
  const n = pts.length - 1, f = Math.min(n - 1e-6, Math.max(0, u) * n), i = Math.floor(f), t = f - i, p = (k: number): P2 => pts[Math.max(0, Math.min(n, k))];
  const c = (a: number, b: number, d: number, e: number): number => 0.5 * (2 * b + (d - a) * t + (2 * a - 5 * b + 4 * d - e) * t * t + (3 * b - a - 3 * d + e) * t ** 3);
  return [c(p(i - 1)[0], p(i)[0], p(i + 1)[0], p(i + 2)[0]), c(p(i - 1)[1], p(i)[1], p(i + 1)[1], p(i + 2)[1])];
}

/** The hall, the court and the one thing that explains the shot. */
function place(g: CanvasRenderingContext2D, w: number, h: number, set: Move['set']): void {
  const sky = g.createLinearGradient(0, 0, 0, h);
  sky.addColorStop(0, '#0b2f45'); sky.addColorStop(1, '#11607a');
  g.fillStyle = sky; g.fillRect(0, 0, w, h);
  // the stands: rows of small lights
  g.fillStyle = '#ffffff';
  for (let i = 0; i < 90; i++) { g.globalAlpha = 0.05 + ((i * 7) % 10) * 0.012; g.fillRect(((i * 61.8) % 100) / 100 * w, (((i * 37) % 46) / 100) * h, 2.2, 2.2); }
  g.globalAlpha = 1;
  const y = h * 0.62, floor = g.createLinearGradient(0, y, 0, h);
  floor.addColorStop(0, '#1f8fa0'); floor.addColorStop(1, '#15707f');
  g.fillStyle = floor; g.fillRect(0, y, w, h - y);
  g.lineCap = 'round';
  const white = 'rgba(255,255,255,.8)', glass = 'rgba(214,240,255,.75)', u = w / 160;
  const mesh = (x0: number, y0: number, x1: number, y1: number, a: number): void => { g.save(); g.beginPath(); g.rect(x0, y0, x1 - x0, y1 - y0); g.clip(); for (let k = x0 - (y1 - y0); k < x1; k += 6 * u) { line(g, [[k, y0], [k + (y1 - y0), y1]], 0.6 * u, `rgba(255,255,255,${a})`); line(g, [[k, y1], [k + (y1 - y0), y0]], 0.6 * u, `rgba(255,255,255,${a})`); } g.restore(); };
  if (set === 'fence') {
    // the back wall: glass and the fence on it; the ball goes over
    g.fillStyle = 'rgba(214,240,255,.10)'; g.fillRect(w * 0.55, h * 0.36, w * 0.45, y - h * 0.36);
    mesh(w * 0.55, h * 0.20, w, h * 0.36, 0.35);
    line(g, [[w * 0.55, h * 0.20], [w, h * 0.20]], 2.4 * u, white); line(g, [[w * 0.55, h * 0.36], [w, h * 0.36]], 1.2 * u, glass);
    line(g, [[w * 0.55, h * 0.20], [w * 0.55, y]], 1.8 * u, white);
  } else if (set === 'side') {
    // the side glass it dies on
    g.fillStyle = 'rgba(214,240,255,.20)'; g.beginPath(); g.moveTo(w * 0.93, h * 0.16); g.lineTo(w, h * 0.04); g.lineTo(w, h); g.lineTo(w * 0.93, h * 0.90); g.fill();
    line(g, [[w * 0.93, h * 0.16], [w * 0.93, h * 0.90]], 2 * u, glass); line(g, [[w * 0.93, h * 0.90], [w * 0.55, h * 0.90]], 1.6 * u, white);
  } else if (set === 'corner') {
    g.fillStyle = 'rgba(214,240,255,.16)'; g.fillRect(w * 0.50, h * 0.22, w * 0.41, h * 0.52);
    g.beginPath(); g.moveTo(w * 0.91, h * 0.22); g.lineTo(w, h * 0.10); g.lineTo(w, h * 0.92); g.lineTo(w * 0.91, h * 0.74); g.fill();
    line(g, [[w * 0.50, h * 0.74], [w * 0.91, h * 0.74], [w, h * 0.92]], 2 * u, white); line(g, [[w * 0.91, h * 0.74], [w * 0.91, h * 0.22]], 2 * u, glass);
    g.lineWidth = 1.8 * u; g.strokeStyle = '#ffc83d'; g.beginPath(); g.ellipse(w * 0.835, h * 0.80, 14 * u, 5 * u, 0, 0, Math.PI * 2); g.stroke();
  } else if (set === 'drop') {
    mesh(w * 0.66, h * 0.52, w * 0.72, h * 0.90, 0.6);
    line(g, [[w * 0.66, h * 0.90], [w * 0.66, h * 0.50], [w * 0.72, h * 0.46], [w * 0.72, h * 0.84]], 2 * u, white);
    // frozen where it lands
    g.strokeStyle = '#dff6ff'; g.lineWidth = 1.6 * u;
    for (let k = 0; k < 6; k++) { const a = (k * Math.PI) / 3; g.beginPath(); g.moveTo(w * 0.80, h * 0.85); g.lineTo(w * 0.80 + Math.cos(a) * 15 * u, h * 0.85 + Math.sin(a) * 6.5 * u); g.stroke(); }
  } else {
    // the net behind his back
    mesh(0, h * 0.47, w, h * 0.66, 0.35);
    line(g, [[0, h * 0.47], [w, h * 0.47]], 2.4 * u, white);
  }
}

/** Paints one shot as it is `ms` from the contact (0: the still picture). `live`: it is moving, so the ball is where it is now. */
export function paintMove(g: CanvasRenderingContext2D, w: number, h: number, a: Appearance, m: Move, ms: number, live: boolean, open = true): void {
  const female = a.gender === 'female', k = (h * m.tall) / 330, X = w * m.x, Y = h * 0.95, u = w / 160;
  const joints = (t: number): ReturnType<typeof solve> => solve(along(m.keys, t), { female, jump: m.air?.(t) });
  const at = (p: P2): P2 => [X + (p[0] - 100) * k, Y + (p[1] - 334) * k];
  g.save();
  place(g, w, h, m.set);
  // the sweep of the racket up to now
  const swing: Array<{ near: P2; far: P2 }> = [];
  for (let t = Math.max(m.from, ms - 230); t <= ms; t += 7) { const r = racketAt(joints(t), m.yaw(t)); swing.push({ near: at(r.face), far: at(r.far) }); }
  if (ms > -260 && ms < 330) swing.forEach((b, i) => {
    if (!i) return;
    const p = swing[i - 1];
    g.globalAlpha = (i / swing.length) ** 1.6 * 0.6;
    g.fillStyle = '#ffffff';
    g.beginPath(); g.moveTo(...p.near); g.lineTo(...p.far); g.lineTo(...b.far); g.lineTo(...b.near); g.fill();
  });
  g.globalAlpha = 1;
  const hit = at(racketAt(joints(0), m.yaw(0)).face), out: P2[] = [hit, ...m.out.map(([x, y]): P2 => [x * w, y * h])];
  const way = (n: number): void => { g.fillStyle = '#ffffff'; for (let i = 1; i < n; i++) { const p = wayAt(out, i / 22); g.globalAlpha = 0.25 + (i / 22) * 0.55; g.beginPath(); g.arc(p[0], p[1], 1.15 * u, 0, Math.PI * 2); g.fill(); } g.globalAlpha = 1; };
  const ball = (p: P2, s: number): void => {
    const r = 5.4 * u * s, b = g.createRadialGradient(p[0] - r * 0.3, p[1] - r * 0.4, r * 0.1, p[0], p[1], r * 1.1);
    b.addColorStop(0, '#f6ff8a'); b.addColorStop(0.5, '#dcf52c'); b.addColorStop(1, '#a5bd10');
    g.fillStyle = b; g.beginPath(); g.arc(p[0], p[1], r, 0, Math.PI * 2); g.fill(); g.lineWidth = 1.1 * u; g.strokeStyle = '#14213D'; g.stroke();
  };
  // his shadow, himself
  g.fillStyle = 'rgba(6,20,40,.35)'; g.beginPath(); g.ellipse(X, Y, 62 * k, 9 * k, 0, 0, Math.PI * 2); g.fill();
  g.save();
  g.translate(X - 100 * k, Y - 334 * k); g.scale(k, k);
  drawOps(g, drawHuman(lookOf(a), joints(ms), { yaw: m.yaw(ms), mood: 'effort' }));
  g.restore();
  if (!live) { way(22); ball(out[out.length - 1], m.end); if (m.set !== 'corner') ball(hit, 0.95); }
  else if (ms < 0) { const e = Math.max(0, 1 + ms / 620); if (e > 0) ball([mix(m.into[0] * w, hit[0], e), mix(m.into[1] * h, hit[1], e * e)], 0.95); }
  else { const e = Math.min(1, ms / 480); way(Math.round(22 * e)); ball(wayAt(out, e), mix(0.95, m.end, e)); }
  if (!open) {
    // still to come: without colour, under a veil
    g.globalCompositeOperation = 'saturation'; g.fillStyle = '#808080'; g.fillRect(0, 0, w, h);
    g.globalCompositeOperation = 'source-over'; g.fillStyle = 'rgba(214,224,235,.34)'; g.fillRect(0, 0, w, h);
  }
  g.restore();
}
