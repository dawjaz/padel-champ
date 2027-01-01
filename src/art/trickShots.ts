// The two trick shots as whole movements of the skeleton, from the first step of the turn to the ready position again. Times are ms from the contact.
// Both are met with the back to the net. In body space +z is where he faces, so at the contact the net and the ball's way are behind him.
//
// The Scorpion: from facing the net he pivots on the left foot; the racket drops to the hip, sweeps out and up in one wide arc on his right side and
// is whipped over the shoulder down behind the head, while the trunk bows and the right leg flies up behind. The turn goes on the same way
// round until he faces the net again.
// The Gran Willy: he turns his back, the racket goes up in front, a small hop throws the legs wide apart, and the racket falls like a pendulum
// between them.
import { pose3Of } from './human/spec';
import { along, READY, type Key, type Pose } from './human/skeleton';
import { lin, type Step } from './rig';
import { POSES, type PoseSpec } from './toon/character';

const P = (o: Partial<Pose>): Pose => ({ ...READY, on: 0, open: 0.8, ...o });
/** The pose for the painter of a match. (Its flat side only says that something has changed, so that every frame is drawn.) */
const spec = (p: Pose): PoseSpec => {
  const flat: PoseSpec = { ...POSES.ready, hand: [100 - p.rh[0] * 172, 304 - p.rh[1] * 172], racket: p.R[2] * 90 + p.R[0] * 40, off: [100 - p.lh[0] * 172, 304 - p.lh[1] * 172], crouch: (0.893 - p.h) * 172, left: [100 - p.fl[0] * 172, 304 - p.ly * 172], right: [100 - p.fr[0] * 172, 304 - p.ry * 172], pose3: undefined };
  return { ...flat, pose3: pose3Of(flat, p) };
};

/** At the contact he is not turned square to the camera but a little to the side: so the arm, the racket and the raised leg can all be seen. */
export const TRICK_YAW = 0.45;
const PI = Math.PI;

export interface Trick {
  keys: Key[];
  /** How far he is turned from facing the net (radians), at some moments; always the same way round. */
  turns: ReadonlyArray<readonly [number, number]>;
  /** The whole wind-up before the contact, and what is left after it (ms). */
  before: number;
  after: number;
  /** Where the ball is met: this far (m) from his feet towards the net (its height and side come from the racket). */
  behind: number;
  /** Over his head: it floats up so high (m) over the straight way to the racket and drops on it ... */
  drop: number;
  /** ... or rises past him in an arc this high (m), without another bounce, and he goes after it. */
  lob?: number;
  /** An opponent is seen from behind at the contact: he is turned this much further then, so that his racket arm is on our side of his body. */
  far?: number;
}

/** The Gran Willy astride: hips high enough for the arm to come down in front of him and out under them, the trunk well over. */
const astride = (o: Partial<Pose>): Pose => P({ h: 0.70, pz: -0.04, pp: 0.62, cp: 1.24, cy: 0.05, ep: [-0.8, -0.1, 0.3], lh: [0.60, 0.92, 0.32], lp: [0.7, -0.3, -0.5], fl: [0.51, 0.05], fr: [-0.51, 0.01], splay: 0.62, hp: -0.25, ...o });

/** Turned this far when he meets the ball: his back to the net, a little open to the camera. */
const BACK = PI - TRICK_YAW;

