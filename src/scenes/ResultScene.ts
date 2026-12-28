import { spread, spreadAt } from '../layout';
import { menuFrame } from '../screen';
import Phaser from 'phaser';
import { T } from '../i18n';
import { announceUnlocks } from './unlockToast';
import { HD_SCALE, HEIGHT, WIDTH } from '../config';
import { getSave, updateSave } from '../save';
import { adLabel } from '../ads';
import { leaveWithAd, noteTournamentEnd, watchAd } from '../adFlow';
import { tournamentActive } from '../career/careerFlow';
import { campNow, campOpen } from '../career/camp';
import { drawIcon } from '../art/icons';
import type { SideIndex } from '../game/types';
import { rivalLine } from '../career/rivals';
import { rivalTalk } from '../speech';
import type { Appearance } from '../game/types';
import { levelOf, levelProgress, type Reward } from '../career/profile';
import { sfx } from '../audio';
import { rhythm } from '../haptics';
import { playBurst, playCutBurst } from '../fxVideo';
import { SPORT } from '../theme';
import { cupById as cupOf } from '../career/cups';
import { cityAccent, drawCup } from '../art/cupArt';
import { shareButton } from './shareButton';
import { showTitleCard } from './TitleCardScene';
import { applyLightScreen, bakedShape, drawBar, drawCard, makeThemeButton, rewardRow, tcss, TC, themeText } from '../theme';

/** The panel with the score, the prizes and the buttons begins here; the result above it stays where it is. */
const PANEL_TOP = 150;

export interface ResultData {
  winner: SideIndex;
  games: [number, number];
  reward?: Reward;
  /** The new level when the match brought a level up, else 0. */
  levelUp?: number;
  /** Free packs this match brought (one per level up). */
  packs?: number;
  /** A career match: the tournament goes on or ends here. */
  career?: boolean;
  /** The hero retired from the match (END THE GAME): the opponents win by retirement. */
  retired?: boolean;
  /** The rival (first opponent) of a career match: he says a line after the match. */
  rival?: { name: string; nick?: string; appearance: Appearance };
  /** Achievements unlocked by this match: "Name +coins". */
  trophies?: string[];
  finished?: { event: string; roundsWon: number; champion: boolean; prize: { coins: number; xp: number; rank: number; pack?: string }; matches: Reward; cup?: { id: string; city: string; division: string; kind: 'gold' | 'silver' }; cupBonuses?: Array<{ name: string; coins: number; packs: Record<string, number> }> };
}

export class ResultScene extends Phaser.Scene {
  private outcome: ResultData = { winner: 0, games: [0, 0] };

  constructor() {
    super('ResultScene');
  }

  init(data: Partial<ResultData>): void {
    this.outcome = { winner: data.winner ?? 0, games: data.games ?? [0, 0], reward: data.reward, levelUp: data.levelUp ?? 0, packs: data.packs ?? 0, career: data.career ?? false, trophies: data.trophies ?? [], finished: data.finished, rival: data.rival, retired: data.retired === true };
  }

