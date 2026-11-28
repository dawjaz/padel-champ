// Small drawn pictures for the menu screens: ball tube (packs), medals (daily login), stars (camp rating),
// ball arrows (paging) and the icons of the court tiles. All Phaser Graphics, no assets. Pure drawing code.
// Shapes are drawn around the local point given (most take a centre and a size).

import type Phaser from 'phaser';

const NAVY = 0x0b2a5b;
const GOLD = 0xffc21f;
const GOLD_DARK = 0xb47a00;
const BALL = 0xd6e63a;
const BALL_DARK = 0x8a9a12;

/** A padel/tennis ball: yellow-green disc with two white seams. */
export function drawBall(g: Phaser.GameObjects.Graphics, x: number, y: number, r: number): void {
  g.fillStyle(BALL, 1);
  g.fillCircle(x, y, r);
  g.lineStyle(Math.max(1, r * 0.1), BALL_DARK, 1);
  g.strokeCircle(x, y, r);
  g.lineStyle(Math.max(1.2, r * 0.18), 0xffffff, 1);
  for (const s of [-1, 1]) {
    g.beginPath();
    g.arc(x + s * r * 1.3, y, r, s < 0 ? -0.7 : Math.PI - 0.7, s < 0 ? 0.7 : Math.PI + 0.7, false);
    g.strokePath();
  }
}

/** A tube of balls standing upright, `h` tall (about h/2 wide), centred on (0, 0). `lid` tints the caps (rarity of the pack). */
export function drawBallTube(g: Phaser.GameObjects.Graphics, h: number, lid: number = GOLD, shadow = true): void {
  const w = h * 0.5;
  const left = -w / 2;
  const top = -h / 2;
  if (shadow) {
    g.fillStyle(0x000000, 0.14);
    g.fillEllipse(0, h / 2 + h * 0.03, w * 1.15, h * 0.07);
  }
  g.fillStyle(0x1b3a8f, 1);
  g.fillRoundedRect(left, top + h * 0.1, w, h * 0.8, w * 0.1);
  g.fillStyle(0x2a56c8, 0.7);
  g.fillRoundedRect(left, top + h * 0.1, w * 0.24, h * 0.8, w * 0.1);
  g.fillStyle(0xffffff, 1);
  g.fillRect(left, top + h * 0.38, w, h * 0.22);
  drawBall(g, 0, top + h * 0.49, w * 0.18);
  g.fillStyle(lid, 1);
  g.fillRoundedRect(left - w * 0.06, top + h * 0.02, w * 1.12, h * 0.11, w * 0.08);
  g.fillRoundedRect(left - w * 0.03, top + h * 0.88, w * 1.06, h * 0.09, w * 0.06);
  g.lineStyle(Math.max(1, w * 0.045), lid, 1);
  g.strokeEllipse(0, top - h * 0.005, w * 0.34, h * 0.06);
  g.lineStyle(1.5, NAVY, 0.9);
  g.strokeRoundedRect(left, top + h * 0.1, w, h * 0.8, w * 0.1);
}

/** A four-point sparkle. */
export function drawSparkle(g: Phaser.GameObjects.Graphics, x: number, y: number, r: number, color: number = 0xffd35c): void {
  g.fillStyle(color, 1);
  g.fillPoints([
    { x, y: y - r }, { x: x + r * 0.26, y: y - r * 0.26 }, { x: x + r, y }, { x: x + r * 0.26, y: y + r * 0.26 },
    { x, y: y + r }, { x: x - r * 0.26, y: y + r * 0.26 }, { x: x - r, y }, { x: x - r * 0.26, y: y - r * 0.26 },
  ], true);
}

function starPoints(cx: number, cy: number, r: number): Array<{ x: number; y: number }> {
  const pts: Array<{ x: number; y: number }> = [];
  for (let i = 0; i < 10; i++) {
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    const rr = i % 2 === 0 ? r : r * 0.42;
    pts.push({ x: cx + Math.cos(a) * rr, y: cy + 0.06 * r + Math.sin(a) * rr });
  }
  return pts;
}

/** One five-point star: gold when `on`, a faint outline otherwise. */
export function drawStar(g: Phaser.GameObjects.Graphics, cx: number, cy: number, r: number, on: boolean): void {
  const pts = starPoints(cx, cy, r);
  if (on) {
    g.fillStyle(GOLD, 1);
    g.fillPoints(pts, true);
    g.lineStyle(Math.max(1.2, r * 0.12), GOLD_DARK, 1);
    g.strokePoints(pts, true);
    g.fillStyle(0xffffff, 0.55);
    g.fillCircle(cx - r * 0.28, cy - r * 0.22, r * 0.12);
  } else {
    g.fillStyle(NAVY, 0.12);
    g.fillPoints(pts, true);
    g.lineStyle(Math.max(1.2, r * 0.1), 0x8d9bb0, 1);
    g.strokePoints(pts, true);
  }
}

/** `of` stars in a row centred on (cx, cy), the first `n` lit. `r` is the radius of one star. */
export function drawStarRow(g: Phaser.GameObjects.Graphics, cx: number, cy: number, n: number, of: number, r: number, gap = r * 0.3): void {
  const step = r * 2 + gap;
  const x0 = cx - ((of - 1) * step) / 2;
  for (let i = 0; i < of; i++) drawStar(g, x0 + i * step, cy, r, i < n);
}

export type MedalState = 'done' | 'today' | 'future' | 'pack';

