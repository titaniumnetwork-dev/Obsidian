import { getCatalog } from "#lib/catalog.js";
import {
  checkRateLimit,
  clearSession,
  getDiscordEnv,
  getSession,
  needsTokenRefresh,
  refreshSession,
  saveSession,
  setSessionCookie,
  verifySameOrigin,
} from "#lib/server/discord.js";

const SLUG_RE = /^[a-z0-9-]+$/i;

function sanitizeText(value, maxLength = 128) {
  if (typeof value !== "string") return undefined;
  const trimmed = value.trim();
  if (!trimmed) return undefined;
  return trimmed.slice(0, maxLength);
}

function sanitizeHttpsUrl(value) {
  if (typeof value !== "string") return undefined;
  try {
    const parsed = new URL(value);
    if (parsed.protocol !== "https:") return undefined;
    return parsed.toString().slice(0, 512);
  } catch {
    return undefined;
  }
}

function sanitizeTimestamp(value) {
  if (typeof value !== "number" || !Number.isFinite(value)) return undefined;
  const ts = Math.floor(value);
  if (ts <= 0 || ts > Date.now() + 60_000) return undefined;
  return ts;
}

function buildHeadlessBody(
  session,
  discordEnv,
  activityName,
  details,
  state,
  largeImage,
  storeUrl,
  startTimestamp,
  includeButtons = true,
) {
  const activity = {
    type: 0,
    name: activityName,
    application_id: discordEnv.clientId,
    platform: "desktop",
  };

  if (details) activity.details = details;
  if (state) activity.state = state;
  if (startTimestamp !== undefined) {
    activity.timestamps = { start: startTimestamp };
  }
  if (largeImage) {
    activity.assets = {
      large_image: largeImage,
      large_text: activityName,
    };
  }
  if (includeButtons && storeUrl) {
    activity.buttons = [
      {
        label: "Play on Obsidian",
        url: storeUrl,
      },
    ];
  }

  const body = { activities: [activity] };
  if (session.headless_token) {
    body.token = session.headless_token;
  }
  return body;
}

async function sendHeadlessSession(session, discordEnv, body) {
  return fetch(`${discordEnv.apiBase}/users/@me/headless-sessions`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${session.access_token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(body),
  });
}

