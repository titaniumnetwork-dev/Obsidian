import { getDiscordStatus } from "#lib/server/discord.ts";
import type { PageServerLoad } from "./$types";

export const load: PageServerLoad = async ({
  cookies,
  platform,
  setHeaders,
  url,
}) => {
  setHeaders({ "Cache-Control": "private, no-store" });
  return {
    discordStatus: await getDiscordStatus(cookies, platform, url),
  };
};
