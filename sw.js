// Service Worker IvoireChat — Notifications Web Push (navigateur fermé)
self.addEventListener("install", (event) => {
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(self.clients.claim());
});

self.addEventListener("push", (event) => {
  let payload = {};
  try {
    payload = event.data ? event.data.json() : {};
  } catch (_) {
    payload = { title: "IvoireChat", body: event.data ? event.data.text() : "Nouvelle activité" };
  }

  const title = payload.title || "IvoireChat";
  const body = payload.body || "Tu as reçu un nouveau message.";
  const tag = payload.tag || ("ivoirechat-" + (payload.type || "notif"));
  const targetUrl = payload.url || "./";

  const isIncomingCall = payload.type === "appel_entrant";
  const icIcon = "https://ismoss990-web.github.io/IvoireChat/icon-192.png";
  const icBadge = "https://ismoss990-web.github.io/IvoireChat/badge-96.png";
  const options = {
    body,
    icon: payload.icon || icIcon,
    badge: payload.badge || icBadge,
    tag,
    renotify: true,
    requireInteraction: isIncomingCall,
    vibrate: isIncomingCall ? [500, 200, 500, 200, 500] : [180, 90, 180],
    data: { url: targetUrl, type: payload.type || "message", chatId: payload.chatId || "" }
  };

  event.waitUntil(self.registration.showNotification(title, options));
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const targetUrl = event.notification?.data?.url || "./";
  event.waitUntil(
    self.clients.matchAll({ type: "window", includeUncontrolled: true }).then((clientsArr) => {
      for (const client of clientsArr) {
        if ("focus" in client) return client.focus();
      }
      if (self.clients.openWindow) return self.clients.openWindow(targetUrl);
    })
  );
});
