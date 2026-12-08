import { discordPresence } from "#lib/discordPresence.svelte.js";
import { browser } from "$app/env";

export async function load() {
  if (browser && navigator.onLine && !discordPresence.hasStoredStatus) {
    await discordPresence.refreshStatus();
  }
}
