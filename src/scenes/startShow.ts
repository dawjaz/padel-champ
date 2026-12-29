import Phaser from 'phaser';
import { cheerSound, crowdOoh, crowdSound, hallMurmur, heartbeatSound, impactSound, powerSmashSound } from '../audio';
import { ensureFlatTextures, SHADOW_KEY } from '../art/hdTextures';
import { racketAt } from '../art/human/draw';
import { CLIPS, EASE, SMASH_HIT, type Clip } from '../art/human/clips';
import { READY, solve, type Key, type Pose } from '../art/human/skeleton';
import { jog, jogCycle, STROKES3 } from '../art/human/strokes';
import { lookOf, racketOps } from '../art/toon/character';
import { drawOps, rectPath, shadeHex } from '../art/toon/ops';
import { noHonours } from '../career/honours';
import { heroLook } from '../career/profile';
import { HEIGHT, WIDTH } from '../config';
import { rhythm } from '../haptics';
import { getSave } from '../save';
import type { MenuFrame } from '../screen';
import type { Appearance } from '../game/types';
import { HeroActor } from './heroActor';

export type Variant = 'wall' | 'entrance' | 'tunnel';
/** The two start screens the owner chose (29.12.2026); they take turns, one per launch. */
const TURNS: readonly Variant[] = ['wall', 'tunnel'];
const TURN_KEY = 'portres:start';
/** The test page may ask for one of them. */
export const startVariant: { now: Variant | null } = { now: null };
export function nextVariant(): Variant {
  if (startVariant.now) return startVariant.now;
  let n = 0;
  try {
    n = (Number(localStorage.getItem(TURN_KEY)) || 0) % TURNS.length;
    localStorage.setItem(TURN_KEY, String((n + 1) % TURNS.length));
  } catch {
    n = Math.random() < 0.5 ? 0 : 1; // nothing can be kept: then by chance
  }
  return TURNS[n];
}

const { sin, cos, PI, max, min, exp, abs } = Math;
const smooth = (t: number): number => { const u = max(0, min(1, t)); return u * u * (3 - 2 * u); };
const UNITS = 172; // figure units per metre (art/human/draw.ts)

/**
 * The arena film as a place: its Blender camera (tools/blender/portres_title.py, build_arena) rebuilt, so that whatever stands on the court
 * moves with it. x to the right, y into the court, z up, in metres; the camera drifts round (0, 0.5, 1.5) once in 6 s.
 */
export class Arena {
  phase = 0;
  /** Metres the camera has gone forward from the film's own place. */
  walk = 0;
  /** How much nearer the hall itself looks. */
  near = 0;
  /** The eye's own movement, on top of the film's: right, up. */
  eye = { x: 0, z: 0 };
  constructor(public cover: number) {}
  at(x: number, y: number, z: number): { x: number; y: number; k: number; d: number } {
    const p = this.phase * PI * 2, a = 0.01047 * sin(p), t = 0.0954, F = 391.1 * this.cover;
    const dx = x - 0.18 * sin(p) - this.eye.x, dy = y - 0.5 - 0.1 * sin(p * 2) - this.walk, dz = z - 1.5 - 0.06 * cos(p) - this.eye.z;
    const u = dx * cos(a) + dy * sin(a), d0 = -dx * sin(a) + dy * cos(a), d = max(0.05, d0 * cos(t) + dz * sin(t)), v = dz * cos(t) - d0 * sin(t);
    return { x: WIDTH / 2 + (F * u) / d, y: HEIGHT / 2 - (F * v) / d, k: F / d, d };
  }
}

/** Ready, seen from the front: the racket lower than in a match, so that it does not cover his face. */
const WAIT: Pose = { ...READY, rh: [-0.15, 0.95, 0.33], R: [0.42, 0.55, 0.72], n: [0.84, -0.50, -0.10], lh: [0.12, 1.02, 0.40] };

export interface Show { update(dt: number): void; tap(): void }
interface Stage { scene: Phaser.Scene; arena: Arena; frame: MenuFrame; calm: boolean; leave: (ms: number) => void; logo: Phaser.GameObjects.Image; hush: () => void }

const lookNow = (): Appearance => heroLook(getSave().profile);
/** In the tunnel the kit and the racket are seen from very close: until he has chosen a look of his own he comes out in Marea with the Ola (the owner's choice). */
const lookInTunnel = (): Appearance => {
  const p = getSave().profile, w = p.wardrobe;
  if (p.honours.kit !== noHonours().kit) return heroLook(p); // a kit won with a title is his own look as well
  return heroLook({ ...p, wardrobe: { ...w, outfit: w.outfit ?? 'marea', racket: w.racket ?? 'ola' } });
};

/** A player on the court of the film: stands at (x, y) metres, as big as he is there. */
class Standing {
  readonly actor: HeroActor;
  private shadow: Phaser.GameObjects.Image;
  constructor(private s: Stage, look: Appearance, public x: number, public y: number, depth = 10) {
    this.shadow = s.scene.add.image(0, 0, SHADOW_KEY).setAlpha(0.45).setDepth(depth - 1);
    this.actor = new HeroActor(s.scene, look, 0, 0, 330, depth, 2);
  }
  update(dt: number): void {
    const p = this.s.arena.at(this.x, this.y, 0), a = this.actor, k = p.k / UNITS;
    a.x = p.x; a.y = p.y; a.setHeight(k * 330);
    a.update(dt);
    const up = a.motion.jump;
    this.shadow.setPosition(p.x, p.y + 3 * k).setDisplaySize(p.k * (0.78 - up), p.k * (0.16 - up * 0.2)).setAlpha(0.45 - up);
  }
  destroy(): void { this.actor.destroy(); this.shadow.destroy(); }
}

