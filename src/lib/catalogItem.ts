import { storage } from "#lib/storage.svelte.ts";
import { browser } from "$app/env";
import type { CatalogItem } from "#lib/types.ts";
import { error } from "@sveltejs/kit";

export async function loadCatalogItem({
  fetch,
  params,
}: {
  fetch: typeof globalThis.fetch;
  params: { item?: string };
}): Promise<{ currentData: CatalogItem | null }> {
  let catalog: unknown =
    browser && storage.catalog.length ? storage.catalog : null;

  if (!catalog) {
    try {
      const res = await fetch("/api/catalog");
      if (res.ok) catalog = await res.json();
    } catch {}
  }

  if (!Array.isArray(catalog)) return { currentData: null };

  const currentData = (catalog as CatalogItem[]).find(
    (item) => item.id === params.item,
  );
  if (!currentData) error(404, "Not found");

  return { currentData };
}
