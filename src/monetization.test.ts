import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { ADMOB_LIVE, ADMOB_TEST, applyOwned, newPurchases, PRODUCT, REVENUECAT_KEYS, rewardedUnit, sanitizePurchases } from './monetization';
import { defaultSave, parseSave, resetSave, updateSave, getSave, type KeyValueStore } from './save';
import { adLabel, rewardedAd, setRewardedAd, stubRewardedAd } from './ads';

const memStore = (): KeyValueStore => {
  const m = new Map<string, string>();
  return { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => void m.set(k, v), removeItem: (k) => void m.delete(k) };
};

describe('ad units', () => {
  it('use the live units, or Google test units in a test-ads build', () => {
    expect(rewardedUnit('android')).toEqual({ adId: ADMOB_LIVE.android.rewarded, isTesting: false });
    expect(rewardedUnit('ios')).toEqual({ adId: ADMOB_LIVE.ios.rewarded, isTesting: false });
    expect(rewardedUnit('android', true)).toEqual({ adId: ADMOB_TEST.android.rewarded, isTesting: true });
    expect(rewardedUnit('ios', true)).toEqual({ adId: ADMOB_TEST.ios.rewarded, isTesting: true });
  });

  it('live ids are well formed and match the native app ids', () => {
    for (const p of ['android', 'ios'] as const) {
      const ids = ADMOB_LIVE[p];
      expect(ids.appId).toMatch(/^ca-app-pub-\d{16}~\d{10}$/);
      expect(ids.rewarded).toMatch(/^ca-app-pub-\d{16}\/\d{10}$/);
      expect(ids.interstitial).toMatch(/^ca-app-pub-\d{16}\/\d{10}$/);
    }
    expect(readFileSync('android/app/src/main/AndroidManifest.xml', 'utf8')).toContain(`android:value="${ADMOB_LIVE.android.appId}"`);
    expect(readFileSync('ios/App/App/Info.plist', 'utf8')).toContain(`<string>${ADMOB_LIVE.ios.appId}</string>`);
  });
});

describe('iOS app config (decided 7.12.2026: iPhone only, iOS 15+, no ATT prompt in 1.0)', () => {
  const plist = readFileSync('ios/App/App/Info.plist', 'utf8');
  const pbx = readFileSync('ios/App/App.xcodeproj/project.pbxproj', 'utf8');

  it('has the App Store RevenueCat key and the Google SKAdNetwork list', () => {
    expect(REVENUECAT_KEYS.ios).toMatch(/^appl_[A-Za-z]{27}$/);
    expect(plist.match(/\.skadnetwork<\/string>/g)?.length).toBe(50);
    expect(plist).toContain('<string>cstr6suwn9.skadnetwork</string>');
  });

  it('declares no tracking prompt and no non-exempt encryption', () => {
    expect(plist).not.toContain('NSUserTrackingUsageDescription');
    expect(plist).toMatch(/<key>ITSAppUsesNonExemptEncryption<\/key>\s*<false\/>/);
  });

  it('is iPhone only, portrait only, iOS 15+', () => {
    expect(pbx).not.toContain('TARGETED_DEVICE_FAMILY = "1,2"');
    expect(pbx.match(/TARGETED_DEVICE_FAMILY = 1;/g)?.length).toBe(2);
    expect(pbx).not.toMatch(/IPHONEOS_DEPLOYMENT_TARGET = (?:1[0-4]|[0-9])\./);
    expect(plist).not.toContain('UISupportedInterfaceOrientations~ipad');
    expect(plist).toContain('UIInterfaceOrientationPortrait');
    expect(plist).not.toContain('UIInterfaceOrientationLandscape');
  });
});

