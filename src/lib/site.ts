function parseDomains(raw: string | undefined) {
  return (raw ?? "")
    .toString()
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
}

export function matchesDomains(
  hostname: string | null | undefined,
  raw: string | undefined,
) {
  const patterns = parseDomains(raw);
  if (patterns.includes("*")) return true;
  const host = (hostname || "").toLowerCase();
  if (!host) return false;

  return patterns.some((pattern) => {
    if (pattern.startsWith("*.")) {
      const domain = pattern.slice(2);
      return host === domain || host.endsWith(`.${domain}`);
    }
    return host === pattern || host === `www.${pattern}`;
  });
}

export function isMainDomain(hostname: string | null | undefined) {
  return matchesDomains(hostname, import.meta.env.PUBLIC_MAIN_DOMAINS);
}

export const siteDescription =
  "An unblocked games website with full web ports, preserved Flash titles, and retro console emulators. Your save data and playtime are stored locally.";
