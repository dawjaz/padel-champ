// Exploit check: the hero lobs / chiquitas every ball at ONE rival until his guts are gone (owner, 19.12).
// Run: npx vite-node scripts/simExhaust.ts [matches] [stat]
// Env: COVER=below,margin,zone (partner covers a tired mate), WIND=ratio,extra (second wind: extra recovery below that share).
import playersData from '../src/data/players.json';
import { pickHit, pickReceive, pickServe, pickStarReceiver } from '../src/game/ai';
import { gutsFor, gutsRecovery, STAT_KEYS } from '../src/game/attributes';
import { landingX, restPos } from '../src/game/court';
import { recoverGuts } from '../src/game/engine';
import { COVER, playableShots, startPoint, stepHit, stepServe, withSpecial, type PointState, type Teams } from '../src/game/point';
import { shotsOfKind } from '../src/game/catalog';
import { seededRng } from '../src/game/rng';
import { awardPoint, isStarPoint, newScore } from '../src/game/scoring';
import type { Direction, PlayerDef, Rng, SideIndex, StatKey } from '../src/game/types';

const env = (k: string): number[] | undefined => (process.env[k] ? process.env[k]!.split(',').map(Number) : undefined);
const cov = env('COVER');
if (cov) { COVER.below = cov[0]; COVER.margin = cov[1] ?? 0.2; COVER.zone = cov[2] ?? 3; }
const wind = env('WIND');

const YOU = playersData.you as unknown as PlayerDef[];
const mk = (id: string, v: number): PlayerDef => {
  const stats = Object.fromEntries(STAT_KEYS.map((k) => [k, v])) as Record<StatKey, number>;
  return { ...YOU[0], id, name: id, stats, maxGuts: gutsFor(v) };
};
const V = Number(process.argv[3] ?? 5);
const RV = Number(process.argv[4] ?? V);
const teams: Teams = [[mk('h0', V), mk('h1', V)].map(withSpecial), [mk('r0', RV), mk('r1', RV)].map(withSpecial)];
const HERO = 0;
const other = (s: SideIndex): SideIndex => (s === 0 ? 1 : 0);
const CHEAP = ['lob', 'rally_lob', 'chiquita', 'rally_chiquita'];

interface Acc { matches: number; heroWins: number; points: number; heroPts: number; hits: number; longest: number; gamesHero: number; games: number;
  tgtLow: number; tgtZero: number; tgtShare: number; partShare: number; tgtHitShare: number; ptsFirstLow: number; firstLowN: number; winners: number; errors: number; rallyPts: number; cheapShare: number; heroHits: number; tiredPts: number; tiredWin: number; freshPts: number; freshWin: number }