const at0 = (k: Key[], by: number): Key[] => k.map(([t, p]) => [t * by, p]);

/** Legs that go with the ground: the phase moves with the metres he really covers. */
class Runner {
  private ph = 0.1;
  effort = 0;
  private jogs = jog(0.1, 0);
  constructor(private actor: HeroActor) {}
  get pose(): Pose { return this.jogs.pose; }
  /** `way`: metres covered in this frame, `v`: metres a second. True when a foot has just come down. */
  go(way: number, v: number): boolean {
    this.effort = max(0, min(1, (v - 0.6) / 2.6));
    const was = Math.floor(this.ph * 2);
    this.ph += abs(way) / jogCycle(this.effort);
    this.jogs = jog(this.ph, this.effort);
    const m = this.actor.motion;
    m.toes = this.jogs.pitch;
    m.air = this.jogs.air;
    return Math.floor(this.ph * 2) !== was;
  }
}

// ------------------------------------------------------------------ 1. he plays against the glass you stand behind

/** One stroke: when the racket meets the ball (seconds into the clip) and the clip itself. */
const stroke = (a: string, bend = 0): { hit: number; clip: Clip; pose: Pose } => {
  const S = STROKES3, h = { ...S[`${a}Hit`], h: S[`${a}Hit`].h - bend };
  return { hit: 0.44, pose: h, clip: { keys: [[0, WAIT], [0.25, { ...S[`${a}Prep`], h: S[`${a}Prep`].h - bend }], [0.44, h], [0.58, S[`${a}Follow`]], [0.98, WAIT]], moods: [[0.15, 'focus'], [0.7, 'smile']] } };
};
/** The swing starts this much later than the clip says (s): measured, so that the racket is at the ball in the very frame of the hit. */
const LEAD = 0.035;
const DRIVES = [stroke('fh'), stroke('bhv'), stroke('fhv'), stroke('bh'), stroke('ov')];

