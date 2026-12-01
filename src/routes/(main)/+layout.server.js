import { getCatalog } from "#lib/catalog.js";
import { getCollections } from "#lib/collections.js";

export const load = async ({ platform, url }) => {
  const [catalogData, collectionsData] = await Promise.all([
    getCatalog(platform, url),
    getCollections(platform, url),
  ]);

  return {
    catalogData,
    collectionsData,
  };
};
