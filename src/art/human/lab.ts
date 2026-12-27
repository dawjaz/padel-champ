import { drawOps } from '../toon/ops';
import { lookOf } from '../toon/character';
import { along, solve, type Pose } from './skeleton';
import { drawHuman, type Mood } from './draw';
import * as C from './clips';
import { lookInto, runPose } from '../running';
import { toPose } from './spec';
import { POSES } from '../toon/character';
import players from '../../data/players.json';
// Contact sheets of the skeleton's poses (dev only: proto/human_lab.html).
Object.assign(window, { sheet(list: Array<{ clip?: string; t?: number; pose?: string; yaw?: number; mood?: Mood; who?: number; turn?: number; up?: number; spec?: string; run?: number }>, cols = 8, W = 230, H = 300, k = 0.76) {
  const c = document.createElement('canvas'); c.width = cols * W; c.height = Math.ceil(list.length / cols) * H; const g = c.getContext('2d')!; g.fillStyle = '#4c8f9c'; g.fillRect(0, 0, c.width, c.height);
  list.forEach((e, i) => {
    const cl = e.clip ? (C.CLIPS as any)[e.clip] : null; // eslint-disable-line
    const p0: Pose = cl ? along(cl.keys, e.t!) : e.run !== undefined ? toPose(runPose(e.yaw ?? 0, e.yaw ?? 0, e.run)) : e.spec ? toPose((POSES as any)[e.spec]) : (C as any)[e.pose!]; // eslint-disable-line
    const p = e.turn !== undefined ? lookInto(p0, e.turn, e.up ?? 0, 1, true) : p0; let jump = 0; // eslint-disable-line
    for (const [a, d, h] of cl?.hops ?? []) { const u = (e.t! - a) / d; if (u > 0 && u < 1) jump = 4 * u * (1 - u) * h; }
    let mood: Mood = e.mood ?? 'smile'; for (const [a, m] of cl?.moods ?? []) if (e.t! >= a) mood = m;
    const L = e.who !== undefined ? lookOf((players as any).cpu[e.who].appearance) : lookOf(players.you[0].appearance as any); // eslint-disable-line
    g.save(); g.translate((i % cols) * W + W / 2 - 100 * k, Math.floor(i / cols) * H + H - 344 * k + 6); g.scale(k, k);
    drawOps(g, drawHuman(L, solve(p, { jump, female: L.female }), { yaw: e.yaw ?? 0, mood, shadow: true })); g.restore();
  });
  return c.toDataURL('image/jpeg', 0.93);
}, ready: true });