class WallShow implements Show {
  private hero: Standing;
  private ball: Phaser.GameObjects.Image;
  private ballShadow: Phaser.GameObjects.Image;
  private pane: Phaser.GameObjects.Graphics;
  private spin = 0;
  /** The ball: from, to (metres; the glass end is held to the camera), seconds, how high its arc is. */
  private fly = { a: [0, 0, 0], b: [0, 0, 0], t: 0, len: 1, arc: 0, out: false };
  private next = 0;
  private want = 0;
  private meet = 0;
  private struck = true;
  private hits = 0;
  private bounce = 9;
  private end: 'no' | 'wait' | 'smash' | 'gone' = 'no';
  private shine = 0;
  private readonly HOME = 3.55;
  constructor(private s: Stage) {
    const { scene } = s;
    this.hero = new Standing(s, lookNow(), 0, this.HOME);
    this.ballShadow = scene.add.image(0, 0, SHADOW_KEY).setDepth(9).setAlpha(0.3);
    this.ball = scene.add.image(0, 0, 'start:ball').setDepth(30);
    this.pane = scene.add.graphics().setDepth(28);
    const m = this.hero.actor.motion;
    // light on his toes between the strokes
    m.base = () => { const u = sin(m.t * 9.5); return { ...WAIT, h: WAIT.h + 0.012 * u, ly: max(0, u) * 0.012, ry: max(0, -u) * 0.012 }; };
    this.toHero();
    this.hero.update(16);
  }
  private glassPoint(): number[] { return [((this.hits * 0.37 + 0.2) % 1) * 0.16 - 0.08 - this.want * 0.12, 0, 0]; }
  /** Where the middle of the racket is at the hit, from his feet (metres). */
  private reach(pose: Pose, jump = 0): { x: number; z: number } {
    const f = racketAt(solve(pose, { jump, female: lookNow().gender === 'female' }), 0).face;
    return { x: (f[0] - 100) / UNITS, z: (334 - f[1]) / UNITS };
  }
  /** Off the glass and back to him: where it comes decides where he goes. */
  private toHero(): void {
    const n = this.hits % DRIVES.length;
    this.next = n;
    this.want = 0;
    const r = this.reach(DRIVES[n].pose);
    // where he meets the ball: always so far from the edge that the whole racket is in the picture, wherever the camera will have drifted by then
    const A = this.s.arena, now = A.phase, half = 0.27;
    let lo = -9, hi = 9;
    for (const u of [0.05, 0.1, 0.16, 0.22]) {
      A.phase = now + u;
      const a = A.at(0, this.HOME - 0.35, r.z), m = (WIDTH / 2 - 8) / a.k, mid = (WIDTH / 2 - a.x) / a.k;
      lo = max(lo, mid - m + half); hi = min(hi, mid + m - half);
    }
    A.phase = now;
    // the swing goes on past the ball: its start and its end have to fit in as well
    const xs = DRIVES[n].clip.keys.slice(1, 4).map(([, p]) => this.reach(p).x), left = lo - Math.min(...xs), right = hi - Math.max(...xs);
    const like = [-0.62, 0.6, -0.4, 0.66, -0.12][n] - r.x;
    this.want = left > right ? (left + right) / 2 : max(left, min(right, like));
    this.meet = r.x;
    const from = this.fly.out ? this.fly.b : this.glassPoint();
    this.fly = { a: from, b: [this.want + r.x, this.HOME - 0.35, r.z], t: 0, len: 0.92, arc: n === 4 ? 0.5 : 0.24, out: false };
    this.struck = false;
  }
  private toGlass(from: number[], len: number, arc: number, to?: number[]): void {
    this.fly = { a: from, b: to ?? this.glassPoint(), t: 0, len, arc, out: true };
  }
  tap(): void {
    if (this.end !== 'no') { this.s.leave(140); return; }
    this.s.hush();
    hallMurmur(1, 0.4);
    rhythm([[0, 'medium']]);
    this.end = 'wait';
    if (!this.fly.out) this.smash();
  }
  /** The ball goes up, he loads, jumps, and it comes at you. */
  private smash(): void {
    this.end = 'smash';
    const hop = CLIPS.smash.hops![0], u = (SMASH_HIT - hop[0]) / hop[1], jump = 4 * u * (1 - u) * hop[2];
    const pose = CLIPS.smash.keys.find(([t]) => abs(t - SMASH_HIT) < 1e-6)![1], r = this.reach(pose, jump), p = this.here();
    this.want = 0;
    const by = 0.86; // a little quicker than in the menu: you have already touched the screen
    this.hero.actor.play({ ...CLIPS.smash, keys: [...at0(CLIPS.smash.keys, by).slice(0, -1), [1.3, WAIT]], hops: [[hop[0] * by, hop[1] * by, hop[2]]], moods: [[0, 'focus'], [0.45, 'effort'], [0.9, 'grin']] });
    this.fly = { a: p, b: [this.hero.x + r.x, this.HOME - 0.2, r.z], t: 0, len: SMASH_HIT * by, arc: 0.55, out: false };
    this.struck = true;
  }
  /** The ball now, in metres. */
  private here(): number[] {
    const f = this.fly, u = min(1, f.t / f.len), A = this.end3(f.a, f.out ? 0 : 1), B = this.end3(f.b, f.out ? 1 : 0);
    return [A[0] + (B[0] - A[0]) * u, A[1] + (B[1] - A[1]) * u, A[2] + (B[2] - A[2]) * u + 4 * u * (1 - u) * f.arc];
  }
  /** The glass is where you stand: 40 cm in front of the camera, wherever that has drifted. */
  private end3(p: number[], glass: number): number[] {
    if (!glass || p[1] > 0.1) return p;
    const q = this.s.arena.phase * PI * 2;
    return [p[0] + 0.18 * sin(q), 0.9 + 0.1 * sin(q * 2), 1.42 + p[2]];
  }
  private hitGlass(): void {
    const p = this.here(), o = this.s.arena.at(p[0], p[1], p[2]), { scene } = this.s;
    this.bounce = 0;
    if (this.end === 'smash') { this.crack(o.x, o.y); return; }
    this.shine = 1;
    impactSound('glass', 0.3);
    this.ring(o.x, o.y, 46, 0.6);
    // the mark a ball leaves on the glass
    const mark = scene.add.image(o.x, o.y, 'start:mark').setDepth(27).setDisplaySize(62, 62).setAlpha(0.2).setAngle(this.hits * 71);
    scene.tweens.add({ targets: mark, alpha: 0, duration: 2600, ease: 'Quad.easeIn', onComplete: () => mark.destroy() });
    this.hits++;
    if (this.end === 'wait') this.smash();
    else this.toHero();
  }
  private ring(x: number, y: number, r: number, a: number): void {
    const { scene } = this.s;
    const g = scene.add.graphics({ x, y }).setDepth(28);
    g.lineStyle(3, 0xe9f6ff, a).strokeCircle(0, 0, r);
    g.setScale(0.6);
    scene.tweens.add({ targets: g, scale: 1.9, alpha: 0, duration: 420, ease: 'Quad.easeOut', onComplete: () => g.destroy() });
  }
  private crack(x: number, y: number): void {
    const { scene, calm } = this.s;
    this.end = 'gone';
    impactSound('glass', 1);
    crowdOoh('full');
    crowdSound('showy');
    rhythm([[0, 'heavy'], [70, 'medium']]);
    this.shine = 2;
    this.ring(x, y, 60, 1);
    const c = scene.add.image(x, y, 'brand_cracks').setDepth(29).setScale(0.28).setAlpha(1);
    scene.tweens.add({ targets: c, scale: 1.05, duration: 130, ease: 'Quad.easeOut' });
    // splinters fall towards you
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * PI * 2 + (i % 3) * 0.2, d = 60 + ((i * 53) % 90), g = scene.add.graphics({ x: x + cos(a) * 16, y: y + sin(a) * 16 }).setDepth(31), q = 5 + ((i * 7) % 9);
      g.fillStyle(0xdff2ff, 0.85).fillTriangle(-q, q * 0.6, q * 0.9, q * 0.4, q * 0.1, -q);
      scene.tweens.add({ targets: g, x: x + cos(a) * d * 1.5, duration: 620, ease: 'Quad.easeOut' });
      scene.tweens.add({ targets: g, y: y + sin(a) * d + 330, angle: i % 2 ? 260 : -260, scale: 1.7, duration: 620, ease: 'Quad.easeIn', onComplete: () => g.destroy() });
    }
    if (!calm) scene.cameras.main.shake(220, 0.012);
    scene.time.delayedCall(430, () => this.s.leave(220));
  }
  update(dt: number): void {
    const f = this.fly, s = dt / 1000, h = this.hero, m = h.actor.motion;
    f.t += s;
    this.bounce += s;
    // he goes there in time and is still when he hits
    const dx = this.want - h.x, v = max(-1.5, min(1.5, dx * 6.5));
    const vx = m.go.x + (v - m.go.x) * (1 - exp(-s * 14));
    m.go.x = abs(vx) < 0.02 && abs(dx) < 0.01 ? 0 : vx;
    h.x += m.go.x * s;
    // the last stretch: ball and racket meet, even if he is a few centimetres short
    if (!f.out && this.end === 'no') f.b[0] = this.want + this.meet + (h.x - this.want) * smooth(f.t / f.len);
    const d = DRIVES[this.next];
    // (the frame that starts the clip already moves it on)
    if (!f.out && !this.struck && f.len - f.t <= d.hit - LEAD) { this.struck = true; h.actor.play(d.clip); }
    if (this.end === 'gone') { this.ball.setVisible(false); this.ballShadow.setVisible(false); }
    else if (f.t >= f.len) {
      if (f.out) this.hitGlass();
      else {
        const p = this.here();
        if (this.end === 'smash') { powerSmashSound(); rhythm([[0, 'heavy']]); this.toGlass(p, 0.2, 0, [0.02, 0, 0.1]); }
        else { impactSound(this.next === 0 || this.next === 3 ? 'hit_flat' : 'hit_volley', 0.3); this.toGlass(p, 0.46, 0.05); }
      }
    }
    h.update(dt);
    const w = this.here(), o = this.s.arena.at(w[0], w[1], w[2]), size = o.k * (0.07 + 0.052 * smooth((o.d - 0.4) / 1.6)); // (true to life the ball is lost against his big drawn racket)
    // he looks at it, quietly
    const hd = this.s.arena.at(h.x, h.y, 1.66);
    m.watch = [max(-0.7, min(0.7, (o.x - hd.x) / 150)), max(-0.8, min(0.6, (o.y - hd.y) / 170))];
    this.spin += dt * 0.35;
    // flat for a moment against the glass
    const flat = this.bounce < 0.09 ? 1 + 0.16 * (1 - this.bounce / 0.09) : 1;
    this.ball.setPosition(o.x, o.y).setDisplaySize(size * flat, size * flat).setAngle(this.spin);
    const g = this.s.arena.at(w[0], w[1], 0);
    this.ballShadow.setPosition(g.x, g.y).setDisplaySize(g.k * 0.13, g.k * 0.03).setAlpha(max(0, 0.34 - w[2] * 0.08));
    this.glass(dt);
  }
  /** The pane itself: two long reflections that live up when it is hit. */
  private glass(dt: number): void {
    this.shine = max(0, this.shine - dt / 260);
    const g = this.pane.clear(), a = 0.035 + min(1, this.shine) * 0.075, sway = sin(this.s.arena.phase * PI * 2) * 14, T = this.s.frame.top, B = this.s.frame.bottom;
    for (const [x, w] of [[40, 46], [104, 12], [300, 26]]) {
      const x0 = x + sway;
      g.fillStyle(0xdff2ff, a).fillPoints([{ x: x0 + 150, y: T }, { x: x0 + 150 + w, y: T }, { x: x0 - 110 + w, y: B }, { x: x0 - 110, y: B }] as Phaser.Math.Vector2[], true);
    }
  }
}

