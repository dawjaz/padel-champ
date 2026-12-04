// Sound of the title ceremonies: files only (public/assets/audio/celebration, made by tools/make_celebration_sounds.py; the style
// is described in docs/SOUNDS.md, keep to it). No synthesised fallback: a missing file is silent, never a beep.
import { audioContext } from './audio';
import { getSave } from './save';

export type Cue =
  | 'firework' | 'title_tour' | 'title_premier' | 'title_slam' | 'title_finals' | 'match_point' | 'respect' | 'reward' | 'newspaper'
  | 'spotlight' | 'cup_rise' | 'count_1' | 'count_2' | 'count_3' | 'count_4' | 'count_5' | 'hall_of_fame' | 'golden';

const SINGLE: Array<Exclude<Cue, 'firework'>> = [
  'title_tour', 'title_premier', 'title_slam', 'title_finals', 'match_point', 'respect', 'reward', 'newspaper', 'spotlight', 'cup_rise',
  'count_1', 'count_2', 'count_3', 'count_4', 'count_5', 'hall_of_fame', 'golden',
];
const FIREWORKS = ['firework_1', 'firework_2', 'firework_3', 'firework_4'];

const buffers = new Map<string, AudioBuffer>();
const playing = new Set<{ src: AudioBufferSourceNode; gain: GainNode }>();
let base = 'assets/audio/celebration/';
let loading: Promise<void> | null = null;
let master: AudioNode | null = null;
let shell = 0;
let lastShell = -9;

/** For pages in a sub-folder (the preview page). */
export const setCelebrationBase = (path: string): void => {
  base = path;
};

/** Loads every file once; resolves when they are ready (a file that fails stays silent). */
export function loadCelebrationAudio(): Promise<void> {
  const c = audioContext();
  if (!c || !getSave().settings.sound) return Promise.resolve();
  if (c.state === 'suspended') void c.resume();
  loading ??= Promise.all(
    [...SINGLE, ...FIREWORKS].map(async (name) => {
      try {
        const data = await (await fetch(new URL(`${base}${name}.mp3`, document.baseURI).href)).arrayBuffer();
        buffers.set(name, await c.decodeAudioData(data));
      } catch {
        // a missing file stays silent
      }
    }),
  ).then(() => undefined);
  return loading;
}

function output(c: AudioContext): AudioNode {
  if (master) return master;
  // A gentle limiter: fireworks over a fanfare never distort.
  const limiter = c.createDynamicsCompressor();
  limiter.threshold.value = -8;
  limiter.knee.value = 8;
  limiter.ratio.value = 8;
  limiter.attack.value = 0.004;
  limiter.release.value = 0.25;
  limiter.connect(c.destination);
  return (master = limiter);
}

export function playCue(cue: Cue, volume = 1): void {
  if (!getSave().settings.sound) return;
  try {
    const c = audioContext();
    if (!c) return;
    const firework = cue === 'firework';
    // A busy sky is quieter than it looks: at most one burst in 0.55 s, so the music stays clear.
    if (firework) {
      if (c.currentTime - lastShell < 0.55) return;
      lastShell = c.currentTime;
    }
    const buffer = buffers.get(firework ? FIREWORKS[shell++ % FIREWORKS.length] : cue);
    if (!buffer) return;
    const src = c.createBufferSource();
    src.buffer = buffer;
    if (firework) src.playbackRate.value = 0.92 + Math.random() * 0.16;
    const gain = c.createGain();
    gain.gain.value = volume * (firework ? 0.3 + Math.random() * 0.14 : 0.9);
    src.connect(gain);
    gain.connect(output(c));
    const voice = { src, gain };
    playing.add(voice);
    src.onended = () => playing.delete(voice);
    src.start();
  } catch {
    // Audio is optional: never let a sound error break the game.
  }
}

/** A new picture: what is still sounding dies away softly instead of being cut. */
export function fadeCelebration(seconds = 0.9): void {
  const c = audioContext();
  if (!c) return;
  const t = c.currentTime;
  for (const { src, gain } of playing) {
    gain.gain.cancelScheduledValues(t);
    gain.gain.setValueAtTime(gain.gain.value, t);
    gain.gain.linearRampToValueAtTime(0.0001, t + seconds);
    src.stop(t + seconds + 0.05);
  }
  playing.clear();
}
