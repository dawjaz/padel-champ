// Draws the skeleton as the game's own hero: the same outline, colours, clothes, hair and racket, but the limbs taper like limbs, bend at
// the joints of the skeleton and get shorter when they point at the viewer. The view can be any angle, not only front, back and side.
import { racketOps, OUTLINE, type ToonLook } from '../toon/character';
import { RACKET, racketGeom, TOON_CM } from '../racketShape';
import { ellipsePath, luma, rotateAbout, shadeHex, translate, type Mat, type Op, type PathOp } from '../toon/ops';
import { add, apply, clamp, len, norm, sub, type Joints, type M3, type V3 } from './skeleton';

const { sin, cos, hypot, max, min, abs, PI, atan2 } = Math;
type P2 = [number, number];
/** Figure units per metre; the soles stand on y 334, like the old figure, and the head keeps its size. */
export const UNIT_M = 172;
const FLOOR = 334;
/** The camera looks down a little: feet that point at the viewer show their top. */
const TILT = 0.13;
const r1 = (v: number): number => Math.round(v * 10) / 10;
const pth = (d: string, o: Omit<PathOp, 'k' | 'd'> = {}): PathOp => ({ k: 'p', d, ...o });

export type Mood = 'smile' | 'grin' | 'effort' | 'focus' | 'sad' | 'proud';
export interface DrawOpts { yaw: number; mood?: Mood; blink?: boolean; /** Where the eyes look, on top of the head (-1..1). */ gaze?: P2; racket?: boolean; shadow?: boolean; /** Small on the court: no fingers, laces, folds or knee caps (nobody sees them, the phone draws them). */ small?: boolean }

interface S3 { x: number; y: number; z: number }

/** A smooth closed outline through points (Catmull-Rom as Beziers). */
function closed(p: P2[], k = 1): string {
  const n = p.length, t = k / 6;
  let d = `M${r1(p[0][0])} ${r1(p[0][1])}`;
  for (let i = 0; i < n; i++) {
    const a = p[(i + n - 1) % n], b = p[i], c = p[(i + 1) % n], e = p[(i + 2) % n];
    d += `C${r1(b[0] + (c[0] - a[0]) * t)} ${r1(b[1] + (c[1] - a[1]) * t)} ${r1(c[0] - (e[0] - b[0]) * t)} ${r1(c[1] - (e[1] - b[1]) * t)} ${r1(c[0])} ${r1(c[1])}`;
  }
  return d + 'Z';
}

/** The outline of a limb: circles of changing radius along a line. */
function tube(c: P2[], r: number[], ends: [boolean, boolean] = [true, true]): string {
  const n = c.length, L: P2[] = [], Rr: P2[] = [], span = hypot(c[n - 1][0] - c[0][0], c[n - 1][1] - c[0][1]);
  if (span < max(...r) * 0.35) { const m = max(...r), i = r.indexOf(m); return ellipsePath(r1(c[i][0]), r1(c[i][1]), r1(m), r1(m)); }
  let ang0 = 0, ang1 = 0;
  for (let i = 0; i < n; i++) {
    const a = c[max(0, i - 1)], b = c[min(n - 1, i + 1)], l = hypot(b[0] - a[0], b[1] - a[1]) || 1, tx = (b[0] - a[0]) / l, ty = (b[1] - a[1]) / l;
    if (i === 0) ang0 = atan2(ty, tx); if (i === n - 1) ang1 = atan2(ty, tx);
    L.push([c[i][0] + ty * r[i], c[i][1] - tx * r[i]]); Rr.push([c[i][0] - ty * r[i], c[i][1] + tx * r[i]]);
  }
  const cap = (o: P2, rad: number, from: number, round: boolean): P2[] => (round ? [0.25, 0.5, 0.75] : []).map((u) => [o[0] + cos(from + PI * u) * rad, o[1] + sin(from + PI * u) * rad] as P2);
  return closed([...L, ...cap(c[n - 1], r[n - 1], ang1 - PI / 2, ends[1]), ...Rr.reverse(), ...cap(c[0], r[0], ang0 + PI / 2, ends[0])]);
}

const mid = (a: P2, b: P2, t: number): P2 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];

