import { aimSkill, aimSpreadMul } from './attributes';
import type { CourtPos, Direction, Formation, LaneSign, Rng, SideIndex } from './types';

/**
 * Court geometry for the rules (pure). Metres: x across (-5..5), z along
 * (0 = far baseline, 10 = net, 20 = near baseline). Side 0 is the near team, side 1 the far team.
 *
 * Each player owns a lane: index 0 = screen left (x = -2.5), index 1 = screen right (x = +2.5),
 * on both teams. So "parallel" from index i goes to index i on the other side, "cross" to the other index.
 */
export const LANE_X = 2.5;
export const NET_Z = 10;

export function laneSign(idx: number): LaneSign {
  return idx === 0 ? -1 : 1;
}

export function laneX(idx: number): number {
  return laneSign(idx) * LANE_X;
}

export function indexOfLane(sign: LaneSign): number {
  return sign === -1 ? 0 : 1;
}

/** Who receives the ball: parallel = same index, cross = the other one, middle = either (random). */
export function defenderIndex(hitterIdx: number, direction: Direction, rng: Rng): number {
  if (direction === 'parallel') return hitterIdx;
  if (direction === 'cross') return 1 - hitterIdx;
  return rng() < 0.5 ? 0 : 1;
}

/** Where the ball first lands (x) for a rally shot, given who it is aimed at. */
export function landingX(direction: Direction, defenderIdx: number): number {
  const sign = laneSign(defenderIdx);
  if (direction === 'parallel') return sign * 3.6;
  if (direction === 'cross') return sign * 2.5;
  return sign * 0.3;
}

/** Number of different points the ball can be aimed at inside one direction (across the court), and in depth. */
export const AIM_POINTS_X = 10;
export const AIM_POINTS_DEPTH = 20;
/** Half-width (m) of the strip of aim points around the centre of a direction. */
const AIM_HALF_WIDTH = 0.9;
/** The aim points in depth spread this far (m) around the shot's usual landing depth. */
const AIM_HALF_DEPTH = 1.5;

/** One of the 10 aim points of a direction, chosen at random. */
export function aimX(direction: Direction, defenderIdx: number, rng: Rng, prefer?: number, accuracy = 5): number {
  let k = Math.min(AIM_POINTS_X - 1, Math.floor(rng() * AIM_POINTS_X));
  const point = (i: number): number =>
    Math.max(-4.6, Math.min(4.6, landingX(direction, defenderIdx) + ((i - (AIM_POINTS_X - 1) / 2) / ((AIM_POINTS_X - 1) / 2)) * AIM_HALF_WIDTH * aimSpreadMul(accuracy)));
  if (prefer !== undefined && rng() < aimSkill(accuracy)) {
    // a good hitter finds the gap: the aim point nearest to where the ball should go
    // the nearest aim points; equally near ones (a ball aimed exactly between two) are chosen at random, not always the first
    const dist = Array.from({ length: AIM_POINTS_X }, (_, i) => Math.abs(point(i) - prefer));
    const nearest = Math.min(...dist);
    const ties = dist.flatMap((d, i) => (d <= nearest + 1e-9 ? [i] : []));
    k = ties.length === 1 ? ties[0] : ties[Math.min(ties.length - 1, Math.floor(rng() * ties.length))];
  }
  return point(k);
}
/** Spread (m, either way) of a ball aimed at a point the player chose, for an average hitter (accuracy 5), fresh, an easy ball, a medium shot. */
export const TARGET_SPREAD_X = 0.9;
export const TARGET_SPREAD_DEPTH = 1.3;

export interface SpreadContext {
  /** Accuracy attribute (already lowered by tiredness, see `fatigued`). */
  accuracy: number;
  /** Guts left as a share of the bar (0..1). */
  gutsShare: number;
  /** Pressure of the incoming ball (0..~0.5, see `resolveHit`). */
  pressure: number;
  /** Shot pace (m/s) and whether it is a lob or a touch shot (dejada). */
  speed: number;
  lob: boolean;
  touch: boolean;
}

