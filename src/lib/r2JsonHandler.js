import { createCacheKeys, getCache } from "#lib/cache.js";
import { env, waitUntil } from "cloudflare:workers";

const CACHE_CONTROL =
  "public, max-age=300, s-maxage=300, stale-while-revalidate=86400";

const SECURITY_HEADERS = {
  "Cross-Origin-Opener-Policy": "same-origin",
  "Cross-Origin-Embedder-Policy": "credentialless",
  "Cross-Origin-Resource-Policy": "cross-origin",
};

export function createR2JsonHandler({ cachePath, objectKey, missingMessage }) {
  return async function GET({ request, platform }) {
    const runtimeEnv = platform?.env ?? env;
    const cache = getCache(platform);
    const { putKey, matchKey } = createCacheKeys(cachePath, request, platform);

    if (cache) {
      try {
        const cached = await cache.match(matchKey);
        if (cached) return cached;
      } catch {}
    }

    const bucket = runtimeEnv?.FILES;
    if (!bucket) {
      const message = "Cloudflare R2 bucket binding not found.";
      console.error(message);
      return Response.json(
        { error: message },
        { status: 500, headers: SECURITY_HEADERS },
      );
    }

    let r2Object;
    try {
      r2Object = await bucket.get(objectKey);
    } catch (err) {
      console.error(`Failed to read "${objectKey}" from R2:`, err);
      return Response.json(
        { error: "Failed to load data from storage." },
        { status: 502, headers: SECURITY_HEADERS },
      );
    }

    if (!r2Object) {
      console.error(missingMessage);
      return Response.json(
        { error: missingMessage },
        { status: 404, headers: SECURITY_HEADERS },
      );
    }

    const headers = new Headers({
      "Content-Type": "application/json",
      "Cache-Control": CACHE_CONTROL,
      ...SECURITY_HEADERS,
    });
    if (r2Object.httpEtag) headers.set("ETag", r2Object.httpEtag);

    const response = new Response(r2Object.body, { headers });
    if (cache) {
      try {
        waitUntil(cache.put(putKey, response.clone()).catch(() => {}));
      } catch {}
    }

    return response;
  };
}
