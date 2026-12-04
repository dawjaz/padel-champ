import type Phaser from 'phaser';
import { Capacitor } from '@capacitor/core';
import { App } from '@capacitor/app';
import { Browser } from '@capacitor/browser';
import { SplashScreen } from '@capacitor/splash-screen';
import { initAds } from './adsNative';
import { initPurchases } from './purchases';

/** True inside the Android / iOS app (Capacitor), false in a normal browser. */
export const isNative = (): boolean => Capacitor.isNativePlatform();

/** True only inside the Android app (the quit cross and the quit question are Android-only; iOS has neither). */
export const isAndroid = (): boolean => Capacitor.getPlatform() === 'android';

/** Opens a web page: in the system browser inside the app, in a new tab in a browser. */
export function openUrl(url: string): void {
  if (isNative()) void Browser.open({ url });
  else window.open(url, '_blank', 'noopener');
}

/**
 * Android: asks "close the game?" on top of whatever scene is running (the scene is paused meanwhile); only YES closes the app.
 * Used by the back button / back gesture and by the small cross on the main screen. Does nothing while a question is already open
 * or while the game is still loading.
 */
export function askToQuit(game: Phaser.Game): void {
  if (!isAndroid()) return;
  if (game.scene.isActive('ConfirmScene')) return;
  const under = game.scene.getScenes(true).filter((sc) => sc.scene.key !== 'ConfirmScene').pop();
  if (!under || under.scene.key === 'BootScene' || under.scene.key === 'SplashScene') return;
  under.scene.pause();
  under.scene.launch('ConfirmScene', {
    under: under.scene.key,
    title: 'CLOSE THE GAME?',
    text: 'Are you sure you want to close PorTres?',
    yes: 'YES, CLOSE',
    no: 'KEEP PLAYING',
    event: 'quit-confirmed',
    onYes: () => void App.exitApp(),
  });
}

/**
 * App-only setup, a no-op in a browser: hides the native splash once the game draws, and handles the Android back button
 * and back gesture (they ask "close the game?" on every screen, also in a match, so a swipe cannot throw the player out).
 */
export function initNative(game: Phaser.Game): void {
  lockPortrait();
  if (!isNative()) return;
  void SplashScreen.hide();
  // Ads (consent form first) and the store run in the background; the game never waits for them.
  void initAds();
  void initPurchases();
  void App.addListener('backButton', () => askToQuit(game));
}

/**
 * Portrait only. The app locks it in its manifests (AndroidManifest screenOrientation, iOS Info.plist);
 * on the web the Screen Orientation API works only for an installed web app or in fullscreen, so this is
 * best effort and index.html covers landscape with a rotate hint.
 */
function lockPortrait(): void {
  try {
    const o = screen.orientation as ScreenOrientation & { lock?: (t: string) => Promise<void> };
    void o?.lock?.('portrait')?.catch(() => undefined);
  } catch {
    /* not supported: the rotate hint in index.html is the fallback */
  }
}
