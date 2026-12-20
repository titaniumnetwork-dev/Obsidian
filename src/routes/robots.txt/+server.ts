import { isMainDomain } from "#lib/site.ts";
import type { RequestEvent } from "./$types";

export function GET({ url }: RequestEvent) {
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
