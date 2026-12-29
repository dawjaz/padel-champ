// The strokes and the steps of a match as poses of the skeleton: the keys of the 3D prototype (wound up, contact, follow-through), a run
// and a side step. Each hangs on the drawn pose of the same name (PoseSpec.pose3), so the match keeps its timing and its rules.
import { READY, type Pose } from './skeleton';

const P = (o: Partial<Pose>): Pose => ({ ...READY, on: 0, open: 0.45, ...o });
/** The eyes stay on the ball in front while the trunk turns. */
const eyes = (p: Pose, up = -0.18): Pose => ({ ...p, hy: Math.max(-1, Math.min(1, -p.cy * 0.8)), hp: up });

export const STROKES3: Record<string, Pose> = {
  ready: READY,
  fhPrep: eyes(P({ rh: [-0.56, 0.98, -0.26], R: [-0.46, 0.46, -0.76], n: [-0.62, -0.32, 0.70], lh: [-0.14, 1.14, 0.42], ep: [-0.7, -0.3, -0.7], lp: [0.6, -0.7, 0.2], h: 0.775, py: -0.55, cy: -1.02, cp: 0.24, pp: 0.12, fl: [0.12, 0.30], fr: [-0.34, -0.18] })),
  fhHit: eyes(P({ rh: [-0.56, 0.95, 0.30], R: [-0.90, 0.02, 0.40], n: [0.38, 0.10, 0.92], lh: [0.20, 1.10, 0.28], ep: [-0.35, -0.85, -0.35], lp: [0.8, -0.5, -0.2], h: 0.775, pz: 0.03, py: -0.12, cy: -0.24, cp: 0.24, pp: 0.12, fl: [0.12, 0.30], fr: [-0.36, -0.18] })),
  fhFollow: eyes(P({ rh: [0.14, 1.34, 0.34], R: [0.34, 0.74, -0.36], n: [0.30, -0.52, -0.76], lh: [0.36, 1.12, 0.06], ep: [-0.6, -0.4, 0.7], lp: [0.9, -0.3, -0.4], h: 0.83, pz: 0.08, py: 0.36, cy: 0.74, cp: 0.16, pp: 0.12, fl: [0.14, 0.28], fr: [-0.28, -0.04] })),
  bhPrep: eyes(P({ rh: [0.42, 0.99, 0.0], R: [0.50, 0.55, -0.66], n: [-0.62, -0.28, -0.70], lh: [0.48, 1.08, -0.12], on: 0.8, ep: [-0.1, -0.6, 0.7], lp: [0.8, -0.3, -0.5], h: 0.775, py: 0.60, cy: 1.10, cp: 0.26, pp: 0.12, fl: [0.36, -0.20], fr: [-0.10, 0.30] })),
  bhHit: eyes(P({ rh: [0.46, 0.95, 0.34], R: [0.90, 0.08, 0.38], n: [0.36, -0.12, -0.92], lh: [0.42, 1.02, -0.18], ep: [-0.3, -0.85, 0.2], lp: [0.7, -0.2, -0.7], h: 0.775, pz: 0.03, py: 0.42, cy: 0.66, cp: 0.24, pp: 0.12, fl: [0.36, -0.18], fr: [-0.10, 0.30] })),
  bhFollow: eyes(P({ rh: [-0.42, 1.22, 0.44], R: [-0.40, 0.72, 0.56], n: [-0.62, 0.10, -0.60], lh: [0.46, 1.00, -0.22], ep: [-0.7, -0.6, -0.3], lp: [0.7, -0.1, -0.8], h: 0.83, pz: 0.06, py: 0.12, cy: -0.05, cp: 0.18, pp: 0.12, fl: [0.28, -0.06], fr: [-0.14, 0.24] })),
  fhvPrep: eyes(P({ rh: [-0.46, 1.19, 0.06], R: [-0.30, 0.90, -0.24], n: [0.10, 0.10, 0.96], lh: [0.06, 1.16, 0.40], ep: [-0.7, -0.6, -0.4], h: 0.785, py: -0.30, cy: -0.58, cp: 0.26, fl: [0.16, 0.26], fr: [-0.32, -0.10] })),
  fhvHit: eyes(P({ rh: [-0.52, 1.04, 0.34], R: [-0.62, 0.58, 0.44], n: [0.40, 0.10, 0.90], lh: [0.18, 1.14, 0.30], ep: [-0.5, -0.8, -0.3], h: 0.785, pz: 0.04, py: -0.14, cy: -0.26, cp: 0.28, fl: [0.14, 0.30], fr: [-0.32, -0.08] })),
  fhvFollow: eyes(P({ rh: [-0.28, 0.98, 0.54], R: [-0.44, 0.36, 0.80], n: [0.66, 0.20, 0.52], lh: [0.24, 1.12, 0.24], ep: [-0.6, -0.8, 0], h: 0.79, pz: 0.07, py: 0, cy: 0.06, cp: 0.30, fl: [0.14, 0.30], fr: [-0.30, -0.04] })),
  bhvPrep: eyes(P({ rh: [0.30, 1.18, 0.18], R: [0.34, 0.88, -0.28], n: [-0.20, -0.16, -0.94], lh: [0.40, 1.24, 0.04], on: 0.8, ep: [-0.4, -0.8, 0.3], h: 0.785, py: 0.35, cy: 0.70, cp: 0.26, fl: [0.32, -0.10], fr: [-0.14, 0.26] })),
  bhvHit: eyes(P({ rh: [0.42, 1.02, 0.36], R: [0.62, 0.60, 0.42], n: [0.40, -0.10, -0.90], lh: [0.44, 1.10, -0.10], ep: [-0.4, -0.85, 0.1], h: 0.785, pz: 0.04, py: 0.28, cy: 0.46, cp: 0.28, fl: [0.32, -0.08], fr: [-0.12, 0.30] })),
  bhvFollow: eyes(P({ rh: [0.10, 0.98, 0.54], R: [0.46, 0.36, 0.80], n: [-0.50, -0.20, -0.62], lh: [0.44, 1.02, -0.16], ep: [-0.5, -0.8, 0], h: 0.79, pz: 0.07, py: 0.16, cy: 0.20, cp: 0.30, fl: [0.30, -0.04], fr: [-0.12, 0.30] })),
  ovPrep: eyes(P({ rh: [-0.40, 1.50, -0.12], R: [0.20, 0.88, -0.42], n: [-0.40, 0.40, 0.80], lh: [-0.04, 1.68, 0.36], ep: [-0.92, 0, -0.35], lp: [0.8, -0.6, 0.2], h: 0.83, py: -0.78, cy: -1.18, cp: 0, cr: -0.08, pp: 0.03, fl: [0.09, 0.28], fr: [-0.26, -0.20], open: 0.9 }), -0.42),
  ovHit: eyes(P({ rh: [-0.32, 1.73, 0.18], R: [-0.36, 0.82, 0.42], n: [0.34, -0.22, 0.90], lh: [0.18, 1.30, 0.30], ep: [-0.75, -0.2, 0.5], lp: [0.8, -0.6, 0], h: 0.87, pz: 0.05, py: -0.30, cy: -0.46, cp: 0.10, cr: -0.08, pp: 0.05, fl: [0.08, 0.30], fr: [-0.24, -0.14] }), -0.34),
  ovFollow: eyes(P({ rh: [0.20, 1.02, 0.42], R: [0.62, -0.50, 0.46], n: [0.30, -0.44, -0.80], lh: [0.34, 1.10, 0], ep: [-0.7, -0.4, 0.5], lp: [0.8, -0.4, -0.5], h: 0.81, pz: 0.10, py: 0.26, cy: 0.50, cp: 0.32, pp: 0.12, fl: [0.12, 0.12], fr: [-0.20, 0.32] })),
  smashPrep: eyes(P({ rh: [-0.39, 1.50, -0.20], R: [0.26, 0.76, -0.58], n: [-0.42, 0.56, 0.66], lh: [-0.04, 1.76, 0.28], ep: [-0.95, 0.1, -0.25], lp: [0.8, -0.6, 0.2], h: 0.785, py: -0.75, cy: -1.18, cp: -0.12, cr: -0.14, pp: 0, fl: [0.09, 0.26], fr: [-0.24, -0.20], open: 0.95 }), -0.48),
  smashHit: eyes(P({ rh: [-0.27, 1.77, 0.15], R: [-0.22, 0.92, 0.30], n: [0.22, -0.26, 0.92], lh: [0.18, 1.20, 0.25], ep: [-0.75, -0.1, 0.6], lp: [0.8, -0.6, 0], h: 0.93, pz: 0.04, py: -0.16, cy: -0.28, cp: 0.10, cr: -0.12, pp: 0.05, fl: [0.08, 0.10], fr: [-0.18, -0.30], ly: 0.03, ry: 0.20 }), -0.34),
  smashFollow: eyes(P({ rh: [0.22, 0.86, 0.38], R: [0.56, -0.74, 0.16], n: [0.10, -0.10, -0.98], lh: [0.32, 1.08, -0.08], ep: [-0.7, -0.2, 0.6], lp: [0.8, -0.4, -0.6], h: 0.79, pz: 0.10, py: 0.40, cy: 0.70, cp: 0.46, pp: 0.18, fl: [0.12, 0.26], fr: [-0.18, 0.08] })),
};

