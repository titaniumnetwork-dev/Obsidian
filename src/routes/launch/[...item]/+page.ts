import { loadCatalogItem } from "#lib/catalogItem.ts";
import { initI18n } from "#lib/i18n.svelte.ts";
import type { PageLoad } from "./$types";

export const ssr = false;

export const load: PageLoad = async (event) => {
  const [data] = await Promise.all([loadCatalogItem(event), initI18n()]);
  return data;
};
