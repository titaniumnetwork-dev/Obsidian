import {
  fetchClientCatalog,
  fetchClientCollections,
} from "#lib/clientCatalog.js";
import { browser } from "$app/env";

export async function load({ fetch }) {
  if (!browser) {
    return {
      catalogData: [],
      collectionsData: {},
    };
  }

  const [catalogData, collectionsData] = await Promise.all([
    fetchClientCatalog(fetch),
    fetchClientCollections(fetch),
  ]);

  return {
    catalogData,
    collectionsData,
  };
}
