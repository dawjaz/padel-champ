import type Phaser from 'phaser';
import type { BodyPose } from '../art/bodyDynamics';
import type { PoseSpec } from '../art/toon/character';
import type { Gaze } from '../art/running';
import { project } from '../art/camera';
import { replaySound, perfectSound, sfx } from '../audio';
import { HD_SCALE, WIDTH } from '../config';
import { rhythm } from '../haptics';
import { T } from '../i18n';
import { DISPLAY } from '../theme';
import { ARENA_MARGIN, PLAYER_HEIGHT_M } from '../view';

/** A player in one frame of the match. */
export interface PlayerFrame<F extends string = string> { x: number; z: number; lift: number; facing: F; turn: number | null; gaze: Gaze | null; pose: PoseSpec; look: BodyPose }
export interface Frame<F extends string = string> { t: number; ball: { x: number; z: number; h: number }; players: Record<string, PlayerFrame<F>> }

/** What the match does for a replay: it draws a frame of the past with its own players and its own ball. */
export interface ReplayHost<F extends string = string> {
  scene: Phaser.Scene;
  ui: Phaser.Cameras.Scene2D.Camera;
  h: number;
  hero: string;
  showPlayers: (players: Record<string, PlayerFrame<F>>) => void;
  showBall: (b: { x: number; z: number; h: number }, trail: boolean) => void;
  /** Moves the drawn ball (and the newest end of its trail) to a point of the picture. */
  nudgeBall: (x: number, y: number) => void;
  /** At the blow the ball is on the far side of the hero's racket: from here on he covers it. */
  ballBehind: () => void;
  ballAt: () => { x: number; y: number };
  /** Where the ball meets the hero's racket in the picture. */
  racketAt: () => { x: number; y: number };
  /** The hero's ball comes down there. */
  landed: (p: { x: number; y: number; scale: number }) => void;
}
export interface ReplayInfo { title: string; kmh: number; hitAt: number; landAt: number; /** When a ball somebody ran after came down outside (0: nobody did): the replay follows it so far. */ downAt: number; perfect: boolean }

/** So much of the match is remembered (ms). */
const KEEP_MS = 6000;
const BEFORE_MS = 520;
const AFTER_MS = 620;
/** A touch skips it, but not the touch that was still on its way when it began. */
const SKIP_AFTER_MS = 350;
const FADE: [number, number, number, number] = [200, 5, 14, 24];
const lerp = (a: number, b: number, u: number): number => a + (b - a) * u;
const clamp = (v: number, a: number, b: number): number => Math.max(a, Math.min(b, v));
const mixFrame = <F extends string>(a: PlayerFrame<F>, b: PlayerFrame<F>, u: number): PlayerFrame<F> => ({ ...a, x: lerp(a.x, b.x, u), z: lerp(a.z, b.z, u), lift: lerp(a.lift, b.lift, u) });

/** Remembers the last seconds of the match and shows the hero's winning shot again, slowly and from close up. */
export class Replay<F extends string = string> {
  private frames: Frame<F>[] = [];
  private run: { t: number; from: number; to: number; i: number; real: number; leftAt: number; hit: boolean; land: boolean; info: ReplayInfo; objs: Phaser.GameObjects.GameObject[]; done: () => void } | null = null;

  constructor(private host: ReplayHost<F>) {}

  get playing(): boolean {
    return this.run !== null;
  }

  record(f: Frame<F>): void {
    this.frames.push(f);
    while (this.frames.length > 0 && this.frames[0].t < f.t - KEEP_MS) this.frames.shift();
  }

