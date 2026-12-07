import {
  checkRateLimit,
  getDiscordEnv,
  isSecureRequest,
  STATE_COOKIE,
} from "#lib/server/discord.ts";
import { redirect } from "@sveltejs/kit";
import type { RequestHandler } from "./$types";

export const GET: RequestHandler = async ({
  cookies,
  platform,
  request,
  setHeaders,
  url,
}) => {
  setHeaders({ "Cache-Control": "no-store" });
  const clientIp = request.headers.get("cf-connecting-ip") || "local";
  if (!checkRateLimit(`login:${clientIp}`, 15, 60_000)) {
    return new Response(null, { status: 429 });
  }
  const discordEnv = getDiscordEnv(platform, url);
  if (!discordEnv) {
    return Response.json(
      { error: "Discord OAuth is not configured." },
      { status: 500 },
    );
  }

  const stateBytes = crypto.getRandomValues(new Uint8Array(24));
  const state = Array.from(stateBytes, (b) =>
    b.toString(16).padStart(2, "0"),
  ).join("");

  cookies.set(STATE_COOKIE, state, {
    httpOnly: true,
    secure: isSecureRequest(url),
    sameSite: "lax",
    path: "/",
    maxAge: 600,
  });

  const authorizeUrl = new URL("https://discord.com/oauth2/authorize");
  authorizeUrl.searchParams.set("client_id", discordEnv.clientId);
  authorizeUrl.searchParams.set("redirect_uri", discordEnv.redirectUri);
  authorizeUrl.searchParams.set("response_type", "code");
  authorizeUrl.searchParams.set(
    "scope",
    "openid identify sdk.social_layer_presence",
  );
  authorizeUrl.searchParams.set("state", state);

  redirect(302, authorizeUrl.toString(), { external: true });
};