const { cos, sin, max } = Math;
/** The run at phase `ph` (0..1, two steps): the thigh drives up in front, the heel kicks up behind, the arms work against the legs. */
export function run3(ph: number): Pose {
  const a = ph * Math.PI * 2, s = cos(a), leg = (q: number): [number, number] => { const air = max(0, -sin(q)); return [0.36 * cos(q) + 0.02, air * (0.20 + 0.20 * max(0, -cos(q)))]; };
  const [lz, ly] = leg(a), [rz, ry] = leg(a + Math.PI);
  return P({ rh: [-0.25, 1.06 + 0.03 * s, 0.24 + 0.13 * s], R: [0.18, 0.74, 0.62], n: [0.9, -0.2, -0.1], lh: [0.27, 1.04 - 0.05 * s, 0.12 - 0.26 * s], lp: [0.5, -0.3, -0.85], ep: [-0.6, -0.4, -0.7], h: 0.835 + 0.022 * cos(2 * a + 0.6), pz: 0, pp: 0.16, cp: 0.36, cy: -0.18 * s, py: 0.14 * s, fl: [0.075, lz], fr: [-0.075, rz], ly, ry, splay: 0.06, hy: 0.12 * s, hp: -0.24, open: 0.1 });
}
/** The side step: low, the feet apart and together, the trunk quiet. `dir` 1: towards his right. */
export function shuffle3(ph: number, dir: number, look: number): Pose {
  const a = ph * Math.PI * 2, leg = (q: number): [number, number] => [-dir * 0.075 * cos(q), 0.075 * max(0, -sin(q))];
  const [lx, ly] = leg(a), [rx, ry] = leg(a + Math.PI);
  return { ...READY, h: 0.80 + 0.014 * cos(2 * a), fl: [0.235 + lx, 0.03], fr: [-0.235 + rx, -0.01], ly, ry, cr: dir * 0.05, pr: dir * 0.03, hy: -look * 0.7 };
}

