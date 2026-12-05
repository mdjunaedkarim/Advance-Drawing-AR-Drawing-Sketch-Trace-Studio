import React, { useMemo, useState } from 'react';
import {
  Apple,
  Car,
  ChevronRight,
  Flower2,
  Globe,
  Layers,
  Mountain,
  PawPrint,
  Plus,
  Search,
  Shuffle,
  Sparkles,
  Tv,
  Utensils,
  Wand2,
  X,
} from 'lucide-react';
import { ANIME_SERIES, searchAnimeCatalog } from '../data/animeCatalog';
import {
  FLAGSHIP_LEAD_BY_SERIES,
  SERIES_GRADIENTS,
  itemsForCategory,
  randomMixedGrid,
  randomMixedSpotlight,
  searchTopics,
} from '../data/categoryCatalog';
import { SAMPLES } from '../data/samples';
import type { AnimeSeries, TopicCat, TopicItem } from '../types/app';
import { SketchThumbnail } from './SketchThumbnail';

interface HomeTabProps {
  t: (key: string) => string;
  onOpenSourcePopup: () => void;
  onOpenSeries: (series: AnimeSeries) => void;
  onSelectTopic: (topic: TopicItem) => void;
  onSelectCharacter: (character: string, series: string) => void;
  onOpenBingSearch: (query: string) => void;
}

const CAT_PILLS: { id: 'ALL' | TopicCat; key: string; Icon: React.FC<{ className?: string }> }[] = [
  { id: 'ALL', key: 'cat_all', Icon: Layers },
  { id: 'ANIME', key: 'cat_anime', Icon: Tv },
  { id: 'FRUITS', key: 'cat_fruits', Icon: Apple },
  { id: 'CAR', key: 'cat_car', Icon: Car },
  { id: 'FOOD', key: 'cat_food', Icon: Utensils },
  { id: 'FLOWER', key: 'cat_flower', Icon: Flower2 },
  { id: 'SCENERY', key: 'cat_scenery', Icon: Mountain },
  { id: 'ANIMALS', key: 'cat_animals', Icon: PawPrint },
];

