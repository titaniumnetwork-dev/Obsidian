import { getDiscordStatus } from "#lib/server/discord.js";

export const load = async ({ cookies, platform, setHeaders, url }) => {
  setHeaders({ "Cache-Control": "private, no-store" });
  return {
    discordStatus: await getDiscordStatus(cookies, platform, url),
  };
};
