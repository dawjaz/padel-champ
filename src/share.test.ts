import { describe, expect, it } from 'vitest';
import { fileNameOf, wasCancelled } from './share';

describe('sharing a picture', () => {
  it('names the file so that every phone takes it', () => {
    expect(fileNameOf('Club Cup', 'Gdańsk')).toBe('portres-club-cup-gdansk.jpg');
    expect(fileNameOf('PT Premier II', 'São Paulo')).toBe('portres-pt-premier-ii-sao-paulo.jpg');
  });
  it('a closed share sheet is not an error', () => {
    expect(wasCancelled(new Error('Share canceled'))).toBe(true);
    expect(wasCancelled(Object.assign(new Error('x'), { name: 'AbortError' }))).toBe(true);
    expect(wasCancelled(new Error('No space left'))).toBe(false);
    expect(wasCancelled(null)).toBe(false);
  });
});
