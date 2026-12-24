import Phaser from 'phaser';
import { isNative, openUrl } from '../native';
import { consentDiagnostics, privacyOptionsRequired, showPrivacyOptions } from '../adsNative';
import { HEIGHT, WIDTH } from '../config';
import { DEBUG } from '../debug';
import { buzz } from '../haptics';
import { getSave, resetSave, updateSave } from '../save';
import { setTipsOff } from '../tutorial/lessons';
import { applyLightScreen, makeThemeButton, screenHeader, TC, themeText } from '../theme';
import { getLang, LANG_LABEL, T, type Lang } from '../i18n';

/** A label made of a name and a value, both translated (the button text itself is not looked up as one key). */
const pair = (name: string, value: string): string => `${T(name)}: ${T(value)}`;

/** The published privacy policy (public/privacy.html on the game's site). */
export const PRIVACY_URL = 'https://portresgame.com/privacy.html';

/** The PorTres social accounts, linked by the icon row at the bottom of Settings (same links as the landing page). */
export const SOCIAL_LINKS = [
  { key: 'social_instagram', url: 'https://www.instagram.com/portresgame' },
  { key: 'social_tiktok', url: 'https://www.tiktok.com/@portresgame' },
  { key: 'social_youtube', url: 'https://www.youtube.com/@portresgame' },
  { key: 'social_x', url: 'https://x.com/portresgame' },
] as const;

export class SettingsScene extends Phaser.Scene {
  constructor() {
    super('SettingsScene');
  }

