// ===== SYNCHRONISATION TEMPS RÉEL SUPABASE (MESSAGES, CONTACTS, LOCALISATION, STORIES, STORAGE) =====
(function () {
  function getClient() {
    const sb = window.ivoireSupabase?.supabase;
    if (!sb) throw new Error("Supabase n’est pas encore configuré.");
    return sb;
  }

  function cfgQuotas() {
    return window.IVOIRECHAT_CONFIG?.QUOTAS || {
      MAX_MESSAGES_PAR_CHARGEMENT: 40,
      MAX_LONGUEUR_MESSAGE: 2000,
      MAX_PHOTO_MO: 5,
      MAX_AUDIO_MO: 5,
      MAX_VIDEO_MO: 20,
      MAX_DOC_MO: 10
    };
  }

  function adapterProfil(p) {
    if (!p) return null;
    return {
      uid: p.id,
      displayName: p.display_name || "Utilisateur",
      pseudo: p.pseudo || "",
      email: p.email || "",
      tel: p.phone || "",
      bio: p.bio || "",
      photoURL: p.photo_url || "",
      statut: p.status || "enligne",
      codeInvitation: p.invite_code || "",
      privacySettings: p.privacy_settings || {},
      isPro: !!p.is_pro,
      proCategory: p.pro_category || "",
      proLocation: p.pro_location || "",
      proCountry: p.pro_country || "",
      proDeliveryScope: p.pro_delivery_scope || "local",
      proHours: p.pro_hours || "",
      proDescription: p.pro_description || "",
      proCurrency: p.pro_currency || "XOF",
      proShopName: p.pro_shop_name || "",
      proPaymentMethods: Array.isArray(p.pro_payment_methods) ? p.pro_payment_methods : [],
      proPaymentLink: p.pro_payment_link || "",
      proSalesTerms: p.pro_sales_terms || "",
      proShopId: p.pro_shop_id || "",
      proShopAvatar: p.pro_shop_avatar || "",
      proShopPhone: p.pro_shop_phone || ""
    };
  }

  function adapterChat(c) {
    return {
      id: c.id,
      type: c.type,
      title: c.title || "",
      description: c.description || "",
      ownerUid: c.owner_id || "",
      createdBy: c.owner_id || "",
      members: Array.isArray(c.members) ? c.members : [],
      admins: Array.isArray(c.admins) ? c.admins : [],
      lastMessage: c.last_message || "",
      lastMessageType: c.last_message_type || "text",
      updatedAtMillis: c.updated_at ? new Date(c.updated_at).getTime() : Date.now()
    };
  }

  async function compresserImage(file, maxDim = 1280, quality = 0.8) {
    if (!file || !file.type.startsWith("image/") || file.size < (maxDim < 1000 ? 100 * 1024 : 200 * 1024)) return file;
    try {
      const url = URL.createObjectURL(file);
      const img = new Image();
      await new Promise((res, rej) => { img.onload = res; img.onerror = rej; img.src = url; });
      let w = img.naturalWidth || img.width;
      let h = img.naturalHeight || img.height;
      if (w > maxDim || h > maxDim) {
        const r = Math.min(maxDim / w, maxDim / h);
        w = Math.round(w * r);
        h = Math.round(h * r);
      }
      const canvas = document.createElement("canvas");
      canvas.width = w;
      canvas.height = h;
      canvas.getContext("2d").drawImage(img, 0, 0, w, h);
      URL.revokeObjectURL(url);
      const blob = await new Promise((res) => canvas.toBlob(res, "image/jpeg", quality));
      if (blob && blob.size < file.size) {
        return new File([blob], (file.name || "photo").replace(/\.[^.]+$/, "") + ".jpg", { type: "image/jpeg" });
      }
    } catch (_) {}
    return file;
  }

  let presenceChannel = null;
  let onlineUsersMap = new Map();
  let presenceListeners = new Set();

  const sync = {
    get enabled() {
      return !!window.ivoireSupabase?.ready;
    },
    presenceAvailable: true,

    async getPublicProfiles(uids) {
      const ids = [...new Set((uids || []).filter(Boolean))];
      if (!ids.length) return [];
      const sb = getClient();
      const { data: rpcData, error: rpcErr } = await sb.rpc("get_public_profiles", { p_uids: ids });
      if (!rpcErr && Array.isArray(rpcData)) {
        return rpcData.map(adapterProfil);
      }
      const { data, error } = await sb.from("profiles").select("*").in("id", ids);
      if (error) throw error;
      return (data || []).map(adapterProfil);
    },

    async searchProfiles(term, limit = 20) {
      const q = String(term || "").trim();
      if (!q) return [];
      const sb = getClient();
      const pattern = `%${q}%`;
      const clauses = [
        `display_name.ilike.${pattern}`,
        `pseudo.ilike.${pattern}`,
        `email.ilike.${pattern}`,
        `invite_code.ilike.${pattern}`
      ];
      const digits = q.replace(/\D/g, "");
      if (digits.length >= 8) {
        clauses.push(`phone.ilike.%${digits}%`);
        const tail = digits.slice(-8);
        if (tail && tail !== digits) clauses.push(`phone.ilike.%${tail}%`);
        clauses.push(`phone.ilike.${pattern}`);
      }
      const { data: rpcData, error: rpcErr } = await sb.rpc("search_profiles", { p_term: q, p_limit: limit });
      if (!rpcErr && Array.isArray(rpcData)) {
        return rpcData.map(adapterProfil);
      }
      const { data, error } = await sb
        .from("profiles")
        .select("*")
        .or(clauses.join(","))
        .limit(limit);
      if (error) throw error;
      return (data || []).map(adapterProfil);
    },

    async saveProfile(uid, payload) {
      if (!uid) return;
      const sb = getClient();
      const row = {
        id: uid,
        display_name: payload.displayName || "Utilisateur",
        pseudo: payload.pseudo || "",
        bio: payload.bio || "",
        status: payload.statut || "enligne",
        ...(payload.photoURL !== undefined ? { photo_url: payload.photoURL } : {}),
        ...(payload.email ? { email: payload.email } : {}),
        ...(payload.tel !== undefined ? { phone: payload.tel } : {}),
        ...(payload.codeInvitation ? { invite_code: payload.codeInvitation } : {}),
        ...(payload.privacySettings ? { privacy_settings: payload.privacySettings } : {}),
        ...(payload.isPro !== undefined ? { is_pro: !!payload.isPro } : {}),
        ...(payload.proCategory !== undefined ? { pro_category: String(payload.proCategory || "").slice(0, 80) } : {}),
        ...(payload.proLocation !== undefined ? { pro_location: String(payload.proLocation || "").slice(0, 120) } : {}),
        ...(payload.proCountry !== undefined ? { pro_country: String(payload.proCountry || "").slice(0, 60) } : {}),
        ...(payload.proDeliveryScope !== undefined ? { pro_delivery_scope: payload.proDeliveryScope === "international" ? "international" : "local" } : {}),
        ...(payload.proHours !== undefined ? { pro_hours: String(payload.proHours || "").slice(0, 120) } : {}),
        ...(payload.proDescription !== undefined ? { pro_description: String(payload.proDescription || "").slice(0, 400) } : {}),
        ...(payload.proCurrency !== undefined ? { pro_currency: String(payload.proCurrency || "XOF").slice(0, 12) } : {}),
        ...(payload.proPaymentMethods !== undefined ? { pro_payment_methods: Array.isArray(payload.proPaymentMethods) ? payload.proPaymentMethods : [] } : {}),
        ...(payload.proShopName !== undefined ? { pro_shop_name: String(payload.proShopName || "").slice(0, 80) } : {}),
        ...(payload.proPaymentLink !== undefined ? { pro_payment_link: String(payload.proPaymentLink || "").slice(0, 300) } : {}),
        ...(payload.proSalesTerms !== undefined ? { pro_sales_terms: String(payload.proSalesTerms || "").slice(0, 400) } : {}),
        ...(payload.proShopId ? { pro_shop_id: String(payload.proShopId).trim() } : {}),
        ...(payload.proShopAvatar !== undefined ? { pro_shop_avatar: String(payload.proShopAvatar || "").trim() } : {}),
        ...(payload.proShopPhone !== undefined ? { pro_shop_phone: String(payload.proShopPhone || "").slice(0, 40) } : {}),
        last_seen: new Date().toISOString()
      };
      const { error } = await sb.from("profiles").upsert(row, { onConflict: "id" });
      if (error) throw error;
    },

    async updatePrivacySettings(uid, prefs) {
      const sb = getClient();
      const { error } = await sb.from("profiles").update({ privacy_settings: prefs }).eq("id", uid);
      if (error) throw error;
    },

    async listMyContacts(uid) {
      const sb = getClient();
      const { data, error } = await sb.from("contacts").select("contact_id").eq("owner_id", uid);
      if (error) throw error;
      return (data || []).map((x) => ({ uid: x.contact_id }));
    },

    async addContact(ownerUid, contactUid) {
      if (!ownerUid || !contactUid || ownerUid === contactUid) return;
      const sb = getClient();
      await sb.from("contacts").upsert({ owner_id: ownerUid, contact_id: contactUid }, { onConflict: "owner_id,contact_id" });
    },

    async listMyChats(uid) {
      const sb = getClient();
      const { data, error } = await sb
        .from("chats")
        .select("*")
        .contains("members", [uid])
        .order("updated_at", { ascending: false })
        .limit(50);
      if (error) throw error;
      return (data || []).map(adapterChat);
    },

    listenToUserChats(uid, onUpdate, onError) {
      const sb = getClient();
      let timer = null;
      const trigger = () => {
        clearTimeout(timer);
        timer = setTimeout(async () => {
          try {
            const list = await sync.listMyChats(uid);
            onUpdate(list);
          } catch (e) {
            onError?.(e);
          }
        }, 180);
      };
      const channel = sb
        .channel("user-chats-" + uid + "-" + Math.random().toString(36).slice(2, 7))
        .on("postgres_changes", { event: "*", schema: "public", table: "chats" }, trigger)
        .on("postgres_changes", { event: "INSERT", schema: "public", table: "messages" }, trigger)
        .on("postgres_changes", { event: "UPDATE", schema: "public", table: "messages" }, trigger)
        .subscribe();
      return () => { clearTimeout(timer); sb.removeChannel(channel); };
    },

    async createOrGetPrivateChat(uid, otherUid) {
      const sb = getClient();
      const { data: existing, error: findErr } = await sb
        .from("chats")
        .select("*")
        .eq("type", "private")
        .contains("members", [uid, otherUid]);
      if (findErr) throw findErr;
      const exact = (existing || []).find((c) => Array.isArray(c.members) && c.members.length === 2);
      if (exact) return adapterChat(exact);

      const { data, error } = await sb
        .from("chats")
        .insert({
          type: "private",
          owner_id: uid,
          members: [uid, otherUid],
          admins: [uid, otherUid]
        })
        .select()
        .single();
      if (error) throw error;
      return adapterChat(data);
    },

    async createGroupChat(ownerUid, title, memberUids, adminUids = [], description = "") {
      const sb = getClient();
      const members = [...new Set([ownerUid, ...(memberUids || [])])];
      const admins = [...new Set([ownerUid, ...(adminUids || [])])];
      const { data, error } = await sb
        .from("chats")
        .insert({
          type: "group",
          title,
          description,
          owner_id: ownerUid,
          members,
          admins,
          last_message: "Groupe créé"
        })
        .select()
        .single();
      if (error) throw error;
      return adapterChat(data);
    },

    async updateGroup(chatId, _actorUid, changes) {
      const sb = getClient();
      const { data, error } = await sb
        .from("chats")
        .update({
          ...(changes.title ? { title: changes.title } : {}),
          ...(changes.members ? { members: changes.members } : {}),
          ...(changes.admins ? { admins: changes.admins } : {}),
          updated_at: new Date().toISOString()
        })
        .eq("id", chatId)
        .select()
        .single();
      if (error) throw error;
      return adapterChat(data);
    },

    async loadMessages(chatId) {
      if (!chatId || !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(String(chatId))) {
        return [];
      }
      const sb = getClient();
      const limit = cfgQuotas().MAX_MESSAGES_PAR_CHARGEMENT || 40;
      const { data, error } = await sb
        .from("messages")
        .select("*")
        .eq("chat_id", chatId)
        .order("created_at", { ascending: false })
        .limit(limit);
      if (error) throw error;
      return (data || []).reverse();
    },

    async loadAllMessages(chatId) {
      const sb = getClient();
      if (!chatId) return [];
      const all = [];
      const pageSize = 1000;
      for (let from = 0; ; from += pageSize) {
        const { data, error } = await sb.from("messages").select("*")
          .eq("chat_id", chatId).order("created_at", { ascending: true })
          .range(from, from + pageSize - 1);
        if (error) throw error;
        all.push(...(data || []));
        if (!data || data.length < pageSize) break;
      }
      return all;
    },

    listenToMessages(chatId, onMessages, onError) {
      if (!chatId || !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(String(chatId))) {
        try { onMessages?.([]); } catch (_) {}
        return () => {};
      }
      const sb = getClient();
      let cache = [];
      let stopped = false;

      const mergeMsg = (row) => {
        if (!row || !row.id) return;
        const idx = cache.findIndex((m) => m.id === row.id);
        if (idx >= 0) cache[idx] = { ...cache[idx], ...row };
        else cache.push(row);
        cache.sort((a, b) => new Date(a.created_at || 0) - new Date(b.created_at || 0));
        if (!stopped) onMessages([...cache]);
      };

      const removeMsg = (id) => {
        if (!id) return;
        const next = cache.filter((m) => m.id !== id);
        if (next.length !== cache.length) {
          cache = next;
          if (!stopped) onMessages([...cache]);
        }
      };

      sync.loadMessages(chatId).then((msgs) => {
        if (stopped) return;
        cache = msgs || [];
        onMessages([...cache]);
      }).catch((e) => onError?.(e));

      const dbChannel = sb
        .channel("chat-messages-" + chatId + "-" + Math.random().toString(36).slice(2, 7))
        .on("postgres_changes", { event: "INSERT", schema: "public", table: "messages", filter: `chat_id=eq.${chatId}` }, (payload) => {
          mergeMsg(payload.new);
        })
        .on("postgres_changes", { event: "UPDATE", schema: "public", table: "messages", filter: `chat_id=eq.${chatId}` }, (payload) => {
          mergeMsg(payload.new);
        })
        .on("postgres_changes", { event: "DELETE", schema: "public", table: "messages", filter: `chat_id=eq.${chatId}` }, (payload) => {
          const oldId = payload.old?.id;
          if (oldId) {
            cache = cache.filter((m) => m.id !== oldId);
            if (!stopped) onMessages([...cache]);
          }
        })
        .subscribe();

      const fastChannel = sb
        .channel("fast-chat-" + chatId, { config: { broadcast: { self: false } } })
        .on("broadcast", { event: "new-msg" }, ({ payload }) => {
          if (payload?.msg) mergeMsg(payload.msg);
        })
        .on("broadcast", { event: "msg-delete" }, ({ payload }) => {
          if (payload?.id) removeMsg(payload.id);
        })
        .on("broadcast", { event: "read-receipt" }, ({ payload }) => {
          if (!payload?.readerUid || !Array.isArray(payload?.msgIds)) return;
          let changed = false;
          payload.msgIds.forEach((id) => {
            const m = cache.find((x) => x.id === id);
            if (m) {
              const rb = Array.isArray(m.read_by) ? m.read_by : [];
              if (!rb.includes(payload.readerUid)) {
                m.read_by = [...rb, payload.readerUid];
                changed = true;
              }
            }
          });
          if (changed && !stopped) onMessages([...cache]);
        })
        .subscribe();

      return () => {
        stopped = true;
        sb.removeChannel(dbChannel);
        sb.removeChannel(fastChannel);
      };
    },

    async sendMessage(chatId, payload) {
      const sb = getClient();
      const maxLen = cfgQuotas().MAX_LONGUEUR_MESSAGE || 2000;
      const text = String(payload.text || "").slice(0, maxLen);
      const rowToInsert = {
        chat_id: chatId,
        author_id: payload.authorUid,
        type: payload.type || "text",
        text,
        location: payload.location || null,
        media_url: payload.mediaUrl || "",
        media_type: payload.mediaType || "",
        media_name: payload.mediaName || "",
        duration_seconds: Number(payload.durationSeconds) || 0,
        read_by: [payload.authorUid]
      };
      if (payload.replyTo) rowToInsert.reply_to = payload.replyTo;
      let { data: inserted, error } = await sb.from("messages").insert(rowToInsert).select().single();
      if (error && rowToInsert.reply_to && /reply_to/i.test(error.message || "")) {
        delete rowToInsert.reply_to;
        ({ data: inserted, error } = await sb.from("messages").insert(rowToInsert).select().single());
      }
      if (error) throw error;

      // Diffusion instantanée (<100 ms) en attendant le statut SUBSCRIBED
      try {
        const ch = sb.channel("fast-chat-" + chatId, { config: { broadcast: { ack: true } } });
        await new Promise((resolve) => {
          let done = false;
          const finish = () => { if (!done) { done = true; resolve(); } };
          setTimeout(finish, 900);
          ch.subscribe((status) => {
            if (status === "SUBSCRIBED" || status === "CHANNEL_ERROR" || status === "TIMED_OUT") finish();
          });
        });
        await ch.send({ type: "broadcast", event: "new-msg", payload: { msg: inserted } });
        setTimeout(() => { try { sb.removeChannel(ch); } catch (_) {} }, 1500);
      } catch (_) {}

      const preview =
        payload.type === "location" ? "📍 Position partagée" :
        payload.type === "photo" ? "Photo" :
        payload.type === "video" ? "Vidéo" :
        payload.type === "audio" ? "Message vocal" :
        payload.type === "doc" ? (payload.mediaName || "Document") : text;

      await sb.from("chats").update({
        last_message: preview.slice(0, 120),
        last_message_type: payload.type || "text",
        updated_at: new Date().toISOString()
      }).eq("id", chatId);

      // Notification Web Push en arrière-plan (sans bloquer l'envoi du message)
      (async () => {
        try {
          const sendFn = window.ivoireDataSync?.sendPushNotification;
          if (typeof sendFn !== "function") return;
          const { data: chatRow } = await sb.from("chats").select("members,title,type").eq("id", chatId).maybeSingle();
          const isGroup = chatRow?.type === "group";
          const others = (chatRow?.members || []).filter((id) => id && id !== payload.authorUid);
          if (!others.length) return;
          let senderName = String(payload.authorName || "").trim();
          if (!senderName && payload.authorUid) {
            try {
              const { data: prof } = await sb.rpc("get_public_profiles", { p_uids: [payload.authorUid] }).maybeSingle();
              senderName = String(prof?.display_name || prof?.full_name || prof?.name || "").trim();
            } catch (_) {}
          }
          if (!senderName) {
            try { senderName = String(localStorage.getItem("ivoirechat-nom") || "").trim(); } catch (_) {}
          }
          if (!senderName) senderName = "DjeliBox";
          const titre = isGroup ? (chatRow.title || "Nouveau message") : senderName;
          const corps = isGroup ? (senderName + " : " + preview.slice(0, 100)) : preview.slice(0, 120);
          await Promise.allSettled(others.map(async (targetId) => {
            if (typeof window.ivoireDataSync?.createNotification === "function") {
              await window.ivoireDataSync.createNotification(targetId, "message", titre, corps).catch(() => {});
            }
            return sendFn(targetId, {
              title: titre,
              body: corps,
              type: "message",
              chatId: String(chatId),
              tag: "ivoirechat-msg-" + chatId
            });
          }));
        } catch (pushErr) {
          console.warn("[DjeliBox push message]", pushErr);
        }
      })();
    },

    async updateMessage(chatId, msgId, newText) {
      const sb = getClient();
      const { data: authData } = await sb.auth.getUser();
      const uid = authData?.user?.id;
      if (!uid) throw new Error("Connecte-toi pour modifier ce message.");
      const { data, error } = await sb.from("messages")
        .update({ text: String(newText || "").slice(0, 2000), edited: true })
        .eq("id", msgId).eq("chat_id", chatId).eq("author_id", uid)
        .select("id").maybeSingle();
      if (error) throw error;
      if (!data) throw new Error("Seul l’auteur peut modifier ce message.");
      try {
        const { data: latest } = await sb.from("messages").select("id").eq("chat_id", chatId).order("created_at", { ascending: false }).limit(1).maybeSingle();
        if (latest?.id === msgId) {
          await sb.from("chats").update({ last_message: String(newText || "").slice(0, 120), updated_at: new Date().toISOString() }).eq("id", chatId);
        }
      } catch (_) {}
    },

    async deleteMessage(chatId, msgId) {
      const sb = getClient();
      const { data: authData } = await sb.auth.getUser();
      const uid = authData?.user?.id;
      if (!uid) throw new Error("Connecte-toi pour supprimer ce message.");
      const { data, error } = await sb.from("messages").delete()
        .eq("id", msgId).eq("chat_id", chatId).eq("author_id", uid)
        .select("id").maybeSingle();
      if (error) throw error;
      if (!data) throw new Error("La suppression est réservée à l’auteur du message.");
      try {
        const fast = sb.channel("fast-chat-" + chatId);
        await fast.send({ type: "broadcast", event: "msg-delete", payload: { id: msgId } });
      } catch (_) {}
    },

    async markMessagesRead(chatId, msgIds, readerUid) {
      if (!msgIds?.length || !readerUid) return;
      const sb = getClient();
      const { data } = await sb.from("messages").select("id,read_by").in("id", msgIds);
      const updatedIds = [];
      for (const m of data || []) {
        const current = Array.isArray(m.read_by) ? m.read_by : [];
        if (!current.includes(readerUid)) {
          await sb.from("messages").update({ read_by: [...current, readerUid] }).eq("id", m.id);
          updatedIds.push(m.id);
        }
      }
      if (updatedIds.length && chatId) {
        try {
          const ch = sb.channel("fast-chat-" + chatId);
          await ch.subscribe();
          await ch.send({ type: "broadcast", event: "read-receipt", payload: { chatId, msgIds: updatedIds, readerUid } });
          setTimeout(() => { try { sb.removeChannel(ch); } catch (_) {} }, 1000);
        } catch (_) {}
      }
    },

    async setMessageFavorite(_chatId, msgId, uid, isFav) {
      const sb = getClient();
      const { data, error } = await sb.from("messages").select("favorited_by").eq("id", msgId).single();
      if (error) throw error;
      const list = Array.isArray(data.favorited_by) ? data.favorited_by : [];
      const next = isFav ? [...new Set([...list, uid])] : list.filter((x) => x !== uid);
      const { error: upErr } = await sb.from("messages").update({ favorited_by: next }).eq("id", msgId);
      if (upErr) throw upErr;
    },

    async hideMessagesForUser(uid, chatId, messageIds) {
      const sb = getClient();
      const ids = [...new Set((messageIds || []).filter(Boolean))];
      if (!uid || !chatId || !ids.length) return;
      const rows = ids.map(message_id => ({ user_id: uid, chat_id: chatId, message_id }));
      const { error } = await sb.from("user_hidden_messages").upsert(rows, { onConflict: "user_id,message_id" });
      if (error) throw error;
    },

    async listHiddenMessages(uid) {
      const sb = getClient();
      if (!uid) return [];
      const { data, error } = await sb.from("user_hidden_messages").select("message_id").eq("user_id", uid);
      if (error) throw error;
      return (data || []).map(row => row.message_id);
    },

    async hideAllMessagesForUser(uid, chatId) {
      const sb = getClient();
      if (!uid || !chatId) return [];
      const ids = [];
      const pageSize = 1000;
      for (let from = 0; ; from += pageSize) {
        const { data, error } = await sb.from("messages").select("id")
          .eq("chat_id", chatId).range(from, from + pageSize - 1);
        if (error) throw error;
        ids.push(...(data || []).map(row => row.id));
        if (!data || data.length < pageSize) break;
      }
      for (let i = 0; i < ids.length; i += 500) {
        await this.hideMessagesForUser(uid, chatId, ids.slice(i, i + 500));
      }
      return ids;
    },

    async hideChatForUser(uid, chatId, hidden = true) {
      const sb = getClient();
      if (!uid || !chatId) return;
      if (hidden) {
        const { error } = await sb.from("user_hidden_chats").upsert({ user_id: uid, chat_id: chatId }, { onConflict: "user_id,chat_id" });
        if (error) throw error;
      } else {
        const { error } = await sb.from("user_hidden_chats").delete().eq("user_id", uid).eq("chat_id", chatId);
        if (error) throw error;
      }
    },

    async listHiddenChats(uid) {
      const sb = getClient();
      if (!uid) return [];
      const { data, error } = await sb.from("user_hidden_chats").select("chat_id").eq("user_id", uid);
      if (error) throw error;
      return (data || []).map(row => row.chat_id);
    },

    async setUserBlocked(ownerUid, blockedUid, blocked = true) {
      const sb = getClient();
      if (!ownerUid || !blockedUid || ownerUid === blockedUid) throw new Error("Contact invalide.");
      if (blocked) {
        const { error } = await sb.from("user_blocked_users").upsert({ owner_id: ownerUid, blocked_user_id: blockedUid }, { onConflict: "owner_id,blocked_user_id" });
        if (error) throw error;
      } else {
        const { error } = await sb.from("user_blocked_users").delete().eq("owner_id", ownerUid).eq("blocked_user_id", blockedUid);
        if (error) throw error;
      }
    },

    async listBlockedUsers(ownerUid) {
      const sb = getClient();
      if (!ownerUid) return [];
      const { data, error } = await sb.from("user_blocked_users").select("blocked_user_id").eq("owner_id", ownerUid);
      if (error) throw error;
      return (data || []).map(row => row.blocked_user_id);
    },

    // ===== STOCKAGE MÉDIAS SUPABASE (AVEC COMPRESSION ET QUOTAS) =====
    async uploadMedia(uid, file, folder = "chat") {
      const sb = getClient();
      const q = cfgQuotas();
      const isImg = file.type.startsWith("image/");
      const isVid = file.type.startsWith("video/");
      const isAud = file.type.startsWith("audio/");

      const dataSaver = typeof window.ivoireDataSaverEnabled === "function" && window.ivoireDataSaverEnabled();
      let finalFile = isImg ? await compresserImage(file, dataSaver ? 900 : 1280, dataSaver ? 0.65 : 0.8) : file;
      const maxBytes = isImg
        ? q.MAX_PHOTO_MO * 1024 * 1024
        : isVid
        ? q.MAX_VIDEO_MO * 1024 * 1024
        : isAud
        ? q.MAX_AUDIO_MO * 1024 * 1024
        : q.MAX_DOC_MO * 1024 * 1024;

      if (finalFile.size > maxBytes) {
        const maxMo = Math.round(maxBytes / (1024 * 1024));
        throw new Error(`Fichier trop volumineux pour le quota gratuit (maximum ${maxMo} Mo).`);
      }

      const ext = (finalFile.name || "bin").split(".").pop().replace(/[^a-z0-9]/gi, "") || "bin";
      const path = `${uid}/${folder}/${Date.now()}-${Math.random().toString(36).slice(2, 7)}.${ext}`;
      const bucket = ["chats", "chat", "channel-posts"].includes(folder) ? "djelibox-prive" : "ivoirechat-media";
      const { error } = await sb.storage.from(bucket).upload(path, finalFile, {
        cacheControl: "3600",
        upsert: false
      });
      if (error) throw error;
      // Pour djelibox-prive, l'URL stockée est une référence ré-signée à l'affichage.
      // Pour ivoirechat-media (déjà privé en base), on signe tout de suite (7 jours) + fallback auto-signeur.
      if (bucket === "ivoirechat-media") {
        const { data: signed, error: signErr } = await sb.storage.from(bucket).createSignedUrl(path, 60 * 60 * 24 * 7);
        if (!signErr && signed && signed.signedUrl) {
          return { url: signed.signedUrl, path, size: finalFile.size, name: finalFile.name };
        }
      }
      const { data: pub } = sb.storage.from(bucket).getPublicUrl(path);
      return { url: pub.publicUrl, path, size: finalFile.size, name: finalFile.name };
    },

    // ===== LOCALISATION TEMPS RÉEL & RECHERCHE DE LIEU (OPENSTREETMAP) =====
    async updateLiveLocation(chatId, userId, coords, durationMinutes = 30) {
      const sb = getClient();
      const expiresAt = new Date(Date.now() + durationMinutes * 60 * 1000).toISOString();
      const { error } = await sb.from("live_locations").upsert({
        chat_id: chatId,
        user_id: userId,
        latitude: coords.latitude,
        longitude: coords.longitude,
        accuracy: coords.accuracy || null,
        expires_at: expiresAt,
        updated_at: new Date().toISOString()
      }, { onConflict: "chat_id,user_id" });
      if (error) throw error;
    },

    async stopLiveLocation(chatId, userId) {
      const sb = getClient();
      await sb.from("live_locations").delete().eq("chat_id", chatId).eq("user_id", userId);
    },

    listenLiveLocations(chatId, onChange) {
      const sb = getClient();
      const fetchNow = async () => {
        const { data } = await sb
          .from("live_locations")
          .select("*")
          .eq("chat_id", chatId)
          .gt("expires_at", new Date().toISOString());
        onChange(data || []);
      };
      fetchNow();
      const channel = sb
        .channel("live-loc-" + chatId + "-" + Math.random().toString(36).slice(2, 7))
        .on("postgres_changes", { event: "*", schema: "public", table: "live_locations", filter: `chat_id=eq.${chatId}` }, fetchNow)
        .subscribe();
      return () => sb.removeChannel(channel);
    },

    async searchPlacesOSM(query) {
      const q = String(query || "").trim();
      if (q.length < 2) return [];
      const url = `https://nominatim.openstreetmap.org/search?format=json&limit=6&q=${encodeURIComponent(q)}`;
      const res = await fetch(url, { headers: { Accept: "application/json" } });
      if (!res.ok) throw new Error("Recherche de lieu indisponible.");
      const data = await res.json();
      return (data || []).map((item) => ({
        name: item.display_name,
        shortName: item.name || item.display_name.split(",")[0],
        latitude: Number(item.lat),
        longitude: Number(item.lon)
      }));
    },

    // ===== STORIES =====
    async publishStory(payload) {
      const sb = getClient();
      const { data, error } = await sb
        .from("stories")
        .insert({
          author_id: payload.authorUid,
          type: payload.type || "texte",
          text: payload.text || "",
          style: payload.style || null,
          question: payload.question || "",
          options: payload.options || null,
          media_url: payload.mediaUrl || "",
          caption: payload.caption || "",
          audience: payload.audience || "contacts",
          excluded_uids: payload.excludedUids || [],
          allowed_uids: payload.allowedUids || []
        })
        .select()
        .single();
      if (error) throw error;
      return data.id;
    },

    async listVisibleStories(viewerUid) {
      const sb = getClient();
      const { data, error } = await sb
        .from("stories")
        .select("*")
        .gt("expires_at", new Date().toISOString())
        .order("created_at", { ascending: false })
        .limit(80);
      if (error) throw error;
      return (data || []).filter((s) => {
        if (s.author_id === viewerUid) return true;
        if (s.audience === "personne") return false;
        if (s.audience === "sauf") return !(s.excluded_uids || []).includes(viewerUid);
        if (s.audience === "selection") return (s.allowed_uids || []).includes(viewerUid);
        return true;
      });
    },

    async getStoryInteractions(storyId) {
      const sb = getClient();
      const [{ data: story }, { data: comments }] = await Promise.all([
        sb.from("stories").select("views,reactions,votes").eq("id", storyId).maybeSingle(),
        sb.from("story_comments").select("*").eq("story_id", storyId).order("created_at", { ascending: true })
      ]);
      return {
        views: story?.views || [],
        reactions: story?.reactions || {},
        votes: story?.votes || {},
        comments: (comments || []).map((c) => ({
          id: c.id,
          uid: c.author_id,
          nom: c.author_name,
          texte: c.text,
          date: new Date(c.created_at).getTime(),
          reponses: []
        }))
      };
    },

    async addStoryView(storyId, viewerUid) {
      const sb = getClient();
      const { data } = await sb.from("stories").select("views").eq("id", storyId).maybeSingle();
      const views = Array.isArray(data?.views) ? data.views : [];
      if (!views.includes(viewerUid)) {
        await sb.from("stories").update({ views: [...views, viewerUid] }).eq("id", storyId);
      }
    },

    async setStoryReaction(storyId, uid, emoji, nom) {
      const sb = getClient();
      const { data } = await sb.from("stories").select("reactions").eq("id", storyId).maybeSingle();
      const reactions = data?.reactions && typeof data.reactions === "object" ? { ...data.reactions } : {};
      if (!emoji) delete reactions[uid];
      else reactions[uid] = { emoji, nom, date: Date.now() };
      await sb.from("stories").update({ reactions }).eq("id", storyId);
    },

    async voteStoryPoll(storyId, uid, optionIdx) {
      const sb = getClient();
      const { data } = await sb.from("stories").select("votes").eq("id", storyId).maybeSingle();
      const votes = data?.votes && typeof data.votes === "object" ? { ...data.votes } : {};
      votes[uid] = optionIdx;
      await sb.from("stories").update({ votes }).eq("id", storyId);
    },

    async addStoryComment(storyId, uid, nom, texte) {
      const sb = getClient();
      const { data, error } = await sb
        .from("story_comments")
        .insert({ story_id: storyId, author_id: uid, author_name: nom, text: texte })
        .select()
        .single();
      if (error) throw error;
      return { id: data.id, uid, nom, texte, date: new Date(data.created_at).getTime(), reponses: [] };
    },

    async deleteStoryComment(_storyId, commentId) {
      const sb = getClient();
      const { error } = await sb.from("story_comments").delete().eq("id", commentId);
      if (error) throw error;
    },

    async deleteStory(storyId) {
      const sb = getClient();
      const { error } = await sb.from("stories").delete().eq("id", storyId);
      if (error) throw error;
    },

    listenToStories(viewerUid, onUpdate, onError) {
      const sb = getClient();
      if (!viewerUid) return () => {};
      let timer = null;
      const refresh = () => {
        clearTimeout(timer);
        timer = setTimeout(async () => {
          try {
            const list = await sync.listVisibleStories(viewerUid);
            onUpdate(list);
          } catch (e) {
            onError?.(e);
          }
        }, 200);
      };
      const ch = sb
        .channel("stories-live-" + viewerUid + "-" + Math.random().toString(36).slice(2, 7))
        .on("postgres_changes", { event: "*", schema: "public", table: "stories" }, refresh)
        .on("postgres_changes", { event: "*", schema: "public", table: "story_comments" }, refresh)
        .subscribe();
      return () => {
        clearTimeout(timer);
        try { sb.removeChannel(ch); } catch (_) {}
      };
    },

    // ===== PRÉSENCE EN LIGNE (SUPABASE REALTIME PRESENCE - 0 OCTET EN BDD) =====
    async startPresence(uid, visibility = "contacts") {
      const sb = getClient();
      if (presenceChannel) {
        await sb.removeChannel(presenceChannel);
        presenceChannel = null;
      }
      if (visibility === "personne") return () => {};
      presenceChannel = sb.channel("ivoirechat-presence", { config: { presence: { key: uid } } });
      presenceChannel
        .on("presence", { event: "sync" }, () => {
          const state = presenceChannel.presenceState();
          onlineUsersMap = new Map();
          Object.keys(state).forEach((k) => {
            onlineUsersMap.set(k, { state: "online" });
          });
          presenceListeners.forEach((cb) => cb());
        })
        .subscribe(async (status) => {
          if (status === "SUBSCRIBED") {
            await presenceChannel.track({ online_at: new Date().toISOString() });
          }
        });
      return async () => {
        if (presenceChannel) {
          await sb.removeChannel(presenceChannel);
          presenceChannel = null;
        }
      };
    },

    isUserOnline(targetUid) {
      return onlineUsersMap.get(targetUid)?.state === "online";
    },

    listenAllPresence(onChange) {
      const notify = () => { try { onChange(onlineUsersMap); } catch (_) {} };
      presenceListeners.add(notify);
      notify();
      return () => presenceListeners.delete(notify);
    },

    listenPresence(targetUid, onData) {
      const notify = () => {
        onData(onlineUsersMap.get(targetUid) || { state: "offline" });
      };
      presenceListeners.add(notify);
      notify();
      return () => presenceListeners.delete(notify);
    }
  };

  sync._adapterProfil = adapterProfil;
  window.ivoireDataSync = sync;
  document.dispatchEvent(new CustomEvent("ivoirechat-sync-ready"));
})();

