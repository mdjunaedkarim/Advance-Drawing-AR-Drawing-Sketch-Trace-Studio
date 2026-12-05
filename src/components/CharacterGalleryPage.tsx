import React, { useEffect, useState } from 'react';
import { ArrowLeft, ExternalLink, Globe, Loader2, PenTool } from 'lucide-react';
import { resolveLoadableUrl } from '../services/imageProcessor';
import { cleanSearchQuery, getFiveSketches } from '../services/sketchSearch';
import type { SketchResult } from '../types/app';

interface CharacterGalleryPageProps {
  character: string;
  series: string;
  t: (key: string) => string;
  onBack: () => void;
  onPickSketchUrl: (url: string) => void;
  onOpenBingBrowser: (query: string) => void;
}

export const CharacterGalleryPage: React.FC<CharacterGalleryPageProps> = ({
  character,
  series,
  t,
  onBack,
  onPickSketchUrl,
  onOpenBingBrowser,
}) => {
  const [loading, setLoading] = useState(true);
  const [sketches, setSketches] = useState<SketchResult[]>([]);

  useEffect(() => {
    let active = true;
    setLoading(true);
    getFiveSketches(character, series).then((res) => {
      if (active) {
        setSketches(res);
        setLoading(false);
      }
    });
    return () => {
      active = false;
    };
  }, [character, series]);

  const query = `${cleanSearchQuery(character, series)} black and white sketch drawing`.trim();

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
                {character}
              </h1>
              <p className="text-[11.5px] text-[var(--studio-text-sub)] truncate">{series}</p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => onOpenBingBrowser(query)}
            className="h-9 px-3 rounded-xl bg-gradient-to-r from-[#0EA5E9] to-[#2563EB] text-white text-[12px] font-display font-semibold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Globe className="w-3.5 h-3.5" />
            <span>{t('web_btn')}</span>
          </button>
        </div>
      </header>

      <div className="flex-1 overflow-y-auto px-4 py-4">
        <div className="max-w-3xl mx-auto space-y-4 pb-8">
          {loading ? (
            <div className="rounded-[24px] bg-[var(--studio-surface)] border border-[var(--studio-stroke)] p-10 text-center space-y-3">
              <Loader2 className="w-8 h-8 mx-auto text-[#7C3AED] animate-spin" />
              <p className="text-[13.5px] text-[var(--studio-text-sub)]">
                {t('searching_sketches').replace('{q}', character)}
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              {sketches.map((sk, i) => {
                if (sk.searchFallbackUrl) {
                  return (
                    <div
                      key={`fb-${i}`}
                      className="sm:col-span-2 rounded-[24px] bg-[var(--studio-surface)] border border-[var(--studio-stroke)] p-6 text-center space-y-3"
                    >
                      <p className="text-[13.5px] text-[var(--studio-text-sub)]">{t('bing_open_hint')}</p>
                      <div className="flex flex-wrap items-center justify-center gap-2.5">
                        <button
                          type="button"
                          onClick={() => onOpenBingBrowser(query)}
                          className="h-11 px-4 rounded-xl bg-gradient-to-r from-[#7C3AED] to-[#4F46E5] text-white font-display font-bold text-[13px] inline-flex items-center gap-2 cursor-pointer"
                        >
                          <Globe className="w-4 h-4" />
                          <span>{t('search_online_btn')}</span>
                        </button>
                        <a
                          href={sk.searchFallbackUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="h-11 px-4 rounded-xl bg-[var(--studio-surface-alt)] border border-[var(--studio-stroke)] text-[var(--studio-text-main)] font-display font-semibold text-[13px] inline-flex items-center gap-2"
                        >
                          <span>{t('open_external_bing')}</span>
                          <ExternalLink className="w-4 h-4" />
                        </a>
                      </div>
                    </div>
                  );
                }

                const previewSrc = sk.localAssetUrl || resolveLoadableUrl(sk.remoteThumbUrl || sk.remoteImageUrl || '');
                const fullSrc = sk.localAssetUrl || sk.remoteImageUrl || sk.remoteThumbUrl || '';

                return (
                  <div
                    key={`${sk.title}-${i}`}
                    className="rounded-[22px] bg-[var(--studio-surface)] border border-[var(--studio-stroke)] overflow-hidden shadow-xs hover:shadow-md transition-all"
                  >
                    <div
                      className="h-56 bg-white flex items-center justify-center p-3 cursor-pointer"
                      onClick={() => onPickSketchUrl(fullSrc)}
                    >
                      <img
                        src={previewSrc}
                        alt={sk.title}
                        className="max-h-full max-w-full object-contain"
                      />
                    </div>
                    <div className="p-3 flex items-center justify-between gap-2 border-t border-[var(--studio-stroke)]">
                      <span className="font-display font-semibold text-[13px] text-[var(--studio-text-main)] truncate">
                        {sk.title}
                      </span>
                      <button
                        type="button"
                        onClick={() => onPickSketchUrl(fullSrc)}
                        className="h-9 px-3.5 rounded-xl bg-gradient-to-r from-[#7C3AED] to-[#4F46E5] text-white font-display font-bold text-[12px] inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        <PenTool className="w-3.5 h-3.5" />
                        <span>{t('trace_now')}</span>
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          <button
            type="button"
            onClick={() => onOpenBingBrowser(query)}
            className="w-full min-h-[48px] rounded-2xl bg-[var(--studio-surface)] border border-[var(--studio-stroke)] text-[#0EA5E9] font-display font-bold text-[13.5px] inline-flex items-center justify-center gap-2 hover:border-[#0EA5E9] transition-colors cursor-pointer"
          >
            <Globe className="w-4 h-4" />
            <span>{t('search_online_btn')}</span>
          </button>
        </div>
      </div>
    </div>
  );
};
