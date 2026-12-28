// Every menu screen in English and Spanish: a picture of each and a list of texts that touch a button, another text or the edge.
// H=640 LANGS=es node tools/ui_audit/run.mjs [out dir] ; exits with 1 when something overlaps.
import fs from 'fs';
import { midCareer, open } from './lib.mjs';
const out = process.argv[2] ?? '/tmp/ui';
fs.mkdirSync(out, { recursive: true });
const fin = { event: 'Regional Open Warsaw', roundsWon: 3, champion: true, prize: { coins: 420, xp: 600, rank: 90 }, matches: { xp: 300, coins: 180 } };
const SCREENS = [
  ['title', 'TitleScene'], ['start', 'StartScene'], ['settings', 'SettingsScene'], ['pro', 'ProScene'], ['hero', 'CharacterScene'], ['special', 'SpecialScene'], ['gear', 'GearScene'], ['shop', 'ShopScene'], ['looks', 'LooksScene', {}],
  ['pack', 'PackScene', 'PACK'], ['calendar', 'CalendarScene'], ['bracket', 'BracketScene', { fresh: false }, { enter: true }], ['partner', 'PartnerScene', {}, { leave: true }], ['achievements', 'AchievementsScene'], ['cups', 'CupsScene'],
  ['camp', 'CampScene'], ['campgoals', 'CampGoalsScene'], ['campresult', 'CampResultScene', { game: 'smash', score: 480 }], ['daily', 'DailyScene'], ['weekly', 'WeeklyScene'], ['map', 'MapScene'], ['ranking', 'RankingScene'],
  ['collection', 'CollectionScene'], ['rewards', 'RewardsScene'], ['nameedit', 'NameEditScene', {}], ['tutorial', 'TutorialScene', {}], ['seasonend', 'SeasonEndScene', {}, { recap: true }],
  ['ranks-seasons', 'RankingScene', {}, {}, { tab: 'seasons' }], ['ranks-records', 'RankingScene', {}, {}, { tab: 'records' }], ['ranks-online', 'RankingScene', {}, {}, { tab: 'online' }],
  ['cups-seasons', 'CupsScene', {}, {}, { mode: 'seasons' }], ['cups-challenges', 'CupsScene', {}, {}, { mode: 'sets' }], ['cup-open', 'CupsScene', {}, {}, { selected: 'FIRST' }],
  ['tut-shots', 'TutorialScene', {}, {}, { group: 'SHOTS' }], ['tut-career', 'TutorialScene', {}, {}, { group: 'CAREER' }],
  ['result-win', 'ResultScene', { winner: 0, games: [2, 1], reward: { xp: 120, coins: 60 }, levelUp: 14, packs: 1, career: true, trophies: ['First blood +50', 'Wall master +80', 'Third +20'] }],
  ['result-loss', 'ResultScene', { winner: 1, games: [0, 2], reward: { xp: 40, coins: 20 } }],
  ['result-title', 'ResultScene', { winner: 0, games: [2, 0], reward: { xp: 120, coins: 60 }, career: true, finished: fin }],
];
let bad = 0;
for (const lang of (process.env.LANGS ?? 'en,es').split(',')) {
  const { browser, page, shot } = await open({ lang, h: Number(process.env.H ?? 780) });
  await page.evaluate(async () => { window.__gear = (await import('/src/career/gear.ts')).GEAR; });
  for (const [name, key, data, over, then] of SCREENS) {
    if (process.argv[3] && !process.argv[3].split(',').includes(name)) continue;
    try {
      await midCareer(page, over ?? {});
      await page.evaluate(([k, d]) => { if (d === 'PACK') { const gear = window.__gear.filter((x) => x.slot !== 'bag'); d = { drops: [1, 14, 23, 40].map((i, n) => ({ kind: 'gear', item: gear[i], duplicate: n === 3, coins: 40 })), packName: 'Premium Pack', packId: 'premium' }; } window.__goto(k, d); window.__step(400, 33); }, [key, data ?? {}]);
      await page.waitForTimeout(500);
      await page.evaluate(() => window.__step(2600, 33));
      if (then) await page.evaluate(async ([k, t]) => { const sc = window.__game.scene.getScene(k); if (t.selected === 'FIRST') t.selected = (await import('/src/career/cups.ts')).CUPS[0].id; Object.assign(sc, t); (sc.render ?? sc.redraw).call(sc); window.__step(700, 33); }, [key, then]);
      if (name === 'pack') for (let i = 0; i < 7; i++) await page.evaluate((i) => { const sc = window.__game.scene.getScene('PackScene'); sc.input.emit('pointerdown', { worldX: 180, worldY: 130 }, []); const z = sc.children.list.filter((o) => (o.type === 'Zone' || o.type === 'Rectangle') && o.input?.enabled); z[Math.max(0, i - 1) % Math.max(1, z.length)]?.emit('pointerdown', { worldX: 180, worldY: 130 }); window.__step(900, 33); }, i);
      const issues = await page.evaluate(() => [...window.__audit(), ...window.__contrast(3)]);
      await shot(`${out}/${name}-${lang}.jpg`);
      for (const i of new Set(issues)) { bad++; console.log(`${name} ${lang}: ${i}`); }
    } catch (e) { console.log(`${name} ${lang}: FAILED ${String(e.message).slice(0, 400)}`); }
  }
  await browser.close();
}
console.log(bad ? `${bad} overlaps` : 'no overlaps');
process.exit(bad ? 1 : 0);
