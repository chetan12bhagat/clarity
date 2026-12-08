const SHELL_CACHE = "clarity-shell-v1";
const PDF_CACHE = "clarity-offline-pdfs-v1";

const SHELL_URLS = ["/", "/home", "/browse", "/search", "/saved", "/offline"];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(SHELL_CACHE)
      .then((cache) => cache.addAll(SHELL_URLS))
      .catch(() => undefined)
  );
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys
          .filter((key) => key !== SHELL_CACHE && key !== PDF_CACHE)
          .map((key) => caches.delete(key))
      )
    )
  );
  self.clients.claim();
});

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return;

  const url = new URL(request.url);

  // Serve cached PDFs offline-first when saved in clarity-offline-pdfs-v1
  if (
    url.pathname.startsWith("/api/sample-pdf/") ||
    url.pathname.endsWith(".pdf") ||
    url.pathname.includes("/storage/v1/object/")
  ) {
    event.respondWith(
      caches.open(PDF_CACHE).then(async (cache) => {
        const cached = await cache.match(request.url.split("?")[0]);
        if (cached) return cached;
        try {
          const networkRes = await fetch(request);
          return networkRes;
        } catch {
          return new Response("Offline: save this PDF while online to read it offline.", {
            status: 503,
            headers: { "Content-Type": "text/plain" },
          });
        }
      })
    );
    return;
  }

  // Network-first for HTML navigations with offline shell fallback
  if (request.mode === "navigate") {
    event.respondWith(
      fetch(request)
        .then((res) => {
          const copy = res.clone();
          caches.open(SHELL_CACHE).then((cache) => cache.put(request, copy)).catch(() => {});
          return res;
        })
        .catch(async () => {
          const cached = await caches.match(request);
          if (cached) return cached;
          return (await caches.match("/offline")) || Response.error();
        })
    );
  }
});
