import type { Cookies } from "@sveltejs/kit";
import { env as workerEnv } from "cloudflare:workers";

export const SESSION_COOKIE = "obsidian_discord_session";
export const STATE_COOKIE = "obsidian_discord_state";

const SESSION_TTL_SECONDS = 60 * 60 * 24 * 30;
const SESSION_CACHE_TTL_MS = 60_000;
const REFRESH_BUFFER_MS = 5 * 60 * 1000;
const DEFAULT_API_BASE = "https://discord.com/api/v10";
const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const TOKEN_RE = /^[0-9a-f]{48}$/;

export interface DiscordUser {
  id: string;
  username: string;
  displayName: string;
  avatar: string | null;
}

export interface DiscordSession {
  access_token: string;
  refresh_token: string;
  expires_at: number;
  user: DiscordUser;
  headless_token?: string;
  updated_at?: number;
}

export interface DiscordEnv {
  kv: KVNamespace;
  clientId: string;
  clientSecret: string;
  sessionSecret: string;
  publicOrigin: string;
  redirectUri: string;
  allowedOrigins: string;
  apiBase: string;
}

export interface OAuthState {
  returnOrigin: string;
  redirectUri: string;
}

export interface Handoff {
  sessionId: string;
  state: string;
}

export interface TokenResponse {
  access_token?: string;
  refresh_token?: string;
  expires_in?: number;
}

export type RefreshResult =
  { ok: true; session: DiscordSession } | { ok: false; permanent: boolean };

const sessionCache = new Map<
  string,
  { session: DiscordSession; cachedAt: number }
>();
const inFlightRefreshes = new Map<string, Promise<RefreshResult>>();

function resolvePublicOrigin(
  configuredPublicOrigin: string | undefined,
  configuredRedirectUri: string | undefined,
  url: URL,
) {
  for (const candidate of [configuredPublicOrigin, configuredRedirectUri]) {
    if (!candidate) continue;
    try {
      const parsed = new URL(candidate);
      if (parsed.protocol === "https:") return parsed.origin;
    } catch {}
  }
  return url.origin;
}

function resolveRedirectUri(
  configured: string | undefined,
  publicOrigin: string,
  url: URL,
) {
  const isLocal = url.hostname === "localhost" || url.hostname === "127.0.0.1";
  if (isLocal) {
    if (configured) {
      try {
        const parsed = new URL(configured);
        if (
          parsed.hostname === "localhost" ||
          parsed.hostname === "127.0.0.1"
        ) {
          return parsed.toString();
        }
      } catch {}
    }
    return `${url.origin}/api/discord/callback`;
  }

  if (configured) {
    try {
      const parsed = new URL(configured);
      if (parsed.protocol === "https:") return parsed.toString();
    } catch {}
  }

  return `${publicOrigin}/api/discord/callback`;
}

function resolveApiBase(configured: string | undefined) {
  if (!configured) return DEFAULT_API_BASE;
  try {
    const parsed = new URL(configured);
    if (parsed.protocol !== "https:") return DEFAULT_API_BASE;
    return parsed.toString().replace(/\/+$/, "");
  } catch {
    return DEFAULT_API_BASE;
  }
}

export function getDiscordEnv(
  platform: App.Platform | undefined,
  url: URL,
): DiscordEnv | null {
  const source = platform?.env ?? workerEnv;
  const kv = source?.DISCORD_SESSIONS;
  const clientId = source?.DISCORD_CLIENT_ID;
  const clientSecret = source?.DISCORD_CLIENT_SECRET;
  const sessionSecret = source?.SESSION_SECRET;

  if (!kv || !clientId || !clientSecret || !sessionSecret) {
    return null;
  }

  const publicOrigin = resolvePublicOrigin(
    source?.DISCORD_PUBLIC_ORIGIN,
    source?.DISCORD_REDIRECT_URI,
    url,
  );
  const redirectUri = resolveRedirectUri(
    source?.DISCORD_REDIRECT_URI,
    publicOrigin,
    url,
  );
  const apiBase = resolveApiBase(source?.DISCORD_API_PROXY_URL);

  return {
    kv,
    clientId,
    clientSecret,
    sessionSecret,
    publicOrigin,
    redirectUri,
    allowedOrigins: source?.DISCORD_ALLOWED_ORIGINS?.trim() || "",
    apiBase,
  };
}

export function randomHexToken(byteLength = 24) {
  const bytes = crypto.getRandomValues(new Uint8Array(byteLength));
  return Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
}

export function isValidHexToken(value: unknown): value is string {
  return typeof value === "string" && TOKEN_RE.test(value);
}

