import { createR2JsonLoader } from "#lib/r2JsonLoader.ts";
import { offlineCatalog } from "#lib/offlineData.ts";
import type { CatalogItem } from "#lib/types.ts";

export { offlineCatalog };

const offline = import.meta.env.MODE === "offline";
const loadCatalog = createR2JsonLoader<CatalogItem[]>({
  cachePath: "/api/catalog",
  objectKey: "catalog.json",
  fallback: () => [],
  isValid: (value): value is CatalogItem[] => Array.isArray(value),
  missingMessage:
    'Catalog file "catalog.json" was not found in the FILES bucket.',
});

export async function getCatalog(
  platform?: App.Platform,
): Promise<CatalogItem[]> {
  if (offline) {
    return offlineCatalog;
  }

  return loadCatalog(platform);
}
