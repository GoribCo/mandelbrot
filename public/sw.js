// Lets the whole site work offline. `pnpm build` fills in these two lines (scripts/write-offline-list.mjs).
const VERSION = "";
const FILES = {};

// Other GoribCo sites share this origin's cache storage, so only touch names with this prefix.
const PREFIX = "fractal-charts-";
const PAGES = `${PREFIX}pages-${VERSION}-`;
const PICTURES = `${PREFIX}pictures`;

const inScope = (path) => new URL(path, self.registration.scope).href;
/** Files whose names change with their contents, so a saved copy is never out of date. */
const isFixed = (url) => url.includes("/_next/static/");

/** A place has a page of its own. There are hundreds, so they are saved when seen. */
const placeIn = (url) => url.match(/^(.*\/fractals\/[^/]+\/)(?!__)[^/]+\//);
const SEEN = `${PAGES}seen`;

const pause = (ms) => new Promise((done) => setTimeout(done, ms));

/** English pages have no language folder. */
function languageOf(url) {
  const folder = new URL(url).pathname.slice(new URL(self.registration.scope).pathname.length).split("/")[0];
  return folder !== "shared" && Object.hasOwn(FILES, folder) ? folder : "en";
}

/** Saves one group of files of this version: a language, or what they all share. */
async function saveGroup(group) {
  const name = PAGES + group;
  // Files are added all together or not at all, so the first one stands for the rest.
  if (await (await caches.open(name)).match(inScope(FILES[group][0]))) return;
  try {
    const cache = await caches.open(name);
    await cache.addAll(FILES[group].map(inScope).map((url) => new Request(url, { cache: isFixed(url) ? "default" : "no-cache" })));
  } catch (error) {
    await caches.delete(name); // Half a site is worse than none. The next visit tries again.
    throw error;
  }
}

/** Everything needed to read the site offline in the language of these pages. */
const savePages = (urls) => Promise.all(["shared", ...new Set(urls.map(languageOf))].map(saveGroup));

self.addEventListener("install", (event) =>
  event.waitUntil(
    (async () => {
      const open = await self.clients.matchAll({ includeUncontrolled: true, type: "window" });
      const own = open.map(({ url }) => url).filter((url) => url.startsWith(self.registration.scope));
      await savePages(own.length ? own : [self.registration.scope]);
    })(),
  ),
);

self.addEventListener("activate", (event) =>
  event.waitUntil(
    (async () => {
      const old = (await caches.keys()).filter((name) => name.startsWith(PREFIX) && !name.startsWith(PAGES) && name !== PICTURES);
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
  // Fonts are saved with their language, but nothing in their address says which, so look everywhere.
  for (const name of (await caches.keys()).filter((name) => name.startsWith(PAGES) || name === PICTURES)) {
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

  // The language may be new, or another site on this origin may have cleared the storage, so check on every page view.
  // The page itself comes first.
  // A chart inside another website is no visit to this one.
  if (request.mode === "navigate" && !key.startsWith(inScope("embed/"))) event.waitUntil(pause(4000).then(() => savePages([request.url])).catch(() => {}));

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
        if (response.ok && !response.redirected && placeIn(key)) {
          const copy = response.clone();
          event.waitUntil(caches.open(SEEN).then((cache) => cache.put(key, copy)));
        }
        return response;
      } catch {
        const saved = await savedCopy(request, key);
        if (saved) return saved;
        // Offline, the fractal's page stands in for one of its places that has not been seen.
        const place = request.mode === "navigate" && placeIn(key);
        return place ? Response.redirect(place[1]) : Response.error();
      }
    })(),
  );
});