  create(): void {
    applyLightScreen(this);
    const won = this.outcome.winner === 0;
    const text = (y: number, s: string, size: number, color: number, display = true, align: 'center' | 'left' = 'center'): Phaser.GameObjects.Text =>
      themeText(this, WIDTH / 2, y, s, { size, color, font: display ? 'display' : 'body', align });

    // Big result banner: the broadcast header in the Blender look (the arena for a win, the cold tunnel for a loss); the old card
    // when the pictures are not there
    const retired = this.outcome.retired === true;
    if (!this.broadcastHeader(won, retired)) {
      const ban = this.add.graphics().setPosition(30, 52);
      drawCard(ban, WIDTH - 60, 84, { radius: 22, fill: won ? TC.gold : TC.white, shadow: 5 });
      text(94, won ? 'YOU WIN!' : retired ? 'RETIRED' : 'YOU LOSE', 46, won ? TC.navy : 0xc62828);
    }
    // Score
    const sc = this.add.graphics().setPosition(WIDTH / 2 - 80, 156);
    drawCard(sc, 160, 78, { radius: 18 });
    text(188, `${this.outcome.games[0]} - ${this.outcome.games[1]}`, 40, TC.navy);
    if (!retired) text(220, 'GAMES', 11, TC.sub, false);
    else text(256, 'THE OPPONENTS WIN BY RETIREMENT', 13, 0xc62828, true);

    const fin = this.outcome.finished;
    // The cup of the tournament: gold for the title, silver for the lost final (it is also kept in the TROPHIES cabinet).
    if (fin?.cup) {
      const cup = fin.cup;
      bakedShape(this, 262, 156, 86, 76, (g) => drawCup(g, 43, 42, 66, cup.division, cup.kind, cityAccent(cup.city), cupOf(cup.id)?.symbol ?? 'star'));
      if (cup.kind === 'gold') shareButton(this, 56, 194, () => showTitleCard(this, { division: cup.division, city: cup.city, season: getSave().profile.cups[cup.id]?.season ?? getSave().profile.career.season }));
      themeText(this, 305, 238, T('{0} CUP', T(cup.kind.toUpperCase())), { size: 10, color: cup.kind === 'gold' ? TC.goldDark : TC.sub, font: 'display' });
    }
    const summary = fin
      ? `${fin.event.toUpperCase()}\n${fin.champion ? 'CHAMPION!' : `OUT AFTER ${fin.roundsWon} ROUND${fin.roundsWon === 1 ? '' : 'S'} WON`}`
      : this.outcome.career
        ? 'ROUND WON: THE TOURNAMENT GOES ON'
        : '';
    // A quick match is a sparring: no summary line at all.
    if (summary !== '') text(retired ? 290 : 280, summary, 15, TC.navy, true).setLineSpacing(2);
    // The end of a tournament as one summary: the prize for the placing, what the matches paid, and the total that went to the hero.
    if (fin) {
      const total = { coins: fin.prize.coins + fin.matches.coins, xp: fin.prize.xp + fin.matches.xp };
      const matchesPlayed = fin.roundsWon + (fin.champion ? 0 : 1);
      const rowLabel = (y: number, s: string, color: number = TC.sub, size = 11): void => {
        const t = themeText(this, 24, y, s, { size, color, font: 'display', origin: [0, 0.5] });
        // (a longer language stops before the first coin)
        if (t.width > 84) t.setScale(84 / t.width);
      };
      const card = this.add.graphics().setPosition(14, 306);
      drawCard(card, WIDTH - 28, 102, { radius: 14, shadow: 2 });
      rowLabel(325, fin.champion ? 'TITLE PRIZE' : 'PRIZE');
      rewardRow(this, 118, 325, [
        { kind: 'coin', text: `+${fin.prize.coins}` },
        { kind: 'xp', text: `+${fin.prize.xp}` },
        { kind: null, text: T('+{0} RANK', fin.prize.rank) },
        ...(fin.prize.pack ? [{ kind: null, text: '+PACK' }] : []),
      ], fin.prize.coins >= 1000 ? { size: 11, left: true, gap: 6 } : { size: 13, left: true, gap: 9 });
      rowLabel(349, T('MATCHES ({0})', matchesPlayed));
      // the matches row and the total row are drawn again with the doubled coins after the ad
      let matchesRow: Phaser.GameObjects.GameObject[] = [];
      let totalRow: Phaser.GameObjects.GameObject[] = [];
      const drawMatches = (coins: number): void => {
        for (const o of matchesRow) o.destroy();
        matchesRow = rewardRow(this, 118, 349, [{ kind: 'coin', text: `+${coins}` }, { kind: 'xp', text: `+${fin.matches.xp}` }], { size: 13, left: true, gap: 9 });
      };
      const drawTotal = (coins: number): void => {
        for (const o of totalRow) o.destroy();
        totalRow = rewardRow(this, 118, 387, [{ kind: 'coin', text: `+${coins}` }, { kind: 'xp', text: `+${total.xp}` }], { size: 17, left: true, gap: 12, color: TC.orange });
      };
      drawMatches(fin.matches.coins);
      const line = this.add.graphics();
      line.lineStyle(2, TC.track, 1);
      line.lineBetween(24, 365, WIDTH - 24, 365);
      rowLabel(387, 'TOTAL', TC.navy, 15);
      drawTotal(total.coins);
      // A rewarded ad doubles what the matches paid in coins (once, on this screen; the placing prize is never doubled).
      if (fin.matches.coins > 0) {
        const extra = fin.matches.coins;
        const b = makeThemeButton(this, WIDTH - 70, 349, 88, 26, adLabel('x2: WATCH AD', 'x2  (PRO)'), () => {
          watchAd(this, () => {
            updateSave((d) => ({ ...d, profile: { ...d.profile, coins: d.profile.coins + extra } }));
            for (const o of b.parts) o.destroy();
            // the rows show what the hero really got now: the matches and the total with the doubled coins
            drawMatches(fin.matches.coins + extra);
            drawTotal(total.coins + extra);
            spread(this, PANEL_TOP);
            const won2 = themeText(this, WIDTH - 70, 349, T('+{0} COINS', extra), { size: 12, color: TC.orange, font: 'display' });
            this.tweens.add({ targets: won2, scale: { from: 0.6, to: 1.35 }, duration: 260, yoyo: true, ease: 'Back.easeOut' });
            sfx('win');
          }, 296);
        }, 'blue', 10);
      }
    }

    const prof = getSave().profile;
    // While a tournament is going on nothing about the hero changes or is shown (XP, level, free packs): that comes with the
    // tournament summary, and the hero, gear and shop are locked until then.
    const locked = tournamentActive(prof);
    // A match of the tournament itself shows none of it, and a quick match (a sparring) has no progress to show.
    const hideProgress = !this.outcome.career || locked;
    // After a tournament the camp is open again: a button for it sits above CONTINUE and the buttons below make room.
    const campTries = fin && !locked && campOpen(prof) ? campNow(prof).triesLeft : 0;
    const shift = campTries > 0 ? 26 : 0;

    const rw = this.outcome.reward;
    if (!hideProgress) {
      // What the matches of the tournament paid (the XP also goes into the bar below).
      if (!fin && rw) rewardRow(this, WIDTH / 2, 342, [{ kind: null, text: 'MATCHES' }, { kind: 'xp', text: `+${rw.xp}` }, { kind: 'coin', text: `+${rw.coins}` }], { size: 14, color: TC.orange });
      this.xpBar(prof.xp, (fin ? fin.prize.xp + fin.matches.xp : (rw?.xp ?? 0)), fin ? 428 : 368);
      if (this.outcome.packs) text(fin ? 466 : 412, T('FREE PACK x{0}: {1}', this.outcome.packs, T(locked ? 'OPEN IT AFTER THE TOURNAMENT' : 'OPEN IT IN THE SHOP')), 11, TC.blue);
    }
    // The rival's line (between rounds of a tournament, where the progress block above is empty): his head and a bubble, typed letter by letter.
    if (this.outcome.rival && this.outcome.career && hideProgress && !retired) {
      const r = this.outcome.rival;
      const line = rivalLine(won ? 'afterYouWin' : 'afterYouLose', r.name, `${this.outcome.games[0]}-${this.outcome.games[1]}`);
      rivalTalk(this, { appearance: r.appearance, name: r.name, nick: r.nick, line, layout: 'side', x: 22, y: 330, headWidth: 62, bubbleWidth: 252, textSize: 13 });
    }
    const bonuses = fin?.cupBonuses ?? [];
    if (bonuses.length > 0) {
      const b = bonuses[0];
      const packs = Object.entries(b.packs).map(([id, n]) => T('{0} {1} PACK{2}', n, id.toUpperCase(), T(n > 1 ? 'S' : ''))).join(' + ');
      text(257, `CUP SET: ${b.name.toUpperCase()}  +${b.coins} COINS + ${packs}${bonuses.length > 1 ? ` (+${bonuses.length - 1} MORE)` : ''}`, 10, TC.orange);
    }
    // The end of a tournament is the one place with a forced ad (limits in monetization.ts): it plays when the player leaves this screen.
    const adDue = fin ? noteTournamentEnd() : false;
    const go = (to: string): void => {
      if (fin) leaveWithAd(adDue, () => void this.scene.start(to));
      else this.scene.start(to);
    };
    const small = (x: number, y: number, w: number, h: number, label: string, to: string): void => void makeThemeButton(this, x, y, w, h, label, () => go(to), 'blue', 15);
    // (the camp button: see `campTries` above)
    if (campTries > 0) {
      makeThemeButton(this, WIDTH / 2, 483, 250, 30, T('TRAINING CAMP ({0})', campTries), () => go('CampScene'), 'blue', 14);
      const st = this.add.graphics().setDepth(10).setPosition(WIDTH / 2 + 125 - 8, 469);
      drawIcon(st, 'star', 0, 0, 20, TC.gold);
      this.tweens.add({ targets: st, scale: 1.25, duration: 520, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
    }
    if (this.outcome.career) {
      makeThemeButton(this, WIDTH / 2, fin ? 500 + shift : 448, 250, fin ? 44 - (shift ? 6 : 0) : 50, 'CONTINUE', () => go(fin ? 'CalendarScene' : 'BracketScene'), 'primary', 22);
    } else {
      makeThemeButton(this, WIDTH / 2, 448, 250, 50, 'REMATCH', () => this.scene.start('MatchScene', { practice: null, career: null }), 'primary', 22);
    }
    if (locked) {
      // A tournament is still going on: no hero, gear or shop.
      makeThemeButton(this, WIDTH / 2, 510, 250, 48, 'MAIN MENU', () => this.scene.start('TitleScene'), 'secondary', 18);
    } else if (fin) {
      // The tournament is over: now the hero can be upgraded and the shop is open.
      small(WIDTH / 2 - 64, shift ? 570 : 550, 120, shift ? 30 : 40, 'HERO', 'CharacterScene');
      small(WIDTH / 2 + 64, shift ? 570 : 550, 120, shift ? 30 : 40, 'GO TO SHOP', 'ShopScene');
      makeThemeButton(this, WIDTH / 2, shift ? 608 : 598, 250, shift ? 28 : 36, 'MAIN MENU', () => go('TitleScene'), 'secondary', shift ? 14 : 16);
    } else {
      small(WIDTH / 2 - 64, 510, 120, 48, 'HERO', 'CharacterScene');
      makeThemeButton(this, WIDTH / 2 + 64, 510, 120, 48, 'MAIN MENU', () => this.scene.start('TitleScene'), 'secondary', 15);
    }
    spread(this, PANEL_TOP);
    this.achievements(this.outcome.trophies ?? []);
  }

  /** What the match unlocked: a gold plate on the upper edge of the panel, one achievement after another. It lands after the result, with a sound of its own. */
  private achievements(list: string[]): void {
    if (list.length === 0) return;
    const W = 296, H = 40;
    const plate = bakedShape(this, 0, 0, W, H, (g) => {
      drawCard(g, W, H, { radius: 14, fill: TC.gold, shadow: 3 });
      g.fillStyle(0xffffff, 0.35).fillRoundedRect(5, 4, W - 10, 11, 7);
      g.fillStyle(TC.white, 1).fillCircle(24, H / 2, 14).lineStyle(2, TC.navy, 1).strokeCircle(24, H / 2, 14);
      drawIcon(g, 'trophy', 24, H / 2, 19, TC.gold);
    }).rt;
    plate.setPosition(plate.x - W / 2, plate.y - H / 2);
    const cx = 18; // the words are centred in what the icon leaves free
    const head = themeText(this, cx, -9, '', { size: 11, font: 'display', color: TC.navy });
    const name = themeText(this, cx, 8, '', { size: 15, font: 'display', color: TC.navy });
    const put = (i: number): void => {
      head.setText(list.length > 1 ? `${T('ACHIEVEMENT')} ${i + 1}/${list.length}` : T('ACHIEVEMENT'));
      name.setText(list[i]).setScale(1);
      if (name.width > W - 60) name.setScale((W - 60) / name.width);
    };
    put(0);
    const c = this.add.container(WIDTH / 2, 131, [plate, head, name]).setDepth(20).setAlpha(0).setScale(1.5);
    const land = (delay: number): void => {
      this.tweens.killTweensOf(c);
      this.tweens.add({
        targets: c, alpha: 1, scale: 1, delay, duration: 240, ease: 'Back.easeOut',
        onStart: () => { sfx('win'); rhythm([[0, 'medium'], [110, 'light']]); },
        onComplete: () => this.tweens.add({ targets: c, scale: 1.035, duration: 700, yoyo: true, repeat: 5, ease: 'Sine.easeInOut' }),
      });
    };
    land(650);
    if (list.length < 2) return;
    let i = 0;
    let shown = 1;
    this.time.addEvent({
      delay: 2600, loop: true, callback: () => {
        i = (i + 1) % list.length;
        // every one lands in its own right the first time; after that they only take turns
        if (shown < list.length) {
          shown++;
          put(i);
          c.setScale(1.3);
          land(0);
          return;
        }
        this.tweens.add({ targets: [head, name], alpha: 0, duration: 110, onComplete: () => { put(i); this.tweens.add({ targets: [head, name], alpha: 1, duration: 140 }); } });
      },
    });
  }

  /**
   * The whole screen in the Blender look: the rendered arena (a win) or the players' tunnel, cold and grey (a loss) as the backdrop,
   * the result on top in the ceremonies' type (gold for a win) with the light behind it (a gold burst, or the cold drizzle), and
   * everything else (score, rewards, level, buttons) on a light, slightly see-through panel floating over the picture, so the
   * light-theme cards and texts read as before. False without the pictures (the old light screen then).
   */
  private broadcastHeader(won: boolean, retired: boolean): boolean {
    const key = won ? 'cut_game_bg' : 'cut_tunnel';
    if (!this.textures.exists(key)) return false;
    const TOP = 146;
    const f = menuFrame(this);
    const deep = f.safeBottom;
    const img = this.add.image(WIDTH / 2, HEIGHT / 2, key);
    const cover = Math.max(WIDTH / img.width, menuFrame(this).h / img.height);
    img.setScale(cover * 1.04);
    this.tweens.add({ targets: img, scale: cover * 1.1, duration: 12000, ease: 'Sine.easeOut' });
    if (!won) img.preFX?.addColorMatrix().saturate(-0.5);
    this.add.rectangle(0, menuFrame(this).top, WIDTH, menuFrame(this).h, 0x050b1a, won ? 0.28 : 0.5).setOrigin(0, 0);
    // the panel: light like the rest of the game's screens, a touch see-through, a soft shadow; it slides up into place
    const panel = this.add.graphics();
    panel.fillStyle(0x000000, 0.28).fillRoundedRect(12, TOP + 6, WIDTH - 24, deep - TOP - 8, 22);
    panel.fillStyle(0xeef4ff, 0.93).fillRoundedRect(10, TOP, WIDTH - 20, deep - TOP - 6, 22);
    panel.lineStyle(2, won ? 0xf5c542 : 0x9fb3d1, 1).strokeRoundedRect(10, TOP, WIDTH - 20, deep - TOP - 6, 22);
    panel.y = 24;
    panel.alpha = 0;
    this.tweens.add({ targets: panel, y: 0, alpha: 1, duration: 320, ease: 'Cubic.easeOut' });
    const mask = this.add.rectangle(0, f.top, WIDTH, TOP - f.top, 0xffffff).setOrigin(0, 0).setVisible(false).createGeometryMask();
    const v = playCutBurst(this, won ? 'gamewon' : 'gamelost', WIDTH / 2, 78, won ? 330 : 360, 1);
    v?.setMask(mask);
    const t = this.add
      .text(WIDTH / 2, 78, T(won ? 'YOU WIN!' : retired ? 'RETIRED' : 'YOU LOSE'), { fontFamily: SPORT, fontStyle: 'italic', resolution: HD_SCALE, fontSize: '58px', color: '#ffffff', padding: { x: 10, y: 4 } })
      .setOrigin(0.5)
      .setDepth(2)
      .setShadow(0, 3, '#000000', 12, false, true)
      .setScale(1.15)
      .setAlpha(0);
    if (won) t.setTint(0xfff3c8, 0xfff3c8, 0xf2b53a, 0xf2b53a);
    else t.setTint(0xffffff, 0xffffff, 0xc9d8f2, 0xc9d8f2);
    this.tweens.add({ targets: t, alpha: 1, scale: 1, duration: 340, delay: 120, ease: 'Cubic.easeOut' });
    const rule = this.add.rectangle(WIDTH / 2, 116, 200, 2, won ? 0xf5c542 : 0x9fb3d1).setDepth(2).setScale(0, 1);
    this.tweens.add({ targets: rule, scaleX: 1, delay: 260, duration: 380, ease: 'Cubic.easeOut' });
    return true;
  }

  /** The level and XP bar: it starts where the hero was before the tournament and fills up to where he is now (over a level-up it fills, flashes and starts again). */
  private xpBar(xpAfter: number, gain: number, y: number): void {
    const xpBefore = Math.max(0, xpAfter - gain);
    const barX = WIDTH / 2 - 100;
    const levelNow = levelOf(xpAfter);
    const label = (level: number, up: boolean): string => (up ? T('LEVEL UP!  LEVEL {0}', level) : T('LEVEL {0}', level));
    const lvlText = themeText(this, WIDTH / 2, y, label(levelOf(xpBefore), false), { size: 14, font: 'display' });
    const bar = this.add.graphics();
    const paint = (xp: number): void => {
      bar.clear();
      drawBar(bar, barX, y + 16, 200, 12, levelProgress(xp), TC.orange);
    };
    paint(xpBefore);
    if (gain <= 0) {
      lvlText.setText(label(levelNow, false));
      return;
    }
    let shown = levelOf(xpBefore);
    let burstDone = false;
    this.tweens.addCounter({
      from: 0,
      to: 1,
      delay: 600,
      duration: 1500,
      ease: 'Sine.easeInOut',
      onUpdate: (tw) => {
        const xp = xpBefore + (xpAfter - xpBefore) * (tw.getValue() ?? 0);
        paint(xp);
        const level = levelOf(xp);
        if (level !== shown) {
          shown = level;
          lvlText.setText(label(level, true)).setColor(tcss(TC.orange));
          this.tweens.add({ targets: lvlText, scale: 1.25, duration: 150, yoyo: true });
          // the rendered level-up burst behind the line (once, at the first new level)
          if (!burstDone) burstDone = playBurst(this, 'levelup', WIDTH / 2, spreadAt(this, y) + 6, WIDTH * 0.9, [lvlText, bar]);
          sfx('win');
        }
      },
      onComplete: () => {
        paint(xpAfter);
        // a level that opens a special shot or a partner says so
        announceUnlocks(this, levelOf(xpBefore), levelNow);
      },
    });
  }
}
