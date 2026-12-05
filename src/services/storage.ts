import JSZip from 'jszip';
import type { GalleryItem } from '../types/app';
import { canvasToDataUrl, srcToCanvas } from './imageProcessor';

const DB_NAME = 'ar_drawing_studio_db';
const DB_VERSION = 1;
const STORE_NAME = 'gallery_items';
const FALLBACK_KEY = 'ar_studio_gallery_fallback';

const PREF_KEYS = {
  LANG: 'ar_studio_lang',
  DARK_MODE: 'ar_studio_dark_mode',
  COINS: 'ar_studio_coins',
  ADS_REMOVED: 'ar_studio_ads_removed',
  AD_FREE_UNTIL: 'ar_studio_ad_free_until',
};

export interface StudioPrefs {
  lang: string;
  darkMode: boolean;
  coins: number;
  permanentAdsRemoved: boolean;
  adFreeUntilMs: number;
}

export function loadStudioPrefs(): StudioPrefs {
  try {
    return {
      lang: localStorage.getItem(PREF_KEYS.LANG) || 'en',
      darkMode: localStorage.getItem(PREF_KEYS.DARK_MODE) === '1',
      coins: Math.max(0, Number(localStorage.getItem(PREF_KEYS.COINS) || '0') || 0),
      permanentAdsRemoved: localStorage.getItem(PREF_KEYS.ADS_REMOVED) === '1',
      adFreeUntilMs: Math.max(0, Number(localStorage.getItem(PREF_KEYS.AD_FREE_UNTIL) || '0') || 0),
    };
  } catch {
    return { lang: 'en', darkMode: false, coins: 0, permanentAdsRemoved: false, adFreeUntilMs: 0 };
  }
}

export function saveStudioPrefs(partial: Partial<StudioPrefs>): void {
  try {
    if (partial.lang !== undefined) localStorage.setItem(PREF_KEYS.LANG, partial.lang);
    if (partial.darkMode !== undefined) localStorage.setItem(PREF_KEYS.DARK_MODE, partial.darkMode ? '1' : '0');
    if (partial.coins !== undefined) localStorage.setItem(PREF_KEYS.COINS, String(Math.max(0, partial.coins)));
    if (partial.permanentAdsRemoved !== undefined) {
      localStorage.setItem(PREF_KEYS.ADS_REMOVED, partial.permanentAdsRemoved ? '1' : '0');
    }
    if (partial.adFreeUntilMs !== undefined) {
      localStorage.setItem(PREF_KEYS.AD_FREE_UNTIL, String(Math.max(0, partial.adFreeUntilMs)));
    }
  } catch {
    // Ignore storage quota errors on restricted environments
  }
}

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB unavailable'));
      return;
    }
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, { keyPath: 'id' });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

export async function getAllGalleryItems(): Promise<GalleryItem[]> {
  try {
    const db = await openDb();
    return await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const store = tx.objectStore(STORE_NAME);
      const req = store.getAll();
      req.onsuccess = () => {
        const items = (req.result as GalleryItem[]) || [];
        items.sort((a, b) => b.createdAt - a.createdAt);
        resolve(items);
      };
      req.onerror = () => reject(req.error);
    });
  } catch {
    try {
      const raw = localStorage.getItem(FALLBACK_KEY);
      const list = raw ? (JSON.parse(raw) as GalleryItem[]) : [];
      return list.sort((a, b) => b.createdAt - a.createdAt);
    } catch {
      return [];
    }
  }
}

export async function putGalleryItem(item: GalleryItem): Promise<void> {
  try {
    const db = await openDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).put(item);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch {
    const existing = await getAllGalleryItems();
    const next = [item, ...existing.filter((x) => x.id !== item.id)];
    localStorage.setItem(FALLBACK_KEY, JSON.stringify(next));
  }
}

