import { describe, expect, it } from 'vitest';
import playersData from '../data/players.json';
import { SHOTS } from '../game/catalog';
import { fixedRng, seededRng } from '../game/rng';
import type { PlayerDef } from '../game/types';
import {
  CAMP, CAMP_GAMES, campUntouched, markCampNudged, shouldNudgeCamp, campGame, campNow, canPlay, canTry, isTrained, markTrained, needsTraining, TRAINING_ROUNDS, finishTry, nextMilestone, kickedFrom, smashCore, SERVE_SPIN, serveKindOfSpot, zoneAt, smashResult, smashRound, smashWindow, smashCleanChance, SMASH_SPOILED_POINTS, SMASH_MIN_WINDOW, grantExtraTry, landShot, milestonesCrossed, sanitizeCamp,
  openSpotOf, returnFit, returnShotsFor, rollOn, returnResult, returnRound, returnWindow, serveOutcome, starsFor, tossQuality, tossWindow, startTry, targetZone, timingPoints, timingRound, zonePoints,
} from './camp';
import { newProfile, type Profile } from './profile';
import { MAX_BOOSTS } from './gear';
import { skipWeek, enterEvent } from './careerFlow';
import { EVENTS } from './season';

const hero = (playersData.you as unknown as PlayerDef[])[0];
const shot = (id: string) => SHOTS.find((s) => s.id === id)!;

describe('camp tries', () => {
  it('three tries a week, one more for an ad, a new week refills them', () => {
    let p: Profile = newProfile();
    for (let i = 0; i < CAMP.triesPerWeek; i++) p = startTry(p)!;
    expect(startTry(p)).toBeNull();
    p = grantExtraTry(p)!;
    expect(grantExtraTry(p)).toBeNull();
    p = startTry(p)!;
    expect(canTry(p)).toBe(false);
    p = skipWeek(p);
    expect(campNow(p).triesLeft).toBe(CAMP.triesPerWeek);
    expect(grantExtraTry(p)).not.toBeNull();
  });
  it('is closed while a tournament is in progress', () => {
    const p = enterEvent({ ...newProfile(), coins: 999 }, EVENTS.find((e) => e.division === 'club')!.id, 3)!;
    expect(canTry(p)).toBe(false);
    expect(startTry(p)).toBeNull();
  });
});

describe('the weekly camp reminder', () => {
  it('asks once per week, only while the camp is untouched', () => {
    let p = newProfile();
    expect(campUntouched(p)).toBe(true);
    expect(shouldNudgeCamp(p)).toBe(true);
    p = markCampNudged(p);
    expect(shouldNudgeCamp(p)).toBe(false); // already reminded this week
    // next career week: asks again
    const next = { ...p, career: { ...p.career, week: p.career.week + 1 } };
    expect(shouldNudgeCamp(next)).toBe(true);
    // a try used: no reminder
    const played = startTry(newProfile())!;
    expect(campUntouched(played)).toBe(false);
    expect(shouldNudgeCamp(played)).toBe(false);
  });
  it('not while a tournament is going on, and the mark survives a save round trip', () => {
    const p = newProfile();
    const busy = { ...p, career: { ...p.career, active: { eventId: 'x', seed: 1, results: [] } as never } };
    expect(shouldNudgeCamp(busy)).toBe(false);
    expect(sanitizeCamp(JSON.parse(JSON.stringify(markCampNudged(p).camp))).nudgeWeek).toBe(markCampNudged(p).camp.nudgeWeek);
    expect(sanitizeCamp({}).nudgeWeek).toBe('');
  });
});