  /** Starts it; false when there is nothing to show (then `done` is not called). */
  start(info: ReplayInfo, done: () => void): boolean {
    const F = this.frames;
    if (F.length < 10 || info.hitAt < F[0].t + 60) return false;
    const from = Math.max(F[0].t, info.hitAt - BEFORE_MS);
    const to = Math.min(F[F.length - 1].t, Math.max((info.landAt || info.hitAt + 700) + AFTER_MS, info.downAt ? info.downAt + 160 : 0));
    if (to - from < 400) return false;
    // the match holds the ball on the racket for a beat; slowed down that would show, so here it leaves with the blow
    let leftAt = info.hitAt;
    for (let i = 1; i < F.length; i++) {
      if (F[i].t <= info.hitAt || Math.hypot(F[i].ball.x - F[i - 1].ball.x, F[i].ball.z - F[i - 1].ball.z) < 0.04) continue;
      leftAt = F[i - 1].t;
      break;
    }
    this.run = { t: from, from, to, i: 0, real: 0, leftAt, hit: false, land: false, info, objs: this.frame(info), done };
    this.host.ui.flash(...FADE);
    sfx('select');
    return true;
  }

  /** The cinema bars and their words. */
  private frame(info: ReplayInfo): Phaser.GameObjects.GameObject[] {
    const { scene, h } = this.host;
    const bar = Math.round(h * 0.115);
    const top = scene.add.rectangle(0, -bar, WIDTH, bar, 0x05070d, 1).setOrigin(0, 0).setDepth(10010);
    const foot = scene.add.rectangle(0, h, WIDTH, bar, 0x05070d, 1).setOrigin(0, 0).setDepth(10010);
    scene.tweens.add({ targets: top, y: 0, duration: 260, ease: 'Cubic.easeOut' });
    scene.tweens.add({ targets: foot, y: h - bar, duration: 260, ease: 'Cubic.easeOut' });
    const text = (x: number, y: number, s: string, size: number, color: string, ox: number, max = 200): Phaser.GameObjects.Text => {
      const t = scene.add.text(x, y, T(s), { fontFamily: DISPLAY, resolution: HD_SCALE, fontSize: `${size}px`, color }).setOrigin(ox, 0.5).setDepth(10011).setAlpha(0);
      return t.setScale(Math.min(1, max / Math.max(1, t.width)));
    };
    const words = [
      text(34, bar - 24, 'REPLAY', 18, '#ffffff', 0, 150),
      text(WIDTH - 20, bar - 24, 'TAP TO SKIP', 11, '#9fb3c4', 1, 130),
      text(20, h - bar + 27, info.title.toUpperCase(), 21, '#ffe066', 0, 215),
      text(WIDTH - 20, h - bar + 27, `${info.kmh} km/h`, 21, '#ffffff', 1, 95),
    ];
    scene.tweens.add({ targets: words, alpha: 1, delay: 140, duration: 240 });
    const dot = scene.add.circle(22, bar - 24, 5, 0xff3b30).setDepth(10011);
    scene.tweens.add({ targets: dot, alpha: 0.25, duration: 420, yoyo: true, repeat: -1 });
    const tap = scene.add.zone(0, 0, WIDTH, h).setOrigin(0, 0).setDepth(10020).setInteractive();
    tap.on('pointerdown', () => {
      if (this.run && this.run.real > SKIP_AFTER_MS) this.finish();
    });
    return [top, foot, ...words, dot, tap];
  }

  private finish(): void {
    const r = this.run;
    if (!r) return;
    this.run = null;
    for (const o of r.objs) {
      this.host.scene.tweens.killTweensOf(o);
      o.destroy();
    }
    this.host.showPlayers(this.frames[this.frames.length - 1].players);
    this.host.scene.cameras.main.setRotation(0);
    this.host.ui.flash(...FADE);
    r.done();
  }

  private index(t: number, from = 0): number {
    let i = from;
    while (i < this.frames.length - 2 && this.frames[i + 1].t <= t) i++;
    return i;
  }

