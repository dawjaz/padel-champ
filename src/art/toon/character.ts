import type { Appearance } from '../../game/types';
import { racketGeom, RACKET, shapeFor, TOON_CM, type Pt as RPt } from '../racketShape';
import { mixPose3, pose3Of, type Pose3 } from '../human/spec';
import { run3, shuffle3, STROKES3 } from '../human/strokes';
import { ellipsePath, luma, shadeHex, type Op, type PathOp, rectPath } from './ops';

/**
 * Toon character (about 4.5 heads tall, flat cel shading, dark outline), drawn in "character units": the
 * figure is 200 wide and about 340 tall, centre x = 100, feet at y = 334. Poses move the racket hand, the
 * off hand, the feet, the lean of the upper body and the crouch (see `POSES`); arms and legs are two-bone
 * limbs solved from those targets.
 */
/** 'side' = profile, facing right (the match mirrors it for a runner going left). */
export type ToonView = 'front' | 'back' | 'side';

/** Same names as the old pixel characters, so the match can swap them one for one. */
export type ToonPose =
  | 'idle' | 'ready' | 'runA' | 'runB'
  | 'fhPrep' | 'fhHit' | 'fhFollow'
  | 'bhPrep' | 'bhHit' | 'bhFollow'
  | 'fhvPrep' | 'fhvHit' | 'fhvFollow'
  | 'bhvPrep' | 'bhvHit' | 'bhvFollow'
  | 'ovPrep' | 'ovHit' | 'ovFollow'
  | 'smashPrep' | 'smashHit' | 'smashFollow';

/** `idle` = the relaxed menu pose (arms down); `ready` = the athletic waiting stance of a match: wide, knees bent, racket in front. */
export const TOON_POSES: ToonPose[] = ['idle', 'ready', 'runA', 'runB', 'fhPrep', 'fhHit', 'fhFollow', 'bhPrep', 'bhHit', 'bhFollow', 'smashPrep', 'smashHit', 'smashFollow', 'fhvPrep', 'fhvHit', 'fhvFollow', 'bhvPrep', 'bhvHit', 'bhvFollow', 'ovPrep', 'ovHit', 'ovFollow'];

type Pt = [number, number];

/**
 * Targets of a pose. Hands are in the upper body's own frame (the frame is leaned and lowered with the body); ankles are in
 * figure coordinates (sole of the ground = ankle y 304). The racket hand is the viewer's right one.
 */
export interface PoseSpec {
  /** Racket hand and the racket's tilt (degrees clockwise from pointing straight up). */
  hand: Pt;
  racket: number;
  /** Elbow of the racket arm when it must not be solved (the ready pose keeps its original look). */
  elbow?: Pt;
  /** Off hand: a point, or 'grip' = on the racket handle (two-handed backhand). */
  off: Pt | 'grip';
  offElbow?: Pt;
  /** Lean of the upper body in degrees (clockwise) about the waist, and how far it sinks (negative = rises in a jump). */
  lean: number;
  crouch: number;
  /** Ankles of the viewer's left and right leg. */
  left: Pt;
  right: Pt;
  /** Where the head looks, in the picture's own sideways direction: -1 to 1 (0 = straight ahead). The head turns and shifts a little. */
  look?: number;
  /**
   * Seen from behind: the racket arm (and an off hand on the grip) is in front of the body, so the torso and head hide it and only what
   * sticks out shows. Unset: worked out from the hand (a hand that crosses to the left half of the body is in front).
   */
  front?: boolean;
  /** Seen from the front: the racket head is behind the head and shoulders (a follow-through over the shoulder). */
  racketBehind?: boolean;
  /** The face (front view): 'sad' turns the smile into a frown and the brows up in the middle. */
  mood?: 'sad';
  /** Extra shift of the head (figure units): the head trails a fast movement and catches up (secondary motion). */
  head?: Pt;
  /** The same pose on the skeleton (see art/human): how it really stands in space. */
  pose3?: Pose3;
}

