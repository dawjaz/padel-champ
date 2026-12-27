import { spread } from '../layout';
import Phaser from 'phaser';
import { T } from '../i18n';
import { showTip } from '../tutorial/tips';
import { WIDTH } from '../config';
import { CAMP, CAMP_GAMES, campNow, campOpen, canPlay, grantExtraTry, needsTraining, nextMilestone, startTry, type CampGameId } from '../career/camp';
import { adLabel } from '../ads';
import { watchAd } from '../adFlow';
import { goalsWaiting } from '../career/campGoals';
import { dayKey } from '../career/daily';
import { weekKey } from '../career/weekly';
import { getSave, updateSave } from '../save';
import { drawStarRow } from '../art/uiArt';
import { applyLightScreen, drawBar, drawCard, makeThemeButton, screenHeader, TC, themeText } from '../theme';

/** Stars as text (filled and empty). */

/** The training camp: a few minigame tries a week without a tournament, best stars, fragments towards a Gear Pack. */
export class CampScene extends Phaser.Scene {
  constructor() {
    super('CampScene');
  }

  create(): void {
    this.children.removeAll(true);
    applyLightScreen(this);
    const p = getSave().profile;
    const c = campNow(p);
    screenHeader(this, 'Training Camp', { onBack: () => this.scene.start('CalendarScene'), coins: p.coins });
    const open = campOpen(p);
    themeText(this, WIDTH / 2, 78, open ? T('WEEK {0}  ·  TRIES LEFT: {1}', p.career.week, c.triesLeft) : 'CLOSED WHILE A TOURNAMENT IS ON', { size: 13, color: open ? TC.onBg : TC.onBgSub, font: 'display' });
    // fragments towards a Gear Pack, total stars
    const g = this.add.graphics().setPosition(12, 92);
    drawCard(g, WIDTH - 130, 52, { radius: 12 });
    themeText(this, 24, 106, T('GEAR PACK FRAGMENTS  {0}/{1}', c.fragments, CAMP.fragmentsPerPack), { size: 11, color: TC.navy, font: 'display', origin: [0, 0.5] });
    drawBar(this.add.graphics(), 24, 120, WIDTH - 250, 8, c.fragments / CAMP.fragmentsPerPack, TC.orange);
    // the stars here are all the stars earned in trials so far (they pay the fragments), not the best stars of the four games below
    const next = nextMilestone(c.totalStars, c.claimed);
    themeText(this, 24, 136, T('{0} ★ EARNED  ·  +{1} FRAGMENTS AT {2} ★', c.totalStars, next.fragments, next.stars), { size: 9, color: TC.sub, font: 'body', origin: [0, 0.5] });
    const waiting = goalsWaiting(getSave().campGoals, dayKey(new Date()), weekKey(new Date()));
    makeThemeButton(this, WIDTH - 62, 115, 100, 46, 'GOALS', () => this.scene.start('CampGoalsScene'), waiting ? 'primary' : 'blue', 15);

    CAMP_GAMES.forEach((game, i) => {
      const y = 150 + i * 102;
      const card = this.add.graphics().setPosition(12, y);
      drawCard(card, WIDTH - 24, 94, { radius: 14 });
      themeText(this, 24, y + 18, game.name.toUpperCase(), { size: 15, color: TC.navy, font: 'display', origin: [0, 0.5] });
      drawStarRow(this.add.graphics(), WIDTH - 24 - 31, y + 18, c.best[game.id] ?? 0, 3, 9, 4);
      themeText(this, 24, y + 44, game.desc, { size: 11, color: TC.sub, origin: [0, 0.5], wrap: 210 });
      // the first visit to a minigame is a free training round: it uses no try (see career/camp.ts)
      const training = needsTraining(p, game.id);
      themeText(this, 24, y + 76, training ? T('FIRST TIME: FREE TRAINING ROUND') : T('{0} ROUNDS  ·  ★ {1}', game.rounds, game.stars.join(' / ')), { size: 9, color: training ? TC.green : TC.sub, origin: [0, 0.5] });
      const can = canPlay(p, game.id);
      const b = makeThemeButton(this, WIDTH - 70, y + 60, 96, 40, training ? 'TRAIN' : 'PLAY', () => this.play(game.id), can ? 'primary' : 'secondary', 16);
      if (!can) b.text.setAlpha(0.5);
    });

    // no tries left: one more for a rewarded ad (once a week)
    if (open && c.triesLeft === 0) {
      const more = c.extraUsed < CAMP.extraTriesPerWeek;
      const b = makeThemeButton(this, WIDTH / 2, 572, 300, 42, more ? adLabel('+1 TRY: WATCH AN AD', '+1 TRY  (PRO)') : 'NO TRIES LEFT: COME BACK NEXT WEEK', () => {
        if (!more) return;
        watchAd(this, () => {
          const next = grantExtraTry(getSave().profile);
          if (next) updateSave((d) => ({ ...d, profile: next }));
          this.scene.restart();
        }, 598);
      }, more ? 'blue' : 'secondary', 13);
      if (!more) b.text.setAlpha(0.6);
    }
    themeText(this, WIDTH / 2, 612, 'Rewards: coins, basic boosts and Gear Pack fragments.', { size: 10, color: TC.onBgSub });
    this.time.delayedCall(250, () => showTip(this, 'camp'));
    spread(this);
  }

  private play(game: CampGameId): void {
    const p = getSave().profile;
    // a game not trained yet starts as a free training round: no try is used
    if (needsTraining(p, game)) {
      this.scene.start('MinigameScene', { game, training: true });
      return;
    }
    const next = startTry(p);
    if (!next) return;
    updateSave((d) => ({ ...d, profile: next }));
    this.scene.start('MinigameScene', { game });
  }
}
