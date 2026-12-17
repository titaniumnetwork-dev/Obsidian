import {
  fetchClientCatalog,
  fetchClientCollections,
  fetchClientPorters,
} from "#lib/clientCatalog.js";
import { isMainDomain } from "#lib/site.js";
import { browser } from "$app/env";

export const prerender = "auto";

export async function load({ fetch, url }) {
  const gateEnabled = !isMainDomain(url.hostname);
  let gateAccepted = !gateEnabled;

  if (browser && !gateAccepted) {
    try {
      gateAccepted = localStorage.getItem("ws_ready") === "1";
    } catch {}
  }

  if (!browser || !gateAccepted) {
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
  ]);

  return {
    gateEnabled,
    catalogData,
    collectionsData,
    portersData,
  };
}
