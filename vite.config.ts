import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

interface RawCandidate {
  imageUrl: string;
  thumbUrl: string;
  title: string;
  sourceUrl: string;
  score: number;
}

const BAD_DOMAINS = [
  'shutterstock', 'istockphoto', 'gettyimages', 'alamy', 'dreamstime',
  '123rf', 'depositphotos', 'vecteezy', 'freepik', 'stock.adobe', 'adobe.com'
];

const BAD_WORDS = [
  'watermark', 'shutterstock', 'istock', 'getty', 'alamy',
  'dreamstime', '123rf', 'depositphotos', 'stock photo', 'royalty free',
  'woman', 'man', 'girl', 'boy', 'person', 'people', 'holding', 'hands',
  'model', 'portrait', 'room', 'living room', 'interior', 'mockup',
  'frame', 'framed', 'wall', 'desk', 'plant', 'vase', 'table', 'home',
  'scenoura', 'advertisement', 'logo'
];

const SKETCH_WORDS = [
  'sketch', 'drawing', 'line art', 'lineart', 'outline', 'coloring',
  'colouring', 'pencil', 'ink', 'monochrome', 'black and white', 'bw',
  'stencil', 'tracing', 'clipart', 'silhouette', 'doodle', 'illustration',
  'manga', 'anime'
];

const COLOR_PHOTO_WORDS = [
  'wallpaper', 'cosplay', 'figure', 'action figure', 'plush',
  'toy', 'screenshot', 'episode', 'poster', '4k', 'hd wallpaper',
  'color', 'colorful', 'colourful', 'painting', 'photo', 'photography',
  'real', 'realistic', 'canvas print', 'wall art'
];

function decodeHtmlEntities(input: string): string {
  return input
    .replace(/&quot;/g, '"')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&#39;/g, "'")
    .replace(/&apos;/g, "'");
}

function unescapeJsonUrl(raw: string): string {
  return raw
    .replace(/\\u0026/gi, '&')
    .replace(/\\u003d/gi, '=')
    .replace(/\\u002f/gi, '/')
    .replace(/\\\//g, '/')
    .trim();
}

function isBlockedHost(hostname: string): boolean {
  const h = hostname.toLowerCase();
  if (
    h === 'localhost' ||
    h === '127.0.0.1' ||
    h === '::1' ||
    h === '0.0.0.0' ||
    h.endsWith('.local') ||
    h.startsWith('10.') ||
    h.startsWith('192.168.') ||
    h.startsWith('169.254.')
  ) {
    return true;
  }
  const m = h.match(/^172\.(\d+)\./);
  if (m) {
    const second = Number(m[1]);
    if (second >= 16 && second <= 31) return true;
  }
  return false;
}

function scoreCandidate(title: string, imageUrl: string, queryWords: string[], index: number): number {
  const lowUrl = imageUrl.toLowerCase();
  const lowTitle = title.toLowerCase();
  const combined = `${lowTitle} ${lowUrl}`;

  if (BAD_DOMAINS.some((d) => lowUrl.includes(d))) return -9999;
  if (BAD_WORDS.some((w) => combined.includes(w))) return -9999;

  let score = Math.max(0, 60 - index * 2);
  let subjectHits = 0;
  for (const w of queryWords) {
    if (w.length >= 2 && combined.includes(w)) subjectHits++;
  }
  score += subjectHits * 42;
  if (queryWords.length > 0 && subjectHits === 0) score -= 50;

  let sketchHits = 0;
  for (const sw of SKETCH_WORDS) {
    if (combined.includes(sw)) sketchHits++;
  }
  score += Math.min(sketchHits, 3) * 18;

  for (const cw of COLOR_PHOTO_WORDS) {
    if (combined.includes(cw)) score -= 34;
  }

  if (lowUrl.includes('pinterest')) score += 6;
  if (lowUrl.includes('.png') || lowUrl.includes('.jpg') || lowUrl.includes('.jpeg')) score += 8;
  return score;
}

function parseBingHtml(html: string, query: string): RawCandidate[] {
  const queryWords = query
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter((w) => w.length >= 2 && !['black', 'white', 'sketch', 'drawing', 'line', 'art'].includes(w));

  const seen = new Set<string>();
  const out: RawCandidate[] = [];

  const mAttrRegex = /m="([^"]+)"/g;
  let match: RegExpExecArray | null;
  let idx = 0;
  while ((match = mAttrRegex.exec(html)) !== null) {
    const decoded = decodeHtmlEntities(match[1]);
    if (!decoded.includes('murl')) continue;
    try {
      const obj = JSON.parse(decoded) as Record<string, unknown>;
      const murl = typeof obj.murl === 'string' ? obj.murl : '';
      if (!murl.startsWith('http') || seen.has(murl)) continue;
      seen.add(murl);
      const turl = typeof obj.turl === 'string' && obj.turl.startsWith('http') ? obj.turl : murl;
      const title = typeof obj.t === 'string' ? obj.t : query;
      const purl = typeof obj.purl === 'string' ? obj.purl : murl;
      const score = scoreCandidate(title, murl, queryWords, idx++);
      if (score <= -500) continue;
      out.push({ imageUrl: murl, thumbUrl: turl, title, sourceUrl: purl, score });
    } catch {
      // Fallback regex inside malformed m attr
      const murlMatch = decoded.match(/"murl"\s*:\s*"([^"]+)"/);
      if (murlMatch) {
        const murl = unescapeJsonUrl(murlMatch[1]);
        if (murl.startsWith('http') && !seen.has(murl)) {
          seen.add(murl);
          const turlMatch = decoded.match(/"turl"\s*:\s*"([^"]+)"/);
          const tMatch = decoded.match(/"t"\s*:\s*"([^"]+)"/);
          const turl = turlMatch ? unescapeJsonUrl(turlMatch[1]) : murl;
          const title = tMatch ? tMatch[1] : query;
          const score = scoreCandidate(title, murl, queryWords, idx++);
          if (score > -500) {
            out.push({ imageUrl: murl, thumbUrl: turl, title, sourceUrl: murl, score });
          }
        }
      }
    }
  }

  out.sort((a, b) => b.score - a.score);
  return out;
}