describe('purchases', () => {
  it('Pro comes from the store answer and is never taken away by an empty one', () => {
    const owned = applyOwned(newPurchases(), [PRODUCT.pro]);
    expect(owned.pro).toBe(true);
    expect(applyOwned(owned, []).pro).toBe(true);
    expect(applyOwned(newPurchases(), ['something_else']).pro).toBe(false);
  });

  it('bad save data means nothing owned', () => {
    expect(sanitizePurchases(undefined)).toEqual({ pro: false, looks: [] });
    expect(sanitizePurchases({ pro: 'yes', looks: ['x', 7] })).toEqual({ pro: false, looks: [] });
    expect(parseSave(JSON.stringify({ purchases: { pro: true } })).purchases.pro).toBe(true);
    expect(defaultSave().purchases.pro).toBe(false);
  });

  it('the store adds looks and never takes them away', () => {
    const owned = applyOwned(newPurchases(), [PRODUCT.starter, 'something.else']);
    expect(owned).toEqual({ pro: false, looks: [PRODUCT.starter] });
    expect(applyOwned(owned, [])).toEqual(owned);
    expect(applyOwned(owned, [PRODUCT.pro, PRODUCT.trails]).looks).toEqual([PRODUCT.starter, PRODUCT.trails]);
  });

  it('a bought look alone survives RESET SAVE, and what was not bought is not worn after a load', () => {
    const store = memStore();
    resetSave(store);
    updateSave((d) => ({ ...d, purchases: { pro: false, looks: [PRODUCT.solera] } }), store);
    resetSave(store);
    expect(parseSave(store.getItem('padel-champ-26:save')).purchases.looks).toEqual([PRODUCT.solera]);
    const wardrobe = { outfit: 'solera', racket: 'ola', trail: null, cele: null };
    expect(parseSave(JSON.stringify({ purchases: { looks: [PRODUCT.solera] }, profile: { wardrobe } })).profile.wardrobe).toEqual({ ...wardrobe, racket: null });
    updateSave((d) => ({ ...d, purchases: newPurchases() }), store);
  });

  it('RESET SAVE keeps what was paid for', () => {
    const store = memStore();
    resetSave(store);
    updateSave((d) => ({ ...d, purchases: { pro: true, looks: [PRODUCT.marea] }, profile: { ...d.profile, coins: 999 } }), store);
    resetSave(store);
    expect(getSave(store).purchases.pro).toBe(true);
    expect(getSave(store).purchases.looks).toEqual([PRODUCT.marea]);
    expect(getSave(store).profile.coins).not.toBe(999);
    expect(parseSave(store.getItem('padel-champ-26:save')).purchases.pro).toBe(true);
    resetSave(store);
    updateSave((d) => ({ ...d, purchases: newPurchases() }), store);
  });
});

describe('rewarded ads and Pro', () => {
  it('a Pro player gets the reward at once, the ad source is used otherwise', async () => {
    const never = { available: () => false, show: () => Promise.resolve(false) };
    setRewardedAd(never);
    expect(rewardedAd({ pro: false })).toBe(never);
    const pro = rewardedAd({ pro: true });
    expect(pro.available()).toBe(true);
    await expect(pro.show()).resolves.toBe(true);
    expect(adLabel('WATCH', 'PRO', { pro: true })).toBe('PRO');
    expect(adLabel('WATCH', 'PRO', { pro: false })).toBe('WATCH');
    setRewardedAd(stubRewardedAd);
  });
});

import { INTERSTITIAL, interstitialDue, interstitialShown, newAdPacing, rewardedWatched, sanitizeAdPacing, tournamentFinished, adUnit } from './monetization';

describe('the forced ad after a tournament', () => {
  const free = { pro: false };
  const t0 = 1_800_000_000_000;
  const finish = (n: number, p = newAdPacing()) => {
    for (let i = 0; i < n; i++) p = tournamentFinished(p);
    return p;
  };

  it('uses the live interstitial, or the Google test one in a test-ads build', () => {
    expect(adUnit('android', 'interstitial')).toEqual({ adId: ADMOB_LIVE.android.interstitial, isTesting: false });
    expect(adUnit('ios', 'interstitial', true)).toEqual({ adId: ADMOB_TEST.ios.interstitial, isTesting: true });
  });

  it('not before the third finished tournament, never for Pro', () => {
    expect(interstitialDue(finish(1), free, t0)).toBe(false);
    expect(interstitialDue(finish(2), free, t0)).toBe(false);
    expect(interstitialDue(finish(INTERSTITIAL.fromTournament), free, t0)).toBe(true);
    expect(interstitialDue(finish(10), { pro: true }, t0)).toBe(false);
  });

  it('then at most every second tournament and 15 minutes apart', () => {
    let p = interstitialShown(finish(3), t0);
    p = tournamentFinished(p);
    expect(interstitialDue(p, free, t0 + 60 * 60_000)).toBe(false); // only one tournament since
    p = tournamentFinished(p);
    expect(interstitialDue(p, free, t0 + 10 * 60_000)).toBe(false); // too soon
    expect(interstitialDue(p, free, t0 + 16 * 60_000)).toBe(true);
  });

  it('not right after a rewarded ad', () => {
    const p = rewardedWatched(finish(5), t0);
    expect(interstitialDue(p, free, t0 + 60_000)).toBe(false);
    expect(interstitialDue(p, free, t0 + INTERSTITIAL.afterRewardedMs + 1)).toBe(true);
  });

  it('bad save data starts from zero', () => {
    expect(sanitizeAdPacing({ tournaments: -3, sinceAd: 'x' })).toEqual(newAdPacing());
  });
});
