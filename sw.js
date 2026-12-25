
const CACHE_NAME = "mmm-offline-v6";

const APP_FILES = [
  "./",
  "./index.html",
  "./manifest.webmanifest",
  "./launchericon-192x192.png",
  "./launchericon-512x512.png"
];

// ติดตั้งและเก็บไฟล์แอปไว้ในเครื่อง
self.addEventListener("install", event => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then(cache => cache.addAll(APP_FILES))
      .then(() => self.skipWaiting())
  );
});

// เปิดใช้งาน Cache เวอร์ชันใหม่
self.addEventListener("activate", event => {
  event.waitUntil(
    caches.keys().then(keys =>
      Promise.all(
        keys
          .filter(key => key.startsWith("mmm-") && key !== CACHE_NAME)
          .map(key => caches.delete(key))
      )
    ).then(() => self.clients.claim())
  );
});

// รองรับการเปิดแอปโดยไม่มีอินเทอร์เน็ต
self.addEventListener("fetch", event => {
  const request = event.request;

  if (request.method !== "GET") return;

  const url = new URL(request.url);

  // จัดการเฉพาะไฟล์จากเว็บไซต์ของแอป
  if (url.origin !== self.location.origin) return;

  if (request.mode === "navigate") {
    event.respondWith(
      fetch(request)
        .then(response => {
          if (response.ok) {
            const copy = response.clone();
            caches.open(CACHE_NAME)
              .then(cache => cache.put(request, copy));
          }
          return response;
        })
        .catch(async () => {
          return (
            await caches.match(request) ||
            await caches.match("./index.html") ||
            Response.error()
          );
        })
    );
    return;
  }

  event.respondWith(
    caches.match(request).then(cached => {
      return cached || fetch(request);
    })
  );
});
