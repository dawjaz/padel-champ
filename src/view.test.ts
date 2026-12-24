import { describe, expect, it } from 'vitest';
import { ARENA_MARGIN, CAMP_PANEL, campView, courtShift, dockGrid, dockHeight, matchHeight, matchLayout, matchView, panFor } from './view';
import { project, setCameraView } from './art/camera';
import { COURT_THEMES } from './art/hd/courtThemes';

describe('match view', () => {
  it('fills tall phones and keeps 640 on 9:16 and wider screens', () => {
    expect(matchHeight(360, 640)).toBe(640);
    expect(matchHeight(412, 915)).toBe(800);
    expect(matchHeight(390, 844)).toBe(780);
    expect(matchHeight(768, 1024)).toBe(640);
    expect(matchHeight(0, 0)).toBe(640);
  });

  it.each([640, 700, 780, 800])('at %i every menu size fits: the dock clears the scoreboard, the far players stay under it', (h) => {
    const l = matchLayout(h);
    const v = matchView(h);
    setCameraView(v);
    for (let n = 1; n <= 12; n++) {
      const g = dockGrid(n);
      expect(g.h).toBeGreaterThanOrEqual(38);
      const top = l.bottom - dockHeight(g.rows, g.h, 26 + 42);
      const shift = courtShift(v, l, top);
      expect(project(0, 0).y - shift).toBeGreaterThanOrEqual(l.hudBottom + 60);
      // the net is always in sight over the dock
      expect(project(0, 10).y - shift).toBeLessThan(top);
    }
    expect(l.bannerSub + 13).toBeLessThan(project(0, 1, 2.05).y + 8);
  });

  it('brings a player at the side glass well inside the screen and never shows the end of the picture', () => {
    setCameraView(matchView(780));
    for (const x of [-4.6, 4.6]) {
      const p = project(x, 18).x;
      const pan = panFor(p);
      expect(Math.abs(p - pan - 180)).toBeLessThan(115);
      expect(Math.abs(pan)).toBeLessThanOrEqual(ARENA_MARGIN);
      // the side glass itself is on the screen
      expect(Math.abs(project(Math.sign(x) * 5, 18).x - pan - 180)).toBeLessThan(180);
    }
    expect(panFor(180)).toBe(0);
  });

  it('keeps the camp court over its panel', () => {
    setCameraView(campView());
    expect(project(0, 20).y).toBeLessThan(CAMP_PANEL);
    expect(project(5, 20).x).toBeLessThanOrEqual(360);
  });
});

describe('court colours', () => {
  const lum = (hex: string): number => {
    const c = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
    return c[0] * 0.2126 + c[1] * 0.7152 + c[2] * 0.0722;
  };
  it.each(Object.values(COURT_THEMES))('the ball stands out on $id, and the court from its surroundings', (t) => {
    const ball = lum('#e9ff3d');
    for (const c of [t.top, t.bottom]) expect((ball + 0.05) / (lum(c) + 0.05)).toBeGreaterThan(3.5);
    expect(lum(t.bottom)).toBeGreaterThan(lum(t.groundTop) * 2);
  });
});
