import { version } from "$app/env";
import { assets, immutable, prerendered } from "$app/manifest";
import { resolve } from "$app/paths";
import { self } from "$app/service-worker";
import { getCacheBytes } from "#lib/cacheSize.js";

const STATIC_VERSION = "1";
const PAGES_CACHE = `app-pages-${version}`;
const IMMUTABLE_CACHE = "app-immutable";
const STATIC_CACHE = `app-static-${STATIC_VERSION}`;
const RUNTIMES_CACHE = "app-runtimes";
const DATA_CACHE = "api-data";
const ART_CACHES = new Set(["library-assets", "home-assets"]);

const API_ROUTES = ["/api/catalog", "/api/collections", "/api/porters"];
const API_ROUTE_SET = new Set(API_ROUTES);
const RUNTIME_PREFIXES = ["/emulatorjs/", "/ruffle/", "/assets/"];

const normalize = (url) => new URL(url, self.location.origin).pathname;

const SHELL_PATH = normalize(resolve("/shell"));
const GAME_SW_PATH = normalize(resolve("/game-sw.js"));

const CORE_ALIASES = {
  atari5200: ["a5200"],
  vb: ["beetle_vb"],
  nds: ["melonds", "desmume", "desmume2015"],
  arcade: ["fbneo", "fbalpha2012_cps1", "fbalpha2012_cps2"],
  nes: ["fceumm", "nestopia"],
  gb: ["gambatte"],
  gbc: ["gambatte"],
  coleco: ["gearcoleco"],
  segaMS: ["smsplus", "genesis_plus_gx", "picodrive"],
  segaMD: ["genesis_plus_gx", "picodrive"],
  segaGG: ["genesis_plus_gx"],
  segaCD: ["genesis_plus_gx", "picodrive"],
  sega32x: ["picodrive"],
  sega: ["genesis_plus_gx", "picodrive"],
  lynx: ["handy"],
  mame: ["mame2003_plus", "mame2003"],
  ngp: ["mednafen_ngp"],
  pce: ["mednafen_pce"],
  pcfx: ["mednafen_pcfx"],
  psx: ["pcsx_rearmed", "mednafen_psx_hw"],
  ws: ["mednafen_wswan"],
  gba: ["mgba"],
  n64: ["mupen64plus_next", "parallel_n64"],
  "3do": ["opera"],
  psp: ["ppsspp"],
  atari7800: ["prosystem"],
  a7800: ["prosystem"],
  snes: ["snes9x"],
  atari2600: ["stella2014"],
  a2600: ["stella2014"],
  jaguar: ["virtualjaguar"],
  segaSaturn: ["yabause"],
  saturn: ["yabause"],
  amiga: ["puae"],
  c64: ["vice_x64sc"],
  c128: ["vice_x128"],
  pet: ["vice_xpet"],
  plus4: ["vice_xplus4"],
  vic20: ["vice_xvic"],
  dos: ["dosbox_pure"],
  neocd: ["fbneo"],
};

const ALL_ASSETS = assets.map((item) => normalize(resolve(item.path)));

const IMMUTABLE = immutable.map((item) => normalize(resolve(item.path)));
const STATIC = ALL_ASSETS.filter(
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

async function getCachePresence(cacheName, urls) {
  if (!(await caches.has(cacheName))) {
    return { cached: 0, total: urls.length, bytes: 0 };
  }
  const cache = await caches.open(cacheName);
  const requests = await cache.keys();
  const bytes = await getCacheBytes(cache, requests);
  if (urls.length === 0) {
    return { cached: 0, total: 0, bytes };
  }
  const existing = new Set(requests.map((req) => normalize(req.url)));
  let cached = 0;
  for (const url of urls) {
    if (existing.has(url)) cached += 1;
  }
  return { cached, total: urls.length, bytes };
}

async function getOfflineStatus() {
  const parts = await Promise.all([
    getCachePresence(IMMUTABLE_CACHE, IMMUTABLE),
    getCachePresence(STATIC_CACHE, STATIC),
    getCachePresence(PAGES_CACHE, PRERENDERED),
    getCachePresence(DATA_CACHE, API_ROUTES),
  ]);
  const cached = parts.reduce((sum, part) => sum + part.cached, 0);
  const total = parts.reduce((sum, part) => sum + part.total, 0);
  const bytes = parts.reduce((sum, part) => sum + part.bytes, 0);
  return {
    ready: total > 0 && cached === total,
    cached,
    total,
    bytes,
  };
}

function getRuntimeFiles(runtime, core) {
  if (runtime === "ruffle") {
    return ALL_ASSETS.filter((path) => path.startsWith("/ruffle/"));
  }

  if (runtime !== "emulatorjs") return [];

  const corePrefixes = ["/emulatorjs/cores/", "/emulatorjs/data/cores/"];
  const resolvedCores = core ? CORE_ALIASES[core] || [core] : [];

  return ALL_ASSETS.filter((path) => {
    if (!path.startsWith("/emulatorjs/")) return false;
    const matchedPrefix = corePrefixes.find((prefix) =>
      path.startsWith(prefix),
    );
    if (!matchedPrefix) return true;
    const rest = path.slice(matchedPrefix.length);
    if (rest === "cores.json") return true;
    return resolvedCores.some(
      (name) =>
        rest === `${name}.json` ||
        rest === `reports/${name}.json` ||
        rest.startsWith(`${name}-`),
    );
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

  const match = pathname.match(
    /^\/cdn\/assets\/(?:html|flash|emulation)\/([^/]+)\//,
  );
  if (match) {
    const gameCache = `game-${match[1]}`;
    if (await caches.has(gameCache)) {
      const cached = await matchInCache(gameCache, request, pathname);
      if (cached) return cached;

      const candidates = [];
      if (pathname.endsWith("/")) {
        candidates.push(`${pathname}index.html`);
      }

      let decoded = pathname;
      try {
        decoded = decodeURIComponent(pathname);
        if (decoded !== pathname) {
          candidates.push(decoded);
          if (decoded.endsWith("/")) {
            candidates.push(`${decoded}index.html`);
          }
        }
      } catch {}

      const encoded =
        "/" + decoded.split("/").slice(1).map(encodeURIComponent).join("/");
      if (encoded !== pathname && encoded !== decoded) {
        candidates.push(encoded);
        if (encoded.endsWith("/")) {
          candidates.push(`${encoded}index.html`);
        }
      }

      if (candidates.length > 0) {
        const cache = await caches.open(gameCache);
        for (const candidate of candidates) {
          const fallback = await cache.match(candidate, { ignoreVary: true });
          if (fallback) return fallback;
        }
      }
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
    ]).then(() => self.skipWaiting()),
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
    if (
      /^\/cdn\/assets\/html\/[^/]+\/.+\/(?:sw|service-worker)\.js$/.test(
        url.pathname,
      )
    ) {
      event.respondWith(
        (async () =>
          (await matchInCache(STATIC_CACHE, GAME_SW_PATH, GAME_SW_PATH)) ||
          fetch(GAME_SW_PATH))(),
      );
      return;
    }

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

self.addEventListener("message", (event) => {
  if (event.data?.type === "GET_RUNTIME_FILES" && event.ports[0]) {
    event.ports[0].postMessage(
      getRuntimeFiles(event.data.runtime, event.data.core),
    );
  } else if (event.data?.type === "GET_OFFLINE_STATUS" && event.ports[0]) {
    event.waitUntil(
      getOfflineStatus().then((status) => {
        event.ports[0].postMessage(status);
      }),
    );
  }
});
