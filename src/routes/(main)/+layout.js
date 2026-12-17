import {
  fetchClientCatalog,
  fetchClientCollections,
  fetchClientPorters,
} from "#lib/clientCatalog.js";
import { browser } from "$app/env";

export const prerender = "auto";

function isEntryGateEnabled(hostname) {
  const gateFlag = (import.meta.env.PUBLIC_ENABLE_ENTRY_GATE ?? "true")
    .toString()
    .trim()
    .toLowerCase();
  if (gateFlag === "false") return false;

  const rawDisabled = (
    import.meta.env.PUBLIC_ENTRY_GATE_DISABLED_DOMAINS ??
    import.meta.env.PUBLIC_DISABLE_ENTRY_GATE_DOMAINS ??
    ""
  )
    .toString()
    .trim();
  if (!rawDisabled) return true;

  const patterns = rawDisabled
    .split(",")
    .map((entry) =>
      entry
        .trim()
        .toLowerCase()
        .replace(/^https?:\/\//, "")
        .replace(/\/.*$/, "")
        .replace(/:\d+$/, ""),
    )
    .filter(Boolean);

  if (patterns.includes("*")) return false;
  const host = (hostname || "").toLowerCase();
  if (!host) return true;

  const isDisabled = patterns.some((pattern) => {
    if (pattern.startsWith("*.")) {
      const domain = pattern.slice(2);
      return host === domain || host.endsWith(`.${domain}`);
    }
    return host === pattern || host === `www.${pattern}`;
  });

  return !isDisabled;
}

export async function load({ fetch, url }) {
  const gateEnabled = isEntryGateEnabled(url.hostname);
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
