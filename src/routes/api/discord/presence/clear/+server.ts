import {
  checkRateLimit,
  deleteHeadlessSession,
  getDiscordEnv,
  getSession,
  saveSession,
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

  const discordEnv = getDiscordEnv(platform, url);
  if (!discordEnv) {
    return new Response(null, { status: 204 });
  }

  const entry = await getSession(cookies, discordEnv);
  if (!entry) {
    return new Response(null, { status: 204 });
  }

  if (!checkRateLimit(`clear:${entry.sessionId}`, 12, 60_000)) {
    return new Response(null, { status: 429 });
  }

  if (entry.session.headless_token) {
    await deleteHeadlessSession(entry.session, discordEnv);
    const { headless_token: _, ...rest } = entry.session;
    await saveSession(entry.sessionId, rest, discordEnv);
  }

  return new Response(null, { status: 204 });
};