/** Hair, face and ears in the old figure's coordinates (chin at 100, 94). `a`: the angle of the face to the viewer. */
function headOps(L: ToonLook, a: number, o: DrawOpts, raised = 0): { behind: Op[]; ops: Op[] } {
  const sk = L.skin, skd = shadeHex(sk, 0.8), hd = shadeHex(L.hair, 0.62), hh = shadeHex(L.hair, 1.7, 0.9), OL = OUTLINE;
  const shp = (d: string, fill: string, sw = 2.6): PathOp => pth(d, { fill, stroke: OL, sw });
  const behind: Op[] = [], h: Op[] = [], mood = o.mood ?? 'smile', st = L.style, s = sin(a), away = abs(a) > 1.85;
  const AFRO = 'M100 -6 C 142 -6 158 30 152 60 C 148 84 128 92 100 92 C 72 92 52 84 48 60 C 42 30 58 -6 100 -6 Z';
  const BUN = 'M100 -2 C 112 -2, 120 6, 120 14 C 120 24, 110 28, 100 28 C 90 28, 80 24, 80 14 C 80 6, 88 -2, 100 -2 Z';
  if (abs(a) > 0.98 && !away) {
    // profile, drawn looking to the right
    const m: Mat = s >= 0 ? [1, 0, 0, 1, 0, 0] : [-1, 0, 0, 1, 200, 0], q: Op[] = [], b: Op[] = [];
    if (st === 'afro') b.push(shp(AFRO, L.hair));
    if (st === 'long') b.push(shp('M72 50 C 60 92, 62 126, 76 138 L 100 122 L 98 86 Z', L.hair));
    if (st === 'ponytail') b.push(shp('M74 40 C 36 38, 30 84, 50 112 C 58 118, 64 108, 58 98 C 52 80, 60 64, 78 58 Z', L.hair));
    q.push(shp('M70 50 C 68 22, 100 12, 124 24 C 136 31, 138 43, 137 53 C 139 58, 142 62, 143.5 66 C 144.5 69.5, 141 71, 138.6 72 C 140 75, 139 77, 137 78 C 138 82, 136 88, 129 91 C 119 95, 106 96, 94 90 C 78 82, 70 68, 70 50 Z', sk));
    q.push(pth('M94 90 C 106 96, 120 95, 129 91 C 122 91, 110 90, 100 84 Z', { fill: skd, a: 0.5 }));
    q.push(pth(ellipsePath(124, 55, 5.4, o.blink ? 1.2 : 6), { fill: o.blink ? skd : '#ffffff', stroke: OL, sw: 2 }));
    if (!o.blink) { q.push(pth(ellipsePath(126.4, 55.6, 3.4, 3.9), { fill: L.eye }), pth(ellipsePath(127, 55.6, 1.9, 2.1), { fill: '#0b0b12' }), pth(ellipsePath(127.8, 54, 1.2, 1.2), { fill: '#ffffff' })); }
    q.push(pth(mood === 'effort' || mood === 'focus' ? 'M115 44 C 121 43, 128 45, 133 49' : 'M115 44 C 120 40, 128 40, 133 45', { stroke: hd, sw: L.female ? 2.8 : 3.8, cap: 'round' }));
    q.push(pth(mood === 'grin' ? 'M121 76 C 126 85, 133 84, 137 77 Z' : mood === 'sad' ? 'M126 84 C 129 80, 133 79, 136 80' : 'M125 79 C 129 83, 134 82, 137 78', mood === 'grin' ? { fill: '#ffffff', stroke: OL, sw: 2 } : { stroke: L.lip, sw: 2.4, cap: 'round' }));
    q.push(pth(ellipsePath(116, 71, 6, 3.4), { fill: '#e8706a', a: 0.2 }));
    if (st !== 'bald' && st !== 'afro') q.push(shp('M68 54 C 62 18, 104 6, 128 20 C 140 26, 142 38, 137 45 C 130 38, 118 35, 106 38 C 97 40, 92 45, 91 53 C 88 54, 86 58, 87 63 C 87 72, 90 82, 96 88 L 84 86 C 72 78, 66 64, 68 54 Z', L.hair), pth('M82 26 C 94 16, 112 16, 126 24', { stroke: hh, sw: 4, cap: 'round', a: 0.7 }));
    if (st === 'afro') q.push(shp('M70 50 C 68 24, 88 14, 108 16 C 128 18, 140 30, 138 46 C 130 38, 118 34, 106 36 C 94 38, 84 44, 80 58 Z', L.hair));
    if (st === 'bun') q.push({ k: 'g', m: translate(-24, 10), ops: [shp(BUN, L.hair)] });
    q.push(pth(ellipsePath(97, 61, 5.6, 7.6), { fill: sk, stroke: OL, sw: 2.2 }), pth('M95 58 C 99 57, 100 62, 97 65', { stroke: skd, sw: 1.8, cap: 'round' }));
    if (L.band) q.push(shp('M70 42 C 90 32, 126 30, 139 44 L 138 53 C 124 41, 92 43, 70 53 Z', L.band));
    if (L.cap) q.push(shp('M68 44 C 66 14, 124 6, 138 36 C 120 30, 90 34, 68 44 Z', L.cap), shp('M130 36 C 148 38, 160 42, 164 48 C 150 46, 138 44, 128 44 Z', shadeHex(L.cap, 0.7)));
    return { behind: [{ k: 'g', m, ops: b }], ops: [{ k: 'g', m, ops: q }] };
  }
  const lifted = clamp(raised, 0, 1);
  const f = away ? 0 : s * 15, e = 1 - abs(s) * 0.55; // how far the face has turned, and how much of the far ear is left
  const ear = (x: number, k: number, sd: number): void => { if (k > 0.25) h.push(pth(ellipsePath(x, 56, 6 * k, 8), { fill: sk, stroke: OL, sw: 2.4 }), pth(`M${x + sd * 1} 52 q${sd * 3} 3 0 7`, { stroke: skd, sw: 1.7, cap: 'round' })); };
  if (!away) {
    if (st === 'long') behind.push(shp('M64 44 C 58 90, 60 120, 70 134 L 90 118 L 110 118 L 130 134 C 140 120, 142 90, 136 44 Z', L.hair));
    if (st === 'afro') behind.push(shp(AFRO, L.hair));
    if (st === 'ponytail') behind.push(shp('M126 36 C 156 36 168 70 160 112 C 154 124 146 120 148 108 C 150 84 140 62 124 56 Z', L.hair));
  }
  // from behind with the head turned: the hair slides back, the cheek shows on one side and the ear on that side comes round
  const back34 = away && abs(s) > 0.28, slide = away ? -s * 8 : 0;
  if (!back34) { ear(68 + f * 0.25, s > 0 ? 1 : e, -1); ear(132 + f * 0.25, s < 0 ? 1 : e, 1); }
  // the jaw: broader cheeks, a chin instead of a point
  const c = f * 0.35;
  h.push(shp(`M68 44 C 68 21, 132 21, 132 44 C 132 60, ${r1(129 + c)} 74, ${r1(119 + c)} 85 C ${r1(113 + c)} 91, ${r1(107 + c)} 94, ${r1(100 + c)} 94 C ${r1(93 + c)} 94, ${r1(87 + c)} 91, ${r1(81 + c)} 85 C ${r1(71 + c)} 74, 68 60, 68 44 Z`, sk));
  h.push(pth(`M123 38 C 131 52, 128 72, ${r1(110 + c)} 92 C ${r1(118 + c)} 88, 128 76, 131 58 C 132 48, 129 41, 123 38Z`, { fill: skd, a: 0.5 }));
  if (!away) {
    const g = o.gaze ?? [0, 0], face: Op[] = [], open = mood === 'effort' ? 4.4 : mood === 'focus' ? 5.2 : mood === 'grin' ? 5.4 : 6.2;
    for (const sd of [-1, 1]) {
      const x = 100 + sd * 14, far = clamp(1 - s * sd * 0.28, 0.72, 1.05), ex = 7.2 * far;
      if (o.blink || mood === 'proud') face.push(pth(`M${r1(x - ex)} 58 C ${r1(x - ex / 2)} ${mood === 'proud' ? 53 : 62}, ${r1(x + ex / 2)} ${mood === 'proud' ? 53 : 62}, ${r1(x + ex)} 58`, { stroke: OL, sw: 2.6, cap: 'round' }));
      else {
        const px = x + 0.6 + g[0] * 2.2, py = 58.6 + g[1] * 1.8, pr = min(4.2, open - 0.5);
        face.push(pth(ellipsePath(x, 58, r1(ex), open), { fill: '#ffffff' }), pth(ellipsePath(r1(px), r1(py), 4.2 * far, pr), { fill: L.eye }), pth(ellipsePath(r1(px), r1(py), 2.2, min(2.3, pr)), { fill: '#0b0b12' }), pth(ellipsePath(r1(px + 1.5), r1(py - 1.7), 1.4, 1.3), { fill: '#ffffff' }));
        // the lid is heavier than the rest of the outline
        face.push(pth(ellipsePath(x, 58, r1(ex), open), { stroke: OL, sw: 1.5 }), pth(`M${r1(x - ex)} 57.4 C ${r1(x - ex * 0.6)} ${r1(58 - open * 1.28)}, ${r1(x + ex * 0.6)} ${r1(58 - open * 1.28)}, ${r1(x + ex)} 57.4`, { stroke: OL, sw: 2.7, cap: 'round' }));
        if (L.female) face.push(pth(`M${r1(x + sd * ex)} 57 q${sd * 3} -1 ${sd * 5} -4`, { stroke: OL, sw: 2, cap: 'round' }));
      }
      const bw = { stroke: hd, sw: L.female ? 2.8 : 3.8, cap: 'round' as const }, X = (k: number): number => r1(x + sd * k * far);
      face.push(pth(mood === 'effort' || mood === 'focus' ? `M${X(-7)} 49.5 C ${X(-2)} 46, ${X(4)} 44.5, ${X(9)} 46` : mood === 'sad' ? `M${X(-7)} 42 C ${X(-2)} 43, ${X(4)} 45, ${X(9)} 48.5` : mood === 'grin' ? `M${X(-7)} 44.5 C ${X(-2)} 39, ${X(4)} 38.5, ${X(9)} 43` : `M${X(-7)} 46.5 C ${X(-2)} 42.5, ${X(4)} 42, ${X(9)} 45.5`, bw));
      face.push(pth(ellipsePath(100 + sd * 21, 71.5, 6, 3.4), { fill: '#e8706a', a: mood === 'grin' ? 0.32 : 0.2 }));
    }
    face.push(pth(`M${r1(99.5 + f * 0.12)} 60 C ${r1(98 + f * 0.25)} 66, ${r1(96.5 + f * 0.3)} 69.5, ${r1(98 + f * 0.25)} 71 C ${r1(100 + f * 0.2)} 72.6, ${r1(103 + f * 0.1)} 72, ${r1(104 + f * 0.1)} 70`, { stroke: skd, sw: 2.4, cap: 'round' }));
    if (mood === 'sad') face.push(pth('M91 83.5 C 96 79, 104 79, 109 83.5', { stroke: OL, sw: 2.6, cap: 'round' }));
    else if (mood === 'grin') face.push(pth('M86.5 76 C 92 77.8, 108 77.8, 113.5 76 C 112 86.5, 106 89.6, 100 89.6 C 94 89.6, 88 86.5, 86.5 76 Z', { fill: '#7a2430', stroke: OL, sw: 2.2 }), pth('M88.4 77.4 C 93 78.8, 107 78.8, 111.6 77.4 L 110.6 81 C 105 82.4, 95 82.4, 89.4 81 Z', { fill: '#ffffff' }), pth('M94 87 C 97 84.6, 103 84.6, 106 87 C 103 89, 97 89, 94 87 Z', { fill: '#e2707a' }));
    else if (mood === 'effort') face.push(pth('M90 78.5 C 95 76.5, 105 76.5, 110 78.5 L 109 84 C 104 85.6, 96 85.6, 91 84 Z', { fill: '#ffffff', stroke: OL, sw: 2.2 }), pth('M91 81.2 H109.4 M96.5 77.6 V84.8 M103.5 77.6 V84.8', { stroke: OL, sw: 1, a: 0.55 }));
    else if (mood === 'focus') face.push(pth('M92.5 81 C 97 82.4, 104 82.2, 108 80', { stroke: OL, sw: 2.5, cap: 'round' }));
    else face.push(pth('M88.5 77.5 C 95 85.5, 105 85.5, 111.5 77.5 C 105 80, 95 80, 88.5 77.5 Z', { fill: '#ffffff', stroke: OL, sw: 1.9 }), pth('M88 77 C 95 80.4, 105 80.4, 112 77', { stroke: L.lip, sw: 2.2, cap: 'round' }));
    // a raised chin: the face slides up on the head and gets shorter, the fringe goes with it
    h.push({ k: 'g', m: [cos(a) * 0.12 + 0.88, 0, 0, 1 - lifted * 0.1, 100 * (0.12 - cos(a) * 0.12) + f, -lifted * 2 - raised * 9], ops: face });
    const hx = f * 0.4;
    if (st === 'short' || st === 'ponytail' || st === 'long' || st === 'bun') h.push({ k: 'g', m: translate(hx * 0.4, -lifted * 9), ops: [shp('M65 54 C 58 18, 96 8, 112 12 C 134 16, 144 36, 135 56 C 134 48, 130 42, 124 38 C 112 44, 96 40, 82 36 C 74 40, 70 46, 65 54 Z', L.hair), pth('M76 26 C 86 18, 102 16, 114 20', { stroke: hh, sw: 4, cap: 'round', a: 0.7 })] });
    if (st === 'bun') h.push(shp(BUN, L.hair), pth('M90 8 C 96 3, 104 3, 110 8', { stroke: hh, sw: 3, cap: 'round', a: 0.7 }));
    if (st === 'afro') h.push(shp('M68 48 C 64 24, 82 14, 100 14 C 118 14, 136 24, 132 48 C 128 40, 120 34, 110 34 C 100 38, 90 38, 80 34 C 74 38, 70 44, 68 48 Z', L.hair), pth('M72 22 C 84 8, 112 8, 128 22', { stroke: hh, sw: 4, cap: 'round', a: 0.6 }));
  } else {
    const to = h.length;
    if (st === 'afro') h.push(shp(AFRO, L.hair));
    else if (st !== 'bald') h.push(shp('M66 52 C 62 14, 138 14, 134 52 C 133 66, 126 77, 116 80 C 106 82, 94 82, 84 80 C 74 77, 67 66, 66 52 Z', L.hair), pth('M78 40 C 86 30, 106 28, 118 34', { stroke: hh, sw: 4, cap: 'round', a: 0.6 }));
    if (st === 'bun') h.push(shp(BUN, L.hair));
    if (st === 'ponytail') h.push(shp('M92 58 C 108 58 116 70 114 94 C 112 124 104 130 98 128 C 92 124 94 100 92 86 C 90 72 90 64 92 58 Z', L.hair));
    if (slide) h.push({ k: 'g', m: translate(slide, 0), ops: h.splice(to) });
    if (back34 && st !== 'afro' && st !== 'long') ear(s > 0 ? 132 - s * 20 : 68 - s * 20, 1, Math.sign(s));
  }
  if (st === 'bald') h.push(pth(ellipsePath(88, 40, 9, 3.4), { fill: '#ffffff', a: 0.35, m: rotateAbout(-20, 88, 40) }));
  const brow = away ? 0 : -lifted * 11, onBrow = (...ops: Op[]): void => { h.push(brow ? { k: 'g', m: translate(0, brow), ops } : ops[0], ...(brow ? [] : ops.slice(1))); };
  if (L.band) onBrow(shp('M67 40 C 80 32, 120 32, 133 40 L 133 50 C 120 42, 80 42, 67 50 Z', L.band));
  if (L.cap) onBrow(shp('M66 44 C 62 14, 138 14, 134 44 C 120 36, 80 36, 66 44 Z', L.cap), ...(away ? [] : [shp('M70 42 C 90 46, 124 46, 142 52 C 140 42, 120 38, 100 38 Z', shadeHex(L.cap, 0.7))]));
  if (away && st === 'long') h.push(shp('M64 54 C 56 96, 60 126, 74 136 L 96 124 L 104 124 L 126 136 C 140 126, 144 96, 136 54 C 126 64, 74 64, 64 54 Z', L.hair));
  return { behind, ops: h };
}

