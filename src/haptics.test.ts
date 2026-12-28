import { describe, expect, it } from 'vitest';
import { waveform } from './haptics';

describe('waveform', () => {
  it('begins with silence and keeps the times of the taps', () => {
    expect(waveform([[0, 'heavy'], [110, 'light']])).toEqual({ times: [0, 60, 50, 50], strengths: [0, 255, 0, 110] });
  });
  it('puts taps that would overlap one after another', () => {
    expect(waveform([[0, 'heavy'], [20, 'medium']]).times).toEqual([0, 60, 0, 43]);
  });
});