export const TRICKS: Record<string, Trick> = {
  sp_scorpion: {
    before: 900, after: 900, behind: 0.22, drop: 0.8,
    turns: [[-900, 0], [-760, 0.25], [-420, 1.35], [-200, 2.2], [-40, BACK], [170, BACK + 0.12], [420, PI + 0.9], [640, PI * 2 - 0.5], [780, PI * 2]],
    keys: [
      [-900, READY],
      // the weight goes on the left foot, the hands part, the racket drops to the hip
      [-660, P({ h: 0.775, pp: 0.20, cp: 0.32, cy: -0.42, py: -0.18, rh: [-0.42, 0.90, 0.22], R: [-0.42, -0.30, 0.86], n: [0.7, 0.4, 0.5], ep: [-0.7, -0.3, -0.6], lh: [0.26, 1.12, 0.38], fl: [0.16, 0.08], fr: [-0.22, -0.04], ry: 0.03, splay: 0.2, hp: -0.2, hy: 0.3 })],
      // low and out: the bottom of the arc
      [-460, P({ h: 0.785, pp: 0.16, cp: 0.24, cy: -0.55, py: -0.22, cr: -0.10, rh: [-0.58, 0.86, -0.06], R: [-0.80, -0.52, -0.28], n: [0.3, 0.1, 0.95], ep: [-0.6, -0.2, -0.75], lh: [0.42, 1.18, 0.34], fl: [0.09, 0.07], fr: [-0.20, -0.12], ry: 0.07, tr: 0.5, splay: 0.2, hp: -0.25, hy: 0.1 })],
      // straight out to the side, on its way up
      [-290, P({ h: 0.815, pp: 0.14, cp: 0.20, cy: -0.45, py: -0.16, cr: -0.12, rh: [-0.66, 1.26, -0.02], R: [-0.96, 0.24, -0.10], n: [0.1, 0.2, 0.97], ep: [-0.4, -0.75, -0.5], lh: [0.50, 1.20, 0.26], fl: [0.05, 0.08], fr: [-0.17, -0.22], ry: 0.12, tr: 0.8, splay: 0.16, hp: -0.38, hy: -0.1 })],
      // the top of the arc: the arm long over the shoulder, the trunk begins to bow
      [-130, P({ h: 0.845, pp: 0.24, cp: 0.34, cy: -0.18, py: -0.05, cr: -0.06, rh: [-0.44, 1.66, 0.12], R: [-0.34, 0.92, 0.18], n: [0.2, -0.12, 0.97], ep: [-0.9, 0.1, 0.1], lh: [0.52, 1.12, 0.30], lp: [0.6, -0.4, -0.5], fl: [0.03, 0.10], fr: [-0.15, -0.38], ry: 0.28, tr: 1.15, splay: 0.12, hp: -0.42 })],
      // contact: the elbow high, the forearm folded over, the racket behind the head, the leg up like the tail
      [0, P({ h: 0.842, pz: 0.05, pp: 0.50, pr: -0.06, cp: 0.70, cy: 0.10, py: 0.08, rh: [-0.13, 1.47, 0.06], R: [0.10, 0.62, -0.78], n: [0.05, -0.78, -0.62], ep: [-0.62, 0.70, 0.35], lh: [0.50, 1.02, 0.34], lp: [0.6, -0.4, -0.5], fl: [0.03, 0.10], fr: [-0.15, -0.60], ry: 0.56, tr: 1.45, splay: 0.12, hp: -0.42 })],
      // the wrist lets go: the racket falls on down behind the back
      [95, P({ h: 0.836, pz: 0.05, pp: 0.52, pr: -0.06, cp: 0.76, cy: 0.22, py: 0.12, rh: [-0.09, 1.42, 0.05], R: [0.24, -0.12, -0.96], n: [0.0, -0.99, 0.12], ep: [-0.62, 0.72, 0.3], lh: [0.52, 0.98, 0.30], lp: [0.6, -0.4, -0.5], fl: [0.03, 0.10], fr: [-0.15, -0.62], ry: 0.62, tr: 1.5, splay: 0.12, hp: -0.36, hy: 0.15 })],
      [230, P({ h: 0.826, pz: 0.03, pp: 0.38, cp: 0.54, cy: 0.30, py: 0.18, rh: [-0.14, 1.46, 0.12], R: [0.40, 0.30, -0.86], n: [0.1, -0.94, -0.28], ep: [-0.7, 0.6, 0.35], lh: [0.46, 1.02, 0.18], lp: [0.6, -0.4, -0.6], fl: [0.05, 0.09], fr: [-0.17, -0.42], ry: 0.36, tr: 1.2, splay: 0.16, hp: -0.25, hy: 0.25 })],
      // the leg comes down and carries the turn on, the arm opens again
      [430, P({ h: 0.79, pp: 0.20, cp: 0.28, cy: 0.12, rh: [-0.40, 1.34, 0.24], R: [-0.22, 0.95, 0.10], n: [0.3, 0.0, 0.95], ep: [-0.85, -0.2, 0.1], lh: [0.38, 1.06, 0.24], fl: [0.11, 0.04], fr: [-0.19, -0.06], ry: 0.05, tr: 0.3, splay: 0.24, hp: -0.15 })],
      [660, P({ h: 0.795, pp: 0.20, cp: 0.32, rh: [-0.27, 1.08, 0.32], R: [0.10, 0.90, 0.40], n: [0.9, -0.2, 0.1], lh: [0.24, 1.06, 0.32], on: 0.4, fl: [0.20, 0.03], fr: [-0.22, -0.01], splay: 0.36, hp: -0.18 })],
      [900, READY],
    ],
  },
  sp_granwilly: {
    before: 900, after: 860, behind: 0.10, drop: 0, lob: 0.75, far: TRICK_YAW * 2 + 0.05,
    turns: [[-900, 0], [-780, 0.3], [-500, 1.9], [-330, BACK], [180, BACK], [430, BACK - 1.1], [620, 0.35], [720, 0]],
    keys: [
      [-900, READY],
      // round after the ball that has gone past
      [-650, P({ h: 0.80, pp: 0.18, cp: 0.26, cy: -0.30, py: -0.14, rh: [-0.40, 1.08, 0.26], R: [-0.36, 0.84, 0.40], n: [0.5, -0.2, 0.84], ep: [-0.8, -0.4, -0.4], lh: [0.34, 1.06, 0.30], fl: [0.16, 0.10], fr: [-0.20, -0.08], ry: 0.06, tr: 0.5, splay: 0.24, hp: -0.05 })],
      // the racket goes up in front, he sinks for the hop
      [-400, P({ h: 0.76, pp: 0.20, cp: 0.24, cy: -0.16, rh: [-0.28, 1.46, 0.36], R: [-0.10, 0.99, -0.06], n: [0.1, 0.1, 0.99], ep: [-0.85, -0.3, 0.1], lh: [0.38, 1.24, 0.30], fl: [0.19, 0.06], fr: [-0.20, 0.0], splay: 0.32, hp: 0.12 })],
      // off the floor, the legs fly apart, the arm starts to fall
      [-190, P({ h: 0.90, pp: 0.30, cp: 0.50, rh: [-0.17, 1.20, 0.54], R: [0.0, 0.30, 0.95], n: [0.05, -0.95, 0.30], ep: [-0.8, -0.4, 0.1], lh: [0.54, 1.22, 0.26], lp: [0.6, -0.5, -0.4], fl: [0.36, 0.05], fr: [-0.36, 0.01], ly: 0.13, ry: 0.13, tl: 0.35, tr: 0.35, splay: 0.5, hp: 0.1 })],
      [-90, astride({ h: 0.76, pp: 0.48, cp: 0.95, rh: [-0.08, 0.62, 0.52], R: [0.02, -0.80, 0.60], n: [0, -0.60, -0.80], lh: [0.58, 1.06, 0.30], fl: [0.48, 0.05], fr: [-0.48, 0.01], ly: 0.01, ry: 0.01, hp: -0.1 })],
      // the bottom of the pendulum, a hand's breadth over the floor
      [-45, astride({ h: 0.715, pp: 0.58, cp: 1.16, rh: [-0.05, 0.535, 0.30], R: [0.12, -0.95, -0.12], n: [0, 0.12, -0.95] })],
      // contact: wide astride, the trunk over, the whole arm in front of him and the hand a forearm below the hips, the racket through between the shins
      [0, astride({ rh: [-0.03, 0.43, 0.20], R: [0.05, -0.55, -0.83], n: [0, 0.83, -0.55] })],
      // the blow comes from the wrist: the arm stays in front, only the racket goes on through
      [85, astride({ h: 0.695, rh: [-0.02, 0.42, 0.12], R: [0.03, -0.12, -0.99], n: [0, 0.99, -0.12], hp: -0.32 })],
      [210, astride({ h: 0.705, pp: 0.56, cp: 1.10, rh: [-0.03, 0.44, 0.16], R: [0.03, -0.30, -0.95], n: [0, 0.95, -0.30], hp: -0.3 })],
      // the arm swings back out in front as he comes up, the feet come together again and turn him round
      [420, P({ h: 0.77, pp: 0.28, cp: 0.44, rh: [-0.22, 0.88, 0.46], R: [-0.06, 0.10, 0.99], n: [0.5, 0.8, -0.1], ep: [-0.75, -0.4, -0.3], lh: [0.40, 1.00, 0.28], fl: [0.32, 0.04], fr: [-0.26, 0.0], ry: 0.07, tr: 0.4, splay: 0.42, hp: -0.1 })],
      [620, P({ h: 0.79, pp: 0.20, cp: 0.34, rh: [-0.26, 1.02, 0.34], R: [0.12, 0.80, 0.58], n: [0.9, -0.2, 0.1], lh: [0.24, 1.04, 0.32], on: 0.4, fl: [0.23, 0.03], fr: [-0.23, -0.01], ly: 0.03, splay: 0.34, hp: -0.16 })],
      [860, READY],
    ],
  },
};

