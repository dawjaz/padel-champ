import { describe, expect, it } from 'vitest';
import { ADMOB_LIVE, ADMOB_TEST, applyOwned, newPurchases, PRODUCT, rewardedUnit, sanitizePurchases } from './monetization';
import { defaultSave, parseSave, resetSave, updateSave, getSave, type KeyValueStore } from './save';
import { adLabel, rewardedAd, setRewardedAd, stubRewardedAd } from './ads';

const memStore = (): KeyValueStore => {
  const m = new Map<string, string>();
  return { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => void m.set(k, v), removeItem: (k) => void m.delete(k) };
};

describe('ad units', () => {
  it('use Google test units while the live ids are empty', () => {
    expect(ADMOB_LIVE.android.rewarded).toBe('');
    expect(rewardedUnit('android')).toEqual({ adId: ADMOB_TEST.android.rewarded, isTesting: true });
    expect(rewardedUnit('ios')).toEqual({ adId: ADMOB_TEST.ios.rewarded, isTesting: true });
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
    expect(sanitizePurchases(undefined)).toEqual({ pro: false });
    expect(sanitizePurchases({ pro: 'yes' })).toEqual({ pro: false });
    expect(parseSave(JSON.stringify({ purchases: { pro: true } })).purchases.pro).toBe(true);
    expect(defaultSave().purchases.pro).toBe(false);
  });

  it('RESET SAVE keeps what was paid for', () => {
    const store = memStore();
    resetSave(store);
    updateSave((d) => ({ ...d, purchases: { pro: true }, profile: { ...d.profile, coins: 999 } }), store);
    resetSave(store);
    expect(getSave(store).purchases.pro).toBe(true);
    expect(getSave(store).profile.coins).not.toBe(999);
    expect(parseSave(store.getItem('padel-champ-26:save')).purchases.pro).toBe(true);
    resetSave(store);
    updateSave((d) => ({ ...d, purchases: { pro: false } }), store);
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
