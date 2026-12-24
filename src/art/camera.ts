/**
 * Fake-3D "TV broadcast" camera: behind the near baseline, looking down the court.
 * World units are metres: x across the court (-5..5, centre 0), z along it
 * (0 = far baseline, 10 = net, 20 = near baseline), h = height above the floor.
 * The screen is 360 logical px wide; how high it is and where the court lies on it depends on the view (see view.ts): the match
 * and the camp each set theirs with `setCameraView` before they draw anything.
 * Pure maths, no Phaser, so it is unit-tested.
 */
import { matchView, MIN_H, type CameraView } from '../view';

export const COURT_WIDTH_M = 10;
export const COURT_LENGTH_M = 20;
export const NET_Z = 10;
export const NET_HEIGHT_M = 0.92;
export const WALL_HEIGHT_M = 3;

const CENTER_X = 180;
let view: CameraView = matchView(MIN_H);
/** Camera distance (m) from the near baseline. Sets how strong the perspective is. */
let distNear = 0;
let pxPerMAtOne = 0;
let k = 0;
let yHorizon = 0;

export function setCameraView(v: CameraView): void {
  view = v;
  distNear = v.dist;
  pxPerMAtOne = v.near * v.dist;
  k = (v.y1 - v.y0) / (1 / v.dist - 1 / (v.dist + COURT_LENGTH_M));
  yHorizon = v.y1 - k / v.dist;
}
setCameraView(view);
export const cameraView = (): CameraView => view;

export interface Projected {
  x: number;
  y: number;
  /** Pixels per metre at this depth (objects get smaller further away). */
  scale: number;
}

export function project(xm: number, zm: number, hm = 0): Projected {
  const dist = distNear + (COURT_LENGTH_M - zm);
  const scale = pxPerMAtOne / dist;
  return { x: CENTER_X + xm * scale, y: yHorizon + k / dist - hm * scale, scale };
}

/** The court point (on the floor) under a screen point: the inverse of `project` at height 0. */
export function unproject(sx: number, sy: number): { x: number; z: number } {
  const dist = k / Math.max(1e-6, sy - yHorizon);
  const scale = pxPerMAtOne / dist;
  return { x: (sx - CENTER_X) / scale, z: COURT_LENGTH_M + distNear - dist };
}
