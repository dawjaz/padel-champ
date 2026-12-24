// Things over the match and the camp's minigames: the questions, tips and cutscenes on a tall phone, and the four games played by themselves.
import fs from 'fs';
import { midCareer, open } from './lib.mjs';
const out = process.argv[2] ?? '/tmp/ui-extra'; fs.mkdirSync(out, { recursive: true });
let bad = 0; const say = (n, list) => { for (const i of new Set(list)) { bad++; console.log(`${n}: ${i}`); } };
for (const lang of (process.env.LANGS ?? 'en,es').split(',')) {
  const { browser, page, shot } = await open({ lang });
  await midCareer(page);
  await page.evaluate(async () => { window.__les = (await import('/src/tutorial/lessons.ts')).LESSONS; });
  for (const h of ['confirm', 'pause']) {
    await page.evaluate((h) => { window.__goto('MatchScene', { practice: null, career: h === 'confirm' ? { opponents: window.__players.cpu, name: 'X', city: 'Rome' } : null }); window.__step(900, 33); const m = window.__game.scene.getScene('MatchScene'); m.started = true; m.exitButton.bg.emit('pointerdown', {}); window.__step(500, 33); }, h);
    say(`${h} ${lang}`, await page.evaluate(() => window.__audit())); await shot(`${out}/${h}-${lang}.jpg`);
  }
  const n = await page.evaluate(() => window.__les.length);
  for (let i = 0; i < n; i++) {
    const pages = await page.evaluate((i) => window.__les[i].pages.length, i);
    for (let k = 0; k < pages; k++) {
      await page.evaluate(([i, k]) => { const g = window.__game; if (k === 0) { window.__goto('MatchScene', { practice: null, career: null }); window.__step(300, 33); const m = g.scene.getScene('MatchScene'); m.scene.pause(); m.scene.launch('TipScene', { queue: [window.__les[i].id], under: 'MatchScene', tip: true }); } else { const t = g.scene.getScene('TipScene'); t.page = k; t.render(); } window.__step(1500, 33); }, [i, k]);
      const all = []; for (let q = 0; q < 6; q++) { all.push(...await page.evaluate(() => { window.__step(700, 33); return window.__audit(); })); if (q === 2) await shot(`${out}/tip-${lang}-${String(i).padStart(2, '0')}-${k}.jpg`); }
      say(`tip ${i}/${k} ${lang}`, all);
    }
  }
  for (const occ of ['gameWon', 'gameLost', 'matchWon', 'matchLost', 'preMatch']) {
    await page.evaluate((o) => { window.__goto('MatchScene', { practice: null, career: null }); window.__step(300, 33); const m = window.__game.scene.getScene('MatchScene'); m.scene.launch('CutsceneScene', { occasion: o, variant: 'a', short: false, cast: m.cutCast(), under: 'MatchScene' }); m.scene.pause(); window.__step(300, 33); }, occ);
    await page.waitForTimeout(400); await page.evaluate(() => window.__step(1300, 33));
    say(`cut ${occ} ${lang}`, await page.evaluate(() => window.__audit())); await shot(`${out}/cut-${occ}-${lang}.jpg`);
  }
  for (const game of ['targets', 'serve', 'timing', 'smash']) {
    await page.evaluate((g) => { window.__goto('MinigameScene', { game: g, training: false }); window.__step(500, 33); }, game);
    const all = [];
    for (let t = 0; t < 70; t++) {
      all.push(...await page.evaluate((t) => { const m = window.__game.scene.getScene('MinigameScene'); if (!window.__game.scene.isActive('MinigameScene')) return []; window.__step(330, 33); const a = window.__audit(); if (t % 3 === 1) { const z = m.children.list.filter((o) => o.type === 'Zone' && o.input?.enabled && !(o.width === 72 && o.y > 600) && !(o.width === 96)); const pick = z[z.length - 1]; const ev = { x: 300, y: 380, worldX: 150, worldY: 190, isDown: true, event: { timeStamp: window.__t }, time: window.__t, downTime: window.__t }; pick?.emit('pointerdown', ev); pick?.emit('pointerup', ev); } return a; }, t));
      if (t % 14 === 5) await shot(`${out}/game-${game}-${lang}-${String(t).padStart(2, '0')}.jpg`);
    }
    say(`game ${game} ${lang}`, all.map((x) => x.replace(/\(\d+\)$/, '')).filter((x) => !x.includes('[48x52]'))); // (the spots of a serve are touch areas on the court: they may meet)
  }
  await browser.close();
}
console.log(bad ? `${bad} overlaps` : 'no overlaps'); process.exit(bad ? 1 : 0);
