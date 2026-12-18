// How the rulo plays out (CPU-vs-CPU matches). Run: npx vite-node scripts/simRulo.ts [matches]
// Prints the share of rulos that win the point, end in an error, or are played on, and how the defender's reply to a played-on rulo
// ends (compared with the reply to any other ball).
import playersData from '../src/data/players.json';
import { gutsFor, STAT_KEYS } from '../src/game/attributes';
import { seededRng } from '../src/game/rng';
import type { Step, Teams } from '../src/game/point';
import type { PlayerDef, SideIndex, StatKey } from '../src/game/types';
import { playMatch, type Tally } from './simCore';

const YOU = playersData.you as unknown as PlayerDef[];
const CPU = playersData.cpu as unknown as PlayerDef[];
const n = Number(process.argv[2] ?? 300);
const mk = (id: string, v: number): PlayerDef => {
  const stats = Object.fromEntries(STAT_KEYS.map((k) => [k, v])) as Record<StatKey, number>;
  return { ...YOU[0], id, name: id, stats, maxGuts: gutsFor(v) };
};
const sets: Array<[string, Teams]> = [
  ['default teams', [YOU, CPU]],
  ['even 4 v 4', [[mk('a0', 4), mk('a1', 4)], [mk('b0', 4), mk('b1', 4)]]],
  ['even 7 v 7', [[mk('a0', 7), mk('a1', 7)], [mk('b0', 7), mk('b1', 7)]]],
];
for (const [label, teams] of sets) {
  const rng = seededRng(77);
  let uses = 0, win = 0, err = 0, cont = 0, replyN = 0, replyErr = 0, replyWin = 0, otherN = 0, otherErr = 0, otherWin = 0, points = 0;
  for (let i = 0; i < n; i++) {
    const tally: Record<string, Tally> = {};
    for (const p of teams.flat()) tally[p.id] = { hits: 0, spent: 0, tiredHits: 0, points: 0 };
    let prevRulo = false;
    playMatch(teams, rng, tally, (i % 2) as SideIndex, {
      onStep: (s: Step) => {
        if (s.kind === 'serve') { prevRulo = false; return; }
        if (prevRulo) { replyN++; if (s.outcome === 'error') replyErr++; if (s.outcome === 'winner') replyWin++; }
        else { otherN++; if (s.outcome === 'error') otherErr++; if (s.outcome === 'winner') otherWin++; }
        if (s.shot.id === 'rulo') {
          uses++;
          if (s.outcome === 'winner') win++; else if (s.outcome === 'error') err++; else cont++;
        }
        prevRulo = s.shot.id === 'rulo' && s.outcome === 'continue';
        if (s.pointWinner !== null) points++;
      },
    });
  }
  const pc = (a: number, b: number): string => (b ? ((100 * a) / b).toFixed(1) + '%' : '-');
  console.log(`== ${label}: ${points} points, rulo ${uses} uses: winner ${pc(win, uses)}, error ${pc(err, uses)}, played on ${pc(cont, uses)}`);
  console.log(`   reply to a played-on rulo: error ${pc(replyErr, replyN)}, winner ${pc(replyWin, replyN)} (n=${replyN}); any other ball: error ${pc(otherErr, otherN)}, winner ${pc(otherWin, otherN)}`);
}
