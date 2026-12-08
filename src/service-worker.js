import { version } from "$app/env";
import { assets, immutable, prerendered } from "$app/manifest";
import { resolve } from "$app/paths";
import { self } from "$app/service-worker";

const STATIC_VERSION = "1";
const PAGES_CACHE = `app-pages-${version}`;
const IMMUTABLE_CACHE = "app-immutable";
const STATIC_CACHE = `app-static-${STATIC_VERSION}`;
const RUNTIMES_CACHE = "app-runtimes";
const DATA_CACHE = "api-data";
const ART_CACHES = new Set(["library-assets", "home-assets"]);

const API_ROUTES = ["/api/catalog", "/api/collections"];
const API_ROUTE_SET = new Set(API_ROUTES);
const RUNTIME_PREFIXES = ["/emulatorjs/", "/ruffle/", "/assets/"];

const normalize = (url) => new URL(url, self.location.origin).pathname;

const SHELL_PATH = normalize(resolve("/shell"));

const IMMUTABLE = immutable.map((item) => normalize(resolve(item.path)));
const STATIC = assets
  .map((item) => normalize(resolve(item.path)))
  .filter(
    (path) => !RUNTIME_PREFIXES.some((prefix) => path.startsWith(prefix)),
  );
const PRERENDERED = prerendered.map((item) => normalize(resolve(item.path)));

const PRECACHE_SET = new Set([...IMMUTABLE, ...STATIC, ...PRERENDERED]);
const IMMUTABLE_SET = new Set(IMMUTABLE);
const STATIC_SET = new Set(STATIC);
const PRERENDERED_SET = new Set(PRERENDERED);

async function cacheMissing(cacheName, urls) {
  const cache = await caches.open(cacheName);
  const existing = new Set(
    (await cache.keys()).map((req) => normalize(req.url)),
  );
  const missing = urls.filter((url) => !existing.has(url));
  if (missing.length > 0) {
    await cache.addAll(missing);
  }
}

async function seedApiData() {
  const cache = await caches.open(DATA_CACHE);
  await Promise.allSettled(
    API_ROUTES.map(async (route) => {
      if (await cache.match(route, { ignoreVary: true })) return;
      const response = await fetch(route);
      if (response.ok) {
        await cache.put(route, response);
      }
    }),
  );
}

async function pruneCache(cacheName, keepSet) {
  const cache = await caches.open(cacheName);
  const requests = await cache.keys();
  await Promise.all(
    requests
      .filter((req) => !keepSet.has(normalize(req.url)))
      .map((req) => cache.delete(req)),
  );
}

function getPrecacheName(pathname) {
  if (IMMUTABLE_SET.has(pathname)) return IMMUTABLE_CACHE;
  if (STATIC_SET.has(pathname)) return STATIC_CACHE;
  if (PRERENDERED_SET.has(pathname)) return PAGES_CACHE;
  return null;
}

async function matchInCache(cacheName, request, pathname) {
  const cache = await caches.open(cacheName);
  return (
    (await cache.match(request, { ignoreVary: true })) ||
    (pathname ? await cache.match(pathname, { ignoreVary: true }) : undefined)
  );
}

function cleanResponse(response) {
  if (!response?.redirected) return response;
  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers: response.headers,
  });
}

