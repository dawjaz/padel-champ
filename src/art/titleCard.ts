// The picture a player shares after a title: his own hero in what he wears, the cup of that city in his hand, the city behind him.
// Painted once on a plain canvas with the game's own art; 1080 x 1920, the size of a story.
import { DISPLAY, SPORT } from '../theme';
import { assetUrl, cityBackdropPath } from '../assets';
import type { Appearance } from '../game/types';
import { CHAMPION } from './human/clips';
import { drawHuman } from './human/draw';
import { solve } from './human/skeleton';
import { lookOf } from './toon/character';
import { drawOps } from './toon/ops';

export const CARD_W = 1080;
export const CARD_H = 1920;
/** The cup's picture is this many px high for its `size` (cupArt.ts draws it round its middle, the foot ends at 0.42 of the size). */
export const CUP_SIZE = 330;

export interface CardWords {
  /** CHAMPION / CAMPEONA */
  title: string;
  name: string;
  /** "CLUB CUP · WARSAW" */
  event: string;
  stats: ReadonlyArray<readonly [value: string, label: string]>;
  foot: string;
}

const image = (src: string): Promise<HTMLImageElement | null> =>
  new Promise((ok) => {
    const i = new Image();
    i.onload = () => ok(i);
    i.onerror = () => ok(null);
    i.src = src;
  });

/** What the card needs from the disk; a missing picture leaves its place dark, the card is made anyway. */
export async function cardPictures(city: string): Promise<{ city: HTMLImageElement | null; logo: HTMLImageElement | null }> {
  const [c, logo] = await Promise.all([image(assetUrl(cityBackdropPath(city))), image(assetUrl('brand/logo_bar.png'))]);
  return { city: c, logo };
}