/** The picture of a posed skeleton, in the old figure's units (soles at y 334, middle at x 100). `yaw` 0: he faces the viewer, PI: seen from behind. */
export function drawHuman(L: ToonLook, J: Joints, o: DrawOpts): Op[] {
  const cy = cos(o.yaw), sy = sin(o.yaw), ct = cos(TILT), st = sin(TILT), U = UNIT_M, OL = OUTLINE;
  const turn = (v: V3): V3 => [v[0] * cy + v[2] * sy, v[1], -v[0] * sy + v[2] * cy];
  const dir = (v: V3): S3 => { const t = turn(v); return { x: t[0], y: -(t[1] * ct - t[2] * st), z: t[2] * ct + t[1] * st }; };
  const pr = (v: V3): S3 => { const d = dir(v); return { x: 100 + d.x * U, y: FLOOR + d.y * U, z: d.z }; };
  const p2 = (v: V3): P2 => { const q = pr(v); return [q.x, q.y]; };
  const zOf = (...v: V3[]): number => v.reduce((a, q) => a + dir(q).z, 0) / v.length;
  const sk = L.skin, skd = shadeHex(sk, 0.78), slim = L.female ? 0.88 : 1;
  const items: Array<{ z: number; ops: Op[] }> = [], put = (z: number, ops: Op[]): void => { items.push({ z, ops }); };
  const fine = !o.small;
  const part = (d: string, fill: string, sw = 2.6): PathOp => pth(d, { fill, stroke: OL, sw });
  /** The shaded side of a limb: the same tube, thinner, pushed away from the light (upper left). */
  const shade = (c: P2[], r: number[], fill: string, k = 0.42): PathOp => pth(tube(c.map(([x, y], i) => [x + r[i] * 0.4, y + r[i] * 0.3] as P2), r.map((v) => v * k)), { fill, a: 0.38 });

  /** Two bones as one limb: the outline goes round both, so an elbow or a knee is a bend and not a ball joint; a folded limb keeps its edge. */
  const jointed = (d1: string, d2: string, fill: string): Op[] => [pth(d1, { stroke: OL, sw: 5.2 }), pth(d2, { stroke: OL, sw: 5.2 }), pth(d1, { fill }), pth(d2, { fill })];
  const folded = (a: P2, j: P2, b: P2): boolean => { const u: P2 = [a[0] - j[0], a[1] - j[1]], v: P2 = [b[0] - j[0], b[1] - j[1]], l = hypot(...u) * hypot(...v); return hypot(...u) < 12 || hypot(...v) < 12 || (u[0] * v[0] + u[1] * v[1]) / (l || 1) > 0.12; };

  // ---- legs: thigh, shin, sock, shoe, the leg of the shorts
  const hem = L.skirt ? 0 : 0.56;
  for (const s of [-1, 1]) {
    const [hip, kn, an, to, he] = s < 0 ? [J.hipR, J.knR, J.anR, J.toR, J.heR] : [J.hipL, J.knL, J.anL, J.toL, J.heL];
    const H = p2(hip), K = p2(kn), A = p2(an), zt = zOf(hip, kn), zs = zOf(kn, an), W = L.female ? 0.94 : 1;
    const tr = [16, 15.2, 12.6, 11].map((v) => v * W), tc: P2[] = [H, mid(H, K, 0.35), mid(H, K, 0.75), K];
    const sr = [10.6, 11.6, 11, 7.6, 7].map((v) => v * W), calf = 0.022; // the calf stands out behind the shin
    const back = apply3(J, kn, an, calf), sc: P2[] = [K, p2(back(0.26)), p2(back(0.42, 0.8)), mid(K, A, 0.82), A];
    const bent = folded(H, K, A), dT = tube(tc, tr), dS = tube(sc, sr), thigh = [part(dT, sk), shade(tc, tr, skd)], shin: Op[] = [part(dS, sk), shade(sc, sr, skd)], whole: Op[] = [...jointed(dT, dS, sk), shade(tc, tr, skd), shade(sc, sr, skd)];
    const T = p2(to), Q = p2(he), shoeL = hypot(T[0] - Q[0], T[1] - Q[1]);
    const sockC: P2[] = [mid(K, A, 0.78), mid(K, A, 0.95), [A[0], A[1] + 4]], sock = [part(tube(sockC, [7.9, 7.7, 8]), '#ffffff', 2.4), pth(bandPath(mid(K, A, 0.83), K, A, 7.4), { stroke: L.shirt, sw: 2.4 })];
    // the shoe: heel and toe, a pale sole along the floor side, laces
    const dSh = tube([[Q[0], Q[1] - 0.5], mid(Q, T, 0.45), [T[0], T[1] + 1.2]], [9.6, 10, 9.6]), tilt = (T[1] - Q[1]) / (abs(T[0] - Q[0]) + 14), nose = (u: number, v: number): string => { const m = mid(Q, T, u); return `${r1(m[0])} ${r1(m[1] + v)}`; };
    const x0 = min(Q[0], T[0]) - 16, x1 = max(Q[0], T[0]) + 16, dirX = T[0] >= Q[0] ? 1 : -1, yAt = (x: number): number => (dirX > 0 ? Q[1] + (x - Q[0]) * tilt : Q[1] + (Q[0] - x) * tilt) + 5.4;
    const front = shoeL < 14, y0 = front ? T[1] + 5.6 : yAt(x0), y1 = front ? T[1] + 5.6 : yAt(x1);
    const shoe: Op[] = [
      { k: 'g', m: [1, 0, 0, 1, 0, 0], clip: dSh, ops: [pth(dSh, { fill: L.shoes }), pth(`M${nose(0.55, -12)}L${nose(1.25, -8)}L${nose(1.25, 12)}L${nose(0.72, 12)}Z`, { fill: '#ffffff', a: 0.22 }), pth(`M${r1(x0)} ${r1(y0)}L${r1(x1)} ${r1(y1)}L${r1(x1)} ${r1(y1 + 20)}L${r1(x0)} ${r1(y0 + 20)}Z`, { fill: '#f1f4f8' }), pth(`M${r1(x0)} ${r1(y0)}L${r1(x1)} ${r1(y1)}`, { stroke: OL, sw: 1.7 })] },
      pth(dSh, { stroke: OL, sw: 2.6 }),
    ];
    if (fine) for (const u of front ? [0.35, 0.6] : [0.4, 0.55, 0.7]) { const m = mid(Q, T, u); shoe.push(pth(`M${r1(m[0] - 3.6)} ${r1(m[1] - 6)}q3.6 2.6 7.2 0`, { stroke: '#ffffff', sw: 1.7, cap: 'round', a: 0.9 })); }
    const patch = pth(ellipsePath(r1(K[0]), r1(K[1]), 9.8 * W, 9.8 * W), { fill: sk }), cap = pth(`M${r1(K[0] - 5)} ${r1(K[1] + 5.4)}q5 3.6 10 0`, { stroke: skd, sw: 2.1, cap: 'round', a: abs(cy) > 0.4 && cy * 1 > 0 ? 0.85 : 0.3 });
    const shorts: Op[] = [];
    if (hem) {
      const E = mid(H, K, hem), sw = [18.5, 17.6, 17.2].map((v) => v * W), c: P2[] = [H, mid(H, K, hem * 0.5), E];
      shorts.push(part(tube(c, sw, [true, false]), L.bottom), shade(c, sw, shadeHex(L.bottom, 0.66)), pth(bandPath(mid(H, K, hem - 0.035), H, K, 15.6 * W), { stroke: shadeHex(L.bottom, 0.72), sw: 1.8, a: 0.8 }));
      const sd = dir(apply(J.mP, [s, 0, 0])); if (sd.z > -0.45) { const off = sd.x * 13.5 * W, a0: P2 = [H[0] + off, H[1]], a1: P2 = [E[0] + off, E[1]]; shorts.push(pth(`M${r1(a0[0])} ${r1(a0[1])}L${r1(a1[0])} ${r1(a1[1])}`, { stroke: L.bottomTrim, sw: 3.2 })); }
    }
    // a shin behind its knee (the heel kicked up) goes under the thigh
    const lower = [...shin, ...sock], foot = dir(to).z < dir(an).z ? [...shoe, ...lower] : [...lower, ...shoe], z0 = min(zt, zs) - 0.5;
    put(z0 + (zs < zt - 0.05 ? 0 : 0.001), !bent ? [...(dir(to).z < dir(an).z ? [...shoe, ...whole, ...sock] : [...whole, ...sock, ...shoe]), ...(fine ? [cap] : []), ...shorts] : zs < zt - 0.02 ? [...foot, ...thigh, patch, cap, ...shorts] : [...thigh, ...shorts, ...foot, patch, cap]);
  }

  // ---- trunk: slices of the body from the shoulders to the hips
  const slice = (at: V3, m: M3, w: number, d: number): { l: P2; r: P2; c: P2 } => {
    const c = pr(at), a = dir(apply(m, [w * slim, 0, 0])), b = dir(apply(m, [0, 0, d])), hx = max(0.001, hypot(a.x, b.x)), hy = (a.x * a.y + b.x * b.y) / hx;
    return { l: [c.x - hx * U, c.y - hy * U], r: [c.x + hx * U, c.y + hy * U], c: [c.x, c.y] };
  };
  const on = (o0: V3, m: M3, v: V3): V3 => add(o0, apply(m, v));
  const sl = [slice(on(J.chest, J.mC, [0, 0.150, -0.006]), J.mC, 0.082, 0.058), slice(on(J.chest, J.mC, [0, 0.074, 0]), J.mC, 0.163, 0.09), slice(on(J.chest, J.mC, [0, 0.03, 0.004]), J.mC, 0.168, 0.106), slice(J.spine, J.mS, 0.140, 0.092), slice(on(J.pelvis, J.mP, [0, 0.03, 0]), J.mP, 0.146, 0.096), slice(on(J.pelvis, J.mP, [0, -0.035, 0]), J.mP, 0.158, 0.102)];
  const N = p2(J.neck), nw = 11 * (L.female ? 0.86 : 1), neckL: P2 = [N[0] - nw, N[1] + 4], neckR: P2 = [N[0] + nw, N[1] + 4];
  const zC = zOf(J.chest), trunk: Op[] = [];
  // shorts at the hips / the skirt
  const hl = sl[4], hb = sl[5], cr = p2(on(J.pelvis, J.mP, [0, -0.115, 0]));
  let clothY = cr[1] + 3; // the lowest line of the cloth between the legs
  if (L.skirt) {
    const lo = (v: V3): P2 => { const q = p2(v); return q; }, kl = lo(add(J.hipL, sub(J.knL, J.hipL), 0.5)), krr = lo(add(J.hipR, sub(J.knR, J.hipR), 0.5)), x0 = min(kl[0], krr[0]) - 20, x1 = max(kl[0], krr[0]) + 20, yb = max(kl[1], krr[1]) + 2;
    clothY = yb + 5;
    trunk.push(part(`M${r1(hl.l[0])} ${r1(hl.l[1] - 6)}L${r1(hl.r[0])} ${r1(hl.r[1] - 6)}C${r1(hb.r[0] + 4)} ${r1(hb.r[1])} ${r1(x1 - 2)} ${r1(yb - 16)} ${r1(x1)} ${r1(yb - 4)}C${r1((x0 + x1 * 3) / 4)} ${r1(yb + 5)} ${r1((x0 * 3 + x1) / 4)} ${r1(yb + 5)} ${r1(x0)} ${r1(yb - 4)}C${r1(x0 + 2)} ${r1(yb - 16)} ${r1(hb.l[0] - 4)} ${r1(hb.l[1])} ${r1(hl.l[0])} ${r1(hl.l[1] - 6)}Z`, L.bottom));
    for (const u of [0.28, 0.5, 0.72]) trunk.push(pth(`M${r1(hl.l[0] + (hl.r[0] - hl.l[0]) * u)} ${r1(hl.c[1])}L${r1(x0 + (x1 - x0) * u)} ${r1(yb)}`, { stroke: shadeHex(L.bottom, 0.78), sw: 2.1 }));
    trunk.push(pth(`M${r1(x0)} ${r1(yb - 4)}C${r1((x0 * 3 + x1) / 4)} ${r1(yb + 5)} ${r1((x0 + x1 * 3) / 4)} ${r1(yb + 5)} ${r1(x1)} ${r1(yb - 4)}`, { stroke: L.bottomTrim, sw: 3.2 }));
  } else {
    trunk.push(pth(closed([[hl.l[0] + 2, hl.l[1] - 8], [hl.r[0] - 2, hl.r[1] - 8], [hb.r[0] - 1.5, hb.r[1] + 4], [cr[0] + 6, cr[1] - 1], [cr[0] - 6, cr[1] - 1], [hb.l[0] + 1.5, hb.l[1] + 4]], 0.7), { fill: L.bottom }), pth(`M${r1(cr[0])} ${r1(cr[1] - 14)}L${r1(cr[0])} ${r1(cr[1])}`, { stroke: shadeHex(L.bottom, 0.6), sw: 2.2, cap: 'round' }));
  }
  const lsh: P2[] = [neckL, sl[0].l, sl[1].l, sl[2].l, sl[3].l, sl[4].l, sl[5].l], rsh: P2[] = [neckR, sl[0].r, sl[1].r, sl[2].r, sl[3].r, sl[4].r, sl[5].r];
  const hemC: P2 = [(sl[5].l[0] + sl[5].r[0]) / 2, max(sl[5].l[1], sl[5].r[1]) + 4.5], neckC: P2 = [N[0], N[1] + 8];
  const body = closed([...lsh, hemC, ...rsh.reverse(), neckC], 0.92);
  trunk.push(pth(body, { fill: L.shirt }));
  const face = cos(o.yaw + atan2(J.mC[2][0], J.mC[2][2])), sideX = sin(o.yaw + atan2(J.mC[2][0], J.mC[2][2]));
  // the print, or the band across the chest, lies on the cloth: it turns, shrinks and slides with the body
  const fx = max(0.34, abs(face)), slide = -sideX * 0, A0 = p2(on(J.chest, J.mC, [0, 0.165, 0])), A1 = p2(on(J.pelvis, J.mP, [0, -0.03, 0])), vy = (A1[1] - A0[1]) / 74, vx = (A1[0] - A0[0]) / 74;
  const cloth: Mat = [fx * 0.86 * slim * 1.0, dirY(J.mC, dir) * fx, vx, vy, A0[0] - 100 * fx * 0.86 * slim - 106 * vx + slide, A0[1] - 106 * vy - 100 * dirY(J.mC, dir) * fx];
  const deco: Op[] = L.print ? printOf(L) : [pth('M40 126 C 80 136, 120 136, 160 126 L 160 139 C 120 149, 80 149, 40 139 Z', { fill: L.trim, a: 0.95 })];
  trunk.push({ k: 'g', m: [1, 0, 0, 1, 0, 0], clip: body, ops: [{ k: 'g', m: cloth, ops: deco }, pth(closed([[N[0] + 20, N[1]], [sl[1].r[0] + 8, sl[1].r[1]], [sl[3].r[0] + 8, sl[3].r[1]], [sl[5].r[0] + 8, sl[5].r[1] + 8], [sl[5].r[0] - 13, sl[5].r[1] + 8], [sl[3].r[0] - 9, sl[3].r[1]], [sl[1].r[0] - 14, sl[1].r[1]]]), { fill: shadeHex(L.shirt, 0.55), a: 0.42 }),
    // folds where the trunk bends or turns
    pth(`M${r1(sl[3].l[0])} ${r1(sl[3].l[1] + 2)}q9 5 15 3M${r1(sl[3].r[0])} ${r1(sl[3].r[1] + 6)}q-10 4 -17 1`, { stroke: shadeHex(L.shirt, 0.6), sw: 2, cap: 'round', a: 0.55 })] });
  trunk.push(pth(body, { stroke: OL, sw: 2.6 }));
  // neck, with the muscle that runs down to the collar, and the collar itself
  const HD = p2(J.head), seenFront = face > -0.15, neck: Op[] = [
    part(tube([[N[0], N[1] + 8], mid(N, HD, 0.4), [HD[0], HD[1] - 4]], [nw + 1, nw - 0.6, nw - 0.8]), sk), shade([[N[0], N[1] + 5], [HD[0], HD[1]]], [nw, nw], skd, 0.55),
  ];
  const collar = seenFront ? `M${r1(N[0] - nw - 2)} ${r1(N[1] + 2)}Q${r1(N[0] - 5 + sideX * 5)} ${r1(N[1] + 10)} ${r1(N[0] + sideX * 9)} ${r1(N[1] + 16)}Q${r1(N[0] + 5 + sideX * 5)} ${r1(N[1] + 10)} ${r1(N[0] + nw + 2)} ${r1(N[1] + 2)}` : `M${r1(N[0] - nw - 2)} ${r1(N[1] + 3)}Q${r1(N[0])} ${r1(N[1] + 10)} ${r1(N[0] + nw + 2)} ${r1(N[1] + 3)}`;
  const neckIn: Op[] = seenFront ? [pth(collar + 'Z', { fill: sk }), pth(collar, { stroke: L.trim === '#ffffff' ? '#ffffff' : L.trim, sw: 4.4, cap: 'round' }), pth(collar, { stroke: OL, sw: 1.5, a: 0.9 })] : [pth(collar, { stroke: L.trim, sw: 4, cap: 'round' })];
  put(zC, seenFront ? [...trunk, ...neck, ...neckIn] : [...neck, ...trunk, ...neckIn]);

  // ---- head
  const la = o.yaw + atan2(J.mH[2][0], J.mH[2][2]); let ha = la; while (ha > PI) ha -= 2 * PI; while (ha < -PI) ha += 2 * PI;
  const upv = dir(J.mH[1]), roll = atan2(upv.x, -upv.y), raised = Math.asin(clamp(J.mH[2][1], -1, 1)), nod = raised * -cos(ha) * (abs(ha) > 1.85 ? 1.7 : 1), h = headOps(L, ha, o, raised), k = 0.96;
  const c = cos(roll) * k, q = sin(roll) * k, base: P2 = [HD[0] + sin(ha) * 4, HD[1] + 5 + nod * 9];
  const mh: Mat = [c, q, -q, c, base[0] - (100 * c - 96 * q), base[1] - (100 * q + 96 * c)];
  if (h.behind.length) put(zC - 0.09, [{ k: 'g', m: mh, ops: h.behind }]);
  put(max(zC + 0.03, dir(J.head).z + 0.02), [{ k: 'g', m: mh, ops: h.ops }]);

  // What hangs behind the hips (the arm on the far side in a side view, a hand held in front of him seen from the back) goes under the legs too,
  // which lie half a metre deeper than the rest in this list. Measured along the floor: the camera's tilt does not count.
  const deep = (...v: V3[]): number => v.reduce((a, q) => a + turn(q)[2], 0) / v.length, hips = min(deep(J.pelvis), deep(J.chest)), under = (...v: V3[]): number => deep(...v) * ct + 0.07 - 0.5;
  let farR = false, zRk = 0;
  // The Gran Willy and nothing else: legs wide astride, the racket hand below the hips and between the knees.
  const astride = J.haR[1] < J.pelvis[1] - 0.1 && hypot(J.anL[0] - J.anR[0], J.anL[2] - J.anR[2]) > 0.65 && (J.haR[0] - J.knR[0]) * (J.haR[0] - J.knL[0]) < 0;
  const zRack = (zOf(J.haR, add(J.haR, J.R, 0.33)) + dir(J.haR).z) / 2 + 0.02;
  // ---- arms: sleeve and upper arm, forearm and hand (sorted apart: a hand can be in front of a chest that hides the elbow)
  for (const s of [-1, 1]) {
    const [sh, el, wr, ha3] = s < 0 ? [J.shR, J.elR, J.wrR, J.haR] : [J.shL, J.elL, J.wrL, J.haL], Wd = L.female ? 0.88 : 1;
    const S = p2(sh), E = p2(el), Wp = p2(wr), Hn = p2(ha3), sleeve = 0.64;
    const inn = mid(S, p2(on(J.chest, J.mC, [s * 0.1, 0.085, 0])), 0.62), S1: P2 = [S[0] + (inn[0] - S[0]) * 0.12, S[1] + 2.4];
    const uc: P2[] = [S1, mid(S, E, 0.3), mid(S, E, 0.7), E], ur = [9.4, 11.4, 9.8, 8.6].map((v) => v * Wd), fc: P2[] = [E, mid(E, Wp, 0.28), mid(E, Wp, 0.62), Wp], frd = [8.6, 9.7, 8, 6.2].map((v) => v * Wd);
    const sc: P2[] = [S1, mid(S, E, 0.3), mid(S, E, sleeve)], srr = [12.2, 13, 12.6].map((v) => v * Wd);
    const bare: Op[] = [part(tube(uc, ur), sk), shade(uc, ur, skd)], cuff: Op[] = [part(tube(sc, srr, [true, false]), L.shirt), shade(sc, srr, shadeHex(L.shirt, 0.6)), pth(bandPath(mid(S, E, sleeve - 0.05), S, E, 11.4 * Wd), { stroke: L.print ? L.print.a : L.trim, sw: 2.8 })];
    // the armhole: cloth runs from the chest into the sleeve
    const seam = pth(tube([S1, inn], [10.7 * Wd, 9.6 * Wd]), { fill: L.shirt });
    const dU = tube(uc, ur), dF = tube(fc, frd), fore: Op[] = [part(dF, sk), shade(fc, frd, skd)], ePatch = pth(ellipsePath(r1(E[0]), r1(E[1]), 7.9 * Wd, 7.9 * Wd), { fill: sk });
    const ang = atan2(Hn[1] - Wp[1], Hn[0] - Wp[0]), hand: Op[] = [];
    const holding = s < 0 || J.grip > 0.5, r = 8.6 * Wd;
    if (s < 0 && L.wristband) hand.push(pth(bandPath(mid(E, Wp, 0.9), E, Wp, 6.4 * Wd), { stroke: OL, sw: 8.4 }), pth(bandPath(mid(E, Wp, 0.9), E, Wp, 6.6 * Wd), { stroke: L.wristband, sw: 5.6 }));
    if (o.small) hand.push(part(tube([Wp, Hn], [6.6 * Wd, r]), sk, 2.3));
    else if (holding) {
      // a fist round the handle: the back of the hand, four fingers across, the thumb over them
      const Rr = dir(J.R), l = hypot(Rr.x, Rr.y) || 1, tx = Rr.x / l, ty = Rr.y / l, near = l > 0.25, cx = Hn[0], cyy = Hn[1];
      hand.push(part(tube([Wp, [cx, cyy]], [6.6 * Wd, r + 0.8]), sk, 2.3));
      if (near) { for (const u of [-4.2, 0, 4.2]) hand.push(pth(`M${r1(cx + tx * u - ty * 5.6)} ${r1(cyy + ty * u + tx * 5.6)}q${r1(tx * 1.2 + ty * 5.6)} ${r1(ty * 1.2 - tx * 5.6)} ${r1(ty * 11)} ${r1(-tx * 11)}`, { stroke: skd, sw: 1.8, cap: 'round' })); hand.push(pth(`M${r1(cx - ty * 6.5 + tx * 3)} ${r1(cyy + tx * 6.5 + ty * 3)}L${r1(cx + tx * 8.2)} ${r1(cyy + ty * 8.2)}`, { stroke: OL, sw: 7.4, cap: 'round' }), pth(`M${r1(cx - ty * 6.5 + tx * 3)} ${r1(cyy + tx * 6.5 + ty * 3)}L${r1(cx + tx * 8.2)} ${r1(cyy + ty * 8.2)}`, { stroke: sk, sw: 4.6, cap: 'round' })); }
    } else if (J.open > 0.3) {
      const ca = cos(ang), sa = sin(ang), at = (u: number, v: number): P2 => [Hn[0] + ca * u - sa * v, Hn[1] + sa * u + ca * v], th = s * (cy >= 0 ? 1 : -1), rel = 1 - clamp((J.open - 0.3) / 0.7, 0, 1);
      const fing: Array<[number, number, number]> = [[-4.6, 11.5, -0.18], [-1.6, 14, -0.05], [1.6, 13.4, 0.07], [4.5, 11, 0.2]];
      const lines = fing.map(([v, l, fa]) => { const sp = 1 + (J.open - 0.3) * 0.8, a0 = at(3, v * 0.95), a1 = at(3 + (l - rel * 4.5), (v + sin(fa) * l * 0.5) * sp + rel * 2 * -th); return `M${r1(a0[0])} ${r1(a0[1])}L${r1(a1[0])} ${r1(a1[1])}`; }).join('');
      const t0 = at(-2, th * 5), t1 = at(6 - rel * 2, th * (10.5 - rel * 3));
      const thumb = `M${r1(t0[0])} ${r1(t0[1])}L${r1(t1[0])} ${r1(t1[1])}`, palm = tube([Wp, at(2, 0)], [6.2 * Wd, 7.4 * Wd]);
      hand.push(pth(lines + thumb, { stroke: OL, sw: 7.4, cap: 'round' }), part(palm, sk, 2.3), pth(lines + thumb, { stroke: sk, sw: 4.4, cap: 'round' }), pth(tube([Wp, at(2, 0)], [5.2 * Wd, 6.3 * Wd]), { fill: sk }));
    } else {
      const ca = cos(ang), sa = sin(ang), at = (u: number, v: number): P2 => [Hn[0] + ca * u - sa * v, Hn[1] + sa * u + ca * v], th = s * (cy >= 0 ? 1 : -1);
      hand.push(part(tube([Wp, at(1, 0)], [6.4 * Wd, r + 1]), sk, 2.3));
      for (const v of [-3.8, 0, 3.8]) { const a0 = at(4.5, v), a1 = at(9, v); hand.push(pth(`M${r1(a0[0])} ${r1(a0[1])}L${r1(a1[0])} ${r1(a1[1])}`, { stroke: skd, sw: 1.8, cap: 'round' })); }
      const t0 = at(-2, th * 5.5), t1 = at(5, th * 2.5); hand.push(pth(`M${r1(t0[0])} ${r1(t0[1])}L${r1(t1[0])} ${r1(t1[1])}`, { stroke: OL, sw: 7, cap: 'round' }), pth(`M${r1(t0[0])} ${r1(t0[1])}L${r1(t1[0])} ${r1(t1[1])}`, { stroke: sk, sw: 4.4, cap: 'round' }));
    }
    // the racket: its own plane, seen at whatever angle the hand holds it
    const rack: Op[] = [];
    if (s < 0 && o.racket !== false) {
      const Rv = dir(J.R), X3 = norm([J.R[1] * J.n[2] - J.R[2] * J.n[1], J.R[2] * J.n[0] - J.R[0] * J.n[2], J.R[0] * J.n[1] - J.R[1] * J.n[0]]), X = dir(X3), kR = 0.90;
      let ax = X.x, ay = X.y; const cr2 = ax * -Rv.y - ay * -Rv.x, need = 0.05; // edge on: only the frame is left (racketBody)
      if (abs(cr2) < need) { const l = hypot(Rv.x, Rv.y) || 1, sg = cr2 < 0 ? -1 : 1; ax += (-Rv.y / l) * sg * (need - abs(cr2)); ay += (Rv.x / l) * sg * (need - abs(cr2)); }
      const m: Mat = [ax * kR, ay * kR, -Rv.x * kR, -Rv.y * kR, 0, 0]; m[4] = Hn[0] - m[2] * -12; m[5] = Hn[1] - m[3] * -12;
      // the face lies on the side of the frame that looks at the viewer, half a thickness from the middle
      const Nv = dir(J.n), T2 = (RACKET.depth / 2) * TOON_CM * kR * (Nv.z < 0 ? -1 : 1), off: P2 = [Nv.x * T2, Nv.y * T2];
      rack.push(...racketBody(L, m, off, fine));
      m[4] += off[0]; m[5] += off[1];
      rack.push({ k: 'g', m, ops: [], bake: { make: () => racketOps(L), key: `racket|${L.racket}|${L.racketShape}|${L.racketFace}|${L.racketAccent}|${L.faceArt?.id ?? ''}|${L.faceArt?.bg ?? ''}`, x: -40, y: -114, w: 80, h: 140, unit: 2.4 } });
    }
    let atRacket = false;
    let zF = zOf(el, wr) + 0.05; const zU = zOf(sh, el) + 0.045, zR = s < 0 ? zOf(ha3, add(ha3, J.R, 0.33)) : 0;
    // The free arm at the racket: the racket's plane decides. What is on the viewer's side of it is seen in front, the rest behind; an arm that
    // reaches round the edge is cut where it goes through the plane, so nothing jumps while he turns.
    let over = false, split = 0;
    if (s > 0 && !farR && J.grip <= 0.5 && o.racket !== false) {
      const q = add(J.haR, J.R, 0.34), f = p2(q), n = dir(J.n), v = n.z < 0 ? -1 : 1, side = (w: V3): number => { const t = sub(w, q); return (t[0] * J.n[0] + t[1] * J.n[1] + t[2] * J.n[2]) * v; };
      const tip = add(ha3, sub(ha3, wr), 0.8), dE = side(el), dH = side(tip), near = min(...[0, 0.33, 0.66, 1].map((u) => { const g = mid(E, p2(tip), u); return hypot(g[0] - f[0], g[1] - f[1]); })) < 46;
      if (near) {
        over = dH > 0;
        if (over && dE < 0) split = clamp(dE / (dE - dH), 0, 1);
        if (over) zF = max(zF, zRk + 0.002);
        else zF = min(zF, zRk - 0.002);
        atRacket = true;
      }
    }
    // the near arm goes behind him only when it reaches well past him, and a straight one is not cut at the elbow for a little
    const farU = deep(sh, el) < hips - 0.05, gap = deep(sh) > deep(J.chest) + 0.02 ? 0.17 : 0.05, bent = folded(S, E, Wp), reach = bent || farU ? gap : max(gap, 0.12);
    const far: boolean = s > 0 && J.grip > 0.5 ? farR : deep(el, wr) < hips - reach && deep(ha3) < hips - reach;
    if (s < 0) farR = far;
    const foreFront = zF >= zU - 0.02, one = !bent && !atRacket && (zU > zC) === (zF > zC) && (!far || farU), upper = [...bare, ...cuff];
    if (one) { put(far ? under(sh, el, wr) : foreFront ? zU : min(zU, zF), [...jointed(dU, dF, sk), shade(uc, ur, skd), shade(fc, frd, skd), ...cuff, ...(zU > zC ? [seam] : [])]); fore.length = 0; } else put(zU, [...upper, ...(zU > zC ? [seam] : []), ...(foreFront ? [] : [ePatch])]);
    const lowerArm = one ? [] : foreFront ? [...fore, ePatch] : fore;
    // the racket hangs with the hand: in front of it or behind it, never sorted away from it by the body alone
    const zH = zF + (over ? 0.03 : 0.004), handOps = zR >= dir(ha3).z ? [...hand] : hand;
    if (far) {
      const zA = under(el, wr), rFar = deep(add(ha3, J.R, 0.33)) < hips + 0.03;
      put(zA, lowerArm);
      if (rack.length && rFar) put(zR >= dir(ha3).z ? zA + 0.002 : zA - 0.002, [...rack, ...hand]);
      else if (rack.length && astride) {
        // between the legs, seen from behind: the arm is on the far side of him, so the hand stays there with it and only shows under the shorts;
        // of the racket, what is lower than they are comes out towards the viewer
        const y = r1(clothY);
        put(zA + 0.002, [...rack, ...hand]);
        put(9, [{ k: 'g', m: [1, 0, 0, 1, 0, 0], clip: `M-400 ${y}L600 ${y}L600 900L-400 900Z`, ops: [...rack, ...hand] }]);
      } else if (rack.length) put(zRack, [...rack, ...hand]);
      else put(zA + (over || J.grip > 0.5 ? 0.02 : 0.002), hand);
    } else if (rack.length && astride && deep(add(ha3, J.R, 0.33)) < deep(J.knR, J.knL) - 0.12) {
      // the same seen from the front: the arm is before him, the racket has gone through and lies behind his legs
      put(-9, rack); put(zF, [...lowerArm, ...hand]);
    } else if (rack.length) { const inFront = (zR + dir(ha3).z) / 2; zRk = abs(inFront - zC) < 0.03 ? zC + 0.031 : inFront + 0.02; put(zRk, [...rack, ...handOps]); put(zF, lowerArm); }
    else if (atRacket) {
      if (split > 0) {
        // the part behind the racket first, then the same arm once more, only from where it comes round
        const a = p2(el), b = p2(ha3), l = hypot(b[0] - a[0], b[1] - a[1]) || 1, ux = (b[0] - a[0]) / l, uy = (b[1] - a[1]) / l, c = mid(a, b, min(split * 1.1, 1)), w = 90;
        const cut = `M${r1(c[0] - uy * w)} ${r1(c[1] + ux * w)}L${r1(c[0] + uy * w)} ${r1(c[1] - ux * w)}L${r1(c[0] + uy * w + ux * w)} ${r1(c[1] - ux * w + uy * w)}L${r1(c[0] - uy * w + ux * w)} ${r1(c[1] + ux * w + uy * w)}Z`;
        put(min(zOf(el, wr) + 0.05, zRk - 0.002), [...lowerArm, ...hand]);
        put(zF, [{ k: 'g', m: [1, 0, 0, 1, 0, 0], clip: cut, ops: [...lowerArm, ...hand] }]);
      } else put(zF, [...lowerArm, ...hand]);
    }
    else { put(zF, lowerArm); put(max(zH, (zF + dir(ha3).z) / 2 + 0.006 + (J.grip > 0.5 ? 0.08 : 0)), handOps); }
  }

  items.sort((a, b) => a.z - b.z);
  const out: Op[] = [];
  if (o.shadow) out.push(pth(ellipsePath(100, 334, 58, 8), { fill: 'rgba(11,31,58,0.22)' }));
  for (const i of items) out.push(...i.ops);
  return out;
}

