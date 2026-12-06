import React from 'react';
import { ChevronRight, FileText, Globe, Moon, Share2, ShieldCheck, Sun } from 'lucide-react';
import { LANGUAGES } from '../data/locales';

interface SettingsTabProps {
  lang: string;
  darkMode: boolean;
  t: (key: string) => string;
  onToggleDarkMode: (dark: boolean) => void;
  onOpenLanguagePage: () => void;
  onOpenPrivacyPage: () => void;
  onOpenTermsPage: () => void;
  onShareApp: () => void;
}

export const SettingsTab: React.FC<SettingsTabProps> = ({
  lang,
  darkMode,
  t,
  onToggleDarkMode,
  onOpenLanguagePage,
  onOpenPrivacyPage,
  onOpenTermsPage,
  onShareApp,
}) => {
  const currentLang = LANGUAGES.find((l) => l.code === lang) || LANGUAGES[0];

  return (
    <div className="max-w-3xl mx-auto px-3.5 py-4 space-y-5 pb-8">
      {/* Appearance & Language */}
      <section className="space-y-2">
        <div className="px-1 text-[11.5px] font-bold uppercase tracking-wider text-[var(--studio-text-sub)]">
          {t('appearance')}
        </div>
        <div className="rounded-[22px] bg-[var(--studio-surface)] border border-[var(--studio-stroke)] divide-y divide-[var(--studio-stroke)] overflow-hidden">
          <div className="p-4 flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <span className="w-10 h-10 rounded-xl bg-[var(--studio-accent-soft)] text-[#7C3AED] flex items-center justify-center shrink-0">
                {darkMode ? <Moon className="w-5 h-5" /> : <Sun className="w-5 h-5" />}
              </span>
              <div className="min-w-0">
                <div className="font-display font-bold text-[14.5px] text-[var(--studio-text-main)]">
                  {t('dark_mode')}
                </div>
                <div className="text-[12px] text-[var(--studio-text-sub)]">
                  {darkMode ? 'Obsidian Studio' : 'Daylight Canvas'}
                </div>
              </div>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={darkMode}
              onClick={() => onToggleDarkMode(!darkMode)}
              className={`w-13 h-7 rounded-full p-1 transition-colors cursor-pointer shrink-0 ${
                darkMode ? 'bg-[#7C3AED]' : 'bg-slate-300'
              }`}
            >
              <span
                className={`block w-5 h-5 rounded-full bg-white shadow-xs transition-transform ${
                  darkMode ? 'translate-x-6' : 'translate-x-0'
                }`}
              />
            </button>
          </div>

          <button
            type="button"
            onClick={onOpenLanguagePage}
            className="w-full p-4 flex items-center justify-between gap-3 text-left hover:bg-[var(--studio-surface-alt)]/50 transition-colors cursor-pointer"
          >
            <div className="flex items-center gap-3 min-w-0">
              <span className="w-10 h-10 rounded-xl bg-[#0EA5E9]/15 text-[#0EA5E9] flex items-center justify-center shrink-0">
                <Globe className="w-5 h-5" />
              </span>
              <div className="min-w-0">
                <div className="font-display font-bold text-[14.5px] text-[var(--studio-text-main)]">
                  {t('language')}
                </div>
                <div className="text-[12px] text-[var(--studio-text-sub)] truncate">
                  {t('language_sub')}
                </div>
              </div>
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
              <span className="px-2.5 py-1 rounded-full bg-[var(--studio-accent-soft)] text-[#7C3AED] text-[11.5px] font-semibold">
                {currentLang.nativeName}
              </span>
              <ChevronRight className="w-4 h-4 text-[var(--studio-text-sub)]" />
            </div>
          </button>
        </div>
      </section>

      {/* Privacy & Share */}
      <section className="space-y-2">
        <div className="rounded-[22px] bg-[var(--studio-surface)] border border-[var(--studio-stroke)] divide-y divide-[var(--studio-stroke)] overflow-hidden">
          <button
            type="button"
            onClick={onOpenPrivacyPage}
            className="w-full p-4 flex items-center justify-between gap-3 text-left hover:bg-[var(--studio-surface-alt)]/50 transition-colors cursor-pointer"
          >
            <div className="flex items-center gap-3 min-w-0">
              <span className="w-10 h-10 rounded-xl bg-[#10B981]/15 text-[#10B981] flex items-center justify-center shrink-0">
                <ShieldCheck className="w-5 h-5" />
              </span>
              <div className="min-w-0">
                <div className="font-display font-bold text-[14.5px] text-[var(--studio-text-main)]">
                  {t('privacy_policy')}
                </div>
                <div className="text-[12px] text-[var(--studio-text-sub)] truncate">
                  {t('privacy_sub')}
                </div>
              </div>
            </div>
            <ChevronRight className="w-4 h-4 text-[var(--studio-text-sub)] shrink-0" />
          </button>

          <button
            type="button"
            onClick={onOpenTermsPage}
            className="w-full p-4 flex items-center justify-between gap-3 text-left hover:bg-[var(--studio-surface-alt)]/50 transition-colors cursor-pointer"
          >
            <div className="flex items-center gap-3 min-w-0">
              <span className="w-10 h-10 rounded-xl bg-[#7C3AED]/15 text-[#7C3AED] flex items-center justify-center shrink-0">
                <FileText className="w-5 h-5" />
              </span>
              <div className="min-w-0">
                <div className="font-display font-bold text-[14.5px] text-[var(--studio-text-main)]">
                  Terms of Service
                </div>
                <div className="text-[12px] text-[var(--studio-text-sub)] truncate">
                  Studio usage & user guidelines
                </div>
              </div>
            </div>
            <ChevronRight className="w-4 h-4 text-[var(--studio-text-sub)] shrink-0" />
          </button>

          <button
            type="button"
            onClick={onShareApp}
            className="w-full p-4 flex items-center justify-between gap-3 text-left hover:bg-[var(--studio-surface-alt)]/50 transition-colors cursor-pointer"
          >
            <div className="flex items-center gap-3 min-w-0">
              <span className="w-10 h-10 rounded-xl bg-[#EC4899]/15 text-[#EC4899] flex items-center justify-center shrink-0">
                <Share2 className="w-5 h-5" />
              </span>
              <div className="min-w-0">
                <div className="font-display font-bold text-[14.5px] text-[var(--studio-text-main)]">
                  {t('share_app')}
                </div>
                <div className="text-[12px] text-[var(--studio-text-sub)] truncate">
                  {t('share_sub')}
                </div>
              </div>
            </div>
            <ChevronRight className="w-4 h-4 text-[var(--studio-text-sub)] shrink-0" />
          </button>
        </div>
      </section>

      <div className="text-center text-[12px] text-[var(--studio-text-sub)] pt-2">
        {t('app')} • {t('version_tag')}
      </div>
    </div>
  );
};
