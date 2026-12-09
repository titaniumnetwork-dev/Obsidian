const match = new URL(self.registration.scope).pathname.match(
  /^\/cdn\/assets\/(?:html|flash|emulation)\/([^/]+)\//,
);
const GAME_CACHE = match ? `game-${match[1]}` : null;

self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (event) =>
  event.waitUntil(self.clients.claim()),
);

self.addEventListener("fetch", (event) => {
  if (event.request.method !== "GET") return;

  const url = new URL(event.request.url);
  if (url.origin !== self.location.origin) return;

  event.respondWith(
    (async () => {
      if (GAME_CACHE && (await caches.has(GAME_CACHE))) {
        const cache = await caches.open(GAME_CACHE);
        const hit =
          (await cache.match(event.request, {
            ignoreSearch: true,
            ignoreVary: true,
          })) ||
          (url.pathname.endsWith("/")
            ? await cache.match(`${url.pathname}index.html`, {
                ignoreVary: true,
              })
            : undefined);
        if (hit) return hit;
      }

      try {
        return await fetch(event.request);
      } catch {
        return Response.error();
      }
    })(),
  );
});