/**
 * How far a ball aimed at a chosen point may stray (m, either way across and in depth): accuracy (a good hitter halves it), tiredness
 * (up to twice as much on an empty bar, from half the bar down), the incoming ball's pressure, the shot (fast flat balls stray more,
 * a lob mostly in depth, a touch shot less).
 */
export function targetSpread(c: SpreadContext): { x: number; depth: number } {
  const acc = Math.max(0.5, Math.min(1.45, 1.6 - 0.12 * c.accuracy));
  const tired = 1 + Math.max(0, Math.min(1, (0.5 - c.gutsShare) / 0.5));
  const press = 1 + 1.5 * Math.max(0, c.pressure);
  const pace = c.touch ? 0.7 : 0.8 + Math.max(0, c.speed) / 50;
  const k = acc * tired * press * pace;
  return { x: TARGET_SPREAD_X * k, depth: TARGET_SPREAD_DEPTH * k * (c.lob ? 1.3 : 1) };
}

/** Where a ball that strays off the court ends: past the back glass without a bounce, into the side wall, into the net. */
export type TargetMiss = 'glass' | 'side' | 'net';

/**
 * A ball aimed at a point the player tapped (x across, depth past the net): it comes down around it, a triangular spread of
 * `spread`. It is NOT kept on the court: beyond the back line (10 m past the net) it hits the back glass on the full, beyond the
 * side lines the side wall, too short it is in the net; `miss` says which (an error). A ball that stays in is returned as it fell.
 */
export function targetLanding(target: { x: number; depth: number }, rng: Rng, spread: { x: number; depth: number }): { x: number; depth: number; miss?: TargetMiss } {
  const tri = (): number => rng() + rng() - 1;
  const x = target.x + tri() * spread.x;
  const depth = target.depth + tri() * spread.depth;
  const miss: TargetMiss | undefined = depth < 0.35 ? 'net' : depth > 10 ? 'glass' : Math.abs(x) > 5 ? 'side' : undefined;
  return { x: Math.max(-4.6, Math.min(4.6, x)), depth: Math.max(1, Math.min(9.4, depth)), ...(miss ? { miss } : {}) };
}

/** Share of the balls aimed at `target` that land off the court (for the aiming ellipse): analytic, from the triangular spread. */
export function targetMissChance(target: { x: number; depth: number }, spread: { x: number; depth: number }): number {
  // P(|u| > a) for u triangular on [-s, s] beyond a one-sided limit at distance d from the centre: ((s - d) / s)^2 / 2 when 0 < d < s.
  const tail = (d: number, s: number): number => (s <= 0 ? (d < 0 ? 1 : 0) : d >= s ? 0 : d <= -s ? 1 : d >= 0 ? ((s - d) / s) ** 2 / 2 : 1 - ((s + d) / s) ** 2 / 2);
  const inX = 1 - tail(5 - target.x, spread.x) - tail(5 + target.x, spread.x);
  const inD = 1 - tail(10 - target.depth, spread.depth) - tail(target.depth - 0.35, spread.depth);
  return Math.max(0, Math.min(1, 1 - Math.max(0, inX) * Math.max(0, inD)));
}

/** How often a CPU hitter really hits the aim point he wants (otherwise the point is random, he misses his spot a little). */
export const AIM_SKILL = 0.75;

/** One of the 20 aim points in depth around `base` metres past the net, chosen at random. */
export function aimDepth(base: number, rng: Rng, spread = AIM_HALF_DEPTH, prefer?: number, accuracy = 5): number {
  let k = Math.min(AIM_POINTS_DEPTH - 1, Math.floor(rng() * AIM_POINTS_DEPTH));
  const point = (i: number): number =>
    Math.max(1, Math.min(9, base + ((i - (AIM_POINTS_DEPTH - 1) / 2) / ((AIM_POINTS_DEPTH - 1) / 2)) * spread * aimSpreadMul(accuracy)));
  if (prefer !== undefined && rng() < aimSkill(accuracy)) {
    k = 0;
    for (let i = 1; i < AIM_POINTS_DEPTH; i++) if (Math.abs(point(i) - prefer) < Math.abs(point(k) - prefer)) k = i;
  }
  return point(k);
}