// ------------------------------------------------------------------ 2. his entrance

const twirl = (t: number, base: Pose): Pose => {
  // the grip rolls in the fingers: two turns, a stop
  const u = (t % 5.2) / 0.75;
  if (u > 1) return base;
  const a = smooth(u) * PI * 4, n: Pose['n'] = [cos(a) * 0.93, -0.3, sin(a)];
  return { ...base, n, on: base.on * (1 - smooth(u * 8) * (1 - smooth((u - 0.85) / 0.15))), lh: [0.17, 1.02, 0.34] };
};
class EntranceShow implements Show {
  private hero: Standing;
  private state: 'run' | 'set' | 'live' | 'go' = 'run';
  private t = 0;
  private legs: Runner;
  private v = 3.3;
  private act = 0;
  private nextAct = 2.6;
  private loud = 0.45;
  private flashes = 0;
  private readonly HOME = 3.55;
  constructor(private s: Stage) {
    this.hero = new Standing(s, lookNow(), 0.55, 11.6);
    const m = this.hero.actor.motion;
    this.legs = new Runner(this.hero.actor);
    this.legs.go(0, this.v);
    m.runs = true;
    m.base = () => {
      if (this.state === 'run') return this.legs.pose;
      const u = sin(m.t * 8.4), low: Pose = { ...WAIT, h: WAIT.h + 0.03 + 0.02 * u, ly: max(0, u) * 0.03, ry: max(0, -u) * 0.03 };
      return twirl(m.t, low);
    };
    m.go.x = 0;
    cheerSound();
    this.hero.update(16);
    s.scene.input.on('pointermove', (p: Phaser.Input.Pointer) => { const f = this.s.scene.cameras.main.getWorldPoint(p.x, p.y); m.watch = [max(-0.6, min(0.6, (f.x - 180) / 200)), max(-0.5, min(0.5, (f.y - 320) / 300))]; });
  }
  tap(): void {
    if (this.state === 'go') { this.s.leave(140); return; }
    this.s.hush();
    this.state = 'go';
    this.t = 0;
    const h = this.hero, m = h.actor.motion;
    m.runs = false;
    m.go.x = 0;
    if (h.y > this.HOME + 0.4) h.y = min(h.y, 5.2);
    // his own shout: the fist, straight to you
    const own = CLIPS.fist;
    h.actor.play({ ...own, keys: at0(own.keys, 0.85), moods: [[0, 'effort'], [0.85, 'grin']] });
    crowdSound('showy');
    rhythm([[0, 'heavy'], [90, 'medium'], [180, 'light']]);
    this.loud = 1;
    this.s.scene.time.delayedCall(820, () => this.s.leave(240));
  }
  /** Phones light up in the stands. */
  private phones(n: number): void {
    const { scene, arena } = this.s;
    for (let i = 0; i < n; i++) {
      const p = arena.at((Math.random() - 0.5) * 22, 26 + Math.random() * 10, 3.5 + Math.random() * 8);
      const o = scene.add.image(p.x, p.y, 'start:spark').setDepth(1).setDisplaySize(26, 26).setAlpha(0).setBlendMode('ADD');
      scene.tweens.add({ targets: o, alpha: 0.95, duration: 50, delay: Math.random() * 420, yoyo: true, hold: 30, onComplete: () => o.destroy() });
    }
  }
  update(dt: number): void {
    const s = dt / 1000, h = this.hero, m = h.actor.motion;
    this.t += s;
    if (this.state === 'run') {
      const left = h.y - this.HOME;
      this.v = min(3.6, 0.8 + left * 1.7);
      h.y = max(this.HOME, h.y - this.v * s);
      h.x += (0 - h.x) * (1 - exp(-s * 1.1));
      if (this.legs.go(this.v * s, this.v) && left < 6) impactSound('floor', 0.1);
      if (left < 0.06) {
        this.state = 'set';
        this.t = 0;
        m.runs = false;
        m.play({ keys: [[0, { ...WAIT, h: 0.8 }], [0.28, { ...WAIT, h: 0.76 }], [0.6, WAIT]], moods: [[0, 'focus']], hops: [[0.02, 0.2, 0.045]] });
        this.phones(this.s.calm ? 0 : 6);
      }
    } else if (this.state === 'set') {
      if (this.t > 0.6) {
        // he lifts the stands with him
        this.state = 'live';
        this.t = 0;
        m.play({ ...CLIPS.salute, keys: [...CLIPS.salute.keys.slice(0, -1), [2.3, WAIT]] });
        cheerSound();
        this.loud = 1;
        this.phones(this.s.calm ? 0 : 26);
        rhythm([[260, 'medium']]);
      }
    } else if (this.state === 'live') {
      // never quite still: two small steps to a side, and back
      const free = m.clipTime < 0, dx = (free ? (Math.floor(m.t / 1.3) % 2 ? 0.17 : -0.17) : h.x) - h.x, v = max(-0.55, min(0.55, dx * 5));
      m.go.x += (v - m.go.x) * (1 - exp(-s * 12));
      if (abs(m.go.x) < 0.01) m.go.x = 0;
      h.x += m.go.x * s;
      this.loud += (0.4 - this.loud) * (1 - exp(-s * 0.7));
      if (this.t > this.nextAct) {
        const acts: Clip[] = [CLIPS.maestro, CLIPS.archer, CLIPS.salute], c = acts[this.act++ % acts.length], end = c.keys[c.keys.length - 1][0];
        m.play({ ...c, keys: [...c.keys.slice(0, -1), [end, WAIT]] });
        this.t = -end + 1;
        this.loud = 0.85;
        cheerSound();
      }
    } else if (!this.s.calm) {
      // the camera goes to him
      this.s.arena.walk = 0.62 * smooth(this.t / 0.95);
    }
    this.flashes -= dt;
    if (this.flashes < 0 && !this.s.calm) { this.flashes = 520 - this.loud * 330; this.phones(1 + Math.round(this.loud * 2)); }
    hallMurmur(this.loud, 0.5);
    h.update(dt);
  }
}

