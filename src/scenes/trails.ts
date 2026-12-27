// The ball's trail in four looks, and what is left where the ball lands. Everything is painted into one Graphics, so a trail costs one object.
import type Phaser from 'phaser';
import { drawRibbon } from './courtFx';
import type { TrailId } from '../career/wardrobe';

/** The sparks of a perfect hit take the colours of the trail. */
export const SPARKS: Record<TrailId, [number, number]> = { classic: [0xffe066, 0xffffff], fire: [0xff7a1e, 0xffd84a], ice: [0x9fe4ff, 0xffffff], neon: [0xff3d9a, 0x2bd4ff] };

export interface TrailPt { x: number; y: number; d: number }
interface Bit { x: number; y: number; vx: number; vy: number; r: number; life: number; max: number; c: number; spin: number; kind: 'dot' | 'shard' | 'bar' }

export class TrailPainter {
  private bits: Bit[] = [];
  private seed = 1;
  constructor(public id: TrailId) {}
  private rnd(): number { this.seed = (this.seed * 16807) % 2147483647; return this.seed / 2147483647; }
  clear(): void { this.bits = []; }

  /** Call every frame; `grow` adds new sparks (the ball is flying). */
  draw(g: Phaser.GameObjects.Graphics, t: readonly TrailPt[], dt: number, grow: boolean): void {
    const head = t[t.length - 1];
    if (this.id === 'classic') { drawRibbon(g, t); return; }
    g.clear();
    const n = t.length;
    const line = (w: number, c: number, a: number, ox = 0, oy = 0, pow = 1.6): void => {
      for (let i = 1; i < n; i++) {
        const p = t[i - 1], q = t[i];
        if (Math.hypot(p.x - q.x, p.y - q.y) > 150) continue;
        const u = i / n;
        g.lineStyle(Math.max(0.5, q.d * w * (0.15 + 0.85 * u)), c, a * u ** pow).lineBetween(p.x + ox, p.y + oy, q.x + ox, q.y + oy);
      }
    };
    if (this.id === 'fire') { line(2.3, 0xc81e00, 0.5, 0, 0, 1.1); line(1.5, 0xff6a00, 0.7, 0, 0, 1.2); line(0.75, 0xffd84a, 0.95, 0, 0, 1.5); }
    if (this.id === 'ice') { line(2.1, 0x1b6fd6, 0.55, 0, 0, 1.1); line(1.2, 0x7fd8ff, 0.75, 0, 0, 1.2); line(0.28, 0xffffff, 0.95, 0, 0, 1.2); }
    if (this.id === 'neon' && head) { const o = head.d * 0.42; line(0.6, 0xff3d9a, 0.95, -o, -o * 0.5, 1.1); line(0.6, 0x2bd4ff, 0.95, o, o * 0.5, 1.1); line(2.3, 0x7a3dff, 0.4); }
    if (grow && head && n > 2) {
      const prev = t[n - 2], vx = head.x - prev.x, vy = head.y - prev.y, k = Math.min(3, Math.hypot(vx, vy) / 5);
      for (let i = 0; i < k; i++) {
        const u = this.rnd(), s = head.d;
        const x = prev.x + vx * u + (this.rnd() - 0.5) * s * 0.7, y = prev.y + vy * u + (this.rnd() - 0.5) * s * 0.7;
        if (this.id === 'fire') this.bits.push({ x, y, vx: (this.rnd() - 0.5) * 26 - vx * 1.5, vy: -18 - this.rnd() * 46, r: s * (0.16 + 0.2 * this.rnd()), life: 0, max: 0.35 + 0.4 * this.rnd(), c: this.rnd() < 0.5 ? 0xffb52e : 0xff5a14, spin: 0, kind: 'dot' });
        else if (this.id === 'ice') this.bits.push({ x, y, vx: (this.rnd() - 0.5) * 24, vy: 10 + this.rnd() * 34, r: s * (0.14 + 0.18 * this.rnd()), life: 0, max: 0.4 + 0.45 * this.rnd(), c: this.rnd() < 0.5 ? 0xffffff : 0x9fe4ff, spin: this.rnd() * 6, kind: 'shard' });
        else if (this.rnd() < 0.5) this.bits.push({ x, y, vx: 0, vy: 0, r: s * (0.5 + 0.7 * this.rnd()), life: 0, max: 0.16 + 0.16 * this.rnd(), c: this.rnd() < 0.5 ? 0xff3d9a : 0x2bd4ff, spin: 0, kind: 'bar' });
      }
    }
    if (this.bits.length > 90) this.bits.splice(0, this.bits.length - 90);
    this.bits = this.bits.filter((b) => (b.life += dt) < b.max);
    for (const b of this.bits) {
      const a = 1 - b.life / b.max;
      b.x += b.vx * dt; b.y += b.vy * dt;
      g.fillStyle(b.c, a);
      if (b.kind === 'dot') g.fillCircle(b.x, b.y, b.r * a);
      else if (b.kind === 'bar') g.fillRect(b.x - b.r, b.y, b.r * 2, 1.4);
      else { const s = b.r, q = b.spin + b.life * 4, cx = Math.cos(q) * s, cy = Math.sin(q) * s; g.fillTriangle(b.x + cx, b.y + cy, b.x - cy * 0.45, b.y + cx * 0.45, b.x - cx, b.y - cy); }
    }
  }

