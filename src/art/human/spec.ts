// The bridge between the drawn poses of the match (PoseSpec: points on a flat figure) and the skeleton. A pose that has a skeleton of its
// own uses it, moved by whatever the match changed on the flat one (a lower ball, a lunge, a tired back); any other pose is lifted into
// space: a hand that is nearer to the shoulder than an arm is long is in front of the body, with the elbow bent.
import type { PoseSpec } from '../toon/character';
import { mix, READY, type Pose, type V3 } from './skeleton';

type P2 = [number, number];
interface Ref { hand: P2; off: P2 | null; lean: number; crouch: number; left: P2; right: P2; look: number }
export interface Pose3 { p: Pose; ref: Ref }
const G = 304, ARM = 84, REACH = 0.5, M = 1 / 172;
const refOf = (s: PoseSpec): Ref => ({ hand: s.hand, off: s.off === 'grip' ? null : s.off, lean: s.lean, crouch: s.crouch, left: s.left, right: s.right, look: s.look ?? 0 });
export const pose3Of = (s: PoseSpec, p: Pose): Pose3 => ({ p, ref: refOf(s) });

/** The flat figure is seen from behind: its right is his right (-x). */
function lift(s: PoseSpec): Pose {
  const h = 0.893 - s.crouch * M * 1.15, top = h + 0.41;
  const reach = (pt: P2, sx: number, side: number): V3 => {
    const dx = (-(pt[0] - sx) / ARM) * REACH, dy = (-(pt[1] - 114) / ARM) * REACH, d = Math.hypot(dx, dy), D = Math.max(0.33, Math.min(0.485, d * 1.06));
    return [0.178 * side + dx, top + dy, 0.02 + Math.sqrt(Math.max(0.0016, D * D - d * d))];
  };
  const a = (s.racket * Math.PI) / 180, grip = s.off === 'grip', raised = s.hand[1] < 90;
  return {
    ...READY, rh: reach(s.hand, 137, -1), R: [-Math.sin(a), Math.cos(a), 0.16], n: [0.08, 0.05, 1], ep: raised ? [-0.85, -0.2, -0.1] : [-0.6, -0.5, -0.6], lp: [0.65, -0.45, -0.6],
    lh: grip ? [0.1, 1.05, 0.3] : reach(s.off as P2, 63, 1), on: grip ? 1 : 0, h, pp: 0.03 + Math.max(0, s.crouch) * 0.008, cp: 0.05 + Math.max(0, s.crouch) * 0.012, cr: (s.lean * Math.PI) / 180, pr: (s.lean * Math.PI) / 540,
    fl: [(100 - s.left[0]) * M * 1.05, 0.03], fr: [(100 - s.right[0]) * M * 1.05, -0.01], ly: Math.max(0, G - s.left[1]) * M, ry: Math.max(0, G - s.right[1]) * M, hy: -(s.look ?? 0) * 0.7, hp: s.mood === 'sad' ? 0.3 : -0.08, open: 0.4,
  };
}

/** The skeleton's pose of a flat pose. */
export function toPose(s: PoseSpec): Pose {
  if (!s.pose3) return lift(s);
  const { p, ref } = s.pose3, k = (REACH / ARM) * 0.9, o: Pose = { ...p };
  const dc = s.crouch - ref.crouch, dl = ((s.lean - ref.lean) * Math.PI) / 180;
  if (dc) { o.h = p.h - dc * M; o.cp = p.cp + dc * 0.008; o.pp = p.pp + dc * 0.004; }
  if (dl) { o.cr = p.cr + dl; o.pr = p.pr + dl * 0.4; }
  const mv = (v: V3, a: P2, b: P2): V3 => [v[0] - (a[0] - b[0]) * k, v[1] - (a[1] - b[1]) * k - dc * M, v[2]];
  o.rh = mv(p.rh, s.hand, ref.hand); o.lh = s.off !== 'grip' && ref.off ? mv(p.lh, s.off, ref.off) : [p.lh[0], p.lh[1] - dc * M, p.lh[2]];
  const ft = (v: [number, number], a: P2, b: P2): [number, number] => [v[0] - (a[0] - b[0]) * M, v[1]];
  o.fl = ft(p.fl, s.left, ref.left); o.fr = ft(p.fr, s.right, ref.right);
  o.ly = Math.max(0, p.ly + (ref.left[1] - s.left[1]) * M); o.ry = Math.max(0, p.ry + (ref.right[1] - s.right[1]) * M);
  o.hy = p.hy - ((s.look ?? 0) - ref.look) * 0.7;
  if (s.mood === 'sad') o.hp = 0.3;
  return o;
}

const l2 = (a: P2, b: P2, t: number): P2 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
/** What `mixPose` does with the skeletons of the two poses. */
export function mixPose3(a: PoseSpec, b: PoseSpec, t: number): Pose3 | undefined {
  if (!a.pose3 && !b.pose3) return undefined;
  const A = a.pose3 ?? pose3Of(a, lift(a)), B = b.pose3 ?? pose3Of(b, lift(b)), n = (x: number, y: number): number => x + (y - x) * t;
  const off = a.off === 'grip' || b.off === 'grip' ? (t < 0.5 ? A.ref.off : B.ref.off) : l2(A.ref.off ?? a.off, B.ref.off ?? b.off, t);
  return { p: mix(A.p, B.p, t), ref: { hand: l2(A.ref.hand, B.ref.hand, t), off, lean: n(A.ref.lean, B.ref.lean), crouch: n(A.ref.crouch, B.ref.crouch), left: l2(A.ref.left, B.ref.left, t), right: l2(A.ref.right, B.ref.right, t), look: n(A.ref.look, B.ref.look) } };
}