// ===== EXTENSIONS CLOUD COMPLETES (REACTIONS, FRAPPE, NOTES, APPELS, NOTIFS, STORIES) =====
(function extendIvoireSync() {
  const s = window.ivoireDataSync;
  if (!s) return;
  const client = () => window.ivoireSupabase?.supabase || window.ivoireSupabase?.client || window.ivoireSupabaseClient;

  // Typing indicator via Realtime Broadcast (0 octet en BDD)
  const typingChannels = new Map();
  s.sendTyping = async function (chatId, userId, isTypingOrState, displayName) {
    const sb = client();
    if (!sb || !chatId || !userId) return;
    const state = typeof isTypingOrState === "string" ? isTypingOrState : (isTypingOrState ? "typing" : "");
    const payload = { userId, isTyping: !!state, state, displayName: displayName || "" };
    let ch = typingChannels.get(chatId);
    if (!ch) {
      ch = sb.channel("typing-" + chatId, { config: { broadcast: { self: false } } });
      typingChannels.set(chatId, ch);
      await ch.subscribe();
    } else if (ch.state !== "joined") {
      await ch.subscribe();
    }
    await ch.send({ type: "broadcast", event: "typing", payload }).catch(() => {});
  };
  s.setTypingStatus = s.sendTyping;

  s.listenTyping = function (chatId, myUid, callback) {
    const sb = client();
    if (!sb || !chatId) return () => {};
    let ch = typingChannels.get(chatId);
    if (!ch) {
      ch = sb.channel("typing-" + chatId);
      typingChannels.set(chatId, ch);
    }
    ch.on("broadcast", { event: "typing" }, ({ payload }) => {
      if (payload && payload.userId !== myUid) callback(payload);
    });
    if (ch.state !== "joined") ch.subscribe();
    return () => {
      try { sb.removeChannel(ch); typingChannels.delete(chatId); } catch (_) {}
    };
  };

  // Reactions sur messages (JSONB { "👍": [uid1, uid2] })
  s.toggleMessageReaction = async function (messageId, userId, emoji) {
    const sb = client();
    if (!sb || !messageId || !userId || !emoji) return;
    const { data, error } = await sb.from("messages").select("reactions").eq("id", messageId).single();
    if (error) throw error;
    const reactions = Object.assign({}, data?.reactions || {});
    const list = Array.isArray(reactions[emoji]) ? [...reactions[emoji]] : [];
    const idx = list.indexOf(userId);
    if (idx >= 0) list.splice(idx, 1);
    else list.push(userId);
    if (list.length) reactions[emoji] = list;
    else delete reactions[emoji];
    const { error: upErr } = await sb.from("messages").update({ reactions }).eq("id", messageId);
    if (upErr) throw upErr;
    return reactions;
  };



  // Notes personnelles en ligne
  s.listUserNotes = async function (uid) {
    const sb = client();
    if (!sb || !uid) return [];
    const { data, error } = await sb.from("user_notes").select("*").eq("user_id", uid).order("updated_at", { ascending: false }).limit(200);
    if (error) return [];
    return data || [];
  };
  s.upsertUserNote = async function (uid, note) {
    const sb = client();
    if (!sb || !uid || !note?.id) return;
    await sb.from("user_notes").upsert({
      id: note.id,
      user_id: uid,
      title: note.titre || "",
      content: note.contenu || "",
      favori: !!note.favori,
      supprime: !!note.supprime,
      deleted_at: note.deletedAt ? new Date(note.deletedAt).toISOString() : null,
      updated_at: new Date().toISOString()
    });
  };
  s.deleteUserNote = async function (uid, noteId) {
    const sb = client();
    if (!sb || !uid || !noteId) return;
    await sb.from("user_notes").delete().eq("id", noteId).eq("user_id", uid);
  };

  // Historique des appels en ligne
  s.logCall = async function (entry) {
    const sb = client();
    if (!sb || !entry?.callerId || !entry?.calleeId) return;
    const { error } = await sb.from("call_logs").insert({
      caller_id: entry.callerId,
      callee_id: entry.calleeId,
      chat_id: entry.chatId || "",
      call_type: entry.callType === "video" ? "video" : "audio",
      status: ["completed", "missed", "rejected", "cancelled"].includes(entry.status) ? entry.status : "completed",
      duration_seconds: Math.max(0, Math.round(Number(entry.durationSeconds) || 0))
    });
    if (error) throw error;
  };
  s.listCallLogs = async function (uid) {
    const sb = client();
    if (!sb || !uid) return [];
    const { data, error } = await sb.from("call_logs").select("*").or(`caller_id.eq.${uid},callee_id.eq.${uid}`).order("created_at", { ascending: false }).limit(50);
    if (error) throw error;
    return data || [];
  };

  // Signalements
  s.submitReport = async function (reporterId, chatId, targetUserId, reason) {
    const sb = client();
    if (!sb || !reporterId || !reason) return;
    const { error } = await sb.from("reports").insert({
      reporter_id: reporterId,
      chat_id: chatId || "",
      target_user_id: targetUserId || null,
      reason: String(reason).slice(0, 500)
    });
    if (error) throw error;
  };

  // Notifications en ligne
  s.listNotifications = async function (uid) {
    const sb = client();
    if (!sb || !uid) return [];
    const { data, error } = await sb.from("notifications").select("*").eq("user_id", uid).order("created_at", { ascending: false }).limit(100);
    if (error) throw error;
    return data || [];
  };
  s.getLastMessageStatuses = async function (uid, chatIds) {
    const sb = client();
    const map = {};
    if (!sb || !uid || !Array.isArray(chatIds) || !chatIds.length) return map;
    try {
      const { data, error } = await sb
        .from("messages")
        .select("chat_id, author_id, read_by, created_at")
        .in("chat_id", chatIds)
        .order("created_at", { ascending: false })
        .limit(Math.min(chatIds.length * 4, 200));
      if (error || !Array.isArray(data)) return map;
      data.forEach((m) => {
        if (!map[m.chat_id]) {
          const rb = Array.isArray(m.read_by) ? m.read_by : [];
          map[m.chat_id] = {
            authorId: m.author_id || "",
            readByOthers: rb.some((id) => id && id !== m.author_id)
          };
        }
      });
    } catch (_) {}
    return map;
  };
  s.getUnreadCounts = async function (uid, chatIds) {
    const sb = client();
    const counts = {};
    if (!sb || !uid || !Array.isArray(chatIds) || !chatIds.length) return counts;
    try {
      const { data, error } = await sb
        .from("messages")
        .select("chat_id, author_id, read_by, created_at")
        .in("chat_id", chatIds)
        .neq("author_id", uid)
        .order("created_at", { ascending: false })
        .limit(500);
      if (error || !Array.isArray(data)) return counts;
      data.forEach((m) => {
        const rb = Array.isArray(m.read_by) ? m.read_by : [];
        if (!rb.includes(uid)) {
          counts[m.chat_id] = (counts[m.chat_id] || 0) + 1;
        }
      });
    } catch (_) {}
    return counts;
  };
  s.listMissedCallSignals = async function (uid) {
    const sb = client();
    if (!sb || !uid) return [];
    try {
      const { data, error } = await sb
        .from("call_signals")
        .select("id, caller_id, call_type, status, duration_seconds, created_at")
        .eq("callee_id", uid)
        .in("status", ["ringing", "ended"])
        .order("created_at", { ascending: false })
        .limit(20);
      if (error || !Array.isArray(data)) return [];
      return data.filter((r) => !r.duration_seconds || r.duration_seconds === 0);
    } catch (_) {
      return [];
    }
  };
  s.markNotificationRead = async function (uid, notificationId) {
    const sb = client();
    if (!sb || !uid || !notificationId) return false;
    const { data, error } = await sb.from("notifications").update({ read: true }).eq("user_id", uid).eq("id", notificationId).select("id");
    if (error) throw error;
    if (!Array.isArray(data) || data.length === 0) throw new Error("Notification introuvable ou accès refusé.");
    return true;
  };
  s.markNotificationsRead = async function (uid) {
    const sb = client();
    if (!sb || !uid) return false;
    const { error } = await sb.from("notifications").update({ read: true }).eq("user_id", uid).eq("read", false).select("id");
    if (error) throw error;
    return true;
  };
  s.createNotification = async function (userId, type, title, body, chatId = "") {
    const sb = client();
    if (!sb || !userId) return;
    const payload = {
      p_user_id: userId,
      p_type: type || "message",
      p_title: String(title || "Activité").slice(0, 90),
      p_body: String(body || "").slice(0, 180),
      p_chat_id: String(chatId || "")
    };
    try {
      const { error } = await sb.rpc("send_user_notification", payload);
      if (error) {
        await sb.from("notifications").insert({
          user_id: userId,
          type: payload.p_type,
          title: payload.p_title,
          body: payload.p_body,
          chat_id: payload.p_chat_id,
          read: false
        });
      }
    } catch (_) {}
  };
  s.listenToNotifications = function (uid, onUpdate) {
    const sb = client();
    if (!sb || !uid) return () => {};
    let active = true;
    const emit = async () => {
      if (!active) return;
      const rows = await s.listNotifications(uid);
      if (active) onUpdate(rows);
    };
    emit();
    const ch = sb
      .channel("user-notifs-" + uid + "-" + Math.random().toString(36).slice(2, 6))
      .on("postgres_changes", { event: "*", schema: "public", table: "notifications", filter: `user_id=eq.${uid}` }, () => emit())
      .subscribe();
    return () => {
      active = false;
      try { sb.removeChannel(ch); } catch (_) {}
    };
  };

  // Arret explicite de position temps reel
  s.stopLiveLocation = async function (chatId, userId) {
    const sb = client();
    if (!sb || !chatId || !userId) return;
    await sb.from("live_locations").delete().eq("chat_id", chatId).eq("user_id", userId);
  };

  // Interactions Stories en ligne
  s.reactToStory = async function (storyId, userId, emoji) {
    const sb = client();
    if (!sb || !storyId || !userId) return;
    const { data } = await sb.from("stories").select("reactions").eq("id", storyId).single();
    const reactions = Object.assign({}, data?.reactions || {});
    reactions[userId] = emoji;
    await sb.from("stories").update({ reactions }).eq("id", storyId);
  };
  s.voteStoryPoll = async function (storyId, userId, optionIndex) {
    const sb = client();
    if (!sb || !storyId || !userId) return;
    const { data } = await sb.from("stories").select("votes").eq("id", storyId).single();
    const votes = Object.assign({}, data?.votes || {});
    votes[userId] = optionIndex;
    await sb.from("stories").update({ votes }).eq("id", storyId);
  };
  s.markStoryViewed = async function (storyId, userId) {
    const sb = client();
    if (!sb || !storyId || !userId) return;
    const { data } = await sb.from("stories").select("views").eq("id", storyId).single();
    const views = Array.isArray(data?.views) ? [...data.views] : [];
    if (!views.includes(userId)) {
      views.push(userId);
      await sb.from("stories").update({ views }).eq("id", storyId);
    }
  };
  s.commentOnStory = async function (storyId, userId, text) {
    const sb = client();
    if (!sb || !storyId || !userId || !text) return;
    await sb.from("story_comments").insert({ story_id: storyId, author_id: userId, text: String(text).slice(0, 500) });
  };
})();
(function extendGroupsAndNotifs() {
  const s = window.ivoireDataSync;
  if (!s) return;
  const client = () => window.ivoireSupabase?.supabase || window.ivoireSupabase?.client || window.ivoireSupabaseClient;
  const adapterProfil = typeof s._adapterProfil === "function" ? s._adapterProfil : (p => p);

  s.leaveGroup = async function (chatId, uid) {
    const sb = client();
    if (!sb || !chatId || !uid) return;
    const { data, error } = await sb.from("chats").select("members,admins").eq("id", chatId).single();
    if (error) throw error;
    const members = (data?.members || []).filter(m => m !== uid);
    const admins = (data?.admins || []).filter(a => a !== uid);
    const { error: upErr } = await sb.from("chats").update({ members, admins, updated_at: new Date().toISOString() }).eq("id", chatId);
    if (upErr) throw upErr;
  };

  s.renameGroup = async function (chatId, title) {
    const sb = client();
    if (!sb || !chatId || !title) return;
    const { error } = await sb.from("chats").update({ title: String(title).slice(0, 80), updated_at: new Date().toISOString() }).eq("id", chatId);
    if (error) throw error;
  };


  // Abonnements Web Push (notifications navigateur fermé)
  s.savePushSubscription = async function (uid, sub) {
    const sb = client();
    if (!sb || !uid || !sub) return;
    const json = typeof sub.toJSON === "function" ? sub.toJSON() : sub;
    const endpoint = String(json?.endpoint || "");
    const p256dh = String(json?.keys?.p256dh || "");
    const auth = String(json?.keys?.auth || "");
    if (!endpoint || !p256dh || !auth) return;
    const { error } = await sb.from("push_subscriptions").upsert({
      user_id: uid,
      endpoint,
      p256dh,
      auth,
      user_agent: (navigator.userAgent || "").slice(0, 240),
      updated_at: new Date().toISOString()
    }, { onConflict: "endpoint" });
    if (error) throw error;
  };

  s.removePushSubscription = async function (uid, endpoint) {
    const sb = client();
    if (!sb || !uid || !endpoint) return;
    await sb.from("push_subscriptions").delete().eq("user_id", uid).eq("endpoint", endpoint);
  };

  s.sendPushNotification = async function (targetUserId, payload = {}) {
    const sb = client();
    if (!sb || !targetUserId) return { ok: false };
    try {
      const { data, error } = await sb.functions.invoke("send-push", {
        body: {
          user_id: targetUserId,
          title: payload.title || "DjeliBox",
          body: payload.body || "Nouvelle activité",
          type: payload.type || "message",
          chatId: payload.chatId || "",
          callId: payload.callId || payload.call_id || "",
          sender_id: payload.sender_id || payload.senderId || "",
          icon: payload.icon || "",
          tag: payload.tag || ("ivoirechat-" + (payload.type || "notif")),
          url: payload.url || "./"
        }
      });
      if (error) return { ok: false, error: error.message };
      return data || { ok: true };
    } catch (err) {
      return { ok: false, error: err?.message || "push unavailable" };
    }
  };

  s.deleteNotifications = async function (uid) {
    const sb = client();
    if (!sb || !uid) return;
    await sb.from("notifications").delete().eq("user_id", uid);
  };

  // ===== COMPTE PRO & BOUTIQUE =====
  function adapterProduitBoutique(r) {
    if (!r) return null;
    return {
      id: r.id,
      ownerUid: r.owner_id,
      shopId: r.shop_id || null,
      title: r.title || "",
      price: Number(r.price) || 0,
      promoPrice: (r.promo_price !== null && r.promo_price !== undefined && Number(r.promo_price) > 0) ? Number(r.promo_price) : null,
      promoEndsAt: r.promo_ends_at || "",
      stockQty: (r.stock_qty !== null && r.stock_qty !== undefined && r.stock_qty !== "") ? Number(r.stock_qty) : null,
      lowStockAlert: (r.low_stock_alert !== null && r.low_stock_alert !== undefined) ? Math.max(0, Number(r.low_stock_alert)) : 3,
      isHidden: !!r.is_hidden,
      variants: r.variants || "",
      description: r.description || "",
      imageUrl: r.image_url || "",
      inStock: r.in_stock !== false,
      createdAt: r.created_at || ""
    };
  }

  async function profilsPublics(sb, ids) {
    if (!ids.length) return [];
    const { data, error } = await sb.rpc("get_public_profiles", { p_uids: ids });
    if (error) throw error;
    return data || [];
  }

  s.listProShops = async function (limit = 60) {
    const sb = client();
    const { data, error } = await sb.rpc("list_pro_shop_ids", { p_limit: limit });
    if (error) throw error;
    const rows = await profilsPublics(sb, data || []);
    return rows.sort((x, y) => String(x.display_name).localeCompare(String(y.display_name))).map(adapterProfil);
  };

  s.getProShopById = async function (shopOrOwnerId) {
    const id = String(shopOrOwnerId || "").trim();
    if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id)) return null;
    const sb = client();
    const { data, error } = await sb.rpc("find_shop_owner", { p_id: id });
    if (error) throw error;
    const rows = data ? await profilsPublics(sb, [data]) : [];
    return rows[0] ? adapterProfil(rows[0]) : null;
  };

  function adapterMessageBoutique(m) {
    return {
      id: m.id,
      shopOwnerId: m.shop_owner_id,
      shopId: m.shop_id || m.shop_owner_id,
      buyerId: m.buyer_id,
      senderId: m.sender_id,
      senderRole: m.sender_role || "buyer",
      buyerName: m.buyer_name || "",
      shopName: m.shop_name || "",
      text: m.text || "",
      mediaUrl: m.media_url || "",
      mediaType: m.media_type || "",
      isOrder: !!m.is_order,
      readByBuyer: !!m.read_by_buyer,
      readByShop: !!m.read_by_shop,
      createdAt: m.created_at || new Date().toISOString()
    };
  }

  s.listMyShopMessages = async function (uid) {
    if (!uid) return [];
    const sb = client();
    const { data, error } = await sb
      .from("shop_messages")
      .select("*")
      .or(`shop_owner_id.eq.${uid},buyer_id.eq.${uid}`)
      .order("created_at", { ascending: true })
      .limit(500);
    if (error) throw error;
    return (data || []).map(adapterMessageBoutique);
  };

  s.sendShopMessage = async function (msg) {
    if (!msg?.shopOwnerId || !msg?.buyerId || !msg?.senderId || (!msg?.text && !msg?.mediaUrl)) {
      throw new Error("Message boutique incomplet.");
    }
    const sb = client();
    const role = msg.senderRole === "shop" ? "shop" : "buyer";
    const row = {
      shop_owner_id: msg.shopOwnerId,
      shop_id: String(msg.shopId || msg.shopOwnerId),
      buyer_id: msg.buyerId,
      sender_id: msg.senderId,
      sender_role: role,
      buyer_name: String(msg.buyerName || "").slice(0, 80),
      shop_name: String(msg.shopName || "").slice(0, 80),
      text: String(msg.text || "").slice(0, 2000),
      media_url: String(msg.mediaUrl || "").slice(0, 1000),
      media_type: String(msg.mediaType || "").slice(0, 40),
      is_order: !!msg.isOrder,
      read_by_buyer: role === "buyer",
      read_by_shop: role === "shop"
    };
    if (role === "buyer" && window.djeliVitrine?.shop && window.djeliVitrine.owner === msg.shopOwnerId) row.shop_id = window.djeliVitrine.shop;
    const { data, error } = await sb.from("shop_messages").insert(row).select("*").single();
    if (error) throw error;
    const destUid = role === "shop" ? msg.buyerId : msg.shopOwnerId;
    if (destUid && destUid !== msg.senderId) {
      const titre = role === "shop" ? (msg.shopName || "Boutique Pro") : (msg.buyerName || "Client boutique");
      const corps = String(msg.text || (msg.mediaUrl ? "📷 Photo envoyée" : "")).slice(0, 120);
      if (typeof s.createNotification === "function") {
        s.createNotification(destUid, "boutique", `🛍️ ${titre}`, corps, String(msg.shopId || "")).catch(() => {});
      }
      if (typeof s.sendPushNotification === "function") {
        s.sendPushNotification(destUid, {
          title: `🛍️ ${titre}`,
          body: corps,
          type: "boutique",
          chatId: String(msg.shopId || ""),
          tag: "ivoirechat-shop-" + String(msg.shopId || destUid)
        }).catch(() => {});
      }
    }
    return adapterMessageBoutique(data);
  };

  s.markShopThreadRead = async function (shopOwnerId, buyerId, role) {
    if (!shopOwnerId || !buyerId) return;
    const sb = client();
    const patch = role === "shop" ? { read_by_shop: true } : { read_by_buyer: true };
    const { error } = await sb
      .from("shop_messages")
      .update(patch)
      .eq("shop_owner_id", shopOwnerId)
      .eq("buyer_id", buyerId);
    if (error) throw error;
  };

  s.subscribeShopMessages = function (uid, onNewMessage) {
    if (!uid) return () => {};
    const sb = client();
    const ch = sb
      .channel("shop-messages-" + uid)
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "shop_messages" }, (payload) => {
        const m = payload?.new;
        if (!m) return;
        if (m.shop_owner_id === uid || m.buyer_id === uid) {
          onNewMessage?.(adapterMessageBoutique(m));
        }
      })
      .subscribe();
    return () => { try { sb.removeChannel(ch); } catch (_) {} };
  };

  s.listShopProducts = async function (ownerUid) {
    if (!ownerUid) return [];
    const sb = client();
    const { data, error } = await sb
      .from("shop_products")
      .select("*")
      .eq("owner_id", ownerUid)
      .order("created_at", { ascending: false });
    if (error) throw error;
    const liste = (data || []).map(adapterProduitBoutique);
    return window.djeliFiltrerBoutique ? window.djeliFiltrerBoutique(liste, ownerUid) : liste;
  };

  s.createShopProduct = async function (ownerUid, product) {
    if (!ownerUid || !product?.title) throw new Error("Informations produit incomplètes.");
    const sb = client();
    const baseRow = {
      owner_id: ownerUid,
      title: String(product.title).trim().slice(0, 100),
      price: Math.max(0, Math.round(Number(product.price) || 0)),
      description: String(product.description || "").trim().slice(0, 300),
      image_url: String(product.imageUrl || "").trim(),
      in_stock: product.inStock !== false
    };
    if (window.djeliShopActif?.id) baseRow.shop_id = window.djeliShopActif.id;
    const extRow = { ...baseRow };
    if (product.variants !== undefined) extRow.variants = String(product.variants || "").trim().slice(0, 140);
    if (product.promoPrice !== undefined && product.promoPrice !== null && Number(product.promoPrice) > 0) {
      extRow.promo_price = Math.max(0, Math.round(Number(product.promoPrice)));
    }
    if (product.promoEndsAt) extRow.promo_ends_at = product.promoEndsAt;
    if (product.stockQty !== undefined && product.stockQty !== null && product.stockQty !== "") {
      extRow.stock_qty = Math.max(0, Math.round(Number(product.stockQty)));
      if (extRow.stock_qty === 0) extRow.in_stock = false;
    }
    if (product.lowStockAlert !== undefined && product.lowStockAlert !== null && product.lowStockAlert !== "") {
      extRow.low_stock_alert = Math.max(0, Math.round(Number(product.lowStockAlert)));
    }
    if (product.isHidden !== undefined) extRow.is_hidden = !!product.isHidden;
    let res = await sb.from("shop_products").insert(extRow).select("*").single();
    if (res.error && /column|schema/i.test(String(res.error.message || ""))) {
      res = await sb.from("shop_products").insert(baseRow).select("*").single();
    }
    if (res.error) throw res.error;
    return adapterProduitBoutique(res.data);
  };

  s.updateShopProduct = async function (productId, ownerUid, patch) {
    if (!productId || !ownerUid) return;
    const sb = client();
    const baseRow = {};
    if (patch.title !== undefined) baseRow.title = String(patch.title).trim().slice(0, 100);
    if (patch.price !== undefined) baseRow.price = Math.max(0, Math.round(Number(patch.price) || 0));
    if (patch.description !== undefined) baseRow.description = String(patch.description || "").trim().slice(0, 300);
    if (patch.inStock !== undefined) baseRow.in_stock = !!patch.inStock;
    if (patch.imageUrl !== undefined) baseRow.image_url = String(patch.imageUrl || "").trim();
    const extRow = { ...baseRow };
    if (patch.variants !== undefined) extRow.variants = String(patch.variants || "").trim().slice(0, 140);
    if (patch.promoPrice !== undefined) {
      extRow.promo_price = (patch.promoPrice !== null && patch.promoPrice !== "" && Number(patch.promoPrice) > 0)
        ? Math.max(0, Math.round(Number(patch.promoPrice)))
        : null;
    }
    if (patch.promoEndsAt !== undefined) extRow.promo_ends_at = patch.promoEndsAt || null;
    if (patch.stockQty !== undefined) {
      extRow.stock_qty = (patch.stockQty !== null && patch.stockQty !== "" && !Number.isNaN(Number(patch.stockQty)))
        ? Math.max(0, Math.round(Number(patch.stockQty)))
        : null;
      if (extRow.stock_qty === 0) extRow.in_stock = false;
    }
    if (patch.lowStockAlert !== undefined) {
      extRow.low_stock_alert = Math.max(0, Math.round(Number(patch.lowStockAlert) || 0));
    }
    if (patch.isHidden !== undefined) extRow.is_hidden = !!patch.isHidden;
    let res = await sb.from("shop_products").update(extRow).eq("id", productId).eq("owner_id", ownerUid);
    if (res.error && /column|schema/i.test(String(res.error.message || ""))) {
      if (Object.keys(baseRow).length) {
        res = await sb.from("shop_products").update(baseRow).eq("id", productId).eq("owner_id", ownerUid);
      } else {
        throw new Error("Exécute la migration SQL boutique-stock-promos dans Supabase pour activer cette option.");
      }
    }
    if (res.error) throw res.error;
  };

  s.deleteShopProduct = async function (productId, ownerUid) {
    if (!productId || !ownerUid) return;
    const sb = client();
    const { error } = await sb.from("shop_products").delete().eq("id", productId).eq("owner_id", ownerUid);
    if (error) throw error;
  };

  s.listRecentShopProducts = async function (limit = 24) {
    const sb = client();
    const { data, error } = await sb
      .from("shop_products")
      .select("*")
      .neq("in_stock", false)
      .order("created_at", { ascending: false })
      .limit(limit);
    if (error) throw error;
    return (data || []).map(adapterProduitBoutique);
  };

  function adapterCommandeBoutique(r) {
    if (!r) return null;
    return {
      id: r.id,
      shopId: r.shop_id || null,
      shopOwnerId: r.shop_owner_id,
      buyerId: r.buyer_id,
      buyerName: r.buyer_name || "Client",
      items: Array.isArray(r.items) ? r.items : [],
      totalAmount: Number(r.total_amount) || 0,
      currency: r.currency || "XOF",
      paymentMethod: r.payment_method || "",
      buyerNote: r.buyer_note || "",
      status: r.status || "pending",
      sellerNote: r.seller_note || "",
      escrowStatus: r.escrow_status || "held",
      paymentStatus: r.payment_status || "unpaid",
      txRef: r.tx_ref || "",
      deliveryPin: r.delivery_pin || "",
      disputeReason: r.dispute_reason || "",
      escrowReleaseAt: r.escrow_release_at || "",
      fundsReleasedAt: r.funds_released_at || "",
      commissionFcfa: Number(r.commission_fcfa) || 0,
      sellerNetFcfa: Number(r.seller_net_fcfa) || 0,
      createdAt: r.created_at || "",
      updatedAt: r.updated_at || ""
    };
  }

  s.createShopOrder = async function (order) {
    const sb = client();
    const reqId = (order && order.clientRequestId) || (
      (typeof crypto !== "undefined" && crypto.randomUUID)
        ? crypto.randomUUID()
        : "00000000-0000-4000-8000-" + Date.now().toString(16).padStart(12, "0").slice(-12)
    );
    const items = (Array.isArray(order.items) ? order.items : []).map((it) => ({
      productId: it.productId || it.id,
      qty: Math.max(1, Math.min(100, Math.round(Number(it.qty) || 1)))
    }));
    const { data, error } = await sb.rpc("create_shop_order", {
      p_shop_owner_id: order.shopOwnerId,
      p_items: items,
      p_buyer_name: String(order.buyerName || "Client").slice(0, 80),
      p_payment_method: String(order.paymentMethod || "").slice(0, 80),
      p_buyer_note: String(order.buyerNote || "").slice(0, 300),
      p_client_request_id: reqId
    });
    if (error) throw error;
    const saved = (data && data.order) ? data.order : data;
    return adapterCommandeBoutique(saved);
  };

  s.listShopOrdersForSeller = async function (ownerUid, limit = 60, offset = 0) {
    if (!ownerUid) return [];
    const sb = client();
    const safeLimit = Math.max(1, Math.min(200, Number(limit) || 60));
    const safeOffset = Math.max(0, Number(offset) || 0);
    const { data, error } = await sb
      .from("shop_orders")
      .select("id,shop_id,shop_owner_id,buyer_id,buyer_name,items,total_amount,currency,payment_method,buyer_note,status,seller_note,escrow_status,payment_status,payment_reference,tx_ref,dispute_reason,escrow_release_at,funds_released_at,commission_fcfa,seller_net_fcfa,created_at,updated_at")
      .eq("shop_owner_id", ownerUid)
      .order("created_at", { ascending: false })
      .range(safeOffset, safeOffset + safeLimit - 1);
    if (error) throw error;
    return (data || []).map(adapterCommandeBoutique);
  };

  s.listShopOrdersForBuyer = async function (buyerUid, limit = 60, offset = 0) {
    if (!buyerUid) return [];
    const sb = client();
    const safeLimit = Math.max(1, Math.min(200, Number(limit) || 60));
    const safeOffset = Math.max(0, Number(offset) || 0);
    const { data, error } = await sb
      .from("shop_orders")
      .select("id,shop_owner_id,buyer_id,buyer_name,items,total_amount,currency,payment_method,buyer_note,status,seller_note,escrow_status,payment_status,payment_reference,tx_ref,dispute_reason,escrow_release_at,funds_released_at,commission_fcfa,seller_net_fcfa,created_at,updated_at")
      .eq("buyer_id", buyerUid)
      .order("created_at", { ascending: false })
      .range(safeOffset, safeOffset + safeLimit - 1);
    if (error) throw error;
    const pins = await sb.rpc("get_my_order_pins");
    if (pins.error) throw pins.error;
    const parId = new Map((pins.data || []).map(p => [p.order_id, p.pin]));
    return (data || []).map(r => adapterCommandeBoutique({ ...r, delivery_pin: parId.get(r.id) }));
  };


  // ===== SÉQUESTRE (ESCROW), CODE PIN 6 CHIFFRES & LITIGES COMMANDES =====
  s.verifyShopOrderPin = async (orderId, pin) => {
    const sb = client();
    if (!sb) throw new Error("Supabase non initialisé");
    const { data, error } = await sb.rpc("verify_shop_order_pin", {
      p_order_id: orderId,
      p_pin: String(pin || "").trim()
    });
    if (error) throw error;
    return data;
  };

  s.openShopOrderDispute = async (orderId, reason) => {
    const sb = client();
    if (!sb) throw new Error("Supabase non initialisé");
    const { data, error } = await sb.rpc("open_shop_order_dispute", {
      p_order_id: orderId,
      p_reason: String(reason || "Problème de livraison").trim()
    });
    if (error) throw error;
    return data;
  };

  s.adminResolveShopDispute = async (orderId, resolution, refundRef = "") => {
    const sb = client();
    if (!sb) throw new Error("Supabase non initialisé");
    const payload = {
      p_order_id: orderId,
      p_resolution: String(resolution || "").trim()
    };
    if (refundRef) payload.p_refund_ref = String(refundRef).trim();
    const { data, error } = await sb.rpc("admin_resolve_shop_dispute", payload);
    if (error) throw error;
    return data;
  };

  s.listShopOrdersForAdmin = async (limit = 150, offset = 0) => {
    const sb = client();
    if (!sb) return [];
    const safeLimit = Math.max(1, Math.min(500, Number(limit) || 150));
    const safeOffset = Math.max(0, Number(offset) || 0);
    const { data, error } = await sb
      .from("shop_orders")
      .select("id,shop_owner_id,buyer_id,buyer_name,items,total_amount,currency,payment_method,buyer_note,status,seller_note,escrow_status,payment_status,payment_reference,tx_ref,dispute_reason,escrow_release_at,funds_released_at,commission_fcfa,seller_net_fcfa,created_at,updated_at")
      .order("created_at", { ascending: false })
      .range(safeOffset, safeOffset + safeLimit - 1);
    if (error) throw error;
    return data || [];
  };


  // ===== Multi-boutiques (table public.shops) =====
  s.listMyShops = async (ownerUid) => {
    const sb = client();
    if (!sb || !ownerUid) return [];
    const { data, error } = await sb
      .from("shops")
      .select("id,owner_id,name,phone,avatar_url,category,country,currency,delivery_scope,delivery_countries,location,hours,description,sales_terms,payment_link,is_active,created_at,updated_at")
      .eq("owner_id", ownerUid)
      .order("created_at", { ascending: false });
    if (error) throw error;
    return Array.isArray(data) ? data : [];
  };

  s.createShop = async (ownerUid, payload) => {
    const sb = client();
    if (!sb || !ownerUid) throw new Error("Connexion serveur requise.");
    const row = {
      owner_id: ownerUid,
      name: String(payload?.name || "").trim().slice(0, 80),
      category: String(payload?.category || "Autre commerce").slice(0, 80),
      phone: String(payload?.phone || "").trim().slice(0, 40),
      country: String(payload?.country || "CI").trim().toUpperCase().slice(0, 8),
      location: String(payload?.location || "").trim().slice(0, 120),
      hours: String(payload?.hours || "").trim().slice(0, 120),
      description: String(payload?.description || "").trim().slice(0, 400),
      is_active: true,
    };
    const { data, error } = await sb.from("shops").insert(row).select("*").single();
    if (error) throw error;
    return data;
  };

  s.updateShop = async (shopId, patch) => {
    const sb = client();
    if (!sb || !shopId) throw new Error("Boutique introuvable.");
    const row = {
      ...(patch?.name !== undefined ? { name: String(patch.name || "").trim().slice(0, 80) } : {}),
      ...(patch?.category !== undefined ? { category: String(patch.category || "Autre commerce").slice(0, 80) } : {}),
      ...(patch?.phone !== undefined ? { phone: String(patch.phone || "").trim().slice(0, 40) } : {}),
      ...(patch?.location !== undefined ? { location: String(patch.location || "").trim().slice(0, 120) } : {}),
      ...(patch?.hours !== undefined ? { hours: String(patch.hours || "").trim().slice(0, 120) } : {}),
      ...(patch?.description !== undefined ? { description: String(patch.description || "").trim().slice(0, 400) } : {}),
    };
    const { data, error } = await sb.from("shops").update(row).eq("id", shopId).select("*").single();
    if (error) throw error;
    return data;
  };

  s.getOrderMessagesForAdmin = async (orderId) => {
    const sb = client();
    if (!sb || !orderId) return [];
    const { data, error } = await sb.rpc("admin_get_order_messages", { p_order_id: orderId });
    if (error) throw error;
    return Array.isArray(data) ? data : [];
  };

  s.getOrderEvidenceForAdmin = async (orderId) => {
    const sb = client();
    if (!sb || !orderId) return [];
    const { data, error } = await sb.rpc("admin_get_order_evidence", { p_order_id: orderId });
    if (error) throw error;
    return Array.isArray(data) ? data : [];
  };

  s.addDisputeEvidence = async (orderId, role, photoUrl, note = "") => {
    const sb = client();
    if (!sb) throw new Error("Supabase non initialisé.");
    const { data: uData } = await sb.auth.getUser();
    const uid = uData?.user?.id;
    if (!uid) throw new Error("Utilisateur non connecté.");
    const safeRole = role === "seller" ? "seller" : "buyer";
    const { data, error } = await sb
      .from("shop_dispute_evidence")
      .insert({
        order_id: orderId,
        uploader_id: uid,
        uploader_role: safeRole,
        note: String(note || "").slice(0, 300),
        photo_url: String(photoUrl || ""),
      })
      .select("id,created_at")
      .single();
    if (error) throw error;
    return data;
  };

  s.updateShopOrderStatus = async function (orderId, status, sellerNote = "") {
    if (!orderId) return null;
    const sb = client();
    const { data, error } = await sb.rpc("update_shop_order_status", {
      p_order_id: orderId,
      p_status: String(status || "pending"),
      p_seller_note: String(sellerNote || "").slice(0, 300)
    });
    if (error) throw error;
    if (data && data.ok === false) {
      throw new Error(data.error || "Mise à jour de la commande refusée.");
    }
    return data;
  };

  // ===== CANAUX PUBLICS & VIP + PUBLICITÉS SPONSORISÉES =====
  function adapterCanal(r) {
    if (!r) return null;
    return {
      id: r.id,
      ownerId: r.owner_id,
      title: r.title || "Canal",
      description: r.description || "",
      category: r.category || "Général",
      accessType: r.access_type === "vip" ? "vip" : "public",
      avatarUrl: r.avatar_url || "",
      pinnedMessage: r.pinned_message || "",
      allowComments: !!r.allow_comments,
      antiCopy: r.anti_copy !== false,
      vipPriceFcfa: Number(r.vip_price_fcfa) || 0,
      vipCurrency: String(r.vip_currency || '').toUpperCase(),
      country: r.country || "",
      vipDurationDays: Number(r.vip_duration_days) || 30,
      isLive: !!r.is_live,
      liveStartedAt: r.live_started_at || "",
      membersCount: Number(r.members_count) || 1,
      createdAt: r.created_at || "",
      updatedAt: r.updated_at || ""
    };
  }

  function adapterPostCanal(r) {
    if (!r) return null;
    return {
      id: r.id,
      channelId: r.channel_id,
      authorId: r.author_id,
      authorName: r.author_name || "Admin",
      postType: r.post_type || "post",
      text: r.text || "",
      mediaUrl: r.media_url || "",
      mediaType: r.media_type || "",
      reactions: (r.reactions && typeof r.reactions === "object") ? r.reactions : {},
      viewsCount: Number(r.views_count) || 1,
      giftType: r.gift_type || "",
      createdAt: r.created_at || ""
    };
  }

  function adapterPubSponsorisee(r) {
    if (!r) return null;
    return {
      id: r.id,
      ownerId: r.owner_id,
      title: r.title || "",
      subtitle: r.subtitle || "",
      ctaLabel: r.cta_label || "Voir",
      targetUrl: r.target_url || "",
      shopOwnerId: r.shop_owner_id || "",
      imageUrl: r.image_url || "",
      placement: r.placement || "both",
      status: r.status || (r.active === false ? "paused" : "active"),
      active: r.status ? r.status === "active" : r.active !== false,
      budgetFcfa: Number(r.budget_fcfa) || 0,
      durationDays: Number(r.duration_days) || 0,
      endsAt: r.ends_at || "",
      paymentRef: r.payment_ref || "",
      advertiserContact: r.advertiser_contact || "",
      adminNote: r.admin_note || "",
      viewsCount: Number(r.views_count) || 0,
      clicksCount: Number(r.clicks_count) || 0,
      createdAt: r.created_at || ""
    };
  }

  s.listChannels = async function (limit = 60) {
    const sb = client();
    const { data, error } = await sb
      .from("channels")
      .select("*")
      .order("updated_at", { ascending: false })
      .limit(limit);
    if (error) throw error;
    return (data || []).map(adapterCanal);
  };

  s.createChannel = async function (ownerUid, ch) {
    if (!ownerUid || !ch?.title) throw new Error("Nom du canal requis.");
    const sb = client();
    const row = {
      owner_id: ownerUid,
      title: String(ch.title).trim().slice(0, 80),
      description: String(ch.description || "").trim().slice(0, 300),
      category: String(ch.category || "Général").trim().slice(0, 40),
      access_type: ch.accessType === "vip" ? "vip" : "public",
      avatar_url: String(ch.avatarUrl || "").trim(),
      pinned_message: String(ch.pinnedMessage || "").trim().slice(0, 240),
      allow_comments: !!ch.allowComments,
      anti_copy: ch.antiCopy !== false,
      vip_price_fcfa: Math.max(0, Number(ch.vipPriceFcfa) || 0),
      vip_currency: String(ch.vipCurrency || 'XOF').toUpperCase(),
      country: String(ch.country || ''),
      vip_duration_days: Math.max(1, Number(ch.vipDurationDays) || 30),
      members_count: 1
    };
    const { data, error } = await sb.from("channels").insert(row).select("*").single();
    if (error) throw error;
    try {
      await sb.from("channel_members").upsert({
        channel_id: data.id,
        user_id: ownerUid,
        user_name: String(ch.ownerName || "Admin"),
        status: "active",
        role: "owner"
      }, { onConflict: "channel_id,user_id" });
    } catch (_) {}
    return adapterCanal(data);
  };

  s.updateChannel = async function (channelId, ownerUid, patch) {
    if (!channelId || !ownerUid) return;
    const sb = client();
    const row = { updated_at: new Date().toISOString() };
    if (patch.country) row.country = patch.country;
    if (patch.title !== undefined) row.title = String(patch.title).trim().slice(0, 80);
    if (patch.description !== undefined) row.description = String(patch.description || "").trim().slice(0, 300);
    if (patch.category !== undefined) row.category = String(patch.category || "Général").trim().slice(0, 40);
    if (patch.accessType !== undefined) row.access_type = patch.accessType === "vip" ? "vip" : "public";
    if (patch.avatarUrl !== undefined) row.avatar_url = String(patch.avatarUrl || "").trim();
    if (patch.pinnedMessage !== undefined) row.pinned_message = String(patch.pinnedMessage || "").trim().slice(0, 240);
    if (patch.allowComments !== undefined) row.allow_comments = !!patch.allowComments;
    if (patch.antiCopy !== undefined) row.anti_copy = !!patch.antiCopy;
    if (patch.vipPriceFcfa !== undefined) row.vip_price_fcfa = Math.max(0, Number(patch.vipPriceFcfa) || 0);
    if (patch.vipCurrency !== undefined) row.vip_currency = String(patch.vipCurrency || 'XOF').toUpperCase();
    if (patch.vipDurationDays !== undefined) row.vip_duration_days = Math.max(1, Number(patch.vipDurationDays) || 30);
    if (patch.isLive !== undefined) {
      row.is_live = !!patch.isLive;
      if (patch.isLive) row.live_started_at = new Date().toISOString();
    }
    if (patch.membersCount !== undefined) row.members_count = Math.max(1, Number(patch.membersCount) || 1);
    const { error } = await sb.from("channels").update(row).eq("id", channelId).eq("owner_id", ownerUid);
    if (error) throw error;
  };

  s.listMyChannelMemberships = async function (userId) {
    if (!userId) return [];
    const sb = client();
    const { data, error } = await sb
      .from("channel_members")
      .select("*")
      .eq("user_id", userId);
    if (error) throw error;
    return data || [];
  };

  s.listChannelMembers = async function (channelId) {
    if (!channelId) return [];
    const sb = client();
    const { data, error } = await sb
      .from("channel_members")
      .select("*")
      .eq("channel_id", channelId)
      .order("created_at", { ascending: false });
    if (error) throw error;
    return data || [];
  };

  s.joinOrRequestChannel = async function (channelId, userId, userName, accessType) {
    if (!channelId || !userId) throw new Error("Données canal manquantes.");
    const sb = client();
    const status = accessType === "vip" ? "pending" : "active";
    const { data, error } = await sb.from("channel_members").upsert({
      channel_id: channelId,
      user_id: userId,
      user_name: String(userName || "Membre").slice(0, 80),
      status,
      role: "subscriber"
    }, { onConflict: "channel_id,user_id" }).select("*").single();
    if (error) throw error;
    return data;
  };

  s.updateChannelMemberStatus = async function (channelId, userId, status) {
    if (!channelId || !userId) return;
    const sb = client();
    const { error } = await sb
      .from("channel_members")
      .update({ status })
      .eq("channel_id", channelId)
      .eq("user_id", userId);
    if (error) throw error;
  };

  s.toggleChannelMute = async function (channelId, userId, muted) {
    if (!channelId || !userId) return;
    const sb = client();
    const { error } = await sb
      .from("channel_members")
      .update({ muted: !!muted })
      .eq("channel_id", channelId)
      .eq("user_id", userId);
    if (error) throw error;
  };

  s.listChannelPosts = async function (channelId, limit = 80) {
    if (!channelId) return [];
    const sb = client();
    const { data, error } = await sb
      .from("channel_posts")
      .select("*")
      .eq("channel_id", channelId)
      .order("created_at", { ascending: false })
      .limit(limit);
    if (error) throw error;
    const adapted = (data || []).reverse().map(adapterPostCanal);
    const authorIds = Array.from(new Set(adapted.map(p => p.authorId).filter(Boolean)));
    if (authorIds.length) {
      try {
        const { data: profs } = await sb
          .rpc("get_public_profiles", { p_uids: authorIds });
        const avMap = {};
        (profs || []).forEach(pr => {
          if (pr && pr.id && pr.photo_url) avMap[pr.id] = pr.photo_url;
        });
        adapted.forEach(p => {
          if (!p.authorAvatar && p.authorId && avMap[p.authorId]) {
            p.authorAvatar = avMap[p.authorId];
          }
        });
      } catch (_) {}
    }
    return adapted;
  };

  s.createChannelPost = async function (channelId, authorId, post) {
    if (!channelId || !authorId) throw new Error("Canal ou auteur manquant.");
    const sb = client();
    const row = {
      channel_id: channelId,
      author_id: authorId,
      author_name: String(post.authorName || "Admin").slice(0, 80),
      post_type: post.postType || "post",
      text: String(post.text || "").trim().slice(0, 2000),
      media_url: String(post.mediaUrl || "").trim(),
      media_type: String(post.mediaType || "").trim(),
      gift_type: String(post.giftType || "").trim()
    };
    const { data, error } = await sb.from("channel_posts").insert(row).select("*").single();
    if (error) throw error;
    try {
      await sb.from("channels").update({ updated_at: new Date().toISOString() }).eq("id", channelId);
    } catch (_) {}
    // Notification push aux abonnés (post/resource) ou au propriétaire (commentaire)
    if (row.post_type === "post" || row.post_type === "resource" || row.post_type === "comment") {
      (async () => {
        try {
          const { data: chRow } = await sb.from("channels").select("title, owner_id").eq("id", channelId).maybeSingle();
          let targets = [];
          if (row.post_type === "comment") {
            if (chRow?.owner_id && chRow.owner_id !== authorId) targets = [chRow.owner_id];
          } else {
            const { data: subs } = await sb.from("channel_members").select("user_id").eq("channel_id", channelId).limit(200);
            targets = (subs || []).map(x => x.user_id).filter(id => id && id !== authorId);
          }
          if (!targets.length) return;
          const chTitle = chRow?.title || row.author_name || "Canal";
          const excerptBase = row.text
            ? row.text.slice(0, 110)
            : (String(row.media_type || "").startsWith("audio") ? "🎙️ Note vocale" : String(row.media_type || "").startsWith("video") ? "🎬 Vidéo" : "Nouvelle publication");
          const excerpt = row.post_type === "comment" ? `${row.author_name || "Membre"} : ${excerptBase}` : excerptBase;
          const notifTitle = row.post_type === "comment" ? `💬 ${chTitle}` : `📢 ${chTitle}`;
          await Promise.allSettled(targets.map(async (uidTarget) => {
            if (typeof s.createNotification === "function") {
              await s.createNotification(uidTarget, "canal", notifTitle, excerpt, String(channelId)).catch(() => {});
            }
            if (typeof s.sendPushNotification === "function") {
              await s.sendPushNotification(uidTarget, {
                title: notifTitle,
                body: excerpt,
                type: "canal",
                chatId: String(channelId),
                tag: "ivoirechat-canal-" + channelId
              }).catch(() => {});
            }
          }));
        } catch (_) {}
      })();
    }
    return adapterPostCanal(data);
  };

  s.deleteChannelPost = async function (postId) {
    if (!postId) throw new Error("Publication introuvable.");
    const sb = client();
    const { error } = await sb.from("channel_posts").delete().eq("id", postId);
    if (error) throw error;
    return true;
  };

  s.updateChannelPost = async function (postId, newText) {
    if (!postId) throw new Error("Publication introuvable.");
    const sb = client();
    const { data, error } = await sb
      .from("channel_posts")
      .update({ text: String(newText || "").trim() })
      .eq("id", postId)
      .select("*")
      .single();
    if (error) throw error;
    return data;
  };

  s.updateChannelPinnedMessage = async function (channelId, pinnedText) {
    if (!channelId) throw new Error("Canal introuvable.");
    const sb = client();
    const { error } = await sb
      .from("channels")
      .update({ pinned_message: String(pinnedText || "").trim().slice(0, 240) })
      .eq("id", channelId);
    if (error) throw error;
    return true;
  };

  s.toggleChannelPostReaction = async function (postId, emoji, userId) {
    if (!postId || !emoji || !userId) return null;
    const sb = client();
    const { data, error } = await sb.rpc("toggle_channel_post_reaction", {
      p_post_id: postId,
      p_emoji: String(emoji).slice(0, 16)
    });
    if (error) throw error;
    return data || {};
  };

  s.trackPostView = async function (postId) {
    if (!postId) return;
    try {
      await client().rpc("increment_post_view", { p_id: postId });
    } catch (_) {}
  };

  s.listenToChannelPosts = function (channelId, onUpdate) {
    if (!channelId || typeof onUpdate !== "function") return function () {};
    const sb = client();
    const ch = sb
      .channel("canal-posts-" + channelId + "-" + Date.now())
      .on("postgres_changes", { event: "*", schema: "public", table: "channel_posts", filter: "channel_id=eq." + channelId }, () => {
        s.listChannelPosts(channelId).then(onUpdate).catch(() => {});
      })
      .subscribe();
    return function () {
      try { sb.removeChannel(ch); } catch (_) {}
    };
  };

  s.listSponsoredAds = async function (placement = "both") {
    const sb = client();
    const { data, error } = await sb
      .from("sponsored_ads")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(60);
    if (error) throw error;
    const all = (data || []).map(adapterPubSponsorisee);
    if (!placement || placement === "all") return all;
    return all.filter(a => {
      if (!a.active || a.status !== "active") return false;
      if (a.placement === "all_placements") return true;
      if (placement === "stories") return a.placement === "stories" || a.placement === "both" || a.placement === "all_placements";
      return a.placement === "both" || a.placement === placement;
    });
  };

  s.createSponsoredAd = async function (ownerUid, ad) {
    if (ownerUid && typeof ownerUid === "object" && !ad) {
      ad = ownerUid;
      ownerUid = ad.ownerId || ad.owner_id || ad.ownerUid || window.ivoireSupabase?.auth?.currentUser?.uid || "";
    }
    if (!ownerUid) {
      try {
        const sess = await client()?.auth?.getSession();
        ownerUid = sess?.data?.session?.user?.id || "";
      } catch (_) {}
    }
    if (!ad?.title || !String(ad.title).trim()) throw new Error("Titre de l'annonce requis.");
    if (!ownerUid) throw new Error("Session expirée : reconnecte-toi pour publier.");
    const sb = client();
    const placementMap = { canaux: "channels_list", feed: "channel_feed", stories: "stories", both: "both", tous: "all_placements" };
    const rawPlace = placementMap[String(ad.placement || "").toLowerCase()] || ad.placement;
    const allowedPlacements = ["channels_list", "channel_feed", "stories", "both", "all_placements"];
    const st = ["pending", "active", "paused", "rejected"].includes(ad.status) ? ad.status : "pending";
    const row = {
      owner_id: ownerUid,
      title: String(ad.title).trim().slice(0, 80),
      subtitle: String(ad.subtitle || ad.body || "").trim().slice(0, 180),
      cta_label: String(ad.ctaLabel || ad.cta_label || "Découvrir").trim().slice(0, 24),
      target_url: String(ad.targetUrl || ad.target_url || "").trim(),
      shop_owner_id: String(ad.shopOwnerId || ad.shop_owner_id || "").trim(),
      image_url: String(ad.imageUrl || ad.mediaUrl || ad.image_url || "").trim(),
      placement: allowedPlacements.includes(rawPlace) ? rawPlace : "both",
      status: st,
      active: st === "active",
      budget_fcfa: Math.max(0, Number(ad.budgetFcfa ?? ad.budget_fcfa) || 0),
      payment_ref: (String(ad.paymentRef || ad.payment_ref || "").trim() || ("PUB-" + Date.now().toString(36).toUpperCase())).slice(0, 120),
      advertiser_contact: String(ad.advertiserContact || ad.advertiser_contact || "").trim().slice(0, 120)
    };
    const { data, error } = await sb.from("sponsored_ads").insert(row).select("*").single();
    if (error) throw error;
    return adapterPubSponsorisee(data);
  };

  s.updateSponsoredAd = async function (adId, patch = {}) {
    if (!adId) throw new Error("ID annonce manquant.");
    const sb = client();
    const targetStatus = patch.status !== undefined
      ? String(patch.status)
      : (patch.active !== undefined ? (patch.active ? "active" : "paused") : "");
    const adminNote = String(patch.adminNote ?? patch.admin_note ?? "").slice(0, 200);
    if (["active", "paused", "rejected"].includes(targetStatus)) {
      const { data, error } = await sb.rpc("moderate_sponsored_ad", {
        p_ad_id: adId,
        p_status: targetStatus,
        p_admin_note: adminNote
      });
      if (error) {
        const msg = String(error.message || "");
        if (msg.includes("ADMIN_ONLY")) throw new Error("Action réservée à l’administrateur DjeliBox.");
        if (msg.includes("PAYMENT_REFERENCE_REQUIRED")) throw new Error("Référence de paiement requise pour activer cette pub.");
        if (msg.includes("AD_NOT_FOUND")) throw new Error("Annonce introuvable.");
        throw error;
      }
      return adapterPubSponsorisee(data);
    }
    throw new Error("Utilise Valider, Refuser ou Pause pour modifier le statut de cette campagne.");
  };

  s.deleteSponsoredAd = async function (adId) {
    if (!adId) return;
    const { error } = await client().from("sponsored_ads").delete().eq("id", adId);
    if (error) throw error;
  };

  // ===== PORTEFEUILLE, PIÈCES, COMMISSIONS & PAIEMENT INTÉGRÉ (PRÊT À BRANCHER) =====
  s.PAYMENT_GATEWAY_CONFIG = {
    mode: "sandbox", // Verrouillé en test dans la fonction Edge
    provider: "auto",
    giftCommissionPct: 30,
    vipCommissionPct: 30,
    shopCommissionPct: 6
  };

  s.getMyWallet = async function (userId) {
    if (!userId) return { user_id: "", coins_balance: 0, earnings_fcfa: 0, total_earned_fcfa: 0, shop_earnings_fcfa: 0, shop_total_earned_fcfa: 0, total_withdrawn_fcfa: 0 };
    const sb = client();
    const { data, error } = await sb.from("wallets").select("*").eq("user_id", userId).maybeSingle();
    if (error) throw error;
    if (data) return data;
    const { data: created, error: errIns } = await sb
      .from("wallets")
      .insert({ user_id: userId, coins_balance: 0, earnings_fcfa: 0, total_earned_fcfa: 0, shop_earnings_fcfa: 0, shop_total_earned_fcfa: 0, total_withdrawn_fcfa: 0 })
      .select("*")
      .single();
    if (errIns) throw errIns;
    return created;
  };

  s.listMyWalletTransactions = async function (userId, limit = 30) {
    if (!userId) return [];
    const { data, error } = await client()
      .from("wallet_transactions")
      .select("*")
      .eq("user_id", userId)
      .order("created_at", { ascending: false })
      .limit(limit);
    if (error) throw error;
    return data || [];
  };

  // Ancienne simulation locale désactivée : une recharge doit être confirmée
  // par la fonction Edge Sandbox puis créditée atomiquement côté serveur.
  s.rechargeCoinsSandbox = async function () {
    throw new Error("RECHARGE_CLIENT_DESACTIVEE : utilise le paiement Sandbox sécurisé.");
  };

  s.purchaseVipChannelAccess = async function (channelId) {
    if (!channelId) throw new Error("Canal VIP invalide.");
    const sb = client();
    const { data, error } = await sb.rpc("purchase_vip_channel_access", {
      p_channel_id: channelId
    });
    if (error) {
      const msg = String(error.message || error);
      if (msg.includes("INSUFFICIENT_COINS") || msg.includes("SOLDE_INSUFFISANT")) {
        const err = new Error("SOLDE_INSUFFISANT");
        err.code = "SOLDE_INSUFFISANT";
        throw err;
      }
      throw error;
    }
    return data || {};
  };

  s.spendCoinsAndCreditCreator = async function (senderUid, creatorUid, amountFcfa, txKind = "gift_received", label = "", clientRef = "", channelId = "") {
    const amount = Math.max(100, Math.round(Number(amountFcfa) || 0));
    const sb = client();
    const safeKind = txKind === "vip_earning" ? "vip_earning" : "gift_received";
    const ref = String(clientRef || "").trim() || (
      "TX-" + Date.now().toString(36).toUpperCase() + "-" + Math.random().toString(36).slice(2, 8).toUpperCase()
    );
    const { data, error } = await sb.rpc(channelId ? "djeli_send_gift" : "spend_coins_and_credit_creator", channelId ? {
      p_kind: "channel", p_target: channelId, p_amount: amount,
      p_label: String(label || "").slice(0, 120), p_reference: ref
    } : {
      p_creator_uid: creatorUid || senderUid,
      p_amount: amount,
      p_tx_kind: safeKind,
      p_label: String(label || "").slice(0, 120),
      p_reference: ref
    });
    if (error) {
      const msg = String(error.message || error);
      if (msg.includes("SOLDE_INSUFFISANT")) {
        const err = new Error("SOLDE_INSUFFISANT");
        err.code = "SOLDE_INSUFFISANT";
        const m = msg.match(/SOLDE_INSUFFISANT:(\d+)/);
        if (m) err.missing = Number(m[1]);
        throw err;
      }
      throw error;
    }
    return {
      coins_balance: Number(data?.coins_balance ?? 0),
      reference: data?.reference || ref,
      commission_fcfa: Number(data?.commission_fcfa ?? Math.round(amount * 0.30)),
      net_fcfa: Number(data?.net_fcfa ?? Math.round(amount * 0.70))
    };
  };

  s.requestCreatorPayout = async function (userId, userName, amountFcfa, method, phoneOrAccount, source = "creator") {
    const amount = Math.round(Number(amountFcfa) || 0);
    if (amount < 1000) throw new Error("Montant minimum de retrait invalide.");
    const dest = String(phoneOrAccount || "").trim().slice(0, 80);
    if (!dest) throw new Error("Numéro de réception requis.");
    const safeSource = String(source || "creator").toLowerCase() === "shop" ? "shop" : "creator";
    const sb = client();
    const { data, error } = await sb.rpc("request_creator_payout", {
      p_amount: amount,
      p_method: String(method || "wave").slice(0, 40),
      p_phone_or_account: dest,
      p_user_name: String(userName || "Créateur").slice(0, 80),
      p_source: safeSource
    });
    if (error) throw error;
    return data;
  };

  s.listAllPayoutRequests = async function () {
    const { data, error } = await client()
      .from("payout_requests")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(60);
    if (error) throw error;
    return data || [];
  };

  s.processPayoutRequest = async function (reqId, status, adminNote = "") {
    const sb = client();
    const note = String(adminNote || "").trim();
    if (status === "paid" && note.length < 3) {
      throw new Error("Référence de paiement obligatoire pour marquer un retrait comme payé.");
    }
    const { data, error } = await sb.rpc("process_creator_payout", {
      p_request_id: reqId,
      p_status: status,
      p_admin_note: note
    });
    if (error) throw error;
    return data;
  };

  s.listAllWalletTransactions = async function (limit = 100) {
    const { data, error } = await client()
      .from("wallet_transactions")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(limit);
    if (error) throw error;
    return data || [];
  };

  s.trackAdView = async function (adId) {
    if (!adId) return;
    try { await client().rpc("increment_ad_view", { ad_id: adId }); } catch (_) {}
  };

  s.trackAdClick = async function (adId) {
    if (!adId) return;
    try { await client().rpc("increment_ad_click", { ad_id: adId }); } catch (_) {}
  };

  s.connectChannelLiveRoom = function (channelId, onSignal) {
    if (!channelId) return { send: () => {}, stop: () => {} };
    const sb = client();
    const room = sb.channel("live-canal-" + channelId, { config: { broadcast: { self: false } } });
    room.on("broadcast", { event: "signal" }, ({ payload }) => {
      if (typeof onSignal === "function") onSignal(payload || {});
    });
    room.subscribe();
    return {
      send: (payload) => {
        try { room.send({ type: "broadcast", event: "signal", payload: payload || {} }); } catch (_) {}
      },
      stop: () => {
        try { sb.removeChannel(room); } catch (_) {}
      }
    };
  };


  // ===== AVIS BOUTIQUES & SIGNALEMENTS =====
  s.listShopReviews = async function (shopOwnerId) {
    if (!shopOwnerId) return [];
    const sb = client();
    const { data, error } = await sb
      .from("shop_reviews")
      .select("*")
      .eq("shop_owner_id", shopOwnerId)
      .order("created_at", { ascending: false })
      .limit(50);
    if (error) throw error;
    return data || [];
  };

  s.createShopReview = async function (rev) {
    if (!rev?.shopOwnerId || !rev?.buyerId || !rev?.orderId) {
      throw new Error("Données d'avis incomplètes.");
    }
    const sb = client();
    const row = {
      shop_owner_id: rev.shopOwnerId,
      buyer_id: rev.buyerId,
      order_id: rev.orderId,
      buyer_name: String(rev.buyerName || "Client").slice(0, 80),
      rating: Math.min(5, Math.max(1, Math.round(Number(rev.rating) || 5))),
      comment: String(rev.comment || "").trim().slice(0, 400)
    };
    const { data, error } = await sb.from("shop_reviews").insert(row).select("*").single();
    if (error) throw error;
    return data;
  };

  s.createModerationReport = async function (rep) {
    if (!rep?.reporterId || !rep?.targetId || !rep?.reason) {
      throw new Error("Motif de signalement requis.");
    }
    const sb = client();
    const row = {
      reporter_id: rep.reporterId,
      reporter_name: String(rep.reporterName || "Utilisateur").slice(0, 80),
      target_type: String(rep.targetType || "shop"),
      target_id: String(rep.targetId),
      target_name: String(rep.targetName || "").slice(0, 120),
      reason: String(rep.reason).slice(0, 120),
      details: String(rep.details || "").trim().slice(0, 500),
      status: "open"
    };
    const { data, error } = await sb.from("moderation_reports").insert(row).select("*").single();
    if (error) throw error;
    return data;
  };

  s.listModerationReports = async function () {
    const sb = client();
    const { data, error } = await sb
      .from("moderation_reports")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(100);
    if (error) throw error;
    return data || [];
  };

  s.updateModerationReportStatus = async function (reportId, status) {
    if (!reportId) return;
    const sb = client();
    const { error } = await sb.from("moderation_reports").update({ status }).eq("id", reportId);
    if (error) throw error;
  };


  // ===== ÉTAPE 2 : PARRAINAGE & NETTOYAGE STORIES EXPIRÉES =====
  s.claimReferralBonus = async function (referrerUid) {
    if (!referrerUid) return false;
    try {
      const sb = client();
      const { data, error } = await sb.rpc("claim_referral_bonus", { referrer_uid: referrerUid });
      if (error) return false;
      return !!data;
    } catch (_) {
      return false;
    }
  };

  s.cleanupExpiredStories = async function (ownerUid) {
    if (!ownerUid) return 0;
    try {
      const sb = client();
      const nowIso = new Date().toISOString();
      const { data: expired, error } = await sb
        .from("stories")
        .select("id, media_url")
        .eq("user_id", ownerUid)
        .lt("expires_at", nowIso)
        .limit(50);
      if (error || !expired || !expired.length) return 0;
      const paths = [];
      expired.forEach(st => {
        const u = String(st.media_url || "");
        const m = u.match(/\/storage\/v1\/object\/(?:public|sign)\/ivoirechat-media\/([^?]+)/);
        if (m && m[1]) paths.push(decodeURIComponent(m[1].split("?")[0]));
      });
      if (paths.length) {
        try { await sb.storage.from("ivoirechat-media").remove(paths); } catch (_) {}
      }
      const ids = expired.map(st => st.id);
      await sb.from("stories").delete().in("id", ids);
      return ids.length;
    } catch (_) {
      return 0;
    }
  };

  s.subscribeGlobalRealtime = function (uid, onEvent) {
    const sb = client();
    if (!sb || !uid || typeof onEvent !== "function") return () => {};
    let timer = null;
    const emit = (kind, payload) => {
      if (timer) clearTimeout(timer);
      timer = setTimeout(() => {
        timer = null;
        try { onEvent(kind, payload); } catch (_) {}
      }, 120);
    };
    const chName = "ic-global-rt-" + uid + "-" + Math.random().toString(36).slice(2, 7);
    const ch = sb
      .channel(chName)
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "messages" }, (p) => emit("messages", p))
      .on("postgres_changes", { event: "UPDATE", schema: "public", table: "messages" }, (p) => emit("messages", p))
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "shop_messages" }, (p) => emit("shop", p))
      .on("postgres_changes", { event: "UPDATE", schema: "public", table: "shop_messages" }, (p) => emit("shop", p))
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "channel_posts" }, (p) => emit("channel", p))
      .on("postgres_changes", { event: "UPDATE", schema: "public", table: "channels" }, (p) => emit("channel", p))
      .subscribe();
    return () => {
      if (timer) clearTimeout(timer);
      try { sb.removeChannel(ch); } catch (_) {}
    };
  };
})();


