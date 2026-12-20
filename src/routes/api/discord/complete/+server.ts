import {
  checkRateLimit,
  consumeHandoff,
  getDiscordEnv,
  isSecureRequest,
  isValidHexToken,
  setSessionCookie,
  STATE_COOKIE,
  timingSafeEqual,
} from "#lib/server/discord.ts";
import { redirect } from "@sveltejs/kit";
import type { RequestEvent } from "./$types";

export async function GET({
  cookies,
  platform,
  request,
  setHeaders,
  url,
}: RequestEvent) {
  setHeaders({ "Cache-Control": "no-store" });
  const clientIp = request.headers.get("cf-connecting-ip") || "local";
  if (!checkRateLimit(`complete:${clientIp}`, 20, 60_000)) {
    return new Response(null, { status: 429 });
  }

  const discordEnv = getDiscordEnv(platform, url);
  const storedState = cookies.get(STATE_COOKIE);
  const handoffToken = url.searchParams.get("handoff");
  const state = url.searchParams.get("state");

  cookies.delete(STATE_COOKIE, {
    httpOnly: true,
    secure: isSecureRequest(url),
    sameSite: "lax",
    path: "/",
  });

  if (
    !discordEnv ||
    !storedState ||
    !isValidHexToken(state) ||
    !isValidHexToken(handoffToken) ||
    !timingSafeEqual(state, storedState)
  ) {
    redirect(302, "/settings/general");
  }

  const handoff = await consumeHandoff(handoffToken, discordEnv);
  if (!handoff || !timingSafeEqual(handoff.state, state)) {
    redirect(302, "/settings/general");
  }

  await setSessionCookie(
    cookies,
    handoff.sessionId,
    discordEnv.sessionSecret,
    url,
  );
  redirect(302, "/settings/general");
}
