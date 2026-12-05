import { createCacheKeys, getCache } from "#lib/cache.js";
import { env, waitUntil } from "cloudflare:workers";

const CACHE_TTL = 300_000;
const CACHE_CONTROL =
  "public, max-age=300, s-maxage=300, stale-while-revalidate=86400";

export function createR2JsonLoader({
  cachePath,
  objectKey,
  fallback,
  isValid,
  missingMessage,
}) {
  let value;
  let expiresAt = 0;
  let inFlight;

  async function load(platform) {
    const now = Date.now();
    const cache = getCache(platform);
    const { putKey } = createCacheKeys(cachePath, null, platform);

    if (cache) {
      try {
        const cached = await cache.match(putKey);
        if (cached) {
          const cachedValue = await cached.json();
          if (isValid(cachedValue)) {
            value = cachedValue;
            expiresAt = now + CACHE_TTL;
            return cachedValue;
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
        return fallback();
      }

      const object = await bucket.get(objectKey);
      if (!object) {
        console.warn(missingMessage);
        return fallback();
      }

      const rawText = await object.text();
      const data = JSON.parse(rawText);
      if (!isValid(data)) return fallback();

      value = data;
      expiresAt = now + CACHE_TTL;

      if (cache) {
        const headers = new Headers({
          "Content-Type": "application/json",
          "Cache-Control": CACHE_CONTROL,
          "Cross-Origin-Opener-Policy": "same-origin",
          "Cross-Origin-Embedder-Policy": "credentialless",
          "Cross-Origin-Resource-Policy": "cross-origin",
        });
        if (object.httpEtag) headers.set("ETag", object.httpEtag);

        try {
          const response = new Response(rawText, { headers });
          waitUntil(cache.put(putKey, response).catch(() => {}));
        } catch {}
      }

      return data;
    } catch {
      return fallback();
    }
  }

  return function getR2Json(platform) {
    if (value !== undefined && Date.now() < expiresAt) return value;

    if (!inFlight) {
      inFlight = load(platform).finally(() => {
        inFlight = null;
      });
    }

    return inFlight;
  };
}
