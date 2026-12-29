// The body under the drawn player: a real skeleton in metres (the measurements of the 3D prototype), posed by targets for the hands and
// the feet. Elbows and knees are hinges: they bend one way only, their direction comes from the pose and is kept inside what a joint can
// do, and an arm that reaches towards the viewer gets shorter in the picture instead of kinking sideways. Pure, tested.

export type V3 = [number, number, number];
export type M3 = [V3, V3, V3]; // columns: where the x, y and z axis of a bone point

const { sin, cos, sqrt, max, min, abs, hypot, PI } = Math;
export const clamp = (v: number, a: number, b: number): number => max(a, min(b, v));
export const smooth = (t: number): number => { const u = clamp(t, 0, 1); return u * u * (3 - 2 * u); };
export const add = (a: V3, b: V3, k = 1): V3 => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
export const sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
export const dot = (a: V3, b: V3): number => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const len = (a: V3): number => hypot(a[0], a[1], a[2]);
export const norm = (a: V3): V3 => { const l = len(a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
export const lerp3 = (a: V3, b: V3, t: number): V3 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
export const apply = (m: M3, v: V3): V3 => [m[0][0] * v[0] + m[1][0] * v[1] + m[2][0] * v[2], m[0][1] * v[0] + m[1][1] * v[1] + m[2][1] * v[2], m[0][2] * v[0] + m[1][2] * v[1] + m[2][2] * v[2]];
/** Yaw (about y), then pitch (bowing forward is positive), then roll. */
export function euler(yaw: number, pitch: number, roll: number): M3 {
  const cy = cos(yaw), sy = sin(yaw), cx = cos(pitch), sx = sin(pitch), cz = cos(roll), sz = sin(roll);
  return [
    [cy * cz + sy * sx * sz, cx * sz, -sy * cz + cy * sx * sz],
    [-cy * sz + sy * sx * cz, cx * cz, sy * sz + cy * sx * cz],
    [sy * cx, -sx, cy * cx],
  ];
}

/** One pose, in body space: the floor under him is the origin, +z is where he faces, his right hand is on -x. Metres and radians. */
export interface Pose {
  /** Racket hand, the racket's axis (grip to head) and the way its face looks. */
  rh: V3; R: V3; n: V3;
  /** Free hand, and how much of it rests on the racket's throat (0..1). */
  lh: V3; on: number;
  /** Where the elbows point (right, left). */
  ep: V3; lp: V3;
  /** Pelvis: height, shift; yaw, pitch, roll. */
  h: number; px: number; pz: number; py: number; pp: number; pr: number;
  /** Chest: yaw, pitch, roll. */
  cy: number; cp: number; cr: number;
  /** Feet (x, z), how far they are off the floor, and how far they point outwards. */
  fl: [number, number]; fr: [number, number]; ly: number; ry: number; splay: number;
  /** The head against the chest: yaw, pitch, roll. */
  hy: number; hp: number; hr: number;
  /** How far a raised foot points its toes down (left, right; radians). */
  tl: number; tr: number;
  /** The free hand: 0 a fist, 1 open. */
  open: number;
}

export const STAND: Pose = {
  rh: [-0.27, 0.80, 0.10], R: [-0.10, -0.90, 0.42], n: [0.45, 0.35, 0.82], lh: [0.27, 0.79, 0.06], on: 0, ep: [-0.45, -0.05, -0.9], lp: [0.45, -0.05, -0.9],
  h: 0.893, px: 0, pz: -0.01, py: 0, pp: 0.03, pr: 0, cy: 0, cp: 0.05, cr: 0, fl: [0.115, 0.02], fr: [-0.125, 0], ly: 0, ry: 0, tl: 0, tr: 0, splay: 0.42, hy: 0, hp: 0, hr: 0, open: 0.55,
};
export const READY: Pose = {
  ...STAND, rh: [-0.13, 0.99, 0.31], R: [0.30, 0.86, 0.42], n: [0.93, -0.32, 0.1], lh: [0.12, 1.08, 0.36], on: 1, ep: [-0.75, -0.55, -0.35], lp: [0.8, -0.55, -0.3],
  h: 0.815, pz: -0.05, pp: 0.2, cp: 0.34, fl: [0.25, 0.03], fr: [-0.25, -0.01], hp: -0.2,
};

const V_KEYS = ['rh', 'R', 'n', 'lh', 'ep', 'lp', 'fl', 'fr'] as const;
const N_KEYS = ['on', 'h', 'px', 'pz', 'py', 'pp', 'pr', 'cy', 'cp', 'cr', 'ly', 'ry', 'tl', 'tr', 'splay', 'hy', 'hp', 'hr', 'open'] as const;

export function mix(a: Pose, b: Pose, t: number): Pose {
  if (t <= 0) return a;
  if (t >= 1) return b;
  const o = { ...a } as Pose;
  for (const k of V_KEYS) (o as unknown as Record<string, number[]>)[k] = (a[k] as number[]).map((v, i) => v + ((b[k] as number[])[i] - v) * t);
  for (const k of N_KEYS) o[k] = a[k] + (b[k] - a[k]) * t;
  return o;
}

export type Key = [number, Pose];
/** Smooth curve through the keys (non-uniform Catmull-Rom): hands travel in arcs and do not stop at every key. */
export function along(keys: readonly Key[], t: number): Pose {
  if (t <= keys[0][0]) return keys[0][1];
  const L = keys.length - 1;
  if (t >= keys[L][0]) return keys[L][1];
  let i = 0;
  while (i < L - 1 && t > keys[i + 1][0]) i++;
  const [t1, b] = keys[i], [t2, c] = keys[i + 1], [t0, a] = keys[max(0, i - 1)], [t3, d] = keys[min(L, i + 2)];
  const u = (t - t1) / (t2 - t1), u2 = u * u, u3 = u2 * u, H = [2 * u3 - 3 * u2 + 1, u3 - 2 * u2 + u, -2 * u3 + 3 * u2, u3 - u2];
  const f = (p0: number, p1: number, p2: number, p3: number): number => {
    let m1 = i === 0 ? 0 : ((p2 - p0) / (t2 - t0)) * (t2 - t1), m2 = i === L - 1 ? 0 : ((p3 - p1) / (t3 - t1)) * (t2 - t1);
    // a held value stays put: no overshoot out of a pause
    if (abs(p2 - p1) < 1e-6) { m1 = 0; m2 = 0; }
    return H[0] * p1 + H[1] * m1 + H[2] * p2 + H[3] * m2;
  };
  const o = { ...b } as Pose;
  for (const k of V_KEYS) (o as unknown as Record<string, number[]>)[k] = (b[k] as number[]).map((_, j) => f((a[k] as number[])[j], (b[k] as number[])[j], (c[k] as number[])[j], (d[k] as number[])[j]));
  for (const k of N_KEYS) o[k] = f(a[k], b[k], c[k], d[k]);
  return o;
}

/** Bone lengths and where the limbs hang (metres). */
export const BONE = { upper: 0.265, fore: 0.243, thigh: 0.405, shin: 0.392, ankle: 0.085, hipX: 0.092, shoulderX: 0.178 } as const;

export interface Joints {
  pelvis: V3; spine: V3; chest: V3; neck: V3; head: V3;
  mP: M3; mS: M3; mC: M3; mH: M3;
  shR: V3; elR: V3; wrR: V3; haR: V3; shL: V3; elL: V3; wrL: V3; haL: V3;
  hipR: V3; knR: V3; anR: V3; toR: V3; heR: V3; hipL: V3; knL: V3; anL: V3; toL: V3; heL: V3;
  R: V3; n: V3; open: number; grip: number;
}

/** No joint folds further than about 30 degrees between its bones: flesh is in the way. */
const FOLD = cos(0.55);

/** A two-bone limb: from `a` towards `b`, the middle joint pushed out towards `pole`. The end stops where the limb is stretched. */
export function hinge(a: V3, b: V3, l1: number, l2: number, pole: V3): { mid: V3; end: V3 } {
  const d = sub(b, a), D = len(d) || 1e-6, L = clamp(D, sqrt(l1 * l1 + l2 * l2 - 2 * l1 * l2 * FOLD), (l1 + l2) * 0.997), u: V3 = [d[0] / D, d[1] / D, d[2] / D];
  let p = add(pole, u, -dot(pole, u));
  if (len(p) < 1e-3) p = add([0, -1, 0.01], u, -dot([0, -1, 0.01], u));
  p = norm(p);
  const k = (l1 * l1 - l2 * l2 + L * L) / (2 * L), h = sqrt(max(0, l1 * l1 - k * k));
  return { mid: add(add(a, u, k), p, h), end: add(a, u, L) };
}

/**
 * Where an elbow may point. `s` is -1 for the right arm (its outside is -x). A hand in front of the body or hanging keeps the elbow down,
 * back and outside; it never crosses in front of the ribs and never folds up over the shoulder unless the hand is over it.
 */
export function elbowPole(want: V3, hand: V3, s: number): V3 {
  const w = norm(want), up = clamp((hand[1] + 0.02) / 0.35, 0, 1), across = clamp((-hand[0] * s - 0.0) / 0.25, 0, 1);
  let out = w[0] * s, y = w[1], z = w[2];
  out = max(out, 0.12 + 0.55 * across);
  y = min(y, -0.35 + 0.95 * up);
  // the elbow of a lifted hand looks outwards and forwards, of a low one backwards
  z = clamp(z, -1 + 1.45 * across, 0.05 + 0.75 * up + 0.4 * across);
  return norm([out * s, y, z]);
}

const lerpM = (a: number, b: number, t: number): number => a + (b - a) * t;

export interface FootNow { x: number; z: number; y: number; yaw: number; pitch: number }
/** The skeleton of a pose. `feet`: where they really stand (see actor.ts); without it they are where the pose wants them. `jump`: off the floor (m). */
export function solve(p: Pose, o: { jump?: number; feet?: { L: FootNow; R: FootNow }; female?: boolean } = {}): Joints {
  const jump = o.jump ?? 0, shX = BONE.shoulderX * (o.female ? 0.88 : 1), hipX = BONE.hipX * (o.female ? 1.06 : 1);
  const feet = o.feet ?? { L: { x: p.fl[0], z: p.fl[1], y: p.ly, yaw: p.splay, pitch: p.tl }, R: { x: p.fr[0], z: p.fr[1], y: p.ry, yaw: -p.splay, pitch: p.tr } };
  const mP = euler(p.py, p.pp, p.pr), mS = euler(lerpM(p.py, p.cy, 0.5), lerpM(p.pp, p.cp, 0.5), lerpM(p.pr, p.cr, 0.5)), mC = euler(p.cy, p.cp, p.cr);
  // the weight hangs over the feet
  const mx = (feet.L.x + feet.R.x) / 2, mz = (feet.L.z + feet.R.z) / 2;
  let pel: V3 = [p.px + clamp(mx - p.px, -0.12, 0.12) * 0.28, p.h + jump, p.pz + clamp(mz - p.pz, -0.12, 0.12) * 0.28];
  const legMax = (BONE.thigh + BONE.shin) * 0.994;
  const ankleOf = (f: FootNow, hip: V3): { an: V3; fw: V3; pitch: number } => {
    const fw: V3 = [sin(f.yaw), 0, cos(f.yaw)];
    let pitch = f.pitch, an: V3 = [0, 0, 0];
    // the heel comes up when the leg gets too long
    for (let i = 0; i < 8; i++) {
      const ball: V3 = [f.x + fw[0] * 0.115, f.y + jump, f.z + fw[2] * 0.115], c = cos(pitch), s = sin(pitch);
      an = [ball[0] - fw[0] * (0.115 * c - BONE.ankle * s), ball[1] + 0.115 * s + BONE.ankle * c, ball[2] - fw[2] * (0.115 * c - BONE.ankle * s)];
      if (len(sub(an, hip)) <= legMax || pitch > 0.95) break;
      pitch += 0.14;
    }
    return { an, fw, pitch };
  };
  for (const s of [1, -1]) {
    const hip = add(pel, apply(mP, [hipX * s, -0.055, 0])), { an } = ankleOf(s > 0 ? feet.L : feet.R, hip), dx = hypot(hip[0] - an[0], hip[2] - an[2]);
    const over = hip[1] - an[1] - sqrt(max(0.01, legMax * legMax - dx * dx));
    if (over > 0) pel = [pel[0], pel[1] - over, pel[2]];
  }
  const spine = add(pel, apply(mP, [0, 0.11, -0.005])), chest = add(spine, apply(mS, [0, 0.13, -0.005])), neck = add(chest, apply(mC, [0, 0.205, -0.002]));
  const mH = euler(p.cy * 0.8 + p.hy, p.cp * 0.55 + p.hp, p.cr * 0.5 + p.hr), head = add(neck, apply(mH, [0, 0.065, 0.012]));

  const arm = (s: number, hand: V3, want: V3): { sh: V3; el: V3; wr: V3 } => {
    // the shoulder blade follows a raised or far-reaching arm
    const inv = (v: V3): V3 => [dot(v, mC[0]), dot(v, mC[1]), dot(v, mC[2])];
    const base: V3 = [shX * s, 0.143, -0.002], rough = sub(inv(sub(hand, chest)), base), rl = len(rough) || 1, far = clamp((rl - 0.43) / 0.12, 0, 1), up = clamp(rough[1] / rl, 0, 1);
    const sh = add(chest, apply(mC, [base[0] + (rough[0] / rl) * 0.045 * far - 0.03 * s * up, base[1] + 0.05 * up * up + (rough[1] / rl) * 0.03 * far, base[2] + (rough[2] / rl) * 0.05 * far]));
    const pole = apply(mC, elbowPole(inv(want), rough, s));
    const { mid, end } = hinge(sh, hand, BONE.upper, BONE.fore, pole);
    return { sh, el: mid, wr: end };
  };
  const lift: V3 = [0, jump, 0];
  let R = norm(p.R), n = add(p.n, R, -dot(p.n, R)); n = norm(len(n) < 1e-3 ? cross(R, [0, 1, 0.2]) : n);
  const rh = add(p.rh, lift), r = arm(-1, rh, p.ep), fr = norm(sub(r.wr, r.el)), haR = add(r.wr, norm(lerp3(fr, R, 0.25)), 0.062);
  R = norm(R); n = norm(n);
  // the free hand on the throat of the racket or on its own
  const throat = add(haR, R, 0.15), lhT = lerp3(add(p.lh, lift), add(throat, add([0.03, -0.02, -0.01], [0, 0, 0])), smooth(p.on));
  const l = arm(1, lhT, p.lp), fl = norm(sub(l.wr, l.el)), haL = add(l.wr, fl, 0.058);

  const leg = (s: number): { hip: V3; kn: V3; an: V3; to: V3; he: V3 } => {
    const f = s > 0 ? feet.L : feet.R, hip = add(pel, apply(mP, [hipX * s, -0.055, 0])), { an, fw, pitch } = ankleOf(f, hip);
    // a knee follows its toes and the way the pelvis faces, a little outwards
    const pf = apply(mP, [0, 0, 1]), sd = apply(mP, [s, 0, 0]);
    const { mid, end } = hinge(hip, an, BONE.thigh, BONE.shin, add(add([fw[0] * 0.75, 0, fw[2] * 0.75], pf, 0.4), sd, 0.14));
    const c = cos(pitch), q = sin(pitch);
    return { hip, kn: mid, an: end, to: [end[0] + fw[0] * (0.165 * c - 0.06 * q), end[1] - 0.052 * c - 0.165 * q, end[2] + fw[2] * (0.165 * c - 0.06 * q)], he: [end[0] - fw[0] * (0.055 * c + 0.05 * q), end[1] - 0.05 * c + 0.055 * q, end[2] - fw[2] * (0.055 * c + 0.05 * q)] };
  };
  const a = leg(-1), b = leg(1);
  return {
    pelvis: pel, spine, chest, neck, head, mP, mS, mC, mH, shR: r.sh, elR: r.el, wrR: r.wr, haR, shL: l.sh, elL: l.el, wrL: l.wr, haL,
    hipR: a.hip, knR: a.kn, anR: a.an, toR: a.to, heR: a.he, hipL: b.hip, knL: b.kn, anL: b.an, toL: b.to, heL: b.he, R, n, open: p.open * (1 - smooth(p.on)), grip: smooth(p.on),
  };
}

/** The angle inside a joint (0 = folded, PI = straight). */
export const angleAt = (a: V3, j: V3, b: V3): number => Math.acos(clamp(dot(norm(sub(a, j)), norm(sub(b, j))), -1, 1));
export { PI };
