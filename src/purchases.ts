// In-app purchases in the Android / iOS app through RevenueCat (@revenuecat/purchases-capacitor): it talks to Google Play
// Billing and StoreKit and checks the receipts on its servers, so the game needs no server of its own.
// Switched off until the owner puts the RevenueCat keys into monetization.ts (the PRO screen then says "coming soon").

import { Capacitor } from '@capacitor/core';
import { Purchases, PRODUCT_CATEGORY, type PurchasesStoreProduct } from '@revenuecat/purchases-capacitor';
import { applyOwned, PRODUCT, purchasesConfigured, REVENUECAT_KEYS, type AdPlatform, type ProductId } from './monetization';
import { updateSave } from './save';

let configured = false;
const products = new Map<string, PurchasesStoreProduct>();

const platform = (): AdPlatform => (Capacitor.getPlatform() === 'ios' ? 'ios' : 'android');

/** Whether the store can be used in this build (the app, and the keys are set). */
export const storeReady = (): boolean => configured;

function remember(owned: readonly string[]): void {
  updateSave((d) => ({ ...d, purchases: applyOwned(d.purchases, owned) }));
}

/** App start: connect to the store, refresh what the player owns, fetch the prices. Does nothing in a browser or without keys. */
export async function initPurchases(): Promise<void> {
  if (!Capacitor.isNativePlatform() || !purchasesConfigured(platform())) return;
  try {
    await Purchases.configure({ apiKey: REVENUECAT_KEYS[platform()] });
    configured = true;
    const { customerInfo } = await Purchases.getCustomerInfo();
    remember(customerInfo.allPurchasedProductIdentifiers);
    const { products: list } = await Purchases.getProducts({ productIdentifiers: Object.values(PRODUCT), type: PRODUCT_CATEGORY.NON_SUBSCRIPTION });
    for (const p of list) products.set(p.identifier, p);
  } catch {
    // offline: the save still knows what was bought; prices come next time
  }
}

/** The local price ("4,99 zł", "$4.99"), or null when the store has not answered. */
export const priceOf = (id: ProductId): string | null => products.get(id)?.priceString ?? null;

export type BuyResult = 'bought' | 'cancelled' | 'failed';

export async function buy(id: ProductId): Promise<BuyResult> {
  const product = products.get(id);
  if (!configured || !product) return 'failed';
  try {
    const { customerInfo } = await Purchases.purchaseStoreProduct({ product });
    remember(customerInfo.allPurchasedProductIdentifiers);
    return customerInfo.allPurchasedProductIdentifiers.includes(id) ? 'bought' : 'failed';
  } catch (e) {
    return (e as { userCancelled?: boolean } | null)?.userCancelled ? 'cancelled' : 'failed';
  }
}

/** RESTORE PURCHASES (required by Apple): a new phone or a reinstall gets back what was bought with the same store account. */
export async function restore(): Promise<boolean> {
  if (!configured) return false;
  try {
    const { customerInfo } = await Purchases.restorePurchases();
    remember(customerInfo.allPurchasedProductIdentifiers);
    return true;
  } catch {
    return false;
  }
}