export function isAllowedReturnOrigin(
  origin: string,
  discordEnv: DiscordEnv,
  currentUrl: URL,
) {
  let parsed: URL;
  try {
    parsed = new URL(origin);
  } catch {
    return false;
  }

  if (parsed.origin !== origin) return false;
  if (parsed.origin === currentUrl.origin) return true;
  if (parsed.protocol !== "https:") return false;

  const raw = discordEnv.allowedOrigins;
  if (!raw || raw === "*") return true;

  const entries = raw
    .split(",")
    .map((item) => item.trim().toLowerCase())
    .filter(Boolean);

  return entries.some((entry) => {
    if (entry === origin.toLowerCase()) return true;
    const hostPattern = entry.replace(/^https?:\/\//, "").replace(/\/.*$/, "");
    if (hostPattern.startsWith("*.")) {
      const suffix = hostPattern.slice(1);
      return (
        parsed.hostname.endsWith(suffix) &&
        parsed.hostname.length > suffix.length
      );
    }
    return parsed.hostname === hostPattern;
  });
}

export function isSecureRequest(url: URL) {
  return url.protocol === "https:";
}

export function verifySameOrigin(request: Request, url: URL) {
  const secFetchSite = request.headers.get("sec-fetch-site");
  if (secFetchSite === "cross-site") {
    return false;
  }

  const origin = request.headers.get("origin");
  if (origin && origin !== url.origin) {
    return false;
  }

  return true;
}

export function timingSafeEqual(a: string, b: string) {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}

function bytesToBase64(bytes: Uint8Array) {
  let binary = "";
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

function base64ToBytes(encoded: string) {
  const binary = atob(encoded);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

async function deriveKeyBytes(
  secret: string,
): Promise<Uint8Array<ArrayBuffer>> {
  if (/^[0-9a-f]{64}$/i.test(secret)) {
    const raw = new Uint8Array(32);
    for (let i = 0; i < 32; i++) {
      raw[i] = parseInt(secret.slice(i * 2, i * 2 + 2), 16);
    }
    return raw;
  }

  try {
    const decoded = base64ToBytes(secret);
    if (decoded.length === 32) return decoded;
  } catch {}

  return new Uint8Array(
    await crypto.subtle.digest("SHA-256", new TextEncoder().encode(secret)),
  );
}

async function importAesKey(secret: string) {
  const rawKey = await deriveKeyBytes(secret);
  return crypto.subtle.importKey("raw", rawKey, { name: "AES-GCM" }, false, [
    "encrypt",
    "decrypt",
  ]);
}

async function signSessionId(sessionId: string, secret: string) {
  const rawKey = await deriveKeyBytes(secret);
  const key = await crypto.subtle.importKey(
    "raw",
    rawKey,
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const sig = new Uint8Array(
    await crypto.subtle.sign(
      "HMAC",
      key,
      new TextEncoder().encode(`session:${sessionId}`),
    ),
  );
  let hex = "";
  for (let i = 0; i < 16; i++) {
    hex += sig[i].toString(16).padStart(2, "0");
  }
  return `${sessionId}.${hex}`;
}

async function verifySessionCookie(value: string | undefined, secret: string) {
  if (!value) return null;
  const dot = value.indexOf(".");
  if (dot === -1) return null;

  const sessionId = value.slice(0, dot);
  const providedSig = value.slice(dot + 1);
  if (!UUID_RE.test(sessionId) || !/^[0-9a-f]{32}$/.test(providedSig)) {
    return null;
  }

  const expected = await signSessionId(sessionId, secret);
  if (!timingSafeEqual(value, expected)) {
    return null;
  }
  return sessionId;
}

const rateBuckets = new Map<string, { count: number; resetAt: number }>();

export function checkRateLimit(
  key: string,
  maxRequests: number,
  windowMs: number,
) {
  const now = Date.now();
  const existing = rateBuckets.get(key);
  if (!existing || now >= existing.resetAt) {
    if (rateBuckets.size >= 2000) {
      const firstKey = rateBuckets.keys().next().value;
      if (firstKey !== undefined) rateBuckets.delete(firstKey);
    }
    rateBuckets.set(key, { count: 1, resetAt: now + windowMs });
    return true;
  }

  if (existing.count >= maxRequests) {
    return false;
  }

  existing.count += 1;
  return true;
}

function cacheSessionLocally(sessionId: string, session: DiscordSession) {
  if (sessionCache.size >= 500) {
    const firstKey = sessionCache.keys().next().value;
    if (firstKey !== undefined) sessionCache.delete(firstKey);
  }
  sessionCache.set(sessionId, {
    session,
    cachedAt: Date.now(),
  });
}

function getCachedSession(sessionId: string) {
  const cached = sessionCache.get(sessionId);
  if (!cached) return null;
  if (Date.now() - cached.cachedAt > SESSION_CACHE_TTL_MS) {
    sessionCache.delete(sessionId);
    return null;
  }
  return cached.session;
}

async function encryptJson(value: unknown, secret: string) {
  const key = await importAesKey(secret);
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const encoded = new TextEncoder().encode(JSON.stringify(value));
  const encrypted = new Uint8Array(
    await crypto.subtle.encrypt({ name: "AES-GCM", iv }, key, encoded),
  );
  return `${bytesToBase64(iv)}.${bytesToBase64(encrypted)}`;
}

async function decryptJson<T>(
  payload: string,
  secret: string,
): Promise<T | null> {
  const dotIndex = payload.indexOf(".");
  if (dotIndex === -1) return null;

  try {
    const iv = base64ToBytes(payload.slice(0, dotIndex));
    const ciphertext = base64ToBytes(payload.slice(dotIndex + 1));
    const key = await importAesKey(secret);
    const decrypted = await crypto.subtle.decrypt(
      { name: "AES-GCM", iv },
      key,
      ciphertext,
    );
    return JSON.parse(new TextDecoder().decode(decrypted));
  } catch {
    return null;
  }
}

async function decryptSession(payload: string, secret: string) {
  const parsed = await decryptJson<DiscordSession>(payload, secret);
  if (!parsed?.access_token || !parsed?.user?.id) {
    return null;
  }
  return parsed;
}

async function readSessionFromKv(
  sessionId: string,
  discordEnv: DiscordEnv,
): Promise<DiscordSession | null> {
  const stored = await discordEnv.kv.get(sessionId);
  if (!stored) {
    sessionCache.delete(sessionId);
    return null;
  }

  const kvSession = await decryptSession(stored, discordEnv.sessionSecret);
  if (!kvSession) return null;

  const local = getCachedSession(sessionId);
  if (local && (local.updated_at || 0) > (kvSession.updated_at || 0)) {
    return local;
  }

  return kvSession;
}

export async function saveOAuthState(
  state: string,
  payload: OAuthState,
  discordEnv: DiscordEnv,
) {
  const encrypted = await encryptJson(payload, discordEnv.sessionSecret);
  await discordEnv.kv.put(`oauth:${state}`, encrypted, {
    expirationTtl: 600,
  });
}

export async function consumeOAuthState(state: string, discordEnv: DiscordEnv) {
  if (!isValidHexToken(state)) return null;
  const key = `oauth:${state}`;
  const stored = await discordEnv.kv.get(key);
  if (!stored) return null;
  await discordEnv.kv.delete(key).catch(() => {});
  const parsed = await decryptJson<OAuthState>(
    stored,
    discordEnv.sessionSecret,
  );
  if (!parsed?.returnOrigin || !parsed?.redirectUri) return null;
  return parsed;
}

export async function saveHandoff(
  handoffToken: string,
  payload: Handoff,
  discordEnv: DiscordEnv,
) {
  const encrypted = await encryptJson(payload, discordEnv.sessionSecret);
  await discordEnv.kv.put(`handoff:${handoffToken}`, encrypted, {
    expirationTtl: 120,
  });
}

export async function consumeHandoff(
  handoffToken: string | null,
  discordEnv: DiscordEnv,
) {
  if (!isValidHexToken(handoffToken)) return null;
  const key = `handoff:${handoffToken}`;
  const stored = await discordEnv.kv.get(key);
  if (!stored) return null;
  await discordEnv.kv.delete(key).catch(() => {});
  const parsed = await decryptJson<Handoff>(stored, discordEnv.sessionSecret);
  if (!parsed?.sessionId || !parsed?.state) return null;
  return parsed;
}

export async function getDiscordStatus(
  cookies: Cookies,
  platform: App.Platform | undefined,
  url: URL,
) {
  const discordEnv = getDiscordEnv(platform, url);
  if (!discordEnv) {
    return { configured: false, connected: false, user: null };
  }

  const entry = await getSession(cookies, discordEnv);
  if (!entry) {
    return { configured: true, connected: false, user: null };
  }

  await setSessionCookie(
    cookies,
    entry.sessionId,
    discordEnv.sessionSecret,
    url,
  );

  return {
    configured: true,
    connected: true,
    user: entry.session.user,
  };
}

export async function getSession(cookies: Cookies, discordEnv: DiscordEnv) {
  const sessionId = await verifySessionCookie(
    cookies.get(SESSION_COOKIE),
    discordEnv.sessionSecret,
  );
  if (!sessionId) return null;

  const session = await readSessionFromKv(sessionId, discordEnv);
  if (!session) return null;

  return { sessionId, session };
}

export async function saveSession(
  sessionId: string,
  session: DiscordSession,
  discordEnv: DiscordEnv,
) {
  const stamped: DiscordSession = {
    ...session,
    updated_at: Date.now(),
  };
  cacheSessionLocally(sessionId, stamped);
  const encrypted = await encryptJson(stamped, discordEnv.sessionSecret);
  await discordEnv.kv.put(sessionId, encrypted, {
    expirationTtl: SESSION_TTL_SECONDS,
  });
  return stamped;
}

export async function setSessionCookie(
  cookies: Cookies,
  sessionId: string,
  secret: string,
  url: URL,
) {
  const signed = await signSessionId(sessionId, secret);
  cookies.set(SESSION_COOKIE, signed, {
    httpOnly: true,
    secure: isSecureRequest(url),
    sameSite: "lax",
    path: "/",
    maxAge: SESSION_TTL_SECONDS,
  });
}

export async function clearSession(
  cookies: Cookies,
  discordEnv: DiscordEnv | null,
  url: URL,
) {
  if (discordEnv) {
    const sessionId = await verifySessionCookie(
      cookies.get(SESSION_COOKIE),
      discordEnv.sessionSecret,
    );
    if (sessionId) {
      sessionCache.delete(sessionId);
      await discordEnv.kv.delete(sessionId).catch(() => {});
    }
  }
  cookies.delete(SESSION_COOKIE, {
    httpOnly: true,
    secure: isSecureRequest(url),
    sameSite: "lax",
    path: "/",
  });
}

async function requestTokenRefresh(
  session: DiscordSession,
  discordEnv: DiscordEnv,
): Promise<RefreshResult> {
  if (!session.refresh_token) {
    return { ok: false, permanent: true };
  }

  const body = new URLSearchParams({
    client_id: discordEnv.clientId,
    client_secret: discordEnv.clientSecret,
    grant_type: "refresh_token",
    refresh_token: session.refresh_token,
  });

  try {
    const res = await fetch(`${discordEnv.apiBase}/oauth2/token`, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body,
    });

    if (!res.ok) {
      let errorCode = "";
      try {
        const errData = await res.json<{ error?: string }>();
        errorCode = errData?.error || "";
      } catch {}

      const permanent =
        (res.status === 400 || res.status === 401) &&
        errorCode === "invalid_grant";

      return { ok: false, permanent };
    }

    const data = await res.json<TokenResponse>();
    if (!data?.access_token) {
      return { ok: false, permanent: false };
    }

    return {
      ok: true,
      session: {
        ...session,
        access_token: data.access_token,
        refresh_token: data.refresh_token || session.refresh_token,
        expires_at: Date.now() + (data.expires_in ?? 604800) * 1000,
      },
    };
  } catch {
    return { ok: false, permanent: false };
  }
}

export async function refreshDiscordToken(
  session: DiscordSession,
  discordEnv: DiscordEnv,
) {
  const result = await requestTokenRefresh(session, discordEnv);
  return result.ok ? result.session : null;
}

export async function refreshSession(
  sessionId: string,
  session: DiscordSession,
  discordEnv: DiscordEnv,
): Promise<RefreshResult> {
  const existing = inFlightRefreshes.get(sessionId);
  if (existing) return existing;

  const promise = (async (): Promise<RefreshResult> => {
    const result = await requestTokenRefresh(session, discordEnv);
    if (result.ok) {
      const saved = await saveSession(sessionId, result.session, discordEnv);
      return { ok: true, session: saved };
    }

    if (!result.permanent) {
      return { ok: false, permanent: false };
    }

    for (const delay of [0, 300]) {
      if (delay > 0) {
        await new Promise((resolve) => setTimeout(resolve, delay));
      }
      const latest = await readSessionFromKv(sessionId, discordEnv);
      if (
        latest &&
        (latest.refresh_token !== session.refresh_token ||
          latest.expires_at > session.expires_at)
      ) {
        return { ok: true, session: latest };
      }
    }

    return { ok: false, permanent: true };
  })().finally(() => {
    inFlightRefreshes.delete(sessionId);
  });

  inFlightRefreshes.set(sessionId, promise);
  return promise;
}

export function needsTokenRefresh(session: DiscordSession) {
  return Date.now() >= session.expires_at - REFRESH_BUFFER_MS;
}

export async function deleteHeadlessSession(
  session: DiscordSession,
  discordEnv: DiscordEnv,
) {
  if (!session.headless_token) return;
  try {
    await fetch(`${discordEnv.apiBase}/users/@me/headless-sessions/delete`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${session.access_token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ token: session.headless_token }),
    });
  } catch {}
}

export async function revokeDiscordToken(
  token: string,
  discordEnv: DiscordEnv,
) {
  try {
    await fetch(`${discordEnv.apiBase}/oauth2/token/revoke`, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        client_id: discordEnv.clientId,
        client_secret: discordEnv.clientSecret,
        token,
      }),
    });
  } catch {}
}
