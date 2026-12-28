import { Capacitor, registerPlugin } from '@capacitor/core';
import { Haptics, ImpactStyle } from '@capacitor/haptics';
import { getSave } from './save';

/** Android only (android/app/src/main/java/.../GameHapticsPlugin.java): vibration that counts as a game's, not as a touch of the keyboard. */
interface GameHaptics {
  play(o: { times: number[]; strengths: number[] }): Promise<void>;
  info(): Promise<Record<string, unknown>>;
}
const own = Capacitor.getPlatform() === 'android' ? registerPlugin<GameHaptics>('GameHaptics') : null;

const STYLES = { light: ImpactStyle.Light, medium: ImpactStyle.Medium, heavy: ImpactStyle.Heavy } as const;
type Kind = keyof typeof STYLES;
/** How long (ms) and how strong (0 to 255) a tap is. */
const TAP: Record<Kind, [number, number]> = { light: [50, 110], medium: [43, 180], heavy: [60, 255] };

/** Taps at their times as one row of silence and vibration in turn, beginning with silence (what Android plays by itself, exactly in time). */
export function waveform(taps: ReadonlyArray<readonly [number, Kind]>): { times: number[]; strengths: number[] } {
  const times: number[] = [];
  const strengths: number[] = [];
  let end = 0;
  for (const [at, kind] of [...taps].sort((a, b) => a[0] - b[0])) {
    const [long, strong] = TAP[kind];
    const from = Math.max(end, at, 0);
    times.push(Math.round(from - end), long);
    strengths.push(0, strong);
    end = from + long;
  }
  return { times, strengths };
}

let last = 0;
/** A short tap of the phone's motor (the app; in a browser navigator.vibrate where it exists). Off in Settings > VIBRATION. */
export function buzz(kind: Kind): void {
  if (!getSave().settings.vibration) return;
  const now = performance.now();
  if (now - last < 60) return;
  last = now;
  if (own) void own.play(waveform([[0, kind]])).catch(() => undefined);
  else void Haptics.impact({ style: STYLES[kind] }).catch(() => undefined);
}

/** Several taps in a row (a heartbeat, a perfect hit): [ms from now, strength]. They are felt as one thing, so they ignore the pause between buzzes. */
export function rhythm(taps: ReadonlyArray<readonly [number, Kind]>): void {
  if (!getSave().settings.vibration) return;
  last = performance.now() + Math.max(...taps.map((t) => t[0]));
  if (own) {
    void own.play(waveform(taps)).catch(() => undefined);
    return;
  }
  const play = (kind: Kind): void => void Haptics.impact({ style: STYLES[kind] }).catch(() => undefined);
  for (const [at, kind] of taps) {
    if (at <= 0) play(kind);
    else setTimeout(() => play(kind), at);
  }
}

/** What the phone says about vibration (the test report); empty outside the Android app. */
export const hapticsInfo = async (): Promise<string> => {
  if (!own) return '';
  try {
    return Object.entries(await own.info()).map(([k, v]) => `${k} ${String(v)}`).join(', ');
  } catch (e) {
    return `błąd: ${String((e as Error)?.message ?? e)}`;
  }
};
