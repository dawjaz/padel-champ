// Start the server with VITE_STORE=1 (the store's version number on the title screen).
// Takes the raw captures of the store screenshots by playing matches headless (dev server on port 5199, Playwright as in tools/ui_audit).
// node store/capture.mjs   ->  store/raw/*.png (9:16, Google Play) and store/raw/tall/*.png (matches on a tall phone, App Store)
import fs from 'fs';
import { fileURLToPath } from 'url';
import { midCareer, open } from '../tools/ui_audit/lib.mjs';
const RAW = fileURLToPath(new URL('./raw/', import.meta.url));
fs.mkdirSync(RAW + 'tall', { recursive: true });
const src = fs.readFileSync(new URL('../tools/ui_audit/match.mjs', import.meta.url), 'utf8');
const init = src.match(/await page\.evaluate\(async \(\[practice, city\]\) => \{[\s\S]*?\}, \[PRACTICE, CITY\]\);/)[0];
const drive = new (Object.getPrototypeOf(async () => {}).constructor)('page', 'PRACTICE', 'CITY', init);
const save = async (page, path) => {
  const url = await page.evaluate(() => { window.__step(1, 1); return window.__game.canvas.toDataURL('image/png'); });
  fs.writeFileSync(path, Buffer.from(url.split(',')[1], 'base64'));
  console.log(path.replace(RAW, ''));
};
for (const h of [640, 780]) {
  const dir = h === 640 ? RAW : RAW + 'tall/';
  const want = new Set(['menu', 'aim', 'special', 'ring', 'winner']);
  for (let seed = 5; seed < 40 && want.size; seed += 4) {
    const { browser, page } = await open({ lang: 'en', h, seed });
    await midCareer(page, { level: 14, enter: false });
    if (seed === 5 && h === 640) {
      await page.evaluate(async () => {
        const s = await import('/src/save.ts'), p = await import('/src/career/profile.ts');
        s.updateSave((d) => { let q = d.profile; const keys = ['power', 'spin', 'technique', 'accuracy', 'stamina', 'speed', 'defense']; for (let i = 0; i < 60 && p.freePoints(q) > 3; i++) q = p.spend(q, keys[(i * 3) % 7]) ?? q; return { ...d, profile: { ...q, coins: 2450 } }; });
      });
      for (const [key, file] of [['StartScene', 'start'], ['TitleScene', 'title'], ['CharacterScene', 'hero']]) {
        await page.evaluate((k) => { window.__goto(k); window.__step(2600, 33); }, key);
        await save(page, `${dir}${file}.png`);
      }
    }
    await drive(page, '', '');
    let hold = '', won = 0;
    for (let i = 0; i < 9000 && want.size; i++) {
      const s = await page.evaluate(() => {
        window.__drive(16.67);
        const g = window.__game, m = g.scene.getScene('MatchScene'), draw = g.scene.render;
        if (!g.scene.isActive('MatchScene')) return null;
        g.scene.render = () => undefined; window.__t += 16.67; g.step(window.__t, 16.67); g.scene.render = draw;
        const z = m.menu.filter((o) => o.type === 'Zone' && o.depth === 9101).length, left = m.ringDueAt - m.time.now;
        const texts = m.children.list.filter((o) => o.type === 'Text' && o.visible && o.alpha > 0.95).map((o) => o.text).join('|');
        return { z, w: window.__w, aim: m.aiming, left, ball: m.ball.visible, cut: m.cutIn, busy: m.busy, x: m.ballFloor.x, bz: m.ballFloor.z, texts };
      });
      if (!s) break;
      let k = '';
      if (want.has('menu') && s.z >= 7 && s.w > 420 && s.ball) k = 'menu';
      else if (want.has('aim') && s.aim && s.w > 430 && s.w < 500 && s.ball) k = 'aim';
      else if (want.has('special') && s.cut && hold.startsWith('cut') && hold.length > 26 && /DANI|LUCY/.test(s.texts)) k = 'special';
      else if (want.has('ring') && s.left > 240 && s.left < 300 && !s.z && s.bz > 11 && /RING/.test(s.texts)) k = 'ring';
      else if (want.has('winner') && /WINNER!/.test(s.texts) && /POINT TO YOU|GAME TO YOU/.test(s.texts) && ++won > 38) k = 'winner'; // after the flash
      if (!/WINNER!/.test(s.texts)) won = 0;
      hold = s.cut ? (hold.startsWith('cut') ? hold + '.' : 'cut') : '';
      if (k) { want.delete(k); await save(page, `${dir}${k}.png`); }
    }
    await browser.close();
  }
  if (want.size) console.log('missing', h, [...want].join());
}
