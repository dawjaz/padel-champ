import { describe, expect, it } from 'vitest';
import { drawnBand, rowsOf, shiftsOf } from './layout';
import { frameOf } from './screen';

const none = { top: 0, bottom: 0 };

describe('the frame of a menu', () => {
  it('is the plain 640 screen on a short phone, whatever the notch', () => {
    expect(frameOf(640, { top: 30, bottom: 10 })).toEqual({ h: 640, top: 0, bottom: 640, safeTop: 0, safeBottom: 640, head: 58 });
  });
  it('grows above and below on a tall one and stays clear of the notch and the gesture bar', () => {
    const f = frameOf(780, none);
    expect([f.top, f.bottom]).toEqual([-70, 710]);
    expect(f.safeTop).toBe(-40);
    expect(f.safeBottom).toBe(692);
    expect(frameOf(780, { top: 47, bottom: 30 }).safeTop).toBe(-23);
  });
  it('never gives the content less room than the 640 screen', () => {
    for (let h = 640; h <= 800; h += 2) for (const inset of [none, { top: 45, bottom: 32 }]) {
      const f = frameOf(h, inset);
      expect(f.safeBottom - f.head).toBeGreaterThanOrEqual(582);
      expect(f.safeBottom).toBeLessThanOrEqual(f.bottom);
    }
  });
});

describe('spreading the rows', () => {
  it('a card and everything on it is one row', () => {
    expect(rowsOf([{ y0: 100, y1: 160 }, { y0: 110, y1: 125 }, { y0: 168, y1: 228 }, { y0: 150, y1: 158 }])).toEqual([{ y0: 100, y1: 160 }, { y0: 168, y1: 228 }]);
  });
  it('two cards whose shadows touch stay two rows', () => {
    expect(rowsOf([{ y0: 100, y1: 145 }, { y0: 143, y1: 190 }])).toHaveLength(2);
  });
  it('keeps the order and the gaps, starts under the title bar and ends as far from the bottom as before', () => {
    const f = frameOf(780, none);
    const rows = [{ y0: 66, y1: 158 }, { y0: 168, y1: 192 }, { y0: 200, y1: 520 }, { y0: 594, y1: 634 }];
    const d = shiftsOf(rows, f);
    for (let i = 1; i < d.length; i++) expect(d[i]).toBeGreaterThan(d[i - 1]);
    expect(rows[0].y0 + d[0]).toBeGreaterThan(f.head);
    expect(640 - rows[3].y1).toBe(f.safeBottom - (rows[3].y1 + d[3]));
  });
  it('does not move anything on the 640 screen', () => {
    expect(shiftsOf([{ y0: 70, y1: 200 }, { y0: 300, y1: 600 }], frameOf(640, none))).toEqual([0, 0]);
  });
  it('reads how high a drawing is', () => {
    expect(drawnBand([7, 0xffffff, 1, 3, 10, 20, 30, 40])).toEqual({ y0: 20, y1: 60 });
    expect(drawnBand([1, 0, 50, 100, 16, 0, 6, 0, 0, 2, 8])).toEqual({ y0: 84, y1: 116 });
    expect(drawnBand([1, 5, 10, 12, 4, 10, 40, 9])).toEqual({ y0: 12, y1: 40 });
    expect(drawnBand([])).toBeNull();
  });
});
