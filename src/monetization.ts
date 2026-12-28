// Monetisation settings and rules (pure: no Phaser, no Capacitor, tested). See docs/MONETIZATION.md.
//
// Model (owner's project doc claude/portres-monetyzacja.md): free to download, rewarded ads plus one mildly limited forced
// interstitial after some tournaments (no banners), plus in-app purchases. PorTres Pro (one-time) gives every ad reward without watching the ad.

export type AdPlatform = 'android' | 'ios';

/**
 * Google's public TEST ids (developers.google.com/admob (Test ads)). They always serve test ads and never pay out, so the
 * app can be built and tried before the owner has an AdMob account. NEVER click your own live ads; keep these until the
 * real ids below are filled in.
 */
export const ADMOB_TEST = {
  android: { appId: 'ca-app-pub-3940256099942544~3347511713', rewarded: 'ca-app-pub-3940256099942544/5224354917', interstitial: 'ca-app-pub-3940256099942544/1033173712' },
  ios: { appId: 'ca-app-pub-3940256099942544~1458002511', rewarded: 'ca-app-pub-3940256099942544/1712485313', interstitial: 'ca-app-pub-3940256099942544/4411468910' },
} as const;

/**
 * The owner's real AdMob ids (account created 30.11.2026 on the brand Google account; publisher pub-3861747062379806).
 * The app ids are also in android/app/src/main/AndroidManifest.xml and ios/App/App/Info.plist (see docs/MONETIZATION.md).
 * An empty field falls back to Google's test unit above.
 */
export const ADMOB_LIVE: Record<AdPlatform, { appId: string; rewarded: string; interstitial: string }> = {
  android: { appId: 'ca-app-pub-3861747062379806~2486579331', rewarded: 'ca-app-pub-3861747062379806/1305359600', interstitial: 'ca-app-pub-3861747062379806/1430637635' },
  ios: { appId: 'ca-app-pub-3861747062379806~1733889965', rewarded: 'ca-app-pub-3861747062379806/2426869580', interstitial: 'ca-app-pub-3861747062379806/2799559628' },
};

/**
 * An ad unit to load: the live one when it is set, else Google's test unit (and the request is marked as a test).
 * `forceTest` (builds made with `npm run build:app:testads`, VITE_TEST_ADS=1) always uses the test unit, so the owner's own
 * phone builds never request live ads. Never tap your own live ads.
 */
export function adUnit(platform: AdPlatform, kind: 'rewarded' | 'interstitial', forceTest = false): { adId: string; isTesting: boolean } {
  const live = ADMOB_LIVE[platform][kind].trim();
  return live && !forceTest ? { adId: live, isTesting: false } : { adId: ADMOB_TEST[platform][kind], isTesting: true };
}

export const rewardedUnit = (platform: AdPlatform, forceTest = false): { adId: string; isTesting: boolean } => adUnit(platform, 'rewarded', forceTest);

/**
 * The one forced ad of the game: a full-screen ad when the player leaves the tournament summary. Mild limits (owner, 29.11):
 * never for Pro, not before the player has finished `fromTournament` tournaments, at most after every `everyTournaments`-th one,
 * at least `minGapMs` after the last one and `afterRewardedMs` after a rewarded ad. Never in a match or between rounds.
 */
export const INTERSTITIAL = { fromTournament: 3, everyTournaments: 2, minGapMs: 15 * 60_000, afterRewardedMs: 3 * 60_000 } as const;

/** What the forced-ad limits need to remember (in the save). */
export interface AdPacing {
  /** Tournaments finished (summary screens seen). */
  tournaments: number;
  /** Tournaments finished since the last forced ad (counts up from the start too). */
  sinceAd: number;
  /** When the last forced ad and the last rewarded ad were shown (ms since 1970, 0 = never). */
  lastAdAt: number;
  lastRewardedAt: number;
}

export const newAdPacing = (): AdPacing => ({ tournaments: 0, sinceAd: 0, lastAdAt: 0, lastRewardedAt: 0 });

const num = (v: unknown): number => (typeof v === 'number' && Number.isFinite(v) && v >= 0 ? Math.floor(v) : 0);

