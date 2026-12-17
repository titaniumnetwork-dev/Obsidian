import { env } from "cloudflare:workers";

const DEFAULT_CACHE_ORIGIN = "https://cache.internal";

export const ISOLATION_HEADERS = {
  "Cross-Origin-Opener-Policy": "same-origin",
  "Cross-Origin-Embedder-Policy": "credentialless",
  "Cross-Origin-Resource-Policy": "cross-origin",
};

export const JSON_CACHE_CONTROL =
  "public, max-age=300, s-maxage=300, stale-while-revalidate=86400";

type WorkerCacheStorage = CacheStorage & { default?: Cache };

export function getCache(platform?: App.Platform | null): Cache | null {
  const storage =
    platform?.caches ?? (typeof caches !== "undefined" ? caches : null);
  return (storage as WorkerCacheStorage | null)?.default ?? null;
}

export function getCacheOrigin(platform?: App.Platform | null) {
  const configured = platform?.env?.CACHE_ORIGIN ?? env?.CACHE_ORIGIN;
  if (!configured) return DEFAULT_CACHE_ORIGIN;
  try {
    return new URL(configured).origin;
  } catch {
    return DEFAULT_CACHE_ORIGIN;
  }
}

export function createCacheKeys(
  path: string,
  request: Request | null = null,
  platform: App.Platform | null = null,
) {
  const origin = getCacheOrigin(platform);
  const normalizedPath = path.startsWith("/") ? path : `/${path}`;
  const canonicalUrl = `${origin}${normalizedPath}`;
  const putKey = new Request(canonicalUrl, { method: "GET" });

  if (!request) {
    return { putKey, matchKey: putKey };
  }

  const matchHeaders = new Headers();
  for (const name of ["range", "if-none-match", "if-modified-since"]) {
    const value = request.headers.get(name);
    if (value) {
      matchHeaders.set(name, value);
    }
  }

  return {
    putKey,
    matchKey: new Request(canonicalUrl, {
      method: "GET",
      headers: matchHeaders,
    }),
  };
}
