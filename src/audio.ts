import { getSave } from './save';

/**
 * Placeholder 8-bit sound effects: square-wave beeps from the Web Audio API.
 * No audio files needed. Replace with real chiptune (FamiStudio / jsfxr exports) later,
 * keeping the same `sfx(name)` calls so scenes do not change.
 */
export type SfxName =
  | 'select' | 'hit' | 'point' | 'pointCrowd' | 'pointGame' | 'win' | 'lose' | 'retire' | 'tourIntro' | 'coinFlip' | 'coinLand' | 'type' | 'reward';

/** [frequency in Hz, duration in ms] */
const NOTES: Record<SfxName, Array<[number, number]>> = {
  select: [[880, 50]],
  hit: [
    [220, 40],
    [330, 40],
  ],
  point: [
    [523, 80],
    [659, 80],
    [784, 120],
  ],
  win: [
    [523, 100],
    [659, 100],
    [784, 100],
    [1047, 250],
  ],
  lose: [
    [392, 150],
    [330, 150],
    [262, 300],
  ],
  // A coin thrown up: a quick rising glitter.
  coinFlip: [
    [1319, 35],
    [1568, 35],
    [1976, 35],
    [2637, 60],
  ],
  // A coin landing: a bright "ting", then a smaller one as it settles.
  coinLand: [
    [1976, 70],
    [2637, 220],
    [1976, 50],
    [2637, 150],
  ],
  // Recordings only (no square-wave fallback): kept here so the table covers every name.
  pointCrowd: [], pointGame: [], retire: [], tourIntro: [],
  // Reward (gear pack reveal, daily/weekly claim): only a fallback, the recording is used (see sfx).
  reward: [[784, 60], [1047, 120]],
  // One letter of a speech bubble: a short soft tick (the pitch is varied by the caller).
  type: [[660, 18]],
};

/** Sound character per effect: the default is a square wave at 0.08. */
const STYLE: Partial<Record<SfxName, { wave: OscillatorType; gain: number }>> = {
  coinFlip: { wave: 'triangle', gain: 0.1 },
  coinLand: { wave: 'triangle', gain: 0.12 },
  type: { wave: 'square', gain: 0.025 },
};

let ctx: AudioContext | null = null;

/** The game's one audio context (also used by celebrationAudio.ts). */
export function audioContext(): AudioContext | null {
  if (ctx) return ctx;
  const Ctor =
    window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctor) return null;
  ctx = new Ctor({ latencyHint: 'interactive' });
  return ctx;
}

/**
 * How many ms early a sound must be started to be heard together with the picture: the audio device's own latency (Chrome and Safari
 * report it as `outputLatency` + `baseLatency`; Bluetooth headphones add 100-200 ms) plus about half a frame of timer rounding.
 */
export function audioLeadMs(): number {
  const c = ctx;
  return leadMs(c?.outputLatency, c?.baseLatency);
}