function bingAndProxyPlugin(): Plugin {
  const registerMiddleware = (middlewares: any) => {
    middlewares.use('/api/bing-images', async (req: any, res: any) => {
      try {
        const urlObj = new URL(req.url || '/', 'http://localhost');
        const q = (urlObj.searchParams.get('q') || '').trim();
        const limit = Math.min(Math.max(Number(urlObj.searchParams.get('limit') || '24'), 1), 40);
        const bwOnly = urlObj.searchParams.get('bw') !== '0';
        if (!q) {
          res.statusCode = 400;
          res.setHeader('Content-Type', 'application/json');
          res.end(JSON.stringify({ error: 'Missing query q', results: [] }));
          return;
        }
        const qft = bwOnly ? '&qft=+filterui:color2-bw+filterui:photo-linedrawing' : '';
        const bingUrl = `https://www.bing.com/images/search?q=${encodeURIComponent(q)}${qft}&form=IRFLTR&first=1`;
        const upstream = await fetch(bingUrl, {
          headers: {
            'User-Agent':
              'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36',
            'Accept-Language': 'en-US,en;q=0.9',
            Accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
          },
          signal: AbortSignal.timeout(9000),
        });
        const html = await upstream.text();
        let results = parseBingHtml(html, q).slice(0, limit);
        if (results.length === 0 && bwOnly) {
          // Retry once without strict filterui so niche queries still yield sketch candidates
          const fallbackUrl = `https://www.bing.com/images/search?q=${encodeURIComponent(q + ' black and white line drawing')}&form=IRFLTR&first=1`;
          const fbRes = await fetch(fallbackUrl, {
            headers: {
              'User-Agent':
                'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36',
              'Accept-Language': 'en-US,en;q=0.9',
            },
            signal: AbortSignal.timeout(9000),
          });
          results = parseBingHtml(await fbRes.text(), q).slice(0, limit);
        }
        res.statusCode = 200;
        res.setHeader('Content-Type', 'application/json; charset=utf-8');
        res.end(JSON.stringify({ query: q, searchUrl: bingUrl, results }));
      } catch (err: any) {
        res.statusCode = 200;
        res.setHeader('Content-Type', 'application/json; charset=utf-8');
        res.end(JSON.stringify({ query: '', results: [], error: err?.message || 'Search unavailable' }));
      }
    });

    middlewares.use('/api/image-proxy', async (req: any, res: any) => {
      try {
        const reqUrl = new URL(req.url || '/', 'http://localhost');
        const target = reqUrl.searchParams.get('url') || '';
        let parsed: URL;
        try {
          parsed = new URL(target);
        } catch {
          res.statusCode = 400;
          res.end('Invalid URL');
          return;
        }
        if ((parsed.protocol !== 'http:' && parsed.protocol !== 'https:') || isBlockedHost(parsed.hostname)) {
          res.statusCode = 403;
          res.end('Forbidden URL');
          return;
        }
        const upstream = await fetch(parsed.toString(), {
          headers: {
            'User-Agent':
              'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36',
            Referer: 'https://www.bing.com/',
            Accept: 'image/avif,image/webp,image/png,image/jpeg,image/*;q=0.8',
          },
          signal: AbortSignal.timeout(12000),
        });
        if (!upstream.ok) {
          res.statusCode = upstream.status;
          res.end('Upstream fetch failed');
          return;
        }
        const contentType = upstream.headers.get('content-type') || 'image/png';
        if (!contentType.startsWith('image/') && !contentType.includes('octet-stream')) {
          res.statusCode = 415;
          res.end('Not an image');
          return;
        }
        const buf = Buffer.from(await upstream.arrayBuffer());
        if (buf.byteLength > 12 * 1024 * 1024) {
          res.statusCode = 413;
          res.end('Image too large');
          return;
        }
        res.statusCode = 200;
        res.setHeader('Content-Type', contentType);
        res.setHeader('Access-Control-Allow-Origin', '*');
        res.setHeader('Cache-Control', 'public, max-age=3600');
        res.end(buf);
      } catch (err: any) {
        res.statusCode = 502;
        res.end(err?.message || 'Proxy error');
      }
    });
  };

  return {
    name: 'bing-and-image-proxy',
    configureServer(server) {
      registerMiddleware(server.middlewares);
    },
    configurePreviewServer(server) {
      registerMiddleware(server.middlewares);
    },
  };
}

export default defineConfig({
  plugins: [react(), tailwindcss(), bingAndProxyPlugin()],
  server: {
    host: '0.0.0.0',
    port: 3000,
    strictPort: true,
  },
  preview: {
    host: '0.0.0.0',
    port: 3000,
  },
});
