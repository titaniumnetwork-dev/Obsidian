import { createCacheKeys, getCache } from "#lib/cache.js";
import { offlineCollections } from "#lib/offlineData.js";
import { env, waitUntil } from "cloudflare:workers";

export { offlineCollections };

const offline = import.meta.env.MODE === "offline";

let memoryCollections = null;
let memoryCollectionsExpiry = 0;
let inflightCollections = null;

function isValidCollections(value) {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

async function loadCollections(platform) {
  const now = Date.now();
  const cache = getCache(platform);
  const { putKey: cacheRequest } = createCacheKeys(
    "/api/collections",
    null,
    platform,
  );

  if (cache) {
    try {
      const cachedResponse = await cache.match(cacheRequest);
      if (cachedResponse) {
        const cachedCollections = await cachedResponse.json();
        if (isValidCollections(cachedCollections)) {
          memoryCollections = cachedCollections;
          memoryCollectionsExpiry = now + 300_000;
          return cachedCollections;
        }
      }
    } catch {}
  }

  try {
    const bucket = platform?.env?.FILES ?? env?.FILES;
    if (!bucket) {
      console.warn(
        "Cloudflare R2 binding not found. Configure the FILES bucket in wrangler.json.",
      );
      return {};
    }

    const collectionsObject = await bucket.get("collections.json");
    if (!collectionsObject) {
      console.warn(
        'Collections file "collections.json" was not found in the FILES bucket.',
      );
      return {};
    }

    const rawText = await collectionsObject.text();
    const collectionsData = JSON.parse(rawText);
    if (!isValidCollections(collectionsData)) {
      return {};
    }

    memoryCollections = collectionsData;
    memoryCollectionsExpiry = now + 300_000;

    if (cache) {
      const headers = new Headers({
        "Content-Type": "application/json",
        "Cache-Control":
          "public, max-age=300, s-maxage=300, stale-while-revalidate=86400",
        "Cross-Origin-Opener-Policy": "same-origin",
        "Cross-Origin-Embedder-Policy": "credentialless",
        "Cross-Origin-Resource-Policy": "cross-origin",
      });
      if (collectionsObject.httpEtag) {
        headers.set("ETag", collectionsObject.httpEtag);
      }
      const response = new Response(rawText, { headers });

      try {
        waitUntil(cache.put(cacheRequest, response).catch(() => {}));
      } catch {}
    }

    return collectionsData;
  } catch {
    return {};
  }
}

export async function getCollections(platform, _pageUrl) {
  if (offline) {
    return offlineCollections;
  }

  if (memoryCollections && Date.now() < memoryCollectionsExpiry) {
    return memoryCollections;
  }

  if (!inflightCollections) {
    inflightCollections = loadCollections(platform).finally(() => {
      inflightCollections = null;
    });
  }

  return inflightCollections;
}
