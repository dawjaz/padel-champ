// The two trick shots as poses of the skeleton. Both are played with the back to the net, so in body space (+z is where he faces) the net and the
// ball's way are behind him. The Scorpion: standing on the left leg, the trunk bowed, the racket whipped over the shoulder and behind the head
// while the right leg flies up behind (Agustin Tapia's). The Gran Willy: astride, the racket swung down and back between the legs.
import { pose3Of } from './human/spec';
import { READY, type Pose } from './human/skeleton';
import { HIT_STOP, easeIn, easeOut, inOut, lin, type Step } from './rig';
import { POSES, type PoseSpec } from './toon/character';

const P = (o: Partial<Pose>): Pose => ({ ...READY, on: 0, open: 0.8, ...o });
/** (The flat side of the pose only says that something has changed, so that the painter draws every frame of it.) */
const spec = (p: Pose): PoseSpec => {
  const flat: PoseSpec = { ...POSES.ready, hand: [100 - p.rh[0] * 172, 304 - p.rh[1] * 172], racket: p.R[2] * 90, off: [100 - p.lh[0] * 172, 304 - p.lh[1] * 172], left: [100 - p.fl[0] * 172, 304], right: [100 - p.fr[0] * 172, 304 - p.ry * 172], pose3: undefined };
  return { ...flat, pose3: pose3Of(flat, p) };
};

export const SCORPION3 = {
  load: P({ h: 0.80, pz: 0.02, pp: 0.12, cp: 0.20, cy: -0.30, py: -0.12, cr: -0.05, rh: [-0.42, 1.38, 0.16], R: [-0.06, 0.96, 0.26], n: [0.25, -0.2, 0.95], ep: [-0.9, -0.25, 0.1], lh: [0.42, 1.12, 0.30], lp: [0.7, -0.6, -0.1], fl: [0.07, 0.06], fr: [-0.17, -0.20], ry: 0.05, tr: 0.75, splay: 0.22, hp: -0.42, hy: -0.12 }),
  hit: P({ h: 0.842, pz: 0.05, pp: 0.50, pr: -0.06, cp: 0.70, cy: 0.10, py: 0.08, rh: [-0.13, 1.47, 0.06], R: [0.10, 0.62, -0.78], n: [0.05, -0.78, -0.62], ep: [-0.62, 0.70, 0.35], lh: [0.50, 1.02, 0.34], lp: [0.6, -0.4, -0.5], fl: [0.03, 0.10], fr: [-0.15, -0.60], ry: 0.56, tr: 1.45, splay: 0.12, hp: -0.42, hy: 0 }),
  follow: P({ h: 0.838, pz: 0.05, pp: 0.40, cp: 0.52, cy: 0.16, py: 0.12, rh: [-0.16, 1.56, 0.14], R: [0.14, 0.93, -0.34], n: [0.05, -0.34, -0.94], ep: [-0.75, 0.55, 0.3], lh: [0.48, 1.06, 0.26], lp: [0.6, -0.4, -0.5], fl: [0.04, 0.10], fr: [-0.15, -0.52], ry: 0.34, tr: 1.25, splay: 0.16, hp: -0.30, hy: 0.2 }),
  land: P({ h: 0.79, pp: 0.20, cp: 0.30, cy: 0.05, rh: [-0.36, 1.22, 0.26], R: [0.10, 0.93, 0.30], lh: [0.36, 1.04, 0.26], fl: [0.14, 0.10], fr: [-0.20, -0.12], ry: 0, tr: 0, splay: 0.3 }),
};
export const WILLY3 = {
  load: P({ h: 0.78, pp: 0.24, cp: 0.42, cy: -0.10, rh: [-0.38, 1.00, 0.34], R: [-0.30, 0.88, 0.36], n: [0.1, -0.38, 0.92], ep: [-0.75, -0.55, -0.2], lh: [0.42, 1.02, 0.30], lp: [0.75, -0.5, -0.3], fl: [0.27, 0.10], fr: [-0.27, 0.00], splay: 0.34, hp: 0.16 }),
  hit: P({ h: 0.735, pz: -0.05, pp: 0.52, cp: 0.98, cy: 0.06, rh: [-0.03, 0.60, 0.20], R: [0.03, -0.74, -0.67], n: [0.0, 0.67, -0.74], ep: [-0.6, 0.1, 0.6], lh: [0.46, 0.92, 0.34], lp: [0.7, -0.3, -0.5], fl: [0.36, 0.06], fr: [-0.36, 0.02], splay: 0.5, hp: 0.05 }),
  follow: P({ h: 0.755, pz: -0.03, pp: 0.50, cp: 0.88, cy: 0.04, rh: [-0.02, 0.62, 0.10], R: [0.02, 0.06, -1], n: [0.0, 1, 0.06], ep: [-0.6, 0.2, 0.5], lh: [0.46, 0.98, 0.26], lp: [0.7, -0.3, -0.5], fl: [0.35, 0.06], fr: [-0.35, 0.02], splay: 0.46, hp: -0.25 }),
  land: P({ h: 0.78, pp: 0.24, cp: 0.40, rh: [-0.30, 0.92, 0.32], R: [-0.10, 0.70, 0.70], lh: [0.36, 0.98, 0.28], fl: [0.24, 0.05], fr: [-0.24, 0.0], splay: 0.3 }),
};

/** He is not turned square to the camera but a little to the side: so the arm, the racket and the raised leg can all be seen. */
export const TRICK_YAW = 0.45;

export interface Trick {
  /** How he waits for the ball. */
  load: PoseSpec;
  /** At the contact. */
  hit: PoseSpec;
  /** From the moment of contact. */
  steps: () => Step[];
  /** How long he is busy with it, and until when he keeps his back to the net (ms from the contact). */
  busyMs: number;
  backMs: number;
  /** Where the ball is met: this far (m) from his feet towards the net (its height and side come from the racket). */
  behind: number;
  /** How the ball comes to it before the contact: down from above, or up off its bounce and down again. */
  comes: 'down' | 'bounce';
  /** A hop at the contact: height (px), length (ms). */
  hop?: [number, number];
}
const s = { load: spec(SCORPION3.load), hit: spec(SCORPION3.hit), follow: spec(SCORPION3.follow), land: spec(SCORPION3.land) };
const w = { load: spec(WILLY3.load), hit: spec(WILLY3.hit), follow: spec(WILLY3.follow), land: spec(WILLY3.land) };

export const TRICKS: Record<string, Trick> = {
  sp_scorpion: {
    load: s.load, hit: s.hit, busyMs: 960, backMs: 600, behind: 0.22, comes: 'down',
    steps: () => [[60, s.hit, easeIn], [HIT_STOP + 150, s.hit, lin], [150, s.follow, easeOut], [210, s.land, inOut], [330, POSES.ready, inOut]],
  },
  sp_granwilly: {
    load: w.load, hit: w.hit, busyMs: 860, backMs: 510, behind: 0.16, comes: 'bounce', hop: [9, 260],
    steps: () => [[60, w.hit, easeIn], [HIT_STOP + 80, w.hit, lin], [130, w.follow, easeOut], [210, w.land, inOut], [320, POSES.ready, inOut]],
  },
};
