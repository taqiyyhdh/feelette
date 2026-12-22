// Service worker feelette: hanya menyimpan aset statis (JS/CSS/font Next yang ber-hash dan ikon)
// supaya aplikasi terpasang cepat dibuka. Halaman, /api, dan data entri TIDAK pernah di-cache:
// isi diary tidak boleh tertinggal di perangkat di luar sesi + PIN.
// Naikkan VERSION bila ikon berubah (berkas di /icons tidak ber-hash).
const VERSION = "v1";
const CACHE = `feelette-static-${VERSION}`;
// batas jumlah berkas; chunk lama dari deploy sebelumnya dibuang lebih dulu
const MAX_ENTRIES = 200;

self.addEventListener("install", () => {
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      const keys = await caches.keys();
      await Promise.all(keys.filter((key) => key !== CACHE).map((key) => caches.delete(key)));
      await self.clients.claim();
    })(),
  );
});

function isStaticAsset(url) {
  return (
    url.origin === self.location.origin &&
    (url.pathname.startsWith("/_next/static/") || url.pathname.startsWith("/icons/"))
  );
}

async function trim(cache) {
  const keys = await cache.keys();
  await Promise.all(
    keys.slice(0, Math.max(0, keys.length - MAX_ENTRIES)).map((k) => cache.delete(k)),
  );
}

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET" || !isStaticAsset(new URL(request.url))) return;

  // cache-first: berkas /_next/static tidak pernah berubah isinya (nama memuat hash)
  event.respondWith(
    (async () => {
      const cache = await caches.open(CACHE);
      const cached = await cache.match(request);
      if (cached) return cached;
      const response = await fetch(request);
      if (response.ok) {
        event.waitUntil(cache.put(request, response.clone()).then(() => trim(cache)));
      }
      return response;
    })(),
  );
});
