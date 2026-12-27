import { Haptics, ImpactStyle } from '@capacitor/haptics';
import { getSave } from './save';

let last = 0;
/** A short tap of the phone's motor (the app; in a browser navigator.vibrate where it exists). Off in Settings > VIBRATION. */
export function buzz(kind: 'light' | 'medium' | 'heavy'): void {
  if (!getSave().settings.vibration) return;
  const now = performance.now();
  if (now - last < 60) return;
  last = now;
  const style = kind === 'light' ? ImpactStyle.Light : kind === 'medium' ? ImpactStyle.Medium : ImpactStyle.Heavy;
  void Haptics.impact({ style }).catch(() => undefined);
}

const STYLES = { light: ImpactStyle.Light, medium: ImpactStyle.Medium, heavy: ImpactStyle.Heavy } as const;
/** Several taps in a row (a heartbeat, a perfect hit): [ms from now, strength]. They are felt as one thing, so they ignore the pause between buzzes. */
export function rhythm(taps: ReadonlyArray<readonly [number, keyof typeof STYLES]>): void {
  if (!getSave().settings.vibration) return;
  const play = (kind: keyof typeof STYLES): void => void Haptics.impact({ style: STYLES[kind] }).catch(() => undefined);
  for (const [at, kind] of taps) {
    if (at <= 0) play(kind);
    else setTimeout(() => play(kind), at);
  }
  last = performance.now() + Math.max(...taps.map((t) => t[0]));
}
