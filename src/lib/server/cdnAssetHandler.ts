import { createCacheKeys, getCache, ISOLATION_HEADERS } from "#lib/cache.ts";
import { error, type RequestEvent } from "@sveltejs/kit";
import { env, waitUntil } from "cloudflare:workers";

const MAX_CACHEABLE_BYTES = 15 * 1024 * 1024;
const REWRITE_BATCH_CHARS = 256 * 1024;
const MAX_URL_CHARS = 4096;
const UNITY_EXTENSION = ".unityweb";
const URL_DELIMITERS = new Set(" \t\r\n\"'`<>");
const ALIAS_SEGMENTS: Record<string, string> = {
  h: "html",
  f: "flash",
  e: "emulation",
};
const EMBED_CSP =
  "default-src 'self' 'unsafe-inline' 'unsafe-eval' 'wasm-unsafe-eval' blob: data: filesystem:; " +
  "script-src 'self' 'unsafe-inline' 'unsafe-eval' 'wasm-unsafe-eval' blob: data:; " +
  "worker-src 'self' blob:; " +
  "connect-src 'self' blob: data:;";
const SEC_HEADERS = ISOLATION_HEADERS;
const VERSIONED_PATH_RE = /^(?:html|flash|emulation)\/[^/]+\/[^/]+\//;

type AssetEvent = Pick<RequestEvent, "request" | "platform"> & {
  params: { path?: string };
};

type Method = "GET" | "HEAD";

export function resolveCdnAliasPath(rawPath: string | undefined) {
  const cleaned = (rawPath || "").replace(/^\/+/, "");
  if (!cleaned) return "";

  const slashIndex = cleaned.indexOf("/");
  if (slashIndex === -1) {
    return ALIAS_SEGMENTS[cleaned] ?? cleaned;
  }

  const head = cleaned.slice(0, slashIndex);
  const rest = cleaned.slice(slashIndex);
  return (ALIAS_SEGMENTS[head] ?? head) + rest;
}

function isSafeAssetPath(assetPath: string) {
  if (!assetPath || assetPath.length > 512) return false;
  if (
    assetPath.includes("\0") ||
    assetPath.includes("\\") ||
    assetPath.includes("//")
  ) {
    return false;
  }
  const segments = assetPath.split("/");
  return !segments.some((seg) => !seg || seg === "." || seg === "..");
}

function applySecurityHeaders(headers: Headers) {
  for (const [name, value] of Object.entries(SEC_HEADERS)) {
    headers.set(name, value);
  }
}

function setCommonHeaders(
  headers: Headers,
  object: R2Object,
  cleanPath: string,
) {
  const contentType =
    object.httpMetadata?.contentType || "application/octet-stream";
  headers.set("Content-Type", contentType);
  if (object.httpMetadata?.contentEncoding) {
    headers.set("Content-Encoding", object.httpMetadata.contentEncoding);
  }
  if (object.httpEtag) {
    headers.set("ETag", object.httpEtag);
  }
  if (object.uploaded) {
    headers.set("Last-Modified", object.uploaded.toUTCString());
  }
  headers.set(
    "Cache-Control",
    VERSIONED_PATH_RE.test(cleanPath)
      ? "public, max-age=2592000, immutable"
      : "public, max-age=86400, s-maxage=604800, stale-while-revalidate=86400",
  );
  headers.set("Accept-Ranges", "bytes");
  applySecurityHeaders(headers);

  const isEmbeddedHtml =
    cleanPath.startsWith("html/") &&
    (contentType.toLowerCase().includes("text/html") ||
      /\.html?$/i.test(cleanPath));
  if (isEmbeddedHtml) {
    headers.set("Content-Security-Policy", EMBED_CSP);
  }
}

function shouldRewriteUnityRefs(cleanPath: string, contentType: string | null) {
  if (!cleanPath.startsWith("html/")) return false;
  if ((contentType || "").toLowerCase().includes("text/html")) return true;
  if (/\.(?:html?|loader\.js)$/i.test(cleanPath)) return true;
  return /(?:^|\/)Build\/[^/]+\.json$/i.test(cleanPath);
}

function decodeR2Text(object: R2ObjectBody): ReadableStream<string> {
  const encoding = (object.httpMetadata?.contentEncoding || "").toLowerCase();
  let stream: ReadableStream = object.body;
  if (
    (encoding === "gzip" || encoding === "deflate") &&
    typeof DecompressionStream === "function"
  ) {
    stream = stream.pipeThrough(new DecompressionStream(encoding));
  }
  return stream.pipeThrough(new TextDecoderStream());
}

const BIN_FALLBACK_RE =
  /^(.*)\.bin((?:\d+|\.(?:part|chunk)\d+|\.\d+|_\d+|-part\d+)?)$/i;

