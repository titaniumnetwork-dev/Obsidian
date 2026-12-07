import type { Cookies } from "@sveltejs/kit";
import { env as workerEnv } from "cloudflare:workers";

export const SESSION_COOKIE = "obsidian_discord_session";
export const STATE_COOKIE = "obsidian_discord_state";

const SESSION_TTL_SECONDS = 60 * 60 * 24 * 30;
const REFRESH_BUFFER_MS = 5 * 60 * 1000;
const DEFAULT_API_BASE = "https://discord.com/api/v10";
const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export interface DiscordUser {
  id: string;
  username: string;
  displayName?: string;
  avatar: string | null;
}

export interface DiscordSession {
  access_token: string;
  refresh_token: string;
  expires_at: number;
  headless_token?: string;
  user: DiscordUser;
}

export interface DiscordEnv {
  kv: KVNamespace;
  clientId: string;
  clientSecret: string;
  sessionSecret: string;
  redirectUri: string;
  apiBase: string;
}

function resolveApiBase(configured?: string): string {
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
  const source = (platform?.env ?? workerEnv) as Env | undefined;
  const kv = source?.DISCORD_SESSIONS;
  const clientId = source?.DISCORD_CLIENT_ID;
  const clientSecret = source?.DISCORD_CLIENT_SECRET;
  const sessionSecret = source?.SESSION_SECRET;

  if (!kv || !clientId || !clientSecret || !sessionSecret) {
    return null;
  }

  const redirectUri =
    source?.DISCORD_REDIRECT_URI || `${url.origin}/api/discord/callback`;
  const apiBase = resolveApiBase(source?.DISCORD_API_PROXY_URL);

  return {
    kv,
    clientId,
    clientSecret,
    sessionSecret,
    redirectUri,
    apiBase,
  };
}

export function isSecureRequest(url: URL): boolean {
  return url.protocol === "https:" || url.hostname !== "localhost";
}

export function verifySameOrigin(request: Request, url: URL): boolean {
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

export function timingSafeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}

function bytesToBase64(bytes: Uint8Array): string {
  let binary = "";
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

function base64ToBytes(encoded: string): Uint8Array {
  const binary = atob(encoded);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

async function deriveKeyBytes(secret: string): Promise<Uint8Array> {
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

async function importAesKey(secret: string): Promise<CryptoKey> {
  const rawKey = await deriveKeyBytes(secret);
  return crypto.subtle.importKey(
    "raw",
    rawKey as BufferSource,
    { name: "AES-GCM" },
    false,
    ["encrypt", "decrypt"],
  );
}

async function signSessionId(
  sessionId: string,
  secret: string,
): Promise<string> {
  const rawKey = await deriveKeyBytes(secret);
  const key = await crypto.subtle.importKey(
    "raw",
    rawKey as BufferSource,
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

async function verifySessionCookie(
  value: string | undefined,
  secret: string,
): Promise<string | null> {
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
): boolean {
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

async function encryptSession(
  session: DiscordSession,
  secret: string,
): Promise<string> {
  const key = await importAesKey(secret);
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const encoded = new TextEncoder().encode(JSON.stringify(session));
  const encrypted = new Uint8Array(
    await crypto.subtle.encrypt({ name: "AES-GCM", iv }, key, encoded),
  );
  return `${bytesToBase64(iv)}.${bytesToBase64(encrypted)}`;
}

async function decryptSession(
  payload: string,
  secret: string,
): Promise<DiscordSession | null> {
  const dotIndex = payload.indexOf(".");
  if (dotIndex === -1) return null;

  try {
    const iv = base64ToBytes(payload.slice(0, dotIndex));
    const ciphertext = base64ToBytes(payload.slice(dotIndex + 1));
    const key = await importAesKey(secret);
    const decrypted = await crypto.subtle.decrypt(
      { name: "AES-GCM", iv: iv as BufferSource },
      key,
      ciphertext as BufferSource,
    );
    const parsed = JSON.parse(new TextDecoder().decode(decrypted));
    if (!parsed?.access_token || !parsed?.user?.id) {
      return null;
    }
    return parsed as DiscordSession;
  } catch {
    return null;
  }
}

export async function getDiscordStatus(
  cookies: Cookies,
  platform: App.Platform | undefined,
  url: URL,
): Promise<{
  configured: boolean;
  connected: boolean;
  user: DiscordUser | null;
}> {
  const discordEnv = getDiscordEnv(platform, url);
  if (!discordEnv) {
    return { configured: false, connected: false, user: null };
  }

  const entry = await getSession(cookies, discordEnv);
  if (!entry) {
    return { configured: true, connected: false, user: null };
  }

  return {
    configured: true,
    connected: true,
    user: entry.session.user,
  };
}

export async function getSession(
  cookies: Cookies,
  discordEnv: DiscordEnv,
): Promise<{ sessionId: string; session: DiscordSession } | null> {
  const sessionId = await verifySessionCookie(
    cookies.get(SESSION_COOKIE),
    discordEnv.sessionSecret,
  );
  if (!sessionId) return null;

  const stored = await discordEnv.kv.get(sessionId);
  if (!stored) return null;

  const session = await decryptSession(stored, discordEnv.sessionSecret);
  if (!session) return null;

  return { sessionId, session };
}

export async function saveSession(
  sessionId: string,
  session: DiscordSession,
  discordEnv: DiscordEnv,
): Promise<void> {
  const encrypted = await encryptSession(session, discordEnv.sessionSecret);
  await discordEnv.kv.put(sessionId, encrypted, {
    expirationTtl: SESSION_TTL_SECONDS,
  });
}

export async function setSessionCookie(
  cookies: Cookies,
  sessionId: string,
  secret: string,
  url: URL,
): Promise<void> {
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
): Promise<void> {
  if (discordEnv) {
    const sessionId = await verifySessionCookie(
      cookies.get(SESSION_COOKIE),
      discordEnv.sessionSecret,
    );
    if (sessionId) {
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

export async function refreshDiscordToken(
  session: DiscordSession,
  discordEnv: DiscordEnv,
): Promise<DiscordSession | null> {
  if (!session.refresh_token) return null;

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
    if (!res.ok) return null;

    const data = (await res.json()) as {
      access_token?: string;
      refresh_token?: string;
      expires_in?: number;
    };
    if (!data.access_token) return null;

    return {
      ...session,
      access_token: data.access_token,
      refresh_token: data.refresh_token || session.refresh_token,
      expires_at: Date.now() + (data.expires_in ?? 604800) * 1000,
    };
  } catch {
    return null;
  }
}

export function needsTokenRefresh(session: DiscordSession): boolean {
  return Date.now() >= session.expires_at - REFRESH_BUFFER_MS;
}

export async function deleteHeadlessSession(
  session: DiscordSession,
  discordEnv: DiscordEnv,
): Promise<void> {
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
): Promise<void> {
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
