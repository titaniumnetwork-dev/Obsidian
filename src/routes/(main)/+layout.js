import {
  fetchClientCatalog,
  fetchClientCollections,
  fetchClientPorters,
} from "#lib/clientCatalog.js";
import { browser } from "$app/env";

export async function load({ fetch }) {
  if (!browser) {
    return {
      catalogData: [],
      collectionsData: {},
      portersData: {},
    };
  }

  const [catalogData, collectionsData, portersData] = await Promise.all([
    fetchClientCatalog(fetch),
    fetchClientCollections(fetch),
    fetchClientPorters(fetch),
  ]);

  return {
    catalogData,
    collectionsData,
    portersData,
  };
}