// ------------------------------------------------------------------ 3. your own walk out of the tunnel

class TunnelShow implements Show {
  private g: Phaser.GameObjects.Graphics;
  private lights: Phaser.GameObjects.Graphics;
  private glow: Phaser.GameObjects.Image;
  private racket: Phaser.GameObjects.Image;
  private mate: Standing;
  private legs: Runner;
  /** The partner's own run: metres from the mouth into the court, and how fast. */
  private mateRuns = false;
  private mateAt = -0.55;
  private mateV = 0;

  private t = 0;
  /** Metres to the mouth of the tunnel. */
  private left = 9.5;
  private v = 0;
  private step = 0;
  private state: 'come' | 'wait' | 'go' = 'come';
  private beatAt = 0.4;
  private look = 0;
  private lookTo = 0;
  private gone = false;
  constructor(private s: Stage) {
    const { scene } = s;
    this.g = scene.add.graphics().setDepth(5);
    this.lights = scene.add.graphics().setDepth(6).setBlendMode('ADD');
    const mate = { ...lookInTunnel(), hairColor: '#3a2417', hairStyle: 'short', headband: undefined, cap: undefined } as Appearance;
    this.mate = new Standing(s, mate, -0.62, 0, 12);
    this.mate.actor.yaw = this.mate.actor.turnTo = PI * 0.96;
    this.mate.actor.sprite.setTint(0x8d9cc0);
    this.legs = new Runner(this.mate.actor);
    const m = this.mate.actor.motion;
    m.base = () => {
      if (this.state === 'go' && this.mateRuns) return this.legs.pose;
      const u = sin(m.t * 7.6);
      return { ...EASE, h: EASE.h - 0.03 + 0.02 * u, ly: max(0, u) * 0.035, ry: max(0, -u) * 0.035, rh: [-0.29, 0.86, 0.13], lh: [0.27, 0.93 + 0.02 * u, 0.12] };
    };
    this.glow = scene.add.image(0, 0, 'start:glow').setDepth(7).setBlendMode('ADD').setTint(0x8fb8ff);
    this.racket = scene.add.image(0, 0, this.racketPicture()).setDepth(20);
    scene.input.on('pointermove', (p: Phaser.Input.Pointer) => { this.lookTo = max(-1, min(1, (p.x / scene.scale.gameSize.width) * 2 - 1)); });
    this.update(16);
  }
  /** Your own racket, big, as you hold it in front of you. */
  private racketPicture(): string {
    const L = lookOf(lookInTunnel()), key = `start:racket:${JSON.stringify([L.racket, L.racketShape, L.racketFace, L.racketAccent, L.faceArt?.id, L.skin])}`, t = this.s.scene.textures;
    if (!t.exists(key)) {
      const c = document.createElement('canvas'), u = 6;
      c.width = 80 * u; c.height = 140 * u;
      const g = c.getContext('2d')!;
      g.setTransform(u, 0, 0, u, 40 * u, 114 * u);
      drawOps(g, racketOps(L));
      // your own hand round the grip, seen from behind it: the forearm comes from below, four fingers lie across, the thumb over them
      const skin = L.skin, dim = shadeHex(L.skin, 0.82), line = '#14213D', q = (d: string, fill: string): void => drawOps(g, [{ k: 'p', d, fill, stroke: line, sw: 1.7 }]);
      q('M-1 6 C 9 2 15 6 17 14 L 24 40 L 0 40 Z', skin);
      q('M-7 -13 C 2 -19 13 -16 15 -6 C 17 4 14 13 5 14 L -6 12 Z', skin);
      for (let i = 0; i < 4; i++) q(rectPath(-10.5 + i * 0.5, -14 + i * 6.3, 15 - i * 0.6, 6.4, 3.1), i % 2 ? skin : dim);
      q('M12 -10 C 8 -17 0 -21 -6 -20 C -10 -19 -9 -14 -5 -14 C 0 -14 4 -11 7 -6 Z', skin);
      // the light of the arena falls on it from ahead: the near end stays in the dark of the tunnel
      g.globalCompositeOperation = 'source-atop';
      const d = g.createLinearGradient(0, -110, 0, 10);
      d.addColorStop(0, 'rgba(255,226,190,0.10)'); d.addColorStop(0.45, 'rgba(6,14,34,0.28)'); d.addColorStop(1, 'rgba(6,14,34,0.72)');
      g.fillStyle = d; g.fillRect(-40, -114, 80, 140);
      t.addCanvas(key, c);
    }
    return key;
  }
  tap(): void {
    if (this.state === 'go') { this.s.leave(140); return; }
    this.s.hush();
    this.state = 'go';
    this.t = 0;
    this.mateRuns = true;
    this.mate.actor.motion.runs = true;
    rhythm([[0, 'medium']]);
    hallMurmur(1, 1);
    // you walk through under the sign
    const { scene, logo } = this.s;
    scene.tweens.killTweensOf(logo);
    scene.tweens.add({ targets: logo, scale: logo.scale * 1.9, y: logo.y - 470, duration: 1250, ease: 'Quad.easeIn' });
  }
  /** Where a point of the tunnel is: `y` metres ahead of your eyes. */
  private at(x: number, y: number, z: number): { x: number; y: number } {
    const p = this.s.arena.at(x, y + 0.5, z);
    return { x: p.x - this.look * 10, y: p.y };
  }
  update(dt: number): void {
    const s = dt / 1000, A = this.s.arena;
    this.t += s;
    this.look += (this.lookTo + sin(this.t * 0.5) * 0.25 - this.look) * (1 - exp(-s * 3));
    const stop = 3.7;
    const want = this.state === 'come' ? min(1.5, (this.left - stop) * 1.6) : this.state === 'go' ? min(3.2, max(0, (this.left + 0.12) * 3.4)) : 0;
    this.v += (want - this.v) * (1 - exp(-s * (this.state === 'go' ? (this.left > 1.2 ? 3 : 9) : 5)));
    this.left -= this.v * s;
    if (this.state === 'come' && this.left < stop + 0.04) this.state = 'wait';
    const was = Math.floor(this.step);
    this.step += s * this.v * (this.state === 'go' ? 0.95 : 1.15);
    if (Math.floor(this.step) !== was) { impactSound('floor', this.state === 'go' ? 0.3 : 0.16); if (this.state === 'go') rhythm([[0, 'light']]); }
    // the eyes go up and down with the steps, and from foot to foot; standing, only the breath is left
    const go = min(1, this.v / 1.5), calm = this.s.calm ? 0.25 : 1;
    A.eye.z = (-0.032 * abs(sin(this.step * PI)) * go + 0.006 * sin(this.t * 1.7)) * calm;
    A.eye.x = (0.028 * sin(this.step * PI) * go + 0.012 * sin(this.t * 0.6)) * calm;
    if (this.state !== 'go') {
      if (this.t > this.beatAt) { heartbeatSound(0.5); this.beatAt = this.t + 1.15; }
      hallMurmur(0.3 + 0.2 * smooth((9.5 - this.left) / 6), 0.6);
    } else if (this.left < 0.25 && !this.gone) {
      // out: the whole hall opens at once
      this.gone = true;
      crowdSound('match');
      rhythm([[0, 'heavy'], [120, 'medium']]);
      this.s.scene.time.delayedCall(1500, () => this.s.leave(260));
    }
    // the film is a picture of a far place: deep in the tunnel it is seen a little smaller
    A.near = 1 / (1 + max(0, this.left - 2.9) / 22) - 1;
    this.tunnel();
    // the partner waits at the mouth and runs out first
    const a = this.mate.actor;
    if (this.mateRuns) {
      // off he goes: he gathers speed, runs to his place on the court, slows down, stops and turns round to you
      const to = 4.6 - this.mateAt, top = min(3.7, 0.7 + to * 1.9);
      this.mateV = min(top, this.mateV + 5.2 * s);
      this.mateAt += this.mateV * s;
      this.mate.x += (-0.95 - this.mate.x) * (1 - exp(-s * 0.9));
      if (this.legs.go(this.mateV * s, this.mateV)) impactSound('floor', 0.12);
      if (to < 0.08) {
        this.mateRuns = false;
        a.motion.runs = false;
        a.turnTo = PI * 0.12;
        a.motion.play({ ...CLIPS.salute, keys: [...CLIPS.salute.keys.slice(0, -1), [2.4, EASE]] });
      }
    }
    const mateY = this.left + this.mateAt;
    this.mate.y = 0.5 + max(0.6, mateY);
    this.mate.actor.sprite.setTint(Phaser.Display.Color.GetColor(...([0, 1, 2].map((i) => Math.round([0x7d, 0x8a, 0xb0][i] + (255 - [0x7d, 0x8a, 0xb0][i]) * smooth(mateY - this.left))) as [number, number, number])));
    this.mate.update(dt);
    // the racket in your hand swings a little with the steps
    const w = this.step * PI, F = this.s.frame, rise = this.state === 'go' ? smooth(this.t / 0.5) * 22 : 0;
    this.racket.setOrigin(0.5, 0.9).setPosition(309 + sin(w) * 7 * go - this.look * 16, F.bottom - 6 - abs(cos(w)) * 9 * go + sin(this.t * 1.7) * 2 - rise).setDisplaySize(172, 301).setAngle(-17 + sin(w) * 3 * go + sin(this.t * 0.9) * 0.8);
  }
  private quad(g: Phaser.GameObjects.Graphics, c: number, a: number, p: Array<[number, number, number]>): void {
    g.fillStyle(c, a).fillPoints(p.map((q) => this.at(...q)) as Phaser.Math.Vector2[], true);
  }
  private tunnel(): void {
    const g = this.g.clear(), l = this.lights.clear(), W = 1.35, H = 2.75, end = this.left, near = 0.3;
    if (end <= near) { this.glow.setVisible(false); return; }
    const T = this.s.frame.top, B = this.s.frame.bottom, tone = (r: number, gg: number, b: number, k: number): number => (Math.round(min(255, r * k)) << 16) | (Math.round(min(255, gg * k)) << 8) | Math.round(min(255, b * k));
    // everything outside the mouth is the tunnel
    const a = this.at(-W, end, H), b = this.at(W, end, 0), dark = 0x050b18;
    g.fillStyle(dark, 1).fillRect(-40, T - 2, WIDTH + 80, max(0, a.y - T + 2)).fillRect(-40, b.y, WIDTH + 80, max(0, B - b.y + 2)).fillRect(-40, a.y - 1, max(0, a.x + 40), b.y - a.y + 2).fillRect(b.x, a.y - 1, max(0, WIDTH + 40 - b.x), b.y - a.y + 2);
    const SEG = 0.9;
    for (let y1 = end, i = 0; y1 > near + 0.01; y1 -= SEG, i++) {
      const y0 = max(near, y1 - SEG);
      // the light comes in from the mouth
      const k = 0.22 + 0.95 * exp(-i * 0.55);
      this.quad(g, tone(30, 62, 104, k), 1, [[-W, y0, 0], [-W, y1, 0], [-W, y1, H], [-W, y0, H]]);
      this.quad(g, tone(26, 54, 94, k), 1, [[W, y0, 0], [W, y1, 0], [W, y1, H], [W, y0, H]]);
      this.quad(g, tone(14, 28, 52, k), 1, [[-W, y0, H], [-W, y1, H], [W, y1, H], [W, y0, H]]);
      this.quad(g, tone(24, 66, 138, k * 0.95), 1, [[-W, y0, 0], [-W, y1, 0], [W, y1, 0], [W, y0, 0]]);
      // the brand's band on the walls, slanting towards the court, and the joints of the panels
      for (const x of [-W, W]) {
        const m = (y0 + y1) / 2;
        if (y1 - y0 > 0.5) {
          this.quad(g, tone(217, 63, 0, 0.3 + k * 0.75), 1, [[x, y0 + 0.1, 0.78], [x, m - 0.05, 0.78], [x, m + 0.2, 1.42], [x, y0 + 0.35, 1.42]]);
          this.quad(g, tone(255, 194, 31, 0.25 + k * 0.7), 1, [[x, m + 0.03, 0.78], [x, m + 0.15, 0.78], [x, m + 0.4, 1.42], [x, m + 0.28, 1.42]]);
        }
        this.quad(g, dark, 0.55, [[x, y0, 0], [x, y0 + 0.025, 0], [x, y0 + 0.025, H], [x, y0, H]]);
      }
      // a lamp in the ceiling and its light on the floor
      const m = (y0 + y1) / 2;
      if (y1 - y0 > 0.5) {
        this.quad(l, 0xcfe4ff, 0.75 * smooth((m - 0.9) / 1.6), [[-0.32, m - 0.12, H], [-0.32, m + 0.12, H], [0.32, m + 0.12, H], [0.32, m - 0.12, H]]);
        this.quad(l, 0x9cc4ff, 0.10, [[-0.5, m - 0.2, 0], [-0.5, m + 0.2, 0], [0.5, m + 0.2, 0], [0.5, m - 0.2, 0]]);
      }
    }
    // the arena's light spills over the floor and along the walls
    for (let i = 1; i <= 7; i++) this.quad(l, 0x7fb2ff, 0.05, [[-W * 0.96, max(near, end - i * 0.42), 0], [-W * 0.96, end, 0], [W * 0.96, end, 0], [W * 0.96, max(near, end - i * 0.42), 0]]);
    // light strips at the foot of the walls and the frame of the mouth
    for (const x of [-W, W]) {
      this.quad(l, 0xff7a2a, 0.9, [[x, near, 0.05], [x, end, 0.05], [x, end, 0.1], [x, near, 0.1]]);
      this.quad(l, 0xff7a2a, 0.12, [[x, near, 0], [x, end, 0], [x, end, 0.34], [x, near, 0.34]]);
    }
    const c = this.at(0, end, 1.2), wide = (b.x - a.x) * 2.1;
    this.glow.setPosition(c.x, c.y).setDisplaySize(wide, wide).setAlpha(0.34 * smooth((end - near) / 1.6));
    const f = 0.07;
    this.quad(g, 0xf2f8fa, 1, [[-W, end, H], [W, end, H], [W, end, H - f], [-W, end, H - f]]);
    this.quad(g, 0xf2f8fa, 1, [[-W, end, 0], [-W + f, end, 0], [-W + f, end, H], [-W, end, H]]);
    this.quad(g, 0xf2f8fa, 1, [[W, end, 0], [W - f, end, 0], [W - f, end, H], [W, end, H]]);
  }
}

