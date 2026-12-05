export function resolveLoadableUrl(src: string): string {
  if (
    src.startsWith('data:') ||
    src.startsWith('blob:') ||
    src.startsWith('/')
  ) {
    return src;
  }
  if (src.startsWith('http://') || src.startsWith('https://')) {
    return `/api/image-proxy?url=${encodeURIComponent(src)}`;
  }
  return src;
}

export function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Failed to load image'));
    img.src = resolveLoadableUrl(src);
  });
}

export function imageToCanvas(img: HTMLImageElement, maxDim = 1080): HTMLCanvasElement {
  const natW = img.naturalWidth || img.width || 1;
  const natH = img.naturalHeight || img.height || 1;
  const maxS = Math.max(natW, natH);
  const scale = maxS > maxDim ? maxDim / maxS : 1;
  const w = Math.max(1, Math.round(natW * scale));
  const h = Math.max(1, Math.round(natH * scale));
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d', { willReadFrequently: true })!;
  ctx.drawImage(img, 0, 0, w, h);
  return canvas;
}

export async function srcToCanvas(src: string, maxDim = 1080): Promise<HTMLCanvasElement> {
  const img = await loadImage(src);
  return imageToCanvas(img, maxDim);
}

export function cloneCanvas(src: HTMLCanvasElement): HTMLCanvasElement {
  const out = document.createElement('canvas');
  out.width = src.width;
  out.height = src.height;
  const ctx = out.getContext('2d', { willReadFrequently: true })!;
  ctx.drawImage(src, 0, 0);
  return out;
}

export function canvasToDataUrl(canvas: HTMLCanvasElement): string {
  return canvas.toDataURL('image/png');
}

function luma(r: number, g: number, b: number): number {
  return (r * 299 + g * 587 + b * 114) / 1000;
}

function chroma(r: number, g: number, b: number): number {
  return Math.max(r, g, b) - Math.min(r, g, b);
}

export function analyzeBorder(imgData: ImageData): {
  uniform: boolean;
  whiteBg: boolean;
  r: number;
  g: number;
  b: number;
} {
  const { width: w, height: h, data } = imgData;
  const stepX = Math.max(1, Math.floor(w / 18));
  const stepY = Math.max(1, Math.floor(h / 18));
  const samples: [number, number, number][] = [];

  const pushPx = (x: number, y: number) => {
    const idx = (y * w + x) * 4;
    if (data[idx + 3] > 200) {
      samples.push([data[idx], data[idx + 1], data[idx + 2]]);
    }
  };

  for (let x = 0; x < w; x += stepX) {
    pushPx(x, 0);
    pushPx(x, h - 1);
  }
  for (let y = 0; y < h; y += stepY) {
    pushPx(0, y);
    pushPx(w - 1, y);
  }

  if (samples.length === 0) return { uniform: false, whiteBg: false, r: 255, g: 255, b: 255 };

  let sr = 0;
  let sg = 0;
  let sb = 0;
  let whiteCnt = 0;
  for (const [r, g, b] of samples) {
    sr += r;
    sg += g;
    sb += b;
    if (luma(r, g, b) > 224 && chroma(r, g, b) < 35) whiteCnt++;
  }
  const ar = Math.round(sr / samples.length);
  const ag = Math.round(sg / samples.length);
  const ab = Math.round(sb / samples.length);

  let close = 0;
  for (const [r, g, b] of samples) {
    if (Math.abs(r - ar) + Math.abs(g - ag) + Math.abs(b - ab) < 42) close++;
  }
  const uniform = close >= samples.length * 0.72;
  const whiteBg = whiteCnt >= samples.length * 0.65;
  return { uniform, whiteBg, r: ar, g: ag, b: ab };
}

