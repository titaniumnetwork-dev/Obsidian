import {
  createCacheKeys,
  getCache,
  ISOLATION_HEADERS as SECURITY_HEADERS,
  JSON_CACHE_CONTROL as CACHE_CONTROL,
} from "#lib/cache.ts";
import type { RequestHandler } from "@sveltejs/kit";
import { env, waitUntil } from "cloudflare:workers";

interface R2JsonHandlerOptions {
  cachePath: string;
  objectKey: string;
  missingMessage: string;
}

export function createR2JsonHandler({
  cachePath,
  objectKey,
  missingMessage,
}: R2JsonHandlerOptions): RequestHandler {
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
