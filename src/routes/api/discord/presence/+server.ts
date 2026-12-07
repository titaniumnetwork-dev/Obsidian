import { getCatalog } from "#lib/catalog.js";
import {
  checkRateLimit,
  clearSession,
  getDiscordEnv,
  getSession,
  needsTokenRefresh,
  refreshDiscordToken,
  saveSession,
  verifySameOrigin,
  type DiscordEnv,
  type DiscordSession,
} from "#lib/server/discord.ts";
import type { RequestHandler } from "./$types";

interface PresencePayload {
  slug?: unknown;
  name?: unknown;
  details?: unknown;
  state?: unknown;
  imageUrl?: unknown;
  startTimestamp?: unknown;
}

interface CatalogEntry {
  id: string;
  title: string;
  developer?: string;
  type?: string;
}

const PUBLIC_ORIGIN = "https://playobsidian.com";
const SLUG_RE = /^[a-z0-9-]+$/i;

function sanitizeText(value: unknown, maxLength = 128): string | undefined {
  if (typeof value !== "string") return undefined;
  const trimmed = value.trim();
  if (!trimmed) return undefined;
  return trimmed.slice(0, maxLength);
}

function sanitizeHttpsUrl(value: unknown): string | undefined {
  if (typeof value !== "string") return undefined;
  try {
    const parsed = new URL(value);
    if (parsed.protocol !== "https:") return undefined;
    return parsed.toString().slice(0, 512);
  } catch {
    return undefined;
  }
}

function sanitizeTimestamp(value: unknown): number | undefined {
  if (typeof value !== "number" || !Number.isFinite(value)) return undefined;
  const ts = Math.floor(value);
  if (ts <= 0 || ts > Date.now() + 60_000) return undefined;
  return ts;
}

function buildHeadlessBody(
  session: DiscordSession,
  discordEnv: DiscordEnv,
  activityName: string,
  details: string | undefined,
  state: string | undefined,
  largeImage: string | undefined,
  storeUrl: string | undefined,
  startTimestamp: number | undefined,
  includeButtons = true,
) {
  const activity: Record<string, unknown> = {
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

  const body: Record<string, unknown> = { activities: [activity] };
  if (session.headless_token) {
    body.token = session.headless_token;
  }
  return body;
}

async function sendHeadlessSession(
  session: DiscordSession,
  discordEnv: DiscordEnv,
  body: Record<string, unknown>,
): Promise<Response> {
  return fetch(`${discordEnv.apiBase}/users/@me/headless-sessions`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${session.access_token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(body),
  });
}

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

  if (!checkRateLimit(`presence:${entry.sessionId}`, 12, 60_000)) {
    return Response.json({ ok: false, rateLimited: true }, { status: 429 });
  }

  const contentLength = Number(request.headers.get("content-length") || 0);
  if (contentLength > 4096) {
    return Response.json({ ok: false }, { status: 413 });
  }

  let bodyInput: PresencePayload;
  try {
    const parsed = await request.json();
    if (
      typeof parsed !== "object" ||
      parsed === null ||
      Array.isArray(parsed)
    ) {
      return Response.json({ ok: false }, { status: 400 });
    }
    bodyInput = parsed as PresencePayload;
  } catch {
    return Response.json({ ok: false }, { status: 400 });
  }

  let currentSession = entry.session;
  let needsSave = false;
  if (needsTokenRefresh(currentSession)) {
    const refreshed = await refreshDiscordToken(currentSession, discordEnv);
    if (!refreshed) {
      await clearSession(cookies, discordEnv, url);
      return Response.json({ connected: false });
    }
    currentSession = refreshed;
    needsSave = true;
  }

  const rawSlug = sanitizeText(bodyInput.slug, 64);
  const validSlug = rawSlug && SLUG_RE.test(rawSlug) ? rawSlug : undefined;

  let trustedGame: CatalogEntry | undefined;
  if (validSlug) {
    try {
      const catalog = (await getCatalog(platform, url)) as CatalogEntry[];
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
    ? `${PUBLIC_ORIGIN}/cdn/assets/assets/${trustedGame.id}/icon.webp`
    : sanitizeHttpsUrl(bodyInput.imageUrl);
  const storeUrl = trustedGame
    ? `${PUBLIC_ORIGIN}/store/${trustedGame.id}`
    : undefined;
  const startTimestamp = sanitizeTimestamp(bodyInput.startTimestamp);

  try {
    let payload = buildHeadlessBody(
      currentSession,
      discordEnv,
      activityName,
      details,
      state,
      largeImage,
      storeUrl,
      startTimestamp,
    );
    let discordRes = await sendHeadlessSession(
      currentSession,
      discordEnv,
      payload,
    );

    if (discordRes.status === 401) {
      const refreshed = await refreshDiscordToken(currentSession, discordEnv);
      if (!refreshed) {
        await clearSession(cookies, discordEnv, url);
        return Response.json({ connected: false });
      }
      currentSession = refreshed;
      needsSave = true;
      payload = buildHeadlessBody(
        currentSession,
        discordEnv,
        activityName,
        details,
        state,
        largeImage,
        storeUrl,
        startTimestamp,
      );
      discordRes = await sendHeadlessSession(
        currentSession,
        discordEnv,
        payload,
      );
      if (discordRes.status === 401) {
        await clearSession(cookies, discordEnv, url);
        return Response.json({ connected: false });
      }
    }

    if (discordRes.status === 400 && storeUrl) {
      await discordRes.body?.cancel();
      payload = buildHeadlessBody(
        currentSession,
        discordEnv,
        activityName,
        details,
        state,
        largeImage,
        storeUrl,
        startTimestamp,
        false,
      );
      discordRes = await sendHeadlessSession(
        currentSession,
        discordEnv,
        payload,
      );
    }

    if (discordRes.status === 429) {
      let retryAfter: number | undefined;
      try {
        const rateData = (await discordRes.json()) as { retry_after?: number };
        retryAfter = rateData.retry_after;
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

    const resData = (await discordRes.json()) as { token?: string };
    if (resData.token && resData.token !== currentSession.headless_token) {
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
    return Response.json({ ok: false });
  }
};
