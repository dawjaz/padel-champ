// Plays matches by itself (English and Spanish, a tall and a short phone) and checks every quarter of a second that no text of the match
// touches a button, another text or the edge. node tools/ui_audit/match.mjs [out dir] [seconds] [seeds]
import fs from 'fs';
import { midCareer, open } from './lib.mjs';
const out = process.argv[2] ?? '/tmp/ui-match', secs = Number(process.argv[3] ?? 60), seeds = (process.argv[4] ?? '5').split(',').map(Number);
const only = process.argv[5]; // e.g. en780
fs.mkdirSync(out, { recursive: true });
let bad = 0;
for (const lang of ['en', 'es']) for (const h of (process.env.HEIGHTS ?? '780,640').split(',').map(Number)) for (const seed of seeds) {
  if (only && only !== `${lang}${h}`) continue;
  const { browser, page, shot } = await open({ lang, h, seed });
  await midCareer(page, { level: 14, enter: false });
  const PRACTICE = process.env.PRACTICE ?? ''; // '1' = the practice court, or one of its situations (runout, return, ...)
  const CITY = process.env.CITY ?? ''; // a career match in this city
  await page.evaluate(async ([practice, city]) => {
    window.__proj = (await import('/src/art/camera.ts')).project;
    window.__goto('MatchScene', { practice: practice ? 'court' : null, career: city ? { opponents: window.__players.cpu.map((p, i) => ({ ...p, name: ['Fernandez', 'Montgomery'][i] })), name: 'Test', city } : null });
    if (practice && practice !== '1') { window.__step(600, 33); const m = window.__game.scene.getScene('MatchScene'); m.court.sit = practice; m.practiceMenu(); }
    window.__w = 0; window.__q = 0; window.__seen = new Map(); window.__pick = 0; window.__hist = {};
    window.__drive = (dt) => {
      const g = window.__game, m = g.scene.getScene('MatchScene');
      if (!g.scene.isActive('MatchScene')) return g.scene.getScenes(true).map((s) => s.scene.key).join();
      const z = m.menu.filter((o) => o.type === 'Zone'); const court = z.find((o) => o.depth === 7992);
      if (z.length && !m.busy) {
        window.__w += dt;
        if (court) {
          const [x, zz] = [[3.6, 2.2], [-3.9, 2.6], [0.2, 1.8], [4.2, 6]][window.__q % 4]; const p = window.__proj(x, zz);
          if (window.__w > 300 && window.__w < 500) court.emit('pointerdown', { worldX: p.x, worldY: p.y, isDown: true });
          if (window.__w >= 800) { window.__w = 0; window.__q++; court.emit('pointerup', {}); }
        } else if (window.__w > 800) { window.__w = 0; const b = z.filter((o) => o.depth === 9101); window.__hist[b.length] = (window.__hist[b.length] ?? 0) + 1; b[(window.__pick++ * 7) % Math.max(1, b.length - (practice ? 1 : 0))]?.emit('pointerdown', {}); }
      } else window.__w = 0;
      if (m.ringDueAt && m.time.now >= m.ringDueAt - (window.__q % 3) * 90 && m.ringDueAt !== window.__rd) { window.__rd = m.ringDueAt; m.children.list.find((o) => o.type === 'Zone' && o.width === 360 && o.depth === 9995)?.emit('pointerdown', { event: { timeStamp: window.__t }, downTime: window.__t, time: window.__t }); }
      const run = m.children.list.find((o) => o.type === 'Zone' && (o.width === 260 || o.width === 156));
      if (run) { window.__r = (window.__r ?? 0) + dt; if (window.__r > 700) { window.__r = 0; run.emit('pointerdown', {}); } }
      return '';
    };
  }, [PRACTICE, CITY]);
  let n = 0; const seen = new Set(); let where = '';
  for (let t = 0; t < secs * 1000 && !where; t += 250) {
    const res = await page.evaluate(() => { for (let i = 0; i < 7; i++) { const w = window.__drive(33.3); if (w) return { w, issues: [] }; window.__step(33.3, 33.4); } const w = window.__drive(16.7); window.__step(16.7, 16.7); return { w, issues: window.__audit() }; });
    where = res.w;
    if (process.env.SHOTS && (t / 250) % Number(process.env.SHOTS) === 0) await shot(`${out}/s-${lang}${h}-${seed}-${String(t / 250).padStart(4, '0')}.jpg`);
    for (const i of res.issues) {
      const key = i.replace(/\(\d+\)$/, '').replace(/[\d.]+/g, '#');
      if (seen.has(key)) continue;
      seen.add(key); bad++;
      console.log(`${lang} ${h} seed ${seed} t=${(t / 1000).toFixed(1)}: ${i}`);
      if (n++ < 40) await shot(`${out}/${lang}${h}-${seed}-${String(Math.round(t / 100)).padStart(4, '0')}.jpg`);
    }
  }
  console.log(`-- ${lang} ${h} seed ${seed}: ${seen.size} kinds of overlap, menus ${JSON.stringify(await page.evaluate(() => window.__hist))} ${where}`);
  await browser.close();
}
process.exit(bad ? 1 : 0);
