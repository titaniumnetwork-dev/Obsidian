import { discordPresence } from "#lib/discordPresence.svelte.ts";
import { browser } from "$app/env";

export async function load() {
  if (browser && navigator.onLine && !discordPresence.hasStoredStatus) {
    await discordPresence.refreshStatus();
  }
}
