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
