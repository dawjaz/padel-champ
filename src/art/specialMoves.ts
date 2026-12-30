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
  /** The ball's way to the racket (its start) and from it (shares of the picture, printed by the renderer); how big it is at the end. */
  into: P2;
  out: P2[];
  end: number;
  /** Which of the points of `out` are on the floor. */
  lands: number[];
  /** The rendered court behind him (`public/assets/specials/`), and the two colours of its magic. */
  court: Court;
  glow: readonly [string, string];
  /** What it leaves where it ends. */
  mark: 'fire' | 'venom' | 'lock' | 'ice' | 'dust' | 'sting';
  /** He has his back to the net and his face to us: the ball leaves on the far side of him, so his body covers it (`into`: it comes to him there too). */
  behind?: 'out' | 'into';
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
export const COURTS = ['fence', 'side', 'corner', 'drop', 'deep', 'net'] as const;
export type Court = (typeof COURTS)[number];
export const courtKey = (c: Court): string => `special_court_${c}`;
export const MOVES: Record<string, Move> = {
  sp_skyrocket: {
    keys: smash.keys.map(([t, p]) => [(t - SMASH_HIT) * 1000, p]), from: -720, to: 900, yaw: () => 0.75,
    air: (ms) => { const u = (ms / 1000 + SMASH_HIT - HOP[0]) / HOP[1]; return u > 0 && u < 1 ? 4 * u * (1 - u) * HOP[2] : 0; },
    x: 0.28, tall: 0.53, into: [0.44, 0.0], out: [[0.656, 0.36], [0.754, 0.534], [0.80, 0.34], [0.86, 0.265]], end: 0.6, lands: [1],
    court: 'fence', glow: ['#ffd23f', '#ff5a2b'], mark: 'fire',
  },
  sp_venom: {
    keys: stroke('ov'), from: -760, to: 700, yaw: () => 0.7, x: 0.27, tall: 0.56, into: [0.32, 0.0],
    out: [[0.56, 0.36], [0.705, 0.545], [0.735, 0.485], [0.775, 0.525], [0.83, 0.53]], end: 0.7, lands: [1, 3], court: 'side', glow: ['#e0b3ff', '#8a3dff'], mark: 'venom',
  },
  sp_cornerlock: {
    keys: stroke('ov'), from: -760, to: 700, yaw: () => 0.6, x: 0.27, tall: 0.56, into: [0.24, 0.0],
    out: [[0.50, 0.28], [0.675, 0.40], [0.715, 0.51]], end: 0.65, lands: [2], court: 'corner', glow: ['#fff0b0', '#ffb400'], mark: 'lock',
  },
  sp_freeze: {
    keys: stroke('fhv', 0.05), from: -760, to: 700, yaw: () => 0.8, x: 0.27, tall: 0.62, into: [0.66, 0.30],
    out: [[0.529, 0.32], [0.624, 0.38], [0.723, 0.615]], end: 0.85, lands: [2], court: 'drop', glow: ['#ffffff', '#6fd0ff'], mark: 'ice',
  },
  sp_granwilly: { ...trick('sp_granwilly'), x: 0.40, tall: 0.66, into: [0.12, 0.30], out: [[0.60, 0.52], [0.76, 0.31], [0.858, 0.506]], end: 0.6, lands: [2], behind: 'out', court: 'deep', glow: ['#ffe0a8', '#ff5d7a'], mark: 'dust' },
  sp_scorpion: { ...trick('sp_scorpion'), x: 0.40, tall: 0.62, into: [0.56, 0.0], out: [[0.60, 0.30], [0.745, 0.362], [0.839, 0.559]], end: 0.65, lands: [2], behind: 'into', court: 'net', glow: ['#ffd98a', '#ff3b30'], mark: 'sting' },
};

