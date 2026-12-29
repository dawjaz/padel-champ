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
const LEVEL = 24;
/** The screens that need no match: staged, `look` runs in the page and leaves the picture on the canvas. */
const STAGED = {
  // the Scorpion in its cut-in, at the moment he meets the ball
  special: async () => {
    const { SHOTS } = await import('/src/game/catalog.ts');
    window.__goto('MatchScene', { practice: 'court', career: null }); window.__step(1500);
    const s = window.__game.scene.getScene('MatchScene');
    s.court.sit = 'net'; s.practiceMenu(); window.__step(1600); s.clearMenu();
    s.practice = null; s.refreshScore?.();
    s.performHit(SHOTS.find((x) => x.id === 'sp_scorpion'), 'middle', undefined, { force: 'winner' });
    window.__step(810);
    s.say?.('Dani: Scorpion!'); window.__step(17);
  },
  tiles: async () => {
    window.__goto('SpecialScene'); window.__step(200);
    const s = window.__game.scene.getScene('SpecialScene');
    s.choose(s.tiles.find((t) => t.sp.id === 'sp_scorpion'), s.tiles[1].y - s.tiles[0].y || s.tiles[2].y - s.tiles[0].y - 8);
    s.ms = 40; window.__step(16);
  },
  locker: async () => { const v = await import('/src/save.ts'); v.updateSave((d) => ({ ...d, purchases: { ...d.purchases, looks: ['portres_outfit_solera'] } })); window.__goto('WardrobeScene', { from: 'TitleScene', show: { slot: 'outfit', id: 'solera' } }); window.__step(2600, 33); },
  card: async () => {
    const { showTitleCard } = await import('/src/scenes/TitleCardScene.ts');
    window.__goto('CupsScene', { from: 'TitleScene' }); window.__step(300);
    showTitleCard(window.__game.scene.getScene('CupsScene'), { division: 'major', city: 'Paris', season: 2 });
    for (let i = 0; i < 40; i++) { window.__step(100, 33); await new Promise((r) => setTimeout(r, 40)); }
  },
  title: async () => { window.__goto('TitleScene'); window.__step(2600, 33); },
};
const only = process.argv.slice(2);
for (const h of [640, 780]) {
  const dir = h === 640 ? RAW : RAW + 'tall/';
  for (const [name, look] of Object.entries(STAGED)) {
    if (only.length && !only.includes(name)) continue;
    const { browser, page } = await open({ lang: 'en', h, sharp: 3 });
    await midCareer(page, { level: LEVEL, enter: false });
    await page.evaluate(look);
    await save(page, `${dir}${name}.png`);
    await browser.close();
  }
  const want = new Set(['menu', 'aim', 'ring'].filter((x) => !only.length || only.includes(x)));
  for (let seed = 5; seed < 40 && want.size; seed += 4) {
    const { browser, page } = await open({ lang: 'en', h, seed, sharp: 3 });
    await midCareer(page, { level: LEVEL, enter: false });
    await drive(page, '', '');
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
      else if (want.has('ring') && s.left > 240 && s.left < 300 && !s.z && s.bz > 11 && /RING/.test(s.texts)) k = 'ring';
      if (k) { want.delete(k); await save(page, `${dir}${k}.png`); }
    }
    await browser.close();
  }
  if (want.size) console.log('missing', h, [...want].join());
}
