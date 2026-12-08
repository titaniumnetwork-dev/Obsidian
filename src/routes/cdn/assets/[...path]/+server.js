import { createCacheKeys, getCache } from "#lib/cache.js";
import { error } from "@sveltejs/kit";
import { env, waitUntil } from "cloudflare:workers";

const MAX_CACHEABLE_BYTES = 15 * 1024 * 1024;
const MAX_PATH_LENGTH = 512;

function isSafeAssetPath(path) {
  if (!path || path.length > MAX_PATH_LENGTH) return false;
  if (path.includes("\0") || path.includes("\\") || path.includes("//")) {
    return false;
  }
  const segments = path.split("/");
  return !segments.some((s) => s === "" || s === "." || s === "..");
}

function setCommonHeaders(headers, object) {
  const contentType =
    object.httpMetadata?.contentType || "application/octet-stream";
  headers.set("Content-Type", contentType);
  if (object.httpEtag) {
    headers.set("ETag", object.httpEtag);
  }
  if (object.uploaded) {
    headers.set("Last-Modified", object.uploaded.toUTCString());
  }
  headers.set(
    "Cache-Control",
    "public, max-age=86400, s-maxage=604800, stale-while-revalidate=86400",
  );
  headers.set("Accept-Ranges", "bytes");
  headers.set("Cross-Origin-Opener-Policy", "same-origin");
  headers.set("Cross-Origin-Embedder-Policy", "credentialless");
  headers.set("Cross-Origin-Resource-Policy", "cross-origin");
}

function createErrorResponse(status, message, headOnly = false) {
  const headers = new Headers({
    "Content-Type": "text/plain; charset=utf-8",
    "Cross-Origin-Opener-Policy": "same-origin",
    "Cross-Origin-Embedder-Policy": "credentialless",
    "Cross-Origin-Resource-Policy": "cross-origin",
  });

  if (headOnly) {
    return new Response(null, { status, headers });
  }

  return new Response(message, { status, headers });
}

function createNotFoundResponse(cache, putKey, headOnly = false) {
  const headers = new Headers({
    "Content-Type": "text/plain; charset=utf-8",
    "Cache-Control": "public, max-age=3600, s-maxage=3600",
    "Cross-Origin-Opener-Policy": "same-origin",
    "Cross-Origin-Embedder-Policy": "credentialless",
    "Cross-Origin-Resource-Policy": "cross-origin",
  });

  const cachedResponse = new Response("Asset not found", {
    status: 404,
    headers,
  });

  if (cache && putKey) {
    try {
      waitUntil(cache.put(putKey, cachedResponse.clone()).catch(() => {}));
    } catch {}
  }

  if (headOnly) {
    return new Response(null, { status: 404, headers });
  }

  return cachedResponse;
}

function canUseCachedResponse(request, method) {
  if (
    request.headers.has("If-Range") ||
    request.headers.has("If-Match") ||
    request.headers.has("If-Unmodified-Since")
  ) {
    return false;
  }

  return method !== "HEAD" || !request.headers.has("Range");
}

function matchesIfRange(ifRange, object) {
  const value = ifRange?.trim();
  if (!value || !object) return false;
  if (value.startsWith("W/")) return false;
  if (value.startsWith('"')) {
    const etag = object.httpEtag;
    return Boolean(etag && !etag.startsWith("W/") && value === etag);
  }
  const sinceMs = Date.parse(value);
  if (Number.isNaN(sinceMs) || !object.uploaded) return false;
  return (
    Math.floor(object.uploaded.getTime() / 1000) === Math.floor(sinceMs / 1000)
  );
}

export async function HEAD({ request, platform, params }) {
  const cleanPath = (params.path || "").replace(/^\/+/, "");
  if (!cleanPath) {
    const cache = getCache(platform);
    const { putKey } = createCacheKeys("/cdn/assets/", request, platform);
    return createNotFoundResponse(cache, putKey, true);
  }
  if (!isSafeAssetPath(cleanPath)) {
    return createErrorResponse(400, "Invalid asset path", true);
  }

  const cache = getCache(platform);
  const { putKey, matchKey } = createCacheKeys(
    `/cdn/assets/${cleanPath}`,
    request,
    platform,
  );

  if (cache && canUseCachedResponse(request, "HEAD")) {
    try {
      const cached = await cache.match(matchKey);
      if (cached) {
        await cached.body?.cancel();
        return new Response(null, {
          status: cached.status,
          headers: cached.headers,
        });
      }
    } catch {}
  }

  const bucket = platform?.env?.FILES ?? env?.FILES;
  if (!bucket) error(500, "R2 binding not found");

  let object;
  try {
    object = await bucket.head(cleanPath);
  } catch {
    return createErrorResponse(502, "R2 upstream error", true);
  }

  if (!object) {
    return createNotFoundResponse(cache, putKey, true);
  }

  const headers = new Headers();
  setCommonHeaders(headers, object);
  headers.set("Content-Length", object.size.toString());

  return new Response(null, { headers });
}

