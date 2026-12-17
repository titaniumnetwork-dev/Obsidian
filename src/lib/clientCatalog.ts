import {
  offlineCatalog,
  offlineCollections,
  offlinePorters,
} from "#lib/offlineData.ts";
import type { CatalogItem, Collections, Porters } from "#lib/types.ts";
import { browser } from "$app/env";

const offline = import.meta.env.MODE === "offline";

interface ClientLoaderOptions<T> {
  path: string;
  fallback: () => T;
  offlineData: T;
  isValid: (value: unknown) => value is T;
}

const isRecord = <T>(value: unknown): value is T =>
  typeof value === "object" && value !== null && !Array.isArray(value);

function createClientLoader<T>({
  path,
  fallback,
  offlineData,
  isValid,
}: ClientLoaderOptions<T>) {
  let cachedValue: T | null = null;
  let request: Promise<T> | null = null;

  return async function load(fetchFn: typeof fetch = fetch): Promise<T> {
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

export const fetchClientCatalog = createClientLoader<CatalogItem[]>({
  path: "/api/catalog",
  fallback: () => [],
  offlineData: offlineCatalog,
  isValid: (value): value is CatalogItem[] => Array.isArray(value),
});

export const fetchClientCollections = createClientLoader<Collections>({
  path: "/api/collections",
  fallback: () => ({}),
  offlineData: offlineCollections,
  isValid: isRecord<Collections>,
});

export const fetchClientPorters = createClientLoader<Porters>({
  path: "/api/porters",
  fallback: () => ({}),
  offlineData: offlinePorters,
  isValid: isRecord<Porters>,
});
