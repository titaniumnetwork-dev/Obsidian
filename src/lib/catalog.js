import { createCacheKeys, getCache } from "#lib/cache.js";
import { offlineCatalog } from "#lib/offlineData.js";
import { env, waitUntil } from "cloudflare:workers";

export { offlineCatalog };

const offline = import.meta.env.MODE === "offline";

let memoryCatalog = null;
let memoryCatalogExpiry = 0;
let inflightCatalog = null;

async function loadCatalog(platform) {
  const now = Date.now();
  const cache = getCache(platform);
  const { putKey: cacheRequest } = createCacheKeys(
    "/api/catalog",
    null,
    platform,
  );

  if (cache) {
    try {
      const cachedResponse = await cache.match(cacheRequest);
      if (cachedResponse) {
        const cachedCatalog = await cachedResponse.json();
        if (Array.isArray(cachedCatalog)) {
          memoryCatalog = cachedCatalog;
          memoryCatalogExpiry = now + 300_000;
          return cachedCatalog;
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
      return [];
    }

    const catalogObject = await bucket.get("catalog.json");
    if (!catalogObject) {
      console.warn(
        'Catalog file "catalog.json" was not found in the FILES bucket.',
      );
      return [];
    }

    const rawText = await catalogObject.text();
    const catalogData = JSON.parse(rawText);
    if (!Array.isArray(catalogData)) {
      return [];
    }

    memoryCatalog = catalogData;
    memoryCatalogExpiry = now + 300_000;

    if (cache) {
      const headers = new Headers({
        "Content-Type": "application/json",
        "Cache-Control":
          "public, max-age=300, s-maxage=300, stale-while-revalidate=86400",
        "Cross-Origin-Opener-Policy": "same-origin",
        "Cross-Origin-Embedder-Policy": "credentialless",
        "Cross-Origin-Resource-Policy": "cross-origin",
      });
      if (catalogObject.httpEtag) {
        headers.set("ETag", catalogObject.httpEtag);
      }
      const response = new Response(rawText, { headers });

      try {
        waitUntil(cache.put(cacheRequest, response).catch(() => {}));
      } catch {}
    }

    return catalogData;
  } catch {
    return [];
  }
}

export async function getCatalog(platform, _pageUrl) {
  if (offline) {
    return offlineCatalog;
  }

  if (memoryCatalog && Date.now() < memoryCatalogExpiry) {
    return memoryCatalog;
  }

  if (!inflightCatalog) {
    inflightCatalog = loadCatalog(platform).finally(() => {
      inflightCatalog = null;
    });
  }

  return inflightCatalog;
}
