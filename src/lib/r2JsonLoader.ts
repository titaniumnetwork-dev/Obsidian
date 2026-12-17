import {
  createCacheKeys,
  getCache,
  ISOLATION_HEADERS,
  JSON_CACHE_CONTROL,
} from "#lib/cache.ts";
import { env, waitUntil } from "cloudflare:workers";

const CACHE_TTL = 300_000;

export interface R2JsonLoaderOptions<T> {
  cachePath: string;
  objectKey: string;
  fallback: () => T;
  isValid: (value: unknown) => value is T;
  missingMessage: string;
}

export function createR2JsonLoader<T>({
  cachePath,
  objectKey,
  fallback,
  isValid,
  missingMessage,
}: R2JsonLoaderOptions<T>) {
  let value: T | undefined;
  let expiresAt = 0;

  async function load(platform?: App.Platform): Promise<T> {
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
          "Cloudflare R2 binding not found. Configure the FILES bucket in cloudflare.config.ts.",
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
          "Cache-Control": JSON_CACHE_CONTROL,
          ...ISOLATION_HEADERS,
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

  return function getR2Json(platform?: App.Platform): Promise<T> {
    if (value !== undefined && Date.now() < expiresAt) {
      return Promise.resolve(value);
    }
    return load(platform);
  };
}