  step(delta: number): void {
    const r = this.run;
    if (!r) return;
    const { scene, h, hero } = this.host;
    const F = this.frames;
    r.real += delta;
    // slow on the way in, almost still on the racket, then with the ball
    const speed = Math.abs(r.t - r.info.hitAt) < 60 ? 0.14 : r.t < r.info.hitAt ? 0.5 : r.info.downAt > 0 && r.t > (r.info.landAt || r.info.hitAt) + 350 ? 0.75 : 0.42;
    r.t += Math.min(delta, 50) * speed;
    if (r.t >= r.to) {
      this.finish();
      return;
    }
    r.i = this.index(r.t, r.i);
    const a = F[r.i];
    const b = F[r.i + 1];
    const u = clamp((r.t - a.t) / Math.max(1, b.t - a.t), 0, 1);
    const players: Record<string, PlayerFrame<F>> = {};
    for (const id of Object.keys(a.players)) players[id] = b.players[id] ? mixFrame(a.players[id], b.players[id], u) : a.players[id];
    this.host.showPlayers(players);

    const tb = r.t < r.info.hitAt ? r.t : Math.min(r.t + Math.max(0, r.leftAt - r.info.hitAt), F[F.length - 1].t);
    const j = this.index(tb, r.i);
    const c = F[j].ball;
    const d = F[j + 1].ball;
    const w = Math.hypot(c.x - d.x, c.z - d.z) > 3 ? 0 : clamp((tb - F[j].t) / Math.max(1, F[j + 1].t - F[j].t), 0, 1);
    const ball = { x: lerp(c.x, d.x, w), z: lerp(c.z, d.z, w), h: lerp(c.h, d.h, w) };
    this.host.showBall(ball, r.t > r.info.hitAt);
    // from close up one sees whether the racket meets the ball: around the blow the ball is brought onto its face
    const dt = r.t - r.info.hitAt;
    const near = dt < 0 ? Math.max(0, 1 + dt / 300) : Math.max(0, 1 - dt / 170);
    if (near > 0) {
      const e = near * near * (3 - 2 * near);
      const at = this.host.ballAt();
      const to = this.host.racketAt();
      this.host.nudgeBall(lerp(at.x, to.x, e), lerp(at.y, to.y, e));
      if (dt >= 0 || e > 0.35) this.host.ballBehind();
    }
    if (!r.hit && r.t >= r.info.hitAt) {
      r.hit = true;
      replaySound('hit');
      if (r.info.perfect) perfectSound(0.6);
      rhythm([[0, 'heavy'], [90, 'light']]);
      const at = this.host.ballAt();
      const f = scene.add.circle(at.x, at.y, 7, 0xffe066, 0.9).setDepth(7995);
      scene.tweens.add({ targets: f, scale: 3, alpha: 0, duration: 380, ease: 'Quad.easeOut', onComplete: () => f.destroy() });
    }
    if (!r.land && r.info.landAt > 0 && tb >= r.info.landAt) {
      r.land = true;
      replaySound('floor');
      rhythm([[0, 'light']]);
      const p = project(ball.x, ball.z);
      this.host.landed(p);
      const ring = scene.add.ellipse(p.x, p.y, 14, 6).setStrokeStyle(2, 0xffe066, 1).setDepth(p.y);
      scene.tweens.add({ targets: ring, scale: 3.4, alpha: 0, duration: 620, ease: 'Quad.easeOut', onComplete: () => ring.destroy() });
    }

    // the camera: close to the hero, then away with the ball; it never looks past the edge of the arena
    const me = players[hero];
    const hp = project(me.x, me.z);
    const bp = project(ball.x, ball.z, ball.h);
    const k = clamp(dt / 380, 0, 1);
    const e = k * k * (3 - 2 * k);
    const z = lerp(1.7, lerp(2.15, 1.62, e), Math.min(1, r.real / 260));
    const halfW = WIDTH / 2 / z + 10;
    const halfH = h / 2 / z + 10;
    const cx = clamp(lerp(hp.x + 8, bp.x, e * 0.85), halfW - ARENA_MARGIN, WIDTH + ARENA_MARGIN - halfW);
    const cy = clamp(lerp(hp.y - hp.scale * (PLAYER_HEIGHT_M * 0.61), bp.y + 30, e * 0.8), halfH, h - halfH);
    scene.cameras.main.setZoom(HD_SCALE * z).centerOn(cx, cy).setRotation(lerp(-0.045, 0.02, e));
  }
}
