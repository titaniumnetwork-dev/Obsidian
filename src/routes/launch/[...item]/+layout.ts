import { fetchClientCatalog } from "#lib/clientCatalog.ts";
import { browser } from "$app/env";
import type { LayoutLoadEvent } from "./$types";

export async function load({ fetch }: LayoutLoadEvent) {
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
