import {
  offlineCatalog,
  offlineCollections,
  offlinePorters,
} from "#lib/offlineData.js";
import { browser } from "$app/env";

const offline = import.meta.env.MODE === "offline";

function createClientLoader({ path, fallback, offlineData, isValid }) {
  let cachedValue = null;
  let request = null;

  return async function load(fetchFn = fetch) {
    if (offline) return offlineData;
    if (!browser) return fallback();
    if (cachedValue !== null) return cachedValue;

    if (!request) {
      request = (async () => {
        try {
          const response = await fetchFn(path);
          if (!response.ok) return fallback();

          const data = await response.json();
          if (!isValid(data)) return fallback();

          cachedValue = data;
          return data;
        } catch {
          return fallback();
        } finally {
          request = null;
        }
      })();
    }

    return request;
  };
}

export const fetchClientCatalog = createClientLoader({
  path: "/api/catalog",
  fallback: () => [],
  offlineData: offlineCatalog,
  isValid: Array.isArray,
});

export const fetchClientCollections = createClientLoader({
  path: "/api/collections",
  fallback: () => ({}),
  offlineData: offlineCollections,
  isValid: (value) =>
    typeof value === "object" && value !== null && !Array.isArray(value),
});

export const fetchClientPorters = createClientLoader({
  path: "/api/porters",
  fallback: () => ({}),
  offlineData: offlinePorters,
  isValid: (value) =>
    typeof value === "object" && value !== null && !Array.isArray(value),
});
