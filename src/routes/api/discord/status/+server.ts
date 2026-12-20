import { getDiscordStatus } from "#lib/server/discord.ts";
import type { RequestEvent } from "./$types";

export async function GET({
  cookies,
  platform,
  setHeaders,
  url,
}: RequestEvent) {
  setHeaders({ "Cache-Control": "no-store" });
  const status = await getDiscordStatus(cookies, platform, url);
  if (!status.connected) {
    return Response.json({
      configured: status.configured,
      connected: false,
    });
  }

  return Response.json(status);
}
