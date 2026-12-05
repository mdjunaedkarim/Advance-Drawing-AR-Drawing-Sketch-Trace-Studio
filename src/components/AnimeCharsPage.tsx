import React, { useMemo, useState } from 'react';
import { ArrowLeft, ChevronRight, Globe, Search } from 'lucide-react';
import { SERIES_GRADIENTS } from '../data/categoryCatalog';
import type { AnimeSeries } from '../types/app';
import { SketchThumbnail } from './SketchThumbnail';

interface AnimeCharsPageProps {
  series: AnimeSeries;
  t: (key: string) => string;
  onBack: () => void;
  onSelectCharacter: (character: string, seriesTitle: string) => void;
  onOpenBingForChar: (character: string, seriesTitle: string) => void;
}

export const AnimeCharsPage: React.FC<AnimeCharsPageProps> = ({
  series,
  t,
  onBack,
  onSelectCharacter,
  onOpenBingForChar,
}) => {
  const [filter, setFilter] = useState('');
  const grad = SERIES_GRADIENTS[series.colorIdx % SERIES_GRADIENTS.length];

  const filteredChars = useMemo(() => {
    const q = filter.trim().toLowerCase();
    if (!q) return series.characters;
    return series.characters.filter((c) => c.toLowerCase().includes(q));
  }, [series, filter]);

  return (
    <div className="h-full flex flex-col bg-[var(--studio-bg)]">
      <header className="shrink-0 bg-[var(--studio-surface)] border-b border-[var(--studio-stroke)] px-4 py-3">
        <div className="max-w-3xl mx-auto flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={onBack}
              aria-label="Back"
              className="w-10 h-10 rounded-xl bg-[var(--studio-surface-alt)] border border-[var(--studio-stroke)] flex items-center justify-center text-[var(--studio-text-main)] shrink-0 cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" />
            </button>
            <div className="min-w-0">
              <h1 className="font-display font-bold text-[17px] text-[var(--studio-text-main)] truncate">
                {series.title}
              </h1>
              <p className="text-[11.5px] text-[var(--studio-text-sub)]">
                {t('characters_count').replace('{n}', String(series.characters.length))}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => onOpenBingForChar('', series.title)}
            className="h-9 px-3 rounded-xl bg-gradient-to-r from-[#0EA5E9] to-[#2563EB] text-white text-[12px] font-display font-semibold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Globe className="w-3.5 h-3.5" />
            <span>{t('web_btn')}</span>
          </button>
        </div>
      </header>

      <div className="flex-1 overflow-y-auto px-4 py-4">
        <div className="max-w-3xl mx-auto space-y-3 pb-8">
          <div className="flex items-center gap-2 bg-[var(--studio-surface)] border border-[var(--studio-stroke)] rounded-2xl px-3.5 py-2.5">
            <Search className="w-4 h-4 text-[#7C3AED] shrink-0" />
            <input
              type="text"
              value={filter}
              onChange={(e) => setFilter(e.target.value)}
              placeholder={t('filter_chars_hint').replace('{name}', series.title)}
              className="flex-1 bg-transparent text-[13.5px] text-[var(--studio-text-main)] placeholder:text-[var(--studio-text-sub)] outline-none"
            />
          </div>

          {filteredChars.length === 0 ? (
            <div className="rounded-2xl bg-[var(--studio-surface)] border border-[var(--studio-stroke)] p-6 text-center space-y-3">
              <p className="text-[13.5px] text-[var(--studio-text-sub)]">{t('char_empty')}</p>
              <button
                type="button"
                onClick={() => onOpenBingForChar(filter || series.title, series.title)}
                className="px-4 py-2.5 rounded-xl bg-[#0EA5E9] text-white font-display font-bold text-[13px] inline-flex items-center gap-2 cursor-pointer"
              >
                <Globe className="w-4 h-4" />
                <span>{t('search_online_btn')}</span>
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {filteredChars.map((ch) => (
                <div
                  key={ch}
                  className="rounded-2xl bg-[var(--studio-surface)] border border-[var(--studio-stroke)] p-2.5 flex items-center gap-3 hover:border-[#7C3AED]/60 transition-colors"
                >
                  <button
                    type="button"
                    onClick={() => onSelectCharacter(ch, series.title)}
                    className="flex-1 min-w-0 flex items-center gap-3 text-left cursor-pointer"
                  >
                    <div className="w-14 h-14 rounded-xl overflow-hidden shrink-0 border border-[var(--studio-stroke)]">
                      <SketchThumbnail queryOrChar={ch} label={ch} gradient={grad} />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="font-display font-bold text-[14.5px] text-[var(--studio-text-main)] truncate">
                        {ch}
                      </div>
                      <div className="text-[11.5px] text-[var(--studio-text-sub)] truncate">
                        {series.title}
                      </div>
                    </div>
                    <ChevronRight className="w-4 h-4 text-[var(--studio-text-sub)] shrink-0" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