export interface Jog { pose: Pose; /** How far each foot points its toes down (radians). */ pitch: [number, number]; /** Off the ground (metres). */ air: number }
/** Metres of ground one whole cycle (two steps) covers at `effort` 0..1: the caller moves the phase by way / jogCycle, so a foot on the floor stays where it is. */
export const jogCycle = (effort: number): number => 0.55 + 1.35 * effort;
const STANCE = 0.36;
/**
 * A run with weight in it, for a player seen from in front or from behind: each foot lands under him, stays on the floor while the body passes
 * over it, pushes off, folds up behind and comes through with the knee; between the steps he is in the air. Shoulders turn against the hips,
 * the arms swing from bent elbows, the head stays level. `effort`: 0 he sets off or slows down, 1 a full run.
 */
export function jog(ph: number, effort: number): Jog {
  const e = max(0, Math.min(1, effort)), wrap = (v: number): number => ((v % 1) + 1) % 1, sm = (t: number): number => { const u = max(0, Math.min(1, t)); return u * u * (3 - 2 * u); };
  const half = (jogCycle(e) * STANCE) / 2;
  const leg = (q0: number): { z: number; y: number; pitch: number } => {
    const q = wrap(q0);
    if (q < STANCE) { const u = q / STANCE; return { z: half - 2 * half * u, y: 0, pitch: 0.75 * sm((u - 0.55) / 0.45) * (0.4 + 0.6 * e) }; }
    // the swing: up behind first, then the knee through, then down to meet the floor
    const u = (q - STANCE) / (1 - STANCE), z = -half - 0.13 * e * sin(Math.min(1, u / 0.45) * Math.PI) + (2 * half) * sm((u - 0.12) / 0.80) + 0.10 * e * sin(max(0, (u - 0.5) / 0.5) * Math.PI);
    const y = (0.07 + 0.35 * e) * sin(Math.min(1, u / 0.78) * Math.PI) ** 1.1 * (1 - 0.25 * u) + 0.075 * e * sin(max(0, (u - 0.55) / 0.45) * Math.PI);
    return { z, y, pitch: (0.75 + 0.75 * sin(Math.min(1, u / 0.5) * Math.PI)) * (1 - sm((u - 0.35) / 0.4)) * (0.4 + 0.6 * e) };
  };
  const L = leg(ph), Rr = leg(ph + 0.5);
  // s: 1 when the left leg is in front, -1 when the right one is
  const s = cos((ph - 0.02) * Math.PI * 2), over = cos((ph - STANCE / 2) * Math.PI * 2);
  // twice a cycle: lowest over the standing foot, highest in the flight after the push
  const beat = cos((ph - STANCE / 2) * Math.PI * 4), air = max(0, -beat) ** 1.5 * 0.05 * e, k = 0.35 + 0.65 * e;
  const pose = P({
    h: 0.868 - 0.022 * e - 0.022 * k * max(0, beat), px: 0.018 * over * k, pz: 0, py: -0.13 * s * k, pp: 0.07 + 0.05 * e, pr: -0.045 * over * k,
    cy: 0.26 * s * k, cp: 0.08 + 0.13 * e, cr: 0.04 * over * k, hy: -0.2 * s * k, hp: -0.03 - 0.07 * e, hr: 0,
    // the right hand comes forward with the left leg
    rh: [-0.33 + 0.04 * max(0, s) * k, 1.00 + 0.10 * s * k, 0.13 + 0.22 * s * k], R: [-0.30, 0.52 + 0.2 * s, 0.78 - 0.14 * s], n: [0.92, 0.2, 0.2], ep: [-0.32, -0.25, -0.92],
    lh: [0.30 - 0.09 * max(0, -s) * k, 1.00 - 0.10 * s * k, 0.13 - 0.22 * s * k], lp: [0.32, -0.25, -0.92],
    fl: [0.062, L.z], fr: [-0.062, Rr.z], ly: L.y, ry: Rr.y, splay: 0.08, open: 0.12,
  });
  return { pose, pitch: [L.pitch, Rr.pitch], air };
}
