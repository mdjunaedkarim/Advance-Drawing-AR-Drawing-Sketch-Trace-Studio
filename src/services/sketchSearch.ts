import { findLocalSamples, SAMPLES } from '../data/samples';
import type { BingCandidate, SketchResult } from '../types/app';

const charCache = new Map<string, SketchResult[]>();
const previewCache = new Map<string, string | null>();
const inflightPreviews = new Map<string, Promise<string | null>>();

export function cleanSearchQuery(character: string, series: string): string {
  const cleanChar = character.replace(/\([^)]*\)/g, '').trim();
  let cleanSeries = series.replace(/\([^)]*\)/g, '').trim();
  const slashIdx = cleanSeries.indexOf('/');
  if (slashIdx > 0) cleanSeries = cleanSeries.slice(0, slashIdx).trim();

  if (!cleanChar) return cleanSeries;
  const lowChar = cleanChar.toLowerCase();
  const lowSeries = cleanSeries.toLowerCase();
  if (lowChar.includes(lowSeries) || lowSeries.includes(lowChar)) {
    return cleanChar;
  }
  return cleanSeries ? `${cleanChar} ${cleanSeries}`.trim() : cleanChar;
}

export async function searchBingImages(query: string, limit = 24, bwOnly = true): Promise<BingCandidate[]> {
  try {
    const res = await fetch(
      `/api/bing-images?q=${encodeURIComponent(query)}&limit=${limit}&bw=${bwOnly ? '1' : '0'}`
    );
    if (!res.ok) return [];
    const data = (await res.json()) as { results?: BingCandidate[] };
    return Array.isArray(data.results) ? data.results : [];
  } catch {
    return [];
  }
}

export async function getFiveSketches(character: string, series: string): Promise<SketchResult[]> {
  const cacheKey = `${character}|${series}`.toLowerCase();
  const cached = charCache.get(cacheKey);
  if (cached && cached.length > 0) return cached;

  // 1. Check bundled local anime assets first
  const local = findLocalSamples(character);
  if (local.length > 0) {
    const out: SketchResult[] = local.slice(0, 5).map((item, idx) => ({
      title: `${item.character} • Sketch ${idx + 1}`,
      sourceUrl: item.assetUrl,
      localAssetUrl: item.assetUrl,
    }));
    charCache.set(cacheKey, out);
    return out;
  }

  // 2. Query Bing monochrome line-art search via proxy middleware
  const subject = cleanSearchQuery(character, series);
  const query = `${subject} black and white sketch drawing`;
  const candidates = await searchBingImages(query, 18, true);

  if (candidates.length > 0) {
    const picked: SketchResult[] = [];
    const seen = new Set<string>();
    for (const c of candidates) {
      if (picked.length >= 5) break;
      if (seen.has(c.imageUrl)) continue;
      seen.add(c.imageUrl);
      picked.push({
        title: c.title || `${character} • Sketch ${picked.length + 1}`,
        sourceUrl: c.sourceUrl || c.imageUrl,
        remoteImageUrl: c.imageUrl,
        remoteThumbUrl: c.thumbUrl,
      });
    }
    if (picked.length > 0) {
      charCache.set(cacheKey, picked);
      return picked;
    }
  }

  // 3. Offline / blocked graceful fallback: provide search fallback card referencing external Bing
  const fallbackSearchUrl = `https://www.bing.com/images/search?q=${encodeURIComponent(query)}&qft=+filterui:color2-bw+filterui:photo-linedrawing`;
  return [
    {
      title: `${character} — Web Search`,
      sourceUrl: fallbackSearchUrl,
      searchFallbackUrl: fallbackSearchUrl,
    },
  ];
}

// Concurrency-limited preview fetcher for Home/Category cards
let activeFetches = 0;
const waitQueue: (() => void)[] = [];

async function runWithSlot<T>(task: () => Promise<T>): Promise<T> {
  if (activeFetches >= 3) {
    await new Promise<void>((resolve) => waitQueue.push(resolve));
  }
  activeFetches++;
  try {
    return await task();
  } finally {
    activeFetches--;
    const next = waitQueue.shift();
    if (next) next();
  }
}

export function getHomeCardPreview(queryOrChar: string): Promise<string | null> {
  const q = queryOrChar.trim();
  const key = q.toLowerCase();

  // Fast local sample hit (e.g. Naruto, Sasuke, Sakura, Kakashi, Boruto, Sarada, etc.)
  const firstToken = key.split(/\s+/)[0] || '';
  const localMatch =
    findLocalSamples(q)[0] ||
    (firstToken.length >= 3 ? SAMPLES.find((s) => s.character.toLowerCase().includes(firstToken)) : undefined);
  if (localMatch) {
    return Promise.resolve(localMatch.assetUrl);
  }

  if (previewCache.has(key)) {
    return Promise.resolve(previewCache.get(key) ?? null);
  }

  const existing = inflightPreviews.get(key);
  if (existing) return existing;

  const p = runWithSlot(async () => {
    const results = await searchBingImages(q, 5, true);
    const thumb = results[0]?.thumbUrl || results[0]?.imageUrl || null;
    const proxied = thumb ? `/api/image-proxy?url=${encodeURIComponent(thumb)}` : null;
    previewCache.set(key, proxied);
    inflightPreviews.delete(key);
    return proxied;
  });

  inflightPreviews.set(key, p);
  return p;
}
