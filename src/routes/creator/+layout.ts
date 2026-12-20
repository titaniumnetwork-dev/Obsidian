import { fetchClientCatalog } from "#lib/clientCatalog.ts";
import { initI18n } from "#lib/i18n.svelte.ts";
import { browser } from "$app/env";
import type { LayoutLoadEvent } from "./$types";

export async function load({ fetch }: LayoutLoadEvent) {
  if (!browser) {
    return {
      catalogData: [],
    };
  }

  const [catalogData] = await Promise.all([
    fetchClientCatalog(fetch),
    initI18n(),
  ]);

  return {
    catalogData,
  };
}