const mix = (a: number, b: number, t: number): number => a + (b - a) * t;
/** A smooth way through the points, u 0..1. */
function wayAt(pts: ReadonlyArray<P2>, u: number): P2 {
  const n = pts.length - 1, f = Math.min(n - 1e-6, Math.max(0, u) * n), i = Math.floor(f), t = f - i, p = (k: number): P2 => pts[Math.max(0, Math.min(n, k))];
  const c = (a: number, b: number, d: number, e: number): number => 0.5 * (2 * b + (d - a) * t + (2 * a - 5 * b + 4 * d - e) * t * t + (3 * b - a - 3 * d + e) * t ** 3);
  return [c(p(i - 1)[0], p(i)[0], p(i + 1)[0], p(i + 2)[0]), c(p(i - 1)[1], p(i)[1], p(i + 1)[1], p(i + 2)[1])];
}

/** A number of its own for every i, always the same: for sparks and flashes. */
const seed = (i: number, k = 1): number => { const v = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return v - Math.floor(v); };
type G = CanvasRenderingContext2D;

/** The rendered arena, and on top of it what lives: phones flashing in the stands and two beams of light. `clock` in ms. */
function arena(g: G, w: number, h: number, s: number, court: CanvasImageSource | null, clock: number, zoom: number): void {
  if (court) g.drawImage(court, (w - s) / 2, h - s, s, s);
  else { g.fillStyle = '#123f7a'; g.fillRect(-w, -h, w * 3, h * 3); }
  g.globalCompositeOperation = 'lighter';
  const u = s / 160;
  for (let k = 0; k < 2; k++) {
    const x = w * (k ? 0.86 : 0.2) + Math.sin(clock / 1500 + k * 2.4) * w * 0.16;
    const b = g.createLinearGradient(0, h - s, 0, h * 0.9);
    b.addColorStop(0, k ? 'rgba(255,190,110,.18)' : 'rgba(150,200,255,.18)'); b.addColorStop(1, 'rgba(120,160,255,0)');
    g.fillStyle = b; g.beginPath(); g.moveTo(w * (k ? 0.72 : 0.38), h - s * 1.05); g.lineTo(x - 26 * u, h * 0.9); g.lineTo(x + 26 * u, h * 0.9); g.fill();
  }
  for (let i = 0; i < 22; i++) {
    const beat = clock / 900 + seed(i) * 7, t = beat % 1;
    const n = Math.floor(beat);
    if (seed(i + n * 31, 2) > 0.45) continue;
    const a = Math.sin(Math.PI * t) ** 4, x = seed(i + n * 17, 3) * w, y = h - s + s * (0.02 + seed(i + n * 13, 4) * 0.29), r = (1.4 + 2.6 * a) * u / zoom;
    g.globalAlpha = a; g.fillStyle = '#ffffff';
    g.beginPath(); g.moveTo(x - r * 2.2, y); g.lineTo(x, y - r * 0.35); g.lineTo(x + r * 2.2, y); g.lineTo(x, y + r * 0.35); g.fill();
    g.beginPath(); g.moveTo(x, y - r * 2.2); g.lineTo(x + r * 0.35, y); g.lineTo(x, y + r * 2.2); g.lineTo(x - r * 0.35, y); g.fill();
  }
  g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
}

/** The burst at the racket: rays and sparks in the shot's colours, `t` 0..1. */
function burst(g: G, p: P2, u: number, t: number, glow: Move['glow']): void {
  if (t <= 0 || t >= 1) return;
  g.save(); g.globalCompositeOperation = 'lighter'; g.lineCap = 'round';
  const e = 1 - (1 - t) ** 3;
  const core = g.createRadialGradient(p[0], p[1], 0, p[0], p[1], 20 * u);
  core.addColorStop(0, glow[0]); core.addColorStop(0.35, glow[1]); core.addColorStop(1, 'rgba(0,0,0,0)');
  g.globalAlpha = (1 - t) * 0.75; g.fillStyle = core; g.beginPath(); g.arc(p[0], p[1], 20 * u, 0, Math.PI * 2); g.fill();
  for (let i = 0; i < 14; i++) {
    const a = (i / 14) * Math.PI * 2 + seed(i) * 0.4, far = (16 + seed(i, 2) * 18) * u, r1 = 5 * u + far * e, r0 = r1 - (3 + 7 * (1 - t)) * u;
    g.globalAlpha = 1 - t; g.strokeStyle = glow[i % 2]; g.lineWidth = (1.7 - t) * u;
    g.beginPath(); g.moveTo(p[0] + Math.cos(a) * r0, p[1] + Math.sin(a) * r0); g.lineTo(p[0] + Math.cos(a) * r1, p[1] + Math.sin(a) * r1); g.stroke();
  }
  g.restore();
}