/** The body of the racket behind its face: the frame is 38 mm deep, so seen at an angle its side shows, and edge on it is a bar and not a line. */
function racketBody(L: ToonLook, m: Mat, off: P2, fine: boolean): Op[] {
  const g = racketGeom(L.racketShape), k = TOON_CM, at = (x: number, y: number, u: number): P2 => [m[0] * x * k + m[2] * y * k + m[4] + off[0] * u, m[1] * x * k + m[3] * y * k + m[5] + off[1] * u];
  const poly = (q: P2[]): string => { let a = 0; q.forEach((v, i) => { const w = q[(i + 1) % q.length]; a += v[0] * w[1] - w[0] * v[1]; }); return 'M' + (a < 0 ? [...q].reverse() : q).map((v) => `${r1(v[0])} ${r1(v[1])}`).join('L') + 'Z'; };
  // the grip is as deep as it is wide: the same bar from every side
  const g0 = at(0, 0, 0), g1 = at(0, -RACKET.gripTo - 0.6, 0), gd = `M${r1(g0[0])} ${r1(g0[1])}L${r1(g1[0])} ${r1(g1[1])}`, gw = RACKET.gripW * k * 0.9;
  const out: Op[] = [pth(gd, { stroke: OUTLINE, sw: gw + 1.4 }), pth(gd, { stroke: '#262b36', sw: gw - 1.2 })];
  if (hypot(off[0], off[1]) < 0.7) return out;
  let d = '';
  for (const part of [g.head, g.arms[0], g.arms[1]]) {
    const step = part.length > 24 ? (fine ? 2 : 3) : 1, q = part.filter((_, i) => i % step === 0);
    for (const u of [1, -1]) d += poly(q.map(([x, y]) => at(x, y, u)));
    q.forEach((a, i) => { const b = q[(i + 1) % q.length]; d += poly([at(a[0], a[1], 1), at(b[0], b[1], 1), at(b[0], b[1], -1), at(a[0], a[1], -1)]); });
  }
  out.push(pth(d, { stroke: OUTLINE, sw: 2.8 }), pth(d, { fill: shadeHex(L.racket, 0.62) }));
  // the seam that runs round the middle of the frame
  if (fine) out.push(pth('M' + g.outline.map(([x, y]) => at(x, y, 0)).map((v) => `${r1(v[0])} ${r1(v[1])}`).join('L'), { stroke: shadeHex(L.racketAccent, 0.9), sw: 1.5, a: 0.9 }));
  return out;
}