// ===== RÉ-SIGNATURE AUTOMATIQUE DES MÉDIAS PRIVÉS (djelibox-prive & ivoirechat-media) =====
(function () {
  const SIGNED_CACHE = new Map();
  const CACHE_TTL_MS = 50 * 60 * 1000; // 50 minutes

  function extractMediaInfo(url) {
    if (!url || typeof url !== "string") return null;
    const m = url.match(/\/storage\/v1\/object\/(?:public|sign)\/(djelibox-prive|ivoirechat-media)\/([^?]+)/);
    if (!m || !m[1] || !m[2]) return null;
    return { bucket: m[1], path: decodeURIComponent(m[2]) };
  }

  async function resolveSignedUrl(bucket, path) {
    if (!bucket || !path) return "";
    const cacheKey = bucket + "/" + path;
    const now = Date.now();
    const cached = SIGNED_CACHE.get(cacheKey);
    if (cached && cached.exp > now) return cached.url;
    try {
      const sb = window.ivoireSupabase && window.ivoireSupabase.supabase;
      if (!sb || !sb.storage) return "";
      const { data, error } = await sb.storage.from(bucket).createSignedUrl(path, 3600);
      if (!error && data && data.signedUrl) {
        SIGNED_CACHE.set(cacheKey, { url: data.signedUrl, exp: now + CACHE_TTL_MS });
        return data.signedUrl;
      }
    } catch (_) {}
    return "";
  }

  window.djeliResolveMediaUrl = async function (url) {
    const info = extractMediaInfo(url);
    if (!info) return url;
    return (await resolveSignedUrl(info.bucket, info.path)) || url;
  };

  async function hydrateElement(el) {
    if (!el || !el.getAttribute) return;
    const attr = el.tagName === "A" ? "href" : "src";
    const src = el.getAttribute(attr) || "";
    if (!src || (src.indexOf("/djelibox-prive/") === -1 && src.indexOf("/ivoirechat-media/") === -1)) return;
    if (attr === "href" && src.indexOf("/object/sign/") !== -1) return;
    if (el.dataset && el.dataset.djeliSigned === "1" && src.indexOf("/object/sign/") !== -1) return;
    const info = extractMediaInfo(src);
    if (!info) return;
    if (el.dataset) el.dataset.djeliSigned = "1";
    const fresh = await resolveSignedUrl(info.bucket, info.path);
    if (fresh && el.getAttribute(attr) !== fresh) {
      el.setAttribute(attr, fresh);
    }
  }

  async function hydrateBackground(el) {
    const m = String(el?.style?.backgroundImage || "").match(/url\("([^"]*\/object\/public\/(?:djelibox-prive|ivoirechat-media)\/[^"]*)"\)/);
    if (!m) return;
    const info = extractMediaInfo(m[1]);
    if (!info) return;
    const fresh = await resolveSignedUrl(info.bucket, info.path);
    if (fresh) el.style.backgroundImage = `url("${fresh}")`;
  }

  function scanRoot(root) {
    if (!root || !root.querySelectorAll) return;
    root.querySelectorAll(
      'img[src*="/djelibox-prive/"], audio[src*="/djelibox-prive/"], video[src*="/djelibox-prive/"], source[src*="/djelibox-prive/"], a[href*="/djelibox-prive/"], ' +
      'img[src*="/ivoirechat-media/"], audio[src*="/ivoirechat-media/"], video[src*="/ivoirechat-media/"], source[src*="/ivoirechat-media/"], a[href*="/ivoirechat-media/"]'
    ).forEach(hydrateElement);
    root.querySelectorAll('[style*="/djelibox-prive/"], [style*="/ivoirechat-media/"]').forEach(hydrateBackground);
  }

  if (typeof document !== "undefined") {
    document.addEventListener("error", function (ev) {
      const el = ev.target;
      if (!el || !el.tagName || !/^(IMG|AUDIO|VIDEO|SOURCE)$/.test(el.tagName)) return;
      const src = el.getAttribute && el.getAttribute("src") || "";
      if ((src.indexOf("/djelibox-prive/") !== -1 || src.indexOf("/ivoirechat-media/") !== -1) && (!el.dataset || el.dataset.djeliRetried !== "1")) {
        if (el.dataset) { el.dataset.djeliRetried = "1"; el.dataset.djeliSigned = "0"; }
        const info = extractMediaInfo(src);
        if (info) {
          SIGNED_CACHE.delete(info.bucket + "/" + info.path);
          resolveSignedUrl(info.bucket, info.path).then(function (fresh) {
            if (fresh) el.setAttribute("src", fresh);
          });
        }
      }
    }, true);

    if (typeof MutationObserver !== "undefined") {
      const obs = new MutationObserver(function (mutations) {
        for (const m of mutations) {
          if (m.type === "attributes" && m.target) { hydrateElement(m.target); hydrateBackground(m.target); }
          if (m.addedNodes) {
            m.addedNodes.forEach(function (n) {
              if (n.nodeType !== 1) return;
              hydrateElement(n); hydrateBackground(n);
              scanRoot(n);
            });
          }
        }
      });
      const startObs = function () {
        if (!document.body) return;
        scanRoot(document.body);
        obs.observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ["src", "href", "style"] });
      };
      if (document.readyState === "loading") {
        document.addEventListener("DOMContentLoaded", startObs, { once: true });
      } else {
        startObs();
      }
    }
  }
})();


