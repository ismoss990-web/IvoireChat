// Pays de livraison, signalement vendeur, preuves photo litige et rappel PIN
(function () {
  const PAYS = { CI: "Côte d’Ivoire", SN: "Sénégal", ML: "Mali", BF: "Burkina Faso", NE: "Niger", BJ: "Bénin", TG: "Togo", GW: "Guinée-Bissau", GN: "Guinée", CM: "Cameroun", CD: "RD Congo", INTL: "Autres pays" };
  const sb = () => window.ivoireSupabase && window.ivoireSupabase.supabase;
  const uid = () => window.ivoireSupabase?.currentUser?.id;
  const dire = (m) => (typeof afficherToast === "function" ? afficherToast(m) : (typeof afficherToastDjeli === "function" ? afficherToastDjeli(m) : alert(m)));

  async function enregistrer(patch) {
    if (!sb() || !uid()) return;
    const { error } = await sb().from("profiles").update(patch).eq("id", uid());
    if (error) dire(error.message);
  }

  async function remplir() {
    const dest = document.getElementById("panierPaysLivraison");
    const zones = document.getElementById("boutiquePaysLivraison");
    if (!sb() || !uid() || !dest || !zones) return;
    const { data } = await sb().from("profiles").select("country,delivery_country,shop_delivery_countries").eq("id", uid()).maybeSingle();
    if (!data) return;
    dest.value = data.delivery_country || data.country || "";
    const selected = data.shop_delivery_countries || [];
    for (const o of zones.options) o.selected = selected.includes(o.value);
    const wrap = document.getElementById("boutiquePaysLivraisonChecks");
    if (wrap) {
      wrap.querySelectorAll('input[type="checkbox"]').forEach(cb => { cb.checked = selected.includes(cb.value); });
    }
  }

  function compresserImageEnDataUrl(file, maxSide = 960, quality = 0.72) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onerror = () => reject(new Error("Lecture de l’image impossible."));
      reader.onload = () => {
        const img = new Image();
        img.onerror = () => reject(new Error("Format d’image non reconnu."));
        img.onload = () => {
          let w = img.naturalWidth || img.width;
          let h = img.naturalHeight || img.height;
          if (w > maxSide || h > maxSide) {
            if (w >= h) { h = Math.round((h * maxSide) / w); w = maxSide; }
            else { w = Math.round((w * maxSide) / h); h = maxSide; }
          }
          const canvas = document.createElement("canvas");
          canvas.width = w;
          canvas.height = h;
          const ctx = canvas.getContext("2d");
          ctx.drawImage(img, 0, 0, w, h);
          const dataUrl = canvas.toDataURL("image/jpeg", quality);
          if (dataUrl.length > 580000) {
            reject(new Error("Image trop lourde après compression. Choisis une photo plus simple."));
            return;
          }
          resolve(dataUrl);
        };
        img.src = reader.result;
      };
      reader.readAsDataURL(file);
    });
  }

  window.joindrePreuveLitige = async function (orderId, role) {
    if (!orderId) { dire("Commande introuvable."); return; }
    if (!sb()) { dire("Connexion serveur indisponible."); return; }
    let currentUid = uid();
    if (!currentUid) {
      try {
        const { data } = await sb().auth.getUser();
        currentUid = data?.user?.id || "";
      } catch (_) {}
    }
    if (!currentUid) { dire("Connecte-toi pour envoyer une preuve photo."); return; }
    const safeRole = role === "seller" ? "seller" : "buyer";
    const input = document.createElement("input");
    input.type = "file";
    input.accept = "image/*";
    input.style.cssText = "position:fixed;left:-9999px;top:-9999px;opacity:0";
    document.body.appendChild(input);
    const cleanup = () => { try { input.remove(); } catch (_) {} };
    input.addEventListener("cancel", cleanup);
    input.onchange = async () => {
      const file = input.files && input.files[0];
      if (!file) return;
      try {
        const note = String(prompt("Courte note (ex. : photo du colis, reçu livreur) :", "") || "").trim().slice(0, 300);
        const photoUrl = await compresserImageEnDataUrl(file);
        const sync = window.ivoireDataSync;
        if (sync && sync.addDisputeEvidence) {
          await sync.addDisputeEvidence(orderId, safeRole, photoUrl, note);
        } else {
          const { error } = await sb().from("shop_dispute_evidence").insert({
            order_id: orderId,
            uploader_id: currentUid,
            uploader_role: safeRole,
            note,
            photo_url: photoUrl,
          });
          if (error) throw error;
        }
        dire("Preuve photo envoyée à l’administrateur.");
      } catch (e) {
        dire(e?.message || "Erreur lors de l’envoi de la preuve.");
      } finally {
        cleanup();
      }
    };
    input.click();
  };

  window.verifierRappelPinCommandes = async function () {
    try {
      if (!sb() || !uid()) return;
      if (document.getElementById("djeliRappelPinBanner")) return;
      const limitIso = new Date(Date.now() - 3 * 24 * 3600 * 1000).toISOString();
      const { data, error } = await sb()
        .from("shop_orders")
        .select("id,tx_ref,created_at,escrow_status")
        .eq("buyer_id", uid())
        .eq("escrow_status", "held")
        .lt("created_at", limitIso)
        .order("created_at", { ascending: true })
        .limit(5);
      if (error || !data || !data.length) return;
      const oldest = data[0];
      const days = Math.max(3, Math.floor((Date.now() - new Date(oldest.created_at).getTime()) / (24 * 3600 * 1000)));
      const banner = document.createElement("div");
      banner.id = "djeliRappelPinBanner";
      banner.style.cssText = "position:fixed;left:12px;right:12px;bottom:76px;z-index:9990;background:#1e293b;color:#f8fafc;border:1px solid rgba(250,204,21,.45);border-radius:12px;padding:11px 13px;box-shadow:0 8px 24px rgba(0,0,0,.35);display:flex;align-items:center;gap:10px;font-size:12.5px;line-height:1.35";
      banner.innerHTML =
        '<div style="flex:1"><b style="color:#fde047">Rappel code PIN :</b> ' +
        data.length + ' commande(s) attendent ta validation depuis ' + days +
        ' jour(s). Donne ton PIN au vendeur <b>seulement après avoir reçu et vérifié le colis</b>.</div>' +
        '<button type="button" style="background:rgba(255,255,255,.12);color:#fff;border:0;border-radius:8px;padding:6px 10px;font-weight:700;cursor:pointer" aria-label="Fermer">OK</button>';
      banner.querySelector("button").onclick = () => banner.remove();
      document.body.appendChild(banner);
    } catch (_) {}
  };

  document.addEventListener("DOMContentLoaded", () => {
    const dest = document.getElementById("panierPaysLivraison");
    const zones = document.getElementById("boutiquePaysLivraison");
    const options = Object.entries(PAYS).map(([c, n]) => `<option value="${c}">${n}</option>`).join("");
    if (dest) { dest.innerHTML = '<option value="">Choisir…</option>' + options; dest.onchange = () => enregistrer({ delivery_country: dest.value }); }
    if (zones) {
      zones.innerHTML = options;
      zones.onchange = () => enregistrer({ shop_delivery_countries: [...zones.selectedOptions].map((o) => o.value) });
      let wrap = document.getElementById("boutiquePaysLivraisonChecks");
      if (!wrap) {
        wrap = document.createElement("div");
        wrap.id = "boutiquePaysLivraisonChecks";
        wrap.style.cssText = "display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:6px;margin-top:6px";
        zones.parentNode.insertBefore(wrap, zones.nextSibling);
        zones.style.display = "none";
      }
      wrap.innerHTML = Object.entries(PAYS).map(([c, n]) =>
        `<label style="display:flex;align-items:center;gap:6px;padding:7px 8px;border:1px solid rgba(148,163,184,.35);border-radius:10px;font-size:12.5px;cursor:pointer"><input type="checkbox" value="${c}" style="width:16px;height:16px;flex:0 0 16px;margin:0"/><span>${n}</span></label>`
      ).join("");
      wrap.onchange = () => {
        const vals = [...wrap.querySelectorAll('input[type="checkbox"]:checked')].map(cb => cb.value);
        for (const o of zones.options) o.selected = vals.includes(o.value);
        enregistrer({ shop_delivery_countries: vals });
      };
    }
    // recharge les valeurs quand on ouvre ces champs
    [dest, zones].forEach((el) => el && el.addEventListener("focus", remplir, { once: true }));
    setTimeout(remplir, 4000);
    setTimeout(() => { window.verifierRappelPinCommandes(); }, 6500);
  });

  window.signalerProblemeVendeur = async function (orderId) {
    const motif = prompt("Décris le problème (ex. : colis remis, mais le client refuse de donner son PIN) :");
    if (!motif || !sb()) return;
    const { error } = await sb().rpc("seller_report_problem", { p_order_id: orderId, p_reason: motif });
    dire(error ? error.message : "Signalement envoyé à l’administrateur.");
    if (!error && typeof chargerCommandesRecuesPro === "function") chargerCommandesRecuesPro();
  };
})();
