// ===== APPELS AUDIO / VIDÉO WEBRTC VIA SIGNALISATION SUPABASE =====
(function () {
  let pc = null;
  let localStream = null;
  let remoteStream = null;
  let activeCallId = null;
  let activeCallChannel = null;
  let incomingListenerChannel = null;
  let isCaller = false;
  let currentCalleeId = null;
  let currentCallType = "vocal";
  let timerInterval = null;
  let callSeconds = 0;
  let callAccepted = false;
  let muted = false;
  let camOff = false;
  let processedCandidatesCount = 0;

  function getSb() {
    return window.ivoireSupabase?.supabase || null;
  }

  function getMyUid() {
    return window.ivoireSupabase?.auth?.currentUser?.uid || "";
  }

  function getIceConfig() {
    const servers = window.IVOIRECHAT_CONFIG?.ICE_SERVERS || [
      { urls: ["stun:stun.cloudflare.com:3478", "stun:stun.l.google.com:19302"] }
    ];
    return { iceServers: servers };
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

  function setButtonsState(state) {
    const acc = document.getElementById("btnAccepterAppel");
    const mic = document.getElementById("btnMicroAppel");
    const hp = document.getElementById("btnHautParleur");
    const cam = document.getElementById("btnCameraAppel");
    if (acc) acc.disabled = state !== "incoming";
    if (mic) mic.disabled = state === "idle";
    if (hp) hp.disabled = state === "idle";
    if (cam) cam.disabled = state === "idle";
  }

  async function initMedia(type) {
    const constraints = {
      audio: true,
      video: type === "video"
        ? { width: { ideal: 640, max: 640 }, height: { ideal: 480, max: 480 }, frameRate: { ideal: 24, max: 24 } }
        : false
    };
    localStream = await navigator.mediaDevices.getUserMedia(constraints);
    const localVideo = document.getElementById("videoLocalAppel");
    if (localVideo && type === "video") {
      localVideo.srcObject = localStream;
    }
    return localStream;
  }

  function createPeerConnection(callId, role) {
    pc = new RTCPeerConnection(getIceConfig());
    remoteStream = new MediaStream();

    const remoteVideo = document.getElementById("videoDistantAppel");
    if (remoteVideo) remoteVideo.srcObject = remoteStream;

    if (localStream) {
      localStream.getTracks().forEach((t) => pc.addTrack(t, localStream));
    }

    pc.ontrack = (event) => {
      event.streams[0]?.getTracks().forEach((track) => remoteStream.addTrack(track));
      const placeholder = document.querySelector("#ecranAppel .video-placeholder");
      if (placeholder) placeholder.style.display = "none";
    };

    pc.onicecandidate = async (event) => {
      if (!event.candidate || !callId) return;
      const sb = getSb();
      if (!sb) return;
      const col = role === "caller" ? "caller_candidates" : "callee_candidates";
      const { data } = await sb.from("call_signals").select(col).eq("id", callId).maybeSingle();
      const arr = Array.isArray(data?.[col]) ? data[col] : [];
      arr.push(event.candidate.toJSON());
      await sb.from("call_signals").update({ [col]: arr, updated_at: new Date().toISOString() }).eq("id", callId);
    };

    pc.onconnectionstatechange = () => {
      if (!pc) return;
      if (pc.connectionState === "connected") {
        uiSetStatus("En communication");
        if (!callAccepted) {
          callAccepted = true;
          clearInterval(timerInterval);
          timerInterval = setInterval(() => {
            callSeconds++;
            uiSetTimer(callSeconds);
          }, 1000);
        }
      } else if (["disconnected", "failed", "closed"].includes(pc.connectionState)) {
        cleanupCall("Appel terminé");
      }
    };

    return pc;
  }

  function subscribeCallUpdates(callId, role) {
    const sb = getSb();
    if (!sb) return;
    if (activeCallChannel) sb.removeChannel(activeCallChannel);
    processedCandidatesCount = 0;

    activeCallChannel = sb
      .channel("call-" + callId)
      .on("postgres_changes", { event: "UPDATE", schema: "public", table: "call_signals", filter: `id=eq.${callId}` }, async (payload) => {
        const row = payload.new;
        if (!row) return;
        if (row.status === "ended" || row.status === "rejected") {
          cleanupCall(row.status === "rejected" ? "Appel refusé" : "Appel terminé");
          return;
        }
        if (role === "caller" && row.answer && pc && !pc.currentRemoteDescription) {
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

  async function cleanupCall(reason = "") {
    clearInterval(timerInterval);
    timerInterval = null;
    const sb = getSb();
    if (activeCallChannel && sb) {
      sb.removeChannel(activeCallChannel);
      activeCallChannel = null;
    }
    if (pc) {
      pc.close();
      pc = null;
    }
    if (localStream) {
      localStream.getTracks().forEach((t) => t.stop());
      localStream = null;
    }
    remoteStream = null;
    activeCallId = null;
    callAccepted = false;
    muted = false;
    camOff = false;
    setButtonsState("idle");
    if (reason) uiSetStatus(reason);
    document.getElementById("ecranAppel")?.classList.add("cache");
    const placeholder = document.querySelector("#ecranAppel .video-placeholder");
    if (placeholder) placeholder.style.display = "block";
  }

  const callsApi = {
    get enabled() {
      return !!getSb() && !!getMyUid();
    },

    startListeningIncoming() {
      const sb = getSb();
      const myUid = getMyUid();
      if (!sb || !myUid) return;
      if (incomingListenerChannel) sb.removeChannel(incomingListenerChannel);
      incomingListenerChannel = sb
        .channel("incoming-calls-" + myUid)
        .on("postgres_changes", { event: "INSERT", schema: "public", table: "call_signals", filter: `callee_id=eq.${myUid}` }, async (payload) => {
          const row = payload.new;
          if (!row || row.status !== "ringing" || activeCallId) return;
          activeCallId = row.id;
          isCaller = false;
          currentCallType = row.call_type || "vocal";

          let callerName = "Contact";
          try {
            const profiles = await window.ivoireDataSync.getPublicProfiles([row.caller_id]);
            if (profiles[0]) callerName = profiles[0].displayName;
          } catch (_) {}

          document.getElementById("ecranAppel")?.classList.remove("cache");
          document.getElementById("nomAppel").textContent = callerName;
          uiSetStatus(currentCallType === "video" ? "Appel vidéo entrant…" : "Appel vocal entrant…");
          uiSetTimer(0);
          document.getElementById("btnCameraAppel")?.classList.toggle("cache", currentCallType !== "video");
          document.getElementById("zoneVideoAppel")?.classList.toggle("cache", currentCallType !== "video");
          setButtonsState("incoming");
        })
        .subscribe();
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
      currentCallType = type;
      callSeconds = 0;
      callAccepted = false;

      document.getElementById("ecranAppel")?.classList.remove("cache");
      document.getElementById("nomAppel").textContent = calleeName || "Contact";
      uiSetStatus("Appel en cours…");
      uiSetTimer(0);
      document.getElementById("btnCameraAppel")?.classList.toggle("cache", type !== "video");
      document.getElementById("zoneVideoAppel")?.classList.toggle("cache", type !== "video");
      setButtonsState("outgoing");

      await initMedia(type);
      const { data: row, error } = await sb
        .from("call_signals")
        .insert({
          chat_id: chatId || null,
          caller_id: myUid,
          callee_id: calleeUid,
          call_type: type,
          status: "ringing"
        })
        .select()
        .single();
      if (error) {
        await cleanupCall();
        throw error;
      }

      activeCallId = row.id;
      createPeerConnection(activeCallId, "caller");
      const offer = await pc.createOffer();
      await pc.setLocalDescription(offer);
      await sb.from("call_signals").update({ offer: offer }).eq("id", activeCallId);
      subscribeCallUpdates(activeCallId, "caller");
    },

    async acceptIncomingCall() {
      const sb = getSb();
      if (!sb || !activeCallId) return;
      const { data: row } = await sb.from("call_signals").select("*").eq("id", activeCallId).single();
      if (!row || !row.offer) return;

      callSeconds = 0;
      setButtonsState("connected");
      uiSetStatus("Connexion en cours…");
      await initMedia(currentCallType);
      createPeerConnection(activeCallId, "callee");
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
    },

    async hangUp() {
      const sb = getSb();
      const id = activeCallId;
      const dur = callSeconds;
      const status = !isCaller && !callAccepted ? "rejected" : "ended";
      if (sb && id) {
        await sb.from("call_signals").update({ status, duration_seconds: dur, updated_at: new Date().toISOString() }).eq("id", id);
      }
      await cleanupCall();
      return dur;
    },

    toggleMute() {
      if (!localStream) return false;
      muted = !muted;
      localStream.getAudioTracks().forEach((t) => { t.enabled = !muted; });
      return muted;
    },

    toggleCamera() {
      if (!localStream) return false;
      camOff = !camOff;
      localStream.getVideoTracks().forEach((t) => { t.enabled = !camOff; });
      return !camOff;
    }
  };

  window.ivoireCalls = callsApi;
  document.addEventListener("ivoirechat-supabase-ready", () => {
    window.ivoireSupabase?.onAuthStateChanged?.((user) => {
      if (user) callsApi.startListeningIncoming();
    });
  });
})();

// Journalisation automatique des appels dans Supabase call_logs
(function hookCallLogs() {
  const origRaccrocher = window.raccrocher;
  let lastLoggedCallId = "";
  function enregistrerJournalAppel(status) {
    try {
      const uid = typeof window.uidCompteActif === "function" ? window.uidCompteActif() : "";
      const sync = window.ivoireDataSync;
      const c = typeof window.mesChats !== "undefined" && typeof window.discussionActive !== "undefined" ? window.mesChats[window.discussionActive] : null;
      const other = c?.uid || "";
      if (!uid || !other || !sync?.logCall) return;
      const key = uid + ":" + other + ":" + Math.floor(Date.now() / 5000);
      if (key === lastLoggedCallId) return;
      lastLoggedCallId = key;
      const dureeEl = document.getElementById("dureeAppel");
      const txt = dureeEl?.textContent || "00:00";
      const parts = txt.split(":").map(Number);
      const secs = parts.length === 2 && !parts.some(isNaN) ? parts[0] * 60 + parts[1] : 0;
      const isVideo = document.getElementById("ecranAppel")?.classList.contains("appel-video-actif");
      sync.logCall({ callerId: uid, calleeId: other, chatId: c?.id || "", callType: isVideo ? "video" : "audio", status, durationSeconds: secs }).then(() => {
        if (typeof window.chargerHistoriqueAppelsCloud === "function") window.chargerHistoriqueAppelsCloud();
      }).catch(() => {});
    } catch (_) {}
  }
  if (typeof origRaccrocher === "function") {
    window.raccrocher = function () {
      const etat = (document.getElementById("etatAppel")?.textContent || "").toLowerCase();
      const status = etat.includes("cours") || etat.includes("connect") ? "completed" : "cancelled";
      enregistrerJournalAppel(status);
      return origRaccrocher.apply(this, arguments);
    };
  }
  const origRefuser = window.refuserAppel;
  if (typeof origRefuser === "function") {
    window.refuserAppel = function () {
      enregistrerJournalAppel("rejected");
      return origRefuser.apply(this, arguments);
    };
  }
})();