export async function deleteGalleryItems(ids: string[]): Promise<void> {
  if (ids.length === 0) return;
  try {
    const db = await openDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      for (const id of ids) store.delete(id);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch {
    const existing = await getAllGalleryItems();
    const idSet = new Set(ids);
    const next = existing.filter((x) => !idSet.has(x.id));
    localStorage.setItem(FALLBACK_KEY, JSON.stringify(next));
  }
}

export async function renameGalleryItem(id: string, newDisplayName: string): Promise<void> {
  const clean = newDisplayName.trim();
  if (!clean) return;
  const items = await getAllGalleryItems();
  const target = items.find((i) => i.id === id);
  if (!target) return;
  await putGalleryItem({ ...target, displayName: clean });
}

export async function saveCanvasToGallery(
  canvas: HTMLCanvasElement,
  prefix: string,
  existingCount: number
): Promise<GalleryItem> {
  const maxDim = Math.max(canvas.width, canvas.height, 1);
  let outCanvas = canvas;
  if (maxDim > 1080) {
    const scale = 1080 / maxDim;
    const scaled = document.createElement('canvas');
    scaled.width = Math.max(1, Math.round(canvas.width * scale));
    scaled.height = Math.max(1, Math.round(canvas.height * scale));
    scaled.getContext('2d')!.drawImage(canvas, 0, 0, scaled.width, scaled.height);
    outCanvas = scaled;
  }
  const ts = Date.now();
  const id = `art_${ts}_${Math.random().toString(36).slice(2, 7)}`;
  const item: GalleryItem = {
    id,
    filename: `${id}.png`,
    displayName: `${prefix} #${existingCount + 1}`,
    dataUrl: canvasToDataUrl(outCanvas),
    createdAt: ts,
  };
  await putGalleryItem(item);
  return item;
}

export function triggerDownload(url: string, filename: string): void {
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.style.display = 'none';
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
}

export async function exportGalleryItemsAsZip(items: GalleryItem[]): Promise<void> {
  if (items.length === 0) return;
  const zip = new JSZip();
  for (let i = 0; i < items.length; i++) {
    const item = items[i];
    const base64 = item.dataUrl.split(',')[1];
    if (!base64) continue;
    const safeName = (item.displayName || item.filename || `sketch_${i + 1}`)
      .replace(/[^a-zA-Z0-9_\- ]/g, '_')
      .trim();
    zip.file(`${safeName || `sketch_${i + 1}`}.png`, base64, { base64: true });
  }
  const blob = await zip.generateAsync({ type: 'blob' });
  const blobUrl = URL.createObjectURL(blob);
  triggerDownload(blobUrl, `ar_drawings_${Date.now()}.zip`);
  setTimeout(() => URL.revokeObjectURL(blobUrl), 5000);
}

export async function importFilesIntoGallery(
  files: FileList | File[],
  startingCount: number
): Promise<GalleryItem[]> {
  const created: GalleryItem[] = [];
  let idxCounter = startingCount;

  for (const file of Array.from(files)) {
    const low = file.name.toLowerCase();
    if (low.endsWith('.zip')) {
      const zip = await JSZip.loadAsync(file);
      const entries = Object.values(zip.files).filter(
        (entry) =>
          !entry.dir &&
          /\.(png|jpe?g|webp|bmp)$/i.test(entry.name)
      );
      for (const entry of entries) {
        const blob = await entry.async('blob');
        const objUrl = URL.createObjectURL(blob);
        try {
          const canvas = await srcToCanvas(objUrl, 1080);
          const baseName = entry.name.split('/').pop()?.replace(/\.[^.]+$/, '') || 'ZIP';
          const saved = await saveCanvasToGallery(canvas, baseName, idxCounter++);
          created.push(saved);
        } finally {
          URL.revokeObjectURL(objUrl);
        }
      }
    } else if (file.type.startsWith('image/') || /\.(png|jpe?g|webp|bmp)$/i.test(low)) {
      const objUrl = URL.createObjectURL(file);
      try {
        const canvas = await srcToCanvas(objUrl, 1080);
        const baseName = file.name.replace(/\.[^.]+$/, '') || 'Imported';
        const saved = await saveCanvasToGallery(canvas, baseName, idxCounter++);
        created.push(saved);
      } finally {
        URL.revokeObjectURL(objUrl);
      }
    }
  }
  return created;
}

export function formatRemainingTime(ms: number): string {
  const sec = Math.max(0, Math.floor(ms / 1000));
  const h = Math.floor(sec / 3600);
  const m = Math.floor((sec % 3600) / 60);
  const s = sec % 60;
  return h > 0
    ? `${h}h ${String(m).padStart(2, '0')}m`
    : `${String(m).padStart(2, '0')}m ${String(s).padStart(2, '0')}s`;
}
