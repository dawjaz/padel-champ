import { spread, spreadAt } from '../layout';
import Phaser from 'phaser';
import { T } from '../i18n';
import { showTip } from '../tutorial/tips';
import { WIDTH } from '../config';
import { activeBracket, enterEvent, entryCheck, skipWeek, tournamentActive } from '../career/careerFlow';
import { levelOf } from '../career/profile';
import { campNow, markCampNudged, shouldNudgeCamp } from '../career/camp';
import { eventName, eventsOfWeek, newPartners, partnerById, WEEKS } from '../career/season';
import { positionOf } from '../career/ranking';
import { divisionById } from '../career/tournament';
import { getSave, updateSave } from '../save';
import { applyLightScreen, bakedShape, drawCard, drawCoin, makeThemeButton, screenHeader, TC, themeText } from '../theme';
import { cityAccent, drawCup } from '../art/cupArt';
import { drawIcon } from '../art/icons';
import { lastTrophies } from '../career/cups';
import { courtColour, drawWeekMap } from './weekMap';
import { preloadCityBackdrop } from './CutsceneScene';
import { playSeasonIntro } from '../fxVideo';

/** The career hub: the week of the season, the events you can enter, partner, ranking. */
/** The reason an event cannot be entered (English, from entryProblem), as the player's language, in capitals. */
function problemText(p: string): string {
  const m = /^needs level (\d+)$/.exec(p) ?? /^needs (\d+) ranking points$/.exec(p) ?? /^entry fee (\d+) coins$/.exec(p);
  if (m) return T(p.replace(m[1], '{0}').toUpperCase(), m[1]);
  return T(p.toUpperCase());
}

export class CalendarScene extends Phaser.Scene {
  private dyn: Phaser.GameObjects.GameObject[] = [];

  constructor() {
    super('CalendarScene');
  }

