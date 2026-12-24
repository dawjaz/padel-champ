import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { APP_VERSION, GAME_VERSION, versionLabel } from './config';

// `npm run build:app` runs this first: a store build whose numbers differ stops here.
describe('version', () => {
  it('is the same in the game, on Android and on iOS', () => {
    expect(/versionName "([^"]+)"/.exec(readFileSync('android/app/build.gradle', 'utf8'))?.[1]).toBe(APP_VERSION);
    const ios = [...readFileSync('ios/App/App.xcodeproj/project.pbxproj', 'utf8').matchAll(/MARKETING_VERSION = ([^;]+);/g)].map((m) => m[1]);
    expect(ios.length).toBeGreaterThan(0);
    expect(new Set(ios)).toEqual(new Set([APP_VERSION]));
  });
  it('shows players only the store number', () => {
    expect(versionLabel(true)).toBe(`v${APP_VERSION}`);
    expect(versionLabel(false)).toBe(`v${APP_VERSION} (${GAME_VERSION})`);
  });
});