const GROUND = 304;
export const POSES: Record<ToonPose, PoseSpec> = {
  idle: { hand: [150, 190], racket: 16, elbow: [155, 148], off: [51, 202], offElbow: [47, 154], lean: 0, crouch: 0, left: [75, GROUND], right: [125, GROUND] },
  // Poses follow photos of pro players: wide base, deep knee bend, the racket in front of the body, the free arm out for balance.
  ready: { hand: [124, 150], racket: 10, off: 'grip', lean: 0, crouch: 10, left: [66, GROUND], right: [134, GROUND] },
  runA: { hand: [128, 152], racket: 14, off: [48, 150], lean: 4, crouch: 5, left: [84, 288], right: [126, GROUND] },
  runB: { hand: [128, 152], racket: 14, off: [48, 150], lean: -4, crouch: 5, left: [74, GROUND], right: [116, 288] },
  fhPrep: { hand: [172, 128], racket: 38, off: [28, 128], lean: 6, crouch: 14, left: [64, GROUND], right: [136, GROUND] },
  fhHit: { hand: [188, 158], racket: 96, off: [14, 126], lean: -2, crouch: 20, left: [60, GROUND], right: [140, GROUND] },
  fhFollow: { racketBehind: true, hand: [90, 92], racket: -36, off: [24, 142], lean: -8, crouch: 12, left: [64, GROUND], right: [136, GROUND] },
  bhPrep: { hand: [54, 150], racket: -50, off: 'grip', lean: -6, crouch: 14, left: [64, GROUND], right: [136, GROUND] },
  bhHit: { hand: [32, 160], racket: -84, off: 'grip', lean: 4, crouch: 20, left: [60, GROUND], right: [140, GROUND] },
  // A two-handed backhand finishes high over the RIGHT shoulder, racket behind it.
  bhFollow: { hand: [144, 100], racket: 30, off: 'grip', lean: 6, crouch: 12, left: [64, GROUND], right: [136, GROUND], front: true, racketBehind: true },
  smashPrep: { hand: [158, 40], racket: -12, elbow: [180, 98], off: [38, 40], lean: 4, crouch: 12, left: [62, GROUND], right: [138, GROUND] },
  // In the air after a take-off from the LEFT (non-racket) leg: it hangs straight below, the right knee is driven up.
  smashHit: { hand: [142, 32], racket: 4, off: [84, 128], lean: -2, crouch: -28, left: [84, 300], right: [132, 262] },
  smashFollow: { hand: [82, 132], racket: -70, off: [40, 120], lean: -8, crouch: 10, left: [64, GROUND], right: [136, GROUND] },
  // From above, downwards: the racket is raised in front of the head or shoulder and the stroke ends below the hand (volley, dejada, bajada).
  fhvPrep: { hand: [166, 92], racket: 24, off: [30, 118], lean: 6, crouch: 16, left: [64, GROUND], right: [136, GROUND] },
  fhvHit: { hand: [176, 100], racket: 88, off: [24, 112], lean: 2, crouch: 18, left: [60, GROUND], right: [140, GROUND] },
  fhvFollow: { hand: [160, 148], racket: 132, off: [26, 130], lean: 0, crouch: 16, left: [62, GROUND], right: [138, GROUND] },
  bhvPrep: { hand: [50, 96], racket: -26, off: 'grip', lean: -6, crouch: 16, left: [64, GROUND], right: [136, GROUND] },
  bhvHit: { hand: [38, 104], racket: -88, off: 'grip', lean: 2, crouch: 18, left: [60, GROUND], right: [140, GROUND] },
  bhvFollow: { hand: [52, 148], racket: -132, off: 'grip', lean: 0, crouch: 16, left: [62, GROUND], right: [138, GROUND] },
  // Overhead with both feet on the ground (bandeja, vibora): the racket high, the stroke cuts down across the body, no jump.
  ovPrep: { hand: [158, 50], racket: 14, elbow: [184, 102], off: [48, 66], lean: 4, crouch: 10, left: [62, GROUND], right: [138, GROUND] },
  ovHit: { hand: [152, 44], racket: 52, elbow: [182, 98], off: [70, 98], lean: -2, crouch: 12, left: [62, GROUND], right: [138, GROUND] },
  // Bandeja / vibora: the racket cuts down across the body and finishes at the left side.
  ovFollow: { hand: [94, 140], racket: -140, off: [44, 120], lean: -8, crouch: 12, left: [64, GROUND], right: [136, GROUND] },
};

// how each of these poses stands in space
for (const [k, p] of Object.entries(STROKES3)) { const q = POSES[k as ToonPose]; q.pose3 = pose3Of(q, p); }

export const OUTLINE = '#14213D';
/** x of the figure's centre line, y of the soles: scenes use these to place the picture. */
export const FIG = { cx: 100, feet: 334, top: -4 } as const;

