// Second half of `npm run build:phone`: the test page goes into the debug build of the Android app ("PorTres Test"). Files in src/debug win
// over src/main, so the ordinary build that `build:app` has just put into src/main stays as it is and a release never sees the test page.
import { cpSync, existsSync, renameSync, rmSync } from 'node:fs';

const from = 'dist-test';
const to = 'android/app/src/debug/assets/public';
if (!existsSync(`${from}/testpage.html`)) throw new Error('dist-test/testpage.html is missing: run npm run build:phone');
rmSync(to, { recursive: true, force: true });
cpSync(from, to, { recursive: true });
for (const p of ['landing', 'proto', 'sounds.html']) rmSync(`${to}/${p}`, { recursive: true, force: true });
renameSync(`${to}/testpage.html`, `${to}/index.html`);
console.log('\nPorTres Test is ready. Now: npx cap open android, pick the phone, press Run.');
