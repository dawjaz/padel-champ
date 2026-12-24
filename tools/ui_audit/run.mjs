// Every menu screen in English and Spanish: a picture of each and a list of texts that touch a button, another text or the edge.
// node tools/ui_audit/run.mjs [out dir] ; exits with 1 when something overlaps.
import fs from 'fs';
import { midCareer, open } from './lib.mjs';
const out = process.argv[2] ?? '/tmp/ui';
fs.mkdirSync(out, { recursive: true });
const fin = { event: 'Regional Open Warsaw', roundsWon: 3, champion: true, prize: { coins: 420, xp: 600, rank: 90 }, matches: { xp: 300, coins: 180 } };
const SCREENS = [
  ['title', 'TitleScene'], ['start', 'StartScene'], ['settings', 'SettingsScene'], ['pro', 'ProScene'], ['hero', 'CharacterScene'], ['special', 'SpecialScene'], ['gear', 'GearScene'], ['shop', 'ShopScene'],
  ['pack', 'PackScene', { drops: undefined }], ['calendar', 'CalendarScene'], ['bracket', 'BracketScene', { fresh: false }, { enter: true }], ['partner', 'PartnerScene'], ['achievements', 'AchievementsScene'], ['cups', 'CupsScene'],
  ['camp', 'CampScene'], ['campgoals', 'CampGoalsScene'], ['campresult', 'CampResultScene', { game: 'smash', score: 480 }], ['daily', 'DailyScene'], ['weekly', 'WeeklyScene'], ['map', 'MapScene'], ['ranking', 'RankingScene'],
  ['collection', 'CollectionScene'], ['rewards', 'RewardsScene'], ['nameedit', 'NameEditScene', {}], ['tutorial', 'TutorialScene', {}], ['seasonend', 'SeasonEndScene'],
  ['result-win', 'ResultScene', { winner: 0, games: [2, 1], reward: { xp: 120, coins: 60 }, levelUp: 14, packs: 1, career: true, trophies: ['First blood +50', 'Wall master +80', 'Third +20'] }],
  ['result-loss', 'ResultScene', { winner: 1, games: [0, 2], reward: { xp: 40, coins: 20 } }],
  ['result-title', 'ResultScene', { winner: 0, games: [2, 0], reward: { xp: 120, coins: 60 }, career: true, finished: fin }],
];
let bad = 0;
for (const lang of ['en', 'es']) {
  const { browser, page, shot } = await open({ lang });
  for (const [name, key, data, over] of SCREENS) {
    try {
      await midCareer(page, over ?? {});
      await page.evaluate(([k, d]) => { window.__goto(k, d); window.__step(400, 33); }, [key, data ?? {}]);
      await page.waitForTimeout(500);
      await page.evaluate(() => window.__step(2600, 33));
      const issues = await page.evaluate(() => window.__audit());
      await shot(`${out}/${name}-${lang}.jpg`);
      for (const i of new Set(issues)) { bad++; console.log(`${name} ${lang}: ${i}`); }
    } catch (e) { console.log(`${name} ${lang}: FAILED ${String(e.message).split('\n')[0]}`); }
  }
  await browser.close();
}
console.log(bad ? `${bad} overlaps` : 'no overlaps');
process.exit(bad ? 1 : 0);
