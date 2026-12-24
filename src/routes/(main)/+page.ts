import { storage } from "#lib/storage.svelte.ts";
import { browser } from "$app/env";
import { redirect } from "@sveltejs/kit";

export function load() {
  if (browser && storage.isLoaded && storage.settings.libraryMode) {
    redirect(307, "/library");
  }
}
