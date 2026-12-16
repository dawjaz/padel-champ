// Preview page of the title ceremonies (proto/celebrations.html): the game's own CeremonyScene with example players and numbers.
import Phaser from 'phaser';
import '@fontsource/baloo-2/latin-700.css';
import '@fontsource/baloo-2/latin-800.css';
import '@fontsource/anton/latin-400.css';
import type { CeremonyKind } from '../career/honours';
import { loadCelebrationAudio, setCelebrationBase } from '../celebrationAudio';
import { HD_SCALE, HEIGHT, WIDTH } from '../config';
import playersData from '../data/players.json';
import type { Appearance } from '../game/types';
import '../i18nPhaser';
import { CeremonyScene, setCeremonyClipBase, type CeremonyInfo } from '../scenes/CeremonyScene';

const player = (p: { name: string; appearance: unknown }): { name: string; appearance: Appearance } => ({ name: p.name, appearance: p.appearance as Appearance });
const SHOWS: Array<{ id: CeremonyKind; label: string; division: string; divisionName: string; city: string }> = [
  { id: 'tour', label: 'RISE - GOLD', division: 'gold', divisionName: 'PT Gold', city: 'Vienna' },
  { id: 'premier', label: 'PLAT - PREMIER', division: 'p1', divisionName: 'PT Premier I', city: 'Paris' },
  { id: 'slam', label: 'GRAND SLAM', division: 'major', divisionName: 'Grand Slam Cup', city: 'Paris' },
  { id: 'finals', label: 'FINALS', division: 'finals', divisionName: 'Season Finals', city: 'Barcelona' },
];
const info = (id: CeremonyKind): CeremonyInfo => {
  const s = SHOWS.find((x) => x.id === id)!;
  return {
    kind: id, division: s.division, divisionName: s.divisionName, city: s.city, season: 9, first: true, short: false,
    hero: player(playersData.you[0]), mate: player(playersData.you[1]), rival: player(playersData.cpu[0]),
    numbers: { won: 412, titles: 86, longestRally: 34, rankPoints: 12480 },
  };
};

const start = async (): Promise<void> => {
  setCelebrationBase('../assets/audio/celebration/');
  setCeremonyClipBase('../assets/');
  const gate = document.getElementById('gate') as HTMLButtonElement;
  await new Promise<void>((resolve) => {
    gate.onclick = () => {
      gate.disabled = true;
      gate.textContent = 'LOADING SOUND...';
      void loadCelebrationAudio().then(resolve);
    };
  });
  gate.remove();
  await Promise.all([document.fonts.load('700 16px "Baloo 2"'), document.fonts.load('800 16px "Baloo 2"'), document.fonts.load('400 16px "Anton"')]);
  const game = new Phaser.Game({
    type: Phaser.AUTO,
    parent: 'game',
    width: WIDTH * HD_SCALE,
    height: HEIGHT * HD_SCALE,
    backgroundColor: '#050b1a',
    scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH },
  });
  game.scene.add('CeremonyScene', CeremonyScene);
  const row = document.getElementById('shows')!;
  const pick = (id: CeremonyKind, beat = 0): void => {
    [...row.children].forEach((b) => b.classList.toggle('on', (b as HTMLElement).dataset.id === id));
    const running = game.scene.isActive('CeremonyScene');
    if (running) game.scene.getScene('CeremonyScene').scene.restart({ info: info(id), beat });
    else game.scene.start('CeremonyScene', { info: info(id), beat });
  };
  for (const s of SHOWS) {
    const b = document.createElement('button');
    b.textContent = s.label;
    b.dataset.id = s.id;
    b.onclick = () => pick(s.id);
    row.appendChild(b);
  }
  game.events.once('ready', () => pick('tour'));
  (window as unknown as { __celebrate: typeof pick }).__celebrate = pick;
};

void start();
