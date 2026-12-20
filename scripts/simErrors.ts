// Where do the lost balls end (errors): the share of each error kind and the height at which the ball meets the wall, the apex of its flight.
// Run: npx vite-node scripts/simErrors.ts [matches]
import playersData from '../src/data/players.json';
import { landingX } from '../src/game/court';
import { seededRng } from '../src/game/rng';
import type { Step, Teams } from '../src/game/point';
import type { PlayerDef, SideIndex } from '../src/game/types';
import { buildFlight } from '../src/art/ballPath';
import { playMatch, type Tally } from './simCore';

const YOU = playersData.you as unknown as PlayerDef[];
const CPU = playersData.cpu as unknown as PlayerDef[];
const n = Number(process.argv[2] ?? 200);
const teams: Teams = [YOU, CPU];
const rng = seededRng(5);
const rows: Array<{ kind: string; shot: string; end: number; apex: number }> = [];
let errors = 0;
for (let i = 0; i < n; i++) {
  const tally: Record<string, Tally> = {};
  for (const p of teams.flat()) tally[p.id] = { hits: 0, spent: 0, tiredHits: 0, points: 0 };
  playMatch(teams, rng, tally, (i % 2) as SideIndex, {
    onStep: (s: Step) => {
      if (s.kind === 'serve' || s.outcome !== 'error') return;
      errors++;
      const kind = s.errorKind ?? 'net';
      const landX = s.landX ?? landingX(s.direction, s.defenderIdx);
      const f = buildFlight({ from: { x: (rng() - 0.5) * 6, z: s.side === 0 ? 17.5 : 2.5 }, startH: 1.5, hitterSide: s.side, shot: s.shot, landX, outcome: 'error', errorKind: s.errorKind, seed: Math.floor(rng() * 1e9) });
      const end = f.path[f.path.length - 1];
      rows.push({ kind, shot: s.shot.id, end: kind === 'net' ? 0.55 : end.h, apex: Math.max(...f.path.map((q) => q.h)) });
    },
  });
}
const pct = (a: number, b: number): string => ((100 * a) / Math.max(1, b)).toFixed(1).padStart(5) + '%';
console.log(`${errors} errors`);
const kinds = [...new Set(rows.map((r) => r.kind))];
for (const k of kinds) {
  const r = rows.filter((x) => x.kind === k);
  console.log(`${k.padEnd(10)} share ${pct(r.length, rows.length)}  wall height >2.5 m ${pct(r.filter((x) => x.end > 2.5).length, r.length)}  >1.5 m ${pct(r.filter((x) => x.end > 1.5).length, r.length)}  apex >4 m ${pct(r.filter((x) => x.apex > 4).length, r.length)}`);
}
const wall = rows.filter((r) => r.kind !== 'net');
console.log(`ALL wall errors: ${pct(wall.length, rows.length)} of errors; height >2.5 m ${pct(wall.filter((x) => x.end > 2.5).length, wall.length)}; apex >4 m ${pct(wall.filter((x) => x.apex > 4).length, wall.length)}; apex >5 m ${pct(wall.filter((x) => x.apex > 5).length, wall.length)}`);
const byShot: Record<string, number[]> = {};
for (const r of wall) (byShot[r.shot] ??= []).push(r.apex);
for (const [id, v] of Object.entries(byShot).sort((a, b) => b[1].length - a[1].length).slice(0, 8)) console.log(`  ${id.padEnd(14)} n=${String(v.length).padStart(4)} mean apex ${(v.reduce((a, b) => a + b, 0) / v.length).toFixed(1)} m`);