  create(): void {
    applyLightScreen(this);
    screenHeader(this, 'Settings', { onBack: () => this.scene.start('TitleScene') });

    // Rows top to bottom; AIM, TIMING and SHOT MENU only in debug mode (dev server or ?debug), kept for testing changes.
    let y = DEBUG ? 88 : 96;
    const BTN = DEBUG ? 34 : 42; // the debug rows need the room
    const GAP = DEBUG ? 8 : 14;
    const gapAfter = (lines: number): number => BTN / 2 + 6 + lines * 12 + GAP;
    const row = (label: () => string, toggle: () => void, note?: string): void => {
      const b = makeThemeButton(this, WIDTH / 2, y, 260, BTN, label(), () => {
        toggle();
        b.text.setText(label());
      }, 'blue', 19);
      if (note) {
        themeText(this, WIDTH / 2, y + BTN / 2 + 8, note, { size: 10, color: TC.onBgSub, align: 'center' }).setOrigin(0.5, 0);
        y += gapAfter(note.split('\n').length) + BTN / 2;
      } else y += BTN + GAP;
    };

    /** Two switches side by side. */
    const half = (i: 0 | 1, label: () => string, toggle: () => void): void => {
      const b = makeThemeButton(this, WIDTH / 2 + (i === 0 ? -66 : 66), y, 128, BTN, label(), () => {
        toggle();
        b.text.setText(label());
      }, 'blue', 14);
    };
    half(0, () => pair('SOUND', getSave().settings.sound ? 'ON' : 'OFF'), () => updateSave((d) => ({ ...d, settings: { ...d.settings, sound: !d.settings.sound } })));
    half(1, () => pair('VIBRATION', getSave().settings.vibration ? 'ON' : 'OFF'), () => {
      updateSave((d) => ({ ...d, settings: { ...d.settings, vibration: !d.settings.vibration } }));
      buzz('medium');
    });
    y += BTN + GAP;

    if (DEBUG) {
      row(
        () => pair('AIM', getSave().settings.aim === 'point' ? 'TAP THE SPOT' : 'DIRECTIONS'),
        () => updateSave((d) => ({ ...d, settings: { ...d.settings, aim: d.settings.aim === 'point' ? 'directions' : 'point', aimPicked: true } })),
        'DEBUG. Directions: Parallel / Middle / Cross.\nTap the spot: choose where the ball lands.',
      );
      row(
        () => pair('TIMING', getSave().settings.timing === 'auto' ? 'AUTO' : 'RING'),
        () => updateSave((d) => ({ ...d, settings: { ...d.settings, timing: d.settings.timing === 'auto' ? 'ring' : 'auto' } })),
        'DEBUG. Ring: touch as it closes. Auto: no ring, no bonus.',
      );
      row(
        () => pair('SHOT MENU', getSave().settings.shotMenu === 'columns' ? 'COLUMNS' : 'LIST'),
        () => updateSave((d) => ({ ...d, settings: { ...d.settings, shotMenu: d.settings.shotMenu === 'columns' ? 'list' : 'columns' } })),
        'DEBUG. Columns: defence | neutral | attack. List: plain list.',
      );
    }

    const cutNames = { full: 'FULL', short: 'SHORT', off: 'OFF' } as const;
    half(0, () => pair('CUTSCENES', cutNames[getSave().settings.cutscenes]), () => updateSave((d) => ({ ...d, settings: { ...d.settings, cutscenes: d.settings.cutscenes === 'full' ? 'short' : d.settings.cutscenes === 'short' ? 'off' : 'full' } })));
    half(1, () => pair('CAMERA', getSave().settings.camera === 'calm' ? 'CALM' : 'LIVE'), () => updateSave((d) => ({ ...d, settings: { ...d.settings, camera: d.settings.camera === 'calm' ? 'live' : 'calm' } })));
    themeText(this, WIDTH / 2, y + BTN / 2 + 8, 'Cutscenes: the scenes between events.\nCamera, calm: no zoom and no shaking.', { size: 10, color: TC.onBgSub, align: 'center' }).setOrigin(0.5, 0);
    y += gapAfter(2) + BTN / 2;

    // HOW TO PLAY (the list of lessons) and the switch for the tips that pop up during play, side by side
    makeThemeButton(this, WIDTH / 2 - 66, y, 128, BTN, 'HOW TO PLAY', () => this.scene.start('TutorialScene', { next: 'SettingsScene' }), 'blue', 12);
    const tipsLabel = (): string => pair('TIPS', getSave().tips.off ? 'OFF' : 'ON');
    const tipsBtn = makeThemeButton(this, WIDTH / 2 + 66, y, 128, BTN, tipsLabel(), () => {
      updateSave((d) => ({ ...d, tips: setTipsOff(d.tips, !d.tips.off) }));
      tipsBtn.text.setText(tipsLabel());
    }, 'blue', 14);
    y += BTN + GAP;

    // The language: the button shows the current one; a tap switches and redraws the screen.
    const lang = (): string => pair('LANGUAGE', LANG_LABEL[getLang()]);
    makeThemeButton(this, WIDTH / 2, y, 260, BTN, lang(), () => {
      const next: Lang = getLang() === 'en' ? 'es' : 'en';
      updateSave((d) => ({ ...d, settings: { ...d.settings, language: next } }));
      this.scene.restart();
    }, 'blue', 19);
    y += BTN + GAP;

    // The privacy policy lives on the game's web page (it opens in the browser; the Spanish page for the Spanish edition).
    // In the app, where the ad consent law applies (UMP says so), PRIVACY OPTIONS reopens Google's consent form next to it.
    const policy = (): void => openUrl(PRIVACY_URL + (getLang() === 'es' ? '#es' : ''));
    if (isNative() && privacyOptionsRequired()) {
      makeThemeButton(this, WIDTH / 2 - 66, y, 128, BTN, 'PRIVACY POLICY', policy, 'blue', 12);
      makeThemeButton(this, WIDTH / 2 + 66, y, 128, BTN, 'AD CONSENT', () => void showPrivacyOptions(), 'blue', 12);
    } else makeThemeButton(this, WIDTH / 2, y, 260, BTN, 'PRIVACY POLICY', policy, 'blue', 19);
    y += BTN + GAP;

    // PorTres Pro: buy it or restore it (see ProScene).
    makeThemeButton(this, WIDTH / 2, y, 260, BTN, getSave().purchases.pro ? 'PORTRES PRO (ACTIVE)' : 'PORTRES PRO', () => this.scene.start('ProScene'), 'primary', 19);
    y += BTN + GAP;

    let armed = false;
    const reset = makeThemeButton(this, WIDTH / 2, y, 260, BTN, 'RESET SAVE', () => {
      if (!armed) {
        armed = true;
        reset.text.setText(T('SURE? TAP AGAIN'));
        reset.text.setColor('#c62828');
        return;
      }
      resetSave();
      armed = false;
      reset.text.setText(T('SAVE RESET'));
      reset.text.setColor('#0f2a3d');
    }, 'secondary', 20);
    // (no room for the note under the debug rows)
    if (!DEBUG) themeText(this, WIDTH / 2, y + BTN / 2 + 8, 'Reset clears your progress,\nmatch stats and settings.', { size: 12, color: TC.onBgSub, align: 'center' }).setOrigin(0.5, 0);

    // Test-ads builds only (TestFlight, closed test): what Google's consent check answered, to find out why a form does or does not show.
    const diag = consentDiagnostics();
    if (isNative() && diag) this.add.text(WIDTH / 2, y + BTN / 2 + 40, diag, { fontSize: '9px', color: '#c62828', align: 'center', wordWrap: { width: WIDTH - 24 } }).setOrigin(0.5, 0).setDepth(50);

    // Social accounts: a row of brand icons at the bottom; a tap opens the profile in the browser / the platform's app.
    const ICON = 40;
    const iconY = HEIGHT - 34;
    if (!DEBUG) themeText(this, WIDTH / 2, iconY - ICON / 2 - 8, 'FOLLOW PORTRES', { size: 11, color: TC.onBgSub, align: 'center' }).setOrigin(0.5, 1);
    SOCIAL_LINKS.forEach((s, i) => {
      const x = WIDTH / 2 + (i - (SOCIAL_LINKS.length - 1) / 2) * (ICON + 18);
      const icon = this.add.image(x, iconY, s.key).setDisplaySize(ICON, ICON);
      // the hit area is the whole 128 px texture plus a margin, so a thumb does not need to be precise
      icon.setInteractive(new Phaser.Geom.Rectangle(-12, -12, 152, 152), Phaser.Geom.Rectangle.Contains);
      icon.input!.cursor = 'pointer';
      icon.on('pointerdown', () => icon.setDisplaySize(ICON * 0.9, ICON * 0.9));
      icon.on('pointerout', () => icon.setDisplaySize(ICON, ICON));
      icon.on('pointerup', () => {
        icon.setDisplaySize(ICON, ICON);
        openUrl(s.url);
      });
    });
  }
}
