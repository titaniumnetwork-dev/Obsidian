import { createCacheKeys, getCache } from "#lib/cache.js";
import { env, waitUntil } from "cloudflare:workers";

export async function GET({ request, platform }) {
  const runtimeEnv = platform?.env ?? env;
  const cache = getCache(platform);
  const { putKey, matchKey } = createCacheKeys(
    "/api/collections",
    request,
    platform,
  );

  let response = null;
  if (cache) {
    try {
      response = await cache.match(matchKey);
    } catch {}
  }
  if (response) {
    return response;
  }

  const bucket = runtimeEnv?.FILES;
  if (!bucket) {
    console.error("Cloudflare R2 bucket binding not found.");
    return Response.json(
      { error: "Cloudflare R2 bucket binding not found." },
      { status: 500 },
    );
  }

  const r2Object = await bucket.get("collections.json");
  if (!r2Object) {
    console.error(
      'Collections file "collections.json" not found in the FILES bucket.',
    );
    return Response.json(
      {
        error:
          'Collections file "collections.json" not found in the FILES bucket.',
      },
      { status: 404 },
    );
  }

  const headers = new Headers();
  headers.set("Content-Type", "application/json");
  headers.set(
    "Cache-Control",
    "public, max-age=300, s-maxage=300, stale-while-revalidate=86400",
  );
  headers.set("Cross-Origin-Opener-Policy", "same-origin");
  headers.set("Cross-Origin-Embedder-Policy", "credentialless");
  headers.set("Cross-Origin-Resource-Policy", "cross-origin");
  if (r2Object.httpEtag) {
    headers.set("ETag", r2Object.httpEtag);
  }

  response = new Response(r2Object.body, { headers });

  if (cache) {
    try {
      waitUntil(cache.put(putKey, response.clone()).catch(() => {}));
    } catch {}
  }

  return response;
}
