import {
  getDiscordEnv,
  isSecureRequest,
  saveSession,
  setSessionCookie,
  STATE_COOKIE,
  timingSafeEqual,
  type DiscordSession,
} from "#lib/server/discord.ts";
import { redirect } from "@sveltejs/kit";
import type { RequestHandler } from "./$types";

export const GET: RequestHandler = async ({
  cookies,
  platform,
  setHeaders,
  url,
}) => {
  setHeaders({ "Cache-Control": "no-store" });
  const discordEnv = getDiscordEnv(platform, url);
  const storedState = cookies.get(STATE_COOKIE);

  cookies.delete(STATE_COOKIE, {
    httpOnly: true,
    secure: isSecureRequest(url),
    sameSite: "lax",
    path: "/",
  });

  const code = url.searchParams.get("code");
  const state = url.searchParams.get("state");

  if (
    !discordEnv ||
    !code ||
    !state ||
    !storedState ||
    !timingSafeEqual(state, storedState)
  ) {
    redirect(302, "/settings/general");
  }

  try {
    const tokenRes = await fetch(`${discordEnv.apiBase}/oauth2/token`, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        client_id: discordEnv.clientId,
        client_secret: discordEnv.clientSecret,
        grant_type: "authorization_code",
        code,
        redirect_uri: discordEnv.redirectUri,
      }),
    });

    if (!tokenRes.ok) {
      redirect(302, "/settings/general");
    }

    const tokenData = (await tokenRes.json()) as {
      access_token?: string;
      refresh_token?: string;
      expires_in?: number;
    };

    if (!tokenData.access_token) {
      redirect(302, "/settings/general");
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
      redirect(302, "/settings/general");
    }

    const info = (await userRes.json()) as {
      sub?: string;
      id?: string;
      username?: string;
      preferred_username?: string;
      global_name?: string | null;
      nickname?: string;
      avatar?: string | null;
      picture?: string | null;
      user?: {
        id?: string;
        username?: string;
        global_name?: string | null;
        avatar?: string | null;
      };
    };

    const userId = info.user?.id ?? info.id ?? info.sub;
    if (!userId) {
      redirect(302, "/settings/general");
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

    const session: DiscordSession = {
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
    await setSessionCookie(cookies, sessionId, discordEnv.sessionSecret, url);
  } catch {
    redirect(302, "/settings/general");
  }

  redirect(302, "/settings/general");
};