export interface ToonLook {
  skin: string;
  hair: string;
  style: Appearance['hairStyle'];
  shirt: string;
  trim: string;
  bottom: string;
  bottomTrim: string;
  skirt: boolean;
  shoes: string;
  racket: string;
  racketShape: NonNullable<Appearance['racketShape']>;
  racketFace: NonNullable<Appearance['racketFace']>;
  racketAccent: string;
  /** Body width factor (1 = male default). */
  build: number;
  female: boolean;
  band?: string;
  cap?: string;
  wristband?: string;
  print?: Appearance['print'];
  faceArt?: Appearance['faceArt'];
  eye: string;
  lip: string;
}

/** Derives everything the drawing needs from a game `Appearance`. */
export function lookOf(a: Appearance): ToonLook {
  const female = a.gender === 'female';
  return {
    skin: a.skin,
    hair: a.hairColor,
    style: a.hairStyle,
    shirt: a.shirt,
    trim: luma(a.shirt) > 0.62 ? '#14213D' : '#ffffff',
    bottom: a.bottom,
    bottomTrim: luma(a.bottom) > 0.6 ? shadeHex(a.bottom, 0.72) : '#ffffff',
    skirt: a.bottomStyle === 'skirt',
    shoes: a.shoes,
    racket: a.racket,
    racketShape: a.racketShape ?? shapeFor(a.racket + a.shirt),
    racketFace: a.racketFace ?? 'carbon',
    racketAccent: a.racketAccent ?? (luma(a.racket) > 0.6 ? '#14213D' : '#f6d743'),
    build: female ? 0.9 : 1,
    female,
    band: a.headband,
    cap: a.cap,
    wristband: a.wristband,
    print: a.print,
    faceArt: a.faceArt,
    eye: luma(a.skin) < 0.4 ? '#1a0d06' : '#3a2418',
    lip: female ? '#c2566a' : '#a8503e',
  };
}

const p = (d: string, o: Omit<PathOp, 'k' | 'd'> = {}): PathOp => ({ k: 'p', d, ...o });
const R = (v: number): number => Math.round(v);

/** The picture on the face: kept inside a circle of about 9.5 cm round the middle of the face (0, -32.5), so it fits every shape. */
function faceArtOps(art: NonNullable<Appearance['faceArt']>, k: number): Op[] {
  const P = (cmds: string): string => cmds.replace(/-?\d+(\.\d+)?/g, (n) => String(R(Number(n) * k * 10) / 10));
  if (art.id === 'wave') return [
    p(P('M-9.6 -31 C -6 -37 -2 -37 1 -33 C 3.5 -30 6.5 -31 9.6 -35 L 9 -28 C 6 -24 -5 -22 -8.4 -26.5 Z'), { fill: art.a }),
    p(P('M-9 -28 C -5 -32.5 -1.5 -32 1.5 -29 C 4 -27 6.5 -28 8.6 -30 L 7.4 -26 C 4 -22.6 -4 -22.4 -7.4 -25.4 Z'), { fill: art.b }),
    p(ellipsePath(3.8 * k, -38.6 * k, 2.3 * k, 2.3 * k), { fill: art.b }),
  ];
  if (art.id === 'sun') {
    const rays: Op[] = [];
    for (let i = 0; i < 9; i++) {
      const a = (-90 + (i - 4) * 21) * (Math.PI / 180);
      const q = (r: number, da: number): string => `${R((Math.cos(a + da) * r) * k * 10) / 10} ${R((-28.5 + Math.sin(a + da) * r) * k * 10) / 10}`;
      rays.push(p(`M${q(6.2, -0.09)} L ${q(10.6, 0)} L ${q(6.2, 0.09)} Z`, { fill: art.b }));
    }
    return [...rays, p(P('M-5.2 -28.5 C -5.2 -35.4 5.2 -35.4 5.2 -28.5 Z'), { fill: art.a }), p(P('M-8.4 -27.4 L 8.4 -27.4 L 7.6 -25.8 L -7.6 -25.8 Z'), { fill: art.b })];
  }
  if (art.id === 'star') {
    const star = Array.from({ length: 10 }, (_, i) => {
      const a = ((-90 + i * 36) * Math.PI) / 180;
      const q = i % 2 ? 2.9 : 7;
      return `${i ? 'L' : 'M'}${R(Math.cos(a) * q * k * 10) / 10} ${R((-32.5 + Math.sin(a) * q) * k * 10) / 10}`;
    }).join(' ');
    return [p(P('M-8.8 -27.5 L 0 -22.4 L 8.8 -27.5 L 8 -24.8 L 0 -20 L -8 -24.8 Z'), { fill: art.b }), p(`${star} Z`, { fill: art.a })];
  }
  return [
    p(P('M-9.4 -34 L 7.6 -40 L 8.6 -37 L -9 -30.6 Z'), { fill: art.b, a: 0.9 }),
    p(P('M2.4 -41.6 L -5.6 -31.4 L -0.6 -31.4 L -3 -23.4 L 6 -34 L 0.9 -34 Z'), { fill: art.a, stroke: art.bg, sw: 2 }),
  ];
}

