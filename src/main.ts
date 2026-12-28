import { followScreenEdges } from './pageColor';
import Phaser from 'phaser';
import './i18nPhaser';
import { SHOTS } from './game/catalog';
import playersData from './data/players.json';
import '@fontsource/baloo-2/latin-700.css';
import '@fontsource/baloo-2/latin-800.css';
import '@fontsource/nunito/latin-600.css';
import '@fontsource/nunito/latin-700.css';
import '@fontsource/nunito/latin-800.css';
import '@fontsource/anton/latin-400.css';
import { COLORS, css, HD_SCALE, WIDTH } from './config';
import { screenHeight } from './screen';
import { enforceMinHitArea } from './hitArea';
import { initNative } from './native';
import { BootScene } from './scenes/BootScene';
import { CharacterScene } from './scenes/CharacterScene';
import { SpecialScene } from './scenes/SpecialScene';
import { GearScene } from './scenes/GearScene';
import { PackScene } from './scenes/PackScene';
import { ShopScene } from './scenes/ShopScene';
import { BracketScene } from './scenes/BracketScene';
import { CalendarScene } from './scenes/CalendarScene';
import { PartnerScene } from './scenes/PartnerScene';
import { MatchScene } from './scenes/MatchScene';
import { ResultScene } from './scenes/ResultScene';
import { AchievementsScene } from './scenes/AchievementsScene';
import { CupsScene } from './scenes/CupsScene';
import { CampScene } from './scenes/CampScene';
import { CampResultScene } from './scenes/CampResultScene';
import { CampGoalsScene } from './scenes/CampGoalsScene';
import { MinigameScene } from './scenes/MinigameScene';
import { DailyScene } from './scenes/DailyScene';
import { WeeklyScene } from './scenes/WeeklyScene';
import { MapScene } from './scenes/MapScene';
import { RankingScene } from './scenes/RankingScene';
import { ConfirmScene } from './scenes/ConfirmScene';
import { CutsceneScene } from './scenes/CutsceneScene';
import { TitleCardScene } from './scenes/TitleCardScene';
import { CeremonyScene } from './scenes/CeremonyScene';
import { RewardsScene } from './scenes/RewardsScene';
import { NameEditScene } from './scenes/NameEditScene';
import { CollectionScene } from './scenes/CollectionScene';
import { TutorialScene } from './scenes/TutorialScene';
import { TipScene } from './scenes/TipScene';
import { SeasonEndScene } from './scenes/SeasonEndScene';
import { SettingsScene } from './scenes/SettingsScene';
import { WardrobeScene } from './scenes/WardrobeScene';
import { LooksScene } from './scenes/LooksScene';
import { ProScene } from './scenes/ProScene';
import { TitleScene } from './scenes/TitleScene';
import { SplashScene } from './scenes/SplashScene';
import { StudioScene } from './scenes/StudioScene';
import { StartScene } from './scenes/StartScene';

enforceMinHitArea();

// Portrait layout (360 px wide, as tall as the phone: 640 to 800 logical px), drawn on a canvas HD_SCALE times bigger and scaled to fit any screen.
export const game = new Phaser.Game({
  type: Phaser.AUTO,
  parent: 'game',
  width: WIDTH * HD_SCALE,
  height: screenHeight() * HD_SCALE,
  backgroundColor: css(COLORS.bg),
  // Smooth rendering (the 128-bit look): no pixel-art mode.
  pixelArt: false,
  antialias: true,
  render: { powerPreference: 'high-performance' },
  scale: {
    mode: Phaser.Scale.FIT,
    autoCenter: Phaser.Scale.CENTER_BOTH,
  },
  // The first scene in the list starts automatically.
  scene: [BootScene, StudioScene, SplashScene, StartScene, TitleScene, SettingsScene, ProScene, CharacterScene, SpecialScene, GearScene, ShopScene, LooksScene, WardrobeScene, PackScene, CalendarScene, BracketScene, PartnerScene, MatchScene, ResultScene, AchievementsScene, CupsScene, CampScene, MinigameScene, CampResultScene, CampGoalsScene, DailyScene, WeeklyScene, MapScene, RankingScene, ConfirmScene, NameEditScene, CollectionScene, TutorialScene, TipScene, SeasonEndScene, CutsceneScene, CeremonyScene, TitleCardScene, RewardsScene],
});







// Dev server only: lets screenshot scripts jump to a scene.
// Development builds only: handles for automated checks (the game and the shot list).
initNative(game);
followScreenEdges(game);

if (import.meta.env.DEV) Object.assign(window as unknown as Record<string, unknown>, { __game: game, __shots: SHOTS, __players: playersData });