/** What the ball leaves behind where it ends; `t` 0..1, 1: all of it there. */
function leave(g: G, m: Move, p: P2, u: number, t: number, clock: number): void {
  if (t <= 0) return;
  const [a, b] = m.glow, TAU = Math.PI * 2, e = 1 - (1 - Math.min(1, t)) ** 3;
  g.save(); g.globalCompositeOperation = 'lighter'; g.lineCap = 'round';
  const ring = (r: number, o: number, c: string, w = 1.6): void => { g.globalAlpha = o; g.strokeStyle = c; g.lineWidth = w * u; g.beginPath(); g.ellipse(p[0], p[1], r * u, r * 0.36 * u, 0, 0, TAU); g.stroke(); };
  if (m.mark === 'lock') {
    for (let k = 0; k < 3; k++) { const v = (clock / 1100 + k / 3) % 1; ring(22 - 15 * v, v * e, k ? b : a, 1.4); }
    g.globalAlpha = 0.9 * e; g.strokeStyle = a; g.lineWidth = 1.5 * u;
    for (const [sx, sy] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const r = (21 - 9 * e) * u; g.beginPath(); g.moveTo(p[0] + sx * r, p[1] + sy * r * 0.35); g.lineTo(p[0] + sx * r, p[1] + sy * r * 0.7); g.lineTo(p[0] + sx * r * 0.6, p[1] + sy * r * 0.7); g.stroke(); }
  } else if (m.mark === 'ice') {
    const mist = g.createRadialGradient(p[0], p[1], 0, p[0], p[1], 30 * u);
    mist.addColorStop(0, 'rgba(190,235,255,.75)'); mist.addColorStop(1, 'rgba(111,208,255,0)');
    g.globalAlpha = 0.8 * e; g.fillStyle = mist; g.save(); g.translate(p[0], p[1]); g.scale(1, 0.42); g.translate(-p[0], -p[1]); g.beginPath(); g.arc(p[0], p[1], 30 * u, 0, TAU); g.fill(); g.restore();
    g.globalCompositeOperation = 'source-over';
    for (let i = 0; i < 9; i++) {   // crystals out of the floor
      const x = p[0] + (i - 4) * 4.6 * u, y = p[1] + (seed(i) - 0.3) * 6 * u, top = (6 + seed(i, 2) * 12) * e * u * (1 - Math.abs(i - 4) * 0.12), lean = (i - 4) * 0.8 * u, r = (1.5 + seed(i, 3) * 1.1) * u;
      g.globalAlpha = 0.95; g.fillStyle = '#bfeaff'; g.beginPath(); g.moveTo(x - r, y); g.lineTo(x + lean, y - top); g.lineTo(x + r, y); g.fill();
      g.fillStyle = '#ffffff'; g.beginPath(); g.moveTo(x - r, y); g.lineTo(x + lean, y - top); g.lineTo(x - r * 0.1, y); g.fill();
    }
  } else if (m.mark === 'venom') {
    g.globalCompositeOperation = 'source-over';
    g.globalAlpha = 0.6 * e; g.fillStyle = b; g.beginPath(); g.ellipse(p[0], p[1] + 1.5 * u, 15 * e * u, 4.6 * e * u, 0, 0, TAU); g.fill();
    for (let i = 0; i < 8; i++) { const v = (clock / 1300 + seed(i)) % 1; g.globalAlpha = (1 - v) * 0.85 * e; g.fillStyle = i % 2 ? a : b; g.beginPath(); g.arc(p[0] + (seed(i, 2) - 0.5) * 24 * u, p[1] - v * 20 * u, (1 + seed(i, 3) * 2.2) * u, 0, TAU); g.fill(); }
  } else if (m.mark === 'fire') {
    for (let i = 0; i < 12; i++) { const ang = seed(i) * TAU, r = (4 + seed(i, 2) * 17) * e * u; g.globalAlpha = 0.9 - 0.4 * seed(i, 3); g.fillStyle = i % 2 ? a : b; g.beginPath(); g.arc(p[0] + Math.cos(ang) * r, p[1] + Math.sin(ang) * r, (0.8 + seed(i, 4) * 1.2) * u, 0, TAU); g.fill(); }
  } else {
    ring(5 + 15 * e, 0.85 - 0.35 * e, a); ring(3 + 9 * e, 0.9 - 0.3 * e, b, 1.2);
    for (let i = 0; i < 10; i++) { const x = (i / 9 - 0.5) * 2; g.globalAlpha = 0.85 - 0.45 * e; g.fillStyle = i % 2 ? a : b; g.beginPath(); g.arc(p[0] + x * 20 * e * u, p[1] - (1 - x * x) * (5 + seed(i) * 13) * Math.sin(Math.PI * Math.min(0.8, e)) * u, (0.8 + seed(i, 2) * 1.3) * u, 0, TAU); g.fill(); }
  }
  g.restore();
}

