import { storage } from "#lib/storage.svelte.js";
import { browser } from "$app/env";
import { error } from "@sveltejs/kit";

export async function load({ fetch, params }) {
  let catalogData = browser && storage.catalog.length ? storage.catalog : null;

  if (!catalogData) {
    try {
      const res = await fetch("/api/catalog");
      if (res.ok) catalogData = await res.json();
    } catch {
      return { currentData: null };
    }
  }

  if (!catalogData) {
    return { currentData: null };
  }

  const currentData = catalogData.find((item) => item.id === params.item);

  if (!currentData) {
    error(404, "Not found");
  }

  return {
    currentData,
  };
}
