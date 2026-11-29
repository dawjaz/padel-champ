// Monetisation settings and rules (pure: no Phaser, no Capacitor, tested). See docs/MONETIZATION.md.
//
// Model (owner's project doc claude/portres-monetyzacja.md): free to download, rewarded ads only (no banners, no forced
// interstitials), plus in-app purchases. PorTres Pro (one-time) gives every ad reward without watching the ad.

export type AdPlatform = 'android' | 'ios';

/**
 * Google's public TEST ids (developers.google.com/admob (Test ads)). They always serve test ads and never pay out, so the
 * app can be built and tried before the owner has an AdMob account. NEVER click your own live ads; keep these until the
 * real ids below are filled in.
 */
export const ADMOB_TEST = {
  android: { appId: 'ca-app-pub-3940256099942544~3347511713', rewarded: 'ca-app-pub-3940256099942544/5224354917' },
  ios: { appId: 'ca-app-pub-3940256099942544~1458002511', rewarded: 'ca-app-pub-3940256099942544/1712485313' },
} as const;

/**
 * TODO(owner): the real AdMob ids, once the AdMob account exists (AdMob > Apps > Add app, then Ad units > Rewarded).
 * The app ids must also go into android/app/src/main/AndroidManifest.xml and ios/App/App/Info.plist (see docs/MONETIZATION.md).
 * While a field is empty the app keeps using the test ids above.
 */
export const ADMOB_LIVE: Record<AdPlatform, { appId: string; rewarded: string }> = {
  android: { appId: '', rewarded: '' },
  ios: { appId: '', rewarded: '' },
};

/** The rewarded ad unit to load: the live one when it is set, else Google's test unit (and the request is marked as a test). */
export function rewardedUnit(platform: AdPlatform): { adId: string; isTesting: boolean } {
  const live = ADMOB_LIVE[platform].rewarded.trim();
  return live ? { adId: live, isTesting: false } : { adId: ADMOB_TEST[platform].rewarded, isTesting: true };
}

/**
 * TODO(owner): RevenueCat public SDK keys (RevenueCat > Project > API keys: "goog_..." for Google Play, "appl_..." for the
 * App Store). Empty = purchases are switched off and the PRO screen says "coming soon".
 */
export const REVENUECAT_KEYS: Record<AdPlatform, string> = { android: '', ios: '' };

export const purchasesConfigured = (platform: AdPlatform): boolean => REVENUECAT_KEYS[platform].trim() !== '';

/** Store product ids (the same id in Google Play Console and App Store Connect; one-time, non-consumable). */
export const PRODUCT = {
  pro: 'portres_pro',
} as const;

export type ProductId = (typeof PRODUCT)[keyof typeof PRODUCT];

/** What the player owns, kept in the save so it works offline (the store confirms it again at start and on RESTORE). */
export interface Purchases {
  pro: boolean;
}

export const newPurchases = (): Purchases => ({ pro: false });

export function sanitizePurchases(v: unknown): Purchases {
  const p = v as Partial<Purchases> | null | undefined;
  return { pro: p?.pro === true };
}

/** The products the store says the player owns -> what the game unlocks. Never takes Pro away: a failed or empty store answer must not lock a paid feature. */
export function applyOwned(current: Purchases, ownedProductIds: readonly string[]): Purchases {
  return { pro: current.pro || ownedProductIds.includes(PRODUCT.pro) };
}