/** `pitch` multiplies the frequencies (1 = as written). */
export function sfx(name: SfxName, pitch = 1): void {
  if (!getSave().settings.sound) return;
  try {
    const c = audioContext();
    if (!c) return;
    // Browsers only allow audio after a user gesture; resume on the first tap.
    if (c.state === 'suspended') void c.resume();
    // Recordings first (manifest kinds coin_flip): the recorded flip includes the landing, so the synthesised landing stays quiet.
    loadSamples(c);
    if (name === 'coinLand' && c.currentTime < coinQuietUntil) return;
    // Buttons and screen changes: a soft recorded tap. Never the old square-wave beep (silent until the file has loaded).
    if (name === 'select') {
      playSample(c, 'ui_select', 0.6, 0.8 * pitch);
      return;
    }
    // A letter of a speech bubble: the same tap, very quiet and a little higher (`pitch` is the caller's variation).
    if (name === 'type') {
      playSample(c, 'ui_select', 0.05, 0.5, 1.3 * pitch);
      return;
    }
    // A small success: two warm mallet notes (`point`: a single daily / weekly task, a common duplicate from a pack). With the crowd
    // clapping under it in the camp minigames and the VS cut-in (`pointCrowd`), louder after GAME! (`pointGame`). The two warm
    // taps play only until the file has loaded.
    if (name === 'point' || name === 'pointCrowd' || name === 'pointGame') {
      if (!playJingle(c, 'jingle_point', 0.55 * pitch)) {
        playSample(c, 'ui_select', 0.7, 0.9 * pitch);
        playSample(c, 'ui_select', 0.7, 1.0 * pitch, 1.33, 0.09);
      }
      // The crowd of the match has just reacted to the point that won the game: no second burst starting again from the beginning.
      const crowdBusy = c.currentTime - lastCrowdAt < 8;
      if (name === 'pointCrowd' && !crowdBusy) playSample(c, 'crowd_game', 0.12, 1, 1, 0.03, { at: 0.7, len: 0.8 }, 0.25);
      if (name === 'pointGame' && !crowdBusy) playSample(c, 'crowd_game', 0.45, 1, 1, 0.03, { at: 1.6, len: 1.1 }, 0.3);
      return;
    }
    // Jingles (the owner chose them on 30.11; tools/make_ui_jingles.py): won / lost match or camp, a retirement, a tournament's
    // welcome. Mallets, bells and a warm pad with the crowd under them, never square waves (silent until the files have loaded).
    if (name === 'win' || name === 'lose' || name === 'retire' || name === 'tourIntro') {
      const kind = ({ win: 'jingle_win', lose: 'jingle_lose', retire: 'retire', tourIntro: 'tour_intro' } as const)[name];
      playJingle(c, kind, name === 'tourIntro' ? 0.6 : 0.5);
      return;
    }
    // A reward (gear pack reveal, daily / weekly claim): a fast, hard ball hit, a little brighter than in a match, with a quick
    // floor bounce after it so it reads as "the" reward sound. Never the square-wave notes (silent until the files have loaded).
    if (name === 'reward') {
      if (playSample(c, 'hit_smash', 1, 1, 1.12) || playSample(c, 'racket_strong', 1, 1, 1.12)) playSample(c, 'floor', 0.8, 0.5, 1.15, 0.16);
      return;
    }
    // A racket hit outside the match engine (camp drills, run-outs): the flat-shot recording instead of two square-wave notes.
    if (name === 'hit' && (playSample(c, 'hit_flat', 0.8) || playSample(c, 'racket_strong', 0.8))) return;
    if (name === 'coinFlip' && playSample(c, 'coin_flip', 1)) {
      coinQuietUntil = c.currentTime + 3;
      return;
    }
    let t = c.currentTime;
    for (const [freq, ms] of NOTES[name]) {
      const dur = ms / 1000;
      const osc = c.createOscillator();
      const gain = c.createGain();
      const style = STYLE[name];
      osc.type = style?.wave ?? 'square';
      osc.frequency.value = freq * pitch;
      gain.gain.setValueAtTime(style?.gain ?? 0.08, t);
      gain.gain.setValueAtTime(0, t + dur);
      osc.connect(gain);
      gain.connect(c.destination);
      osc.start(t);
      osc.stop(t + dur + 0.01);
      t += dur;
    }
  } catch {
    // Audio is optional: never let a sound error break the game.
  }
}

import { attackStart, leadMs, wallSound, type HitKind, type RacketKind } from './sfxKind';

// ---------- padel sounds: racket, floor, glass, mesh, net (synthesised, no audio files) ----------

export type ImpactKind = 'racket' | 'floor' | 'glass' | 'glass_soft' | 'glass_hard' | 'mesh' | 'mesh_soft' | 'mesh_hard' | 'hit_hard' | 'hit_soft' | 'serve_hard' | 'serve_soft' | 'net' | 'power_smash' | RacketKind | HitKind | UiSample;
/**
 * Recorded non-ball sounds (same manifest): the button click (a warm, muffled tap), the coin toss, the crowd applause (`crowd_game`,
 * cut shorter for a point), the crowd's "ooh" after a strong shot (`crowd_ooh`), a special shot's cut-in.
 */
