import { env, waitUntil } from "cloudflare:workers";

export const offlineCollections = {};

const offline = import.meta.env.MODE === "offline";

let memoryCollections = null;
let memoryCollectionsExpiry = 0;

function isValidCollections(value) {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

export async function getCollections(platform, pageUrl) {
  if (offline) {
    return offlineCollections;
  }

  const now = Date.now();
  if (memoryCollections && now < memoryCollectionsExpiry) {
    return memoryCollections;
  }

  const cache =
    platform?.caches?.default ||
    (typeof caches !== "undefined" ? caches.default : null);
  const cacheRequest = pageUrl
    ? new Request(new URL("/api/collections", pageUrl))
    : null;

  if (cache && cacheRequest) {
    try {
      const cachedResponse = await cache.match(cacheRequest);
      if (cachedResponse) {
        const cachedCollections = await cachedResponse.json();
        if (isValidCollections(cachedCollections)) {
          memoryCollections = cachedCollections;
          memoryCollectionsExpiry = now + 60_000;
          return cachedCollections;
        }
      }
    } catch {}
  }

  try {
    const bucket = platform?.env?.FILES ?? env?.FILES;
    if (!bucket) {
      console.warn(
        "Cloudflare R2 binding not found. Configure the FILES bucket in wrangler.json or pass it when running wrangler pages dev.",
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
    memoryCollectionsExpiry = now + 60_000;

    if (cache && cacheRequest) {
      const headers = new Headers({
        "Content-Type": "application/json",
        "Cache-Control":
          "public, max-age=300, s-maxage=300, stale-while-revalidate=86400",
        "Cross-Origin-Opener-Policy": "same-origin",
        "Cross-Origin-Embedder-Policy": "credentialless",
        "Cross-Origin-Resource-Policy": "cross-origin",
      });
      const response = new Response(rawText, { headers });

      try {
        waitUntil(cache.put(cacheRequest, response));
      } catch {}
    }

    return collectionsData;
  } catch {
    return {};
  }
}