/** A line across a limb at `c` (the limb runs a -> b), `r` to both sides: hems, socks, wristbands. */
function bandPath(c: P2, a: P2, b: P2, r: number): string {
  const l = hypot(b[0] - a[0], b[1] - a[1]), tx = l > 3 ? (b[0] - a[0]) / l : 0, ty = l > 3 ? (b[1] - a[1]) / l : 1;
  return `M${r1(c[0] - ty * r)} ${r1(c[1] + tx * r)}Q${r1(c[0] + tx * 2.4)} ${r1(c[1] + ty * 2.4)} ${r1(c[0] + ty * r)} ${r1(c[1] - tx * r)}`;
}
/** Points along the shin, moved to the back of the leg by the calf (the back is the side the hip is on). */
function apply3(J: Joints, kn: V3, an: V3, d: number): (u: number, k?: number) => V3 {
  const hip = kn === J.knR ? J.hipR : J.hipL, a = norm(sub(an, kn)), t = sub(hip, kn), q = add(t, a, -(t[0] * a[0] + t[1] * a[1] + t[2] * a[2]));
  const b = len(q) < 0.03 ? apply(J.mP, [0, 0, -1]) : norm(q);
  return (u, k = 1) => add(add(kn, sub(an, kn), u), b, d * k);
}
/** The middle of the racket's face, the point in the figure's units (for the ball), and its two ends (for the smear of a fast stroke). */
export function racketAt(J: Joints, yaw: number): { face: P2; near: P2; far: P2 } {
  const cy = cos(yaw), sy = sin(yaw), ct = cos(TILT), st = sin(TILT), d = (v: V3): P2 => { const x = v[0] * cy + v[2] * sy, z = -v[0] * sy + v[2] * cy; return [x, -(v[1] * ct - z * st)]; };
  const h = d(J.haR), R = d(J.R), H: P2 = [100 + h[0] * UNIT_M, FLOOR + h[1] * UNIT_M], at = (u: number): P2 => [H[0] + R[0] * u, H[1] + R[1] * u];
  return { face: at(60), near: at(28), far: at(88) };
}
const dirY = (m: M3, dir: (v: V3) => S3): number => clamp(dir(m[0]).y, -0.35, 0.35);

