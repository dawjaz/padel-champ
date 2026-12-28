import { spread } from '../layout';
import Phaser from 'phaser';
import { T } from '../i18n';
import { WIDTH } from '../config';
import { addTrial } from '../career/campGoals';
import { addCampTrial, dayKey } from '../career/daily';
import { addWeeklyCampTrial, weekKey } from '../career/weekly';
import { campCoins, campXp, campGame, finishTry, starsFor, type CampGameId, type CampReward } from '../career/camp';
import { consumableById } from '../career/gear';
import { adLabel } from '../ads';
import { watchAd } from '../adFlow';
import { getSave, updateSave } from '../save';
import { levelOf } from '../career/profile';
import { announceUnlocks } from './unlockToast';
import { sfx } from '../audio';
import { applyLightScreen, drawCard, makeThemeButton, rewardRow, screenHeader, TC, themeText } from '../theme';
import { drawStar, drawStarRow } from '../art/uiArt';

/** The end of a minigame try: stars, then the reward collected as it is or doubled for a rewarded ad. */
export class CampResultScene extends Phaser.Scene {
  private gameId: CampGameId = 'targets';
  private score = 0;
  private collected: CampReward | null = null;
  private doubled = false;

  constructor() {
    super('CampResultScene');
  }

  init(data: { game: CampGameId; score: number }): void {
    this.gameId = data.game;
    this.score = data.score;
    this.collected = null;
    this.doubled = false;
  }

  create(): void {
    this.render();
  }

  private collect(double: boolean): void {
    if (this.collected) return;
    const levelBefore = levelOf(getSave().profile.xp);
    const r = finishTry(getSave().profile, this.gameId, this.score, Math.random, double);
    const now = new Date();
    updateSave((d) => ({
      ...d,
      profile: r.profile,
      campGoals: addTrial(d.campGoals, dayKey(now), weekKey(now), this.gameId, r.reward.stars),
      daily: addCampTrial(d.daily, dayKey(now), r.reward.stars),
      weekly: addWeeklyCampTrial(d.weekly, weekKey(now), r.reward.stars),
    }));
    this.collected = r.reward;
    this.doubled = double;
    sfx('win');
    this.render();
    // a level that opens a special shot or a partner says so
    announceUnlocks(this, levelBefore, levelOf(r.profile.xp));
  }

  private render(): void {
    this.children.removeAll(true);
    applyLightScreen(this, false);
    const p = getSave().profile;
    screenHeader(this, 'Camp Result', { coins: p.coins });
    const g = campGame(this.gameId);
    const stars = starsFor(this.gameId, this.score);
    const card = this.add.graphics().setPosition(16, 90);
    drawCard(card, WIDTH - 32, 250, { radius: 16 });
    themeText(this, WIDTH / 2, 118, g.name.toUpperCase(), { size: 18, color: TC.navy, font: 'display' });
    const bigStars = this.add.graphics();
    drawStarRow(bigStars, WIDTH / 2, 166, stars, 3, 22, 8);
    if (stars > 0) this.tweens.add({ targets: bigStars, scale: { from: 0.7, to: 1 }, duration: 260, ease: 'Back.easeOut' });
    themeText(this, WIDTH / 2, 212, T('SCORE {0}', this.score), { size: 16, color: TC.navy, font: 'display' });
    // What each star needs: one, two or three small stars over the score.
    const need = this.add.graphics();
    g.stars.forEach((v, k) => {
      const cx = WIDTH / 2 + (k - 1) * 96;
      for (let j = 0; j <= k; j++) drawStar(need, cx + (j - k / 2) * 12, 232, 5, true);
      themeText(this, cx, 247, `${v}`, { size: 11, color: TC.sub, font: 'display' });
    });
    if (this.collected) {
      const r = this.collected;
      const row = rewardRow(this, WIDTH / 2, 270, [{ kind: 'coin', text: `+${r.coins}` }, ...(r.xp > 0 ? [{ kind: 'xp' as const, text: `+${r.xp}` }] : [])], { size: 16, gap: 14 });
      if (this.doubled && r.coins > 0) this.popDoubled(row, r.coins, r.xp);
      const extra: string[] = [];
      if (this.doubled && r.coins > 0) extra.push(T('COINS + XP x2!'));
      if (r.levelUp > 0) extra.push(T('LEVEL UP!  LEVEL {0}', levelOf(getSave().profile.xp)));
      if (r.boost) extra.push(T('BOOST: {0}', (consumableById(r.boost)?.name ?? r.boost).toUpperCase()));
      if (r.fragments > 0) extra.push(T('+{0} GEAR PACK FRAGMENTS', r.fragments));
      if (r.packs > 0) extra.push(T('{0} GEAR PACK{1} COMPLETED!', r.packs, T(r.packs > 1 ? 'S' : '')));
      if (r.newBest) extra.push('NEW BEST!');
      themeText(this, WIDTH / 2, 306, extra.join('\n'), { size: 11, color: TC.orange, font: 'display', align: 'center' });
      makeThemeButton(this, WIDTH / 2, 396, 300, 50, 'BACK TO CAMP', () => this.scene.start('CampScene'), 'primary', 18);
      if (r.packs > 0) makeThemeButton(this, WIDTH / 2, 456, 300, 44, 'OPEN PACKS', () => this.scene.start('PackScene'), 'blue', 15);
    } else {
      // the coins of this try are shown before the ad: the ad doubles exactly this amount
      const base = campCoins(stars);
      const baseXp = campXp(stars);
      if (base > 0) rewardRow(this, WIDTH / 2, 266, [{ kind: 'coin', text: `+${base}` }, ...(baseXp > 0 ? [{ kind: 'xp' as const, text: `+${baseXp}` }] : [])], { size: 16, gap: 14 });
      themeText(this, WIDTH / 2, 292, 'COLLECT YOUR REWARD', { size: 12, color: TC.sub, font: 'display' });
      makeThemeButton(this, WIDTH / 2, 396, 300, 50, 'COLLECT', () => this.collect(false), 'primary', 18);
      makeThemeButton(this, WIDTH / 2, 456, 300, 44, adLabel('x2 COINS + XP: WATCH AN AD', 'x2 COINS + XP  (PRO)'), () => watchAd(this, () => this.collect(true), 500), 'blue', 14);
    }
    spread(this);
  }

  /** After the ad: the amounts (coins, then XP) count up from the plain reward to the doubled one while the row pops. */
  private popDoubled(row: Phaser.GameObjects.GameObject[], coins: number, xp: number): void {
    const labels = row.filter((o): o is Phaser.GameObjects.Text => o instanceof Phaser.GameObjects.Text);
    const to = [coins, xp];
    if (labels.length === 0) return;
    const box = this.add.container(0, 0, row as Phaser.GameObjects.GameObject[]);
    box.setPosition(WIDTH / 2, 270).setScale(1);
    row.forEach((o) => { const t = o as unknown as Phaser.GameObjects.Components.Transform; t.x -= WIDTH / 2; t.y -= 270; });
    labels.forEach((label, i) => {
      const end = to[i] ?? 0;
      const from = end / 2;
      label.setText(`+${from}`);
      this.tweens.addCounter({ from, to: end, duration: 700, ease: 'Cubic.easeOut', onUpdate: (tw) => label.setText(`+${Math.round(tw.getValue() ?? end)}`), onComplete: () => label.setText(`+${end}`) });
    });
    this.tweens.add({ targets: box, scale: { from: 1, to: 1.35 }, duration: 260, yoyo: true, ease: 'Back.easeOut' });
  }
}