export async function GET({ request, platform, params }) {
  const cleanPath = (params.path || "").replace(/^\/+/, "");
  if (!cleanPath) {
    const cache = getCache(platform);
    const { putKey } = createCacheKeys("/cdn/assets/", request, platform);
    return createNotFoundResponse(cache, putKey);
  }
  if (!isSafeAssetPath(cleanPath)) {
    return createErrorResponse(400, "Invalid asset path");
  }

  const cache = getCache(platform);
  const { putKey, matchKey } = createCacheKeys(
    `/cdn/assets/${cleanPath}`,
    request,
    platform,
  );

  if (cache && canUseCachedResponse(request, "GET")) {
    try {
      const cachedResponse = await cache.match(matchKey);
      if (cachedResponse) return cachedResponse;
    } catch {}
  }

  const bucket = platform?.env?.FILES ?? env?.FILES;
  if (!bucket) error(500, "R2 binding not found");

  const hasRange = request.headers.has("Range");
  const ifRangeHeader = request.headers.get("If-Range");
  const hasIfRange = Boolean(ifRangeHeader);
  const getOptions = {
    onlyIf: request.headers,
    ...(hasRange ? { range: request.headers } : {}),
  };

  let object;
  try {
    object = await bucket.get(cleanPath, getOptions);
  } catch (err) {
    if (err instanceof Error && err.message.endsWith("(10039)")) {
      let meta;
      try {
        meta = await bucket.head(cleanPath);
      } catch {
        return createErrorResponse(502, "R2 upstream error");
      }
      if (!meta) {
        return createNotFoundResponse(cache, putKey);
      }
      const headers = new Headers();
      headers.set("Content-Range", `bytes */${meta.size}`);
      headers.set("Accept-Ranges", "bytes");
      headers.set("Cross-Origin-Opener-Policy", "same-origin");
      headers.set("Cross-Origin-Embedder-Policy", "credentialless");
      headers.set("Cross-Origin-Resource-Policy", "cross-origin");
      return new Response(null, { status: 416, headers });
    }
    return createErrorResponse(502, "R2 upstream error");
  }

  if (!object) {
    return createNotFoundResponse(cache, putKey);
  }

  const rangeAllowed = !hasIfRange || matchesIfRange(ifRangeHeader, object);
  if (hasRange && !rangeAllowed && "body" in object && object.body) {
    await object.body?.cancel?.().catch?.(() => {});
    try {
      object = await bucket.get(cleanPath, { onlyIf: request.headers });
    } catch {
      return createErrorResponse(502, "R2 upstream error");
    }
    if (!object) {
      return createNotFoundResponse(cache, putKey);
    }
  }

  const headers = new Headers();
  setCommonHeaders(headers, object);

  if (!("body" in object) || !object.body) {
    const isPreconditionFailed =
      request.headers.has("If-Match") ||
      request.headers.has("If-Unmodified-Since");
    return new Response(null, {
      status: isPreconditionFailed ? 412 : 304,
      headers,
    });
  }

  const range = object.range;
  let status = 200;

  if (
    hasRange &&
    rangeAllowed &&
    range &&
    "offset" in range &&
    typeof range.offset === "number" &&
    typeof range.length === "number" &&
    range.length > 0 &&
    range.length < object.size
  ) {
    status = 206;
    const end = range.offset + range.length - 1;
    headers.set("Content-Range", `bytes ${range.offset}-${end}/${object.size}`);
    headers.set("Content-Length", range.length.toString());
  } else {
    headers.set("Content-Length", object.size.toString());
  }

  const response = new Response(object.body, { status, headers });

  if (status === 200 && cache && object.size <= MAX_CACHEABLE_BYTES) {
    try {
      waitUntil(cache.put(putKey, response.clone()).catch(() => {}));
    } catch {}
  }

  return response;
}