export function paintTitleCard(pics: { city: HTMLImageElement | null; logo: HTMLImageElement | null }, cup: CanvasImageSource & { width: number; height: number }, look: Appearance, words: CardWords): HTMLCanvasElement {
  const W = CARD_W;
  const H = CARD_H;
  const c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  const g = c.getContext('2d')!;
  g.fillStyle = '#0b2536';
  g.fillRect(0, 0, W, H);
  if (pics.city) {
    const bg = pics.city;
    const k = Math.max(W / bg.width, (H * 0.94) / bg.height);
    g.drawImage(bg, (W - bg.width * k) / 2, -40, bg.width * k, bg.height * k);
  }
  const shade = g.createLinearGradient(0, 0, 0, H);
  for (const [at, col] of [[0, 'rgba(5,14,24,.72)'], [0.22, 'rgba(5,14,24,.05)'], [0.55, 'rgba(5,14,24,.12)'], [0.75, 'rgba(5,14,24,.94)'], [1, '#050e18']] as const) shade.addColorStop(at, col);
  g.fillStyle = shade;
  g.fillRect(0, 0, W, H);

  // the light behind the champion
  g.save();
  g.globalCompositeOperation = 'screen';
  g.translate(W / 2, 900);
  for (let i = 0; i < 22; i++) {
    g.rotate((Math.PI * 2) / 22);
    const ray = g.createLinearGradient(0, 0, 0, -900);
    ray.addColorStop(0, 'rgba(255,214,120,.34)');
    ray.addColorStop(1, 'rgba(255,190,80,0)');
    g.fillStyle = ray;
    g.beginPath();
    g.moveTo(-8, 0);
    g.lineTo(-78, -900);
    g.lineTo(78, -900);
    g.lineTo(8, 0);
    g.fill();
  }
  g.restore();
  const glow = g.createRadialGradient(W / 2, 900, 10, W / 2, 900, 560);
  glow.addColorStop(0, 'rgba(255,226,150,.62)');
  glow.addColorStop(1, 'rgba(255,200,100,0)');
  g.fillStyle = glow;
  g.fillRect(0, 200, W, 1400);

  // paper: small behind him, big in front of him, never over his face
  let seed = 11;
  const rnd = (): number => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const paper = (n: number, z: number): void => {
    for (let i = 0; i < n; i++) {
      const x = rnd() * W;
      const y = 120 + rnd() * 1260;
      if (x > 370 && x < 850 && y > 200 && y < 960) continue;
      g.save();
      g.translate(x, y);
      g.rotate(rnd() * 6);
      g.scale(1, 0.35 + rnd() * 0.65);
      g.fillStyle = ['#ffc21f', '#d93f00', '#27a7b8', '#ffffff', '#ff7a3d'][Math.floor(rnd() * 5)];
      g.fillRect(-z, -z * 0.55, z * 2, z * 1.1);
      g.restore();
    }
  };
  paper(90, 9);

  // the champion with the cup held high
  const u = 3.2;
  const feet = 1392;
  g.save();
  g.translate(W / 2, feet + 4);
  g.scale(290, 46);
  const ground = g.createRadialGradient(0, 0, 0, 0, 0, 1);
  ground.addColorStop(0, 'rgba(0,0,0,.6)');
  ground.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = ground;
  g.fillRect(-1, -1, 2, 2);
  g.restore();
  const J = solve(CHAMPION, { female: look.gender === 'female' });
  const hand = { x: W / 2 + J.haL[0] * 172 * u, y: feet - J.haL[1] * 170 * u - 14 };
  const cupAt = { x: hand.x - cup.width / 2, y: hand.y - CUP_SIZE * 0.42 - cup.height / 2 };
  g.save();
  g.shadowColor = 'rgba(255,214,110,.9)';
  g.shadowBlur = 46;
  g.drawImage(cup, cupAt.x, cupAt.y);
  g.restore();
  g.save();
  g.translate(W / 2 - 100 * u, feet - 334 * u);
  g.scale(u, u);
  drawOps(g, drawHuman(lookOf(look), J, { yaw: 0, mood: 'grin' }));
  g.restore();
  // (again over the fingers: it stands on his palm)
  g.drawImage(cup, cupAt.x, cupAt.y);
  paper(24, 17);

  // words
  g.textAlign = 'center';
  // (a story puts its own things over the first 160 px)
  if (pics.logo) g.drawImage(pics.logo, 64, 176, (pics.logo.width / pics.logo.height) * 128, 128);
  const fit = (text: string, max: number, size: number, font: (px: number) => string): void => {
    g.font = font(size);
    const w = g.measureText(text).width;
    if (w > max) g.font = font(Math.floor((size * max) / w));
  };
  const line = (text: string, y: number, size: number, col: string, x = W / 2, max = W - 120): void => {
    fit(text, max, size, (px) => `800 ${px}px ${DISPLAY}`);
    g.fillStyle = col;
    g.fillText(text, x, y);
  };
  const by = 1560;
  g.save();
  g.transform(1, 0, -0.14, 1, 0.14 * by, 0);
  fit(words.title, W - 130, 188, (px) => `${px}px ${SPORT}`);
  g.fillStyle = '#a81f14';
  g.fillText(words.title, W / 2 + 7, by + 9);
  const gold = g.createLinearGradient(0, by - 152, 0, by + 8);
  gold.addColorStop(0, '#fff3c4');
  gold.addColorStop(0.5, '#ffc21f');
  gold.addColorStop(1, '#ff8a1f');
  g.fillStyle = gold;
  g.fillText(words.title, W / 2, by);
  g.restore();
  line(words.name, 1634, 62, '#ffd58a');
  line(words.event, 1700, 50, '#ffffff');
  words.stats.forEach(([v, l], i) => {
    const x = W / 2 + (i - (words.stats.length - 1) / 2) * 320;
    line(v, 1790, 68, '#ffffff', x, 290);
    line(l, 1828, 28, '#9fc6d1', x, 290);
  });
  line(words.foot, 1886, 32, '#ffa06b');
  return c;
}