function rewriteUnityRefs(text: string) {
  return text.replace(
    /(https?:\/\/[^\s"'`<>]*)?\.unityweb/gi,
    (full: string, externalUrl: string | undefined) =>
      externalUrl ? full : ".bin",
  );
}

function findRewriteBoundary(text: string) {
  const earliest = text.length - MAX_URL_CHARS;
  for (let i = text.length - 1; i >= earliest; i--) {
    if (URL_DELIMITERS.has(text[i])) return i + 1;
  }
  const dot = text.lastIndexOf(".", earliest - 1);
  return dot !== -1 && earliest - dot < UNITY_EXTENSION.length ? dot : earliest;
}

function createUnityRefRewriter() {
  let pending = "";
  return new TransformStream<string, string>({
    transform(chunk, controller) {
      pending += chunk;
      if (pending.length < REWRITE_BATCH_CHARS) return;
      const boundary = findRewriteBoundary(pending);
      controller.enqueue(rewriteUnityRefs(pending.slice(0, boundary)));
      pending = pending.slice(boundary);
    },
    flush(controller) {
      if (pending) controller.enqueue(rewriteUnityRefs(pending));
    },
  });
}

function getFallbackKeys(cleanPath: string) {
  const match = cleanPath.match(BIN_FALLBACK_RE);
  if (!match) {
    return [cleanPath];
  }

  const [, stem, suffix = ""] = match;
  if (suffix) {
    return [cleanPath, `${stem}.unityweb${suffix}`];
  }
  if (cleanPath.startsWith("flash/")) {
    return [cleanPath, `${stem}.swf`, `${stem}.unityweb`];
  }
  return [cleanPath, `${stem}.unityweb`, `${stem}.swf`];
}

async function fetchWithFallbacks(
  bucket: R2Bucket,
  cleanPath: string,
  method: "get" | "head",
  getOptions?: R2GetOptions,
): Promise<{ object: R2Object | R2ObjectBody | null; resolvedKey: string }> {
  for (const key of getFallbackKeys(cleanPath)) {
    const object =
      method === "head"
        ? await bucket.head(key)
        : await bucket.get(key, getOptions);
    if (object) {
      return { object, resolvedKey: key };
    }
  }
  return { object: null, resolvedKey: cleanPath };
}

function textResponse(
  status: number,
  message: string,
  headOnly: boolean,
  extraHeaders: Record<string, string> = {},
) {
  return new Response(headOnly ? null : message, {
    status,
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      ...SEC_HEADERS,
      ...extraHeaders,
    },
  });
}

function notFoundResponse(
  cache: Cache | null,
  putKey: Request | null,
  headOnly: boolean,
) {
  const res = textResponse(404, "Asset not found", false, {
    "Cache-Control": "public, max-age=3600, s-maxage=3600",
  });
  if (cache && putKey) {
    try {
      waitUntil(cache.put(putKey, res.clone()).catch(() => {}));
    } catch {}
  }
  if (headOnly) {
    return new Response(null, { status: 404, headers: res.headers });
  }
  return res;
}

function canUseCache(request: Request, method: Method) {
  if (
    request.headers.has("If-Range") ||
    request.headers.has("If-Match") ||
    request.headers.has("If-Unmodified-Since")
  ) {
    return false;
  }
  return method !== "HEAD" || !request.headers.has("Range");
}

function matchesIfRange(ifRange: string | null, object: R2Object | null) {
  const value = ifRange?.trim();
  if (!value || !object || value.startsWith("W/")) return false;
  if (value.startsWith('"')) {
    return Boolean(
      object.httpEtag &&
      !object.httpEtag.startsWith("W/") &&
      value === object.httpEtag,
    );
  }
  const sinceMs = Date.parse(value);
  if (Number.isNaN(sinceMs) || !object.uploaded) return false;
  return (
    Math.floor(object.uploaded.getTime() / 1000) === Math.floor(sinceMs / 1000)
  );
}

function prepareRequest(
  { request, platform, params }: AssetEvent,
  method: Method,
  resolveKey: (path: string | undefined) => string,
) {
  const cleanPath = resolveKey(params.path);
  const cache = getCache(platform);

  if (!cleanPath) {
    const { putKey } = createCacheKeys("/cdn/assets/", request, platform);
    return {
      earlyResponse: notFoundResponse(cache, putKey, method === "HEAD"),
    } as const;
  }

  if (!isSafeAssetPath(cleanPath)) {
    return {
      earlyResponse: textResponse(400, "Invalid asset path", method === "HEAD"),
    } as const;
  }

  const { putKey, matchKey } = createCacheKeys(
    `/cdn/assets/${cleanPath}`,
    request,
    platform,
  );
  const bucket = platform?.env?.FILES ?? env?.FILES;

  return {
    earlyResponse: null,
    cleanPath,
    cache,
    putKey,
    matchKey,
    bucket,
  } as const;
}

export function createCdnAssetHandlers(
  resolveKey = (path: string | undefined) => (path || "").replace(/^\/+/, ""),
) {
  async function HEAD(event: AssetEvent) {
    const { request } = event;
    const ctx = prepareRequest(event, "HEAD", resolveKey);
    if (ctx.earlyResponse) return ctx.earlyResponse;

    const { cleanPath, cache, putKey, matchKey, bucket } = ctx;
    if (cache && canUseCache(request, "HEAD")) {
      try {
        const cached = await cache.match(matchKey);
        if (cached) {
          await cached.body?.cancel();
          return new Response(null, {
            status: cached.status,
            headers: cached.headers,
          });
        }
      } catch {}
    }

    if (!bucket) error(500, "R2 binding not found");

    let object: R2Object | null;
    try {
      ({ object } = await fetchWithFallbacks(bucket, cleanPath, "head"));
    } catch {
      return textResponse(502, "R2 upstream error", true);
    }

    if (!object) return notFoundResponse(cache, putKey, true);

    const headers = new Headers();
    setCommonHeaders(headers, object, cleanPath);
    headers.set("Content-Length", object.size.toString());
    return new Response(null, { headers });
  }

  async function GET(event: AssetEvent) {
    const { request } = event;
    const ctx = prepareRequest(event, "GET", resolveKey);
    if (ctx.earlyResponse) return ctx.earlyResponse;

    const { cleanPath, cache, putKey, matchKey, bucket } = ctx;
    if (cache && canUseCache(request, "GET")) {
      try {
        const cached = await cache.match(matchKey);
        if (cached) return cached;
      } catch {}
    }

    if (!bucket) error(500, "R2 binding not found");

    const hasRange = request.headers.has("Range");
    const ifRangeHeader = request.headers.get("If-Range");
    let resolvedKey = cleanPath;
    let object: R2Object | R2ObjectBody | null;

    try {
      ({ object, resolvedKey } = await fetchWithFallbacks(
        bucket,
        cleanPath,
        "get",
        {
          onlyIf: request.headers,
          ...(hasRange ? { range: request.headers } : {}),
        },
      ));
    } catch (err) {
      if (err instanceof Error && err.message.endsWith("(10039)")) {
        try {
          const { object: meta } = await fetchWithFallbacks(
            bucket,
            cleanPath,
            "head",
          );
          if (!meta) return notFoundResponse(cache, putKey, false);
          return new Response(null, {
            status: 416,
            headers: {
              "Content-Range": `bytes */${meta.size}`,
              "Accept-Ranges": "bytes",
              ...SEC_HEADERS,
            },
          });
        } catch {
          return textResponse(502, "R2 upstream error", false);
        }
      }
      return textResponse(502, "R2 upstream error", false);
    }

    if (!object) return notFoundResponse(cache, putKey, false);

    const rangeAllowed =
      !ifRangeHeader || matchesIfRange(ifRangeHeader, object);
    if (hasRange && !rangeAllowed && "body" in object && object.body) {
      await object.body?.cancel?.().catch?.(() => {});
      try {
        object = await bucket.get(resolvedKey, { onlyIf: request.headers });
      } catch {
        return textResponse(502, "R2 upstream error", false);
      }
      if (!object) return notFoundResponse(cache, putKey, false);
    }

    const headers = new Headers();
    setCommonHeaders(headers, object, cleanPath);

    if (!("body" in object) || !object.body) {
      const preconditionFailed =
        request.headers.has("If-Match") ||
        request.headers.has("If-Unmodified-Since");
      return new Response(null, {
        status: preconditionFailed ? 412 : 304,
        headers,
      });
    }

    const range = object.range as
      { offset?: number; length?: number } | undefined;
    let status = 200;
    if (
      hasRange &&
      rangeAllowed &&
      range &&
      typeof range.offset === "number" &&
      typeof range.length === "number" &&
      range.length > 0 &&
      range.length < object.size
    ) {
      status = 206;
      const endByte = range.offset + range.length - 1;
      headers.set(
        "Content-Range",
        `bytes ${range.offset}-${endByte}/${object.size}`,
      );
      headers.set("Content-Length", range.length.toString());
    } else {
      headers.set("Content-Length", object.size.toString());
    }

    let body: BodyInit = object.body;
    if (
      status === 200 &&
      !hasRange &&
      shouldRewriteUnityRefs(cleanPath, headers.get("Content-Type"))
    ) {
      headers.delete("Content-Encoding");
      headers.delete("Content-Length");
      body = decodeR2Text(object)
        .pipeThrough(createUnityRefRewriter())
        .pipeThrough(new TextEncoderStream());
    }

    const response = new Response(body, { status, headers });
    if (status === 200 && cache && object.size <= MAX_CACHEABLE_BYTES) {
      try {
        waitUntil(cache.put(putKey, response.clone()).catch(() => {}));
      } catch {}
    }
    return response;
  }

  return { HEAD, GET };
}
