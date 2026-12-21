import { getCacheBytes } from "#lib/cacheSize.ts";

const ART_FILES = ["icon.webp", "hero.webp", "cover.webp"];
export const HOME_ART_FILES = ["cover.webp"];
const CONCURRENCY = 6;
const MISSING_STORAGE_KEY = "obsidian:missing-art";
const MISSING_TTL_MS = 7 * 24 * 60 * 60 * 1000;

function loadMissingUrls(): Set<string> {
  if (typeof window === "undefined") return new Set();
  try {
    const raw = localStorage.getItem(MISSING_STORAGE_KEY);
    if (!raw) return new Set();
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) return new Set(parsed);
    if (
      parsed &&
      typeof parsed === "object" &&
      Array.isArray(parsed.urls) &&
      typeof parsed.ts === "number" &&
      Date.now() - parsed.ts < MISSING_TTL_MS
    ) {
      return new Set(parsed.urls);
    }
    return new Set();
  } catch {
    return new Set();
  }
}

const missingArtUrls = loadMissingUrls();

function markMissingUrl(url: string) {
  missingArtUrls.add(url);
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(
      MISSING_STORAGE_KEY,
      JSON.stringify({ ts: Date.now(), urls: [...missingArtUrls] }),
    );
  } catch {}
}

const getArtUrls = (ids: string[], files = ART_FILES) => [
  ...new Set(
    ids
      .filter(Boolean)
      .flatMap((id) => files.map((file) => `/cdn/assets/assets/${id}/${file}`)),
  ),
];

async function cacheUrls(
  cache: Cache,
  urls: string[],
  onDownloadStart: (() => void) | null = null,
) {
  let index = 0;
  let started = false;

  async function worker() {
    while (index < urls.length) {
      const url = urls[index++];
      if (missingArtUrls.has(url)) continue;
      try {
        const existing = await caches.match(url, { ignoreVary: true });
        if (existing) {
          await cache.put(url, existing.clone());
          continue;
        }
        if (!started) {
          started = true;
          onDownloadStart?.();
        }
        const res = await fetch(url);
        if (res.status === 200) {
          await cache.put(url, res);
        } else if (res.status === 404 || res.status === 410) {
          markMissingUrl(url);
        }
      } catch (err) {
        console.warn("artCache failed:", url, err);
      }
    }
  }

  await Promise.all(
    Array.from({ length: Math.min(CONCURRENCY, urls.length) }, worker),
  );
}

export async function syncArtCache(
  cacheName: string,
  ids: string[],
  files = ART_FILES,
  onDownloadStart: (() => void) | null = null,
) {
  if (
    typeof window === "undefined" ||
    !("caches" in window) ||
    !navigator.onLine
  ) {
    return;
  }

  const targetUrls = getArtUrls(ids, files);
  const targetSet = new Set(targetUrls);
  const cache = await caches.open(cacheName);
  const keys = await cache.keys();

  const existingSet = new Set<string>();
  await Promise.all(
    keys.map((req) => {
      const pathname = new URL(req.url).pathname;
      if (!targetSet.has(pathname)) {
        return cache.delete(req);
      }
      existingSet.add(pathname);
    }),
  );

  const missing = targetUrls.filter(
    (url) => !existingSet.has(url) && !missingArtUrls.has(url),
  );
  if (missing.length > 0) {
    await cacheUrls(cache, missing, onDownloadStart);
  }
}

export async function cacheItemArt(id: string, cacheName = "library-assets") {
  if (
    typeof window === "undefined" ||
    !("caches" in window) ||
    !navigator.onLine
  ) {
    return;
  }

  const cache = await caches.open(cacheName);
  await cacheUrls(cache, getArtUrls([id]));
}

export async function uncacheItemArt(id: string, cacheName = "library-assets") {
  if (typeof window === "undefined" || !("caches" in window)) return;

  const cache = await caches.open(cacheName);
  await Promise.all(getArtUrls([id]).map((url) => cache.delete(url)));
}

export async function checkArtCacheReady(
  groups: { cacheName: string; ids: string[]; files?: string[] }[],
) {
  if (typeof window === "undefined" || !("caches" in window)) {
    return { ready: false, cached: 0, total: 0, bytes: 0 };
  }

  let cached = 0;
  let total = 0;
  let bytes = 0;

  for (const { cacheName, ids, files } of groups) {
    const urls = getArtUrls(ids, files).filter(
      (url) => !missingArtUrls.has(url),
    );
    total += urls.length;
    if (!(await caches.has(cacheName))) continue;

    const cache = await caches.open(cacheName);
    const requests = await cache.keys();
    bytes += await getCacheBytes(cache, requests);

    if (urls.length === 0) continue;
    const existing = new Set(requests.map((req) => new URL(req.url).pathname));

    for (const url of urls) {
      if (existing.has(url)) cached += 1;
    }
  }

  return {
    ready: cached === total,
    cached,
    total,
    bytes,
  };
}
