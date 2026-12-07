// Google AdMob in the Android / iOS app (Capacitor plugin @capacitor-community/admob): rewarded ads, plus one forced
// full-screen ad after some tournaments (limits in monetization.ts). No banners.
// Order (Google's rules for the EEA, UK, Switzerland): ask for consent with Google's UMP form first, start the ads SDK only when
// `canRequestAds` is true. The player can change the choice later in Settings > PRIVACY OPTIONS.
// Ad units: monetization.ts (the owner's live units; Google's test units in builds made with VITE_TEST_ADS=1).

import { Capacitor } from '@capacitor/core';
import { AdMob, AdmobConsentStatus, InterstitialAdPluginEvents, MaxAdContentRating, RewardAdPluginEvents, type AdmobConsentInfo } from '@capacitor-community/admob';
import { setInterstitialAd, setRewardedAd, type InterstitialAd, type RewardedAd } from './ads';
import { adUnit, rewardedUnit, type AdPlatform } from './monetization';

let ready = false;
let loaded = false;
let loading = false;
let privacyOptions = false;

/** Builds made with `npm run build:app:testads` (VITE_TEST_ADS=1) always request Google's test ads. */
const TEST_ADS = import.meta.env.VITE_TEST_ADS === '1';

const platform = (): AdPlatform => (Capacitor.getPlatform() === 'ios' ? 'ios' : 'android');

/** Loads the next rewarded ad in the background (one is always kept ready). */
async function preload(): Promise<void> {
  if (!ready || loaded || loading) return;
  loading = true;
  try {
    await AdMob.prepareRewardVideoAd(rewardedUnit(platform(), TEST_ADS));
    loaded = true;
  } catch {
    loaded = false;
    // no fill or no network: try again in a minute
    setTimeout(() => void preload(), 60_000);
  } finally {
    loading = false;
  }
}

let interLoaded = false;
let interLoading = false;

async function preloadInterstitial(): Promise<void> {
  if (!ready || interLoaded || interLoading) return;
  interLoading = true;
  try {
    await AdMob.prepareInterstitial(adUnit(platform(), 'interstitial', TEST_ADS));
    interLoaded = true;
  } catch {
    interLoaded = false;
    setTimeout(() => void preloadInterstitial(), 120_000);
  } finally {
    interLoading = false;
  }
}

/** The forced ad after a tournament: shown only if one is already loaded (never makes the player wait for a download). */
const admobInterstitial: InterstitialAd = {
  async show(): Promise<boolean> {
    if (!ready || !interLoaded) return false;
    interLoaded = false;
    const closed = new Promise<void>((resolve) => {
      const done = (): void => resolve();
      void AdMob.addListener(InterstitialAdPluginEvents.Dismissed, done).then((h) => closed.finally(() => void h.remove()));
      void AdMob.addListener(InterstitialAdPluginEvents.FailedToShow, done).then((h) => closed.finally(() => void h.remove()));
      setTimeout(done, 90_000); // safety: never leave the player stuck
    });
    try {
      await AdMob.showInterstitial();
      await closed;
      return true;
    } catch {
      return false;
    } finally {
      void preloadInterstitial();
    }
  },
};

const admobRewarded: RewardedAd = {
  available: () => ready && loaded,
  async show(): Promise<boolean> {
    if (!ready || !loaded) return false;
    loaded = false;
    let rewarded = false;
    const handle = await AdMob.addListener(RewardAdPluginEvents.Rewarded, () => {
      rewarded = true;
    });
    try {
      // resolves when the ad closes; the reward event came before it if the player watched to the end
      await AdMob.showRewardVideoAd();
    } catch {
      rewarded = false;
    } finally {
      void handle.remove();
      void preload();
    }
    return rewarded;
  },
};

/** What UMP answered at start (status, form available, can request ads) or the error: shown in Settings of test-ads builds only. */
let consentDiag = '';
export const consentDiagnostics = (): string => (TEST_ADS ? consentDiag : '');
const describeConsent = (info: AdmobConsentInfo): string =>
  `UMP ${info.status} | form ${info.isConsentFormAvailable ? 'yes' : 'no'} | ads ${info.canRequestAds ? 'yes' : 'no'} | options ${info.privacyOptionsRequirementStatus}`;

/** App start: consent (UMP), then the SDK and the first ad. Safe to call in a browser (does nothing). */
export async function initAds(): Promise<void> {
  if (!Capacitor.isNativePlatform()) return;
  // In the app a reward always needs a real ad (or Pro): until one is loaded the buttons say "no ad right now".
  setRewardedAd(admobRewarded);
  setInterstitialAd(admobInterstitial);
  try {
    await AdMob.initialize({ maxAdContentRating: MaxAdContentRating.Teen });
    let info = await AdMob.requestConsentInfo();
    consentDiag = describeConsent(info);
    if (info.isConsentFormAvailable && info.status === AdmobConsentStatus.REQUIRED) {
      info = await AdMob.showConsentForm();
      consentDiag += `\nafter form: ${describeConsent(info)}`;
    }
    privacyOptions = info.privacyOptionsRequirementStatus === ('REQUIRED' as AdmobConsentInfo['privacyOptionsRequirementStatus']);
    if (!info.canRequestAds) return;
    ready = true;
    void preload();
    void preloadInterstitial();
  } catch (e) {
    consentDiag += `\nERROR ${String((e as { message?: string } | null)?.message ?? e)}`;
    // no ads this session (offline, SDK error): the reward buttons say "no ad right now"; the game itself never waits for an ad
  }
}

/** Settings shows PRIVACY OPTIONS only where the law asks for it (UMP says so). */
export const privacyOptionsRequired = (): boolean => privacyOptions;

/** Opens Google's form where the player changes the ad consent. */
export async function showPrivacyOptions(): Promise<void> {
  try {
    await AdMob.showPrivacyOptionsForm();
    const info = await AdMob.requestConsentInfo();
    if (info.canRequestAds && !ready) {
      ready = true;
      void preload();
      void preloadInterstitial();
    }
  } catch {
    /* form not available */
  }
}