async function matchCdnCaches(request, pathname) {
  if (pathname.startsWith("/cdn/assets/assets/")) {
    for (const cacheName of ART_CACHES) {
      if (!(await caches.has(cacheName))) continue;
      const cached = await matchInCache(cacheName, request, pathname);
      if (cached) return cached;
    }
    return undefined;
  }

  const match = pathname.match(/^\/cdn\/assets\/(?:html|flash|emulation)\/([^/]+)\//);
  if (match) {
    const gameCache = `game-${match[1]}`;
    if (await caches.has(gameCache)) {
      return matchInCache(gameCache, request, pathname);
    }
  }

  return undefined;
}

self.addEventListener("install", (event) => {
  event.waitUntil(
    Promise.all([
      cacheMissing(IMMUTABLE_CACHE, IMMUTABLE),
      cacheMissing(STATIC_CACHE, STATIC),
      cacheMissing(PAGES_CACHE, PRERENDERED),
      seedApiData(),
    ]),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    Promise.all([
      pruneCache(IMMUTABLE_CACHE, IMMUTABLE_SET),
      pruneCache(STATIC_CACHE, STATIC_SET),
      caches
        .keys()
        .then((keys) =>
          Promise.all(
            keys
              .filter(
                (key) =>
                  key.startsWith("app-") &&
                  key !== PAGES_CACHE &&
                  key !== IMMUTABLE_CACHE &&
                  key !== STATIC_CACHE &&
                  key !== RUNTIMES_CACHE,
              )
              .map((key) => caches.delete(key)),
          ),
        ),
    ]).then(() => self.clients.claim()),
  );
});

self.addEventListener("fetch", (event) => {
  if (event.request.method !== "GET") return;
  const url = new URL(event.request.url);
  if (url.origin !== self.location.origin) return;

  if (API_ROUTE_SET.has(url.pathname)) {
    event.respondWith(
      (async () => {
        const cache = await caches.open(DATA_CACHE);
        try {
          const response = await fetch(event.request);
          if (response.ok) {
            event.waitUntil(cache.put(url.pathname, response.clone()));
            return response;
          }
          return (
            (await cache.match(url.pathname, { ignoreVary: true })) || response
          );
        } catch {
          return (
            (await cache.match(url.pathname, { ignoreVary: true })) ||
            Response.error()
          );
        }
      })(),
    );
    return;
  }

  if (PRECACHE_SET.has(url.pathname)) {
    const precacheName = getPrecacheName(url.pathname);
    event.respondWith(
      (async () => {
        const cached = await matchInCache(
          precacheName,
          event.request,
          url.pathname,
        );
        if (cached) {
          return event.request.mode === "navigate"
            ? cleanResponse(cached)
            : cached;
        }
        try {
          const response = await fetch(event.request);
          if (response.status === 200) {
            const cache = await caches.open(precacheName);
            event.waitUntil(cache.put(url.pathname, response.clone()));
          }
          return event.request.mode === "navigate"
            ? cleanResponse(response)
            : response;
        } catch {
          if (event.request.mode === "navigate") {
            return (
              cleanResponse(await matchInCache(PAGES_CACHE, SHELL_PATH)) ||
              Response.error()
            );
          }
          return Response.error();
        }
      })(),
    );
    return;
  }

  if (RUNTIME_PREFIXES.some((prefix) => url.pathname.startsWith(prefix))) {
    event.respondWith(
      (async () => {
        const cached = await matchInCache(
          RUNTIMES_CACHE,
          event.request,
          url.pathname,
        );
        if (cached) return cached;
        try {
          const response = await fetch(event.request);
          if (response.status === 200) {
            const cache = await caches.open(RUNTIMES_CACHE);
            event.waitUntil(cache.put(url.pathname, response.clone()));
          }
          return response;
        } catch {
          return Response.error();
        }
      })(),
    );
    return;
  }

  if (url.pathname.startsWith("/cdn/")) {
    event.respondWith(
      (async () => {
        const cached = await matchCdnCaches(event.request, url.pathname);
        if (cached) return cached;
        try {
          return await fetch(event.request);
        } catch {
          return Response.error();
        }
      })(),
    );
    return;
  }

  if (event.request.mode === "navigate") {
    event.respondWith(
      (async () => {
        const fallback = async () =>
          cleanResponse(await matchInCache(PAGES_CACHE, SHELL_PATH)) ||
          Response.error();

        try {
          const response = await fetch(event.request);
          if (response.status >= 500) {
            return fallback();
          }
          return response;
        } catch {
          return fallback();
        }
      })(),
    );
  }
});
