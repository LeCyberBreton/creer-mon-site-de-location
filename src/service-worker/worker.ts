// Keeps a copy of the application on the device, so that it opens without a
// connection. Only the application's own files: never what the user enters.

// Both are filled in by tools/offline.ts, from the files just built.
declare const __FILES__: Record<string, string>;
declare const __VERSION__: string;

// The default type of "self" is not the service worker one.
const worker = self as unknown as ServiceWorkerGlobalScope;
const FILES = __FILES__;
const PREFIX = 'application-';
const CACHE = PREFIX + __VERSION__;

// The hash refuses a file from another version, for example during a deployment.
// The installation then fails as a whole, and the browser tries again later.
async function install(): Promise<void> {
  const cache = await caches.open(CACHE);
  await cache.addAll(
    Object.entries(FILES).map(([url, integrity]) => new Request(url, { integrity, cache: 'reload' })),
  );
}

async function removeOldVersions(): Promise<void> {
  const names = await caches.keys();
  await Promise.all(names.filter((n) => n.startsWith(PREFIX) && n !== CACHE).map((n) => caches.delete(n)));
}

async function answer(request: Request, path: string): Promise<Response> {
  const cache = await caches.open(CACHE);
  return (await cache.match(path)) ?? fetch(request);
}

// A new version does not wait: one forgotten tab would block it for days. Each
// open page keeps running the version it has loaded, until it opens again.
worker.addEventListener('install', (event) => event.waitUntil(install().then(() => worker.skipWaiting())));
worker.addEventListener('activate', (event) => event.waitUntil(removeOldVersions()));
worker.addEventListener('fetch', (event) => {
  const url = new URL(event.request.url);
  if (event.request.method !== 'GET' || url.origin !== worker.location.origin) return;
  if (url.pathname in FILES) event.respondWith(answer(event.request, url.pathname));
});