// ===== DjeliBox68 : Verrouillage définitif pays & devise =====
async function djeliLockMyCountry(countryCode) {
  const sb = window.ivoireSupabase && window.ivoireSupabase.supabase;
  if (!sb) throw new Error('Connexion serveur indisponible.');
  const code = String(countryCode || '').trim().toUpperCase();
  if (!code) throw new Error('Choisis un pays.');
  const { data, error } = await sb.rpc('lock_my_country', { p_country: code });
  if (!error && data) return data;
  // Repli si la migration SQL n'est pas encore exécutée
  const msg = String((error && error.message) || '');
  if (msg.toLowerCase().includes('définitivement') || msg.toLowerCase().includes('verrouill')) {
    throw new Error(msg);
  }
  const u = (window.ivoireSupabase.currentUser && window.ivoireSupabase.currentUser.id)
    || (typeof utilisateurCourant !== 'undefined' && utilisateurCourant && utilisateurCourant.id);
  if (!u) throw new Error(msg || 'Utilisateur non connecté.');
  const cur = (typeof devisePourPaysDjeli === 'function') ? devisePourPaysDjeli(code) : 'USD';
  const { error: upErr } = await sb.from('profiles').update({ country: code, account_currency: cur }).eq('id', u);
  if (upErr) throw upErr;
  return { country: code, account_currency: cur };
}
async function djeliAdminSetUserCountry(userId, countryCode) {
  const sb = window.ivoireSupabase && window.ivoireSupabase.supabase;
  if (!sb) throw new Error('Connexion serveur indisponible.');
  const { data, error } = await sb.rpc('admin_set_user_country', {
    p_user_id: userId,
    p_country: String(countryCode || '').trim().toUpperCase()
  });
  if (error) throw error;
  return data;
}
window.djeliLockMyCountry = djeliLockMyCountry;
window.djeliAdminSetUserCountry = djeliAdminSetUserCountry;