/** Small pictures the shows share. */
function pictures(scene: Phaser.Scene): void {
  ensureFlatTextures(scene);
  const make = (key: string, n: number, draw: (g: CanvasRenderingContext2D) => void): void => {
    if (scene.textures.exists(key)) return;
    const c = document.createElement('canvas');
    c.width = c.height = n;
    draw(c.getContext('2d')!);
    scene.textures.addCanvas(key, c);
  };
  make('start:glow', 128, (g) => {
    const r = g.createRadialGradient(64, 64, 4, 64, 64, 64);
    r.addColorStop(0, 'rgba(255,255,255,.55)'); r.addColorStop(0.45, 'rgba(255,255,255,.3)'); r.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = r; g.fillRect(0, 0, 128, 128);
  });
  make('start:spark', 64, (g) => {
    const r = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    r.addColorStop(0, '#ffffff'); r.addColorStop(0.16, 'rgba(255,255,255,.95)'); r.addColorStop(0.34, 'rgba(200,225,255,.28)'); r.addColorStop(1, 'rgba(200,225,255,0)');
    g.fillStyle = r; g.fillRect(0, 0, 64, 64);
  });
  // a real ball, close enough to see its seam (the ball of a match carries marks for its spin)
  make('start:ball', 256, (g) => {
    const b = g.createRadialGradient(96, 84, 8, 134, 136, 134);
    b.addColorStop(0, '#f6ff8a'); b.addColorStop(0.4, '#dcf52c'); b.addColorStop(0.82, '#b4d013'); b.addColorStop(1, '#869c0a');
    g.fillStyle = b; g.beginPath(); g.arc(128, 128, 118, 0, PI * 2); g.fill();
    g.save(); g.clip();
    g.globalAlpha = 0.16;
    for (let i = 0; i < 900; i++) { const a = i * 2.399, q = Math.sqrt(i / 900) * 116; g.fillStyle = i % 2 ? '#ffffff' : '#5e7000'; g.fillRect(128 + cos(a) * q, 128 + sin(a) * q, 5, 2); }
    g.globalAlpha = 1;
    for (const [w, c] of [[17, 'rgba(110,130,10,.55)'], [11, '#fbfff0']] as const) { g.lineWidth = w; g.strokeStyle = c; g.beginPath(); g.arc(-8, 74, 122, -0.4, 1.35); g.stroke(); g.beginPath(); g.arc(264, 182, 122, PI - 0.4, PI + 1.35); g.stroke(); }
    g.restore();
    g.lineWidth = 7; g.strokeStyle = '#14213D'; g.beginPath(); g.arc(128, 128, 120, 0, PI * 2); g.stroke();
  });
  make('start:mark', 128, (g) => {
    // the felt of the ball: short fibres in a ring
    g.strokeStyle = 'rgba(232,244,250,.75)'; g.lineWidth = 1.6;
    for (let i = 0; i < 150; i++) { const a = i * 2.399, r = 16 + ((i * 37) % 100) * 0.4, x = 64 + cos(a) * r, y = 64 + sin(a) * r, b = a + 1.2 + (i % 5) * 0.2; g.beginPath(); g.moveTo(x, y); g.lineTo(x + cos(b) * 6, y + sin(b) * 6); g.stroke(); }
  });
}

export function makeShow(v: Variant, s: Stage): Show {
  pictures(s.scene);
  return v === 'wall' ? new WallShow(s) : v === 'entrance' ? new EntranceShow(s) : new TunnelShow(s);
}
