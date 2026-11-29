// Rewarded ads: the camp ("+1 try" and "x2 coins") and the tournament summary ("x2 coins") offer a reward for watching an ad.
// Scenes only use `rewardedAd()`. In a browser the stub below grants the reward at once; in the app `adsNative.ts`
// replaces it with Google AdMob (test ads until the real ids are set, see monetization.ts). PorTres Pro skips the ad.

import { getSave } from './save';

export interface RewardedAd {
  /** Shows an ad; resolves true when it was watched to the end (the reward is due). */
  show(): Promise<boolean>;
  /** Whether an ad can be shown now (network, SDK ready). */
  available(): boolean;
}

/** Placeholder: no network, no ad, the reward is granted after a short pause. */
export const stubRewardedAd: RewardedAd = {
  available: () => true,
  show: () => new Promise((resolve) => setTimeout(() => resolve(true), 350)),
};

/** PorTres Pro: every ad reward without the ad. */
const proReward: RewardedAd = {
  available: () => true,
  show: () => Promise.resolve(true),
};

let current: RewardedAd = stubRewardedAd;

/** The app replaces the stub with the SDK's implementation (adsNative.ts). */
export function setRewardedAd(ad: RewardedAd): void {
  current = ad;
}

/** The ad source for the next reward: none for a Pro player, else the SDK (or the stub in a browser). */
export const rewardedAd = (owned: { pro: boolean } = getSave().purchases): RewardedAd => (owned.pro ? proReward : current);

/** The forced full-screen ad after a tournament (limits in monetization.ts). Browser: none. */
export interface InterstitialAd {
  /** Shows the ad if one is loaded; resolves when it is closed (or at once when there is none). */
  show(): Promise<boolean>;
}

const noInterstitial: InterstitialAd = { show: () => Promise.resolve(false) };
let interstitial: InterstitialAd = noInterstitial;

export function setInterstitialAd(ad: InterstitialAd): void {
  interstitial = ad;
}

export const interstitialAd = (): InterstitialAd => interstitial;

/** The label of a reward button: Pro players get the reward without the "watch an ad" part. */
export const adLabel = (withAd: string, pro: string, owned: { pro: boolean } = getSave().purchases): string => (owned.pro ? pro : withAd);
