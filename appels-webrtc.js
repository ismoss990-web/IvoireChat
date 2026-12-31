// ===== APPELS AUDIO / VIDÉO WEBRTC VIA SIGNALISATION SUPABASE =====
(function () {
  let pc = null;
  let localStream = null;
  let remoteStream = null;
  let activeCallId = null;
  let activeCallChannel = null;
  let incomingListenerChannel = null;
  let incomingListenerUid = null;
  let isCaller = false;
  let currentCalleeId = null;
  let currentChatId = "";
  let currentCallType = "vocal";
  let timerInterval = null;
  let callSeconds = 0;
  let callAccepted = false;
  let timerStarted = false;
  let muted = false;
  let camOff = false;
  let processedCandidatesCount = 0;
  let ringTimeoutId = null;
  let callStatusPollTimer = null;
  let reconnectTimeoutId = null;
  let reconnectRetryIntervalId = null;
  let isReconnecting = false;
  let hasConnectedOnce = false;
  let reconnectAttempts = 0;
  const MAX_RECONNECT_ATTEMPTS = 4;
  let connectTimeoutId = null;
  let activeCallRole = "caller";
  function isUuid(v) { return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(String(v || "")); }
  function clearRingTimeout() { if (ringTimeoutId) { clearTimeout(ringTimeoutId); ringTimeoutId = null; } }
  function clearReconnectTimers() {
    if (reconnectTimeoutId) { clearTimeout(reconnectTimeoutId); reconnectTimeoutId = null; }
    if (reconnectRetryIntervalId) { clearInterval(reconnectRetryIntervalId); reconnectRetryIntervalId = null; }
    if (connectTimeoutId) { clearTimeout(connectTimeoutId); connectTimeoutId = null; }
    isReconnecting = false;
    reconnectAttempts = 0;
  }
  async function tenterReconnexionWebRTC() {
    if (!pc) return;
    try {
      if (typeof pc.restartIce === "function") pc.restartIce();
      if (activeCallRole === "caller" && iceBroadcastChannel && pc.signalingState === "stable") {
        const offer = await pc.createOffer({ iceRestart: true });
        await pc.setLocalDescription(offer);
        iceBroadcastChannel.send({
          type: "broadcast",
          event: "renegotiate",
          payload: { kind: "offer", role: activeCallRole, sdp: pc.localDescription }
        }).catch(() => {});
      }
    } catch (_) {}
  }
  window.addEventListener("online", () => {
    if (pc && isReconnecting && pc.connectionState !== "connected") {
      tenterReconnexionWebRTC();
    }
  });
  const loggedCallIds = new Set();
  const missedNotifSentIds = new Set();
  async function fermerNotifsAppelEntrant(targetCallId = "") {
    try {
      if (!("serviceWorker" in navigator)) return;
      const reg = await navigator.serviceWorker.ready;
      if (!reg || typeof reg.getNotifications !== "function") return;
      const list = await reg.getNotifications();
      for (const n of list) {
        const t = String(n?.data?.type || "");
        const cid = String(n?.data?.callId || "");
        if (t === "appel_entrant" && (!targetCallId || !cid || cid === String(targetCallId))) {
          n.close();
        }
      }
    } catch (_) {}
  }
  document.addEventListener("visibilitychange", () => {
    if (!document.hidden && !activeCallId) {
      fermerNotifsAppelEntrant("");
    }
  });


  let ringCtx = null;
  let ringTimer = null;

  function playBeep(freq, startOffset, dur, vol = 0.14) {
    try {
      if (!ringCtx) {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return;
        ringCtx = new AC();
      }
      if (ringCtx.state === "suspended") ringCtx.resume().catch(() => {});
      const t = ringCtx.currentTime + startOffset;
      const osc = ringCtx.createOscillator();
      const gain = ringCtx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.001, t);
      gain.gain.exponentialRampToValueAtTime(vol, t + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.001, t + dur);
      osc.connect(gain);
      gain.connect(ringCtx.destination);
      osc.start(t);
      osc.stop(t + dur + 0.02);
    } catch (_) {}
  }

  function stopRingtone() {
    if (ringTimer) {
      clearInterval(ringTimer);
      ringTimer = null;
    }
    if (ringCtx) {
      const ctx = ringCtx;
      ringCtx = null;
      try { ctx.suspend?.(); } catch (_) {}
      try { ctx.close?.(); } catch (_) {}
    }
    try { navigator.vibrate?.(0); } catch (_) {}
  }

  function startRingtone(mode, callerName = "") {
    stopRingtone();
    const cycle = () => {
      if (mode === "incoming") {
        playBeep(660, 0, 0.35, 0.18);
        playBeep(880, 0.12, 0.35, 0.18);
        playBeep(660, 0.55, 0.35, 0.18);
        playBeep(880, 0.67, 0.35, 0.18);
        try { navigator.vibrate?.([400, 180, 400]); } catch (_) {}
      } else {
        playBeep(440, 0, 0.85, 0.08);
      }
    };
    cycle();
    ringTimer = setInterval(cycle, mode === "incoming" ? 2300 : 3200);
    if (mode === "incoming" && document.hidden && "Notification" in window && Notification.permission === "granted") {
      try {
        new Notification("DjeliBox — Appel entrant", {
          body: `${callerName || "Un contact"} vous appelle...`,
          tag: "ivoirechat-incoming-call"
        });
      } catch (_) {}
    }
  }

  function getSb() {
    return window.ivoireSupabase?.supabase || null;
  }

  function getMyUid() {
    return window.ivoireSupabase?.auth?.currentUser?.uid || "";
  }

  let iceBroadcastChannel = null;
  let iceSendQueue = Promise.resolve();

  window._djeliIceServers = null;
  window._djeliTurnLoaded = false;
  async function rafraichirTurnServeur() {
    if (window._djeliTurnLoaded) return;
    const sb = getSb();
    if (!sb || !sb.functions?.invoke) return;
    window._djeliTurnLoaded = true;
    try {
      const { data, error } = await sb.functions.invoke("turn-credentials");
      if (!error && Array.isArray(data?.iceServers) && data.iceServers.length > 0) {
        window._djeliIceServers = data.iceServers;
      }
    } catch (_) {}
  }
  function getIceConfig() {
    const servers = (Array.isArray(window._djeliIceServers) && window._djeliIceServers.length > 0)
      ? window._djeliIceServers
      : (window.IVOIRECHAT_CONFIG?.ICE_SERVERS || [
          { urls: ["stun:stun.cloudflare.com:3478", "stun:stun.l.google.com:19302", "stun:stun1.l.google.com:19302"] }
        ]);
    return { iceServers: servers, iceCandidatePoolSize: 4 };
  }

  function uiSetStatus(txt) {
    const el = document.getElementById("texteAppel");
    if (el) el.textContent = txt;
  }

  function uiSetTimer(sec) {
    const m = String(Math.floor(sec / 60)).padStart(2, "0");
    const s = String(sec % 60).padStart(2, "0");
    const d = document.getElementById("dureeAppel");
    if (d) d.textContent = `${m}:${s}`;
  }

  function toggleCallAction(el, hidden) {
    if (!el) return;
    el.classList.toggle("cache", Boolean(hidden));
    const wrap = el.closest(".djeli-call-action");
    if (wrap) wrap.classList.toggle("cache", Boolean(hidden));
  }

  function setButtonsState(state) {
    const acc = document.getElementById("btnAccepterAppel");
    const mic = document.getElementById("btnMicroAppel");
    const hp = document.getElementById("btnHautParleur");
    const cam = document.getElementById("btnCameraAppel");
    const showInCallControls = state === "active" || state === "connected" || state === "outgoing";
    if (acc) {
      acc.disabled = state !== "incoming";
      toggleCallAction(acc, state !== "incoming");
    }
    if (mic) {
      mic.disabled = !showInCallControls;
      toggleCallAction(mic, state === "incoming" || state === "idle");
    }
    if (hp) {
      hp.disabled = !showInCallControls;
      toggleCallAction(hp, state === "incoming" || state === "idle");
    }
    if (cam) {
      cam.disabled = !showInCallControls;
      if (state === "incoming" || state === "idle") toggleCallAction(cam, true);
      else if (state === "active" || state === "connected" || state === "outgoing") {
        const isHidden = cam.classList.contains("cache");
        const wrap = cam.closest(".djeli-call-action");
        if (wrap) wrap.classList.toggle("cache", isHidden);
      }
    }
  }

  async function initMedia(type) {
    const constraints = {
      audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true },
      video: type === "video"
        ? { facingMode: "user", width: { ideal: 640, max: 640 }, height: { ideal: 480, max: 480 }, frameRate: { ideal: 24, max: 24 } }
        : false
    };
    try {
      localStream = await navigator.mediaDevices.getUserMedia(constraints);
    } catch (err) {
      if (type === "video") {
        localStream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true }, video: false });
      } else {
        throw err;
      }
    }
    if (muted) localStream.getAudioTracks().forEach((t) => { t.enabled = false; });
    const localVideo = document.getElementById("videoLocalAppel");
    if (localVideo && type === "video") {
      localVideo.playsInline = true;
      localVideo.muted = true;
      localVideo.srcObject = localStream;
      localVideo.play().catch(() => {});
    }
    return localStream;
  }

  function createPeerConnection(callId, role) {
    pc = new RTCPeerConnection(getIceConfig());
    remoteStream = new MediaStream();

    const remoteVideo = document.getElementById("videoDistantAppel");
    if (remoteVideo) remoteVideo.srcObject = remoteStream;
    const remoteAudio = document.getElementById("audioDistantAppel");
    if (remoteAudio) remoteAudio.srcObject = remoteStream;

    if (localStream) {
      localStream.getTracks().forEach((t) => pc.addTrack(t, localStream));
    }

    pc.ontrack = (event) => {
      const tracks = event.streams[0]?.getTracks() || [event.track];
      tracks.forEach((track) => {
        remoteStream.addTrack(track);
        if (track.kind === "video") {
          document.getElementById("ecranAppel")?.classList.add("video-connectee");
        }
      });
      const remoteAudio = document.getElementById("audioDistantAppel");
      if (remoteAudio) remoteAudio.play().catch(() => {});
      const remoteVideoEl = document.getElementById("videoDistantAppel");
      if (remoteVideoEl) {
        remoteVideoEl.playsInline = true;
        remoteVideoEl.play().catch(() => {});
      }
      const placeholder = document.querySelector("#ecranAppel .video-placeholder");
      if (placeholder) placeholder.style.display = "none";
    };

    pc.onicecandidate = (event) => {
      if (!event.candidate) return;
      const candJson = event.candidate.toJSON();
      if (iceBroadcastChannel) {
        iceBroadcastChannel.send({ type: "broadcast", event: "ice", payload: { role, candidate: candJson } }).catch(() => {});
      }
      const targetCallId = callId || activeCallId;
      const sb = getSb();
      if (!sb || !targetCallId) return;
      const col = role === "caller" ? "caller_candidates" : "callee_candidates";
      iceSendQueue = iceSendQueue.then(async () => {
        const { data } = await sb.from("call_signals").select(col).eq("id", targetCallId).maybeSingle();
        const arr = Array.isArray(data?.[col]) ? data[col] : [];
        arr.push(candJson);
        await sb.from("call_signals").update({ [col]: arr, updated_at: new Date().toISOString() }).eq("id", targetCallId);
      }).catch(() => {});
    };

    activeCallRole = role;
    const terminerPourPerteConnexion = (msg = "Connexion perdue • Appel terminé") => {
      const sbEnd = getSb();
      const endId = activeCallId;
      const endDur = callSeconds;
      const chHang = iceBroadcastChannel;
      if (chHang) {
        try { chHang.send({ type: "broadcast", event: "hangup", payload: { role: activeCallRole, callId: endId, status: "ended" } }).catch(() => {}); } catch (_) {}
      }
      clearReconnectTimers();
      cleanupCall(msg, 1500);
      if (sbEnd && endId && isUuid(endId)) {
        try {
          Promise.resolve(
            sbEnd.from("call_signals").update({ status: "ended", duration_seconds: endDur, updated_at: new Date().toISOString() }).eq("id", endId)
          ).catch(() => {});
        } catch (_) {}
      }
    };

    const declencherGraceReconnexion = (delaiMs = 18000) => {
      if (!pc) return;
      if (!isReconnecting) {
        isReconnecting = true;
        reconnectAttempts = 1;
        uiSetStatus("Connexion faible • Reconnexion…");
        tenterReconnexionWebRTC();
        if (reconnectRetryIntervalId) clearInterval(reconnectRetryIntervalId);
        reconnectRetryIntervalId = setInterval(() => {
          if (!pc || pc.connectionState === "connected" || pc.iceConnectionState === "connected" || pc.iceConnectionState === "completed") {
            clearReconnectTimers();
            return;
          }
          if (reconnectAttempts >= MAX_RECONNECT_ATTEMPTS) {
            terminerPourPerteConnexion("Connexion perdue • Appel terminé");
            return;
          }
          reconnectAttempts++;
          tenterReconnexionWebRTC();
        }, 4000);
      }
      if (!reconnectTimeoutId) {
        reconnectTimeoutId = setTimeout(() => {
          if (pc && pc.connectionState !== "connected" && pc.iceConnectionState !== "connected" && pc.iceConnectionState !== "completed") {
            terminerPourPerteConnexion("Connexion perdue • Appel terminé");
          }
        }, delaiMs);
      }
    };

    pc.oniceconnectionstatechange = () => {
      if (!pc) return;
      if (pc.iceConnectionState === "connected" || pc.iceConnectionState === "completed") {
        hasConnectedOnce = true;
        if (isReconnecting || connectTimeoutId) {
          clearReconnectTimers();
          uiSetStatus("En communication");
        }
      } else if (pc.iceConnectionState === "disconnected" && (hasConnectedOnce || callAccepted)) {
        declencherGraceReconnexion(18000);
      } else if (pc.iceConnectionState === "failed") {
        declencherGraceReconnexion(hasConnectedOnce ? 12000 : 10000);
      }
    };

    pc.onconnectionstatechange = () => {
      if (!pc) return;
      if (pc.connectionState === "connected") {
        hasConnectedOnce = true;
        clearReconnectTimers();
        stopRingtone();
        uiSetStatus("En communication");
        callAccepted = true;
        if (!timerStarted) {
          timerStarted = true;
          clearInterval(timerInterval);
          timerInterval = setInterval(() => {
            callSeconds++;
            uiSetTimer(callSeconds);
            if (callSeconds > 0 && callSeconds % 5 === 0 && pc) recordPeerCallData(pc, currentCallType);
          }, 1000);
        }
      } else if (pc.connectionState === "disconnected") {
        if (hasConnectedOnce || callAccepted) declencherGraceReconnexion(18000);
        else declencherGraceReconnexion(12000);
      } else if (pc.connectionState === "failed") {
        declencherGraceReconnexion(hasConnectedOnce ? 12000 : 10000);
      } else if (pc.connectionState === "closed") {
        cleanupCall("Appel terminé", 1500);
      }
    };

    return pc;
  }

  // L'historique et la notification d'appel manqué sont créés une seule fois
  // par le trigger PostgreSQL lors du passage de call_signals à un état terminal.
  async function journaliserAppelTerminal(row) {
    if (!row?.id || loggedCallIds.has(row.id)) return false;
    loggedCallIds.add(row.id);
    const otherId = row.caller_id === getMyUid() ? row.callee_id : row.caller_id;
    const beforeRecent = (Array.isArray(window.historiqueAppels) ? window.historiqueAppels : [])
      .filter((a) => a.uid === otherId && Math.abs(Date.now() - (Number(a.timestamp) || 0)) < 15000).length;
    if (typeof window.chargerHistoriqueAppelsCloud === "function") {
      try {
        await new Promise((r) => setTimeout(r, 300));
        const list = await window.chargerHistoriqueAppelsCloud({ silencieux: false });
        const afterRecent = (Array.isArray(list) ? list : [])
          .filter((a) => a.uid === otherId && Math.abs(Date.now() - (Number(a.timestamp) || 0)) < 15000).length;
        if (afterRecent > beforeRecent) return true;
      } catch (e) {
        console.warn("[DjeliBox appels] Actualisation de l’historique impossible :", e?.message || e);
      }
    }
    if (window.ivoireDataSync?.logCall && row.caller_id && row.callee_id) {
      const dur = Math.max(0, Number(row.duration_seconds) || 0);
      const st = row.status === "rejected" ? "rejected" : (dur > 0 ? "completed" : "cancelled");
      try {
        await window.ivoireDataSync.logCall({
          callerId: row.caller_id,
          calleeId: row.callee_id,
          chatId: row.chat_id || currentChatId || "",
          callType: row.call_type === "video" ? "video" : "audio",
          status: st,
          durationSeconds: dur
        });
        if (typeof window.chargerHistoriqueAppelsCloud === "function") {
          await window.chargerHistoriqueAppelsCloud({ silencieux: false });
        }
        return true;
      } catch (e) {
        console.warn("[DjeliBox appels] Secours journal d’appel impossible :", e?.message || e);
      }
    }
    return false;
  }

  function subscribeCallUpdates(callId, role) {
    const sb = getSb();
    if (!sb) return;
    if (activeCallChannel) sb.removeChannel(activeCallChannel);
    if (iceBroadcastChannel) { try { sb.removeChannel(iceBroadcastChannel); } catch (_) {} iceBroadcastChannel = null; }
    processedCandidatesCount = 0;
    iceBroadcastChannel = sb
      .channel("webrtc-ice-" + callId, { config: { broadcast: { self: false } } })
      .on("broadcast", { event: "hangup" }, ({ payload }) => {
        if (!payload || payload.role === role) return;
        const st = payload.status === "rejected" ? "Appel refusé" : "Appel terminé";
        cleanupCall(st);
      })
      .on("broadcast", { event: "ice" }, async ({ payload }) => {
        if (!payload || payload.role === role || !payload.candidate || !pc || !pc.remoteDescription) return;
        try { await pc.addIceCandidate(new RTCIceCandidate(payload.candidate)); } catch (_) {}
      })
      .on("broadcast", { event: "renegotiate" }, async ({ payload }) => {
        if (!payload || payload.role === role || !payload.sdp || !pc) return;
        try {
          if (payload.kind === "offer") {
            await pc.setRemoteDescription(new RTCSessionDescription(payload.sdp));
            const ans = await pc.createAnswer();
            await pc.setLocalDescription(ans);
            iceBroadcastChannel?.send({
              type: "broadcast",
              event: "renegotiate",
              payload: { kind: "answer", role, sdp: pc.localDescription }
            }).catch(() => {});
          } else if (payload.kind === "answer") {
            await pc.setRemoteDescription(new RTCSessionDescription(payload.sdp));
          }
        } catch (_) {}
      })
      .subscribe();

    activeCallChannel = sb
      .channel("call-" + callId + "-" + Math.random().toString(36).slice(2, 6))
      .on("postgres_changes", { event: "UPDATE", schema: "public", table: "call_signals", filter: `id=eq.${callId}` }, async (payload) => {
        const row = payload.new;
        if (!row) return;
        if (row.status === "ended" || row.status === "rejected" || row.status === "missed" || row.status === "cancelled") {
          // Le côté appelant écrit une seule ligne commune aux deux comptes.
          // Le sens (entrant/sortant) sera ensuite calculé pour chaque utilisateur.
          if (role === "caller") journaliserAppelTerminal(row).catch(() => {});
          else if (typeof window.chargerHistoriqueAppelsCloud === "function") {
            setTimeout(() => { window.chargerHistoriqueAppelsCloud({ silencieux: false }).catch(() => {}); }, 350);
          }
          try {
            if (typeof window.ajouterBulleAppelDiscussion === "function" && row.id) {
              const otherIdEnd = role === "caller" ? row.callee_id : row.caller_id;
              const durEnd = Math.max(0, Number(row.duration_seconds) || callSeconds || 0);
              window.ajouterBulleAppelDiscussion({
                callId: row.id,
                otherUid: otherIdEnd,
                chatId: row.chat_id || currentChatId || "",
                callType: row.call_type || currentCallType || "vocal",
                direction: role === "caller" ? "sortant" : "entrant",
                status: row.status === "rejected" ? "rejected" : (durEnd > 0 ? "completed" : "missed"),
                durationSeconds: durEnd
              });
            }
          } catch (_) {}
          cleanupCall(row.status === "rejected" ? "Appel refusé" : "Appel terminé");
          return;
        }
        if (role === "caller" && row.answer && pc && !pc.currentRemoteDescription) {
          clearRingTimeout();
          stopRingtone();
          await pc.setRemoteDescription(new RTCSessionDescription(row.answer));
        }
        const remoteCol = role === "caller" ? "callee_candidates" : "caller_candidates";
        const cands = Array.isArray(row[remoteCol]) ? row[remoteCol] : [];
        if (pc && pc.remoteDescription) {
          for (let i = processedCandidatesCount; i < cands.length; i++) {
            try {
              await pc.addIceCandidate(new RTCIceCandidate(cands[i]));
            } catch (_) {}
          }
          processedCandidatesCount = cands.length;
        }
      })
      .subscribe();
  }


  const _recordedStatsDelta = new WeakMap();
  async function recordPeerCallData(peerConn, kindHint) {
    if (!peerConn || typeof peerConn.getStats !== "function") return;
    try {
      const report = await peerConn.getStats();
      let audioBytes = 0;
      let videoBytes = 0;
      let transportBytes = 0;
      report.forEach((stat) => {
        if (stat.type === "inbound-rtp" || stat.type === "outbound-rtp") {
          const b = Number(stat.bytesReceived || 0) + Number(stat.bytesSent || 0);
          const mk = String(stat.kind || stat.mediaType || "").toLowerCase();
          if (mk === "video") videoBytes += b;
          else if (mk === "audio") audioBytes += b;
        } else if (stat.type === "transport") {
          transportBytes += Number(stat.bytesReceived || 0) + Number(stat.bytesSent || 0);
        } else if (stat.type === "candidate-pair" && (stat.state === "succeeded" || stat.nominated)) {
          transportBytes = Math.max(transportBytes, Number(stat.bytesReceived || 0) + Number(stat.bytesSent || 0));
        }
      });
      if (audioBytes === 0 && videoBytes === 0 && transportBytes > 0) {
        if (kindHint === "video") videoBytes = transportBytes;
        else audioBytes = transportBytes;
      }
      // Fallback fiable si le navigateur mobile retourne 0 octet via getStats()
      if (audioBytes === 0 && videoBytes === 0 && typeof callSeconds === "number" && callSeconds > 0) {
        if (kindHint === "video") videoBytes = callSeconds * 32 * 1024;
        else audioBytes = callSeconds * 8 * 1024;
      }
      const prev = _recordedStatsDelta.get(peerConn) || { audioBytes: 0, videoBytes: 0, counted: false };
      const deltaAudio = Math.max(0, audioBytes - prev.audioBytes);
      const deltaVideo = Math.max(0, videoBytes - prev.videoBytes);
      const isNewCount = !prev.counted && (audioBytes > 0 || videoBytes > 0);
      _recordedStatsDelta.set(peerConn, {
        audioBytes: Math.max(prev.audioBytes, audioBytes),
        videoBytes: Math.max(prev.videoBytes, videoBytes),
        counted: prev.counted || isNewCount
      });
      if (deltaAudio > 0 || deltaVideo > 0 || isNewCount) {
        const uid = getMyUid() || "local";
        const key = "ivoirechat-call-data:" + uid;
        let cur = { audioBytes: 0, videoBytes: 0, totalBytes: 0, callsCount: 0 };
        try { cur = { ...cur, ...JSON.parse(localStorage.getItem(key) || "{}") }; } catch (_) {}
        cur.audioBytes = Number(cur.audioBytes || 0) + deltaAudio;
        cur.videoBytes = Number(cur.videoBytes || 0) + deltaVideo;
        cur.totalBytes = cur.audioBytes + cur.videoBytes;
        if (isNewCount) cur.callsCount = Number(cur.callsCount || 0) + 1;
        cur.updatedAt = Date.now();
        localStorage.setItem(key, JSON.stringify(cur));
      }
    } catch (_) {}
  }

  window._djeliRecordCallData = recordPeerCallData;

  async function cleanupCall(reason = "", delayIceRemoveMs = 0) {
    const closingCallId = activeCallId || "";
    const closingKind = currentCallType || "vocal";
    activeCallId = null;
    callAccepted = false;
    timerStarted = false;
    hasConnectedOnce = false;
    callSeconds = 0;
    muted = false;
    camOff = false;

    clearRingTimeout();
    clearReconnectTimers();
    stopRingtone();
    clearInterval(timerInterval);
    timerInterval = null;
    if (callStatusPollTimer) { clearInterval(callStatusPollTimer); callStatusPollTimer = null; }

    // Fermer immédiatement l'écran d'appel pour qu'il ne reste jamais bloqué
    if (reason) uiSetStatus(reason);
    setButtonsState("idle");
    const ecr = document.getElementById("ecranAppel");
    if (ecr) {
      ecr.classList.add("cache");
      ecr.classList.remove("appel-video-actif", "video-connectee");
    }
    document.getElementById("videoLocalAppel")?.classList.remove("camera-coupee");
    const placeholder = document.querySelector("#ecranAppel .video-placeholder");
    if (placeholder) placeholder.style.display = "block";
    try {
      if (typeof window.actualiserEtatCommandesAppel === "function") window.actualiserEtatCommandesAppel();
    } catch (_) {}

    if (reason && (reason.includes("perdue") || reason.includes("impossible") || reason.includes("refusé"))) {
      try { window.afficherToastDjeli?.(reason); } catch (_) {}
    }

    // Couper micro et caméra localement tout de suite
    if (localStream) {
      try { localStream.getTracks().forEach((t) => { try { t.stop(); } catch (_) {} }); } catch (_) {}
      localStream = null;
    }
    const localVideo = document.getElementById("videoLocalAppel");
    if (localVideo) { try { localVideo.pause(); } catch (_) {} localVideo.srcObject = null; }
    const remoteAudio = document.getElementById("audioDistantAppel");
    if (remoteAudio) { try { remoteAudio.pause(); } catch (_) {} remoteAudio.srcObject = null; remoteAudio.muted = false; remoteAudio.volume = 1; }
    const remoteVideo = document.getElementById("videoDistantAppel");
    if (remoteVideo) { try { remoteVideo.pause(); } catch (_) {} remoteVideo.srcObject = null; remoteVideo.muted = false; remoteVideo.volume = 1; }
    remoteStream = null;

    // Fermer WebRTC et canaux Supabase sans bloquer l'interface
    if (pc) {
      const closingPc = pc;
      pc = null;
      try {
        Promise.race([
          recordPeerCallData(closingPc, closingKind),
          new Promise((res) => setTimeout(res, 1200))
        ]).catch(() => {}).finally(() => {
          try { closingPc.close(); } catch (_) {}
        });
      } catch (_) {
        try { closingPc.close(); } catch (_) {}
      }
    }
    const sb = getSb();
    if (activeCallChannel && sb) {
      const ch = activeCallChannel; activeCallChannel = null;
      try { sb.removeChannel(ch); } catch (_) {}
    }
    if (iceBroadcastChannel && sb) {
      const ch = iceBroadcastChannel; iceBroadcastChannel = null;
      if (delayIceRemoveMs > 0) {
        setTimeout(() => { try { sb.removeChannel(ch); } catch (_) {} }, delayIceRemoveMs);
      } else {
        try { sb.removeChannel(ch); } catch (_) {}
      }
    }
    iceSendQueue = Promise.resolve();
    fermerNotifsAppelEntrant(closingCallId);
  }

  async function afficherAppelEntrant(row) {
    if (!row || row.status !== "ringing" || activeCallId) return;
    activeCallId = row.id;
    isCaller = false;
    currentCallType = row.call_type || "vocal";

    let callerName = "Contact";
    let callerPhoto = "";
    try {
      const profiles = await window.ivoireDataSync?.getPublicProfiles?.([row.caller_id]);
      if (profiles?.[0]) {
        callerName = profiles[0].displayName || callerName;
        callerPhoto = profiles[0].photoURL || profiles[0].photoUrl || profiles[0].avatarUrl || profiles[0].photo || "";
      }
    } catch (_) {}

    const ecr = document.getElementById("ecranAppel");
    if (ecr) {
      ecr.classList.remove("cache", "video-connectee");
      ecr.classList.toggle("appel-video-actif", currentCallType === "video");
    }
    const nom = document.getElementById("nomAppel");
    if (nom) nom.textContent = callerName;
    const av = document.getElementById("avatarAppel");
    if (av) {
      if (typeof window.appliquerAvatar === "function") {
        window.appliquerAvatar(av, callerPhoto, callerName, typeof window.couleurPour === "function" ? window.couleurPour(callerName) : "#ff7a00");
      } else if (callerPhoto) {
        av.innerHTML = `<img src="${String(callerPhoto).replace(/"/g, '&quot;')}" alt="" style="width:100%;height:100%;object-fit:cover;border-radius:50%;"/>`;
      } else {
        av.textContent = callerName.trim().slice(0, 2).toUpperCase() || "IC";
      }
    }
    uiSetStatus(currentCallType === "video" ? "Appel vidéo entrant…" : "Appel vocal entrant…");
    uiSetTimer(0);
    toggleCallAction(document.getElementById("btnCameraAppel"), currentCallType !== "video");
    document.getElementById("zoneVideoAppel")?.classList.toggle("cache", currentCallType !== "video");
    setButtonsState("incoming");
    startRingtone("incoming", callerName);
    if (activeCallId) {
      subscribeCallUpdates(activeCallId, "callee");
      demarrerVerifStatutAppel();
    }
  }

  const callsApi = {
    get enabled() {
      return !!getSb() && !!getMyUid();
    },

    startListeningIncoming() {
      const sb = getSb();
      const myUid = getMyUid();
      if (!sb || !myUid) {
        console.warn("[DjeliBox appels] Écoute entrante impossible : Supabase ou utilisateur absent.");
        return;
      }
      // Ne pas recréer l'abonnement à chaque notification d'authentification.
      if (incomingListenerChannel && incomingListenerUid === myUid) return;
      if (incomingListenerChannel) {
        try { sb.removeChannel(incomingListenerChannel); } catch (_) {}
        incomingListenerChannel = null;
      }
      incomingListenerUid = myUid;
      rafraichirTurnServeur().catch(() => {});
      incomingListenerChannel = sb
        .channel("incoming-calls-" + myUid)
        .on("postgres_changes", { event: "INSERT", schema: "public", table: "call_signals", filter: `callee_id=eq.${myUid}` }, ({ new: row }) => {
          afficherAppelEntrant(row);
        })
        .subscribe((status, err) => {
          console.info("[DjeliBox appels] Abonnement appels entrants :", status, err || "");
          if (status === "SUBSCRIBED") {
            // Rattrape un appel créé juste avant la fin de l'abonnement.
            sb.from("call_signals").select("*")
              .eq("callee_id", myUid).eq("status", "ringing")
              .order("created_at", { ascending: false }).limit(1)
              .then(({ data, error }) => {
                if (error) console.warn("[DjeliBox appels] Vérification des appels en attente :", error.message);
                else if (data?.[0]) {
                  const row = data[0];
                  const createdMs = row.created_at ? new Date(row.created_at).getTime() : 0;
                  if (createdMs && (Date.now() - createdMs) <= 60000) {
                    afficherAppelEntrant(row);
                  } else {
                    console.info("[DjeliBox appels] Ancien appel 'ringing' ignoré (expiré > 60s).", row.id);
                  }
                }
              });
          } else if (["CHANNEL_ERROR", "TIMED_OUT", "CLOSED"].includes(status)) {
            console.error("[DjeliBox appels] L'écoute des appels entrants n'est pas active.", err || status);
          }
        });
    },

    async startCall(calleeUid, calleeName, type = "vocal", chatId = null) {
      const sb = getSb();
      const myUid = getMyUid();
      if (!sb || !myUid) throw new Error("Connecte-toi pour passer un appel.");
      if (!navigator.mediaDevices?.getUserMedia || !window.isSecureContext) {
        throw new Error("Les appels nécessitent une connexion HTTPS et l’accès au micro.");
      }

      isCaller = true;
      currentCalleeId = calleeUid;
      currentChatId = chatId || "";
      currentCallType = type;
      callSeconds = 0;
      callAccepted = false;
      timerStarted = false;

      const ecr = document.getElementById("ecranAppel");
      if (ecr) {
        ecr.classList.remove("cache", "video-connectee");
        ecr.classList.toggle("appel-video-actif", type === "video");
      }
      document.getElementById("nomAppel").textContent = calleeName || "Contact";
      uiSetStatus("Appel en cours…");
      uiSetTimer(0);
      toggleCallAction(document.getElementById("btnCameraAppel"), type !== "video");
      document.getElementById("zoneVideoAppel")?.classList.toggle("cache", type !== "video");
      setButtonsState("outgoing");
      startRingtone("outgoing");
      clearRingTimeout();
      ringTimeoutId = setTimeout(() => {
        if (activeCallId && isCaller && !callAccepted) {
          if (currentCalleeId && !missedNotifSentIds.has(String(activeCallId)) && window.ivoireDataSync?.sendPushNotification) {
            missedNotifSentIds.add(String(activeCallId));
            let nomAppelant = "";
            try { nomAppelant = String(window.monNom || localStorage.getItem("ivoirechat-nom") || document.getElementById("nomProfil")?.textContent || "").trim(); } catch (_) {}
            const labelAppelant = nomAppelant ? (" de " + nomAppelant) : " sur DjeliBox";
            const missTitle = "Appel manqué" + (nomAppelant ? (" • " + nomAppelant) : "");
            const missBody = "Tu as manqué un appel " + (currentCallType === "video" ? "vidéo" : "vocal") + (nomAppelant ? (" de " + nomAppelant) : "") + ".";
            window.ivoireDataSync.sendPushNotification(currentCalleeId, {
              title: missTitle,
              body: missBody,
              type: "appel_manque",
              chatId: String(currentChatId || ""),
              callId: String(activeCallId || "")
            }).catch(() => {});

          }
          callsApi.hangUp().catch(() => {});
        }
      }, 50000);

      await initMedia(type);
      createPeerConnection("", "caller");
      const offer = await pc.createOffer();
      await pc.setLocalDescription(offer);
      const { data: row, error } = await sb
        .from("call_signals")
        .insert({
          chat_id: isUuid(chatId) ? chatId : null,
          caller_id: myUid,
          callee_id: calleeUid,
          call_type: type,
          status: "ringing",
          offer: offer
        })
        .select()
        .single();
      if (error) {
        await cleanupCall();
        throw error;
      }

      activeCallId = row.id;
      let monNomPush = "";
      try {
        monNomPush = String(window.monNom || localStorage.getItem("ivoirechat-nom") || document.getElementById("nomProfil")?.textContent || "").trim();
      } catch (_) {}
      if (!monNomPush) {
        try {
          const { data: myProf } = await sb.from("profiles").select("display_name,full_name,name").eq("id", myUid).maybeSingle();
          monNomPush = String(myProf?.display_name || myProf?.full_name || myProf?.name || "").trim();
        } catch (_) {}
      }
      const incTitle = "Appel " + (type === "video" ? "vidéo" : "vocal") + " entrant" + (monNomPush ? (" • " + monNomPush) : "");
      const incBody = (monNomPush ? monNomPush : "Un contact") + " t'appelle sur DjeliBox…";
      if (calleeUid && window.ivoireDataSync?.sendPushNotification) {
        window.ivoireDataSync.sendPushNotification(calleeUid, {
          title: incTitle,
          body: incBody,
          type: "appel_entrant",
          chatId: String(chatId || ""),
          callId: String(row.id || ""),
          tag: "ivoirechat-call-" + row.id
        }).catch(() => {});
      }
      if (window.ivoireDataSync?.createNotification && calleeUid) {
        window.ivoireDataSync.createNotification(
          calleeUid,
          "appel_entrant",
          incTitle,
          incBody
        ).catch(() => {});
      }
      subscribeCallUpdates(activeCallId, "caller");
      demarrerVerifStatutAppel();
    },

    async acceptIncomingCall() {
      stopRingtone();
      const sb = getSb();
      if (!sb || !activeCallId) return;
      try {
        let row = null;
        for (let attempt = 0; attempt < 16; attempt++) {
          const { data } = await sb.from("call_signals").select("*").eq("id", activeCallId).single();
          row = data;
          if (row?.offer) break;
          if (row && (row.status === "ended" || row.status === "rejected")) return;
          await new Promise((r) => setTimeout(r, 250));
        }
        if (!row || !row.offer) {
          uiSetStatus("Offre d’appel expirée ou introuvable.");
          return;
        }

        callAccepted = true;
        fermerNotifsAppelEntrant(activeCallId);
        timerStarted = false;
        callSeconds = 0;
        setButtonsState("connected");
        uiSetStatus("Connexion en cours…");
        await initMedia(currentCallType);
        if (!activeCallId) {
          if (localStream) { localStream.getTracks().forEach((t) => t.stop()); localStream = null; }
          return;
        }
        createPeerConnection(activeCallId, "callee");
        if (connectTimeoutId) clearTimeout(connectTimeoutId);
        connectTimeoutId = setTimeout(() => {
          if (pc && !hasConnectedOnce && pc.connectionState !== "connected" && pc.iceConnectionState !== "connected" && pc.iceConnectionState !== "completed") {
            cleanupCall("Connexion impossible • Appel terminé");
          }
        }, 25000);
        await pc.setRemoteDescription(new RTCSessionDescription(row.offer));
        const answer = await pc.createAnswer();
        await pc.setLocalDescription(answer);
        await sb.from("call_signals").update({ answer: answer, status: "accepted", updated_at: new Date().toISOString() }).eq("id", activeCallId);

        const cands = Array.isArray(row.caller_candidates) ? row.caller_candidates : [];
        for (const c of cands) {
          try { await pc.addIceCandidate(new RTCIceCandidate(c)); } catch (_) {}
        }
        processedCandidatesCount = cands.length;
        subscribeCallUpdates(activeCallId, "callee");
        demarrerVerifStatutAppel();
      } catch (err) {
        console.error("[DjeliBox appels] Impossible de décrocher :", err);
        uiSetStatus(err?.message || "Accès micro/caméra refusé.");
        await cleanupCall(err?.message || "Connexion impossible");
      }
    },

    async hangUp() {
      const sb = getSb();
      const id = activeCallId;
      const dur = callSeconds;
      const callerSide = isCaller;
      const wasAccepted = callAccepted;
      const otherNow = currentCalleeId || "";
      const callKindNow = currentCallType || "vocal";
      const chatIdNow = currentChatId || "";
      const myUidNow = getMyUid();

      // Envoyer un signal instantané de fin d'appel avant de couper le canal
      const finalStatusPre = !callerSide && !wasAccepted ? "rejected" : "ended";
      if (iceBroadcastChannel) {
        try {
          iceBroadcastChannel.send({
            type: "broadcast",
            event: "hangup",
            payload: { role: callerSide ? "caller" : "callee", callId: id, status: finalStatusPre }
          }).catch(() => {});
        } catch (_) {}
      }
      // Ajouter la bulle d'appel dans la discussion normale
      try {
        if (typeof window.ajouterBulleAppelDiscussion === "function" && id) {
          window.ajouterBulleAppelDiscussion({
            callId: id,
            otherUid: otherNow,
            chatId: chatIdNow,
            callType: callKindNow,
            direction: callerSide ? "sortant" : "entrant",
            status: !wasAccepted ? (callerSide ? "missed" : "rejected") : "completed",
            durationSeconds: dur
          });
        }
      } catch (_) {}
      // Fermer immédiatement l'interface et couper les flux (ne jamais bloquer sur un réseau faible)
      cleanupCall("Appel terminé");

      if (sb && id) {
        const finalStatus = !callerSide && !wasAccepted ? "rejected" : "ended";
        Promise.race([
          (async () => {
            let row = null;
            try {
              const { data: updRows, error } = await sb
                .from("call_signals")
                .update({ status: finalStatus, duration_seconds: dur, updated_at: new Date().toISOString() })
                .eq("id", id)
                .neq("status", "rejected")
                .select("*");
              if (error) console.warn("[DjeliBox appels] Fin d’appel non synchronisée :", error.message);
              if (Array.isArray(updRows) && updRows[0]) row = updRows[0];
            } catch (_) {}
            if (!row) {
              try {
                const result = await sb.from("call_signals").select("*").eq("id", id).maybeSingle();
                if (!result.error) row = result.data;
              } catch (_) {}
            }
            const updatedRow = {
              ...(row || {}),
              id,
              caller_id: row?.caller_id || (callerSide ? myUidNow : otherNow),
              callee_id: row?.callee_id || (callerSide ? otherNow : myUidNow),
              chat_id: row?.chat_id || chatIdNow || "",
              call_type: row?.call_type || callKindNow || "vocal",
              status: row?.status === "rejected" ? "rejected" : finalStatus,
              duration_seconds: dur
            };
            if (callerSide && !wasAccepted && updatedRow.callee_id && !missedNotifSentIds.has(String(id))) {
              missedNotifSentIds.add(String(id));
              let nomAppelant = "";
              try { nomAppelant = String(window.monNom || localStorage.getItem("ivoirechat-nom") || document.getElementById("nomProfil")?.textContent || "").trim(); } catch (_) {}
              const missTitle = "Appel manqué" + (nomAppelant ? (" • " + nomAppelant) : "");
              const missBody = "Tu as manqué un appel " + (callKindNow === "video" ? "vidéo" : "vocal") + (nomAppelant ? (" de " + nomAppelant) : "") + ".";
              if (window.ivoireDataSync?.sendPushNotification) {
                window.ivoireDataSync.sendPushNotification(updatedRow.callee_id, {
                  title: missTitle,
                  body: missBody,
                  type: "appel_manque",
                  chatId: String(chatIdNow || updatedRow.chat_id || ""),
                  callId: String(id)
                }).catch(() => {});
              }
            } else if (wasAccepted) {
              const otherUid = updatedRow.caller_id === myUidNow ? updatedRow.callee_id : updatedRow.caller_id;
              if (otherUid && window.ivoireDataSync?.sendPushNotification) {
                window.ivoireDataSync.sendPushNotification(otherUid, {
                  title: "Appel terminé",
                  body: "",
                  type: "appel_termine",
                  chatId: String(chatIdNow || updatedRow.chat_id || ""),
                  callId: String(id),
                  tag: "ivoirechat-call-" + id
                }).catch(() => {});
              }
            }
            await journaliserAppelTerminal(updatedRow);
          })(),
          new Promise((res) => setTimeout(res, 6000))
        ]).catch(() => {});
      }
      return dur;
    },

    toggleMute() {
      muted = !muted;
      if (localStream) {
        localStream.getAudioTracks().forEach((t) => { t.enabled = !muted; });
      }
      return muted;
    },

    toggleCamera() {
      if (!localStream) return false;
      camOff = !camOff;
      localStream.getVideoTracks().forEach((t) => { t.enabled = !camOff; });
      return !camOff;
    }
  };

  callsApi._startRing = startRingtone;
  callsApi._stopRing = stopRingtone;
  callsApi._setButtonsState = setButtonsState;
  callsApi._uiSetTimer = uiSetTimer;

  // Resynchronisation de fin d'appel au retour d'arrière-plan (Samsung Browser / Chrome mobile)
  async function verifierStatutAppelActif() {
    const sb = getSb();
    const id = activeCallId;
    if (!sb || !id) return;
    try {
      const { data: row } = await sb.from("call_signals").select("status").eq("id", id).maybeSingle();
      if (!row) return;
      if (["ended", "rejected", "missed", "cancelled"].includes(row.status)) {
        await cleanupCall(row.status === "rejected" ? "Appel refusé" : "Appel terminé");
      }
    } catch (_) {}
  }
  function demarrerVerifStatutAppel() {
    if (callStatusPollTimer) clearInterval(callStatusPollTimer);
    callStatusPollTimer = setInterval(() => {
      if (activeCallId) verifierStatutAppelActif();
      else if (callStatusPollTimer) { clearInterval(callStatusPollTimer); callStatusPollTimer = null; }
    }, 2000);
  }
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "visible" && activeCallId) {
      verifierStatutAppelActif();
    }
  });
  window.addEventListener("focus", () => {
    if (activeCallId) verifierStatutAppelActif();
  });

  window.ivoireCalls = callsApi;
  let authListenerStarted = false;
  function initialiserEcouteAppels() {
    const authApi = window.ivoireSupabase;
    if (authListenerStarted || !authApi?.ready || typeof authApi.onAuthStateChanged !== "function") return;
    authListenerStarted = true;
    authApi.onAuthStateChanged((user) => {
      if (user?.uid) callsApi.startListeningIncoming();
      else {
        const sb = getSb();
        if (incomingListenerChannel && sb) sb.removeChannel(incomingListenerChannel);
        incomingListenerChannel = null;
        incomingListenerUid = null;
      }
    });
  }
  document.addEventListener("ivoirechat-supabase-ready", initialiserEcouteAppels);
  // Important : l'événement peut avoir été émis avant le chargement de ce fichier.
  initialiserEcouteAppels();
})();

