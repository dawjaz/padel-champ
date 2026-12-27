import { spreadAt } from './layout';
import Phaser from 'phaser';
import { WIDTH } from './config';
import { interstitialAd, rewardedAd } from './ads';
import { getSave, updateSave } from './save';
import { interstitialDue, interstitialShown, rewardedWatched, tournamentFinished } from './monetization';
import { TC, themeText } from './theme';

let busy = false;

/** A short note over the screen that fades away. */
export function toast(scene: Phaser.Scene, text: string, y = 600): void {
  const t = themeText(scene, WIDTH / 2, spreadAt(scene, y), text, { size: 11, color: TC.orange, font: 'display', align: 'center' }).setDepth(9500);
  scene.tweens.add({ targets: t, alpha: 0, delay: 1600, duration: 400, onComplete: () => t.destroy() });
}

/**
 * The flow behind every "watch an ad" button: no ad loaded -> a note and nothing else; otherwise the ad, and `onReward` only
 * when it was watched to the end. A second tap while an ad is up is ignored. Pro players get the reward at once (see ads.ts).
 */
export function watchAd(scene: Phaser.Scene, onReward: () => void, noteY = 600): void {
  if (busy) return;
  const ad = rewardedAd();
  if (!ad.available()) {
    toast(scene, 'NO AD RIGHT NOW. TRY AGAIN LATER.', noteY);
    return;
  }
  busy = true;
  const realAd = !getSave().purchases.pro;
  void ad.show().then((ok) => {
    busy = false;
    if (ok && realAd) updateSave((d) => ({ ...d, adPacing: rewardedWatched(d.adPacing, Date.now()) }));
    if (ok && scene.sys.isActive()) onReward();
  });
}

/** The tournament summary was reached: counts it and says whether the forced ad is due when the player leaves the screen. */
export function noteTournamentEnd(): boolean {
  const d = updateSave((s) => ({ ...s, adPacing: tournamentFinished(s.adPacing) }));
  return interstitialDue(d.adPacing, d.purchases, Date.now());
}

/** Leaving the tournament summary: the forced ad first when it is due and loaded, then `go`. */
export function leaveWithAd(due: boolean, go: () => void): void {
  if (busy) return;
  if (!due || getSave().purchases.pro) {
    go();
    return;
  }
  busy = true;
  void interstitialAd().show().then((shown) => {
    busy = false;
    if (shown) updateSave((d) => ({ ...d, adPacing: interstitialShown(d.adPacing, Date.now()) }));
    go();
  });
}