describe('camp rewards', () => {
  it('stars by score, coins by stars, the ad doubles the coins', () => {
    const g = CAMP_GAMES[0];
    expect(starsFor(g.id, g.stars[0] - 1)).toBe(0);
    expect(starsFor(g.id, g.stars[2])).toBe(3);
    const a = finishTry(newProfile(), g.id, g.stars[1], fixedRng([0.9]));
    const b = finishTry(newProfile(), g.id, g.stars[1], fixedRng([0.9]), true);
    expect(a.reward.stars).toBe(2);
    expect(b.reward.coins).toBe(a.reward.coins * 2);
    expect(a.profile.coins).toBe(newProfile().coins + a.reward.coins);
  });
  it('a try pays fixed XP by stars, the ad doubles it, and it can level the hero up', () => {
    const g = CAMP_GAMES[0];
    expect(CAMP.xpByStars).toEqual([0, 12, 18, 25]);
    const a = finishTry(newProfile(), g.id, g.stars[1], fixedRng([0.9]));
    const b = finishTry(newProfile(), g.id, g.stars[1], fixedRng([0.9]), true);
    expect(a.reward.xp).toBe(18);
    expect(b.reward.xp).toBe(36);
    expect(a.profile.xp).toBe(18);
    expect(finishTry(newProfile(), g.id, 0, fixedRng([0.9])).reward.xp).toBe(0);
    // 590 XP + 12 (one star) crosses level 2 (600 XP): one level up and its pack
    const near = { ...newProfile(), xp: 590 };
    const up = finishTry(near, g.id, g.stars[0], fixedRng([0.9]));
    expect(up.reward.levelUp).toBe(1);
    expect(up.profile.xp).toBe(602);
  });
  it('three stars may give a basic boost, never past a full bag', () => {
    const g = CAMP_GAMES[0];
    const r = finishTry(newProfile(), g.id, 9999, fixedRng([0, 0]));
    expect(r.reward.boost && CAMP.boostPool).toContain(r.reward.boost);
    const full = { ...newProfile(), inventory: { ...newProfile().inventory, boosts: Array(MAX_BOOSTS).fill('gel') } };
    expect(finishTry(full, g.id, 9999, fixedRng([0, 0])).reward.boost).toBeUndefined();
  });
  it('milestones give fragments once; ten fragments make a Gear Pack; only the free pool', () => {
    let p = newProfile();
    let packs = 0;
    let frags = 0;
    for (let i = 0; i < 20; i++) {
      const r = finishTry(p, 'targets', 9999, fixedRng([0.99]));
      p = r.profile;
      packs += r.reward.packs;
      frags += r.reward.fragments;
    }
    expect(p.camp.totalStars).toBe(60);
    expect(packs).toBe(Math.floor(frags / CAMP.fragmentsPerPack));
    expect(p.inventory.packs[CAMP.fragmentPack] ?? 0).toBe(packs);
    expect(Object.keys(p.inventory.packs).every((k) => k === CAMP.fragmentPack)).toBe(true);
    expect(milestonesCrossed(60, 60, p.camp.claimed)).toEqual([]);
  });
  it('sanitizes a stored camp', () => {
    const c = sanitizeCamp({ triesLeft: 99, best: { targets: 7, nope: 2 }, fragments: 55, claimed: ['0', 3] });
    expect(c.triesLeft).toBe(CAMP.triesPerWeek + CAMP.extraTriesPerWeek);
    expect(c.best).toEqual({ targets: 3 });
    expect(c.fragments).toBe(CAMP.fragmentsPerPack - 1);
    expect(c.claimed).toEqual(['0']);
  });
});