/**
 * The lane the server stands in. The serve alternates between the right and the left side of the
 * server's own court every point of a game, RIGHT first (the second point is served from the left, and so on),
 * so every new game starts from the server's right, cross to the receiver's left. `pointsPlayed` is the number of
 * points played in this game, deuce and advantage points included (see `pointsInGame`).
 * A second serve after a fault is taken from the same side. The near team looks up the screen, so its left
 * is -x; the far team looks down the screen, so its left is +x.
 */
export function serveLane(servingSide: SideIndex, pointsPlayed: number, receiverIdx?: number): LaneSign {
  // Star Point: the receiving pair chose who receives, so the server stands in the opposite lane (the serve is cross).
  if (receiverIdx !== undefined) return -laneSign(receiverIdx) as LaneSign;
  const ownRight: LaneSign = servingSide === 0 ? 1 : -1;
  return pointsPlayed % 2 === 0 ? ownRight : (-ownRight as LaneSign);
}

export function formationZ(side: SideIndex, formation: Formation): number {
  if (formation === 'net') return side === 0 ? 12 : 8;
  if (formation === 'mid') return side === 0 ? 14.5 : 5.5;
  return side === 0 ? 17.5 : 2.5;
}

export function restPos(side: SideIndex, idx: number, formation: Formation): CourtPos {
  return { x: laneX(idx), z: formationZ(side, formation) };
}

/**
 * Reach of a defender: the ball is played at his full strength within `REACH_FULL` of his radius; further away he is stretched
 * (his defence falls evenly) down to `REACH_MIN` of it at `REACH_FAR` radii and beyond. The radius grows with his speed
 * (2.9 m at speed 5). Distances in depth count a little less (`REACH_DEPTH_WEIGHT`): a step forward or back is quicker than a dive sideways.
 */
export const REACH_BASE = 2.2;
export const REACH_PER_SPEED = 0.14;
export const REACH_FULL = 0.5;
export const REACH_FAR = 1.5;
export const REACH_MIN = 0.55;
export const REACH_DEPTH_WEIGHT = 0.6;
/** A lob goes over the defenders: they turn and run, so the reach never takes more than this share of their defence. */
export const REACH_LOB_MIN = 0.75;

export const reachRadius = (speed: number): number => REACH_BASE + REACH_PER_SPEED * speed;

/**
 * Time of flight: a defender can run further against a slow ball, and less against a fast one. The reach is scaled by
 * (flight time / REACH_REF_TIME) ^ REACH_TIME_EXP, kept between REACH_TIME_MIN and REACH_TIME_MAX. A ball with an arc (a lob) is in the
 * air for at least the time of a free fall from its apex up and down.
 */
export const REACH_REF_TIME = 0.8;
export const REACH_TIME_EXP = 0.35;
export const REACH_TIME_MIN = 0.8;
export const REACH_TIME_MAX = 1.3;
/** Distance (m) from the hitter to the landing spot that is assumed when his position is not known. */
export const REACH_DEFAULT_RUN = 16;

/** Seconds the ball is in the air for a shot of speed `speed` (m/s) and arc height `apex` (m) over `dist` metres. */
export const flightTime = (speed: number, apex: number, dist: number): number => Math.max(dist / Math.max(speed, 1), apex > 0 ? 2 * Math.sqrt((2 * apex) / 9.81) : 0);

/** Scale of the reach for a ball that is `seconds` in the air. */
export const reachTimeFactor = (seconds: number, max = REACH_TIME_MAX): number => Math.max(REACH_TIME_MIN, Math.min(max, Math.pow(seconds / REACH_REF_TIME, REACH_TIME_EXP)));
/** A lob hangs in the air for two seconds: the time can add more to the reach than for a flat ball. */
export const REACH_LOB_TIME_MAX = 1.6;

/** Share (REACH_MIN to 1) of his defence a defender keeps when the ball comes down `gap` metres away (see `reachGap`). */
export function reachFactor(gap: number, radius: number, floor = REACH_MIN): number {
  const t = (gap / radius - REACH_FULL) / (REACH_FAR - REACH_FULL);
  return Math.max(floor, Math.min(1, 1 - t * (1 - REACH_MIN)));
}

