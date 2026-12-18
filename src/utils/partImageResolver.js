const CACHE_KEY = 'sparegrid_part_img_cache_v1';
const memoryCache = new Map();
const inflightRequests = new Map();

const LOCAL_PART_MAP = [
  { match: ['6205', 'skf 6205'], url: '/images/parts/skf-6205-2rs.png' },
  { match: ['e2e-x5me1', 'omron e2e'], url: '/images/parts/omron-e2e-x5me1.jpg' },
  { match: ['sy5120', 'smc sy'], url: '/images/parts/smc-sy5120.jpg' },
  { match: ['spb-1800', 'spb 1800', 'fenner'], url: '/images/parts/fenner-spb-1800.jpg' },
  { match: ['35×52×8', '35x52x8', 'nak tc'], url: '/images/parts/nak-tc-oil-seal.jpg' },
];

function hydrateCache() {
  if (memoryCache.size > 0) return;
  try {
    const raw = localStorage.getItem(CACHE_KEY);
    if (!raw) return;
    const parsed = JSON.parse(raw);
    Object.entries(parsed).forEach(([k, v]) => memoryCache.set(k, v));
  } catch {
    // Ignore storage read errors
  }
}

function saveCache(key, url) {
  memoryCache.set(key, url);
  try {
    const obj = Object.fromEntries(memoryCache.entries());
    localStorage.setItem(CACHE_KEY, JSON.stringify(obj));
  } catch {
    // Ignore storage quota errors
  }
}

export function findLocalPartImage(sku = '', name = '') {
  const haystack = `${sku} ${name}`.toLowerCase();
  const hit = LOCAL_PART_MAP.find((entry) =>
    entry.match.some((token) => haystack.includes(token))
  );
  return hit ? hit.url : null;
}

async function searchWikimediaCommons(query) {
  const url = `https://commons.wikimedia.org/w/api.php?action=query&generator=search&gsrnamespace=6&gsrsearch=${encodeURIComponent(
    query
  )}&gsrlimit=6&prop=imageinfo&iiprop=url|mime&iiurlwidth=320&format=json&origin=*`;

  const res = await fetch(url);
  if (!res.ok) return null;
  const data = await res.json();
  const pages = Object.values(data?.query?.pages || {});
  for (const page of pages) {
    const info = page?.imageinfo?.[0];
    if (!info) continue;
    if (
      info.mime === 'image/jpeg' ||
      info.mime === 'image/png' ||
      info.mime === 'image/webp'
    ) {
      return info.thumburl || info.url;
    }
  }
  return null;
}

async function searchWikipediaImage(query) {
  const url = `https://en.wikipedia.org/w/api.php?action=query&generator=search&gsrsearch=${encodeURIComponent(
    query
  )}&gsrlimit=4&prop=pageimages&pithumbsize=320&format=json&origin=*`;

  const res = await fetch(url);
  if (!res.ok) return null;
  const data = await res.json();
  const pages = Object.values(data?.query?.pages || {});
  const hit = pages.find((p) => p?.thumbnail?.source);
  return hit ? hit.thumbnail.source : null;
}

function buildSearchQueries({ sku, name, category }) {
  const cleanName = (name || '')
    .replace(/×\s*\d+/g, '')
    .replace(/\(.*?\)/g, '')
    .trim();
  const candidates = [
    sku && cleanName ? `${sku} ${cleanName}` : '',
    cleanName,
    sku,
    category,
  ]
    .map((s) => (s || '').trim())
    .filter((s) => s.length >= 2);

  return [...new Set(candidates)];
}

/** Resolves a part image locally first, then searches the web using the part's text. */
export async function resolvePartImage({ sku = '', name = '', category = '' }) {
  const local = findLocalPartImage(sku, name);
  if (local) return local;

  hydrateCache();
  const cacheKey = `${sku}|${name}|${category}`.toLowerCase();
  if (memoryCache.has(cacheKey)) {
    return memoryCache.get(cacheKey);
  }

  if (inflightRequests.has(cacheKey)) {
    return inflightRequests.get(cacheKey);
  }

  const promise = (async () => {
    const queries = buildSearchQueries({ sku, name, category });
    for (const q of queries) {
      try {
        const commonsUrl = await searchWikimediaCommons(q);
        if (commonsUrl) {
          saveCache(cacheKey, commonsUrl);
          return commonsUrl;
        }
        const wikiUrl = await searchWikipediaImage(q);
        if (wikiUrl) {
          saveCache(cacheKey, wikiUrl);
          return wikiUrl;
        }
      } catch {
        // Continue to next fallback query
      }
    }
    return null;
  })().finally(() => {
    inflightRequests.delete(cacheKey);
  });

  inflightRequests.set(cacheKey, promise);
  return promise;
}
