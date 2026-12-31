// Service Worker DjeliBox — Notifications Web Push renforcées (regroupement & vraies icônes)
const DJELIBOX_SW_VERSION = "20261231f";
const IC_ICON = "https://ismoss990-web.github.io/IvoireChat/icon-192.png";
const IC_SHOP_ICON = "https://ismoss990-web.github.io/IvoireChat/icon-boutique-192.png";
const IC_VOICE_ICON = "https://ismoss990-web.github.io/IvoireChat/notif-vocal-192.png";
const IC_MISSED_ICON = "https://ismoss990-web.github.io/IvoireChat/notif-appel-manque-192.png";
const IC_MSG_ICON = "https://ismoss990-web.github.io/IvoireChat/notif-message-192.png";
const IC_BADGE = "https://ismoss990-web.github.io/IvoireChat/badge-96.png";
const IC_BASE_URL = "https://ismoss990-web.github.io/IvoireChat/";

function slugifySender(str) {
  return String(str || "djelibox")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 40) || "djelibox";
}

function isSafeHttpsUrl(u) {
  return typeof u === "string" && /^https:\/\//i.test(u.trim());
}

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
    payload = { title: "DjeliBox", body: event.data ? event.data.text() : "Nouvelle activité" };
  }

  const rawType = String(payload.type || "message").toLowerCase();
  const rawTitle = String(payload.title || "DjeliBox").trim();
  const rawBody = String(payload.body || "Tu as reçu un nouveau message.").trim();

  const isMissedCall =
    rawType === "appel_manque" ||
    rawType === "missed_call" ||
    /appel\s*(vocal|vid[eé]o)?\s*manqu/i.test(rawTitle) ||
    /appel\s*(vocal|vid[eé]o)?\s*manqu/i.test(rawBody);
  const isCallEnded = rawType === "appel_termine" || rawType === "call_ended" || rawType === "cancel_call";
  const isIncomingCall = !isMissedCall && !isCallEnded && (rawType === "appel_entrant" || rawType === "incoming_call");
  const isVoiceMsg = !isMissedCall && !isIncomingCall && (
    rawType === "vocal" ||
    rawType === "audio" ||
    /message\s+vocal|note\s+vocale/i.test(rawBody)
  );
  const isShop = rawType === "boutique" || rawTitle.startsWith("🛍️");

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
  const senderKey = chatId || slugifySender(rawTitle);
  const targetUrl = payload.url || (chatId ? (IC_BASE_URL + "?chat=" + encodeURIComponent(chatId)) : IC_BASE_URL);

  // Tag stable par expéditeur / discussion pour éviter tout doublon dans la barre de notifications
  const tag = payload.tag || (
    isMissedCall
      ? ("djelibox-missed-" + senderKey)
      : isIncomingCall
        ? ("djelibox-call-" + (callId || senderKey))
        : ("djelibox-msg-" + senderKey)
  );

  // Priorité à la photo de profil si fournie, sinon vraie icône PNG dédiée selon le type
  const fallbackIcon = isMissedCall
    ? IC_MISSED_ICON
    : isVoiceMsg
      ? IC_VOICE_ICON
      : isShop
        ? IC_SHOP_ICON
        : (isIncomingCall ? IC_ICON : IC_MSG_ICON);

  const chosenIcon = isMissedCall
    ? (isSafeHttpsUrl(payload.icon) ? payload.icon : IC_MISSED_ICON)
    : (isSafeHttpsUrl(payload.icon) ? payload.icon : fallbackIcon);

  const options = {
    body: rawBody,
    icon: chosenIcon,
    badge: isSafeHttpsUrl(payload.badge) ? payload.badge : IC_BADGE,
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
      type: isMissedCall ? "appel_manque" : (isIncomingCall ? "appel_entrant" : (isVoiceMsg ? "vocal" : rawType)),
      chatId,
      callId,
      count: 1
    }
  };

  if (isSafeHttpsUrl(payload.image)) {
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
      { action: "reply", type: "text", title: "Répondre", placeholder: "Écrire une réponse…" }
    ];
  }

  event.waitUntil((async () => {
    try {
      const existing = await self.registration.getNotifications();
      let prevCount = 0;
      for (const n of existing) {
        const nType = String(n?.data?.type || "");
        const nCallId = String(n?.data?.callId || "");
        const nChatId = String(n?.data?.chatId || "");
        const sameCall = (callId && nCallId === callId) || (chatId && nChatId === chatId) || !callId;
        if (isMissedCall && nType === "appel_entrant" && sameCall) {
          n.close();
        } else if (!isIncomingCall && n.tag === tag) {
          prevCount = Number(n?.data?.count || 1);
          n.close();
        }
      }
      if (!isIncomingCall && !isMissedCall && prevCount >= 1) {
        const nextCount = prevCount + 1;
        options.data.count = nextCount;
        // Éviter le doublon visuel tout en indiquant clairement le nombre si plusieurs messages
        if (nextCount > 1 && rawBody.toLowerCase() !== "message vocal") {
          options.body = rawBody;
        }
      }
    } catch (_) {}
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

  async function djeliReadSwAuth() {
    return new Promise((resolve) => {
      try {
        const req = indexedDB.open("djelibox-sw-auth", 1);
        req.onupgradeneeded = () => {
          try { req.result.createObjectStore("kv"); } catch (_) {}
        };
        req.onsuccess = () => {
          try {
            const tx = req.result.transaction("kv", "readonly");
            const g = tx.objectStore("kv").get("session");
            g.onsuccess = () => resolve(g.result || null);
            g.onerror = () => resolve(null);
          } catch (_) { resolve(null); }
        };
        req.onerror = () => resolve(null);
      } catch (_) { resolve(null); }
    });
  }

  async function djeliSendQuickReply(cId, text) {
    const auth = await djeliReadSwAuth();
    if (!auth || !auth.supabaseUrl || !auth.anonKey || !auth.accessToken || !auth.userId) return false;
    try {
      const resp = await fetch(`${auth.supabaseUrl}/rest/v1/messages`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          apikey: auth.anonKey,
          Authorization: `Bearer ${auth.accessToken}`,
          Prefer: "return=minimal"
        },
        body: JSON.stringify({
          chat_id: cId,
          author_id: auth.userId,
          type: "text",
          text: String(text).slice(0, 4000),
          read_by: [auth.userId]
        })
      });
      return resp.ok;
    } catch (_) {
      return false;
    }
  }

  event.waitUntil(
    self.clients.matchAll({ type: "window", includeUncontrolled: true }).then(async (clientsArr) => {
      if (action === "reply") {
        const replyText = String(event.reply || "").trim();
        if (replyText && chatId) {
          const sentBg = await djeliSendQuickReply(chatId, replyText);
          if (sentBg) return;
          if (clientsArr.length) {
            for (const client of clientsArr) {
              try { client.postMessage({ type: "ivoirechat_quick_reply", chatId, text: replyText }); } catch (_) {}
            }
            return;
          }
        }
        if (self.clients.openWindow) return self.clients.openWindow(targetUrl);
        return;
      }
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

self.addEventListener("fetch", (event) => {
  const url = event.request && event.request.url ? event.request.url : "";
  if (url.indexOf("fonts.googleapis.com") !== -1 || url.indexOf("fonts.gstatic.com") !== -1) {
    event.respondWith(
      caches.open("djelibox-fonts-v1").then((cache) =>
        cache.match(event.request).then((cached) => {
          if (cached) return cached;
          return fetch(event.request).then((resp) => {
            if (resp && resp.ok) cache.put(event.request, resp.clone());
            return resp;
          }).catch(() => cached);
        })
      )
    );
  }
});
