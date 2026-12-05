import { offlineCatalog, offlineCollections } from "#lib/offlineData.js";

const offline = import.meta.env.MODE === "offline";

let cachedCatalog = null;
let catalogPromise = null;
let cachedCollections = null;
let collectionsPromise = null;

export async function fetchClientCatalog(fetchFn = fetch) {
  if (offline) {
    return offlineCatalog;
  }

  if (cachedCatalog) {
    return cachedCatalog;
  }

  if (!catalogPromise) {
    catalogPromise = (async () => {
      try {
        const res = await fetchFn("/api/catalog");
        if (!res.ok) return [];
        const data = await res.json();
        if (!Array.isArray(data)) return [];
        cachedCatalog = data;
        return data;
      } catch {
        return [];
      } finally {
        catalogPromise = null;
      }
    })();
  }

  return catalogPromise;
}

export async function fetchClientCollections(fetchFn = fetch) {
  if (offline) {
    return offlineCollections;
  }

  if (cachedCollections) {
    return cachedCollections;
  }

  if (!collectionsPromise) {
    collectionsPromise = (async () => {
      try {
        const res = await fetchFn("/api/collections");
        if (!res.ok) return {};
        const data = await res.json();
        if (typeof data !== "object" || data === null || Array.isArray(data)) {
          return {};
        }
        cachedCollections = data;
        return data;
      } catch {
        return {};
      } finally {
        collectionsPromise = null;
      }
    })();
  }

  return collectionsPromise;
}
