import {
  checkRateLimit,
  deleteHeadlessSession,
  getDiscordEnv,
  getSession,
  saveSession,
  verifySameOrigin,
} from "#lib/server/discord.ts";
import type { RequestEvent } from "./$types";

export async function POST({
  cookies,
  platform,
  request,
  setHeaders,
  url,
}: RequestEvent) {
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

  const tokenToClear = entry.session.headless_token;
  if (tokenToClear) {
    await deleteHeadlessSession(entry.session, discordEnv);
    const latest = await getSession(cookies, discordEnv);
    if (latest && latest.session.headless_token === tokenToClear) {
      const { headless_token: _, ...rest } = latest.session;
      await saveSession(latest.sessionId, rest, discordEnv);
    }
  }

  return new Response(null, { status: 204 });
}