export const HomeTab: React.FC<HomeTabProps> = ({
  t,
  onOpenSourcePopup,
  onOpenSeries,
  onSelectTopic,
  onSelectCharacter,
  onOpenBingSearch,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCat, setSelectedCat] = useState<'ALL' | TopicCat>('ALL');
  const [shuffleSeed, setShuffleSeed] = useState(1337);

  const trimmedQuery = searchQuery.trim();

  const animeHits = useMemo(() => {
    if (!trimmedQuery) return [];
    return searchAnimeCatalog(trimmedQuery);
  }, [trimmedQuery]);

  const topicHits = useMemo(() => {
    if (!trimmedQuery) return [];
    return searchTopics(trimmedQuery);
  }, [trimmedQuery]);

  const spotlightItems = useMemo(() => randomMixedSpotlight(shuffleSeed, 18), [shuffleSeed]);
  const discoverItems = useMemo(() => randomMixedGrid(shuffleSeed, 12), [shuffleSeed]);

  const catGradient = (cat: TopicCat): [string, string] => {
    switch (cat) {
      case 'ANIME':
        return ['#8B5CF6', '#6D28D9'];
      case 'FRUITS':
        return ['#F97316', '#EA580C'];
      case 'CAR':
        return ['#0EA5E9', '#2563EB'];
      case 'FOOD':
        return ['#F59E0B', '#D97706'];
      case 'FLOWER':
        return ['#EC4899', '#DB2777'];
      case 'SCENERY':
        return ['#10B981', '#059669'];
      case 'ANIMALS':
        return ['#6366F1', '#4F46E5'];
    }
  };

  const renderTopicGrid = (items: TopicItem[]) => (
    <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
      {items.map((item) => {
        const grad = catGradient(item.cat);
        return (
          <button
            key={`${item.cat}-${item.title}`}
            type="button"
            onClick={() => onSelectTopic(item)}
            className="group text-left rounded-[20px] bg-[var(--studio-surface)] border border-[var(--studio-stroke)] overflow-hidden shadow-sm hover:shadow-md hover:border-[#7C3AED]/50 transition-all cursor-pointer active:scale-[0.98]"
          >
            <div className="relative h-32 w-full bg-white">
              <SketchThumbnail queryOrChar={item.query} label={item.title} gradient={grad} />
              <div className="absolute top-2 right-2 px-2 py-0.5 rounded-full bg-black/70 text-white text-[10px] font-bold tracking-wide">
                {t('trace_now')}
              </div>
            </div>
            <div className="p-2.5">
              <div className="font-display font-semibold text-[13.5px] text-[var(--studio-text-main)] truncate">
                {item.title}
              </div>
            </div>
          </button>
        );
      })}
    </div>
  );

  const renderAnimeSeriesGrid = () => (
    <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
      {ANIME_SERIES.map((series) => {
        const grad = SERIES_GRADIENTS[series.colorIdx % SERIES_GRADIENTS.length];
        const leadChar = FLAGSHIP_LEAD_BY_SERIES[series.id] || series.characters[0];
        const countLabel = t('characters_count').replace('{n}', String(series.characters.length));
        return (
          <button
            key={series.id}
            type="button"
            onClick={() => onOpenSeries(series)}
            className="group text-left rounded-[20px] bg-[var(--studio-surface)] border border-[var(--studio-stroke)] overflow-hidden shadow-sm hover:shadow-md hover:border-[#7C3AED]/50 transition-all cursor-pointer active:scale-[0.98]"
          >
            <div className="relative h-28 w-full bg-white">
              <SketchThumbnail queryOrChar={leadChar} label={series.title} gradient={grad} />
              <div
                className="absolute bottom-2 left-2 px-2 py-0.5 rounded-full text-white text-[10px] font-bold shadow-xs"
                style={{ background: `linear-gradient(135deg, ${grad[0]}, ${grad[1]})` }}
              >
                {countLabel}
              </div>
            </div>
            <div className="p-2.5 flex items-center justify-between gap-1.5">
              <span className="font-display font-bold text-[13px] text-[var(--studio-text-main)] truncate">
                {series.title}
              </span>
              <ChevronRight className="w-4 h-4 text-[var(--studio-text-sub)] shrink-0" />
            </div>
          </button>
        );
      })}
    </div>
  );

  return (
    <div className="max-w-3xl mx-auto px-3.5 py-3.5 space-y-4 pb-8">
      {/* Search Command Center */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (trimmedQuery) {
            onOpenBingSearch(`${trimmedQuery} black and white sketch drawing`);
          }
        }}
        className="flex items-center gap-2 bg-[var(--studio-surface)] border border-[var(--studio-stroke)] rounded-2xl p-1.5 pl-3 shadow-xs focus-within:border-[#7C3AED]"
      >
        <Search className="w-4 h-4 text-[#7C3AED] shrink-0" />
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder={t('search_hint_all')}
          className="flex-1 min-w-0 bg-transparent text-[13.5px] text-[var(--studio-text-main)] placeholder:text-[var(--studio-text-sub)] outline-none py-1.5"
        />
        {trimmedQuery && (
          <button
            type="button"
            onClick={() => setSearchQuery('')}
            aria-label={t('cancel')}
            className="w-8 h-8 rounded-xl flex items-center justify-center text-[var(--studio-text-sub)] hover:bg-[var(--studio-surface-alt)] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        )}
        <button
          type="submit"
          className="h-9 px-3.5 rounded-xl bg-gradient-to-r from-[#7C3AED] to-[#4F46E5] text-white font-display font-semibold text-[12.5px] inline-flex items-center gap-1.5 shadow-sm whitespace-nowrap shrink-0 cursor-pointer active:scale-95 transition-transform"
        >
          <Globe className="w-3.5 h-3.5" />
          <span>{t('web_btn')}</span>
        </button>
      </form>

      {/* Search Results Mode */}
      {trimmedQuery ? (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-display font-bold text-[15px] text-[var(--studio-text-main)]">
              {t('search_results')} ({animeHits.length + topicHits.length})
            </h2>
            <button
              type="button"
              onClick={() => onOpenBingSearch(`${trimmedQuery} black and white sketch drawing`)}
              className="px-3 py-1.5 rounded-xl bg-[#0EA5E9] text-white text-[12px] font-semibold inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
            >
              <Globe className="w-3.5 h-3.5" />
              <span>{t('search_online_btn')}</span>
            </button>
          </div>

          {animeHits.length > 0 && (
            <div className="space-y-2">
              {animeHits.slice(0, 12).map((hit, idx) => {
                const grad = SERIES_GRADIENTS[hit.series.colorIdx % SERIES_GRADIENTS.length];
                const charLabel = hit.matchedChar || hit.series.title;
                const queryTarget = hit.matchedChar || FLAGSHIP_LEAD_BY_SERIES[hit.series.id] || hit.series.characters[0];
                return (
                  <button
                    key={`${hit.series.id}-${charLabel}-${idx}`}
                    type="button"
                    onClick={() =>
                      hit.matchedChar
                        ? onSelectCharacter(hit.matchedChar, hit.series.title)
                        : onOpenSeries(hit.series)
                    }
                    className="w-full p-2.5 rounded-2xl bg-[var(--studio-surface)] border border-[var(--studio-stroke)] flex items-center gap-3 text-left hover:border-[#7C3AED]/60 transition-colors cursor-pointer"
                  >
                    <div className="w-12 h-12 rounded-xl overflow-hidden shrink-0 border border-[var(--studio-stroke)]">
                      <SketchThumbnail queryOrChar={queryTarget} label={charLabel} gradient={grad} />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="font-display font-bold text-[14px] text-[var(--studio-text-main)] truncate">
                        {charLabel}
                      </div>
                      <div className="text-[11.5px] text-[var(--studio-text-sub)] truncate">
                        {hit.matchedChar ? hit.series.title : `${hit.series.characters.length} characters`}
                      </div>
                    </div>
                    <ChevronRight className="w-4 h-4 text-[var(--studio-text-sub)] shrink-0" />
                  </button>
                );
              })}
            </div>
          )}

          {topicHits.length > 0 && renderTopicGrid(topicHits.slice(0, 12))}

          {animeHits.length === 0 && topicHits.length === 0 && (
            <div className="p-6 rounded-2xl bg-[var(--studio-surface)] border border-[var(--studio-stroke)] text-center space-y-3">
              <p className="text-[13.5px] text-[var(--studio-text-sub)]">{t('char_empty')}</p>
              <button
                type="button"
                onClick={() => onOpenBingSearch(`${trimmedQuery} black and white sketch drawing`)}
                className="px-4 py-2.5 rounded-xl bg-gradient-to-r from-[#7C3AED] to-[#4F46E5] text-white font-display font-semibold text-[13px] inline-flex items-center gap-2 cursor-pointer"
              >
                <Globe className="w-4 h-4" />
                <span>{t('search_online_btn')}</span>
              </button>
            </div>
          )}
        </div>
      ) : (
        <>
          {/* Hero Action Card */}
          <div className="relative rounded-[24px] overflow-hidden bg-gradient-to-br from-[#7C3AED] via-[#5B46F6] to-[#4338CA] p-5 text-white shadow-[0_14px_32px_rgba(91,70,246,0.34)]">
            <div className="absolute -right-8 -top-8 w-40 h-40 rounded-full bg-white/10 blur-2xl pointer-events-none" />
            <div className="relative flex flex-wrap items-center justify-between gap-2 mb-3">
              <span className="px-2.5 py-1 rounded-full bg-white/15 border border-white/20 text-[10.5px] font-display font-bold tracking-wider uppercase inline-flex items-center gap-1 whitespace-nowrap">
                <Sparkles className="w-3 h-3" />
                {t('studio_badge')}
              </span>
              <span className="px-2.5 py-1 rounded-full bg-black/20 text-[11px] font-semibold tabular-nums whitespace-nowrap">
                {t('sketches_ready').replace('{n}', String(SAMPLES.length))}
              </span>
            </div>

            <h1 className="font-display font-bold text-[21px] leading-snug">
              {t('studio_hero_title')}
            </h1>
            <p className="text-white/85 text-[13px] mt-1 leading-relaxed max-w-md">
              {t('studio_hero_sub')}
            </p>

            <button
              type="button"
              onClick={onOpenSourcePopup}
              className="mt-4 w-full sm:w-auto min-h-[48px] px-5 py-2.5 rounded-2xl bg-white text-[#4F46E5] font-display font-bold text-[14.5px] inline-flex items-center justify-center gap-2 shadow-lg cursor-pointer active:scale-[0.98] transition-transform whitespace-nowrap"
            >
              <Plus className="w-4 h-4 stroke-[2.6]" />
              <span>{t('drawing_create')}</span>
            </button>
          </div>

          {/* 3-Step Workflow Strip */}
          <div className="grid grid-cols-3 gap-2">
            {[
              { step: t('pipeline_1'), sub: t('step_pick'), Icon: Layers, color: '#7C3AED' },
              { step: t('pipeline_2'), sub: t('step_edit'), Icon: Wand2, color: '#0EA5E9' },
              { step: t('pipeline_3'), sub: t('step_trace'), Icon: Sparkles, color: '#10B981' },
            ].map(({ step, sub, Icon, color }) => (
              <div
                key={step}
                className="rounded-2xl bg-[var(--studio-surface)] border border-[var(--studio-stroke)] px-2.5 py-2 flex items-center gap-2"
              >
                <span
                  className="w-7 h-7 rounded-lg flex items-center justify-center text-white shrink-0"
                  style={{ backgroundColor: color }}
                >
                  <Icon className="w-3.5 h-3.5" />
                </span>
                <div className="min-w-0">
                  <div className="font-display font-bold text-[11.5px] text-[var(--studio-text-main)] truncate">
                    {step}
                  </div>
                  <div className="text-[10px] text-[var(--studio-text-sub)] truncate">{sub}</div>
                </div>
              </div>
            ))}
          </div>

          {/* Category Chips */}
          <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-0.5">
            {CAT_PILLS.map(({ id, key, Icon }) => {
              const active = selectedCat === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => setSelectedCat(id)}
                  className={`h-10 px-3.5 rounded-full text-[12.5px] font-display font-semibold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-all cursor-pointer ${
                    active
                      ? 'bg-gradient-to-r from-[#7C3AED] to-[#4F46E5] text-white shadow-md'
                      : 'bg-[var(--studio-surface)] border border-[var(--studio-stroke)] text-[var(--studio-text-sub)] hover:text-[var(--studio-text-main)]'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{t(key)}</span>
                </button>
              );
            })}
          </div>

          {/* Active Category Content */}
          {selectedCat === 'ALL' && (
            <>
              {/* Spotlight Mixed Carousel */}
              <section className="space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <h2 className="font-display font-bold text-[16px] text-[var(--studio-text-main)] flex items-center gap-2">
                    <span className="w-2 h-2 rounded-full bg-[#7C3AED]" />
                    <span>{t('ready_sketches')}</span>
                  </h2>
                  <button
                    type="button"
                    onClick={() => setShuffleSeed((s) => s + 7919)}
                    aria-label="Shuffle"
                    className="h-8 px-2.5 rounded-xl bg-[var(--studio-surface)] border border-[var(--studio-stroke)] text-[11.5px] font-semibold text-[var(--studio-text-sub)] inline-flex items-center gap-1 hover:text-[#7C3AED] cursor-pointer"
                  >
                    <Shuffle className="w-3.5 h-3.5" />
                    <span>Mix</span>
                  </button>
                </div>

                <div className="flex gap-3 overflow-x-auto no-scrollbar pb-1">
                  {spotlightItems.map((item) => {
                    const grad = catGradient(item.cat);
                    return (
                      <button
                        key={`spot-${item.cat}-${item.title}`}
                        type="button"
                        onClick={() => onSelectTopic(item)}
                        className="group shrink-0 w-36 rounded-[20px] bg-[var(--studio-surface)] border border-[var(--studio-stroke)] overflow-hidden shadow-xs hover:shadow-md transition-all text-left cursor-pointer active:scale-[0.97]"
                      >
                        <div className="relative h-32 w-full bg-white">
                          <SketchThumbnail queryOrChar={item.query} label={item.title} gradient={grad} />
                          <div className="absolute bottom-2 right-2 px-2 py-0.5 rounded-full bg-black/75 text-white text-[10px] font-bold">
                            {t('trace_now')}
                          </div>
                        </div>
                        <div className="p-2">
                          <div className="font-display font-semibold text-[12.5px] text-[var(--studio-text-main)] truncate">
                            {item.title}
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </section>

              {/* Top 20 Anime Worlds */}
              <section className="space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <h2 className="font-display font-bold text-[16px] text-[var(--studio-text-main)] flex items-center gap-2">
                    <span className="w-2 h-2 rounded-full bg-[#EC4899]" />
                    <span>{t('anime_worlds')}</span>
                  </h2>
                  <span className="px-2 py-0.5 rounded-full bg-[#EC4899]/15 text-[#EC4899] text-[11px] font-bold tabular-nums">
                    {ANIME_SERIES.length}
                  </span>
                </div>
                {renderAnimeSeriesGrid()}
              </section>

              {/* Explore More Ideas */}
              <section className="space-y-2.5">
                <h2 className="font-display font-bold text-[16px] text-[var(--studio-text-main)] flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full bg-[#10B981]" />
                  <span>{t('explore_more_ideas')}</span>
                </h2>
                {renderTopicGrid(discoverItems)}
              </section>
            </>
          )}

          {selectedCat === 'ANIME' && (
            <section className="space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="font-display font-bold text-[16px] text-[var(--studio-text-main)]">
                  {t('anime_worlds')}
                </h2>
                <span className="px-2.5 py-0.5 rounded-full bg-[#7C3AED]/15 text-[#7C3AED] text-[11.5px] font-bold tabular-nums">
                  {ANIME_SERIES.length}
                </span>
              </div>
              {renderAnimeSeriesGrid()}
            </section>
          )}

          {selectedCat !== 'ALL' && selectedCat !== 'ANIME' && (
            <section className="space-y-3">
              {(() => {
                const items = itemsForCategory(selectedCat);
                const catKey =
                  selectedCat === 'FRUITS'
                    ? 'cat_fruits'
                    : selectedCat === 'CAR'
                      ? 'cat_car'
                      : selectedCat === 'FOOD'
                        ? 'cat_food'
                        : selectedCat === 'FLOWER'
                          ? 'cat_flower'
                          : selectedCat === 'SCENERY'
                            ? 'cat_scenery'
                            : 'cat_animals';
                return (
                  <>
                    <div className="flex items-center justify-between">
                      <h2 className="font-display font-bold text-[16px] text-[var(--studio-text-main)]">
                        {t(catKey)}
                      </h2>
                      <span className="px-2.5 py-0.5 rounded-full bg-[#0EA5E9]/15 text-[#0EA5E9] text-[11.5px] font-bold tabular-nums">
                        {items.length}
                      </span>
                    </div>
                    {renderTopicGrid(items)}
                    <button
                      type="button"
                      onClick={() => onOpenBingSearch(`${t(catKey)} black and white sketch drawing`)}
                      className="w-full min-h-[50px] rounded-2xl bg-gradient-to-r from-[#0EA5E9] to-[#2563EB] text-white font-display font-bold text-[14px] inline-flex items-center justify-center gap-2 shadow-md cursor-pointer active:scale-[0.98] transition-transform"
                    >
                      <Globe className="w-4 h-4" />
                      <span>{t('browse_more_cat')}</span>
                    </button>
                  </>
                );
              })()}
            </section>
          )}
        </>
      )}
    </div>
  );
};
