import React from 'react';
import { Coins, Crown, Plus, ShieldCheck } from 'lucide-react';
import type { Tab } from '../types/app';

interface TopBarProps {
  currentTab: Tab;
  coins: number;
  adsRemoved: boolean;
  permanentAdsRemoved: boolean;
  t: (key: string) => string;
  onOpenStore: () => void;
}

export const TopBar: React.FC<TopBarProps> = ({
  currentTab,
  coins,
  adsRemoved,
  permanentAdsRemoved,
  t,
  onOpenStore,
}) => {
  const title =
    currentTab === 'HOME'
      ? t('app_short')
      : currentTab === 'GALLERY'
        ? t('my_activity')
        : currentTab === 'STORE'
          ? t('store_title')
          : t('settings');

  return (
    <header className="shrink-0 bg-[var(--studio-surface)] border-b border-[var(--studio-stroke)] px-4 py-2.5 shadow-sm z-20">
      <div className="max-w-3xl mx-auto flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-9 h-9 rounded-[10px] overflow-hidden shrink-0 shadow-[0_3px_10px_rgba(124,58,237,0.28)] border border-[var(--studio-stroke)]">
            <img src="/app_logo.png" alt={t('app')} className="w-full h-full object-cover" />
          </div>
          <div className="min-w-0">
            <div className="font-display font-bold text-[17px] leading-tight text-[var(--studio-text-main)] truncate">
              {title}
            </div>
            {currentTab === 'HOME' && (
              <div className="text-[10.5px] font-bold tracking-wider uppercase text-[#7C3AED] truncate">
                {t('app_sub')}
              </div>
            )}
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          {adsRemoved && (
            <button
              type="button"
              onClick={onOpenStore}
              className="h-8 px-2.5 rounded-xl bg-gradient-to-r from-[#10B981] to-[#059669] text-white text-[10.5px] font-display font-bold inline-flex items-center gap-1 shadow-[0_3px_10px_rgba(16,185,129,0.3)] whitespace-nowrap cursor-pointer active:scale-95 transition-transform"
            >
              {permanentAdsRemoved ? <Crown className="w-3.5 h-3.5" /> : <ShieldCheck className="w-3.5 h-3.5" />}
              <span>{permanentAdsRemoved ? 'VIP' : 'PRO'}</span>
            </button>
          )}

          <button
            type="button"
            onClick={onOpenStore}
            aria-label={t('store_title')}
            className="h-9 px-3 rounded-full bg-[var(--studio-accent-soft)] border border-[#7C3AED]/60 text-[var(--studio-text-main)] inline-flex items-center gap-1.5 shadow-sm whitespace-nowrap cursor-pointer active:scale-95 transition-transform"
          >
            <span className="w-5 h-5 rounded-full bg-gradient-to-br from-[#F59E0B] to-[#D97706] flex items-center justify-center text-white">
              <Coins className="w-3 h-3" />
            </span>
            <span className="font-display font-bold text-[13.5px] tabular-nums">{coins}</span>
            <Plus className="w-3.5 h-3.5 text-[#7C3AED]" />
          </button>
        </div>
      </div>
    </header>
  );
};

interface BottomDockProps {
  currentTab: Tab;
  adsRemoved: boolean;
  t: (key: string) => string;
  onSelectTab: (tab: Tab) => void;
  onOpenStore: () => void;
}

import { Home, Images, Settings, ShoppingBag, Sparkles } from 'lucide-react';

export const BottomDock: React.FC<BottomDockProps> = ({
  currentTab,
  adsRemoved,
  t,
  onSelectTab,
  onOpenStore,
}) => {
  const tabs: { id: Tab; label: string; Icon: React.FC<{ className?: string }> }[] = [
    { id: 'HOME', label: t('home'), Icon: Home },
    { id: 'GALLERY', label: t('my_gallery'), Icon: Images },
    { id: 'STORE', label: t('store'), Icon: ShoppingBag },
    { id: 'SETTINGS', label: t('settings'), Icon: Settings },
  ];

  return (
    <div className="shrink-0 bg-[var(--studio-bg)] pt-1 pb-2.5 px-3 z-20">
      <div className="max-w-3xl mx-auto flex flex-col gap-1.5">
        {!adsRemoved && (
          <button
            type="button"
            onClick={onOpenStore}
            className="w-full py-1.5 px-3 rounded-xl bg-[var(--studio-surface)] border border-[var(--studio-stroke)] flex items-center justify-between text-[11px] text-[var(--studio-text-sub)] hover:border-[#7C3AED]/50 transition-colors cursor-pointer"
          >
            <span className="inline-flex items-center gap-1.5 truncate">
              <span className="px-1.5 py-0.5 rounded bg-[#7C3AED]/15 text-[#7C3AED] font-bold text-[9.5px] uppercase">
                AD
              </span>
              <span className="truncate">{t('ad_notice')}</span>
            </span>
            <span className="inline-flex items-center gap-1 text-[#7C3AED] font-bold whitespace-nowrap ml-2">
              <Sparkles className="w-3 h-3" />
              {t('remove_ads_title')}
            </span>
          </button>
        )}

        <nav
          aria-label="Primary"
          className="bg-[var(--studio-surface)] border border-[var(--studio-stroke-strong)] rounded-[24px] p-1.5 shadow-[0_8px_28px_rgba(11,17,32,0.12)] grid grid-cols-4 gap-1.5"
        >
          {tabs.map(({ id, label, Icon }) => {
            const active = currentTab === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => onSelectTab(id)}
                className={`min-h-[48px] py-2 px-1 rounded-[18px] flex flex-col items-center justify-center gap-0.5 transition-all cursor-pointer active:scale-95 ${
                  active
                    ? 'bg-gradient-to-br from-[#7C3AED] to-[#4F46E5] text-white shadow-[0_6px_16px_rgba(124,58,237,0.38)]'
                    : 'text-[var(--studio-text-sub)] hover:bg-[var(--studio-surface-alt)]'
                }`}
              >
                <Icon className="w-5 h-5" />
                <span className="text-[11px] font-medium leading-tight whitespace-nowrap truncate max-w-full px-1">
                  {label}
                </span>
              </button>
            );
          })}
        </nav>
      </div>
    </div>
  );
};
