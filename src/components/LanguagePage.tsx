import React, { useMemo, useState } from 'react';
import { ArrowLeft, Check, Search } from 'lucide-react';
import { LANGUAGES } from '../data/locales';

interface LanguagePageProps {
  currentLang: string;
  t: (key: string) => string;
  onSelectLang: (code: string) => void;
  onBack: () => void;
}

export const LanguagePage: React.FC<LanguagePageProps> = ({
  currentLang,
  t,
  onSelectLang,
  onBack,
}) => {
  const [query, setQuery] = useState('');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return LANGUAGES;
    return LANGUAGES.filter(
      (l) =>
        l.englishName.toLowerCase().includes(q) ||
        l.nativeName.toLowerCase().includes(q) ||
        l.code.toLowerCase().includes(q)
    );
  }, [query]);

  return (
    <div className="h-full flex flex-col bg-[var(--studio-bg)]">
      <header className="shrink-0 bg-[var(--studio-surface)] border-b border-[var(--studio-stroke)] px-4 py-3">
        <div className="max-w-3xl mx-auto flex items-center gap-3">
          <button
            type="button"
            onClick={onBack}
            aria-label="Back"
            className="w-10 h-10 rounded-xl bg-[var(--studio-surface-alt)] border border-[var(--studio-stroke)] flex items-center justify-center text-[var(--studio-text-main)] cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <div className="min-w-0">
            <h1 className="font-display font-bold text-[17px] text-[var(--studio-text-main)] truncate">
              {t('choose_language')}
            </h1>
            <p className="text-[11.5px] text-[var(--studio-text-sub)] truncate">{t('lang_page_sub')}</p>
          </div>
        </div>
      </header>

      <div className="flex-1 overflow-y-auto px-4 py-4">
        <div className="max-w-3xl mx-auto space-y-3 pb-8">
          <div className="flex items-center gap-2 bg-[var(--studio-surface)] border border-[var(--studio-stroke)] rounded-2xl px-3.5 py-2.5">
            <Search className="w-4 h-4 text-[#7C3AED] shrink-0" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={t('lang_search_hint')}
              className="flex-1 bg-transparent text-[13.5px] text-[var(--studio-text-main)] placeholder:text-[var(--studio-text-sub)] outline-none"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {filtered.map((lang) => {
              const selected = lang.code === currentLang;
              return (
                <button
                  key={lang.code}
                  type="button"
                  onClick={() => onSelectLang(lang.code)}
                  className={`p-3.5 rounded-2xl border flex items-center justify-between gap-3 text-left transition-all cursor-pointer ${
                    selected
                      ? 'bg-[var(--studio-accent-soft)] border-[#7C3AED] shadow-xs'
                      : 'bg-[var(--studio-surface)] border-[var(--studio-stroke)] hover:border-[#7C3AED]/50'
                  }`}
                >
                  <div className="min-w-0">
                    <div className="font-display font-bold text-[15px] text-[var(--studio-text-main)] truncate">
                      {lang.nativeName}
                    </div>
                    <div className="text-[12px] text-[var(--studio-text-sub)] truncate">
                      {lang.englishName}
                    </div>
                  </div>
                  {selected && (
                    <span className="w-7 h-7 rounded-full bg-[#7C3AED] text-white flex items-center justify-center shrink-0">
                      <Check className="w-4 h-4" />
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};
