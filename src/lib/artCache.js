const ART_FILES = ["icon.webp", "hero.webp", "cover.webp"];
const CONCURRENCY = 6;
const MISSING_STORAGE_KEY = "obsidian:missing-art";

function loadMissingUrls() {
  if (typeof sessionStorage === "undefined") return new Set();
  try {
    const raw = sessionStorage.getItem(MISSING_STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return new Set(Array.isArray(parsed) ? parsed : []);
  } catch {
    return new Set();
  }
}

const missingArtUrls = loadMissingUrls();

function markMissingUrl(url) {
  missingArtUrls.add(url);
  if (typeof sessionStorage === "undefined") return;
  try {
    sessionStorage.setItem(
      MISSING_STORAGE_KEY,
      JSON.stringify([...missingArtUrls]),
    );
  } catch {}
}

const getArtUrls = (ids, files = ART_FILES) => [
  ...new Set(
    ids
      .filter(Boolean)
      .flatMap((id) => files.map((file) => `/cdn/assets/assets/${id}/${file}`)),
  ),
];

async function cacheUrls(cache, urls) {
  let index = 0;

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

export async function syncArtCache(cacheName, ids, files = ART_FILES) {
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

  const existingSet = new Set();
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
    await cacheUrls(cache, missing);
  }
}

export async function cacheItemArt(id, cacheName = "library-assets") {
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

export async function uncacheItemArt(id, cacheName = "library-assets") {
  if (typeof window === "undefined" || !("caches" in window)) return;

  const cache = await caches.open(cacheName);
  await Promise.all(getArtUrls([id]).map((url) => cache.delete(url)));
}