/** A padel racket at real proportions (see art/racketShape.ts), handle end at the local origin, pointing up; `TOON_CM` units per cm. */
export function racketOps(L: Pick<ToonLook, 'racket' | 'racketShape' | 'racketFace' | 'racketAccent' | 'faceArt'>): Op[] {
  const g = racketGeom(L.racketShape);
  const k = TOON_CM;
  const d = (pts: RPt[], close = true): string => 'M' + pts.map(([x, y]) => `${R(x * k * 10) / 10} ${R(y * k * 10) / 10}`).join('L') + (close ? 'Z' : '');
  const c = L.racket;
  const carbon = L.racketFace === 'carbon';
  const face = carbon ? '#1d222b' : '#e8ebf0';
  const hole = carbon ? '#0a0d12' : '#a9b1bd';
  const gw = (RACKET.gripW / 2) * k;
  const bw = (RACKET.buttW / 2) * k;
  const top = -RACKET.gripTo * k;
  const wraps: Op[] = [];
  for (let y = -4; y > top + 2; y -= 4.2) wraps.push(p(`M${-gw} ${R(y)}L${gw} ${R(y - 2.6)}`, { stroke: '#ffffff', sw: 0.9, a: 0.28 }));
  return [
    // wrist cord, grip with an overgrip, butt cap
    p(`M-2 2 C -9 9 -7 18 0 18 C 6 18 8 10 2 2`, { stroke: '#2a2f3a', sw: 1.4, cap: 'round' }),
    p(rectPath(-gw, top, gw * 2, -top, 2), { fill: '#262b36', stroke: OUTLINE, sw: 1.4 }),
    ...wraps,
    p(rectPath(-bw, -3, bw * 2, 4, 1.5), { fill: L.racketAccent, stroke: OUTLINE, sw: 1.2 }),
    // frame: head and the two throat arms (the heart between them stays open)
    p(d(g.head), { fill: c }),
    p(d(g.arms[0]), { fill: c }),
    p(d(g.arms[1]), { fill: c }),
    p(d(g.face), { fill: L.faceArt ? L.faceArt.bg : face }),
    ...(L.faceArt ? faceArtOps(L.faceArt, k) : [p(d(g.sweep), { fill: c, a: carbon ? 0.95 : 0.9 }), p(d(g.stripe), { fill: L.racketAccent })]),
    ...g.holes.map(([x, y]) => p(ellipsePath(x * k, y * k, RACKET.holeR * k, RACKET.holeR * k), { fill: hole, a: 0.85 })),
    // frame protector on the top, a soft highlight on the left of the frame, then the thin outlines
    p(d(g.protector, false), { stroke: '#0b0f16', sw: 2.6, a: 0.45, cap: 'round' }),
    p(d(g.outline.filter(([x, y]) => x < -2 && y < -24), false), { stroke: '#ffffff', sw: 1.1, a: 0.4, cap: 'round' }),
    p(d(g.outline), { stroke: OUTLINE, sw: 1.8 }),
    p(d(g.face), { stroke: shadeHex(c, 0.6), sw: 0.8, a: 0.8 }),
    p(d(g.heart), { stroke: OUTLINE, sw: 1.4 }),
  ];
}

const lerpN = (a: number, b: number, t: number): number => a + (b - a) * t;
const lerpP = (a: Pt, b: Pt, t: number): Pt => [lerpN(a[0], b[0], t), lerpN(a[1], b[1], t)];

/** A pose between two others (t 0..1). The off hand jumps from or to a racket grip halfway; elbows are solved when either pose has none. */
export function mixPose(a: PoseSpec, b: PoseSpec, t: number): PoseSpec {
  const off: PoseSpec['off'] = a.off === 'grip' || b.off === 'grip' ? (t < 0.5 ? a.off : b.off) : lerpP(a.off, b.off, t);
  return {
    hand: lerpP(a.hand, b.hand, t),
    racket: lerpN(a.racket, b.racket, t),
    elbow: a.elbow && b.elbow ? lerpP(a.elbow, b.elbow, t) : undefined,
    off,
    offElbow: a.offElbow && b.offElbow ? lerpP(a.offElbow, b.offElbow, t) : undefined,
    lean: lerpN(a.lean, b.lean, t),
    crouch: lerpN(a.crouch, b.crouch, t),
    left: lerpP(a.left, b.left, t),
    right: lerpP(a.right, b.right, t),
    look: lerpN(a.look ?? 0, b.look ?? 0, t),
    head: a.head || b.head ? lerpP(a.head ?? [0, 0], b.head ?? [0, 0], t) : undefined,
    front: (t < 0.5 ? a : b).front,
    racketBehind: (t < 0.5 ? a : b).racketBehind,
    mood: (t < 0.5 ? a : b).mood,
    pose3: mixPose3(a, b, t),
  };
}

