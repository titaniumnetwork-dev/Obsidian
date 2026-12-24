import { loadCatalogItem } from "#lib/catalogItem.ts";
import { libraryItemUrl } from "#lib/routes.ts";
import { storage } from "#lib/storage.svelte.ts";
import { redirect } from "@sveltejs/kit";
import type { PageLoadEvent } from "./$types";

export const ssr = false;

export async function load(event: PageLoadEvent) {
  const data = await loadCatalogItem(event);

  if (data.currentData && storage.isInstalled(data.currentData.id)) {
    redirect(307, libraryItemUrl(data.currentData.id));
  }

  return data;
}