  /** The landing: a burst in the trail's colours and a mark that stays on the court for a moment. */
  land(scene: Phaser.Scene, p: { x: number; y: number; scale: number }): void {
    if (this.id === 'classic') return;
    const pal = this.id === 'fire' ? [0xff6a00, 0xffd84a, 0x3a0d00] : this.id === 'ice' ? [0x7fd8ff, 0xffffff, 0xd9f4ff] : [0xff3d9a, 0x2bd4ff, 0x7a3dff];
    const s = Math.max(10, p.scale);
    const mark = scene.add.graphics().setDepth(2).setPosition(p.x, p.y);
    if (this.id === 'ice') {
      mark.lineStyle(1.6, pal[1], 0.9);
      for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2, x = Math.cos(a) * s * 0.62, y = Math.sin(a) * s * 0.25; mark.lineBetween(0, 0, x, y); for (const k of [0.55, 0.8]) for (const d of [-0.6, 0.6]) mark.lineBetween(x * k, y * k, x * k + Math.cos(a + d) * s * 0.16, y * k + Math.sin(a + d) * s * 0.065); }
    } else if (this.id === 'fire') { mark.fillStyle(pal[2], 0.55).fillEllipse(0, 0, s * 0.95, s * 0.36); mark.lineStyle(2, pal[0], 0.9).strokeEllipse(0, 0, s * 0.95, s * 0.36); }
    else { mark.lineStyle(2.2, pal[0], 0.95).strokeEllipse(-2, -1, s * 0.9, s * 0.34); mark.lineStyle(2.2, pal[1], 0.95).strokeEllipse(2, 1, s * 0.9, s * 0.34); }
    scene.tweens.add({ targets: mark, alpha: 0, delay: 650, duration: 900, onComplete: () => mark.destroy() });
    for (let i = 0; i < 2; i++) {
      const ring = scene.add.ellipse(p.x, p.y, s * 0.5, s * 0.2).setStrokeStyle(2.5, pal[i], 1).setDepth(7988);
      scene.tweens.add({ targets: ring, scaleX: 4 + i, scaleY: 4 + i, alpha: 0, delay: i * 60, duration: 420, ease: 'Quad.easeOut', onComplete: () => ring.destroy() });
    }
    for (let i = 0; i < 10; i++) {
      const a = Math.PI + ((i + 0.5) / 10) * Math.PI, l = s * (0.7 + 0.6 * this.rnd());
      const b = scene.add.rectangle(p.x, p.y, 7, 2.4, pal[i % 2], 1).setRotation(a).setDepth(7991);
      scene.tweens.add({ targets: b, x: p.x + Math.cos(a) * l, y: p.y + Math.sin(a) * l * 0.75, alpha: 0, scaleX: 0.3, duration: 380, ease: 'Quad.easeOut', onComplete: () => b.destroy() });
    }
  }
}
