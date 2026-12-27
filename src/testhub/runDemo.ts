// A demo for one decision: how a player turns while he runs. The same run, with the turning of today or a freer one. Test page only.
import Phaser from 'phaser';
import { kickBody, newBody, runEase, stepBody } from '../art/bodyDynamics';
import { project, setCameraView } from '../art/camera';
import { ARENA_NET_KEY, ARENA_W, ARENA_X, ensureArenaTextures, ensureFlatTextures, SHADOW_KEY } from '../art/hdTextures';
import type { V3 } from '../art/human/skeleton';
import { Painter } from '../art/human/figure';
import { Rig, strokeSteps } from '../art/rig';
import { themeIdOfCity } from '../art/hd/courtThemes';
import { POSES, runFrame, RUN_FRAMES, shuffleFrame, SHUFFLE_FRAMES } from '../art/toon/character';
import { VIEW } from '../art/toon/ops';
import { placeToonSprite } from '../art/toonTexture';
import { HD_SCALE, WIDTH } from '../config';
import type { Appearance } from '../game/types';
import { fillScreen } from '../screen';
import { makeThemeButton, TC, themeText } from '../theme';
import { campView, PLAYER_HEIGHT_M } from '../view';

type Mode = 'now' | '8' | '16' | 'free';
const MODES: Array<[Mode, string, string]> = [
  ['now', 'TERAZ', 'Tylko bok albo plecy'],
  ['8', '8', '8 kierunków, co 45 stopni'],
  ['16', '16', '16 kierunków, co 22 stopnie'],
  ['free', 'PŁYNNIE', 'Dowolny kąt, dokładnie w stronę biegu'],
];
const { PI } = Math;
/** Where he runs, in turn, and what it is in a match. */
const ROUTE: Array<[number, number, string]> = [
  [-2.6, 12.4, 'Do siatki'], [-3.7, 18.7, 'Za lobem do szyby'], [-2.7, 18.2, 'Krótka poprawka'], [3.2, 17.2, 'W bok'],
  [1.2, 12.6, 'Po skosie do przodu'], [3.9, 18.6, 'Po skosie do szyby'], [3.1, 17.8, 'Krótka poprawka'], [-2.6, 15.6, 'Po skosie w bok'],
];
/** Shorter than this he keeps his face to the net and steps aside or back. */
const SHORT_M = 1.7;

