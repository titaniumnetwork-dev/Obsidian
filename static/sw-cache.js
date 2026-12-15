const scopeMatch = new URL(self.registration.scope).pathname.match(
  /^\/cdn\/(?:assets\/(?:html|flash|emulation)|m\/(?:h|f|e))\/([^/]+)\//,
);
const GAME_CACHE = scopeMatch ? `game-${scopeMatch[1]}` : null;

const EMBED_CSP =
  "default-src 'self' 'unsafe-inline' 'unsafe-eval' 'wasm-unsafe-eval' blob: data: filesystem:; " +
  "script-src 'self' 'unsafe-inline' 'unsafe-eval' 'wasm-unsafe-eval' blob: data:; " +
  "worker-src 'self' blob:; " +
  "connect-src 'self' blob: data:;";

const BIN_FALLBACK_RE =
  /^(.*)\.bin((?:\d+|\.(?:part|chunk)\d+|\.\d+|_\d+|-part\d+)?)$/i;

function rewriteUnityRefs(text) {
  return text.replace(
    /(https?:\/\/[^\s"'`<>]*)?\.unityweb/gi,
    (full, externalUrl) => (externalUrl ? full : ".bin"),
  );
}

function toLegacyAssetPath(pathname) {
  return pathname
    .replace(/^\/cdn\/m\/h\//, "/cdn/assets/html/")
    .replace(/^\/cdn\/m\/f\//, "/cdn/assets/flash/")
    .replace(/^\/cdn\/m\/e\//, "/cdn/assets/emulation/");
}

function sanitizeHtml(html) {
  const stripped = html
    .replace(/<title\b[^>]*>[\s\S]*?<\/title>/gi, "")
    .replace(/<meta\b[^>]*>/gi, (tag) =>
      /\bcharset\s*=/i.test(tag) ? '<meta charset="utf-8">' : "",
    );

  const charsetTag = /<meta\b[^>]*\bcharset\s*=/i.test(stripped)
    ? ""
    : '<meta charset="utf-8">\n';
  const cspTag = `<meta http-equiv="Content-Security-Policy" content="${EMBED_CSP}">`;
  const injectedHead = `${charsetTag}${cspTag}`;

  let output;
  if (/<head\b[^>]*>/i.test(stripped)) {
    output = stripped.replace(
      /<head\b[^>]*>/i,
      (match) => `${match}\n${injectedHead}`,
    );
  } else {
    output = `${injectedHead}\n${stripped}`;
  }

  return rewriteUnityRefs(output);
}

async function transformResponse(response, pathname) {
  if (!response?.ok) return response;
  if (!/^\/cdn\/(?:assets\/html|m\/h)\//.test(pathname)) return response;

  const contentType = (
    response.headers.get("content-type") || ""
  ).toLowerCase();
  const isHtml =
    contentType.includes("text/html") ||
    pathname.endsWith("/") ||
    /\.html?$/i.test(pathname);
  const isUnityText =
    /\/Build\/[^/]+\.json$/i.test(pathname) || /\.loader\.js$/i.test(pathname);

  if (!isHtml && !isUnityText) return response;

  const text = await response.text();
  const headers = new Headers(response.headers);
  headers.delete("content-length");
  headers.delete("content-encoding");

  if (isHtml) {
    headers.set("Content-Type", "text/html; charset=utf-8");
    headers.set("Content-Security-Policy", EMBED_CSP);
  }

  const rewrittenBody = isHtml ? sanitizeHtml(text) : rewriteUnityRefs(text);

  return new Response(rewrittenBody, {
    status: response.status,
    statusText: response.statusText,
    headers,
  });
}

function getCacheCandidates(pathname) {
  const basePaths = [pathname];
  const legacyPath = toLegacyAssetPath(pathname);
  if (legacyPath !== pathname) {
    basePaths.push(legacyPath);
  }

  const candidates = [];
  for (const basePath of basePaths) {
    candidates.push(basePath);
    if (basePath.endsWith("/")) {
      candidates.push(`${basePath}index.html`);
    }
    const binMatch = basePath.match(BIN_FALLBACK_RE);
    if (binMatch) {
      const [, stem, suffix = ""] = binMatch;
      candidates.push(`${stem}.unityweb${suffix}`);
      if (!suffix) {
        candidates.push(`${stem}.swf`);
      }
    }
  }
  return candidates;
}

self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (event) => {
  event.waitUntil(self.clients.claim());
});

self.addEventListener("fetch", (event) => {
  if (event.request.method !== "GET") return;
  const url = new URL(event.request.url);
  if (url.origin !== self.location.origin) return;

  event.respondWith(
    (async () => {
      if (GAME_CACHE && (await caches.has(GAME_CACHE))) {
        const cache = await caches.open(GAME_CACHE);
        let hit = await cache.match(event.request, {
          ignoreSearch: true,
          ignoreVary: true,
        });

        if (!hit) {
          for (const candidate of getCacheCandidates(url.pathname)) {
            hit = await cache.match(candidate, {
              ignoreSearch: true,
              ignoreVary: true,
            });
            if (hit) break;
          }
        }

        if (hit) return transformResponse(hit, url.pathname);
      }

      try {
        const networkResponse = await fetch(event.request);
        return transformResponse(networkResponse, url.pathname);
      } catch {
        return Response.error();
      }
    })(),
  );
});
