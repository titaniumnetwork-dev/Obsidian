import { getDiscordStatus } from "#lib/server/discord.js";

export async function GET({ cookies, platform, setHeaders, url }) {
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