export function extractInkAndArt(src: HTMLCanvasElement): HTMLCanvasElement {
  const w = src.width;
  const h = src.height;
  const out = cloneCanvas(src);
  const ctx = out.getContext('2d', { willReadFrequently: true })!;
  const imgData = ctx.getImageData(0, 0, w, h);
  const d = imgData.data;

  const border = analyzeBorder(imgData);

  if (border.whiteBg) {
    for (let i = 0; i < d.length; i += 4) {
      const a = d[i + 3];
      if (a === 0) continue;
      const r = d[i];
      const g = d[i + 1];
      const b = d[i + 2];
      const lum = luma(r, g, b);
      const ch = chroma(r, g, b);
      if (ch < 38) {
        if (lum >= 242) {
          d[i + 3] = 0;
        } else if (lum >= 198) {
          const newA = Math.round(((242 - lum) / 44) * a);
          d[i + 3] = Math.max(0, Math.min(255, newA));
        }
      }
    }
    ctx.putImageData(imgData, 0, 0);
    return out;
  }

  // Uniform non-white border: remove border color + neutral near-white highlights
  if (border.uniform) {
    return removeColorPerceptual(out, [border.r, border.g, border.b], 36, true);
  }

  // Complex or gradient background: BFS flood-fill from image edges based on local gradient + similarity
  const visited = new Uint8Array(w * h);
  const queue = new Int32Array(w * h);
  let head = 0;
  let tail = 0;

  const br = border.r;
  const bg = border.g;
  const bb = border.b;

  const seed = (x: number, y: number) => {
    const pos = y * w + x;
    if (visited[pos]) return;
    const idx = pos * 4;
    if (d[idx + 3] < 20) {
      visited[pos] = 1;
      queue[tail++] = pos;
      return;
    }
    const r = d[idx];
    const g = d[idx + 1];
    const b = d[idx + 2];
    const dist = Math.abs(r - br) + Math.abs(g - bg) + Math.abs(b - bb);
    if (dist < 130 || (luma(r, g, b) > 225 && chroma(r, g, b) < 35)) {
      visited[pos] = 1;
      queue[tail++] = pos;
    }
  };

  for (let x = 0; x < w; x++) {
    seed(x, 0);
    seed(x, h - 1);
  }
  for (let y = 0; y < h; y++) {
    seed(0, y);
    seed(w - 1, y);
  }

  const dirs = [-1, 1, -w, w];
  while (head < tail) {
    const cur = queue[head++];
    const cIdx = cur * 4;
    const cr = d[cIdx];
    const cg = d[cIdx + 1];
    const cb = d[cIdx + 2];
    d[cIdx + 3] = 0;

    const cx = cur % w;
    const cy = Math.floor(cur / w);

    for (const dir of dirs) {
      if (dir === -1 && cx === 0) continue;
      if (dir === 1 && cx === w - 1) continue;
      if (dir === -w && cy === 0) continue;
      if (dir === w && cy === h - 1) continue;
      const nxt = cur + dir;
      if (visited[nxt]) continue;
      const nIdx = nxt * 4;
      const nr = d[nIdx];
      const ng = d[nIdx + 1];
      const nb = d[nIdx + 2];
      const stepDiff = Math.abs(nr - cr) + Math.abs(ng - cg) + Math.abs(nb - cb);
      const borderDiff = Math.abs(nr - br) + Math.abs(ng - bg) + Math.abs(nb - bb);
      if (stepDiff < 38 && borderDiff < 165) {
        visited[nxt] = 1;
        queue[tail++] = nxt;
      }
    }
  }

  ctx.putImageData(imgData, 0, 0);
  return out;
}

