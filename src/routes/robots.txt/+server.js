import { isMainDomain } from "#lib/site.js";

export function GET({ url }) {
  const body = isMainDomain(url.hostname)
    ? "User-agent: *\nAllow: /\nDisallow: /api/\nDisallow: /launch/\n"
    : "User-agent: *\nDisallow: /\n";

  return new Response(body, {
    headers: {
      "content-type": "text/plain; charset=utf-8",
      "cache-control": "public, max-age=3600",
    },
  });
}