export type UiSample =
  | 'coin_flip' | 'crowd_game' | 'crowd_ooh' | 'crowd_ooh_soft' | 'crowd_ooh_big' | 'special' | 'ui_select' | 'jingle_win' | 'jingle_lose' | 'jingle_point' | 'tour_intro' | 'retire' | 'hall_murmur' | 'heartbeat' | 'perfect';
let coinQuietUntil = 0;

/** A shot recording that is missing falls back on the older, broader kind (and then on the synthesised racket). */
const HIT_FALLBACK: Record<HitKind, RacketKind> = {
  hit_flat: 'racket_strong', hit_smash: 'racket_strong', hit_vibora: 'racket_spin', hit_bajada: 'racket_spin', hit_bandeja: 'racket_soft',
  hit_dejada: 'racket_soft', hit_lob: 'racket_soft', hit_volley: 'racket_soft', hit_serve: 'racket_serve', hit_power: 'racket_strong',
};
/** The techniques that may use the heavy / the soft hall hits (see impactSound). The serve (three strengths, see impactSound), the volley (always full) and Por Tres / Cuatro have their own. */
const HARD_HITS = new Set<ImpactKind>(['hit_flat', 'hit_bajada', 'hit_vibora', 'hit_smash']);
const SOFT_HITS = new Set<ImpactKind>(['hit_dejada', 'hit_lob', 'hit_bandeja', 'hit_bajada', 'hit_flat']);
/** The Powerful Smash recording carries its own glass: the separate glass sound stays quiet until then (AudioContext time). */
let glassQuietUntil = 0;

// Real recordings: the files listed in public/assets/audio/sfx/manifest.json are used when there are any (several per kind are
// chosen at random); otherwise the synthesised sounds below play. See docs/ASSETS.md.
const sampleBuffers: Partial<Record<ImpactKind, AudioBuffer[]>> = {};
/** Where the blow itself begins in a recording of a hit or an impact (s): the quiet before it is skipped, or it would be heard late. */
const attackAt = new WeakMap<AudioBuffer, number>();
const NOT_A_BLOW = /^(crowd|jingle|coin|tour|retire|special|ui_|hall_murmur|heartbeat)/;
let samplesRequested = false;

function loadSamples(c: AudioContext): void {
  if (samplesRequested) return;
  samplesRequested = true;
  const base = new URL('assets/audio/sfx/', document.baseURI).href;
  void (async () => {
    try {
      const res = await fetch(`${base}manifest.json`);
      if (!res.ok) return;
      const manifest = (await res.json()) as Partial<Record<ImpactKind, string[]>>;
      // All files at once (the small UI tap first), so a button never waits behind the long crowd recordings.
      const kinds = (Object.keys(manifest) as ImpactKind[]).sort((a, b) => Number(b === 'ui_select') - Number(a === 'ui_select'));
      await Promise.all(
        kinds.flatMap((kind) =>
          (manifest[kind] ?? []).map(async (file) => {
            try {
              const data = await (await fetch(base + file)).arrayBuffer();
              const buffer = await c.decodeAudioData(data);
              if (!NOT_A_BLOW.test(kind)) attackAt.set(buffer, attackStart(buffer.getChannelData(0), buffer.sampleRate));
              (sampleBuffers[kind] ??= []).push(buffer);
            } catch {
              // a missing or broken file is skipped
            }
          }),
        ),
      );
    } catch {
      // no manifest: synthesised sounds only
    }
  })();
}

/**
 * Plays a recording: louder and a little higher for a harder hit, with a small random change so repeats do not sound identical.
 * `attack`: the sound swells from silence over that many seconds (a crowd never starts at full volume); `offset`: start that far
 * into the clip. Both are for the crowd.
 */
