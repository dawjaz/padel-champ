import { describe, expect, it } from 'vitest';
import { summarizeFrames } from './fpsMeter';

describe('summarizeFrames', () => {
  it('is zero without frames', () => {
    expect(summarizeFrames([], 1000)).toEqual({ fps: 0, worstMs: 0, slow: 0 });
  });
  it('counts frames per second, the worst frame and the slow ones', () => {
    const gaps = [...Array(55).fill(16), 40, 50, 20, 18, 17];
    const s = summarizeFrames(gaps, 1000);
    expect(s.fps).toBe(60);
    expect(s.worstMs).toBe(50);
    expect(s.slow).toBe(2);
  });
  it('scales to the real window length', () => {
    expect(summarizeFrames(Array(30).fill(33), 1500).fps).toBe(20);
  });
});