export function removeColorPerceptual(
  src: HTMLCanvasElement,
  targetRgb: [number, number, number],
  tolerance: number,
  alsoRemoveWhite = false
): HTMLCanvasElement {
  const out = cloneCanvas(src);
  const ctx = out.getContext('2d', { willReadFrequently: true })!;
  const imgData = ctx.getImageData(0, 0, out.width, out.height);
  const d = imgData.data;

  const [tr, tg, tb] = targetRgb;
  const thresh = Math.max(8, tolerance * 3.1);
  const threshSq = thresh * thresh;
  const featherSq = threshSq * 1.44;

  for (let i = 0; i < d.length; i += 4) {
    const a = d[i + 3];
    if (a === 0) continue;
    const r = d[i];
    const g = d[i + 1];
    const b = d[i + 2];

    const rMean = (r + tr) * 0.5;
    const dr = r - tr;
    const dg = g - tg;
    const db = b - tb;
    const distSq =
      (2 + rMean / 256) * dr * dr +
      4 * dg * dg +
      (2 + (255 - rMean) / 256) * db * db;

    if (distSq <= threshSq) {
      d[i + 3] = 0;
    } else if (distSq <= featherSq) {
      const ratio = (distSq - threshSq) / (featherSq - threshSq);
      d[i + 3] = Math.round(a * ratio);
    } else if (alsoRemoveWhite && luma(r, g, b) > 240 && chroma(r, g, b) < 28) {
      d[i + 3] = 0;
    }
  }

  ctx.putImageData(imgData, 0, 0);
  return out;
}

export function isLikelyBwDrawing(src: HTMLCanvasElement): boolean {
  const w = src.width;
  const h = src.height;
  const ctx = src.getContext('2d', { willReadFrequently: true })!;
  const d = ctx.getImageData(0, 0, w, h).data;
  let total = 0;
  let colorful = 0;
  let brightWhite = 0;
  let darkInk = 0;
  const stepX = Math.max(1, Math.floor(w / 96));
  const stepY = Math.max(1, Math.floor(h / 96));

  for (let y = 0; y < h; y += stepY) {
    for (let x = 0; x < w; x += stepX) {
      const idx = (y * w + x) * 4;
      if (d[idx + 3] < 40) continue;
      const r = d[idx];
      const g = d[idx + 1];
      const b = d[idx + 2];
      total++;
      const maxC = Math.max(r, g, b);
      const minC = Math.min(r, g, b);
      const lum = luma(r, g, b);
      if (maxC - minC > 34) colorful++;
      if (lum > 220) brightWhite++;
      else if (lum < 95) darkInk++;
    }
  }
  if (total < 100) return false;
  return colorful / total < 0.08 && brightWhite / total > 0.35 && darkInk / total > 0.02;
}

export function toCleanBwSketch(src: HTMLCanvasElement): HTMLCanvasElement {
  const w = src.width;
  const h = src.height;
  const ctx = src.getContext('2d', { willReadFrequently: true })!;
  const srcData = ctx.getImageData(0, 0, w, h).data;

  const gray = new Int32Array(w * h);
  for (let i = 0; i < w * h; i++) {
    const idx = i * 4;
    const a = srcData[idx + 3];
    if (a < 25) {
      gray[i] = 255;
    } else {
      const lum = Math.round((srcData[idx] * 299 + srcData[idx + 1] * 587 + srcData[idx + 2] * 114) / 1000);
      gray[i] = Math.round((lum * a + 255 * (255 - a)) / 255);
    }
  }

  // 2D Integral image for fast local adaptive threshold
  const w1 = w + 1;
  const integral = new Float64Array((w + 1) * (h + 1));
  for (let y = 0; y < h; y++) {
    let rowSum = 0;
    const rowOff = y * w;
    const iCur = (y + 1) * w1;
    const iPrev = y * w1;
    for (let x = 0; x < w; x++) {
      rowSum += gray[rowOff + x];
      integral[iCur + x + 1] = integral[iPrev + x + 1] + rowSum;
    }
  }

  const rad = Math.max(6, Math.min(18, Math.floor(Math.min(w, h) / 28)));
  const out = document.createElement('canvas');
  out.width = w;
  out.height = h;
  const outCtx = out.getContext('2d', { willReadFrequently: true })!;
  const outImg = outCtx.createImageData(w, h);
  const outData = outImg.data;

  let minX = w;
  let minY = h;
  let maxX = -1;
  let maxY = -1;

  for (let y = 0; y < h; y++) {
    const y0 = Math.max(0, y - rad);
    const y1 = Math.min(h - 1, y + rad);
    const rowTop = y0 * w1;
    const rowBot = (y1 + 1) * w1;
    for (let x = 0; x < w; x++) {
      const i = y * w + x;
      const lum = gray[i];
      const oIdx = i * 4;
      if (lum > 240) {
        outData[oIdx] = 255;
        outData[oIdx + 1] = 255;
        outData[oIdx + 2] = 255;
        outData[oIdx + 3] = 255;
        continue;
      }
      const x0 = Math.max(0, x - rad);
      const x1 = Math.min(w - 1, x + rad);
      const count = (x1 - x0 + 1) * (y1 - y0 + 1);
      const sum = integral[rowBot + x1 + 1] - integral[rowTop + x1 + 1] - integral[rowBot + x0] + integral[rowTop + x0];
      const localMean = sum / count;
      const isInk = lum < localMean - 7 || lum < 92;
      if (isInk) {
        const ink = Math.max(12, Math.min(85, Math.round(lum * 0.45)));
        outData[oIdx] = ink;
        outData[oIdx + 1] = ink;
        outData[oIdx + 2] = ink;
        outData[oIdx + 3] = 255;
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      } else {
        outData[oIdx] = 255;
        outData[oIdx + 1] = 255;
        outData[oIdx + 2] = 255;
        outData[oIdx + 3] = 255;
      }
    }
  }
  outCtx.putImageData(outImg, 0, 0);

  if (maxX > minX + 16 && maxY > minY + 16) {
    const pad = Math.max(8, Math.floor(Math.min(w, h) * 0.04));
    const cx = Math.max(0, minX - pad);
    const cy = Math.max(0, minY - pad);
    const cw = Math.min(w - cx, maxX - minX + 1 + pad * 2);
    const ch = Math.min(h - cy, maxY - minY + 1 + pad * 2);
    if (cw > 24 && ch > 24 && (cw < w * 0.94 || ch < h * 0.94)) {
      const cropped = document.createElement('canvas');
      cropped.width = cw;
      cropped.height = ch;
      cropped.getContext('2d')!.drawImage(out, cx, cy, cw, ch, 0, 0, cw, ch);
      return cropped;
    }
  }

  return out;
}