/** A fast thing leaves a tail: along `pts`, thin and faint at its start, wide and bright at its end. */
function comet(g: G, pts: P2[], w: number, glow: Move['glow']): void {
  g.save(); g.lineCap = 'round'; g.globalCompositeOperation = 'lighter';
  for (const [k, c, o] of [[1, glow[1], 0.55], [0.42, glow[0], 0.8]] as const) for (let i = 1; i < pts.length; i++) {
    const t = i / (pts.length - 1);
    g.globalAlpha = o * t ** 1.3; g.strokeStyle = c; g.lineWidth = w * k * (0.15 + 0.85 * t);
    g.beginPath(); g.moveTo(...pts[i - 1]); g.lineTo(...pts[i]); g.stroke();
  }
  g.restore();
}

interface Stage { s: number; x: number; y: number; k: number }
/** Himself, his racket's sweep, the ball and all that burns, `ms` from the contact. `lit`: with what the ball leaves on the court. */
function player(g: G, w: number, h: number, a: Appearance, m: Move, ms: number, live: boolean, st: Stage, lit: boolean, clock: number): void {
  const female = a.gender === 'female', { s, x: X, y: Y, k } = st, u = s / 160;
  const joints = (t: number): ReturnType<typeof solve> => solve(along(m.keys, t), { female, jump: m.air?.(t) });
  const at = (p: P2): P2 => [X + (p[0] - 100) * k, Y + (p[1] - 334) * k];
  const spot = ([x, y]: P2): P2 => [w / 2 + (x - 0.5) * s, h - (1 - y) * s];
  const hit = at(racketAt(joints(0), m.yaw(0)).face), out: P2[] = [hit, ...m.out.map(spot)], end = out[out.length - 1], fly = 480;
  const e = live ? Math.max(0, Math.min(1, ms / fly)) : 1;
  const ball = (p: P2, z: number): void => {
    const r = 5.4 * u * z, b = g.createRadialGradient(p[0] - r * 0.3, p[1] - r * 0.4, r * 0.1, p[0], p[1], r * 1.1);
    b.addColorStop(0, '#f6ff8a'); b.addColorStop(0.5, '#dcf52c'); b.addColorStop(1, '#a5bd10');
    g.fillStyle = b; g.beginPath(); g.arc(p[0], p[1], r, 0, Math.PI * 2); g.fill(); g.lineWidth = 1.1 * u; g.strokeStyle = '#14213D'; g.stroke();
  };
  if (lit && m.lands.length) for (const i of m.lands) {
    const since = live ? ms - (i + 1) / out.length * fly : 400;
    if (i < out.length - 2 && since > 0) leave(g, { ...m, mark: 'dust' }, out[i + 1], u * 0.6, since / 420, clock);
  }
  if (lit) leave(g, m, end, u, live ? (ms - fly * 0.9) / 420 : 1, clock);
  g.fillStyle = 'rgba(6,20,40,.4)'; g.beginPath(); g.ellipse(X, Y, 62 * k, 9 * k, 0, 0, Math.PI * 2); g.fill();
  // the sweep of the racket up to now, in the shot's colours
  if (ms > -260 && ms < 330) {
    const swing: Array<{ near: P2; far: P2 }> = [];
    for (let t = Math.max(m.from, ms - 240); t <= ms; t += 7) { const r = racketAt(joints(t), m.yaw(t)); swing.push({ near: at(r.face), far: at(r.far) }); }
    const fade = Math.min(1, (330 - ms) / 200);
    swing.forEach((b, i) => {
      if (!i) return;
      const p = swing[i - 1], t = i / swing.length;
      g.globalAlpha = t ** 1.5 * 0.75 * fade; g.fillStyle = t > 0.75 ? '#ffffff' : m.glow[t > 0.45 ? 0 : 1];
      g.beginPath(); g.moveTo(...p.near); g.lineTo(...p.far); g.lineTo(...b.far); g.lineTo(...b.near); g.fill();
    });
    g.globalAlpha = 1;
  }
  const flight = (): void => {
    if (live && ms < 0) { const q = Math.max(0, 1 + ms / 620), from = spot(m.into); if (q > 0) ball([mix(from[0], hit[0], q), mix(from[1], hit[1], q * q)], 0.95); return; }
    const n = Math.max(2, Math.round(26 * e)), tail: P2[] = [];
    for (let i = live ? Math.max(0, n - 15) : 0; i <= n; i++) tail.push(wayAt(out, (i / n) * e));
    const old = live ? Math.max(0, 1 - Math.max(0, ms - fly) / 260) : 1;
    if (old > 0) { g.save(); g.globalAlpha = old; comet(g, tail, 7 * u * old, m.glow); g.restore(); }
    burst(g, hit, u, live ? ms / 330 : 0.42, m.glow);
    ball(wayAt(out, e), mix(0.95, m.end, e));
  };
  // (in the last moments before the contact it drops in between his legs, on the far side of the racket)
  const under = m.behind === 'into' || (m.behind === 'out' && !(live && ms < -60));
  if (under) flight();
  g.save();
  g.translate(X - 100 * k, Y - 334 * k); g.scale(k, k);
  drawOps(g, drawHuman(lookOf(a), joints(ms), { yaw: m.yaw(ms), mood: 'effort' }));
  g.restore();
  if (!under) flight();
}

