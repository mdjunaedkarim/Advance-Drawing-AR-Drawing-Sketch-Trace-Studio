import type { AdFreePass, StorePack } from '../types/app';

export const STORE_PACKS: StorePack[] = [
  { id: 'coins_10', coins: 10, titleKey: 'pack_10', fallbackTitle: '10 Coins Pack', fallbackPrice: '$1.99' },
  { id: 'coins_30', coins: 30, titleKey: 'pack_30', fallbackTitle: '30 Coins Pack', fallbackPrice: '$2.99' },
  { id: 'coins_50', coins: 50, titleKey: 'pack_50', fallbackTitle: '50 Coins Pack', fallbackPrice: '$3.99' },
  { id: 'coins_100', coins: 100, titleKey: 'pack_100', fallbackTitle: '100 Coins Pack', fallbackPrice: '$5.99' },
  { id: 'coins_200', coins: 200, titleKey: 'pack_200', fallbackTitle: '200 Coins Pack', fallbackPrice: '$9.99' },
  { id: 'coins_300', coins: 300, titleKey: 'pack_300', fallbackTitle: '300 Coins Pack', fallbackPrice: '$14.99' },
  { id: 'coins_500', coins: 500, titleKey: 'pack_500', fallbackTitle: '500 Coins Pack', fallbackPrice: '$19.99' },
  { id: 'coins_1000', coins: 1000, titleKey: 'pack_1000', fallbackTitle: '1,000 Coins Pack', fallbackPrice: '$34.99' },
  { id: 'coins_1500', coins: 1500, titleKey: 'pack_1500', fallbackTitle: '1,500 Coins Pack', fallbackPrice: '$49.99' },
  { id: 'coins_2000', coins: 2000, titleKey: 'pack_2000', fallbackTitle: '2,000 Coins Pack', fallbackPrice: '$64.99' },
  { id: 'coins_2500', coins: 2500, titleKey: 'pack_2500', fallbackTitle: '2,500 Coins Pack', fallbackPrice: '$79.99' },
  { id: 'coins_3000', coins: 3000, titleKey: 'pack_3000', fallbackTitle: '3,000 Coins Pack', fallbackPrice: '$99.99' },
  { id: 'coins_3500', coins: 3500, titleKey: 'pack_3500', fallbackTitle: '3,500 Coins Pack', fallbackPrice: '$119.99' },
  { id: 'coins_4000', coins: 4000, titleKey: 'pack_4000', fallbackTitle: '4,000 Coins Pack', fallbackPrice: '$139.99' },
  { id: 'coins_5000', coins: 5000, titleKey: 'pack_5000', fallbackTitle: '5,000 Coins Pack', fallbackPrice: '$169.99' },
  { id: 'coins_6000', coins: 6000, titleKey: 'pack_6000', fallbackTitle: '6,000 Coins Pack', fallbackPrice: '$199.99' },
  { id: 'coins_7000', coins: 7000, titleKey: 'pack_7000', fallbackTitle: '7,000 Coins Pack', fallbackPrice: '$239.99' },
  { id: 'coins_8000', coins: 8000, titleKey: 'pack_8000', fallbackTitle: '8,000 Coins Pack', fallbackPrice: '$279.99' },
  { id: 'coins_9000', coins: 9000, titleKey: 'pack_9000', fallbackTitle: '9,000 Coins Pack', fallbackPrice: '$329.99' },
  { id: 'coins_10000', coins: 10000, titleKey: 'pack_10000', fallbackTitle: '10,000 Coins Pack', fallbackPrice: '$399.99' },
  {
    id: 'remove_ads',
    coins: 0,
    titleKey: 'remove_ads_title',
    fallbackTitle: 'Remove Ads Forever',
    fallbackPrice: '$499.99',
    isRemoveAds: true,
  },
];

export const AD_FREE_PASSES: AdFreePass[] = [
  { id: 'adfree_30m', labelKey: 'pass_30m', durationMs: 30 * 60_000, coinCost: 5 },
  { id: 'adfree_1h', labelKey: 'pass_1h', durationMs: 60 * 60_000, coinCost: 10 },
  { id: 'adfree_2h', labelKey: 'pass_2h', durationMs: 2 * 60 * 60_000, coinCost: 15 },
  { id: 'adfree_3h', labelKey: 'pass_3h', durationMs: 3 * 60 * 60_000, coinCost: 20 },
  { id: 'adfree_6h', labelKey: 'pass_6h', durationMs: 6 * 60 * 60_000, coinCost: 30 },
  { id: 'adfree_12h', labelKey: 'pass_12h', durationMs: 12 * 60 * 60_000, coinCost: 45 },
  { id: 'adfree_24h', labelKey: 'pass_24h', durationMs: 24 * 60 * 60_000, coinCost: 60 },
];
