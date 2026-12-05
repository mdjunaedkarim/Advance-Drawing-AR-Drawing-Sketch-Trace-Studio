import React, { useEffect, useState } from 'react';
import { ArrowLeft, ExternalLink, Globe, Loader2, PenTool, Search } from 'lucide-react';
import { resolveLoadableUrl } from '../services/imageProcessor';
import { searchBingImages } from '../services/sketchSearch';
import type { BingCandidate } from '../types/app';

interface BingBrowserPageProps {
  initialQuery: string;
  t: (key: string) => string;
  onBack: () => void;
  onImportImageUrl: (url: string) => void;
}

export const BingBrowserPage: React.FC<BingBrowserPageProps> = ({
  initialQuery,
  t,
  onBack,
  onImportImageUrl,
}) => {
  const [queryInput, setQueryInput] = useState(initialQuery);
  const [activeQuery, setActiveQuery] = useState(initialQuery);
  const [loading, setLoading] = useState(true);
  const [results, setResults] = useState<BingCandidate[]>([]);
  const [directUrl, setDirectUrl] = useState('');

  const runSearch = async (q: string) => {
    const clean = q.trim();
    if (!clean) return;
    setLoading(true);
    setActiveQuery(clean);
    const hits = await searchBingImages(clean, 24, true);
    setResults(hits);
    setLoading(false);
  };

  useEffect(() => {
    runSearch(initialQuery);
  }, [initialQuery]);

  const externalBingUrl = `https://www.bing.com/images/search?q=${encodeURIComponent(
    activeQuery
  )}&qft=+filterui:color2-bw+filterui:photo-linedrawing`;

  return (
    <div className="h-full flex flex-col bg-[var(--studio-bg)]">
      <header className="shrink-0 bg-[var(--studio-surface)] border-b border-[var(--studio-stroke)] px-3.5 py-2.5 space-y-2">
        <div className="max-w-4xl mx-auto flex items-center gap-2">
          <button
            type="button"
            onClick={onBack}
            aria-label="Back"
            className="w-10 h-10 rounded-xl bg-[var(--studio-surface-alt)] border border-[var(--studio-stroke)] flex items-center justify-center text-[var(--studio-text-main)] shrink-0 cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              runSearch(queryInput);
            }}
            className="flex-1 flex items-center gap-2 bg-[var(--studio-surface-alt)] border border-[var(--studio-stroke)] rounded-xl p-1 pl-3"
          >
            <Search className="w-4 h-4 text-[#0EA5E9] shrink-0" />
            <input
              type="text"
              value={queryInput}
              onChange={(e) => setQueryInput(e.target.value)}
              className="flex-1 min-w-0 bg-transparent text-[13px] text-[var(--studio-text-main)] outline-none"
            />
            <button
              type="submit"
              className="h-8 px-3 rounded-lg bg-[#0EA5E9] text-white font-display font-bold text-[12px] whitespace-nowrap cursor-pointer"
            >
              {t('search_btn')}
            </button>
          </form>

          <a
            href={externalBingUrl}
            target="_blank"
            rel="noopener noreferrer"
            title={t('open_external_bing')}
            className="w-10 h-10 rounded-xl bg-[var(--studio-surface-alt)] border border-[var(--studio-stroke)] flex items-center justify-center text-[#0EA5E9] shrink-0"
          >
            <ExternalLink className="w-4 h-4" />
          </a>
        </div>

        <div className="max-w-4xl mx-auto px-3 py-1.5 rounded-xl bg-[#0EA5E9]/10 text-[#0284C7] dark:text-[#38BDF8] text-[11.5px] font-medium flex items-center gap-2">
          <Globe className="w-3.5 h-3.5 shrink-0" />
          <span className="truncate">{t('bing_banner')}</span>
        </div>
      </header>

      <div className="flex-1 overflow-y-auto px-4 py-4">
        <div className="max-w-4xl mx-auto space-y-4 pb-8">
          {loading ? (
            <div className="rounded-[24px] bg-[var(--studio-surface)] border border-[var(--studio-stroke)] p-12 text-center space-y-3">
              <Loader2 className="w-8 h-8 mx-auto text-[#0EA5E9] animate-spin" />
              <p className="text-[13.5px] text-[var(--studio-text-sub)]">
                {t('searching_sketches').replace('{q}', activeQuery)}
              </p>
            </div>
          ) : results.length === 0 ? (
            <div className="rounded-[24px] bg-[var(--studio-surface)] border border-[var(--studio-stroke)] p-6 text-center space-y-4">
              <p className="text-[13.5px] text-[var(--studio-text-sub)]">{t('bing_open_hint')}</p>
              <a
                href={externalBingUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="h-11 px-5 rounded-xl bg-gradient-to-r from-[#0EA5E9] to-[#2563EB] text-white font-display font-bold text-[13.5px] inline-flex items-center gap-2"
              >
                <span>{t('open_external_bing')}</span>
                <ExternalLink className="w-4 h-4" />
              </a>

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (directUrl.trim()) onImportImageUrl(directUrl.trim());
                }}
                className="max-w-md mx-auto flex gap-2 pt-2 border-t border-[var(--studio-stroke)]"
              >
                <input
                  type="url"
                  value={directUrl}
                  onChange={(e) => setDirectUrl(e.target.value)}
                  placeholder={t('paste_url_hint')}
                  className="flex-1 px-3 py-2 rounded-xl bg-[var(--studio-surface-alt)] border border-[var(--studio-stroke)] text-[13px] outline-none"
                />
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-[#7C3AED] text-white font-bold text-[12.5px] whitespace-nowrap cursor-pointer"
                >
                  {t('import_btn')}
                </button>
              </form>
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
              {results.map((item, idx) => (
                <button
                  key={`${item.imageUrl}-${idx}`}
                  type="button"
                  onClick={() => onImportImageUrl(item.imageUrl)}
                  className="group rounded-2xl bg-[var(--studio-surface)] border border-[var(--studio-stroke)] overflow-hidden text-left shadow-xs hover:shadow-md hover:border-[#0EA5E9] transition-all cursor-pointer active:scale-[0.98]"
                >
                  <div className="relative h-40 bg-white flex items-center justify-center p-2">
                    <img
                      src={resolveLoadableUrl(item.thumbUrl || item.imageUrl)}
                      alt={item.title}
                      loading="lazy"
                      className="max-h-full max-w-full object-contain group-hover:scale-105 transition-transform"
                    />
                    <span className="absolute bottom-2 right-2 px-2 py-0.5 rounded-full bg-black/75 text-white text-[10px] font-bold inline-flex items-center gap-1">
                      <PenTool className="w-2.5 h-2.5" />
                      {t('trace_now')}
                    </span>
                  </div>
                  <div className="p-2">
                    <div className="text-[11.5px] font-medium text-[var(--studio-text-main)] truncate">
                      {item.title}
                    </div>
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
