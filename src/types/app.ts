export type Tab = 'HOME' | 'GALLERY' | 'STORE' | 'SETTINGS';

export type Flow =
  | 'SPLASH'
  | 'MAIN'
  | 'LANG'
  | 'PRIVACY'
  | 'TERMS'
  | 'ANIME_CHARS'
  | 'CHAR_GALLERY'
  | 'BROWSER'
  | 'EDITOR'
  | 'CAMERA'
  | 'LIGHTBOX'
  | 'CONGRATS';

export type GridMode = 'OFF' | 'GRID_3X3' | 'GRID_4X4' | 'CROSSHAIR';

export type TopicCat =
  | 'ANIME'
  | 'FRUITS'
  | 'CAR'
  | 'FOOD'
  | 'FLOWER'
  | 'SCENERY'
  | 'ANIMALS';

export interface LangInfo {
  code: string;
  englishName: string;
  nativeName: string;
}

export interface AnimeSeries {
  id: string;
  title: string;
  characters: string[];
  colorIdx: number;
}

export interface AnimeSearchResult {
  series: AnimeSeries;
  matchedChar: string | null;
}

export interface SampleItem {
  id: string;
  title: string;
  cat: TopicCat;
  assetUrl: string;
  character: string;
  series: string;
}

export interface TopicItem {
  title: string;
  query: string;
  cat: TopicCat;
}

export interface StorePack {
  id: string;
  coins: number;
  titleKey: string;
  fallbackTitle: string;
  fallbackPrice: string;
  isRemoveAds?: boolean;
}

export interface AdFreePass {
  id: string;
  labelKey: string;
  durationMs: number;
  coinCost: number;
}

export interface GalleryItem {
  id: string;
  filename: string;
  displayName: string;
  dataUrl: string;
  createdAt: number;
}

export interface BingCandidate {
  imageUrl: string;
  thumbUrl: string;
  title: string;
  sourceUrl: string;
  score: number;
}

export interface SketchResult {
  title: string;
  sourceUrl: string;
  localAssetUrl?: string;
  remoteImageUrl?: string;
  remoteThumbUrl?: string;
  searchFallbackUrl?: string;
}

export interface PrivacySection {
  title: string;
  body: string;
}
