// Lets the whole site work offline. `pnpm build` fills in these two lines (scripts/write-offline-list.mjs).
const VERSION = "";
const FILES = [];

// Other GoribCo sites share this origin's cache storage, so only touch names with this prefix.
const PREFIX = "fractal-charts-";
const PAGES = `${PREFIX}pages-${VERSION}`;
const PICTURES = `${PREFIX}pictures`;

const inScope = (path) => new URL(path, self.registration.scope).href;
/** Files whose names change with their contents, so a saved copy is never out of date. */
const isFixed = (url) => url.includes("/_next/static/");

/** Saves every page, script and font of this version, unless that is already done. */
async function savePages() {
  // Files are added all together or not at all, so the home page stands for the rest.
  if (await (await caches.open(PAGES)).match(inScope(""))) return;
  try {
    const cache = await caches.open(PAGES);
    await cache.addAll(FILES.map(inScope).map((url) => new Request(url, { cache: isFixed(url) ? "default" : "no-cache" })));
  } catch (error) {
    await caches.delete(PAGES); // Half a site is worse than none. The next visit tries again.
    throw error;
  }
}

self.addEventListener("install", (event) => event.waitUntil(savePages()));

self.addEventListener("activate", (event) =>
  event.waitUntil(
    (async () => {
      const old = (await caches.keys()).filter((name) => name.startsWith(PREFIX) && name !== PAGES && name !== PICTURES);
      await Promise.all(old.map((name) => caches.delete(name)));
      await self.clients.claim();
    })(),
  ),
);

/**
 * A saved response remembers the address it came from, without the part after "#". The explorer's
 * workers read their settings from that part, so give them a copy with no address of its own:
 * the browser then uses the one that was asked for.
 */
const forWorker = (response) =>
  new Response(response.body, { status: response.status, statusText: response.statusText, headers: response.headers });

async function savedCopy({ destination }, key) {
  for (const name of [PAGES, PICTURES]) {
    if (!(await caches.has(name))) continue;
    const found = await (await caches.open(name)).match(key);
    if (found) return destination === "worker" ? forWorker(found) : found;
  }
}

self.addEventListener("fetch", (event) => {
  const { request } = event;
  const url = new URL(request.url);
  if (request.method !== "GET" || !url.href.startsWith(self.registration.scope)) return;
  // The explorer keeps its view in the query. One saved copy serves them all.
  const key = url.origin + url.pathname;

  // Another site on this origin may have cleared the storage, so check on every page view.
  if (request.mode === "navigate") event.waitUntil(savePages().catch(() => {}));

  event.respondWith(
    (async () => {
      const saved = isFixed(key) && (await savedCopy(request, key));
      if (saved) return saved;
      try {
        const response = await fetch(request);
        if (response.ok && /\.(webp|woff2)$/.test(key) && isFixed(key)) {
          const copy = response.clone();
          event.waitUntil(caches.open(PICTURES).then((cache) => cache.put(key, copy)));
        }
        return response;
      } catch {
        return (await savedCopy(request, key)) ?? Response.error();
      }
    })(),
  );
});
