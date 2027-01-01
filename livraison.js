// Pays de livraison et signalement vendeur
(function () {
  const PAYS = { CI: "Côte d’Ivoire", SN: "Sénégal", ML: "Mali", BF: "Burkina Faso", NE: "Niger", BJ: "Bénin", TG: "Togo", GW: "Guinée-Bissau", GN: "Guinée", CM: "Cameroun", CD: "RD Congo", INTL: "Autres pays" };
  const sb = () => window.ivoireSupabase && window.ivoireSupabase.supabase;
  const uid = () => window.ivoireSupabase?.currentUser?.id;
  const dire = (m) => (typeof afficherToast === "function" ? afficherToast(m) : alert(m));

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
    for (const o of zones.options) o.selected = (data.shop_delivery_countries || []).includes(o.value);
  }

  document.addEventListener("DOMContentLoaded", () => {
    const dest = document.getElementById("panierPaysLivraison");
    const zones = document.getElementById("boutiquePaysLivraison");
    const options = Object.entries(PAYS).map(([c, n]) => `<option value="${c}">${n}</option>`).join("");
    if (dest) { dest.innerHTML = '<option value="">Choisir…</option>' + options; dest.onchange = () => enregistrer({ delivery_country: dest.value }); }
    if (zones) { zones.innerHTML = options; zones.onchange = () => enregistrer({ shop_delivery_countries: [...zones.selectedOptions].map((o) => o.value) }); }
    // recharge les valeurs quand on ouvre ces champs
    [dest, zones].forEach((el) => el && el.addEventListener("focus", remplir, { once: true }));
    setTimeout(remplir, 4000);
  });

  window.signalerProblemeVendeur = async function (orderId) {
    const motif = prompt("Décris le problème (ex. : colis remis, mais le client refuse de donner son PIN) :");
    if (!motif || !sb()) return;
    const { error } = await sb().rpc("seller_report_problem", { p_order_id: orderId, p_reason: motif });
    dire(error ? error.message : "Signalement envoyé à l’administrateur.");
    if (!error && typeof chargerCommandesRecuesPro === "function") chargerCommandesRecuesPro();
  };
})();