describe('camp training round', () => {
  it('the first visit to a minigame is a free training round; the others stay separate', () => {
    let p = newProfile();
    expect(needsTraining(p, 'timing')).toBe(true);
    expect(isTrained(p, 'timing')).toBe(false);
    p = markTrained(p, 'timing');
    expect(needsTraining(p, 'timing')).toBe(false);
    expect(needsTraining(p, 'serve')).toBe(true);
    expect(markTrained(p, 'timing')).toBe(p); // already noted
    expect(TRAINING_ROUNDS).toBeLessThanOrEqual(campGame('timing').rounds);
  });
  it('training can be played with no tries left, but not while a tournament is on; a real try needs one', () => {
    let p = newProfile();
    p = { ...p, camp: { ...p.camp, triesLeft: 0, week: `${p.career.season}:${p.career.week}` } };
    expect(canTry(p)).toBe(false);
    expect(canPlay(p, 'targets')).toBe(true); // training: free
    p = markTrained(p, 'targets');
    expect(canPlay(p, 'targets')).toBe(false); // now a try is needed
    const closed = enterEvent({ ...newProfile(), coins: 999 }, EVENTS.find((e) => e.division === 'club')!.id, 3)!;
    expect(canPlay(closed, 'targets')).toBe(false);
  });
  it('an old save with a best result in a minigame counts as trained; a stored list is kept', () => {
    const c = sanitizeCamp({ best: { smash: 2 } });
    expect(c.trained).toEqual(['smash']);
    expect(sanitizeCamp({ trained: ['serve', 'nope', 'serve'] }).trained).toEqual(['serve']);
    expect(sanitizeCamp(undefined).trained).toEqual([]);
  });
});