/** A medal of the daily-login path centred on (cx, cy). The amount of coins is written over it by the scene. */
export function drawMedal(g: Phaser.GameObjects.Graphics, cx: number, cy: number, r: number, state: MedalState): void {
  if (state === 'done') {
    g.fillStyle(0x0e8f5c, 1);
    g.fillCircle(cx, cy, r);
    g.lineStyle(2.5, 0x0a6b45, 1);
    g.strokeCircle(cx, cy, r);
    drawBall(g, cx, cy, r * 0.52);
    g.lineStyle(Math.max(2, r * 0.17), 0x0a6b45, 1);
    g.beginPath();
    g.moveTo(cx - r * 0.24, cy);
    g.lineTo(cx - r * 0.04, cy + r * 0.22);
    g.lineTo(cx + r * 0.3, cy - r * 0.24);
    g.strokePath();
  } else if (state === 'today') {
    g.lineStyle(2.5, GOLD, 1);
    for (let k = 0; k < 14; k++) {
      const a = (k / 14) * Math.PI * 2;
      g.beginPath();
      g.arc(cx, cy, r * 1.22, a, a + 0.25, false);
      g.strokePath();
    }
    g.fillStyle(GOLD, 1);
    g.fillCircle(cx, cy, r);
    g.lineStyle(3, GOLD_DARK, 1);
    g.strokeCircle(cx, cy, r);
    g.fillStyle(0xfff3d6, 1);
    g.fillCircle(cx, cy, r * 0.64);
  } else if (state === 'future') {
    g.fillStyle(0xffffff, 1);
    g.fillCircle(cx, cy, r);
    g.lineStyle(2.5, 0x8d9bb0, 1);
    g.strokeCircle(cx, cy, r);
    g.fillStyle(GOLD, 0.45);
    g.fillCircle(cx, cy, r * 0.5);
  } else {
    g.fillStyle(0x6a2fc0, 1);
    g.fillCircle(cx, cy, r);
    g.lineStyle(2.5, 0x4b1f8f, 1);
    g.strokeCircle(cx, cy, r);
    g.fillStyle(0xffffff, 1);
    g.fillRoundedRect(cx - r * 0.33, cy - r * 0.5, r * 0.66, r, 2);
    g.fillStyle(GOLD, 1);
    g.fillCircle(cx, cy, r * 0.17);
  }
}

/** A ball with a chevron, the paging arrow. Centred on (0, 0) of the graphics object. */
export function drawBallArrow(g: Phaser.GameObjects.Graphics, dir: 'left' | 'right', r: number): void {
  drawBall(g, 0, 0, r);
  const s = dir === 'left' ? -1 : 1;
  g.lineStyle(Math.max(2.5, r * 0.24), NAVY, 1);
  g.beginPath();
  g.moveTo(-s * r * 0.2, -r * 0.42);
  g.lineTo(s * r * 0.24, 0);
  g.lineTo(-s * r * 0.2, r * 0.42);
  g.strokePath();
}

export type TileIcon = 'racket' | 'trophy' | 'cog';

/** The icon of a court tile, `s` px for the full height, centred on (cx, cy). */
export function drawTileIcon(g: Phaser.GameObjects.Graphics, kind: TileIcon, cx: number, cy: number, s: number, color: number, ball = BALL, hole = 0x1e6bff): void {
  const u = s / 30;
  const rot = (x: number, y: number, a: number): { x: number; y: number } => ({ x: cx + (x * Math.cos(a) - y * Math.sin(a)) * u, y: cy + (x * Math.sin(a) + y * Math.cos(a)) * u });
  if (kind === 'racket') {
    const a = -0.6;
    const head: Array<{ x: number; y: number }> = [];
    for (let i = 0; i < 28; i++) {
      const t = (i / 28) * Math.PI * 2;
      head.push(rot(Math.cos(t) * 10, -7 + Math.sin(t) * 12.5, a));
    }
    g.lineStyle(Math.max(2, 3 * u), color, 1);
    g.strokePoints(head, true);
    g.fillStyle(color, 1);
    g.fillPoints([rot(-2, 5, a), rot(2, 5, a), rot(2, 17, a), rot(-2, 17, a)], true);
    const b = rot(12, 11, 0);
    g.fillStyle(ball, 1);
    g.fillCircle(b.x, b.y, 5.5 * u);
  } else if (kind === 'trophy') {
    g.lineStyle(Math.max(1.5, 2.4 * u), color, 1);
    g.strokeCircle(cx - 11 * u, cy - 6 * u, 4.5 * u);
    g.strokeCircle(cx + 11 * u, cy - 6 * u, 4.5 * u);
    g.fillStyle(color, 1);
    g.fillPoints([rot(-10, -14, 0), rot(10, -14, 0), rot(10, -5, 0), rot(7.5, 3, 0), rot(0, 8, 0), rot(-7.5, 3, 0), rot(-10, -5, 0)], true);
    g.fillRect(cx - 2.5 * u, cy + 7 * u, 5 * u, 6 * u);
    g.fillRoundedRect(cx - 8 * u, cy + 12.5 * u, 16 * u, 4 * u, 1.5 * u);
    g.fillStyle(0xffffff, 0.45);
    g.fillRect(cx - 6 * u, cy - 11 * u, 2.4 * u, 9 * u);
  } else {
    g.fillStyle(color, 1);
    for (let k = 0; k < 4; k++) {
      const a = (k * Math.PI) / 4;
      g.fillPoints([rot(-2.5, -15, a), rot(2.5, -15, a), rot(2.5, 15, a), rot(-2.5, 15, a)], true);
    }
    g.fillCircle(cx, cy, 10.5 * u);
    g.fillStyle(hole, 1);
    g.fillCircle(cx, cy, 4.6 * u);
  }
}
