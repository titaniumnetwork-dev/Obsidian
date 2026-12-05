import { env } from "cloudflare:workers";

const DEFAULT_CACHE_ORIGIN = "https://cache.internal";

export function getCache(platform) {
  return (
    platform?.caches?.default ||
    (typeof caches !== "undefined" ? caches.default : null)
  );
}

export function getCacheOrigin(platform) {
  const configured = platform?.env?.CACHE_ORIGIN ?? env?.CACHE_ORIGIN;
  if (!configured) return DEFAULT_CACHE_ORIGIN;
  try {
    return new URL(configured).origin;
  } catch {
    return DEFAULT_CACHE_ORIGIN;
  }
}

export function createCacheKeys(path, request = null, platform = null) {
  const origin = getCacheOrigin(platform);
  const normalizedPath = path.startsWith("/") ? path : `/${path}`;
  let search = "";

  if (request) {
    const incomingUrl = new URL(request.url);
    const version = incomingUrl.searchParams.get("v");
    if (version) {
      search = `?v=${encodeURIComponent(version)}`;
    }
  }

  const canonicalUrl = `${origin}${normalizedPath}${search}`;
  const putKey = new Request(canonicalUrl, { method: "GET" });

  if (!request) {
    return { putKey, matchKey: putKey };
  }

  const matchHeaders = new Headers();
  for (const name of [
    "range",
    "if-none-match",
    "if-modified-since",
    "if-range",
    "if-match",
    "if-unmodified-since",
  ]) {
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