describe('camp minigames', () => {
  it('zone points: middle 100, edge 50, near 20, out 0', () => {
    const z = { x: 1, depth: 5, r: 1 };
    expect(zonePoints(z, { x: 1, depth: 5 })).toBe(100);
    expect(zonePoints(z, { x: 2, depth: 5 })).toBe(50);
    expect(zonePoints(z, { x: 2.5, depth: 5 })).toBe(20);
    expect(zonePoints(z, { x: 1, depth: 5, miss: 'glass' })).toBe(0);
  });
  it('target zones stay on the court and shrink round by round', () => {
    const rng = seededRng(4);
    for (let i = 0; i < 6; i++) {
      const z = targetZone(rng, i);
      expect(Math.abs(z.x) + z.r).toBeLessThanOrEqual(5.4);
      expect(z.depth).toBeLessThan(10);
    }
    expect(targetZone(seededRng(1), 5).r).toBeLessThan(targetZone(seededRng(1), 0).r);
  });
  it('a well aimed ball scores more than a random one', () => {
    const rng = seededRng(9);
    let aimed = 0;
    for (let i = 0; i < 200; i++) {
      const z = targetZone(rng, 2);
      aimed += zonePoints(z, landShot(hero, shot('bounce_shot'), { x: z.x, depth: z.depth }, rng));
    }
    expect(aimed / 200).toBeGreaterThan(55);
  });
  it('target zones move at a steady speed and stay on the court', () => {
    const rng = seededRng(6);
    for (let i = 0; i < 40; i++) {
      const z = targetZone(rng, i % 6);
      expect(z.move).toBeDefined();
      let last = zoneAt(z, 0);
      for (let t = 0.05; t < 6; t += 0.05) {
        const at = zoneAt(z, t);
        expect(Math.abs(at.x) + at.r).toBeLessThanOrEqual(4.7);
        expect(at.depth - at.r).toBeGreaterThanOrEqual(0.9);
        expect(at.depth + at.r).toBeLessThanOrEqual(9.4);
        // steady: never faster than its speed (it slows only where it turns)
        expect(Math.hypot(at.x - last.x, at.depth - last.depth)).toBeLessThanOrEqual(z.move!.speed * 0.05 + 1e-6);
        last = at;
      }
    }
  });
  it('smash: on time it flies out, a little off back off the glass, late into the net; a Por Cuatro off a deep lob is hard', () => {
    const r = smashRound(0, seededRng(2));
    expect(smashResult(hero, r, 'x3', r.closeMs).outcome).toBe('out');
    expect(smashResult(hero, r, 'vibora', r.closeMs).outcome).toBe('winner');
    const w = smashWindow(hero, r, 'x3');
    expect(smashResult(hero, r, 'x3', r.closeMs + w * 0.7).outcome).toBe('glass');
    expect(smashResult(hero, r, 'x3', r.closeMs + w * 1.2).points).toBe(0);
    expect(smashResult(hero, r, 'x3', null).outcome).toBe('net');
    const deep = { ...r, lob: 'deep' as const };
    expect(smashWindow(hero, deep, 'x4')).toBe(SMASH_MIN_WINDOW);
    expect(smashWindow(hero, deep, 'x4')).toBeLessThan(smashWindow(hero, deep, 'vibora'));
    const short = { ...r, lob: 'short' as const };
    expect(smashResult(hero, short, 'x4', short.closeMs).points).toBeGreaterThan(smashResult(hero, short, 'x3', short.closeMs).points);
  });
  it('serve: into the gap on time puts him under pressure, where he stands does not; a missed ball is a fault', () => {
    const rng = seededRng(5);
    const open = openSpotOf(seededRng(4));
    const covered = open === 'T' ? 'wide' : 'T';
    let good = 0;
    let bad = 0;
    for (let i = 0; i < 300; i++) {
      good += serveOutcome(open, open, 1, rng).points;
      bad += serveOutcome(open, covered, 1, rng).points;
    }
    expect(good / 300).toBeGreaterThan(70);
    expect(bad / 300).toBeLessThan(35);
    expect(serveOutcome(open, open, 0, rng).tier).toBe('fault');
    // aces are earned: even into the gap on time, only about one in four
    let aces = 0;
    for (let i = 0; i < 1000; i++) if (serveOutcome(open, open, 1, rng).tier === 'ace') aces++;
    expect(aces).toBeGreaterThan(150);
    expect(aces).toBeLessThan(350);
    let bodyAces = 0;
    for (let i = 0; i < 1000; i++) if (serveOutcome(open, 'body', 1, rng).tier === 'ace') bodyAces++;
    expect(bodyAces).toBe(0);
    expect(tossQuality(hero, 0)).toBe(1);
    expect(tossQuality(hero, tossWindow(hero) * 0.9)).toBeGreaterThan(0.3);
    expect(tossQuality(hero, tossWindow(hero) * 1.1)).toBe(0);
  });
  it('return: the right answer to the serve on time scores high, the wrong one low, a miss nothing', () => {
    const r = { ...returnRound(seededRng(1)), kind: 'slice' as const, spot: 'T' as const };
    expect(returnResult(hero, r, 'chiquita', 0).points).toBe(100);
    expect(returnResult(hero, r, 'lob', 0).points).toBeLessThan(40);
    expect(returnResult(hero, r, 'chiquita', returnWindow(hero) * 1.2).tier).toBe('error');
    expect(returnResult(hero, r, 'chiquita', null).points).toBe(0);
    expect(returnFit({ ...r, kind: 'flat' }, 'glass')).toBe(1);
    expect(returnShotsFor(true)).toContain('glass');
    expect(returnShotsFor(false)).not.toContain('glass');
  });
  it('after the bounce the ball goes on straight, and off a side glass like a mirror', () => {
    // straight on: same direction as before the bounce
    const a = rollOn({ x: 0, z: 0 }, { x: 1, z: 15 }, 18);
    expect(a.wall).toBeNull();
    expect(a.x).toBeCloseTo(1.2);
    // a wide one reaches the side glass and comes back in
    const b = rollOn({ x: -2.4, z: 0.5 }, { x: 4.2, z: 15.2 }, 18.4);
    expect(b.wall).not.toBeNull();
    expect(b.wall!.x).toBe(5);
    expect(b.x).toBeLessThan(5);
  });

  it('timing: a finer scale (100 perfect, 90..10 inside the window, 0 out); every ball differs', () => {
    const r = timingRound(hero, 0, seededRng(1));
    expect(timingPoints(r, r.closeMs).grade).toBe('perfect');
    expect(timingPoints(r, r.closeMs + r.window * 0.3).points).toBeGreaterThan(70);
    expect(timingPoints(r, r.closeMs + r.window * 0.9).points).toBeLessThan(30);
    expect(timingPoints(r, r.closeMs + r.window * 2).points).toBe(0);
    expect(timingPoints(r, null).grade).toBe('miss');
    const rng = seededRng(2);
    const kinds = new Set(Array.from({ length: 20 }, (_, i) => timingRound(hero, i % 8, rng).kind));
    expect(kinds.size).toBe(3);
  });

  it('smash: a well-timed but badly chosen smash often fails, a fitting one does not (VERY HARD is a real risk)', () => {
    const deep = { ...smashRound(0, seededRng(2)), lob: 'deep' as const };
    const short = { ...smashRound(0, seededRng(2)), lob: 'short' as const };
    expect(smashCleanChance(hero, deep, 'x4')).toBeLessThan(0.5);
    expect(smashCleanChance(hero, deep, 'vibora')).toBe(1);
    expect(smashCleanChance(hero, short, 'x3')).toBe(1);
    // perfect timing, unlucky roll: it comes back off the glass for little
    const bad = smashResult(hero, deep, 'x4', deep.closeMs, () => 0.99);
    expect(bad).toEqual({ outcome: 'glass', points: SMASH_SPOILED_POINTS });
    // perfect timing, lucky roll: the full 165
    expect(smashResult(hero, deep, 'x4', deep.closeMs, () => 0).points).toBe(165);
    // the average over many rolls: the Por Cuatro off a deep lob is worth less than the Vibora
    const rng = seededRng(7);
    const avg = (kind: 'x4' | 'vibora') => Array.from({ length: 400 }, () => smashResult(hero, deep, kind, deep.closeMs, rng).points).reduce((a, b) => a + b, 0) / 400;
    expect(avg('x4')).toBeLessThan(avg('vibora'));
  });
  it('smash: the green core of the ring is exactly the window that pays the full smash, and no window is hopeless', () => {
    for (const kind of ['x3', 'x4', 'vibora'] as const) {
      for (const z of [11.8, 13.5, 15.2]) {
        const r = { ...smashRound(0, seededRng(5)), contact: { x: 0, z, h: 2.7 } };
        const core = smashCore(hero, r, kind);
        expect(core).toBeGreaterThanOrEqual(35);
        expect(smashResult(hero, r, kind, r.closeMs + core - 1).points).toBeGreaterThanOrEqual(smashResult(hero, r, kind, r.closeMs).points);
        expect(smashResult(hero, r, kind, r.closeMs + core * 1.3).outcome).not.toBe('out');
      }
    }
  });

  it('serve spin: slice bows most, kick jumps most off the bounce; a spun ball ends up where the kick says', () => {
    expect(SERVE_SPIN.slice.swerve).toBeGreaterThan(SERVE_SPIN.flat.swerve);
    expect(SERVE_SPIN.kick.kick).toBeGreaterThan(SERVE_SPIN.slice.kick);
    expect(serveKindOfSpot('wide')).toBe('slice');
    const from = { x: 1, z: 19 };
    const land = { x: 0, z: 14 };
    const plain = rollOn(from, land, 3);
    const kicked = rollOn(kickedFrom(from, land, 3, 1), land, 3);
    expect(kicked.x - plain.x).toBeCloseTo(1, 5);
  });

  it('the next fragment milestone is the first one not yet reached, then every few stars', () => {
    expect(nextMilestone(0, []).stars).toBe(CAMP.milestones[0].stars);
    expect(nextMilestone(CAMP.milestones[0].stars, ['0']).stars).toBe(CAMP.milestones[1].stars);
    const last = CAMP.milestones[CAMP.milestones.length - 1].stars;
    const all = CAMP.milestones.map((_, i) => String(i));
    expect(nextMilestone(last, all).stars).toBe(last + CAMP.repeatEvery);
  });
});