// Les appels individuels sont journalisés une seule fois par le côté appelant,
// à partir de la ligne call_signals terminale (voir subscribeCallUpdates).

// ===== EXTENSION APPELS DE GROUPE WEBRTC (2 A 4 PARTICIPANTS VIA REALTIME BROADCAST) =====
(function extendGroupCalls() {
  const api = window.ivoireCalls;
  if (!api) return;

  let groupRoomId = null;
  let groupChannel = null;
  let groupStream = null;
  let groupPeers = new Map();
  let groupType = "video";
  let pendingInvite = null;
  let groupMute = false;
  let groupCamOff = false;
  let inviteListener = null;

  function getSb() { return window.ivoireSupabase?.supabase || null; }
  function getMyUid() { return window.ivoireSupabase?.auth?.currentUser?.uid || ""; }
  function getMyName() { return localStorage.getItem("ivoirechat-nom") || "Participant"; }
  function getIceConfig() {
    return { iceServers: window.IVOIRECHAT_CONFIG?.ICE_SERVERS || [{ urls: ["stun:stun.cloudflare.com:3478", "stun:stun.l.google.com:19302"] }] };
  }

  function showGroupGrid(show) {
    const grid = document.getElementById("grilleVideoGroupe");
    const single = document.getElementById("videoDistantAppel");
    if (grid) grid.classList.toggle("cache", !show);
    if (single) single.classList.toggle("cache", show);
  }

  function addRemoteTile(uid, name, stream) {
    const grid = document.getElementById("grilleVideoGroupe");
    if (!grid) return;
    let tile = grid.querySelector(`[data-peer-uid="${uid}"]`);
    if (!tile) {
      tile = document.createElement("div");
      tile.className = "tuile-video-groupe";
      tile.dataset.peerUid = uid;
      const vid = document.createElement("video");
      vid.autoplay = true;
      vid.playsInline = true;
      const badge = document.createElement("span");
      badge.className = "nom-tuile";
      badge.textContent = name || "Participant";
      tile.appendChild(vid);
      tile.appendChild(badge);
      grid.appendChild(tile);
    }
    const vid = tile.querySelector("video");
    if (vid && vid.srcObject !== stream) vid.srcObject = stream;
    const audioBox = document.getElementById("audioGroupeContainer");
    if (audioBox && groupType !== "video") {
      let aud = audioBox.querySelector(`[data-peer-audio="${uid}"]`);
      if (!aud) {
        aud = document.createElement("audio");
        aud.autoplay = true;
        aud.playsInline = true;
        aud.dataset.peerAudio = uid;
        audioBox.appendChild(aud);
      }
      if (aud.srcObject !== stream) aud.srcObject = stream;
      aud.play().catch(() => {});
    }
    const ph = document.querySelector("#ecranAppel .video-placeholder");
    if (ph) ph.style.display = "none";
    document.getElementById("ecranAppel")?.classList.add("video-connectee");
  }

  function removeRemoteTile(uid) {
    document.querySelector(`#grilleVideoGroupe [data-peer-uid="${uid}"]`)?.remove();
    document.querySelector(`#audioGroupeContainer [data-peer-audio="${uid}"]`)?.remove();
  }

  async function initGroupMedia(type) {
    groupStream = await navigator.mediaDevices.getUserMedia({
      audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true },
      video: type === "video" ? { width: { ideal: 480 }, height: { ideal: 360 }, frameRate: { ideal: 20 } } : false
    });
    const lv = document.getElementById("videoLocalAppel");
    if (lv && type === "video") lv.srcObject = groupStream;
    return groupStream;
  }

  function createGroupPeer(remoteUid, remoteName, shouldOffer) {
    if (groupPeers.has(remoteUid)) return groupPeers.get(remoteUid).pc;
    const pc = new RTCPeerConnection(getIceConfig());
    const rStream = new MediaStream();
    groupPeers.set(remoteUid, { pc, stream: rStream, name: remoteName });

    if (groupStream) groupStream.getTracks().forEach(t => pc.addTrack(t, groupStream));
    pc.ontrack = (ev) => {
      (ev.streams[0]?.getTracks() || [ev.track]).forEach(tr => rStream.addTrack(tr));
      addRemoteTile(remoteUid, remoteName, rStream);
      api._stopRing?.();
      const st = document.getElementById("texteAppel");
      if (st) st.textContent = `Appel de groupe (${groupPeers.size + 1} participants)`;
    };
    pc.onicecandidate = (ev) => {
      if (ev.candidate && groupChannel) {
        groupChannel.send({
          type: "broadcast",
          event: "signal",
          payload: { kind: "ice", from: getMyUid(), to: remoteUid, candidate: ev.candidate.toJSON() }
        }).catch(() => {});
      }
    };
    let grpReconnectTimer = null;
    pc.onconnectionstatechange = () => {
      if (pc.connectionState === "connected") {
        if (grpReconnectTimer) { clearTimeout(grpReconnectTimer); grpReconnectTimer = null; }
        const st = document.getElementById("texteAppel");
        if (st) st.textContent = `Appel de groupe (${groupPeers.size + 1} participants)`;
      } else if (pc.connectionState === "disconnected" || pc.connectionState === "failed") {
        try { if (typeof pc.restartIce === "function") pc.restartIce(); } catch (_) {}
        const st = document.getElementById("texteAppel");
        if (st) st.textContent = "Reconnexion d’un participant…";
        if (!grpReconnectTimer) {
          grpReconnectTimer = setTimeout(() => {
            if (pc.connectionState !== "connected") {
              removeRemoteTile(remoteUid);
              groupPeers.delete(remoteUid);
            }
          }, 15000);
        }
      } else if (pc.connectionState === "closed") {
        if (grpReconnectTimer) { clearTimeout(grpReconnectTimer); grpReconnectTimer = null; }
        removeRemoteTile(remoteUid);
        groupPeers.delete(remoteUid);
      }
    };

    if (shouldOffer) {
      pc.createOffer().then(offer => pc.setLocalDescription(offer)).then(() => {
        groupChannel?.send({
          type: "broadcast",
          event: "signal",
          payload: { kind: "offer", from: getMyUid(), fromName: getMyName(), to: remoteUid, offer: pc.localDescription }
        }).catch(() => {});
      }).catch(() => {});
    }
    return pc;
  }

  async function joinRoom(roomId, type) {
    const sb = getSb();
    const myUid = getMyUid();
    if (!sb || !myUid) return;
    groupRoomId = roomId;
    groupType = type || "video";
    groupMute = false;
    groupCamOff = false;

    await initGroupMedia(groupType);
    showGroupGrid(true);
    document.getElementById("zoneVideoAppel")?.classList.toggle("cache", groupType !== "video");
    toggleCallAction(document.getElementById("btnCameraAppel"), groupType !== "video");

    groupChannel = sb.channel("group-call-" + roomId, { config: { private: true, broadcast: { self: false } } });
    groupChannel.on("broadcast", { event: "signal" }, async ({ payload }) => {
      if (!payload || payload.from === myUid) return;
      if (payload.to && payload.to !== myUid) return;

      if (payload.kind === "join") {
        createGroupPeer(payload.from, payload.fromName, true);
      } else if (payload.kind === "offer") {
        const pc = createGroupPeer(payload.from, payload.fromName, false);
        await pc.setRemoteDescription(new RTCSessionDescription(payload.offer));
        const ans = await pc.createAnswer();
        await pc.setLocalDescription(ans);
        groupChannel.send({
          type: "broadcast",
          event: "signal",
          payload: { kind: "answer", from: myUid, fromName: getMyName(), to: payload.from, answer: pc.localDescription }
        }).catch(() => {});
      } else if (payload.kind === "answer") {
        const entry = groupPeers.get(payload.from);
        if (entry && !entry.pc.currentRemoteDescription) {
          await entry.pc.setRemoteDescription(new RTCSessionDescription(payload.answer));
        }
      } else if (payload.kind === "ice") {
        const entry = groupPeers.get(payload.from);
        if (entry && payload.candidate) {
          try { await entry.pc.addIceCandidate(new RTCIceCandidate(payload.candidate)); } catch (_) {}
        }
      } else if (payload.kind === "leave") {
        const entry = groupPeers.get(payload.from);
        if (entry) { try { entry.pc.close(); } catch (_) {} groupPeers.delete(payload.from); }
        removeRemoteTile(payload.from);
      }
    });

    await groupChannel.subscribe();
    await groupChannel.send({
      type: "broadcast",
      event: "signal",
      payload: { kind: "join", from: myUid, fromName: getMyName() }
    });
  }

  function cleanupGroupCall() {
    api._stopRing?.();
    if (groupChannel) {
      const chToClose = groupChannel;
      groupChannel = null;
      const sbGrp = getSb();
      try {
        chToClose.send({
          type: "broadcast",
          event: "signal",
          payload: { kind: "leave", from: getMyUid() }
        }).catch(() => {});
      } catch (_) {}
      setTimeout(() => { try { sbGrp?.removeChannel(chToClose); } catch (_) {} }, 1200);
    }
    groupPeers.forEach(entry => { const rec = window._djeliRecordCallData; if (typeof rec === "function") { Promise.race([rec(entry.pc, groupType), new Promise(r => setTimeout(r, 1000))]).catch(() => {}).finally(() => { try { entry.pc.close(); } catch (_) {} }); } else { try { entry.pc.close(); } catch (_) {} } });
    groupPeers.clear();
    if (groupStream) { groupStream.getTracks().forEach(t => t.stop()); groupStream = null; }
    const grid = document.getElementById("grilleVideoGroupe");
    if (grid) grid.innerHTML = "";
    const audioBox = document.getElementById("audioGroupeContainer");
    if (audioBox) audioBox.innerHTML = "";
    showGroupGrid(false);
    const ecr = document.getElementById("ecranAppel");
    if (ecr) {
      ecr.classList.add("cache");
      ecr.classList.remove("appel-video-actif", "video-connectee");
    }
    document.getElementById("videoLocalAppel")?.classList.remove("camera-coupee");
    api._setButtonsState?.("idle");
    try { if (typeof window.actualiserEtatCommandesAppel === "function") window.actualiserEtatCommandesAppel(); } catch (_) {}
    groupRoomId = null;
    pendingInvite = null;
  }

  api.startGroupCall = async function (memberUids, label, type = "video") {
    const sb = getSb();
    const myUid = getMyUid();
    if (!sb || !myUid) throw new Error("Connecte-toi pour passer un appel de groupe.");
    if (!navigator.mediaDevices?.getUserMedia || !window.isSecureContext) {
      throw new Error("Les appels nécessitent une connexion HTTPS et l’accès au micro.");
    }
    const targets = [...new Set((memberUids || []).filter(u => u && u !== myUid))].slice(0, 3);
    if (!targets.length) throw new Error("Sélectionne au moins un contact.");
    const roomId = "grp-" + Date.now().toString(36) + "-" + Math.random().toString(36).slice(2, 6);

    const ecr = document.getElementById("ecranAppel");
    if (ecr) {
      ecr.classList.remove("cache", "video-connectee");
      ecr.classList.toggle("appel-video-actif", type === "video");
    }
    document.getElementById("nomAppel").textContent = label || `Groupe (${targets.length + 1})`;
    const st = document.getElementById("texteAppel");
    if (st) st.textContent = "Appel de groupe en cours…";
    api._setButtonsState?.("outgoing");
    api._startRing?.("outgoing");
    const dur = document.getElementById("dureeAppel");
    if (dur) dur.textContent = "00:00";

    await joinRoom(roomId, type);

    for (const uid of targets) {
      const ch = sb.channel("group-invite-" + uid, { config: { private: true } });
      await ch.subscribe();
      await ch.send({
        type: "broadcast",
        event: "invite",
        payload: { roomId, hostUid: myUid, hostName: getMyName(), callType: type, label: label || "Appel de groupe" }
      }).catch(() => {});
      setTimeout(() => { try { sb.removeChannel(ch); } catch (_) {} }, 1500);
    }
  };

  function listenGroupInvites() {
    const sb = getSb();
    const myUid = getMyUid();
    if (!sb || !myUid) return;
    if (inviteListener) try { sb.removeChannel(inviteListener); } catch (_) {}
    inviteListener = sb.channel("group-invite-" + myUid, { config: { private: true } })
      .on("broadcast", { event: "invite" }, ({ payload }) => {
        if (!payload || !payload.roomId || groupRoomId) return;
        pendingInvite = payload;
        const ecr = document.getElementById("ecranAppel");
        if (ecr) {
          ecr.classList.remove("cache", "video-connectee");
          ecr.classList.toggle("appel-video-actif", payload.callType === "video");
        }
        document.getElementById("nomAppel").textContent = `${payload.hostName || "Contact"} (Groupe)`;
        const avGrp = document.getElementById("avatarAppel");
        if (avGrp && typeof window.appliquerAvatar === "function") {
          window.appliquerAvatar(avGrp, payload.hostPhoto || "", payload.hostName || "Groupe", typeof window.couleurPour === "function" ? window.couleurPour(payload.hostName || "Groupe") : "#ff7a00");
        }
        const st = document.getElementById("texteAppel");
        if (st) st.textContent = payload.callType === "video" ? "Appel vidéo de groupe entrant…" : "Appel vocal de groupe entrant…";
        api._setButtonsState?.("incoming");
        api._startRing?.("incoming", payload.hostName || "Groupe");
        toggleCallAction(document.getElementById("btnCameraAppel"), payload.callType !== "video");
        document.getElementById("zoneVideoAppel")?.classList.toggle("cache", payload.callType !== "video");
      })
      .subscribe();
  }

  const origAccept = api.acceptIncomingCall.bind(api);
  api.acceptIncomingCall = async function () {
    if (pendingInvite) {
      const inv = pendingInvite;
      pendingInvite = null;
      api._stopRing?.();
      api._setButtonsState?.("connected");
      const st = document.getElementById("texteAppel");
      if (st) st.textContent = "Connexion au groupe…";
      await joinRoom(inv.roomId, inv.callType || "video");
      return;
    }
    return origAccept();
  };

  const origHang = api.hangUp.bind(api);
  api.hangUp = async function () {
    if (groupRoomId || pendingInvite) {
      cleanupGroupCall();
      document.getElementById("ecranAppel")?.classList.add("cache");
      return 0;
    }
    return origHang();
  };

  const origMute = api.toggleMute.bind(api);
  api.toggleMute = function () {
    if (groupStream) {
      groupMute = !groupMute;
      groupStream.getAudioTracks().forEach(t => { t.enabled = !groupMute; });
      return groupMute;
    }
    return origMute();
  };

  const origCam = api.toggleCamera.bind(api);
  api.toggleCamera = function () {
    if (groupStream) {
      groupCamOff = !groupCamOff;
      groupStream.getVideoTracks().forEach(t => { t.enabled = !groupCamOff; });
      return !groupCamOff;
    }
    return origCam();
  };

  let groupAuthListenerStarted = false;
  function initialiserEcouteInvitationsGroupe() {
    const authApi = window.ivoireSupabase;
    if (groupAuthListenerStarted || !authApi?.ready || typeof authApi.onAuthStateChanged !== "function") return;
    groupAuthListenerStarted = true;
    authApi.onAuthStateChanged((user) => {
      if (user?.uid) listenGroupInvites();
      else if (inviteListener) {
        try { getSb()?.removeChannel(inviteListener); } catch (_) {}
        inviteListener = null;
      }
    });
  }
  document.addEventListener("ivoirechat-supabase-ready", initialiserEcouteInvitationsGroupe);
  initialiserEcouteInvitationsGroupe();
})();