function run(matches: number, mode: 'cpu' | 'exploit' | 'smart', target: number, seed: number): Acc {
  const rng: Rng = seededRng(seed);
  const a: Acc = { matches, heroWins: 0, points: 0, heroPts: 0, hits: 0, longest: 0, gamesHero: 0, games: 0, tgtLow: 0, tgtZero: 0, tgtShare: 0, partShare: 0, tgtHitShare: 0, ptsFirstLow: 0, firstLowN: 0, winners: 0, errors: 0, rallyPts: 0, cheapShare: 0, heroHits: 0, tiredPts: 0, tiredWin: 0, freshPts: 0, freshWin: 0 };
  const tgt = teams[1][target], par = teams[1][1 - target];
  for (let m = 0; m < matches; m++) {
    const guts: Record<string, number> = {};
    for (const p of teams.flat()) guts[p.id] = p.maxGuts;
    let score = newScore(2);
    let server: SideIndex = (m % 2) as SideIndex;
    const serverIdx = [0, 0];
    let pc = 0, firstLow = -1;
    let tgtHits = 0, partHits = 0;
    while (score.winner === null) {
      const played = score.points[0] + score.points[1];
      let choice: number | undefined;
      if (isStarPoint(score)) choice = pickStarReceiver(teams[other(server)], rng);
      let st: PointState = startPoint(guts, server, serverIdx[server], played, choice);
      // guts of the target at the start of the point
      const rt = guts[tgt.id] / tgt.maxGuts;
      a.tgtShare += rt; a.partShare += guts[par.id] / par.maxGuts;
      const wasTired = rt < 0.5;
      if (rt < 0.5) { a.tgtLow++; if (firstLow < 0) firstLow = pc; }
      if (guts[tgt.id] <= 0) a.tgtZero++;
      for (;;) {
        const shot = pickServe(teams, st, rng);
        const receive = pickReceive(teams, st, rng, shot);
        const r = stepServe(teams, st, shot, rng, receive);
        st = r.state;
        if (st.status !== 'serve') break;
      }
      while (st.status === 'rally') {
        const holder = st.holder;
        const opp = teams[other(holder)].map((_p, i) => ({ ...restPos(other(holder), i, st.formation[other(holder)]) }));
        let shot, direction: Direction, prefer;
        const tired = guts[tgt.id] / tgt.maxGuts < 0.5;
        if (mode === 'smart' && holder === HERO && st.hitterIdx === 0 && tired) {
          // phase 2: the target is spent: the hero plays his normal shot but still into that lane
          const h = pickHit(teams, st, rng, opp, undefined);
          shot = h.shot;
          direction = target === st.hitterIdx ? 'parallel' : 'cross';
          const tIdx = direction === 'parallel' ? st.hitterIdx : 1 - st.hitterIdx;
          prefer = { x: landingX(direction, tIdx) };
        }
        if (!shot && (mode === 'exploit' || mode === 'smart') && holder === HERO && st.hitterIdx === 0) {
          const opts = playableShots(shotsOfKind(st.hits === 0 ? 'return' : 'rally'), st).filter((s) => CHEAP.includes(s.id));
          if (opts.length > 0) {
            shot = opts[Math.floor(rng() * opts.length)];
            direction = target === st.hitterIdx ? 'parallel' : 'cross';
            const tIdx = direction === 'parallel' ? st.hitterIdx : 1 - st.hitterIdx;
            prefer = { x: landingX(direction, tIdx) };
          }
        }
        if (!shot) ({ shot, direction, prefer } = pickHit(teams, st, rng, opp, holder === 1 ? 0 : undefined) as { shot: typeof shot; direction: Direction; prefer: typeof prefer });
        const hitter = teams[holder][st.hitterIdx];
        if (holder === 1) { if (hitter.id === tgt.id) tgtHits++; else partHits++; }
        if (holder === HERO && hitter.id === 'h0') { a.heroHits++; if (CHEAP.includes(shot!.id)) a.cheapShare++; }
        const r = stepHit(teams, st, shot!, direction!, rng, prefer);
        a.hits++;
        st = r.state;
      }
      a.longest = Math.max(a.longest, st.hits);
      const w = st.winner as SideIndex;
      a.points++; pc++; a.rallyPts += st.hits;
      if (w === HERO) a.heroPts++;
      if (wasTired) { a.tiredPts++; if (w === HERO) a.tiredWin++; } else { a.freshPts++; if (w === HERO) a.freshWin++; }
      for (const p of teams.flat()) {
        let rec = gutsRecovery(p.stats.stamina);
        if (wind && st.guts[p.id] / p.maxGuts < wind[0]) rec += wind[1];
        guts[p.id] = recoverGuts(st.guts[p.id], rec, p.maxGuts);
      }
      const res = awardPoint(score, w);
      score = res.score;
      if (res.gameWon) {
        a.games++; if (w === HERO) a.gamesHero++;
        // the pause after a game: double recovery (as in the scene)
        for (const p of teams.flat()) guts[p.id] = recoverGuts(guts[p.id], gutsRecovery(p.stats.stamina), p.maxGuts);
        server = other(server);
        serverIdx[server] = 1 - serverIdx[server];
      }
    }
    if (score.winner === HERO) a.heroWins++;
    if (firstLow >= 0) { a.ptsFirstLow += firstLow; a.firstLowN++; }
    a.tgtHitShare += tgtHits / Math.max(1, tgtHits + partHits);
  }
  return a;
}

const N = Number(process.argv[2] ?? 300);
const pct = (x: number, n: number): string => (100 * x / n).toFixed(1).padStart(5) + '%';
function show(label: string, a: Acc): void {
  console.log(
    `${label.padEnd(22)} match win ${pct(a.heroWins, a.matches)} | pts ${pct(a.heroPts, a.points)} | games ${pct(a.gamesHero, a.games)} | hits/pt ${(a.rallyPts / a.points).toFixed(2)} | pts/match ${(a.points / a.matches).toFixed(0)}` +
      ` | hero pts when tgt tired ${pct(a.tiredWin, a.tiredPts)} / fresh ${pct(a.freshWin, a.freshPts)} | tgt guts avg ${pct(a.tgtShare, a.points)} partner ${pct(a.partShare, a.points)} | pts tgt<50% ${pct(a.tgtLow, a.points)} =0 ${pct(a.tgtZero, a.points)} | 1st <50% at pt ${(a.ptsFirstLow / Math.max(1, a.firstLowN)).toFixed(1)} (${pct(a.firstLowN, a.matches)} of matches) | tgt takes ${pct(a.tgtHitShare, a.matches)} of rival hits`,
  );
}
const label = `${cov ? `cover ${cov.join('/')}` : 'baseline'}${wind ? ` wind ${wind.join('/')}` : ''}`;
console.log(`== hero stat ${V} v rival ${RV}, ${N} matches per row, ${label}`);
show('CPU hero (normal)', run(N, 'cpu', 0, 101));
show('exploit lane 0', run(N, 'exploit', 0, 202));
show('exploit lane 1', run(N, 'exploit', 1, 303));
show('smart lane 0', run(N, 'smart', 0, 404));
show('smart lane 1', run(N, 'smart', 1, 505));
