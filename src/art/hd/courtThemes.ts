// Court colour themes: every tournament city has one, so a week in another city looks different. Pure, tested.
// The city -> theme map is data (src/data/cities.json); the colours live here. Colours are muted on purpose (no neon).

import citiesData from '../../data/cities.json';

export interface CourtTheme {
  id: string;
  /** Court surface, far end and near end. */
  top: string;
  bottom: string;
  /** Front face of the raised slab: top and bottom colour; then its two side faces (left, right). */
  slabTop: string;
  slabBottom: string;
  slabLeft: string;
  slabRight: string;
  /** Accent colours of the crowd's shirts, scarves and flags (muted when drawn, see venueHd.ts). */
  crowd: string[];
  /** The surroundings stay dark (the owner's choice), only tinted: sky above the stands, ground, and the LED board along the court. */
  skyTop: string;
  skyBottom: string;
  groundTop: string;
  groundBottom: string;
  adTop: string;
  adMid: string;
  adBottom: string;
  /** Spotlight cones, as 'r,g,b'. */
  spot: string;
}

/**
 * One rule for every theme (v0.246), so that the eye goes to the ball first: the court is a deep, clear colour (lightness about 35 to 50),
 * everything around it is darker, warmer and greyer, and lime belongs to the ball alone. The ball keeps a contrast of at least 3.5:1
 * against every court (tested).
 */
const CROWD = ['#b08a6a', '#a0786a', '#8a7f9c', '#7d8590', '#c09a70', '#806a78'];
const theme = (id: string, top: string, bottom: string, slab: [string, string, string, string], ad: [string, string, string]): CourtTheme => ({
  id, top, bottom, slabTop: slab[0], slabBottom: slab[1], slabLeft: slab[2], slabRight: slab[3], crowd: CROWD,
  skyTop: '#150f1f', skyBottom: '#2c2030', groundTop: '#1d1724', groundBottom: '#0f0c16', adTop: ad[0], adMid: ad[1], adBottom: ad[2], spot: '255,214,170',
});

export const COURT_THEMES: Record<string, CourtTheme> = {
  blue: theme('blue', '#1f8a96', '#0f5a70', ['#0c4050', '#061c26', '#0b3644', '#092c38'], ['#3a2430', '#2a1a26', '#140c14']),
  teal: theme('teal', '#2f73d0', '#1a4da8', ['#123a7c', '#081a3c', '#0f3068', '#0c2856'], ['#33283e', '#251d30', '#120e1a']),
  green: theme('green', '#2f8a66', '#1a5c46', ['#124334', '#081f18', '#0f392c', '#0c3025'], ['#3a2a2a', '#2a1e20', '#140e10']),
  navy: theme('navy', '#3a56a4', '#213674', ['#182a5a', '#0a132c', '#14234c', '#101d40'], ['#3a2630', '#2a1b25', '#140d13']),
  plum: theme('plum', '#7a5fc0', '#4e3a92', ['#372a6c', '#1a1336', '#2e235c', '#261d4d'], ['#3c2430', '#2c1a25', '#150c13']),
  steel: theme('steel', '#587a9c', '#385270', ['#263a52', '#111c2a', '#203246', '#1a2a3b'], ['#382a30', '#281e25', '#130e13']),
};

export const DEFAULT_THEME_ID = 'blue';

/** The theme id of a tournament city (the default blue for sparring, practice and unknown cities). */
export function themeIdOfCity(city: string | null | undefined): string {
  const id = city ? (citiesData as Record<string, string>)[city] : undefined;
  return id !== undefined && id in COURT_THEMES ? id : DEFAULT_THEME_ID;
}

export const themeById = (id: string): CourtTheme => COURT_THEMES[id] ?? COURT_THEMES[DEFAULT_THEME_ID];
