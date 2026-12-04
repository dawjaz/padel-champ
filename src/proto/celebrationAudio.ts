// Sound of the celebrations prototype: recorded-quality files only (public/proto/sounds, made by tools/make_celebration_sounds.py).
// No synthesised fallback: a missing file is silent, never a beep.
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
let ctx: AudioContext | null = null;
let master: AudioNode;
let shell = 0;
let lastShell = -9;

/** Must be called from a touch (browsers keep audio locked until then). Resolves when every file is ready. */
export async function unlockAudio(): Promise<void> {
  ctx = new AudioContext();
  void ctx.resume();
  // A gentle limiter: many fireworks over a fanfare never distort.
  const limiter = ctx.createDynamicsCompressor();
  limiter.threshold.value = -8;
  limiter.knee.value = 8;
  limiter.ratio.value = 8;
  limiter.attack.value = 0.004;
  limiter.release.value = 0.25;
  limiter.connect(ctx.destination);
  master = limiter;
  await Promise.all(
    [...SINGLE, ...FIREWORKS].map(async (name) => {
      try {
        const data = await (await fetch(new URL(`sounds/${name}.mp3`, document.baseURI).href)).arrayBuffer();
        buffers.set(name, await ctx!.decodeAudioData(data));
      } catch {
        // a missing file stays silent
      }
    }),
  );
}

export function play(cue: Cue, volume = 1): void {
  if (!ctx) return;
  const firework = cue === 'firework';
  // A busy sky is quieter than it looks: at most one burst in 0.55 s, so the music stays clear.
  if (firework) {
    if (ctx.currentTime - lastShell < 0.55) return;
    lastShell = ctx.currentTime;
  }
  const buffer = buffers.get(firework ? FIREWORKS[shell++ % FIREWORKS.length] : cue);
  if (!buffer) return;
  const src = ctx.createBufferSource();
  src.buffer = buffer;
  if (firework) src.playbackRate.value = 0.92 + Math.random() * 0.16;
  const gain = ctx.createGain();
  gain.gain.value = volume * (firework ? 0.3 + Math.random() * 0.14 : 0.9);
  src.connect(gain);
  gain.connect(master);
  const voice = { src, gain };
  playing.add(voice);
  src.onended = () => playing.delete(voice);
  src.start();
}

/** A new scene: what is still sounding dies away softly instead of being cut. */
export function fadeAll(seconds = 0.9): void {
  if (!ctx) return;
  const t = ctx.currentTime;
  for (const { src, gain } of playing) {
    gain.gain.cancelScheduledValues(t);
    gain.gain.setValueAtTime(gain.gain.value, t);
    gain.gain.linearRampToValueAtTime(0.0001, t + seconds);
    src.stop(t + seconds + 0.05);
  }
  playing.clear();
}
