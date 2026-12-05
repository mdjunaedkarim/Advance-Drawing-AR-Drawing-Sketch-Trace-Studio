import React, { useEffect, useState } from 'react';
import { Clock, Coins, Crown, PlayCircle, ShieldCheck, Sparkles } from 'lucide-react';
import { AD_FREE_PASSES, STORE_PACKS } from '../data/storePacks';
import { formatRemainingTime } from '../services/storage';
import type { AdFreePass, StorePack } from '../types/app';

interface StoreTabProps {
  coins: number;
  adsRemoved: boolean;
  permanentAdsRemoved: boolean;
  adFreeUntilMs: number;
  t: (key: string) => string;
  onWatchRewardAd: () => void;
  onRedeemPass: (pass: AdFreePass) => void;
  onSelectPack: (pack: StorePack) => void;
}

export const StoreTab: React.FC<StoreTabProps> = ({
  coins,
  adsRemoved,
  permanentAdsRemoved,
  adFreeUntilMs,
  t,
  onWatchRewardAd,
  onRedeemPass,
  onSelectPack,
}) => {
  const [subTab, setSubTab] = useState<'COINS' | 'ADFREE'>('COINS');
  const [watchingAd, setWatchingAd] = useState(false);
  const [remainingMs, setRemainingMs] = useState(() => Math.max(0, adFreeUntilMs - Date.now()));

  useEffect(() => {
    const update = () => setRemainingMs(Math.max(0, adFreeUntilMs - Date.now()));
    update();
    const id = window.setInterval(update, 1000);
    return () => window.clearInterval(id);
  }, [adFreeUntilMs]);

  const coinPacks = STORE_PACKS.filter((p) => !p.isRemoveAds);
  const vipPack = STORE_PACKS.find((p) => p.isRemoveAds)!;

  const handleWatchAdClick = () => {
    if (watchingAd) return;
    setWatchingAd(true);
    window.setTimeout(() => {
      setWatchingAd(false);
      onWatchRewardAd();
    }, 1600);
  };

  return (
    <div className="max-w-3xl mx-auto px-3.5 py-4 space-y-4 pb-8">
      {/* Studio Coin Balance Hero */}
      <div className="rounded-[24px] bg-gradient-to-br from-[#7C3AED] via-[#5B46F6] to-[#4338CA] p-5 text-white shadow-[0_14px_30px_rgba(91,70,246,0.3)] space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div>
            <div className="text-[11.5px] uppercase tracking-wider text-white/80 font-semibold">
              {t('studio_balance')}
            </div>
            <div className="font-display font-bold text-[30px] leading-tight tabular-nums flex items-center gap-2 mt-0.5">
              <span className="w-8 h-8 rounded-full bg-gradient-to-br from-[#F59E0B] to-[#D97706] flex items-center justify-center shadow-sm">
                <Coins className="w-4 h-4 text-white" />
              </span>
              <span>{coins}</span>
            </div>
          </div>

          {adsRemoved && (
            <div className="px-3 py-1.5 rounded-2xl bg-[#10B981] text-white text-[11.5px] font-display font-bold inline-flex items-center gap-1.5 shadow-md whitespace-nowrap">
              {permanentAdsRemoved ? <Crown className="w-4 h-4" /> : <ShieldCheck className="w-4 h-4" />}
              <span>
                {permanentAdsRemoved
                  ? t('pro_adfree_active')
                  : `${t('ads_removed_for').replace('{t}', formatRemainingTime(remainingMs))}`}
              </span>
            </div>
          )}
        </div>

        {/* Watch Ad Reward Action */}
        <button
          type="button"
          onClick={handleWatchAdClick}
          disabled={watchingAd}
          className="w-full min-h-[52px] px-4 py-2.5 rounded-2xl bg-white text-[#4F46E5] flex items-center justify-between gap-3 shadow-md cursor-pointer active:scale-[0.98] transition-transform disabled:opacity-80"
        >
          <div className="flex items-center gap-3 min-w-0">
            <span className="w-9 h-9 rounded-xl bg-[#EEF2FF] text-[#4F46E5] flex items-center justify-center shrink-0">
              <PlayCircle className="w-5 h-5" />
            </span>
            <div className="text-left min-w-0">
              <div className="font-display font-bold text-[14px] truncate">
                {watchingAd ? `${t('loading')}...` : t('watch_ad')}
              </div>
              <div className="text-[11px] text-[#64748B] truncate">{t('watch_ad_sub')}</div>
            </div>
          </div>
          <span className="px-2.5 py-1 rounded-full bg-gradient-to-r from-[#F59E0B] to-[#D97706] text-white font-display font-bold text-[12px] whitespace-nowrap shrink-0">
            +5
          </span>
        </button>
      </div>

      {/* Sub-Tabs */}
      <div className="grid grid-cols-2 gap-2 p-1 rounded-2xl bg-[var(--studio-surface)] border border-[var(--studio-stroke)]">
        <button
          type="button"
          onClick={() => setSubTab('COINS')}
          className={`h-10 rounded-xl font-display font-semibold text-[13px] transition-all cursor-pointer ${
            subTab === 'COINS'
              ? 'bg-gradient-to-r from-[#7C3AED] to-[#4F46E5] text-white shadow-sm'
              : 'text-[var(--studio-text-sub)]'
          }`}
        >
          {t('tab_coins')}
        </button>
        <button
          type="button"
          onClick={() => setSubTab('ADFREE')}
          className={`h-10 rounded-xl font-display font-semibold text-[13px] transition-all cursor-pointer ${
            subTab === 'ADFREE'
              ? 'bg-gradient-to-r from-[#10B981] to-[#059669] text-white shadow-sm'
              : 'text-[var(--studio-text-sub)]'
          }`}
        >
          {t('tab_adfree')}
        </button>
      </div>

      {subTab === 'COINS' ? (
        <div className="space-y-4">
          {/* Lifetime VIP Card */}
          <div className="space-y-2">
            <h2 className="font-display font-bold text-[15px] text-[var(--studio-text-main)] flex items-center gap-1.5">
              <Crown className="w-4 h-4 text-[#F59E0B]" />
              <span>{t('section_vip_pro')}</span>
            </h2>
            <div className="rounded-2xl bg-gradient-to-r from-[#0F172A] to-[#1E1B4B] border border-[#F59E0B]/40 p-4 text-white flex items-center justify-between gap-3 shadow-md">
              <div className="min-w-0">
                <div className="font-display font-bold text-[16px] flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-[#F59E0B]" />
                  <span>{t(vipPack.titleKey)}</span>
                </div>
                <p className="text-[12px] text-white/75 mt-0.5">{t('vip_desc')}</p>
              </div>
              <button
                type="button"
                onClick={() => onSelectPack(vipPack)}
                className="h-10 px-4 rounded-xl bg-gradient-to-r from-[#F59E0B] to-[#D97706] text-white font-display font-bold text-[13px] whitespace-nowrap shrink-0 cursor-pointer"
              >
                {permanentAdsRemoved ? 'VIP' : vipPack.fallbackPrice}
              </button>
            </div>
          </div>

          {/* 20 Coin Packs */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <h2 className="font-display font-bold text-[15px] text-[var(--studio-text-main)]">
                {t('section_coin_packs')}
              </h2>
              <span className="text-[11px] text-[var(--studio-text-sub)]">{t('purchase_demo_notice')}</span>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              {coinPacks.map((pack) => (
                <button
                  key={pack.id}
                  type="button"
                  onClick={() => onSelectPack(pack)}
                  className="rounded-2xl bg-[var(--studio-surface)] border border-[var(--studio-stroke)] p-3 text-left hover:border-[#7C3AED] transition-colors flex flex-col justify-between gap-2 cursor-pointer active:scale-[0.98]"
                >
                  <div className="flex items-center gap-2">
                    <span className="w-7 h-7 rounded-full bg-gradient-to-br from-[#F59E0B] to-[#D97706] flex items-center justify-center text-white shrink-0">
                      <Coins className="w-3.5 h-3.5" />
                    </span>
                    <span className="font-display font-bold text-[14px] text-[var(--studio-text-main)] tabular-nums truncate">
                      {pack.coins.toLocaleString()}
                    </span>
                  </div>
                  <div className="text-[11.5px] text-[var(--studio-text-sub)] truncate">
                    {t(pack.titleKey) || pack.fallbackTitle}
                  </div>
                  <div className="w-full py-1.5 rounded-xl bg-[var(--studio-accent-soft)] text-[#7C3AED] font-display font-bold text-[12.5px] text-center tabular-nums">
                    {pack.fallbackPrice}
                  </div>
                </button>
              ))}
            </div>
          </div>
        </div>
      ) : (
        <div className="space-y-2.5">
          <h2 className="font-display font-bold text-[15px] text-[var(--studio-text-main)]">
            {t('section_timed_passes')}
          </h2>
          {AD_FREE_PASSES.map((pass) => {
            const canAfford = coins >= pass.coinCost;
            return (
              <div
                key={pass.id}
                className="rounded-2xl bg-[var(--studio-surface)] border border-[var(--studio-stroke)] p-3.5 flex items-center justify-between gap-3"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span className="w-10 h-10 rounded-xl bg-[#10B981]/15 text-[#10B981] flex items-center justify-center shrink-0">
                    <Clock className="w-5 h-5" />
                  </span>
                  <div className="min-w-0">
                    <div className="font-display font-bold text-[14.5px] text-[var(--studio-text-main)] truncate">
                      {t(pass.labelKey)}
                    </div>
                    <div className="text-[12px] text-[var(--studio-text-sub)] flex items-center gap-1 tabular-nums">
                      <Coins className="w-3.5 h-3.5 text-[#F59E0B]" />
                      <span>{pass.coinCost} Coins</span>
                    </div>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => onRedeemPass(pass)}
                  className={`h-10 px-4 rounded-xl font-display font-bold text-[12.5px] whitespace-nowrap shrink-0 cursor-pointer active:scale-95 transition-transform ${
                    canAfford
                      ? 'bg-gradient-to-r from-[#10B981] to-[#059669] text-white shadow-sm'
                      : 'bg-[var(--studio-surface-alt)] text-[var(--studio-text-sub)] border border-[var(--studio-stroke)]'
                  }`}
                >
                  {t('redeem')}
                </button>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
