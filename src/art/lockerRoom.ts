// The locker room behind the wardrobe: steel lockers, the hero's own open bay in warm light, a wet floor. Painted once per screen height.
import { lookItem } from '../career/wardrobe';
import { HD_SCALE, WIDTH } from '../config';
import type { Appearance } from '../game/types';

/** Paints the locker room once (2D canvas, the size of the screen). */
export function paintRoom(g: CanvasRenderingContext2D, h: number, floorY: number): void {
  const W = WIDTH, lg = (x0: number, y0: number, x1: number, y1: number, ...st: Array<[number, string]>): CanvasGradient => { const q = g.createLinearGradient(x0, y0, x1, y1); st.forEach(([o, c]) => q.addColorStop(o, c)); return q; };
  g.fillStyle = lg(0, 0, 0, floorY, [0, '#0a1c27'], [0.5, '#123645'], [1, '#0f2c39']); g.fillRect(0, 0, W, floorY);
  // side lockers: steel doors with slots, a name plate, a soft edge of light
  const door = (x: number, w: number, dark: number): void => {
    const y0 = 104, y1 = floorY - 8;
    g.fillStyle = lg(x, 0, x + w, 0, [0, '#17495a'], [0.5, '#1f6072'], [1, '#143f4e']); g.fillRect(x, y0, w, y1 - y0);
    g.fillStyle = `rgba(4,12,18,${dark})`; g.fillRect(x, y0, w, y1 - y0);
    g.strokeStyle = 'rgba(3,10,15,.85)'; g.lineWidth = 2; g.strokeRect(x + 1, y0 + 1, w - 2, y1 - y0 - 2);
    g.strokeStyle = 'rgba(160,220,232,.16)'; g.lineWidth = 1; g.strokeRect(x + 3.5, y0 + 3.5, w - 7, y1 - y0 - 7);
    for (let i = 0; i < 5; i++) { g.fillStyle = 'rgba(2,9,14,.7)'; g.fillRect(x + w * 0.24, y0 + 22 + i * 7, w * 0.52, 2.4); g.fillStyle = 'rgba(180,225,235,.12)'; g.fillRect(x + w * 0.24, y0 + 24.6 + i * 7, w * 0.52, 0.8); }
    g.fillStyle = '#d7e6ea'; g.fillRect(x + w * 0.24, y0 + 70, w * 0.52, 8); g.fillStyle = '#5c7681'; g.fillRect(x + w * 0.3, y0 + 73, w * 0.4, 2);
    g.fillStyle = '#c4d3d8'; g.fillRect(x + w - 13, y0 + 150, 4, 22);
  };
  door(-22, 56, 0.35); door(34, 50, 0.12); door(276, 50, 0.12); door(326, 56, 0.35);
  // your own bay: open, wood, warm light from the top shelf
  const x0 = 84, x1 = 276, y0 = 92, y1 = floorY - 4;
  g.fillStyle = '#0b1720'; g.fillRect(x0 - 5, y0 - 8, x1 - x0 + 10, y1 - y0 + 10);
  g.fillStyle = lg(0, y0, 0, y1, [0, '#b9773f'], [0.35, '#8a5227'], [1, '#4b2a14']); g.fillRect(x0, y0, x1 - x0, y1 - y0);
  for (let i = 1; i < 8; i++) { const x = x0 + (i * (x1 - x0)) / 8; g.fillStyle = 'rgba(40,18,6,.42)'; g.fillRect(x, y0, 1.3, y1 - y0); g.fillStyle = 'rgba(255,220,170,.10)'; g.fillRect(x + 1.3, y0, 0.9, y1 - y0); }
  let s = 7; const rnd = (): number => (s = (s * 16807) % 2147483647) / 2147483647;
  g.strokeStyle = 'rgba(60,28,8,.20)'; g.lineWidth = 0.8;
  for (let i = 0; i < 46; i++) { const x = x0 + rnd() * (x1 - x0 - 6), y = y0 + rnd() * (y1 - y0 - 50); g.beginPath(); g.moveTo(x, y); g.bezierCurveTo(x + 2, y + 14, x - 1.5, y + 26, x + 1, y + 30 + rnd() * 18); g.stroke(); }
  // name board
  g.fillStyle = '#0c1a24'; g.beginPath(); g.roundRect(x0 + 34, y0 + 7, x1 - x0 - 68, 21, 5); g.fill();
  // shelf with a cup, balls, a cap
  const sy = y0 + 74;
  g.fillStyle = 'rgba(20,8,2,.5)'; g.fillRect(x0, sy + 6, x1 - x0, 12);
  g.fillStyle = lg(0, sy, 0, sy + 7, [0, '#e0a266'], [1, '#8f5a2c']); g.fillRect(x0, sy, x1 - x0, 7);
  g.save(); g.translate(x0 + 30, sy); g.fillStyle = lg(-14, 0, 14, 0, [0, '#a86f12'], [0.35, '#ffe08a'], [0.6, '#f2b631'], [1, '#8d5a0c']);
  g.beginPath(); g.moveTo(-12, -33); g.lineTo(12, -33); g.bezierCurveTo(12, -17, 6, -12, 2.6, -11); g.lineTo(2.6, -6); g.lineTo(9, -6); g.lineTo(9, 0); g.lineTo(-9, 0); g.lineTo(-9, -6); g.lineTo(-2.6, -6); g.lineTo(-2.6, -11); g.bezierCurveTo(-6, -12, -12, -17, -12, -33); g.fill();
  g.strokeStyle = '#f2b631'; g.lineWidth = 2.4; for (const d of [-1, 1]) { g.beginPath(); g.arc(d * 13, -26, 5.4, 0, Math.PI * 2); g.stroke(); } g.restore();
  g.save(); g.translate(x1 - 34, sy); g.fillStyle = lg(-10, 0, 10, 0, [0, '#8f9fa6'], [0.4, '#f4fafb'], [1, '#7d8c93']); g.beginPath(); g.roundRect(-10, -32, 20, 32, 3); g.fill(); g.fillStyle = '#d93f00'; g.fillRect(-10, -24, 20, 13); g.fillStyle = '#20303a'; g.fillRect(-10, -33, 20, 4); g.restore();
  // hangers with the other shirts
  const rail = sy + 20; g.strokeStyle = '#c9d4d8'; g.lineWidth = 2.6; g.beginPath(); g.moveTo(x0 + 4, rail); g.lineTo(x1 - 4, rail); g.stroke();
  const shirt = (x: number, look: Partial<Appearance>, k: number): void => {
    g.save(); g.translate(x, rail); g.scale(k, 1); g.strokeStyle = '#9fb0b6'; g.lineWidth = 1.6; g.beginPath(); g.arc(0, -2, 3, Math.PI, Math.PI * 2.4); g.lineTo(0, 7); g.moveTo(-20, 15); g.lineTo(0, 6); g.lineTo(20, 15); g.stroke();
    const p = new Path2D('M-9 11 L-24 18 L-32 40 L-21 44 L-18 36 L-19 92 L19 92 L18 36 L21 44 L32 40 L24 18 L9 11 C5 16 -5 16 -9 11 Z'); g.fillStyle = look.shirt ?? '#fff'; g.fill(p); g.save(); g.clip(p);
    const pr = look.print; if (pr) { g.fillStyle = pr.a; if (pr.id === 'sun') { g.beginPath(); g.arc(0, 66, 11, Math.PI, 0); g.fill(); g.fillStyle = pr.b; g.fillRect(-34, 70, 68, 5); } else if (pr.id === 'waves') { g.fillRect(-34, 52, 68, 16); g.fillStyle = pr.b; g.fillRect(-34, 68, 68, 30); } else { g.transform(1, -0.4, 0, 1, 0, 0); g.fillRect(-34, 34, 68, 12); g.fillStyle = pr.b; g.fillRect(-34, 52, 68, 12); } }
    g.fillStyle = 'rgba(8,10,20,.22)'; g.fillRect(6, 0, 40, 100); g.restore(); g.strokeStyle = 'rgba(12,20,34,.9)'; g.lineWidth = 1.8; g.stroke(p); g.restore();
  };
  [24, 52, 168].forEach((x, i) => shirt(x0 + x, lookItem('outfit', ['marea', 'solera', 'nocturno'][i]).look!, 0.72));
  // light: the strip over the bay and the pool it makes
  g.globalCompositeOperation = 'screen';
  let r = g.createRadialGradient(180, y0 - 4, 4, 180, y0 + 30, 210); r.addColorStop(0, 'rgba(255,206,140,.62)'); r.addColorStop(0.4, 'rgba(255,170,90,.20)'); r.addColorStop(1, 'rgba(255,160,80,0)'); g.fillStyle = r; g.fillRect(0, 0, W, floorY);
  g.globalCompositeOperation = 'source-over';
  g.fillStyle = '#fff3d8'; g.fillRect(x0 + 6, y0 - 4, x1 - x0 - 12, 3);
  // floor
  g.fillStyle = lg(0, floorY, 0, h, [0, '#1a4c5b'], [0.4, '#0e2c38'], [1, '#071a23']); g.fillRect(0, floorY, W, h - floorY);
  g.fillStyle = 'rgba(3,10,15,.8)'; g.fillRect(0, floorY - 6, W, 6); g.fillStyle = 'rgba(180,230,240,.18)'; g.fillRect(0, floorY, W, 1);
  g.save(); g.beginPath(); g.rect(0, floorY + 1, W, 90); g.clip(); g.globalAlpha = 0.20; g.translate(0, floorY * 2); g.scale(1, -1); g.drawImage(g.canvas, 0, (floorY - 90) * HD_SCALE, W * HD_SCALE, 90 * HD_SCALE, 0, floorY - 90, W, 90); g.restore();
  g.save(); g.translate(180, floorY + 34); g.scale(150, 34); r = g.createRadialGradient(0, 0, 0, 0, 0, 1); r.addColorStop(0, 'rgba(255,214,150,.50)'); r.addColorStop(1, 'rgba(255,190,120,0)'); g.fillStyle = r; g.fillRect(-1, -1, 2, 2); g.restore();
  g.strokeStyle = 'rgba(255,255,255,.16)'; g.lineWidth = 2; g.beginPath(); g.ellipse(180, floorY + 34, 104, 21, 0, 0, Math.PI * 2); g.stroke();
  // dark at the edges
  g.fillStyle = lg(0, 0, 0, 120, [0, 'rgba(4,12,18,.85)'], [1, 'rgba(4,12,18,0)']); g.fillRect(0, 0, W, 120);
  for (const d of [0, 1]) { g.fillStyle = d ? lg(W, 0, W - 80, 0, [0, 'rgba(3,9,14,.75)'], [1, 'rgba(3,9,14,0)']) : lg(0, 0, 80, 0, [0, 'rgba(3,9,14,.75)'], [1, 'rgba(3,9,14,0)']); g.fillRect(d ? W - 80 : 0, 0, 80, h); }
}