  create(): void {
    // a season has just ended: its recap comes first
    if (getSave().profile.career.recap) {
      this.scene.start('SeasonEndScene');
      return;
    }
    applyLightScreen(this);
    this.events.on('skip-confirmed', () => {
      updateSave((d) => ({ ...d, profile: skipWeek(d.profile) }));
      this.redraw();
    });
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => this.events.off('skip-confirmed'));
    this.redraw();
    // the first week of a season opens with its globe clip (once per season), then the usual tip
    const tip = (): void => void this.time.delayedCall(250, () => showTip(this, 'career'));
    const save = getSave();
    const c = save.profile.career;
    if (c.week === 1 && save.seasonIntro < c.season) {
      const cities = new Set(Array.from({ length: WEEKS }, (_, i) => eventsOfWeek(i + 1).map((e) => e.city)).flat()).size;
      if (playSeasonIntro(this, c.season, cities, tip)) {
        updateSave((d) => ({ ...d, seasonIntro: c.season }));
        return;
      }
    }
    tip();
  }

  private label(x: number, y: number, str: string, size: number, color: number, originX = 0.5, display = false): Phaser.GameObjects.Text {
    const t = themeText(this, x, y, str, { size, color, origin: [originX, 0.5], font: display ? 'display' : 'body', align: originX === 0.5 ? 'center' : 'left' });
    this.dyn.push(t);
    return t;
  }

  private button(x: number, y: number, w: number, h: number, text: string, size: number, kind: 'primary' | 'secondary' | 'blue', onClick: () => void, dim = false): Phaser.GameObjects.Text {
    const b = makeThemeButton(this, x, y, w, h, text, onClick, kind, size);
    if (dim) b.text.setAlpha(0.5);
    this.dyn.push(...b.parts);
    return b.text;
  }

  /** The second line of an event button: pairs, the entry fee with a coin icon, and the status, centred in one row. */
  private feeRow(cy: number, pairs: number, fee: number, status: string, color: number, alpha: number): void {
    const mk = (str: string, bold = false): Phaser.GameObjects.Text => {
      const t = themeText(this, 0, cy, str, { size: 11, color, origin: [0, 0.5], font: bold ? 'display' : 'body' }).setAlpha(alpha);
      this.dyn.push(t);
      return t;
    };
    const a = mk(T('{0} PAIRS', pairs));
    const b = mk('ENTRY FEE');
    const n = mk(`${fee}`, true);
    const c = mk(status);
    const coin = 8;
    const widths = (): number => a.width + 14 + b.width + 6 + coin * 2 + 3 + n.width + 14 + c.width;
    // Longer languages: shrink the row to the smallest text size so it clears the radio dot and the edge.
    if (widths() > 292) for (const t of [a, b, n, c]) t.setFontSize(10);
    const total = widths();
    let x = WIDTH / 2 - total / 2;
    a.x = x;
    x += a.width + 14;
    b.x = x;
    x += b.width + 6;
    const g = this.add.graphics().setAlpha(alpha);
    drawCoin(g, x + coin, cy, coin);
    this.dyn.push(g);
    x += coin * 2 + 3;
    n.x = x;
    x += n.width + 14;
    c.x = x;
  }

  private tip: Phaser.GameObjects.GameObject[] = [];

  /** A speech bubble above a trophy; it goes away after a moment or with the next touch on a trophy. */
  private trophyTip(cx: number, on640: number, text: string): void {
    const bottom = spreadAt(this, on640);
    for (const o of this.tip) o.destroy();
    const t = themeText(this, 0, 0, text, { size: 11, color: TC.white, font: 'display', align: 'center' }).setDepth(9501);
    const w = t.width + 20;
    const h = t.height + 12;
    const x = Math.max(8 + w / 2, Math.min(WIDTH - 8 - w / 2, cx));
    const top = bottom - 8 - h;
    t.setPosition(x, top + h / 2);
    const g = this.add.graphics().setDepth(9500);
    g.fillStyle(TC.navy, 0.96).fillRoundedRect(x - w / 2, top, w, h, 8);
    g.fillTriangle(cx - 6, top + h - 1, cx + 6, top + h - 1, cx, top + h + 7);
    g.lineStyle(2, TC.orange, 1).strokeRoundedRect(x - w / 2, top, w, h, 8);
    this.tip = [g, t];
    for (const o of this.tip) this.dyn.push(o);
    const mine = this.tip;
    this.tweens.add({ targets: mine, alpha: { from: 0, to: 1 }, duration: 120 });
    this.time.delayedCall(2600, () => {
      if (this.tip !== mine) return;
      this.tweens.add({ targets: mine, alpha: 0, duration: 200, onComplete: () => { for (const o of mine) o.destroy(); } });
    });
  }

  private redraw(): void {
    this.tip = [];
    for (const o of this.dyn) {
      this.tweens.killTweensOf(o);
      o.destroy();
    }
    this.dyn = [];
    const p = getSave().profile;
    const c = p.career;
    const level = levelOf(p.xp);
    const before = this.children.length;
    screenHeader(this, 'Career', { onBack: () => this.scene.start('TitleScene'), coins: p.coins });
    this.dyn.push(...this.children.list.slice(before));

    // Season card
    const sc = this.add.graphics().setPosition(12, 68);
    drawCard(sc, WIDTH - 24, 56, { radius: 14 });
    this.dyn.push(sc);
    this.label(26, 84, T('SEASON {0}   WEEK {1}/{2}', c.season, c.week, WEEKS), 16, TC.navy, 0, true);
    this.label(26, 106, T('RANKING #{0}  TITLES {1}', positionOf(c), c.titles), 11, TC.sub, 0);
    this.label(WIDTH - 26, 84, T('LEVEL {0}', level), 13, TC.orange, 1, true);
    const partner = partnerById(c.partnerId);
    // The partner is chosen between tournaments only.
    const lockedPartner = tournamentActive(p);
    const pText = T('WITH {0}', (partner?.name ?? '-').toUpperCase());
    const pw = Math.max(80, pText.length * 7.2 + 16);
    this.button(WIDTH - 26 - pw / 2, 104, pw, 22, pText, 11, lockedPartner ? 'secondary' : 'blue', () => {
      if (!lockedPartner) this.scene.start('PartnerScene');
    }, lockedPartner);
    // a partner the level has opened and the player has not looked at: a pulsing star on the button
    if (!lockedPartner && newPartners(c, level).length > 0) {
      const st = this.add.graphics().setDepth(10).setPosition(WIDTH - 26 - 3, 113);
      drawIcon(st, 'star', 0, 0, 18, TC.gold);
      this.tweens.add({ targets: st, scale: 1.25, duration: 520, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
      this.dyn.push(st);
    }
    this.button(WIDTH - 26 - pw - 6 - 27, 104, 54, 22, 'RANKS', 11, 'blue', () => this.scene.start('RankingScene'));

    // The week's tournaments on the map (a touch opens the full map, with the other weeks). The map takes what the events below leave:
    // the longer, the better (a week with six events gets the shortest one).
    const ROW = 45;
    const trophies = lastTrophies(c.history);
    const below = c.active ? 100 : 16 + eventsOfWeek(c.week).length * ROW + 54 + (trophies.length > 0 ? 36 : 0);
    const mapH = Math.max(112, Math.min(176, 636 - 132 - 8 - below));
    const mapCard = { x: 12, y: 132, w: WIDTH - 24, h: mapH };
    this.dyn.push(...drawWeekMap(this, eventsOfWeek(c.week), mapCard, true));
    const mapHit = this.add.zone(mapCard.x, mapCard.y, mapCard.w, mapCard.h).setOrigin(0, 0).setInteractive({ useHandCursor: true });
    mapHit.on('pointerup', () => this.scene.start('MapScene'));
    this.dyn.push(mapHit);
    const full = this.label(mapCard.x + mapCard.w - 10, mapCard.y + mapCard.h - 10, 'FULL MAP >', 10, TC.navy, 1, true);
    full.setStroke('#ffffff', 3);

    let y = mapCard.y + mapH + 10;
    if (c.active) {
      const b = activeBracket(p);
      this.label(WIDTH / 2, y, 'TOURNAMENT IN PROGRESS', 13, TC.onBg, 0.5, true);
      this.button(WIDTH / 2, y + 38, 336, 52, T('CONTINUE: {0}', b ? b.division.name.toUpperCase() : ''), 16, 'primary', () => this.scene.start('BracketScene'));
      y += 90;
    } else {
      // A week without a tournament: the training camp (minigames) is the first thing to see, big, with SKIP THIS WEEK beside it.
      const tries = campNow(p).triesLeft;
      this.button(WIDTH / 2 - 52, y + 22, 232, 44, T('TRAINING CAMP ({0})', tries), 15, 'blue', () => this.scene.start('CampScene'));
      if (tries > 0) {
        const st = this.add.graphics().setDepth(10).setPosition(WIDTH / 2 - 52 + 116 - 6, y + 4);
        drawIcon(st, 'star', 0, 0, 22, TC.gold);
        this.tweens.add({ targets: st, scale: 1.25, duration: 520, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
        this.dyn.push(st);
      }
      this.button(WIDTH - 12 - 52, y + 22, 100, 34, 'SKIP THIS WEEK', 10, 'secondary', () => {
        this.scene.pause();
        this.scene.launch('ConfirmScene', {
          under: this.scene.key,
          title: 'SKIP THIS WEEK?',
          text: 'You sit this week out: no tournament, no entry fee. The calendar moves on and this week\'s events are gone for good.',
          yes: 'YES, SKIP IT',
          no: 'GO BACK',
          event: 'skip-confirmed',
        });
      });
      y += 54;
      this.label(WIDTH / 2, y, T('THIS WEEK\'S EVENTS'), 13, TC.onBg, 0.5, true);
      y += 12;
      for (const e of eventsOfWeek(c.week)) {
        // the tournament's start shows this city: fetch its picture now, while the player reads the calendar
        preloadCityBackdrop(this, e.city);
        const problem = entryCheck(p, e);
        const div = divisionById(e.division)!;
        const enter = (): void => {
          const next = enterEvent(getSave().profile, e.id, Math.floor(Math.random() * 1e9));
          if (!next) return;
          updateSave((d) => ({ ...d, profile: next }));
          this.scene.start('BracketScene', { fresh: true });
        };
        const name = this.button(WIDTH / 2, y + 20, 336, 40, eventName(e).toUpperCase(), 12, problem ? 'secondary' : 'primary', () => {
          if (problem) return;
          // once a week: the camp tries of this week are still unused and do not carry over
          const now = getSave().profile;
          if (shouldNudgeCamp(now)) {
            updateSave((d) => ({ ...d, profile: markCampNudged(d.profile) }));
            this.scene.pause();
            this.scene.launch('ConfirmScene', {
              under: this.scene.key,
              title: 'TRAINING CAMP FIRST?',
              text: T('You have {0} camp tries this week. They do not carry over to the next week.', campNow(now).triesLeft),
              yes: 'ENTER ANYWAY',
              no: 'TRAIN FIRST',
              event: 'enter-anyway',
              titleColor: TC.orange,
              onYes: enter,
              onNo: () => this.scene.start('CampScene'),
            });
            return;
          }
          enter();
        }, !!problem);
        name.y = y + 12;
        this.feeRow(y + 28, div.draw, div.fee, problem ? problemText(problem) : 'TAP TO ENTER', problem ? TC.navy : TC.white, problem ? 0.75 : 1);
        // the colour of its dot on the map
        const sw = this.add.graphics();
        sw.fillStyle(0xffffff, 1).fillCircle(30, y + 20, 7);
        sw.fillStyle(courtColour(e.city), problem ? 0.5 : 1).fillCircle(30, y + 20, 5);
        sw.lineStyle(2, TC.navy, problem ? 0.5 : 1).strokeCircle(30, y + 20, 7);
        this.dyn.push(sw);
        y += ROW;
      }
    }

    // the last trophies: the cups of the last tournaments won, small, in a row
    if (trophies.length > 0) {
      this.label(20, y + 22, 'LAST TROPHIES', 11, TC.onBg, 0, true);
      trophies.forEach((cup, i) => {
        const x = 128 + i * 36;
        const t = bakedShape(this, x, y + 6, 32, 34, (g) => drawCup(g, 16, 19, 32, cup.division, 'gold', cityAccent(cup.city), cup.symbol));
        this.dyn.push(t.rt);
        // a touch shows what it was won for
        const hit = this.add.zone(x - 2, y + 2, 36, 40).setOrigin(0, 0).setInteractive({ useHandCursor: true });
        hit.on('pointerup', () => this.trophyTip(x + 16, y + 4, T('{0}\nCHAMPION · SEASON {1}', cup.name.toUpperCase(), cup.season)));
        this.dyn.push(hit);
      });
    }
    spread(this);
  }
}
