// How often the contrapared can be played and is played, and how it ends (CPU-vs-CPU). Run: npx vite-node scripts/simContra.ts [matches]
import playersData from '../src/data/players.json';
import { gutsFor, STAT_KEYS } from '../src/game/attributes';
import { SHOTS } from '../src/game/catalog';
import { seededRng } from '../src/game/rng';
import { unavailableReason, type PointState, type Step, type Teams } from '../src/game/point';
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
const contra = SHOTS.find((s) => s.id === 'contrapared')!;
// EXPERIMENT=1: formations back+mid; =2: also high balls; =3: also balls off the glass (in the script only, to see the availability)
const exp = Number(process.env.EXPERIMENT ?? 0);
if (exp >= 1) contra.requires = { ...contra.requires!, formations: ['back', 'mid'] };
if (exp >= 2) contra.requires = { ...contra.requires!, heights: ['low', 'mid', 'high'] };
if (exp >= 3) contra.requires = { ...contra.requires!, glass: undefined };
if (exp === 4) contra.requires = { ...contra.requires!, formations: ['back', 'mid'], zones: ['back'], heights: ['low', 'mid', 'high'], glass: undefined };
if (exp === 5) contra.requires = { ...contra.requires!, formations: ['back', 'mid'], zones: ['back', 'mid'], heights: ['low', 'mid', 'high'], glass: undefined };
const pc = (a: number, b: number): string => (b ? ((100 * a) / b).toFixed(2) + '%' : '-');
for (const [label, teams] of sets) {
  const rng = seededRng(77);
  let hits = 0, nearWall = 0, playable = 0, used = 0, win = 0, err = 0, replyN = 0, replyErr = 0, replyWin = 0, prevContra = false;
  const why: Record<string, number> = {};
  const cond = { back: 0, height: 0, noGlass: 0, noAir: 0, all3: 0 };
  for (let i = 0; i < n; i++) {
    const tally: Record<string, Tally> = {};
    for (const p of teams.flat()) tally[p.id] = { hits: 0, spent: 0, tiredHits: 0, points: 0 };
    playMatch(teams, rng, tally, (i % 2) as SideIndex, {
      onStep: (s: Step, st: PointState) => {
        if (s.kind === 'serve') { prevContra = false; return; }
        hits++;
        if (prevContra) { replyN++; if (s.outcome === 'error') replyErr++; if (s.outcome === 'winner') replyWin++; }
        prevContra = s.shot.id === 'contrapared' && s.outcome === 'continue';
        if (s.shot.id === 'contrapared') { used++; if (s.outcome === 'winner') win++; if (s.outcome === 'error') err++; }
        if (st.status !== 'rally') return;
        if (st.ball.nearWall) nearWall++;
        if (st.ball.nearWall) {
          const b = st.formation[st.holder] === 'back', h = st.ball.height !== 'high', g = st.ball.glass !== true, a = st.ball.air !== true;
          if (b) cond.back++; if (h) cond.height++; if (g) cond.noGlass++; if (a) cond.noAir++; if (b && h && g && a) cond.all3++;
        }
        const why1 = unavailableReason(contra, st);
        if (why1 === null) playable++;
        else if (st.ball.nearWall) { const k = !(contra.requires!.formations!.includes(st.formation[st.holder])) ? 'formation' : !contra.requires!.heights!.includes(st.ball.height) ? 'height' : st.ball.glass ? 'glass' : st.ball.air ? 'air' : 'other'; why[k] = (why[k] ?? 0) + 1; }
      },
    });
  }
  console.log(`== ${label}: ${hits} hits; the next ball is by the side wall ${pc(nearWall, hits)}; contrapared playable ${pc(playable, hits)}; played ${used} (${pc(used, hits)}): winner ${pc(win, used)}, error ${pc(err, used)}`);
  console.log(`   by the wall: formation back ${pc(cond.back, nearWall)}, not high ${pc(cond.height, nearWall)}, no glass ${pc(cond.noGlass, nearWall)}, not air ${pc(cond.noAir, nearWall)}, all four ${pc(cond.all3, nearWall)}; first failing: ${JSON.stringify(why)}; reply to a played-on contrapared: error ${pc(replyErr, replyN)}, winner ${pc(replyWin, replyN)} (n=${replyN})`);
}
