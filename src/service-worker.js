self.kamaBuild = "__KAMA_BUILD__";

self.addEventListener("install", (event) => {
  event.waitUntil(
    (async () => {
      if (!self.registration.active) {
        await self.skipWaiting();
      }
    })(),
  );
});

self.addEventListener("message", (event) => {
  // The page sends this when the user chooses Refresh.
  if (event.data === "skip-waiting") {
    self.skipWaiting();
  }
});

self.addEventListener("activate", (event) => {
  event.waitUntil(self.clients.claim());
});

// Present so the app can be installed. Requests stay on the network.
self.addEventListener("fetch", () => {});
