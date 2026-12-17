import { matchesDomains } from "#lib/site.ts";

export function isAdDomain() {
  if (typeof window === "undefined") return false;
  return matchesDomains(
    window.location.hostname,
    import.meta.env.PUBLIC_AD_DOMAINS,
  );
}

export function shouldShowAds(adsSetting = true) {
  return isAdDomain() && adsSetting !== false;
}
