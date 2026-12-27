import { nearWallFade, NEAR_WALL_OVER_PLAYER } from './view';
import { describe, expect, it } from 'vitest';
import { ARENA_MARGIN, campPanel, campView, dockGrid, dockHeight, matchHeight, matchLayout, matchView, panFor, servePanFor } from './view';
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

  it.each([640, 700, 780, 800])('at %i every menu size fits: the court stands still, clear of the scoreboard and of the usual dock', (h) => {
    const l = matchLayout(h);
    const v = matchView(h);
    setCameraView(v);
    for (let n = 1; n <= 12; n++) {
      const g = dockGrid(n);
      expect(g.h).toBeGreaterThanOrEqual(38);
      const top = l.bottom - dockHeight(g.rows, g.h, 26 + 42);
      expect(project(0, 0).y).toBeGreaterThanOrEqual(l.hudBottom + 60);
      // the net is always in sight over the dock
      expect(project(0, 10).y).toBeLessThan(top);
      // up to two rows of buttons leave the whole court free, three rows cover its last metre at most
      if (g.rows <= 2) expect(project(0, 19.4).y).toBeLessThan(top);
      if (g.rows === 3) expect(project(0, 17.6).y).toBeLessThan(top);
    }
    // a tall phone's safe area moves the scoreboard, and the court with it
    expect(matchView(h, matchLayout(h, 60)).y0).toBeGreaterThan(v.y0);
  });

  it('brings a player at the side glass well inside the screen and never shows the end of the picture', () => {
    setCameraView(matchView(780));
    for (const x of [-4.6, 4.6]) {
      const p = project(x, 18).x;
      const pan = panFor(p);
      expect(Math.abs(p - pan - 180)).toBeLessThan(126);
      expect(Math.abs(pan)).toBeLessThanOrEqual(ARENA_MARGIN);
      // the side glass itself is on the screen
      expect(Math.abs(project(Math.sign(x) * 5, 18).x - pan - 180)).toBeLessThan(180);
    }
    expect(panFor(180)).toBe(0);
  });

  it('waits for a serve on the side it comes from', () => {
    setCameraView(matchView(780));
    for (const x of [-2.5, 2.5]) {
      const p = project(x, 17.5).x;
      const pan = servePanFor(p);
      expect(Math.sign(pan)).toBe(Math.sign(x));
      expect(Math.abs(p - pan - 180)).toBeLessThan(60);
      // the receiver on the other side of the net stays in the picture
      expect(Math.abs(project(-x * 1.4, 2).x - pan - 180)).toBeLessThan(150);
    }
  });

  it('shows the camp court and its players as big as in the match', () => {
    for (const h of [640, 700, 780, 800]) for (const z of [2, 10, 13, 17, 19.6]) {
      setCameraView(matchView(h));
      const match = project(0, z).scale;
      setCameraView(campView(h));
      expect(project(0, z).scale).toBeCloseTo(match);
    }
  });

  it('keeps the camp court over its panel', () => {
    for (const h of [640, 700, 780, 800]) {
      setCameraView(campView(h));
      expect(project(0, 20).y).toBeLessThan(campPanel(h));
      expect(campPanel(h, 40)).toBeLessThan(campPanel(h));
      // where the hero plays is on the screen even before the camera follows the ball
      expect(project(3.4, 18.4).x).toBeLessThanOrEqual(360);
    }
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

describe('near back wall', () => {
  const player = { x: 100, half: 20, top: 500, bottom: 600 };
  it('is faint in front of a player and whole away from him', () => {
    expect(nearWallFade(100, 520, 570, [player])).toBeCloseTo(NEAR_WALL_OVER_PLAYER);
    expect(nearWallFade(200, 520, 570, [player])).toBe(1);
    expect(nearWallFade(100, 610, 700, [player])).toBe(1);
  });
  it('fades without a step', () => {
    for (let x = 60; x < 140; x++) expect(Math.abs(nearWallFade(x + 1, 520, 570, [player]) - nearWallFade(x, 520, 570, [player]))).toBeLessThan(0.1);
  });
});
