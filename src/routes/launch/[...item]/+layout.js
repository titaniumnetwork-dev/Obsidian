import { fetchClientCatalog } from "#lib/clientCatalog.js";
import { browser } from "$app/environment";

export async function load({ fetch }) {
  if (!browser) {
    return {
      catalogData: [],
    };
  }

  const catalogData = await fetchClientCatalog(fetch);

  return {
    catalogData,
  };
}
