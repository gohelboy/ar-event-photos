// Keeps the host app opening without a connection, and quick with one.
// Events, photos, videos, and everything under /api always come from the network.
const CACHE = "app-1";
const SHELL = "/";
const MOST_FILES = 120;

self.addEventListener("install", (event) => {
  self.skipWaiting();
  event.waitUntil(caches.open(CACHE).then((cache) => cache.add(SHELL)));
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      for (const name of await caches.keys()) if (name !== CACHE) await caches.delete(name);
      await self.clients.claim();
    })(),
  );
});

async function keep(request, response) {
  const cache = await caches.open(CACHE);
  await cache.put(request, response);
  const files = (await cache.keys()).filter((file) => new URL(file.url).pathname !== SHELL);
  for (const old of files.slice(0, Math.max(0, files.length - MOST_FILES))) await cache.delete(old);
}

// A page is always the newest one when there is a connection, so a new release
// shows up at once.
async function openPage(event) {
  try {
    const response = await fetch(event.request);
    if (response.ok) event.waitUntil(keep(SHELL, response.clone()));
    return response;
  } catch {
    return (await caches.match(SHELL)) || Response.error();
  }
}

// Files in /assets have a new name whenever they change.
async function openFile(event) {
  const saved = await caches.match(event.request);
  if (saved) return saved;
  const response = await fetch(event.request);
  if (response.ok) event.waitUntil(keep(event.request, response.clone()));
  return response;
}

self.addEventListener("fetch", (event) => {
  const { method, mode, url } = event.request;
  const { origin, pathname } = new URL(url);
  if (method !== "GET" || origin !== self.location.origin) return;
  if (pathname.startsWith("/assets/") || pathname.startsWith("/icons/")) event.respondWith(openFile(event));
  else if (mode === "navigate" && !/^\/(e|api|events)\//.test(pathname)) event.respondWith(openPage(event));
});