export function runDemo(s: Phaser.Scene, look: Appearance): void {
  const H = fillScreen(s);
  const panel = H - 150;
  setCameraView(campView(H, panel));
  const { netY, backKey } = ensureArenaTextures(s, themeIdOfCity(null));
  ensureFlatTextures(s);
  s.add.image(ARENA_X, 0, backKey).setOrigin(0, 0).setDisplaySize(ARENA_W, H).setDepth(0.5);
  const net = s.add.image(ARENA_X, netY, ARENA_NET_KEY).setOrigin(0, 0).setDepth(project(0, 10).y);
  net.setDisplaySize(ARENA_W, net.height / HD_SCALE);
  s.add.rectangle(0, panel, WIDTH, H - panel + 20, 0x07151f).setOrigin(0, 0).setDepth(9000);

  const unit = 1.5;
  const key = 'rig:rundemo';
  if (s.textures.exists(key)) s.textures.remove(key);
  const canvas = s.textures.createCanvas(key, Math.round(VIEW.w * unit), Math.round(VIEW.h * unit))!;
  const painter = new Painter(canvas, unit, look, PI, s.time.now);
  const rig = new Rig();
  const shadow = s.add.image(0, 0, SHADOW_KEY).setAlpha(0.35).setDepth(1);
  const small = s.add.image(0, 0, key);
  // from close up
  s.add.rectangle(WIDTH - 12, 12, 128, 176, 0x07151f, 0.82).setOrigin(1, 0).setStrokeStyle(1.5, 0x9fd3dc, 0.5).setDepth(9000);
  const big = s.add.image(0, 0, key).setDepth(9001);
  placeToonSprite(big, WIDTH - 76, 180, 150);

  const what = themeText(s, WIDTH / 2, panel + 26, '', { size: 15, font: 'display', color: TC.gold }).setDepth(9002);
  const where = themeText(s, WIDTH / 2, panel + 48, '', { size: 13, color: TC.white }).setDepth(9002);
  let mode: Mode = 'free';
  const mark = s.add.rectangle(0, panel + 124, 74, 4, 0xffc21f).setDepth(9002);
  const choose = (m: Mode, x: number, words: string): void => {
    mode = m;
    mark.setX(x);
    what.setText(words);
  };
  MODES.forEach(([m, label, words], i) => {
    const x = 48 + i * 88;
    const b = makeThemeButton(s, x, panel + 94, 80, 44, label, () => choose(m, x, words), 'blue', 15);
    for (const o of b.parts) (o as Phaser.GameObjects.Text).setDepth(9002);
    if (m === mode) choose(m, x, words);
  });

  let x = -2.6;
  let z = 15.6;
  let leg = 0;
  let t = 0;
  let wait = 500;
  let stride = 0;
  let from = { x, z };
  let last: { x: number; y: number } | null = null;
  const body = newBody(0.4);
  let yaw = PI;

  const step = (_: number, dt: number): void => {
    const now = s.time.now;
    const [tx, tz, words] = ROUTE[leg];
    const dx = tx - from.x;
    const dz = tz - from.z;
    const dist = Math.hypot(dx, dz);
    if (wait > 0) {
      wait -= dt;
      yaw = PI;
      if (wait <= 0) {
        t = 0;
        from = { x, z };
        kickBody(body, -0.9);
      }
    } else {
      where.setText(words);
      const total = dist < SHORT_M ? 420 : (dist / 5.2) * 1000 + 180;
      const was = { x, z };
      t = Math.min(1, t + dt / total);
      const e = runEase(t);
      x = from.x + dx * e;
      z = from.z + dz * e;
      stride += Math.hypot(x - was.x, z - was.z);
      const away = dz > 0;
      const side = Math.abs(dx) >= Math.abs(dz) * (away ? 0.45 : 1.1);
      const shuffle = dist < SHORT_M;
      let back = false;
      if (shuffle) yaw = PI;
      else if (mode === 'now') {
        yaw = side ? (dx > 0 ? PI / 2 : -PI / 2) : PI;
        back = !side && away;
      } else {
        const exact = Math.atan2(dx, dz);
        const n = mode === '8' ? 8 : 16;
        yaw = mode === 'free' ? exact : (Math.round((exact / (2 * PI)) * n) / n) * 2 * PI;
        // he turns to the net again for the blow
        if (t > 0.8) yaw = PI;
      }
      if (shuffle && Math.abs(dx) >= Math.abs(dz)) rig.drive(shuffleFrame((stride / 0.9) * SHUFFLE_FRAMES, dx > 0 ? 1 : -1));
      else {
        const f = runFrame((stride / 1.7) * RUN_FRAMES * (back || (shuffle && away) ? -1 : 1), Math.abs(Math.cos(yaw)) < 0.8);
        // coming at the viewer he carries the racket lower and to the side: it must not hide his face
        const k = Math.max(0, Math.min(1, (Math.cos(yaw) - 0.1) / 0.6));
        if (k > 0 && f.pose3) {
          const q = f.pose3.p;
          const m = (a: V3, b: V3): V3 => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
          rig.drive({ ...f, pose3: { ...f.pose3, p: { ...q, rh: m(q.rh, [-0.34, q.rh[1] - 0.1, q.rh[2] * 0.8]), R: m(q.R, [-0.62, 0.2, 0.75]), n: m(q.n, [0.35, 0.9, 0.1]) } } });
        } else rig.drive(f);
      }
      if (t >= 1) {
        rig.to(now, POSES.ready, 90);
        const hit = strokeSteps(tx > 0 ? 'fh' : 'bh');
        rig.play(now, hit);
        wait = 760;
        leg = (leg + 1) % ROUTE.length;
      }
    }
    rig.update(now, dt);
    painter.paint(rig.pose, yaw, now, { force: true, swing: wait > 0, mood: wait > 0 ? 'effort' : 'focus' });
    const p = project(x, z);
    const l = last ?? p;
    last = { x: p.x, y: p.y };
    const b = stepBody(body, (p.x - l.x) / p.scale, (p.y - l.y) / p.scale, dt / 1000, now / 1000, wait <= 0, 0);
    placeToonSprite(small, p.x, p.y - b.bob * p.scale, p.scale * PLAYER_HEIGHT_M);
    small.setScale(small.scaleX * b.scaleX, small.scaleY * b.scaleY).setRotation(b.rotation).setDepth(p.y);
    shadow.setPosition(p.x, p.y).setDisplaySize(p.scale * 1.1, p.scale * 0.4);
  };
  s.events.on(Phaser.Scenes.Events.UPDATE, step);
  s.events.once(Phaser.Scenes.Events.SHUTDOWN, () => s.events.off(Phaser.Scenes.Events.UPDATE, step));
}