function playSample(c: AudioContext, kind: ImpactKind, power: number, boost = 1, rate = 1, delay = 0, fade?: Fade, attack = 0, offset = 0): boolean {
  const list = sampleBuffers[kind];
  if (!list || list.length === 0) return false;
  const src = c.createBufferSource();
  src.buffer = list[Math.floor(Math.random() * list.length)];
  const speed = (0.97 + 0.08 * power) * (0.97 + Math.random() * 0.06) * rate;
  src.playbackRate.value = speed;
  const g = c.createGain();
  const vol = (0.2 + 0.8 * power) * boost;
  const t0 = c.currentTime + delay;
  if (attack > 0) {
    // an S-shaped swell from silence (sin squared), then the fade-out (never before the swell is over)
    const curve = new Float32Array(24);
    for (let i = 0; i < curve.length; i++) curve[i] = vol * Math.sin((i / (curve.length - 1)) * Math.PI / 2) ** 2;
    g.gain.setValueCurveAtTime(curve, t0, attack);
  } else {
    g.gain.setValueAtTime(vol, t0);
  }
  let stopAt = 0;
  if (fade) {
    // Fade out from `at` seconds into the clip over `len` seconds, then stop (a point gets only the first burst of the applause).
    const at = Math.max(fade.at, attack + 0.02);
    g.gain.setValueAtTime(vol, t0 + at);
    g.gain.linearRampToValueAtTime(0.0001, t0 + at + fade.len);
    stopAt = t0 + at + fade.len + 0.05;
  }
  src.connect(g);
  g.connect(kind.startsWith('crowd') ? crowdOut(c) : c.destination);
  src.start(t0, offset || (attackAt.get(src.buffer) ?? 0));
  if (stopAt) src.stop(stopAt);
  lastGain = g;
  lastSeconds = Math.max(0, ((src.buffer?.duration ?? 0) - offset) / speed);
  return true;
}

/** Everything the crowd does goes through one gate, so that all of it can fall silent at once. */
let crowdGate: GainNode | null = null;
function crowdOut(c: AudioContext): AudioNode {
  if (!crowdGate) {
    crowdGate = c.createGain();
    crowdGate.connect(c.destination);
  }
  return crowdGate;
}

/** The crowd falls silent in `secs` (the next point begins); what it does afterwards is heard again at once. */
export function crowdHush(secs = 0.38): void {
  const g = crowdGate;
  if (!g || !ctx) return;
  crowdGate = null;
  g.gain.setValueAtTime(1, ctx.currentTime);
  g.gain.linearRampToValueAtTime(0, ctx.currentTime + secs);
  window.setTimeout(() => g.disconnect(), 4500);
}

/** A jingle at its own pitch and speed (no random variation, unlike the hits); `gain` is the plain volume. */
function playJingle(c: AudioContext, kind: ImpactKind, gain: number): boolean {
  const list = sampleBuffers[kind];
  if (!list || list.length === 0) return false;
  const src = c.createBufferSource();
  src.buffer = list[0];
  const g = c.createGain();
  g.gain.value = gain;
  src.connect(g);
  g.connect(c.destination);
  src.start();
  return true;
}

/** A fade-out for `playSample`: start `at` seconds into the clip, silent `len` seconds later. */
type Fade = { at: number; len: number };

/** The gain of the last clip `playSample` started (used to fade the crowd's "ooh" into the applause). */
let lastGain: GainNode | null = null;
/** The length in seconds of the last clip `playSample` started (after the speed change; without a fade-out cut). */
let lastSeconds = 0;
/** AudioContext time of the last crowd reaction (applause or "ooh"): a second one soon after is not started from the beginning. */
let lastCrowdAt = -99;

let noiseBuffer: AudioBuffer | null = null;

