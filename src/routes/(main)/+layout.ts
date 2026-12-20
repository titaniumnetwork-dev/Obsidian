import {
  fetchClientCatalog,
  fetchClientCollections,
  fetchClientPorters,
} from "#lib/clientCatalog.ts";
import { initI18n } from "#lib/i18n.svelte.ts";
import { isMainDomain } from "#lib/site.ts";
import { browser } from "$app/env";
import type { LayoutLoadEvent } from "./$types";

export const prerender = "auto";

export async function load({ fetch, url }: LayoutLoadEvent) {
  const ready = browser ? initI18n() : undefined;
  const gateEnabled = !isMainDomain(url.hostname);
  let gateAccepted = !gateEnabled;

  if (browser && !gateAccepted) {
    try {
      gateAccepted = localStorage.getItem("ws_ready") === "1";
    } catch {}
  }

  if (!browser || !gateAccepted) {
    await ready;
    return {
      gateEnabled,
      catalogData: [],
      collectionsData: {},
      portersData: {},
    };
  }

  const [catalogData, collectionsData, portersData] = await Promise.all([
    fetchClientCatalog(fetch),
    fetchClientCollections(fetch),
    fetchClientPorters(fetch),
    ready,
  ]);

  return {
    gateEnabled,
    catalogData,
    collectionsData,
    portersData,
  };
}