export async function POST({ cookies, platform, request, setHeaders, url }) {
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

  if (!checkRateLimit(`presence:${entry.sessionId}`, 12, 60_000)) {
    return Response.json({ ok: false, rateLimited: true }, { status: 429 });
  }

  const contentLength = Number(request.headers.get("content-length") || 0);
  if (contentLength > 4096) {
    return Response.json({ ok: false }, { status: 413 });
  }

  let bodyInput;
  try {
    const parsed = await request.json();
    if (
      typeof parsed !== "object" ||
      parsed === null ||
      Array.isArray(parsed)
    ) {
      return Response.json({ ok: false }, { status: 400 });
    }
    bodyInput = parsed;
  } catch {
    return Response.json({ ok: false }, { status: 400 });
  }

  let currentSession = entry.session;
  let needsSave = false;

  if (needsTokenRefresh(currentSession)) {
    const refreshed = await refreshSession(
      entry.sessionId,
      currentSession,
      discordEnv,
    );
    if (refreshed.ok) {
      currentSession = refreshed.session;
      await setSessionCookie(
        cookies,
        entry.sessionId,
        discordEnv.sessionSecret,
        url,
      );
    } else if (refreshed.permanent) {
      await clearSession(cookies, discordEnv, url);
      return Response.json({ connected: false });
    } else {
      return Response.json({ ok: false });
    }
  }

  const rawSlug = sanitizeText(bodyInput.slug, 64);
  const validSlug = rawSlug && SLUG_RE.test(rawSlug) ? rawSlug : undefined;

  let trustedGame;
  if (validSlug) {
    try {
      const catalog = await getCatalog(platform, url);
      trustedGame = catalog.find((item) => item.id === validSlug);
    } catch {}
  }

  const activityName = trustedGame
    ? trustedGame.title.slice(0, 128)
    : sanitizeText(bodyInput.name);
  if (!activityName) {
    return Response.json({ ok: false }, { status: 400 });
  }

  const details = trustedGame
    ? sanitizeText(trustedGame.developer)
    : sanitizeText(bodyInput.details);
  const state = trustedGame ? undefined : sanitizeText(bodyInput.state);
  const largeImage = trustedGame
    ? `${discordEnv.publicOrigin}/cdn/assets/assets/${trustedGame.id}/icon.webp`
    : sanitizeHttpsUrl(bodyInput.imageUrl);
  const storeUrl = trustedGame
    ? `${discordEnv.publicOrigin}/store/${trustedGame.id}`
    : undefined;
  const startTimestamp = sanitizeTimestamp(bodyInput.startTimestamp);

  const makePayload = (includeButtons = true) =>
    buildHeadlessBody(
      currentSession,
      discordEnv,
      activityName,
      details,
      state,
      largeImage,
      storeUrl,
      startTimestamp,
      includeButtons,
    );

  try {
    let discordRes = await sendHeadlessSession(
      currentSession,
      discordEnv,
      makePayload(true),
    );

    if (discordRes.status === 401 && currentSession.headless_token) {
      await discordRes.body?.cancel();
      currentSession = { ...currentSession, headless_token: undefined };
      needsSave = true;
      discordRes = await sendHeadlessSession(
        currentSession,
        discordEnv,
        makePayload(true),
      );
    }

    if (discordRes.status === 401) {
      await discordRes.body?.cancel();
      const refreshed = await refreshSession(
        entry.sessionId,
        currentSession,
        discordEnv,
      );
      if (!refreshed.ok) {
        if (refreshed.permanent) {
          await clearSession(cookies, discordEnv, url);
          return Response.json({ connected: false });
        }
        if (needsSave) {
          await saveSession(entry.sessionId, currentSession, discordEnv);
        }
        return Response.json({ ok: false });
      }

      currentSession = { ...refreshed.session, headless_token: undefined };
      needsSave = true;
      await setSessionCookie(
        cookies,
        entry.sessionId,
        discordEnv.sessionSecret,
        url,
      );
      discordRes = await sendHeadlessSession(
        currentSession,
        discordEnv,
        makePayload(true),
      );

      if (discordRes.status === 401) {
        await discordRes.body?.cancel();
        if (needsSave) {
          await saveSession(entry.sessionId, currentSession, discordEnv);
        }
        return Response.json({ ok: false });
      }
    }

    if (discordRes.status === 400 && currentSession.headless_token) {
      await discordRes.body?.cancel();
      currentSession = { ...currentSession, headless_token: undefined };
      needsSave = true;
      discordRes = await sendHeadlessSession(
        currentSession,
        discordEnv,
        makePayload(true),
      );
    }

    if (discordRes.status === 400 && storeUrl) {
      await discordRes.body?.cancel();
      discordRes = await sendHeadlessSession(
        currentSession,
        discordEnv,
        makePayload(false),
      );
    }

    if (discordRes.status === 429) {
      let retryAfter;
      try {
        const rateData = await discordRes.json();
        retryAfter = rateData?.retry_after;
      } catch {
        const headerRetry = discordRes.headers.get("Retry-After");
        if (headerRetry) retryAfter = Number(headerRetry);
      }
      if (needsSave) {
        await saveSession(entry.sessionId, currentSession, discordEnv);
      }
      return Response.json({
        ok: false,
        rateLimited: true,
        retryAfter,
      });
    }

    if (!discordRes.ok) {
      await discordRes.body?.cancel();
      if (needsSave) {
        await saveSession(entry.sessionId, currentSession, discordEnv);
      }
      return Response.json({ ok: false });
    }

    const resData = await discordRes.json();
    if (resData?.token && resData.token !== currentSession.headless_token) {
      currentSession = {
        ...currentSession,
        headless_token: resData.token,
      };
      needsSave = true;
    }
    if (needsSave) {
      await saveSession(entry.sessionId, currentSession, discordEnv);
    }

    return Response.json({ ok: true });
  } catch {
    if (needsSave) {
      await saveSession(entry.sessionId, currentSession, discordEnv).catch(
        () => {},
      );
    }
    return Response.json({ ok: false });
  }
}
