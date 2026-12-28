// Newest copy first, saved copy when offline. Other GoribCo sites share this origin's
// cache storage, so only touch caches that start with this prefix.
const PREFIX = "fractal-charts-";
const CACHE = `${PREFIX}1`;

self.addEventListener("activate", (event) =>
  event.waitUntil(
    caches.keys().then((names) =>
      Promise.all(names.filter((name) => name.startsWith(PREFIX) && name !== CACHE).map((name) => caches.delete(name))),
    ),
  ),
);

self.addEventListener("fetch", (event) => {
  const { request } = event;
  const url = new URL(request.url);
  if (request.method !== "GET" || !url.href.startsWith(self.registration.scope)) return;
  // The explorer keeps its view in the query. One saved copy serves them all.
  const key = url.origin + url.pathname;
  event.respondWith(
    fetch(request)
      .then((response) => {
        if (response.status === 200) {
          const copy = response.clone();
          event.waitUntil(caches.open(CACHE).then((cache) => cache.put(key, copy)));
        }
        return response;
      })
      .catch(async () => (await (await caches.open(CACHE)).match(key)) ?? Response.error()),
  );
});