/** How far (m, depth weighted) from the defender at `spot` a ball that comes down at (landX, landZ) is. */
export const reachGap = (spot: CourtPos, landX: number, landZ: number): number => Math.hypot(landX - spot.x, REACH_DEPTH_WEIGHT * (landZ - spot.z));

/** The z (m) where a ball hit `depth` metres past the net comes down in the court of `defSide`. */
export const landingZ = (defSide: SideIndex, depth: number): number => (defSide === 0 ? NET_Z + depth : NET_Z - depth);

/**
 * A defender who takes the ball out of the air (at the net, or in mid-court before it lands) meets it on its way, not where it would come
 * down behind him: the gap is measured to the nearest point of the ball's ground track between the net and the landing spot
 * (depth-weighted like `reachGap`). `dist` is how far the ball has flown from the hitter to that point (it sets the time he has).
 */
export function trackGap(spot: CourtPos, from: CourtPos, landX: number, landZ: number): { gap: number; dist: number } {
  const dzAll = landZ - from.z;
  const tNet = Math.abs(dzAll) < 1e-6 ? 0 : clampUnit((NET_Z - from.z) / dzAll);
  const ax = from.x + (landX - from.x) * tNet;
  const az = from.z + dzAll * tNet;
  // nearest point of the segment (net crossing -> landing) in the depth-weighted metric
  const ux = landX - ax;
  const uz = (landZ - az) * REACH_DEPTH_WEIGHT;
  const vx = spot.x - ax;
  const vz = (spot.z - az) * REACH_DEPTH_WEIGHT;
  const len2 = ux * ux + uz * uz;
  const u = len2 < 1e-9 ? 1 : clampUnit((vx * ux + vz * uz) / len2);
  const px = ax + (landX - ax) * u;
  const pz = az + (landZ - az) * u;
  return { gap: Math.hypot(spot.x - px, REACH_DEPTH_WEIGHT * (spot.z - pz)), dist: Math.hypot(px - from.x, pz - from.z) };
}

const clampUnit = (v: number): number => Math.max(0, Math.min(1, v));

export interface ServeSetup {
  /** Lane the server stands in (serves cross to the opposite lane). */
  lane: LaneSign;
  receiverIdx: number;
  server: CourtPos;
  /** The server's partner never leaves their own lane; they stand a third of the way back from the net. */
  partner: CourtPos;
  receiver: CourtPos;
  receiverPartner: CourtPos;
}

/** How far from the net the server's partner stands during the serve: a third of a half-court (the middle of the service box). */
export const SERVE_PARTNER_DEPTH = 10 / 3;
/** A server who has to serve from the other half of the court than their own lane stands just beside the centre mark. */
export const CENTRE_SERVE_X = 0.9;

/**
 * Partners keep their own halves: when the point is served from the opposite side to the server's own lane,
 * the server steps over to the centre mark, but the partner does not swap sides.
 */
export function serveSetup(
  servingSide: SideIndex,
  pointsPlayed: number,
  serverIdx: number,
  /** Set at the Star Point, when the receiving pair chooses which of them receives. */
  receiverChoice?: number,
): ServeSetup {
  const lane = serveLane(servingSide, pointsPlayed, receiverChoice);
  const recvSide: SideIndex = servingSide === 0 ? 1 : 0;
  const receiverLane = -lane as LaneSign;
  const backZ = formationZ(recvSide, 'back');
  const ownLane = laneSign(serverIdx);
  return {
    lane,
    receiverIdx: indexOfLane(receiverLane),
    server: { x: lane === ownLane ? lane * LANE_X : lane * CENTRE_SERVE_X, z: servingSide === 0 ? 18.5 : 1.5 },
    partner: { x: laneX(1 - serverIdx), z: servingSide === 0 ? NET_Z + SERVE_PARTNER_DEPTH : NET_Z - SERVE_PARTNER_DEPTH },
    receiver: { x: receiverLane * LANE_X, z: backZ },
    receiverPartner: { x: -receiverLane * LANE_X, z: backZ },
  };
}
