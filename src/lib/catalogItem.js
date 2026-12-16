import { storage } from "#lib/storage.svelte.js";
import { browser } from "$app/env";
import { error } from "@sveltejs/kit";

export async function loadCatalogItem({ fetch, params }) {
  let catalog = browser && storage.catalog.length ? storage.catalog : null;

  if (!catalog) {
    try {
      const res = await fetch("/api/catalog");
      if (res.ok) catalog = await res.json();
    } catch {}
  }

  if (!Array.isArray(catalog)) return { currentData: null };

  const currentData = catalog.find((item) => item.id === params.item);
  if (!currentData) error(404, "Not found");

  return { currentData };
}
