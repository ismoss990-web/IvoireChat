// Service Worker IvoireChat — Notifications Web Push renforcées (arrière-plan & hors ligne)
const IC_ICON = "https://ismoss990-web.github.io/IvoireChat/icon-192.png";
const IC_SHOP_ICON = "https://ismoss990-web.github.io/IvoireChat/icon-boutique-192.png";
const IC_BADGE = "https://ismoss990-web.github.io/IvoireChat/badge-96.png";
const IC_BASE_URL = "https://ismoss990-web.github.io/IvoireChat/";

self.addEventListener("install", () => {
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

  const rawType = String(payload.type || "message").toLowerCase();
  const rawTitle = String(payload.title || "IvoireChat").trim();
  const rawBody = String(payload.body || "Tu as reçu un nouveau message.").trim();

  const isMissedCall =
    rawType === "appel_manque" ||
    rawType === "missed_call" ||
    /appel\s*(vocal|vid[eé]o)?\s*manqu/i.test(rawTitle) ||
    /appel\s*(vocal|vid[eé]o)?\s*manqu/i.test(rawBody);
  const isCallEnded = rawType === "appel_termine" || rawType === "call_ended" || rawType === "cancel_call";
  const isIncomingCall = !isMissedCall && !isCallEnded && (rawType === "appel_entrant" || rawType === "incoming_call");

  if (isCallEnded) {
    const endCallId = String(payload.callId || payload.call_id || "");
    const endChatId = String(payload.chatId || payload.chat_id || "");
    event.waitUntil((async () => {
      try {
        const existing = await self.registration.getNotifications();
        for (const n of existing) {
          const nType = String(n?.data?.type || "");
          const nCallId = String(n?.data?.callId || "");
          const nChatId = String(n?.data?.chatId || "");
          if (nType === "appel_entrant" && ((endCallId && nCallId === endCallId) || (endChatId && nChatId === endChatId) || !endCallId)) {
            n.close();
          }
        }
      } catch (_) {}
    })());
    return;
  }

  const title = isMissedCall && !/manqu/i.test(rawTitle)
    ? ("Appel manqué • " + rawTitle)
    : (isIncomingCall && !/entrant/i.test(rawTitle) ? ("Appel entrant • " + rawTitle) : rawTitle);

  const chatId = String(payload.chatId || payload.chat_id || "");
  const callId = String(payload.callId || payload.call_id || "");
  const targetUrl = payload.url || (chatId ? (IC_BASE_URL + "?chat=" + encodeURIComponent(chatId)) : IC_BASE_URL);

  const tag = payload.tag || (
    isMissedCall
      ? ("ivoirechat-missed-" + (callId || chatId || Date.now()))
      : isIncomingCall
        ? ("ivoirechat-call-" + (callId || chatId || Date.now()))
        : ("ivoirechat-msg-" + (chatId || Date.now()))
  );

  const options = {
    body: rawBody,
    icon: payload.icon || ((rawType === "boutique" || rawTitle.startsWith("🛍️")) ? IC_SHOP_ICON : IC_ICON),
    badge: payload.badge || IC_BADGE,
    tag,
    renotify: true,
    timestamp: Date.now(),
    requireInteraction: isIncomingCall,
    silent: false,
    vibrate: isIncomingCall
      ? [500, 200, 500, 200, 500, 200, 500]
      : isMissedCall
        ? [220, 120, 220]
        : [160, 80, 160],
    data: {
      url: targetUrl,
      type: isMissedCall ? "appel_manque" : (isIncomingCall ? "appel_entrant" : rawType),
      chatId,
      callId
    }
  };

  if (payload.image && typeof payload.image === "string" && /^https?:\/\//i.test(payload.image)) {
    options.image = payload.image;
  }

  if (isIncomingCall) {
    options.actions = [
      { action: "accept", title: "Décrocher" },
      { action: "reject", title: "Raccrocher" }
    ];
  } else if (isMissedCall) {
    options.actions = [
      { action: "open", title: "Rappeler" }
    ];
  } else {
    options.actions = [
      { action: "open", title: "Répondre" }
    ];
  }

  event.waitUntil((async () => {
    // Si un appel manqué arrive, fermer l'éventuelle notification "Appel entrant" obsolète
    if (isMissedCall) {
      try {
        const existing = await self.registration.getNotifications();
        for (const n of existing) {
          const nType = String(n?.data?.type || "");
          const nCallId = String(n?.data?.callId || "");
          const nChatId = String(n?.data?.chatId || "");
          const sameCall = (callId && nCallId === callId) || (chatId && nChatId === chatId) || !callId;
          if (nType === "appel_entrant" && sameCall) {
            n.close();
          }
        }
      } catch (_) {}
    }
    await self.registration.showNotification(title, options);
  })());
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const action = String(event.action || "open");
  const data = event.notification?.data || {};
  const callId = data.callId || "";
  const chatId = data.chatId || "";
  const targetUrl = action === "accept" && callId
    ? (IC_BASE_URL + "?acceptCall=" + encodeURIComponent(callId) + (chatId ? "&chat=" + encodeURIComponent(chatId) : ""))
    : (data.url || IC_BASE_URL);

  event.waitUntil(
    self.clients.matchAll({ type: "window", includeUncontrolled: true }).then((clientsArr) => {
      if (action === "reject") {
        for (const client of clientsArr) {
          try { client.postMessage({ type: "ivoirechat_call_reject", callId, chatId }); } catch (_) {}
        }
        return;
      }
      for (const client of clientsArr) {
        if ("focus" in client) {
          try {
            client.postMessage({
              type: action === "accept" ? "ivoirechat_call_accept" : "ivoirechat_notif_click",
              chatId,
              callId,
              notifType: data.type || ""
            });
          } catch (_) {}
          return client.focus();
        }
      }
      if (self.clients.openWindow) return self.clients.openWindow(targetUrl);
    })
  );
});