const on3 = (p: Pose3['p'], s: PoseSpec): PoseSpec => ({ ...s, pose3: pose3Of(s, p) });

/** Frames of the run cycle (two steps per cycle). */
export const RUN_FRAMES = 8;

/**
 * One frame of the run cycle (fractional frames give the in-betweens). `profile`: seen from the side (the default), where ankles
 * forward and back are the stride; otherwise seen from the front or back (running towards or away from the camera), where the stride
 * shows as knees driven up in turn and the arms pump up and down.
 * Sprinting: the knee of the front leg is driven up, the back foot kicks up behind, the off arm pumps against the legs, the racket
 * stays up in front, the body leans forward a little (the scene adds the lean of the speed).
 */
export function runFrame(frame: number, profile = true): PoseSpec {
  const ph = ((frame % RUN_FRAMES) + RUN_FRAMES) % RUN_FRAMES / RUN_FRAMES;
  const a = ph * Math.PI * 2;
  const sw = Math.cos(a);
  const bounce = R(4 + 4 * Math.cos(2 * a + Math.PI));
  if (profile) {
    const sink = R(12 + 4 * Math.cos(2 * a + Math.PI));
    const leg = (offset: number, cx: number): Pt => {
      const q = a + offset;
      // x = cx + 26 cos(q) moves back while sin(q) > 0: that half is the stance (foot on the ground, pushing). The other half is the
      // recovery: the foot is in the air on its way forward, the heel kicks up behind first, then the knee comes through.
      const air = Math.max(0, -Math.sin(q));
      return [R(cx + 26 * Math.cos(q)), R(GROUND - 38 * air * (0.7 + 0.5 * Math.max(0, -Math.cos(q))))];
    };
    return on3(run3(ph), {
      hand: [R(130 + 8 * sw), R(148 - 5 * Math.abs(sw))],
      racket: 16 + 6 * sw,
      off: [R(100 - 34 * sw), R(156 - 10 * Math.abs(sw))],
      lean: 7 + 2 * Math.cos(2 * a),
      crouch: sink,
      left: leg(0, 84),
      right: leg(Math.PI, 116),
    });
  }
  const leg = (offset: number, cx: number): Pt => {
    const q = a + offset;
    return [cx, R(GROUND - 30 * Math.max(0, Math.sin(q)))];
  };
  return on3(run3(ph), {
    hand: [R(126 + 4 * sw), R(150 - 8 * sw)],
    racket: 12 + 4 * sw,
    off: [R(66 + 6 * sw), R(156 + 18 * sw)],
    lean: 3 * sw,
    crouch: bounce,
    left: leg(0, 80),
    right: leg(Math.PI, 120),
  });
}

/** Frames of the side-step shuffle (a player who watches the ball and moves sideways: wide, low, feet apart then together, face to the court). */
export const SHUFFLE_FRAMES = 4;

/** One frame of the shuffle. `dir`: -1 or 1, the sideways direction in the picture's own space; `look`: where the head turns (-1, 0, 1). */
export function shuffleFrame(frame: number, dir: number, look = 0): PoseSpec {
  const a = (((frame % SHUFFLE_FRAMES) + SHUFFLE_FRAMES) % SHUFFLE_FRAMES / SHUFFLE_FRAMES) * Math.PI * 2;
  const leg = (offset: number, base: number): Pt => {
    const q = a + offset;
    // the foot is in the air while it moves the way the player goes (sin < 0 here), on the ground while the body passes over it
    return [R(base + dir * 9 * Math.cos(q)), R(GROUND - 13 * Math.max(0, -Math.sin(q)))];
  };
  return on3(shuffle3(a / (Math.PI * 2), dir, look), {
    hand: [R(124 + dir * 3), 150],
    racket: 10,
    off: 'grip',
    lean: dir * 4,
    crouch: R(12 + 2 * Math.cos(2 * a)),
    left: leg(0, 64),
    right: leg(Math.PI, 136),
    look,
  });
}