/** Paints one shot on its court as it is `ms` from the contact (0: the still picture). `live`: it is moving. `clock`: for all that goes on by itself. */
export function paintMove(g: G, w: number, h: number, a: Appearance, m: Move, ms: number, live: boolean, open: boolean, court: CanvasImageSource | null, clock: number): void {
  const s = Math.max(w, h), st: Stage = { s, x: w / 2 + (m.x - 0.5) * s, y: h - 0.05 * s, k: (s * m.tall) / 330 };
  // the camera leans in to the contact and lets go again
  const zoom = live ? 1 + 0.07 * Math.exp(-(((ms - 40) / (ms < 40 ? 420 : 260)) ** 2)) : 1;
  g.save();
  g.translate(st.x + 0.12 * s, h * 0.6); g.scale(zoom, zoom); g.translate(-st.x - 0.12 * s, -h * 0.6);
  arena(g, w, h, s, court, clock, zoom);
  player(g, w, h, a, m, ms, live, st, true, clock);
  g.restore();
  if (!open) {
    // still to come: without colour, under a veil
    g.save();
    g.globalCompositeOperation = 'saturation'; g.fillStyle = '#808080'; g.fillRect(0, 0, w, h);
    g.globalCompositeOperation = 'source-over'; g.fillStyle = 'rgba(20,32,56,.45)'; g.fillRect(0, 0, w, h);
    g.restore();
  }
}

/** The same shot without the court, for the band of the cut-in in a match. */
export function paintFilm(g: G, w: number, h: number, a: Appearance, m: Move, ms: number): void {
  player(g, w, h, a, m, ms, true, { s: w, x: w * 0.46, y: h * 0.95, k: (h * m.tall * 1.18) / 330 }, false, 0);
}
