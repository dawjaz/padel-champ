// Spreads a menu over a taller phone. Every menu is laid out on the 640 screen; here its rows are found (cards with everything on them stay
// whole) and the extra height is shared out between them, so the list begins under the title bar and the last button stands by the thumb.
import type Phaser from 'phaser';
import { menuFrame, type MenuFrame } from './screen';

export interface Band { y0: number; y1: number }

/** Joins what overlaps into rows, top to bottom; shadows and outlines that only touch (`slack` px) do not join two cards. */
export function rowsOf(boxes: readonly Band[], slack = 4): Band[] {
  const out: Band[] = [];
  for (const b of [...boxes].sort((p, q) => p.y0 - q.y0)) {
    const last = out[out.length - 1];
    if (last && b.y0 < last.y1 - slack) last.y1 = Math.max(last.y1, b.y1);
    else out.push({ ...b });
  }
  return out;
}

/** How far each row moves: the first one follows the title bar, the last one keeps its distance from the bottom, the room between them grows evenly. */
export function shiftsOf(rows: readonly Band[], f: Pick<MenuFrame, 'head' | 'safeBottom'>): number[] {
  if (rows.length === 0) return [];
  const extra = f.safeBottom - f.head - (640 - 58);
  // a screen that ends in the middle does not get pulled down to the bottom
  const reach = Math.max(0, Math.min(1, (rows[rows.length - 1].y1 - 58) / 540));
  const parts = rows.length - 0.5;
  return rows.map((_, i) => Math.round(f.head - 58 + (extra * reach * (i + 0.5)) / parts));
}

// The drawing commands of a Phaser Graphics (gameobjects/graphics/Commands.js): how many numbers follow each, and which of them are heights.
const ARC = 0, FILL_RECT = 3;
const LENGTH: Record<number, number> = { 0: 7, 1: 0, 2: 0, 3: 4, 4: 2, 5: 2, 6: 3, 7: 2, 8: 0, 9: 0, 10: 6, 11: 6, 14: 0, 15: 0, 16: 2, 17: 2, 18: 1, 21: 8, 22: 6 };
const POINTS: Record<number, number[]> = { 4: [1], 5: [1], 10: [1, 3, 5], 11: [1, 3, 5] };

/** Top and bottom of what a Graphics has drawn, in its own units; null: nothing. */
export function drawnBand(buffer: readonly number[]): Band | null {
  let y0 = Infinity;
  let y1 = -Infinity;
  const see = (a: number, b = a): void => {
    y0 = Math.min(y0, a);
    y1 = Math.max(y1, b);
  };
  for (let i = 0; i < buffer.length;) {
    const c = buffer[i];
    const n = LENGTH[c];
    if (n === undefined) return null;
    if (c === ARC) see(buffer[i + 2] - buffer[i + 3], buffer[i + 2] + buffer[i + 3]);
    else if (c === FILL_RECT) see(buffer[i + 2], buffer[i + 2] + buffer[i + 4]);
    else for (const k of POINTS[c] ?? []) see(buffer[i + 1 + k]);
    i += n + 1;
  }
  return y1 >= y0 ? { y0, y1 } : null;
}

type Item = Phaser.GameObjects.GameObject & { y: number; depth: number; scaleY?: number; commandBuffer?: number[]; getBounds?: () => { y: number; height: number }; isCropped?: boolean; _crop?: { y: number; height: number } };

const pinned = new WeakSet<object>();
/** These do not take part (the title bar, a backdrop, something at an edge). */
export function pin<T extends Phaser.GameObjects.GameObject>(...objs: T[]): void {
  for (const o of objs) pinned.add(o);
}
/** Where an object stood on the 640 screen, once it has been moved. */
const home = new WeakMap<object, number>();

function bandOf(o: Item, y: number): Band | null {
  if (o.commandBuffer) {
    const b = drawnBand(o.commandBuffer);
    const s = o.scaleY ?? 1;
    return b && { y0: y + b.y0 * s, y1: y + b.y1 * s };
  }
  if (!o.getBounds) return null;
  const b = o.getBounds();
  // (a baked shape has an empty margin round it, see bakedShape)
  if (o.type === 'RenderTexture') return { y0: b.y - o.y + y + 4, y1: b.y - o.y + y + b.height - 4 };
  const top = b.y - o.y + y;
  // a portrait shows only a part of its picture
  if (o.isCropped && o._crop) return { y0: top + o._crop.y * (o.scaleY ?? 1), y1: top + (o._crop.y + o._crop.height) * (o.scaleY ?? 1) };
  return { y0: top, y1: top + b.height };
}

const TALL = 420;
/** Where things stand after the last `spread` of a scene: turns a height of the 640 screen into one of this phone. */
const maps = new WeakMap<object, (y: number) => number>();
export const spreadAt = (scene: Phaser.Scene, y: number): number => maps.get(scene)?.(y) ?? y;

/**
 * Call when a menu has been drawn (again). On a 640 screen it does nothing. `from`: what stands above this line stays (a screen without a title bar).
 * `whole`: parts that must not be pulled apart (columns side by side).
 */
export function spread(scene: Phaser.Scene, from?: number, whole: readonly Band[] = []): void {
  const real = menuFrame(scene);
  const f = from === undefined ? real : { ...real, head: 58 };
  maps.delete(scene);
  if (f.h <= 640) return;
  const items: Array<{ o: Item; y: number; b: Band }> = [];
  for (const o of scene.children.list as Item[]) {
    if (pinned.has(o) || o.depth < 0 || typeof o.y !== 'number') continue;
    const y = home.get(o) ?? o.y;
    const b = bandOf(o, y);
    if (!b || b.y1 - b.y0 > TALL || (from !== undefined && b.y0 < from)) continue;
    items.push({ o, y, b });
  }
  // (a zone may be larger than what it belongs to: only what is seen makes the rows)
  const seen = items.filter((i) => i.o.type !== 'Zone');
  const rows = rowsOf([...seen.map((i) => ({ y0: i.b.y0, y1: Math.min(640, i.b.y1) })), ...whole]);
  const shifts = shiftsOf(rows, f);
  const at = (y: number): number => {
    let k = 0;
    while (k < rows.length - 1 && y > (rows[k].y1 + rows[k + 1].y0) / 2) k++;
    return y + (shifts[k] ?? 0);
  };
  for (const i of items) {
    const mid = (Math.max(i.b.y0, 0) + Math.min(i.b.y1, 640)) / 2;
    home.set(i.o, i.y);
    i.o.y = i.y + at(mid) - mid;
  }
  maps.set(scene, at);
}
