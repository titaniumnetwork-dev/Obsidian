import {
  checkRateLimit,
  consumeOAuthState,
  getDiscordEnv,
  isAllowedReturnOrigin,
  isSecureRequest,
  isValidHexToken,
  randomHexToken,
  saveHandoff,
  saveSession,
  setSessionCookie,
  STATE_COOKIE,
  timingSafeEqual,
  type TokenResponse,
} from "#lib/server/discord.ts";
import { redirect } from "@sveltejs/kit";
import type { RequestHandler } from "./$types";

interface DiscordUserFields {
  id?: string;
  username?: string;
  global_name?: string | null;
  avatar?: string | null;
}

interface DiscordUserInfo extends DiscordUserFields {
  user?: DiscordUserFields;
  sub?: string;
  preferred_username?: string;
  nickname?: string;
  picture?: string | null;
}

export const GET: RequestHandler = async ({
  cookies,
  platform,
  request,
  setHeaders,
  url,
}) => {
  setHeaders({ "Cache-Control": "no-store" });
  const clientIp = request.headers.get("cf-connecting-ip") || "local";
  if (!checkRateLimit(`callback:${clientIp}`, 20, 60_000)) {
    return new Response(null, { status: 429 });
  }

  const discordEnv = getDiscordEnv(platform, url);
  const storedState = cookies.get(STATE_COOKIE);
  const code = url.searchParams.get("code");
  const state = url.searchParams.get("state");

  cookies.delete(STATE_COOKIE, {
    httpOnly: true,
    secure: isSecureRequest(url),
    sameSite: "lax",
    path: "/",
  });

  if (!discordEnv || !code || !isValidHexToken(state)) {
    redirect(302, "/settings/general");
  }

  const oauthState = await consumeOAuthState(state, discordEnv);
  if (
    !oauthState ||
    !isAllowedReturnOrigin(oauthState.returnOrigin, discordEnv, url)
  ) {
    redirect(302, "/settings/general");
  }

  const isSameOrigin = oauthState.returnOrigin === url.origin;
  if (isSameOrigin && (!storedState || !timingSafeEqual(state, storedState))) {
    redirect(302, "/settings/general");
  }

  let handoffUrl: string | null = null;

  try {
    const tokenRes = await fetch(`${discordEnv.apiBase}/oauth2/token`, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        client_id: discordEnv.clientId,
        client_secret: discordEnv.clientSecret,
        grant_type: "authorization_code",
        code,
        redirect_uri: oauthState.redirectUri,
      }),
    });

    if (!tokenRes.ok) {
      redirect(302, `${oauthState.returnOrigin}/settings/general`, {
        external: true,
      });
    }

    const tokenData = await tokenRes.json<TokenResponse>();
    if (!tokenData?.access_token) {
      redirect(302, `${oauthState.returnOrigin}/settings/general`, {
        external: true,
      });
    }

    let userRes = await fetch(`${discordEnv.apiBase}/users/@me`, {
      headers: { Authorization: `Bearer ${tokenData.access_token}` },
    });

    if (!userRes.ok) {
      userRes = await fetch(`${discordEnv.apiBase}/oauth2/userinfo`, {
        headers: { Authorization: `Bearer ${tokenData.access_token}` },
      });
    }

    if (!userRes.ok) {
      redirect(302, `${oauthState.returnOrigin}/settings/general`, {
        external: true,
      });
    }

    const info = await userRes.json<DiscordUserInfo>();
    const userId = info?.user?.id ?? info?.id ?? info?.sub;
    if (!userId) {
      redirect(302, `${oauthState.returnOrigin}/settings/general`, {
        external: true,
      });
    }

    const username =
      info.user?.username ??
      info.username ??
      info.preferred_username ??
      "Discord User";
    const displayName =
      info.user?.global_name ?? info.global_name ?? info.nickname ?? username;
    const rawAvatar = info.user?.avatar ?? info.avatar ?? info.picture ?? null;
    const avatar =
      rawAvatar && !rawAvatar.startsWith("http")
        ? `https://cdn.discordapp.com/avatars/${userId}/${rawAvatar}.${rawAvatar.startsWith("a_") ? "gif" : "png"}`
        : rawAvatar;

    const session = {
      access_token: tokenData.access_token,
      refresh_token: tokenData.refresh_token || "",
      expires_at: Date.now() + (tokenData.expires_in ?? 604800) * 1000,
      user: {
        id: userId,
        username,
        displayName,
        avatar,
      },
    };

    const sessionId = crypto.randomUUID();
    await saveSession(sessionId, session, discordEnv);

    if (isSameOrigin) {
      await setSessionCookie(cookies, sessionId, discordEnv.sessionSecret, url);
    } else {
      const handoffToken = randomHexToken(24);
      await saveHandoff(handoffToken, { sessionId, state }, discordEnv);
      const target = new URL("/api/discord/complete", oauthState.returnOrigin);
      target.searchParams.set("handoff", handoffToken);
      target.searchParams.set("state", state);
      handoffUrl = target.toString();
    }
  } catch (err) {
    if (
      err &&
      typeof err === "object" &&
      "status" in err &&
      "location" in err
    ) {
      throw err;
    }
    redirect(302, `${oauthState.returnOrigin}/settings/general`, {
      external: true,
    });
  }

  if (handoffUrl) {
    redirect(302, handoffUrl, { external: true });
  }

  redirect(302, "/settings/general");
};
