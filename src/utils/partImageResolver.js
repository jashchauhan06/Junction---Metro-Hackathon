const CACHE_KEY = 'sparegrid_part_img_cache_v2';
const LEGACY_CACHE_KEY = 'sparegrid_part_img_cache_v1';
const memoryCache = new Map();
const inflightRequests = new Map();

const LOCAL_PART_MAP = [
  { match: ['6205', 'skf 6205'], url: '/images/parts/skf-6205-2rs.png' },
  { match: ['e2e-x5me1', 'omron e2e'], url: '/images/parts/omron-e2e-x5me1.jpg' },
  { match: ['sy5120', 'smc sy'], url: '/images/parts/smc-sy5120.jpg' },
  { match: ['spb-1800', 'spb 1800', 'spb-1700', 'spb 1700', 'fenner'], url: '/images/parts/fenner-spb-1800.jpg' },
  { match: ['35×52×8', '35x52x8', 'nak tc'], url: '/images/parts/nak-tc-oil-seal.jpg' },
];

const CATEGORY_QUERY_MAP = {
  bearings: 'deep groove ball bearing',
  sensors: 'inductive proximity sensor',
  valves: 'pneumatic solenoid valve',
  belts: 'industrial v-belt pulley',
  seals: 'rotary shaft oil seal',
  fasteners: 'hex bolt nut fastener',
  motors: 'electric induction motor',
  hydraulics: 'hydraulic gear pump',
};

const CATEGORY_IMAGE_MAP = {
  bearings: '/images/parts/skf-6205-2rs.png',
  sensors: '/images/parts/omron-e2e-x5me1.jpg',
  valves: '/images/parts/smc-sy5120.jpg',
  belts: '/images/parts/fenner-spb-1800.jpg',
  seals: '/images/parts/nak-tc-oil-seal.jpg',
};

const BLOCKED_IMAGE_WORDS = [
  'sandwich',
  'burger',
  'bacon',
  'bread',
  'food',
  'wooden',
  'fence',
  'pasture',
  'meadow',
  'farm',
  'landscape',
  'building',
  'church',
  'portrait',
  'person',
  'flag',
  'coat_of_arms',
];

function hydrateCache() {
  if (memoryCache.size > 0) return;
  try {
    localStorage.removeItem(LEGACY_CACHE_KEY);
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

export function findLocalPartImage(sku = '', name = '', category = '') {
  const haystack = `${sku} ${name}`.toLowerCase();
  const hit = LOCAL_PART_MAP.find((entry) =>
    entry.match.some((token) => haystack.includes(token))
  );
  if (hit) return hit.url;

  const catKey = (category || '').trim().toLowerCase();
  if (catKey && CATEGORY_IMAGE_MAP[catKey]) {
    return CATEGORY_IMAGE_MAP[catKey];
  }

  // Infer category from SpareGrid SKU prefixes (e.g. SG-BLT-101, SG-BRG-..., SG-SNS-...)
  if (/\bsg-blt-/i.test(sku) || /\bv-?belt\b/i.test(haystack)) return CATEGORY_IMAGE_MAP.belts;
  if (/\bsg-brg-/i.test(sku) || /\bbearing\b/i.test(haystack)) return CATEGORY_IMAGE_MAP.bearings;
  if (/\bsg-sns-/i.test(sku) || /\bsensor\b/i.test(haystack)) return CATEGORY_IMAGE_MAP.sensors;
  if (/\bsg-vlv-/i.test(sku) || /\bvalve\b/i.test(haystack)) return CATEGORY_IMAGE_MAP.valves;
  if (/\bsg-sel-/i.test(sku) || /\boil seal\b/i.test(haystack)) return CATEGORY_IMAGE_MAP.seals;

  return null;
}

function isCleanIndustrialResult(title = '', url = '') {
  const lower = `${title} ${url}`.toLowerCase();
  return !BLOCKED_IMAGE_WORDS.some((word) => lower.includes(word));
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
    const isSupportedMime =
      info.mime === 'image/jpeg' ||
      info.mime === 'image/png' ||
      info.mime === 'image/webp';
    const candidateUrl = info.thumburl || info.url;
    if (isSupportedMime && isCleanIndustrialResult(page.title, candidateUrl)) {
      return candidateUrl;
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
  const hit = pages.find(
    (p) => p?.thumbnail?.source && isCleanIndustrialResult(p.title, p.thumbnail.source)
  );
  return hit ? hit.thumbnail.source : null;
}

function isDescriptiveName(text) {
  const stripped = text.replace(/[\d\-_/.×]+/g, ' ').trim();
  // Require at least one meaningful word >= 4 letters (avoids short codes like "A-42" or "BLT")
  return stripped.split(/\s+/).some((w) => w.length >= 4);
}

function buildSearchQueries({ sku, name, category }) {
  const cleanName = (name || '')
    .replace(/×\s*\d+/g, '')
    .replace(/\(.*?\)/g, '')
    .trim();
  const catTerm = CATEGORY_QUERY_MAP[(category || '').trim().toLowerCase()] || category || '';

  const candidates = [];
  if (isDescriptiveName(cleanName)) {
    candidates.push(catTerm ? `${cleanName} ${catTerm}` : cleanName);
    candidates.push(cleanName);
  }
  if (catTerm) {
    candidates.push(catTerm);
  }
  // Only fall back to SKU if it isn't an internal code like SG-BLT-101 and we have no name/category
  if (candidates.length === 0 && sku && !/^sg-[a-z]{2,4}-\d+/i.test(sku) && isDescriptiveName(sku)) {
    candidates.push(`${sku} industrial part`);
  }

  return [...new Set(candidates.map((s) => s.trim()).filter((s) => s.length >= 3))];
}

/** Resolves a part image locally first, then searches the web using descriptive industrial text. */
export async function resolvePartImage({ sku = '', name = '', category = '' }) {
  const local = findLocalPartImage(sku, name, category);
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
