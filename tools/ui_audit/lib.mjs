// Shared helpers of the UI audit (see run.mjs): opens the dev server in headless Chrome, steps the game clock by hand, and measures
// every visible text and button on the screen. Needs `npm run dev -- --port 5199` and Playwright (not a dependency of the game).
import { createRequire } from 'module';
const require = createRequire(import.meta.url);
const { chromium } = require(process.env.PLAYWRIGHT ?? 'playwright');

export async function open({ lang = 'en', w = 360, h = 780, dpr = 1, url = 'http://localhost:5199/', seed = 5, sharp = 2 } = {}) {
  const browser = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist', '--enable-unsafe-swiftshader', '--mute-audio'] });
  const page = await browser.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: dpr });
  page.on('pageerror', (e) => console.log('PAGE ERROR', e.message));
  await page.addInitScript((lang) => localStorage.setItem('padel-champ-26:save', JSON.stringify({ version: 2, settings: { sound: false, tutorialSeen: true, language: lang, aim: 'point', timing: 'ring', cutscenes: 'off', shotMenu: 'list' }, tips: { seen: [], off: true }, seasonIntro: 99 })), lang);
  // a sharper canvas than the game's own (store pictures): 3 = 1080 pixels across
  if (sharp !== 2) await page.route('**/src/config.ts*', async (r) => { const res = await r.fetch(); await r.fulfill({ response: res, body: (await res.text()).replace(/HD_SCALE = 2/, `HD_SCALE = ${sharp}`) }); });
  await page.goto(url);
  await page.waitForFunction(() => window.__game?.isRunning && window.__game.scene.getScenes(true).length && !window.__game.scene.isActive('BootScene'), null, { timeout: 90000 });
  await page.waitForTimeout(1200);
  await page.evaluate(async (seed) => {
    const g = window.__game;
    let s = seed;
    Math.random = () => { s = (s * 1664525 + 1013904223) % 4294967296; return s / 4294967296; };
    g.scene.getScenes(true).forEach((sc) => g.scene.stop(sc.scene.key));
    g.loop.stop();
    window.__t = performance.now() + 1000;
    performance.now = () => window.__t;
    // tweens run on Date.now(): without this they lag behind the scene's own clock
    const epoch = Date.now() - window.__t;
    Date.now = () => epoch + window.__t;
    // only the last frame of a step is drawn: drawing is by far the slowest part without a GPU
    const draw = g.scene.render;
    window.__step = (ms, dt = 16.7) => { for (let k = 0; k < ms; k += dt) { window.__t += dt; g.scene.render = k + dt < ms ? () => undefined : draw; g.step(window.__t, dt); } g.scene.render = draw; };
    window.__goto = (key, data) => { g.scene.getScenes(true).forEach((sc) => g.scene.stop(sc.scene.key)); g.scene.getScenes(false).filter((sc) => sc.scene.isPaused()).forEach((sc) => g.scene.stop(sc.scene.key)); window.__step(34); g.scene.start(key, data); window.__step(34); };
    /** Visible texts and buttons of the top scenes, in logical screen units; the overlaps between them. */
    /** Contrast of every text against the colour that fills most of its box (needs the frame just drawn); below `min` is reported. */
    window.__contrast = (min = 3) => {
      const list = window.__texts().filter((o) => o.kind === 'Text' && o.stroke === 0 && o.a >= 0.6 && o.y1 - o.y0 < 34 && /^#[0-9a-f]{6}$/i.test(o.colour ?? ''));
      const c = document.createElement('canvas'); c.width = g.scale.width; c.height = g.scale.height;
      const cx = c.getContext('2d', { willReadFrequently: true });
      window.__step(1); cx.drawImage(g.canvas, 0, 0);
      const S = g.scale.width / 360, lin = (v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4), L = (r, gg, b) => 0.2126 * lin(r / 255) + 0.7152 * lin(gg / 255) + 0.0722 * lin(b / 255);
      const out = [];
      for (const t of list) {
        const x = Math.max(0, Math.round((t.x0 - 3) * S)), y = Math.max(0, Math.round((t.y0 - 1) * S)), w = Math.min(c.width - x, Math.round((t.x1 - t.x0 + 6) * S)), h = Math.min(c.height - y, Math.round((t.y1 - t.y0 + 2) * S));
        if (w < 3 || h < 3) continue;
        const d = cx.getImageData(x, y, w, h).data, bins = new Map();
        for (let i = 0; i < d.length; i += 4) { const k = ((d[i] >> 4) << 8) | ((d[i + 1] >> 4) << 4) | (d[i + 2] >> 4); const e = bins.get(k) ?? [0, 0, 0, 0]; e[0]++; e[1] += d[i]; e[2] += d[i + 1]; e[3] += d[i + 2]; bins.set(k, e); }
        const n = parseInt(t.colour.slice(1), 16), tr = [(n >> 16) & 255, (n >> 8) & 255, n & 255];
        // the fill: the commonest colour that is not the text itself
        const best = [...bins.values()].filter((e) => Math.abs(e[1] / e[0] - tr[0]) + Math.abs(e[2] / e[0] - tr[1]) + Math.abs(e[3] / e[0] - tr[2]) > 30).sort((p, q) => q[0] - p[0])[0];
        const bg = best ? [best[1] / best[0], best[2] / best[0], best[3] / best[0]] : tr;
        const mixd = tr.map((v, i) => v * t.a + bg[i] * (1 - t.a));
        const a = L(...mixd), b = L(...bg), k = (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
        if (k < min) out.push(`CONTRAST ${k.toFixed(1)} "${t.text}" ${t.colour} on rgb(${bg.map(Math.round)})`);
      }
      return out;
    };
    window.__audit = () => {
      const W = 360, S = g.scale.width / W, H = g.scale.height / S;
      const scenes = g.scene.getScenes(false).filter((sc) => sc.sys.settings.visible && sc.sys.settings.status >= 5 && sc.sys.settings.status <= 7);
      // a veil (full-screen rectangle) hides what is under it
      let list = [];
      const walk = (sc, o, alpha, off, depth, scene, filter = o.cameraFilter) => {
        if (!o.visible) return;
        const a = alpha * (o.alpha ?? 1);
        if (o.type === 'Container') { for (const c of o.list) walk(sc, c, a, off, depth, scene, filter) /* getBounds of a child is in world units */; return; }
        if (o.type === 'Rectangle' && o.width >= W - 2 && o.height >= 600 && o.fillAlpha * a >= 0.6) { list = []; return; }
        if (o.type !== 'Text' && o.type !== 'Zone') return;
        if (o.type === 'Zone' && !o.input?.enabled) return;
        if (o.type === 'Text' && (!o.text.trim() || a < 0.35)) return;
        const cam = sc.cameras.cameras.find((c) => c.visible && !(filter & c.id)) ?? sc.cameras.main;
        const b = o.getBounds();
        const wv = cam.worldView;
        const z = cam.zoom / S;
        const tx = (x) => (x * off.k + off.x - (cam.midPoint.x - cam.width / 2 / cam.zoom)) * z + 0;
        const ty = (y) => (y * off.k + off.y - (cam.midPoint.y - cam.height / 2 / cam.zoom)) * z + 0;
        void wv;
        let r = { x0: tx(b.left), y0: ty(b.top), x1: tx(b.right), y1: ty(b.bottom) };
        if (o.type === 'Text') { // the line box is taller than the letters
          const lines = o.text.split('\n').length; const pad = ((r.y1 - r.y0) / lines) * 0.2; const st = (o.style?.strokeThickness ?? 0) / 2 / 1;
          r = { x0: r.x0 + 1 + st * 0.5, y0: r.y0 + pad, x1: r.x1 - 1 - st * 0.5, y1: r.y1 - pad };
        }
        const colour = o.type === 'Text' && typeof o.style?.color === 'string' ? o.style.color : null;
        list.push({ colour, a, stroke: o.style?.strokeThickness ?? 0, kind: o.type, text: o.type === 'Text' ? o.text.replace(/\n/g, ' / ') : `[${Math.round(b.width)}x${Math.round(b.height)}]`, depth: o.depth, world: cam === sc.cameras.main && sc.cameras.cameras.length > 1, scene, ...r });
      };
      for (const sc of scenes) for (const o of [...sc.children.list].sort((p, q) => p.depth - q.depth)) walk(sc, o, 1, { x: 0, y: 0, k: 1 }, o.depth, sc.scene.key);
      window.__texts = () => list;
      const area = (a, b) => Math.max(0, Math.min(a.x1, b.x1) - Math.max(a.x0, b.x0)) * Math.max(0, Math.min(a.y1, b.y1) - Math.max(a.y0, b.y0));
      const inside = (t, z, m) => t.x0 >= z.x0 - m && t.x1 <= z.x1 + m && t.y0 >= z.y0 - m && t.y1 <= z.y1 + m;
      const issues = [];
      const T = list.filter((o) => o.kind === 'Text'), Z = list.filter((o) => o.kind === 'Zone' && o.y1 - o.y0 < 130 && o.x1 - o.x0 < 356);
      for (let i = 0; i < T.length; i++) {
        const t = T[i];
        if (t.x0 < -1 || t.x1 > W + 1 || t.y0 < -1 || t.y1 > H + 1) if (!t.world) issues.push(`OFF-SCREEN "${t.text}" x ${t.x0.toFixed(0)}..${t.x1.toFixed(0)} y ${t.y0.toFixed(0)}..${t.y1.toFixed(0)}`);
        for (let j = i + 1; j < T.length; j++) { const u = T[j]; const a = area(t, u); if (a > 6 && !(t.world && u.world)) issues.push(`TEXT/TEXT "${t.text}" x "${u.text}" (${a.toFixed(0)})`); else if (a > 40 && t.world && u.world) issues.push(`WORLD "${t.text}" x "${u.text}" (${a.toFixed(0)})`); }
        for (const z of Z) { const a = area(t, z); if (a <= 6) continue; const cx = (t.x0 + t.x1) / 2, cy = (t.y0 + t.y1) / 2; const own = cx > z.x0 && cx < z.x1 && cy > z.y0 && cy < z.y1; if (!own) issues.push(`TEXT/BUTTON "${t.text}" x ${z.text} at ${z.x0.toFixed(0)},${z.y0.toFixed(0)}`); else if (!inside(t, z, 1)) issues.push(`LABEL TOO BIG "${t.text}" in ${z.text}`); }
      }
      for (let i = 0; i < Z.length; i++) for (let j = i + 1; j < Z.length; j++) { const a = area(Z[i], Z[j]); const gapY = Math.max(Z[i].y0, Z[j].y0) - Math.min(Z[i].y1, Z[j].y1), overX = Math.min(Z[i].x1, Z[j].x1) - Math.max(Z[i].x0, Z[j].x0); const touch = overX > 8 && gapY < 5 && gapY > -30 && Math.min(Z[i].y1 - Z[i].y0, Z[j].y1 - Z[j].y0) > 24 && Z[i].scene === Z[j].scene; if (a > 60 || touch) issues.push(`BUTTON/BUTTON ${Z[i].text}@${Z[i].x0.toFixed(0)},${Z[i].y0.toFixed(0)} x ${Z[j].text}@${Z[j].x0.toFixed(0)},${Z[j].y0.toFixed(0)}`); }
      return issues;
    };
  }, seed);
  const shot = async (path) => { const d = await page.evaluate(() => { window.__step(1); return window.__game.canvas.toDataURL('image/jpeg', 0.92); }); const fs = await import('fs'); fs.writeFileSync(path, Buffer.from(d.split(',')[1], 'base64')); };
  return { browser, page, shot };
}

/** A mid-career save (level 14, coins, gear, cups, a running tournament if asked). */
export const midCareer = (page, over = {}) => page.evaluate(async (over) => {
  const { updateSave } = await import('/src/save.ts');
  const p = await import('/src/career/profile.ts');
  const gear = await import('/src/career/gear.ts');
  const cups = await import('/src/career/cups.ts');
  const flow = await import('/src/career/careerFlow.ts');
  const season = await import('/src/career/season.ts');
  updateSave((d) => {
    let pr = { ...d.profile, xp: p.xpToReach(over.level ?? 14) + 200, coins: 12450 };
    let inv = gear.syncUnlocks(pr.inventory, over.level ?? 14);
    pr.inventory = inv;
    let shelf = pr.cups; cups.CUPS.slice(0, 9).forEach((c, i) => { shelf = cups.recordCup(shelf, c.id, i % 3 ? 'gold' : 'silver', 1); });
    pr.cups = shelf;
    pr = { ...pr, career: { ...pr.career, week: over.week ?? 24, active: null, recap: over.recap ? { season: 1, place: 12, points: 8450, carried: 4225, log: { events: 14, titles: 4, finals: 7, rankGained: 9120 }, label: 'WORLD TOP 20', coins: 2400, packs: { gear: 2, premium: 1 }, paid: true } : null } };
    if (over.enter) { const e = season.eventsOfWeek(pr.career.week).find((x) => flow.entryCheck(pr, x) === null); const n = e && flow.enterEvent(pr, e.id, 7); if (n) pr = n; }
    return { ...d, profile: pr, stats: { played: 41, won: 29, lost: 12 } };
  });
}, over);
