const CACHE = "ultragym-v1.2.3";
const FILES = [
  "./",
  "./index.html",
  "./styles.css",
  "./backup.js",
  "./js/app.js",
  "./js/alarms.js",
  "./audio/triple-beep.wav",
  "./js/model.js",
  "./js/routines.js",
  "./js/recap.js",
  "./js/db.js",
  "./js/charts.js",
  "./manifest.json",
  "./icons/icon-192.png",
  "./icons/icon-512.png",
  "./icons/icon-maskable.png",
];
self.addEventListener("install", (event) => {
  event.waitUntil(
    (async () => {
      const cache = await caches.open(CACHE);
      await cache.addAll(
        FILES.map((file) => new Request(file, { cache: "reload" })),
      );
      await self.skipWaiting();
    })(),
  );
});
self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      const keys = await caches.keys();
      await Promise.all(
        keys
          .filter((k) => k.startsWith("ultragym-") && k !== CACHE)
          .map((k) => caches.delete(k)),
      );
      await self.clients.claim();
    })(),
  );
});
self.addEventListener("fetch", (event) => {
  const request = event.request;
  if (
    request.method !== "GET" ||
    new URL(request.url).origin !== self.location.origin ||
    !request.url.startsWith(self.registration.scope)
  )
    return;
  event.respondWith(
    (async () => {
      const cache = await caches.open(CACHE);
      const hit = await cache.match(request);
      if (hit) {
        // Safari may request byte ranges even for a small local WAV.
        const range = request.headers.get("range");
        if (
          range &&
          new URL(request.url).pathname.endsWith("/audio/triple-beep.wav")
        ) {
          const bytes = await hit.arrayBuffer();
          const match = /^bytes=(\d*)-(\d*)$/.exec(range);
          const size = bytes.byteLength;
          let start = match?.[1]
            ? Number(match[1])
            : Math.max(0, size - Number(match?.[2]));
          let end =
            match?.[1] && match[2]
              ? Math.min(size - 1, Number(match[2]))
              : size - 1;
          if (
            !match ||
            (!match[1] && !match[2]) ||
            !Number.isFinite(start) ||
            start >= size ||
            end < start
          ) {
            return new Response(null, {
              status: 416,
              headers: { "Content-Range": `bytes */${size}` },
            });
          }
          return new Response(bytes.slice(start, end + 1), {
            status: 206,
            headers: {
              "Content-Type": "audio/wav",
              "Accept-Ranges": "bytes",
              "Content-Range": `bytes ${start}-${end}/${size}`,
              "Content-Length": String(end - start + 1),
            },
          });
        }
        return hit;
      }
      try {
        return await fetch(request);
      } catch (e) {
        return request.mode === "navigate"
          ? (await cache.match("./index.html")) || Response.error()
          : Response.error();
      }
    })(),
  );
});
