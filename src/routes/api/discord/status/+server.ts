import { getDiscordStatus } from "#lib/server/discord.ts";
import type { RequestHandler } from "./$types";

export const GET: RequestHandler = async ({
  cookies,
  platform,
  setHeaders,
  url,
}) => {
  setHeaders({ "Cache-Control": "no-store" });
  const status = await getDiscordStatus(cookies, platform, url);
  if (!status.connected) {
    return Response.json({
      configured: status.configured,
      connected: false,
    });
  }

  return Response.json(status);
};
