import { ISOLATION_HEADERS } from "#lib/isolationHeaders.ts";
import { matchesDomains } from "#lib/site.ts";

const FOLDERS: Record<string, string> = {
  h: "html",
  f: "flash",
  e: "emulation",
};
const GAME_PATH_RE =
  /^\/cdn\/(?:assets\/(html|flash|emulation)|m\/([hfe]))\/([^/]+\/[^/]+\/.+)$/;
const WORKER_ONLY_RE = /(?:\/|\.html?|\.loader\.js|\/Build\/[^/]+\.json)$/i;
const RANGE_RE = /^bytes=\d+-\d*$/;
const BLOCKED_STATUSES = new Set([401, 403, 407, 429, 451]);
const TIMEOUT_MS = 6000;
const RETRY_AFTER_MS = 5 * 60 * 1000;

let unavailableUntil = 0;

export function getGameCdn(hostname: string) {
  const origin = import.meta.env.PUBLIC_GAME_CDN?.trim().replace(/\/+$/, "");
  if (!origin) return "";
  const domains = import.meta.env.PUBLIC_GAME_CDN_DOMAINS?.trim() || "*";
  return matchesDomains(hostname, domains) ? origin : "";
}

export async function fetchFromGameCdn(
  origin: string,
  request: Request,
  pathname: string,
) {
  if (!origin || Date.now() < unavailableUntil) return null;

  const match = pathname.match(GAME_PATH_RE);
  if (!match || WORKER_ONLY_RE.test(pathname)) return null;

  const range = request.headers.get("range");
  if (range && !RANGE_RE.test(range)) return null;

  const controller = new AbortController();
  const abort = () => controller.abort();
  request.signal.addEventListener("abort", abort);
  const timer = setTimeout(abort, TIMEOUT_MS);

  try {
    const folder = match[1] ?? FOLDERS[match[2]];
    const response = await fetch(`${origin}/${folder}/${match[3]}`, {
      credentials: "omit",
      redirect: "error",
      headers: range ? { range } : {},
      signal: controller.signal,
    });
    const isFile = response.status === 200 || response.status === 206;
    const type = response.headers.get("content-type") || "";
    if (!isFile || /^text\/html\b/i.test(type)) {
      if (BLOCKED_STATUSES.has(response.status) || response.status >= 500) {
        unavailableUntil = Date.now() + RETRY_AFTER_MS;
      }
      await response.body?.cancel();
      return null;
    }

    const headers = new Headers(response.headers);
    if (headers.has("content-encoding")) {
      headers.delete("content-encoding");
      headers.delete("content-length");
    }
    for (const [name, value] of Object.entries(ISOLATION_HEADERS)) {
      headers.set(name, value);
    }
    return new Response(response.body, { status: response.status, headers });
  } catch {
    if (!request.signal.aborted) {
      unavailableUntil = Date.now() + RETRY_AFTER_MS;
    }
    return null;
  } finally {
    clearTimeout(timer);
  }
}
