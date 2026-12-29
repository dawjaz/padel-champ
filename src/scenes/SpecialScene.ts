import Phaser from 'phaser';
import { T } from '../i18n';
import { HD_SCALE, WIDTH } from '../config';
import { SHOTS, SPECIALS } from '../game/catalog';
import type { ShotDef } from '../game/types';
import { heroLook, levelOf } from '../career/profile';
import { courtKey, MOVES, paintMove, type Move } from '../art/specialMoves';
import { sfx } from '../audio';
import { getSave } from '../save';
import { applyLightScreen, drawCard, makeThemeButton, screenHeader, TC, themeText } from '../theme';

interface Tile { sp: ShotDef; move: Move; open: boolean; picture: Phaser.Textures.CanvasTexture; frame: Phaser.GameObjects.Graphics; x: number; y: number }

/** Room for the words under a tile's picture, between the tiles, and for the description above the button. */
const FOOT = 40;
const GAP = 8;
const TILE_W = 163;
const DESC = 46;
/** Pixels of a picture per screen unit. */
const SHARP = HD_SCALE;
/** The picture stands still for so long between two strokes (ms). */
const REST = 650;

/**
 * The hero's special shots as tiles: himself in the middle of each one, its name and its price. The chosen tile plays its shot over and over and
 * says below what it is for; the others stand still. Unlocked by level and all kept; every one can be tried on the Practice Court.
 */
export class SpecialScene extends Phaser.Scene {
  private tiles: Tile[] = [];
  private chosen: Tile | null = null;
  private ms = 0;
  /** Goes on for ever: the stands and the lights do not start again with the stroke. */
  private clock = 0;
  private about!: Phaser.GameObjects.Text;

  constructor() {
    super('SpecialScene');
  }

  create(): void {
    const f = applyLightScreen(this);
    screenHeader(this, 'Special shot', { onBack: () => this.scene.start('CharacterScene') });
    const buttonY = f.safeBottom - 26;
    makeThemeButton(this, WIDTH / 2, buttonY, 300, 42, 'TRY THEM ON THE PRACTICE COURT', () => this.scene.start('MatchScene', { practice: 'court', career: null }), 'blue', 14);
    const top = f.head + 10;
    const descY = buttonY - 26 - DESC;
    const h = Math.min(196, (descY - top - 3 * GAP) / 3);
    const spare = (descY - top - 3 * (h + GAP)) / 2;
    this.about = themeText(this, WIDTH / 2, descY + DESC / 2 - spare * 0.5, '', { size: 11, color: TC.white, align: 'center', wrap: WIDTH - 36 });
    const profile = getSave().profile;
    const level = levelOf(profile.xp);
    const look = heroLook(profile);
    this.tiles = [...SPECIALS]
      .sort((a, b) => (a.unlockLevel ?? 0) - (b.unlockLevel ?? 0))
      .map((sp, i) => {
        const open = level >= (sp.unlockLevel ?? 0);
        const x = i % 2 === 0 ? 12 : WIDTH - 12 - TILE_W;
        const y = top + spare * 0.5 + Math.floor(i / 2) * (h + GAP);
        const frame = this.add.graphics().setPosition(x, y);
        const ph = h - FOOT;
        const key = `special:${sp.id}`;
        if (this.textures.exists(key)) this.textures.remove(key);
        const picture = this.textures.createCanvas(key, Math.round((TILE_W - 6) * SHARP), Math.round(ph * SHARP))!;
        this.add.image(x + 3, y + 3, key).setOrigin(0, 0).setScale(1 / SHARP);
        const name = themeText(this, x + 9, y + h - 27, sp.name.toUpperCase(), { size: 14, font: 'display', color: open ? TC.navy : 0x66768a, origin: [0, 0.5] });
        if (name.width > TILE_W - 18) name.setScale((TILE_W - 18) / name.width);
        const base = SHOTS.find((s) => s.id === sp.base);
        const cost = themeText(this, x + 9, y + h - 11, T('{0} · COSTS {1} G', base ? T(base.name).toUpperCase() : '', sp.cost), { size: 9, font: 'display', color: TC.orange, origin: [0, 0.5] });
        if (cost.width > TILE_W - 18) cost.setScale((TILE_W - 18) / cost.width);
        if (!open) {
          const t = themeText(this, x + TILE_W - 13, y + 15, T('LEVEL {0}', sp.unlockLevel), { size: 11, font: 'display', color: TC.white, origin: [1, 0.5] }).setDepth(3);
          this.add.graphics().setDepth(2).fillStyle(TC.navyDark, 0.85).fillRoundedRect(t.x - t.width - 7, y + 6, t.width + 14, 18, 9);
        }
        const tile: Tile = { sp, move: MOVES[sp.id], open, picture, frame, x, y };
        this.paint(tile, look, 0, false);
        this.add.zone(x, y, TILE_W, h).setOrigin(0, 0).setInteractive({ useHandCursor: true }).on('pointerdown', () => { sfx('select'); this.choose(tile, h); });
        return tile;
      });
    const newest = [...this.tiles].reverse().find((t) => t.open) ?? this.tiles[0];
    this.chosen = null;
    this.choose(newest, h);
  }

  private choose(tile: Tile, h: number): void {
    const look = heroLook(getSave().profile);
    if (this.chosen && this.chosen !== tile) this.paint(this.chosen, look, 0, false);
    this.chosen = tile;
    this.ms = tile.move.from;
    for (const t of this.tiles) {
      const on = t === tile;
      drawCard(t.frame, TILE_W, h, { radius: 13, fill: on ? 0xfff4cf : t.open ? TC.white : 0xe6ebf1, stroke: on ? 0xffb400 : TC.navy });
    }
    const desc = (tile.sp as ShotDef & { desc?: string }).desc ?? '';
    this.about.setText(T(desc).replace(/^(Special|Especial)\. /, ''));
  }

  private paint(t: Tile, look: ReturnType<typeof heroLook>, ms: number, live: boolean): void {
    const g = t.picture.getContext();
    const { width: w, height: h } = t.picture;
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.clearRect(0, 0, w, h);
    g.save();
    g.beginPath();
    if (typeof g.roundRect === 'function') g.roundRect(0, 0, w, h, [10 * SHARP, 10 * SHARP, 3 * SHARP, 3 * SHARP]);
    else g.rect(0, 0, w, h);
    g.clip();
    const court = courtKey(t.move.court);
    paintMove(g, w, h, look, t.move, ms, live, t.open, this.textures.exists(court) ? (this.textures.get(court).getSourceImage() as CanvasImageSource) : null, live ? this.clock : 1234);
    g.restore();
    t.picture.refresh();
  }

  update(_time: number, dt: number): void {
    const t = this.chosen;
    if (!t) return;
    this.clock += Math.min(50, dt);
    this.ms += Math.min(50, dt) * 0.8;
    if (this.ms > t.move.to + REST) this.ms = t.move.from;
    this.paint(t, heroLook(getSave().profile), Math.min(this.ms, t.move.to), true);
  }
}