export const trickPose = (t: Trick, ms: number): Pose => along(t.keys, ms);
/** The pose at a moment, for the painter. */
export const trickSpec = (t: Trick, ms: number): PoseSpec => spec(trickPose(t, ms));
/** How far he is turned from facing the net at a moment; `far`: on the far side of the net. */
export const trickTurn = (t: Trick, ms: number, far = false): number => wayRound(t.turns, ms) + (far && t.far ? t.far * wayRound(FAR, ms) : 0);
/** When the far player has that extra turn (share by ms): he stays as he is until the hand is out again, then comes round. */
const FAR: Trick['turns'] = [[-620, 0], [-330, 1], [180, 1], [330, 1.6], [520, 0.8], [760, 0]];
function wayRound(K: Trick['turns'], ms: number): number {
  if (ms <= K[0][0]) return K[0][1];
  for (let i = 1; i < K.length; i++) {
    if (ms > K[i][0]) continue;
    const u = (ms - K[i - 1][0]) / (K[i][0] - K[i - 1][0]);
    return K[i - 1][1] + (K[i][1] - K[i - 1][1]) * u;
  }
  return K[K.length - 1][1];
}
/** The movement from one moment to another, cut into short steps for the rig; `pace` 2: twice as long. */
const CUT = 34;
export function trickSteps(t: Trick, from: number, to: number, pace = 1): Step[] {
  const n = Math.max(1, Math.round((to - from) / CUT));
  return Array.from({ length: n }, (_, i): Step => [((to - from) / n) * pace, trickSpec(t, from + ((to - from) * (i + 1)) / n), lin]);
}