function noise(c: AudioContext): AudioBuffer {
  if (noiseBuffer && noiseBuffer.sampleRate === c.sampleRate) return noiseBuffer;
  const buf = c.createBuffer(1, c.sampleRate, c.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  noiseBuffer = buf;
  return buf;
}

/** A burst of filtered noise: `freq` is the centre (bandpass) or cut-off, `at` the start in seconds from now. */
function burst(c: AudioContext, at: number, dur: number, vol: number, type: BiquadFilterType, freq: number, q = 1): void {
  const src = c.createBufferSource();
  src.buffer = noise(c);
  src.playbackRate.value = 0.8 + Math.random() * 0.4;
  const f = c.createBiquadFilter();
  f.type = type;
  f.frequency.value = freq;
  f.Q.value = q;
  const g = c.createGain();
  const t = c.currentTime + at;
  g.gain.setValueAtTime(vol, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  src.connect(f);
  f.connect(g);
  g.connect(c.destination);
  src.start(t, Math.random() * 0.5);
  src.stop(t + dur + 0.02);
}

/** A tone that falls (or holds) in pitch and dies away: the body of a thump or the ring of the glass. */
function tone(c: AudioContext, at: number, dur: number, vol: number, from: number, to: number, type: OscillatorType = 'sine'): void {
  const o = c.createOscillator();
  o.type = type;
  const g = c.createGain();
  const t = c.currentTime + at;
  o.frequency.setValueAtTime(from, t);
  o.frequency.exponentialRampToValueAtTime(Math.max(20, to), t + dur);
  g.gain.setValueAtTime(vol, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g);
  g.connect(c.destination);
  o.start(t);
  o.stop(t + dur + 0.02);
}

/**
 * The sound of the ball touching something. `power` (0..1) is how hard: a smash cracks off the racket and rattles the glass,
 * a soft chiquita is a dull pop and the ball hardly bounces. Each material has its own character:
 *  - racket: a short click of the foam face plus a dull body (higher and cracking when hit hard),
 *  - floor: a soft thud of the sand-filled turf, higher and snappier when the ball comes in fast,
 *  - glass: a thump with a ringing "tonk" that lasts longer the harder it is hit,
 *  - mesh: a metallic rattle of the loose fence,
 *  - net: a dull cord thump.
 */
export function impactSound(kind: ImpactKind, power: number): void {
  if (!getSave().settings.sound) return;
  try {
    const c = audioContext();
    if (!c) return;
    if (c.state === 'suspended') void c.resume();
    const p = Math.max(0.05, Math.min(1, power));
    loadSamples(c);
    if (kind === 'glass' && c.currentTime < glassQuietUntil) return;
    // The glass and the fence are different materials and NEVER share a recording (see `wallSound` in sfxKind.ts): three strengths each,
    // chosen by the ball's speed. A missing file falls through to the same material's medium file and then to its own synthesised sound.
    if (kind === 'glass' || kind === 'mesh') {
      const w = wallSound(kind, p);
      if (playSample(c, w.sample, w.volume, w.boost)) return;
    }
    // Por Tres / Por Cuatro: the owner's power-shot recording, full volume (the crowd's "ooh" is started by the match, see crowdOoh).
    if (kind === 'hit_power') {
      if (playSample(c, 'hit_power', 1)) return;
      kind = 'hit_smash';
    }
    // The serve in three strengths (owner's hall recordings, v0.194), by the speed of the serve: Hard glass and At opponent are heavy
    // with a long body, Spin glass a full flat hit, the T-serve darker and a little lower. Never quiet: a serve opens the point.
    if (kind === 'hit_serve') {
      const v = 0.6 + 0.4 * p;
      if (p >= 0.8 && playSample(c, 'serve_hard', v, 1.05)) return;
      if (p < 0.66 && playSample(c, 'serve_soft', v, 1)) return;
      if (playSample(c, 'hit_serve', v, 1.02)) return;
    }
    // The volley is a full padel hit, also as a block: the power only changes the volume a little (never below 60 %).
    if (kind === 'hit_volley') {
      if (playSample(c, 'hit_volley', 0.6 + 0.4 * p, 1.05)) return;
    }
    // Strength and technique (owner's hall recordings of 2.12): a hard hit of a drive technique sometimes plays the heavy, full hall hit
    // with extra presence, a soft touch (dejada, lob, bandeja, a block, a soft volley) the darker, shorter, quieter one. Half of the
    // time only, so the shot's own recordings stay in the rotation.
    if (kind.startsWith('hit_') && Math.random() < 0.5) {
      if (p >= 0.8 && HARD_HITS.has(kind) && playSample(c, 'hit_hard', p)) return;
      if (p <= 0.4 && SOFT_HITS.has(kind) && playSample(c, 'hit_soft', p)) return;
    }
    // The floor recordings are quieter than a racket hit: a bounce must not cover the shots.
    if (playSample(c, kind, p, kind === 'floor' ? 0.6 : 1)) return;
    if (kind.startsWith('hit_')) {
      kind = HIT_FALLBACK[kind as HitKind];
      if (playSample(c, kind, p)) return;
    }
    if (kind.startsWith('racket_') || kind === 'power_smash') kind = 'racket';
    const jitter = 0.94 + Math.random() * 0.12;
    switch (kind) {
      case 'racket':
        burst(c, 0, 0.018 + 0.03 * p, 0.25 + 0.5 * p, 'bandpass', (1700 + 1800 * p) * jitter, 0.9);
        tone(c, 0, 0.05 + 0.06 * p, 0.2 + 0.4 * p, (170 + 140 * p) * jitter, 90, 'triangle');
        if (p > 0.7) burst(c, 0, 0.07, 0.35 * p, 'highpass', 3500, 0.7);
        break;
      case 'floor':
        tone(c, 0, 0.06, 0.12 + 0.4 * p, (120 + 90 * p) * jitter, 60);
        burst(c, 0, 0.03 + 0.02 * p, 0.05 + 0.25 * p, 'lowpass', 700 + 800 * p);
        if (p > 0.5) burst(c, 0, 0.012, 0.15 * p, 'bandpass', 2400, 1.2);
        break;
      case 'glass':
        tone(c, 0, 0.07, 0.15 + 0.45 * p, 100 * jitter, 55);
        burst(c, 0, 0.025, 0.1 + 0.3 * p, 'bandpass', 1300 * jitter, 1);
        for (const [f, d, v] of [[520, 0.2, 0.1], [790, 0.28, 0.07], [1240, 0.16, 0.05]] as const) {
          tone(c, 0.004, d * (0.5 + p), v * (0.3 + p), f * jitter, f * 0.97);
        }
        break;
      case 'mesh':
        for (let i = 0; i < 4 + Math.round(4 * p); i++) {
          burst(c, i * (0.008 + Math.random() * 0.01), 0.03 + 0.02 * p, (0.1 + 0.2 * p) * (1 - i * 0.08), 'highpass', 2600 + Math.random() * 1500, 1.5);
        }
        tone(c, 0, 0.2 + 0.2 * p, 0.04 + 0.06 * p, 1400 * jitter, 1250, 'triangle');
        tone(c, 0.01, 0.15 + 0.15 * p, 0.03 + 0.05 * p, 2150 * jitter, 2000, 'triangle');
        break;
      case 'net':
        burst(c, 0, 0.09, 0.1 + 0.25 * p, 'lowpass', 520);
        tone(c, 0, 0.08, 0.1 + 0.2 * p, 130, 80);
        break;
    }
  } catch {
    // Audio is optional: never let a sound error break the game.
  }
}

/**
 * Powerful Smash: a rising whoosh that ends in a deep boom with a crack on top and a short ring of the glass, so that it sounds
 * heavier than any ordinary smash. Quiet when the sound setting is off.
 */
export function powerSmashSound(): void {
  if (!getSave().settings.sound) return;
  try {
    const c = audioContext();
    if (!c) return;
    if (c.state === 'suspended') void c.resume();
    loadSamples(c);
    if (playSample(c, 'power_smash', 1)) {
      glassQuietUntil = c.currentTime + 1.4;
      return;
    }
    // The wind-up: a sweep that climbs and a hiss that gets brighter.
    tone(c, 0, 0.16, 0.16, 180, 900, 'sawtooth');
    burst(c, 0, 0.16, 0.18, 'bandpass', 1800, 0.8);
    // The blow: a deep boom, a crack and a rattle of the glass.
    tone(c, 0.15, 0.34, 0.55, 110, 38);
    tone(c, 0.15, 0.12, 0.3, 320, 90, 'triangle');
    burst(c, 0.15, 0.05, 0.5, 'highpass', 3200, 0.7);
    burst(c, 0.16, 0.22, 0.22, 'lowpass', 900);
    for (const [f, d, v] of [[660, 0.34, 0.1], [990, 0.28, 0.07], [1480, 0.22, 0.05]] as const) tone(c, 0.17, d, v, f, f * 0.97);
  } catch {
    // Audio is optional: never let a sound error break the game.
  }
}

/**
 * The applause after a point, from the owner's small-hall recording: a point gets a quiet, short burst (faded out early), a long
 * rally a little more, a game most of it, the match all of it at full volume. Volumes and fades are set here.
 */
export type CrowdMoment = 'point' | 'rally' | 'showy' | 'game' | 'match';
/** `showy`: a point won straight away by a special shot or a Por Tres / Por Cuatro: a strong reaction, between a game and a match. */
const CROWD: Record<CrowdMoment, { power: number; fade?: Fade }> = {
  point: { power: 0.15, fade: { at: 0.6, len: 0.7 } },
  rally: { power: 0.35, fade: { at: 1.0, len: 0.9 } },
  game: { power: 0.6, fade: { at: 1.9, len: 1.2 } },
  showy: { power: 0.8, fade: { at: 2.4, len: 1.1 } },
  match: { power: 1 },
};

export function crowdSound(moment: CrowdMoment): void {
  if (!getSave().settings.sound) return;
  try {
    const c = audioContext();
    if (!c) return;
    if (c.state === 'suspended') void c.resume();
    loadSamples(c);
    const m = CROWD[moment];
    // A running "ooh" (after a Por Tres / Powerful Smash) and the applause are ONE reaction: the applause swells in under the "ooh"
    // (it skips the first 0.4 s of the clip, so there is no second burst from the beginning) while the "ooh" dies away slowly.
    const joined = !!oohGain && c.currentTime < oohEnds;
    if (joined && oohGain) {
      const t = c.currentTime;
      oohGain.gain.cancelScheduledValues(t);
      oohGain.gain.setValueAtTime(oohGain.gain.value, t);
      oohGain.gain.linearRampToValueAtTime(0.0001, t + 1.5);
      oohGain = null;
    }
    if (playSample(c, 'crowd_game', m.power, 1, 1, 0, m.fade, joined ? 0.5 : moment === 'match' ? 0.4 : 0.3, joined ? 0.4 : 0)) {
      lastCrowdAt = c.currentTime;
      return;
    }
  } catch {
    // Audio is optional.
  }
  sfx('point');
}

/** One more wave of the same applause, for as long as something is being celebrated: each swells in while the last one dies away, so it never starts again from the beginning. */
export const crowdWave = (power: number): void => quiet((c) => {
  if (playSample(c, 'crowd_game', power, 1, 1, 0, { at: 1.2, len: 1.3 }, 0.7, 0.4 + Math.random() * 0.5)) lastCrowdAt = c.currentTime;
});

let oohUntil = 0;
let oohGain: GainNode | null = null;
let oohEnds = 0;
/**
 * The crowd's surprised "ooh" after a special shot or a Por Tres / Por Cuatro / Powerful Smash, a moment after the hit; never twice
 * within 4 s. `full`: the shot wins the point (the applause follows and joins it); `light`: the ball stays in play (or the shot is
 * an error), so only a quieter, shorter murmur. Each strength has its own recordings (soft / usual / big, two of each, one chosen at
 * random) so it does not wear out; every one swells from silence.
 */
export function crowdOoh(strength: 'full' | 'light'): void {
  if (!getSave().settings.sound) return;
  try {
    const c = audioContext();
    if (!c || c.currentTime < oohUntil) return;
    if (c.state === 'suspended') void c.resume();
    loadSamples(c);
    const full = strength === 'full';
    const kind: UiSample = full ? (Math.random() < 0.45 ? 'crowd_ooh_big' : 'crowd_ooh') : Math.random() < 0.7 ? 'crowd_ooh_soft' : 'crowd_ooh';
    const power = full ? (kind === 'crowd_ooh_big' ? 0.5 : 0.45) : kind === 'crowd_ooh_soft' ? 0.38 : 0.2;
    // an older manifest without the strengths still has the plain "ooh"
    const have = (sampleBuffers[kind]?.length ?? 0) > 0;
    if (playSample(c, have ? kind : 'crowd_ooh', power, 1, 1, 0.25, undefined, 0.15)) {
      oohUntil = c.currentTime + (full ? 4 : 2.5);
      oohGain = lastGain;
      oohEnds = c.currentTime + 0.25 + lastSeconds;
      lastCrowdAt = c.currentTime;
    }
  } catch {
    // Audio is optional.
  }
}

/**
 * The cut-in of a special shot (the yellow / red band with the shot's name, ~1.25 s): the owner's choice of 30.11
 * (tools/make_power_smash.py, v3): three giant steps coming closer, a whoosh, the bang at ~1 s, then the ground shakes.
 */
export function specialSound(): void {
  if (!getSave().settings.sound) return;
  try {
    const c = audioContext();
    if (!c) return;
    if (c.state === 'suspended') void c.resume();
    loadSamples(c);
    if (playJingle(c, 'special', 0.7)) return;
  } catch {
    // Audio is optional.
  }
  sfx('point', 0.8);
}

// ---------- the feel of a match (1.1): recordings from tools/make_match_feel.py, silent until they have loaded ----------

function quiet(play: (c: AudioContext) => void): void {
  if (!getSave().settings.sound) return;
  try {
    const c = audioContext();
    if (!c) return;
    if (c.state === 'suspended') void c.resume();
    loadSamples(c);
    play(c);
  } catch {
    // Audio is optional.
  }
}

/** The weight under a perfectly timed hit; the crack of the racket is the shot's own sound. */
export const perfectSound = (gain = 0.75): void => quiet((c) => void playJingle(c, 'perfect', gain));
/** One beat of the heart before a big point (`strength` 0..1). */
export const heartbeatSound = (strength: number): void => quiet((c) => void playJingle(c, 'heartbeat', 0.7 * strength));
/** The hit and the bounce of a slow-motion replay: the same recordings, slowed. */
export const replaySound = (what: 'hit' | 'floor'): void => quiet((c) => void playSample(c, what === 'hit' ? 'hit_flat' : 'floor', 1, what === 'hit' ? 0.85 : 1.1, what === 'hit' ? 0.55 : 0.5));

/** The ball the hero keeps up in the main menu: the racket's own sound, very quiet. */
export const juggleSound = (): void => quiet((c) => void playSample(c, 'hit_volley', 0.02, 0.28, 1.2));
/** The stands cheer for a moment (he celebrates in the main menu). */
export const cheerSound = (): void => quiet((c) => void playSample(c, 'crowd_game', 0.25, 1, 1, 0, { at: 1.1, len: 1.2 }, 0.25));

let hall: { src: AudioBufferSourceNode; gain: GainNode } | null = null;
let hallAt = 0;
let watching = false;
/** The loudest the hall gets (its murmur lies well under the hits). */
const HALL_GAIN = 0.3;

/**
 * The murmur of the hall: `level` 0..1, reached in about `secs`. Call it as often as you like; it starts by itself once the recording
 * has loaded and goes silent while the app is in the background or the sound is off.
 */
export function hallMurmur(level: number, secs = 0.8): void {
  if (!getSave().settings.sound) {
    hallOff();
    return;
  }
  if (hall && Math.abs(level - hallAt) < 0.015) return;
  quiet((c) => {
    if (!hall) {
      const buffer = sampleBuffers.hall_murmur?.[0];
      if (!buffer || document.hidden) return;
      const src = c.createBufferSource();
      src.buffer = buffer;
      src.loop = true;
      const gain = c.createGain();
      gain.gain.value = 0;
      src.connect(gain);
      gain.connect(c.destination);
      src.start(0, Math.random() * buffer.duration);
      hall = { src, gain };
      if (!watching) {
        watching = true;
        // a loop would go on playing behind another app; it comes back by itself with the next call
        document.addEventListener('visibilitychange', () => { if (document.hidden) hallOff(0.05); });
      }
    }
    hallAt = level;
    hall.gain.gain.setTargetAtTime(level * HALL_GAIN, c.currentTime, Math.max(0.02, secs / 3));
  });
}

export function hallOff(secs = 0.4): void {
  if (!hall || !ctx) return;
  const h = hall;
  hall = null;
  hallAt = 0;
  try {
    h.gain.gain.setTargetAtTime(0, ctx.currentTime, secs / 3);
    h.src.stop(ctx.currentTime + secs * 2);
  } catch {
    // already stopped
  }
}