export function sanitizeAdPacing(v: unknown): AdPacing {
  const p = v as Partial<AdPacing> | null | undefined;
  return { tournaments: num(p?.tournaments), sinceAd: num(p?.sinceAd), lastAdAt: num(p?.lastAdAt), lastRewardedAt: num(p?.lastRewardedAt) };
}

/** A tournament summary was reached: count it. */
export const tournamentFinished = (p: AdPacing): AdPacing => ({ ...p, tournaments: p.tournaments + 1, sinceAd: p.sinceAd + 1 });

/** Whether the forced ad is due now (call after `tournamentFinished`). */
export function interstitialDue(p: AdPacing, owned: Pick<Purchases, 'pro'>, now: number): boolean {
  if (owned.pro) return false;
  if (p.tournaments < INTERSTITIAL.fromTournament) return false;
  if (p.lastAdAt > 0 && p.sinceAd < INTERSTITIAL.everyTournaments) return false;
  if (p.lastAdAt > 0 && now - p.lastAdAt < INTERSTITIAL.minGapMs) return false;
  if (p.lastRewardedAt > 0 && now - p.lastRewardedAt < INTERSTITIAL.afterRewardedMs) return false;
  return true;
}

/** The forced ad was shown. */
export const interstitialShown = (p: AdPacing, now: number): AdPacing => ({ ...p, sinceAd: 0, lastAdAt: now });

/** A rewarded ad was watched (a forced one must not follow right after it). */
export const rewardedWatched = (p: AdPacing, now: number): AdPacing => ({ ...p, lastRewardedAt: now });

/**
 * RevenueCat public SDK keys (RevenueCat > Project > API keys). android = Google Play key (added 4.12.2026); ios stays empty until
 * the Apple setup. Empty = purchases are switched off and the PRO screen says "coming soon".
 */
export const REVENUECAT_KEYS: Record<AdPlatform, string> = { android: 'goog_IFqWJRWmLXRmRdQOKeEahlbvutp', ios: 'appl_EpIngWuGxEBoKjTZqnnCJuDikVo' };

export const purchasesConfigured = (platform: AdPlatform): boolean => REVENUECAT_KEYS[platform].trim() !== '';

/** Store product ids (the same id in Google Play Console and App Store Connect; one-time, non-consumable). */
export const PRODUCT = {
  pro: 'portres_pro',
  // looks (1.1): see career/wardrobe.ts for what each one holds
  starter: 'portres_starter',
  marea: 'portres_outfit_marea',
  solera: 'portres_outfit_solera',
  nocturno: 'portres_outfit_nocturno',
  rackets: 'portres_rackets_1',
  celebrations: 'portres_celebrations_1',
  trails: 'portres_trails_1',
} as const;

export type ProductId = (typeof PRODUCT)[keyof typeof PRODUCT];
export type LookProduct = Exclude<ProductId, 'portres_pro'>;
export const LOOK_PRODUCTS = Object.values(PRODUCT).filter((p): p is LookProduct => p !== PRODUCT.pro);

/** What the player owns, kept in the save so it works offline (the store confirms it again at start and on RESTORE). */
export interface Purchases {
  pro: boolean;
  /** The bought looks (product ids). */
  looks: LookProduct[];
}

export const newPurchases = (): Purchases => ({ pro: false, looks: [] });
export const ownsAnything = (p: Purchases): boolean => p.pro || p.looks.length > 0;

export function sanitizePurchases(v: unknown): Purchases {
  const p = v as Partial<Purchases> | null | undefined;
  const looks = Array.isArray(p?.looks) ? (p.looks as unknown[]) : [];
  return { pro: p?.pro === true, looks: LOOK_PRODUCTS.filter((id) => looks.includes(id)) };
}

/** The products the store says the player owns -> what the game unlocks. Never takes anything away: a failed or empty store answer must not lock what was paid for. */
export function applyOwned(current: Purchases, ownedProductIds: readonly string[]): Purchases {
  return { pro: current.pro || ownedProductIds.includes(PRODUCT.pro), looks: LOOK_PRODUCTS.filter((id) => current.looks.includes(id) || ownedProductIds.includes(id)) };
}