function printOf(L: ToonLook): Op[] {
  const p = L.print!, out: Op[] = [];
  if (p.id === 'waves') out.push(pth('M40 142 C 60 128, 82 128, 97 139 C 108 150, 120 148, 160 128 L 160 200 L 40 200 Z', { fill: p.a }), pth('M40 162 C 70 146, 86 149, 97 159 C 108 168, 120 166, 160 148 L 160 200 L 40 200 Z', { fill: p.b }));
  else if (p.id === 'sun') {
    for (let i = 0; i < 7; i++) { const a = (-90 + (i - 3) * 27) * (PI / 180), q = (r: number, d: number): string => `${r1(100 + cos(a + d) * r)} ${r1(164 + sin(a + d) * r)}`; out.push(pth(`M${q(23, -0.12)}L${q(34, 0)}L${q(23, 0.12)}Z`, { fill: p.a })); }
    out.push(pth('M81 164 C 81 139, 119 139, 119 164 Z', { fill: p.a }), pth('M40 168 H160 V173.5 H40 Z', { fill: p.b }));
  } else if (p.id === 'chevron') out.push(pth('M40 112 L100 146 L160 112 L160 134 L100 168 L40 134 Z', { fill: p.a }), pth('M40 141 L100 175 L160 141 L160 150 L100 184 L40 150 Z', { fill: p.b }));
  else out.push(pth('M40 126 L160 88 L160 104 L40 142 Z', { fill: p.a }), pth('M40 151 L160 111 L160 126 L40 166 Z', { fill: p.b }), pth('M40 175 L160 135 L160 143 L40 183 Z', { fill: p.a, a: 0.85 }));
  void luma;
  return out;
}
