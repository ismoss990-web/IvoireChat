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
  const icIcon = "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 192 192'%3E%3Cdefs%3E%3ClinearGradient id='g' x1='0' y1='0' x2='1' y2='1'%3E%3Cstop offset='0%25' stop-color='%23FF9820'/%3E%3Cstop offset='100%25' stop-color='%23FF5100'/%3E%3C/linearGradient%3E%3C/defs%3E%3Crect width='192' height='192' rx='44' fill='url(%23g)'/%3E%3Cpath d='M42 88c0-25 22-45 51-45s51 20 51 45-22 45-51 45c-8 0-16-1.5-22.6-4.2L44 140l7.8-22.2C45.5 109.5 42 99 42 88z' fill='%23fff'/%3E%3Ccircle cx='71' cy='88' r='7.2' fill='%23FF6A00'/%3E%3Ccircle cx='94' cy='88' r='7.2' fill='%23FF6A00'/%3E%3Ccircle cx='117' cy='88' r='7.2' fill='%23FF6A00'/%3E%3C/svg%3E";
  const options = {
    body,
    icon: payload.icon || icIcon,
    badge: payload.badge || icIcon,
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
