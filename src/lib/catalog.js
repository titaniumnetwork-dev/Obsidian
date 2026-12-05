import { createR2JsonLoader } from "#lib/r2JsonLoader.js";
import { offlineCatalog } from "#lib/offlineData.js";

export { offlineCatalog };

const offline = import.meta.env.MODE === "offline";
const loadCatalog = createR2JsonLoader({
  cachePath: "/api/catalog",
  objectKey: "catalog.json",
  fallback: () => [],
  isValid: Array.isArray,
  missingMessage:
    'Catalog file "catalog.json" was not found in the FILES bucket.',
});

export async function getCatalog(platform) {
  if (offline) {
    return offlineCatalog;
  }

  return loadCatalog(platform);
}