export function rotate90(src: HTMLCanvasElement): HTMLCanvasElement {
  const out = document.createElement('canvas');
  out.width = src.height;
  out.height = src.width;
  const ctx = out.getContext('2d')!;
  ctx.translate(out.width / 2, out.height / 2);
  ctx.rotate(Math.PI / 2);
  ctx.drawImage(src, -src.width / 2, -src.height / 2);
  return out;
}

export function flipHorizontal(src: HTMLCanvasElement): HTMLCanvasElement {
  const out = document.createElement('canvas');
  out.width = src.width;
  out.height = src.height;
  const ctx = out.getContext('2d')!;
  ctx.translate(out.width, 0);
  ctx.scale(-1, 1);
  ctx.drawImage(src, 0, 0);
  return out;
}

export function cropCanvas(
  src: HTMLCanvasElement,
  norm: { left: number; top: number; right: number; bottom: number }
): HTMLCanvasElement {
  const sx = Math.max(0, Math.min(src.width - 1, Math.round(norm.left * src.width)));
  const sy = Math.max(0, Math.min(src.height - 1, Math.round(norm.top * src.height)));
  const sw = Math.max(1, Math.min(src.width - sx, Math.round((norm.right - norm.left) * src.width)));
  const sh = Math.max(1, Math.min(src.height - sy, Math.round((norm.bottom - norm.top) * src.height)));
  const out = document.createElement('canvas');
  out.width = sw;
  out.height = sh;
  out.getContext('2d')!.drawImage(src, sx, sy, sw, sh, 0, 0, sw, sh);
  return out;
}

export function sampleCanvasRgbAt(
  canvas: HTMLCanvasElement,
  normX: number,
  normY: number
): [number, number, number] | null {
  const x = Math.max(0, Math.min(canvas.width - 1, Math.floor(normX * canvas.width)));
  const y = Math.max(0, Math.min(canvas.height - 1, Math.floor(normY * canvas.height)));
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) return null;
  const d = ctx.getImageData(x, y, 1, 1).data;
  if (d[3] === 0) return null;
  return [d[0], d[1], d[2]];
}
