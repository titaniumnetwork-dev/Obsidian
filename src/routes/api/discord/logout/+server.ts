import {
  checkRateLimit,
  clearSession,
  deleteHeadlessSession,
  getDiscordEnv,
  getSession,
  revokeDiscordToken,
  verifySameOrigin,
} from "#lib/server/discord.ts";
import type { RequestHandler } from "./$types";

export const POST: RequestHandler = async ({
  cookies,
  platform,
  request,
  setHeaders,
  url,
}) => {
  setHeaders({ "Cache-Control": "no-store" });

  if (!verifySameOrigin(request, url)) {
    return new Response(null, { status: 403 });
  }

  const clientIp = request.headers.get("cf-connecting-ip") || "local";
  if (!checkRateLimit(`logout:${clientIp}`, 15, 60_000)) {
    return new Response(null, { status: 429 });
  }

  const discordEnv = getDiscordEnv(platform, url);
  if (discordEnv) {
    const entry = await getSession(cookies, discordEnv);
    if (entry) {
      await deleteHeadlessSession(entry.session, discordEnv);
      if (entry.session.refresh_token) {
        await revokeDiscordToken(entry.session.refresh_token, discordEnv);
      }
      await revokeDiscordToken(entry.session.access_token, discordEnv);
    }
  }

  await clearSession(cookies, discordEnv, url);
  return Response.json({ connected: false });
};
