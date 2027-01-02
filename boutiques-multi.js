// Multi-boutiques : liste avec logos, tableau de bord, paramètres et solde par boutique
(function () {
  const $ = (id) => document.getElementById(id);
  const sb = () => window.ivoireSupabase && window.ivoireSupabase.supabase;
  const moi = () => (typeof uidCompteActif === 'function' ? uidCompteActif() : '');
  const h = (t) => String(t ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const dire = (m) => (typeof afficherToast === 'function' ? afficherToast(m) : alert(m));
  const fcfa = (n) => Number(n || 0).toLocaleString('fr-FR') + ' FCFA';
  const PAYS = { CI: 'Côte d’Ivoire', SN: 'Sénégal', ML: 'Mali', BF: 'Burkina Faso', NE: 'Niger', BJ: 'Bénin', TG: 'Togo', GW: 'Guinée-Bissau', GN: 'Guinée', CM: 'Cameroun', CD: 'RD Congo', INTL: 'Autres pays' };
  let boutiques = [];
  window.djeliShopActif = null;
  window.djeliVitrine = null; // { owner, shop }

  // Filtre produits/commandes selon la boutique affichée
  window.djeliFiltrerBoutique = function (liste, owner) {
    const vit = $('popupBoutiquePro'), sec = $('reglage-boutique');
    if (vit && !vit.classList.contains('cache') && window.djeliVitrine?.owner === owner) {
      return liste.filter((x) => (x.shopId || null) === window.djeliVitrine.shop);
    }
    if (owner === moi() && sec && !sec.classList.contains('cache') && !sec.classList.contains('vue-liste')) {
      const id = window.djeliShopActif?.id || null;
      return liste.filter((x) => (x.shopId || null) === id);
    }
    return liste;
  };

  async function poches() {
    const { data, error } = await sb().rpc('djeli_pockets');
    if (error) throw error;
    // Devise de chaque poche : celle de la boutique, ou celle du compte pour un canal
    const liste = data || [];
    const { data: shops } = await sb().from('shops').select('id,currency').eq('owner_id', moi());
    const { data: canaux } = await sb().from('channels').select('id,vip_currency').eq('owner_id', moi());
    const taux = {};
    for (const p of liste) {
      p.devise = p.kind === 'shop' ? ((shops || []).find((s) => s.id === p.id)?.currency || 'XOF') : ((canaux || []).find((c) => c.id === p.id)?.vip_currency || 'XOF');
      taux[p.devise] ??= await tauxDe(p.devise);
      p.taux = taux[p.devise];
    }
    return liste;
  }

  // Boutique hors UEMOA : montant dans sa devise, FCFA indicatif dessous
  const enDevise = (n, devise, taux) => (Number(n || 0) / taux).toLocaleString('fr-FR', { maximumFractionDigits: devise === 'USD' ? 2 : 0 }) + ' ' + devise;
  function montantAvecDevise(n, p) {
    if (p.devise === 'XOF' || !p.taux) return fcfa(n);
    return `${h(enDevise(n, p.devise, p.taux))}<br><small>≈ ${fcfa(n)}</small>`;
  }
  window.djeliMontantBoutique = (n) => {
    const s = window.djeliShopActif;
    if (!s) return null;
    return s.currency === 'XOF' || !s.rate ? fcfa(n) : enDevise(n, s.currency, s.rate) + ' (≈ ' + fcfa(n) + ')';
  };

  // Bloc solde + formulaire de retrait d'une boutique ou d'un canal
  function blocPoche(p) {
    const el = document.createElement('details');
    el.style.cssText = 'padding:8px 0;border-top:1px solid rgba(128,128,128,.25)';
    const boutique = p.kind === 'shop';
    el.innerHTML = `<summary><b>${h(p.name)}</b></summary>
      <p>${boutique ? `Ventes : <b>${montantAvecDevise(p.ventes, p)}</b><br>En séquestre : ${montantAvecDevise(p.sequestre, p)}<br>` : ''}${boutique ? '' : `Cadeaux et VIP : <b>${montantAvecDevise(p.cadeaux, p)}</b>`}</p>
      <select data-f="part">${boutique ? '<option value="ventes">Retirer les ventes</option>' : '<option value="cadeaux">Retirer les gains</option>'}</select>
      <input data-f="montant" type="number" step="any" min="0" placeholder="Montant en ${p.devise === 'XOF' || !p.taux ? 'FCFA' : h(p.devise)}">
      <select data-f="methode"><option value="orange_money">Orange Money</option><option value="mtn_momo">MTN MoMo</option><option value="wave">Wave</option><option value="moov_money">Moov Money</option><option value="bank_transfer">Virement</option></select>
      <input data-f="compte" placeholder="Numéro avec indicatif (ex : +224…) ou compte">
      <button type="button" class="btn-gradient">Demander le retrait</button>`;
    const v = (f) => el.querySelector(`[data-f="${f}"]`).value.trim();
    const btn = el.querySelector('button');
    btn.onclick = async () => {
      const local = p.devise !== 'XOF' && p.taux;
      const saisi = Number(v('montant').replace(',', '.'));
      let montant = Math.round(local ? saisi * p.taux : saisi);
      // Retirer tout le solde affiché ne doit pas échouer à cause de l'arrondi
      const dispo = Number((v('part') === 'ventes' ? p.ventes : p.cadeaux) || 0);
      if (local && montant > dispo && montant - dispo <= Math.ceil(p.taux / (p.devise === 'USD' ? 100 : 1))) montant = dispo;
      const texte = local ? enDevise(montant, p.devise, p.taux) + ' (≈ ' + fcfa(montant) + ')' : fcfa(montant);
      if (!montant || !confirm('Retirer ' + texte + ' de « ' + p.name + ' » ?')) return;
      btn.disabled = true;
      const { error } = await sb().rpc('request_pocket_payout', { p_kind: p.kind, p_id: p.id, p_part: v('part'), p_amount: montant, p_method: v('methode'), p_account: v('compte') });
      btn.disabled = false;
      if (error) return dire(error.message);
      dire('Demande de retrait envoyée');
      el.remove();
      rafraichirPoches();
    };
    return el;
  }

  async function afficherPoches(idBloc, sectionOuAncre, titre, filtre) {
    if (!sectionOuAncre || !sb()) return;
    let bloc = $(idBloc);
    if (!bloc) {
      bloc = document.createElement('div');
      bloc.id = idBloc;
      bloc.className = 'reglage-carte reglage-carte-pad';
      sectionOuAncre.appendChild(bloc);
    }
    try {
      const liste = (await poches()).filter(filtre);
      bloc.innerHTML = titre ? `<b>${h(titre)}</b>` : '';
      liste.forEach((p) => bloc.appendChild(blocPoche(p)));
      if (!liste.length) bloc.insertAdjacentHTML('beforeend', '<p>Rien pour le moment.</p>');
    } catch (e) { bloc.textContent = 'Soldes indisponibles : exécute le script SQL.'; }
  }

  function rafraichirPoches() {
    // Portefeuille personnel strictement séparé : on retire les poches boutique/canal de #reglage-wallet
    $('pochesBoutiques')?.remove();
    $('pochesCanaux')?.remove();
    const c = $('reglage-canaux');
    if (c && !c.classList.contains('cache')) afficherPoches('gainsParCanal', c, 'Gains par canal', (p) => p.kind === 'channel');
    if (window.djeliShopActif) afficherCarte();
  }

  async function tauxDe(devise) {
    if (devise === 'XOF') return 1;
    const { data } = await sb().from('exchange_rates').select('rate_to_xof').eq('currency_code', devise).maybeSingle();
    return Number(data?.rate_to_xof) || 0;
  }

  // Prix saisi dans la devise de la boutique, enregistré en FCFA
  window.djeliPrixSaisi = function (val) {
    const s = window.djeliShopActif;
    if (!s || s.currency === 'XOF' || !s.rate) return parserPrixSaisi(val);
    const n = Number(String(val || '').replace(/[\s\u00A0]/g, '').replace(',', '.'));
    return Number.isFinite(n) && n > 0 ? Math.round(n * s.rate) : 0;
  };

  window.chargerMesBoutiquesMulti = async function () {
    const box = $('listeMesBoutiquesMulti');
    if (!box || !moi() || !window.ivoireDataSync?.listMyShops) return;
    try {
      boutiques = await window.ivoireDataSync.listMyShops(moi());
    } catch (e) { box.textContent = 'Erreur : ' + e.message; return; }
    window.mesBoutiquesMultiCache = boutiques;
    box.innerHTML = boutiques.length ? boutiques.map((s) => {
      const logo = s.avatar_url
        ? `<img src="${h(s.avatar_url)}" alt="" style="width:52px;height:52px;border-radius:14px;object-fit:cover">`
        : `<span style="width:52px;height:52px;border-radius:14px;background:#B84A00;color:#fff;display:flex;align-items:center;justify-content:center;font-weight:700">${h((s.name || 'B').slice(0, 2).toUpperCase())}</span>`;
      return `<button type="button" data-shop="${h(s.id)}" class="btn-blanc" style="display:flex;gap:12px;align-items:center;width:100%;text-align:left;margin-bottom:8px">${logo}<span style="flex:1"><b>${h(s.name)}</b><br><small>${h(PAYS[s.country] || s.country)} · ${h(s.currency)} 🔒${s.is_active ? '' : ' · En pause'}</small></span><span>›</span></button>`;
    }).join('') : '<small class="reglage-sous-texte">Aucune boutique. Clique sur <b>+ Créer une boutique</b>.</small>';
    box.querySelectorAll('[data-shop]').forEach((b) => { b.onclick = () => ouvrir(b.dataset.shop); });
  };

  function rafraichirDonnees() {
    if (typeof chargerMesProduitsPro === 'function') chargerMesProduitsPro();
    if (typeof chargerRubriqueBoutiquePro === 'function') chargerRubriqueBoutiquePro();
    if (typeof chargerCommandesRecuesPro === 'function') chargerCommandesRecuesPro();
  }

  async function ouvrir(id) {
    window.djeliShopActif = boutiques.find((s) => s.id === id) || null;
    if (!window.djeliShopActif) return;
    window.djeliShopActif.rate = await tauxDe(window.djeliShopActif.currency);
    majLibelleDevisePro();
    afficherVueBoutiquesDjeli(false);
    rafraichirDonnees();
    afficherCarte();
  }

  async function afficherCarte() {
    const s = window.djeliShopActif, sec = $('reglage-boutique');
    let carte = $('carteSoldeBoutique');
    if (!carte) {
      carte = document.createElement('div');
      carte.id = 'carteSoldeBoutique';
      carte.className = 'reglage-carte reglage-carte-pad';
      carte.style.cssText = 'margin:0 0 10px;padding:12px 14px';
      const kpis = $('proDashboardKpis');
      if (kpis) kpis.after(carte);
      else sec.querySelector('.reglage-header').after(carte);
    }
    carte.style.display = s ? '' : 'none';
    const principal = $('proDetailsPrincipale');
    if (principal) principal.style.display = s ? 'none' : '';
    const titre = sec.querySelector('.reglage-header h4');
    if (!s) return;
    if (titre) titre.innerHTML = h(s.name) + ' <small style="font-weight:600;opacity:.75;font-size:12px">' + h(s.currency) + ' 🔒</small>';
    const lien = 'https://ismoss990-web.github.io/IvoireChat/?boutique=' + encodeURIComponent(s.id);
    carte.innerHTML = `<div style="display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap">
        <div id="soldeBoutiqueResume" style="font-size:13px;line-height:1.4">Chargement du solde…</div>
        <button type="button" class="btn-gradient" style="padding:8px 14px;font-size:13px;flex-shrink:0" id="btnOuvrirRetraitBoutique">Retirer</button>
      </div>`;

    window.shopMenuParametres = () => ouvrirModalNouvelleBoutique(s);
    window.shopMenuCopierLien = () => navigator.clipboard.writeText(lien).then(() => dire('Lien copié'), () => prompt('Lien :', lien));
    window.shopMenuHistorique = () => {
      const mod = $('popupHistoriqueBoutique'), corps = $('corpsPopupHistoriqueBoutique'), t = $('titrePopupHistoriqueBoutique');
      if (!mod || !corps) return;
      if (t) t.textContent = 'Historique · ' + (s.name || 'Boutique');
      mod.classList.remove('cache');
      chargerHistoriquePoche('shop', s.id, corps, s.currency, s.rate);
    };
    window.shopMenuRetrait = async () => {
      const mod = $('popupRetraitBoutique'), corps = $('corpsPopupRetraitBoutique'), t = $('titrePopupRetraitBoutique');
      if (!mod || !corps) return;
      if (t) t.textContent = 'Retirer · ' + (s.name || 'Boutique');
      corps.innerHTML = '<small>Chargement du solde…</small>';
      mod.classList.remove('cache');
      try {
        const p = (await poches()).find((x) => x.id === s.id);
        corps.innerHTML = '';
        if (p) { const bp = blocPoche(p); bp.open = true; bp.style.borderTop = 'none'; bp.style.padding = '0'; corps.appendChild(bp); }
        else corps.textContent = 'Solde indisponible pour cette boutique.';
      } catch (_) { corps.textContent = 'Solde indisponible : exécute le script SQL.'; }
    };
    $('btnOuvrirRetraitBoutique').onclick = () => window.shopMenuRetrait();

    try {
      const p = (await poches()).find((x) => x.id === s.id);
      const res = $('soldeBoutiqueResume');
      if (res && p) {
        res.innerHTML = `<div>Dispo : <b>${montantAvecDevise(p.ventes, p).replace('<br>', ' ')}</b></div><div style="opacity:.75">En séquestre : ${montantAvecDevise(p.sequestre, p).replace('<br>', ' ')}</div>`;
      } else if (res) res.textContent = 'Dispo : 0 ' + h(s.currency);
    } catch (_) {
      const res = $('soldeBoutiqueResume');
      if (res) res.textContent = 'Solde indisponible';
    }
  }

  // Paramètres : logo, zones de livraison, statut
  const ouvrirModalBase = window.ouvrirModalNouvelleBoutique;
  window.ouvrirModalNouvelleBoutique = function (shop = null) {
    ouvrirModalBase(shop);
    let x = $('shopExtra');
    if (!x) {
      x = document.createElement('div');
      x.id = 'shopExtra';
      $('etatNouvelleBoutique').before(x);
    }
    const zones = shop?.delivery_countries || [];
    x.innerHTML = `<label class="reglage-champ"><span>Logo de la boutique</span><input type="file" id="shopLogoInput" accept="image/*"></label>
      <details><summary>Pays de livraison (aucun coché = partout)</summary>${Object.entries(PAYS).map(([c, n]) => `<label style="display:inline-block;width:48%"><input type="checkbox" class="shopZone" value="${c}" ${zones.includes(c) ? 'checked' : ''}> ${n}</label>`).join('')}</details>
      <label><input type="checkbox" id="shopActifInput" ${shop && !shop.is_active ? '' : 'checked'}> Boutique active</label>
      ${shop ? '' : '<p class="reglage-sous-texte">⚠️ Le pays fixe la devise. Seul l’administrateur pourra la modifier.</p>'}`;
  };

  window.enregistrerNouvelleBoutique = async function () {
    const uid = moi(), id = $('shopEditId').value.trim(), etat = $('etatNouvelleBoutique'), btn = $('btnSauverNouvelleBoutique');
    const v = (i) => String($(i)?.value || '').trim();
    const champs = { name: v('shopNameInput'), category: v('shopCatInput'), phone: v('shopPhoneInput'), country: v('shopCountryInput') || 'CI', location: v('shopLocationInput'), hours: v('shopHoursInput'), description: v('shopDescInput') };
    if (!champs.name) { etat.textContent = 'Entre un nom pour ta boutique.'; return; }
    if (btn) btn.disabled = true;
    try {
      const extra = { delivery_countries: [...document.querySelectorAll('.shopZone:checked')].map((c) => c.value), is_active: $('shopActifInput').checked };
      const fichier = $('shopLogoInput').files[0];
      if (fichier) extra.avatar_url = (await window.ivoireDataSync.uploadMedia(uid, fichier, 'shops'))?.url || '';
      const boutique = id ? await window.ivoireDataSync.updateShop(id, champs) : await window.ivoireDataSync.createShop(uid, champs);
      $('shopEditId').value = boutique.id; // un nouvel essai ne crée pas de doublon
      const { data, error } = await sb().from('shops').update(extra).eq('id', boutique.id).select('*').single();
      if (error) throw error;
      fermerModalNouvelleBoutique();
      await window.chargerMesBoutiquesMulti();
      if (window.djeliShopActif?.id === data.id) { window.djeliShopActif = { ...data, rate: window.djeliShopActif.rate }; afficherCarte(); }
      if (!id) await ouvrir(data.id);
      dire('Boutique enregistrée');
    } catch (e) {
      etat.textContent = 'Erreur : ' + e.message;
    } finally {
      if (btn) btn.disabled = false;
    }
  };

  // Retour à la liste / boutique principale
  const vueBase = window.afficherVueBoutiquesDjeli;
  window.afficherVueBoutiquesDjeli = function (liste) {
    vueBase(liste);
    if (liste) {
      window.djeliShopActif = null;
      const c = $('carteSoldeBoutique');
      if (c) c.style.display = 'none';
      window.chargerMesBoutiquesMulti();
    }
  };
  document.addEventListener('DOMContentLoaded', () => {
    $('carteBoutiquePrincipale')?.addEventListener('click', () => { window.djeliShopActif = null; afficherCarte(); rafraichirDonnees(); });
  });

  // Lien public d'une boutique : ?boutique=<id de la boutique>
  const vitrineBase = window.ouvrirBoutiquePro;
  window.ouvrirBoutiquePro = async function (clef) {
    let shop = null;
    try { shop = (await sb().from('shops').select('id,owner_id,name').eq('id', clef).maybeSingle()).data; } catch (_) {}
    window.djeliVitrine = { owner: shop ? shop.owner_id : String(clef), shop: shop ? shop.id : null };
    await vitrineBase(shop ? shop.owner_id : clef);
    if (shop) dire('Boutique : ' + shop.name);
  };

  // Soldes dans les canaux et le portefeuille
  for (const nom of ['chargerMesCanauxProfil', 'chargerPortefeuilleProfil']) {
    const base = window[nom];
    if (base) window[nom] = async function (...a) { await base(...a); rafraichirPoches(); };
  }
  const editerBase = window.editerProduitBoutiquePro;
  if (editerBase) window.editerProduitBoutiquePro = function (id) {
    editerBase(id);
    const s = window.djeliShopActif;
    if (!s || s.currency === 'XOF' || !s.rate) return;
    for (const champ of ['proProduitPrix', 'proProduitPromoPrix']) {
      const el = $(champ);
      if (el && el.value) el.value = String(Number((Number(el.value) / s.rate).toFixed(s.currency === 'USD' ? 2 : 0)));
    }
  };

  // Historique dédié (boutique ou canal) via djeli_pocket_history
  async function chargerHistoriquePoche(kind, id, conteneur, devise, taux) {
    if (!conteneur || !sb()) return;
    conteneur.innerHTML = '<small style="opacity:.75">Chargement de l’historique…</small>';
    try {
      const { data, error } = await sb().rpc('djeli_pocket_history', { p_kind: kind, p_id: id });
      if (error) throw error;
      const lignes = data || [];
      if (!lignes.length) {
        conteneur.innerHTML = '<b>Historique</b><p class="reglage-sous-texte" style="margin:6px 0 0">Aucune opération enregistrée pour le moment.</p>';
        return;
      }
      const fmt = (n) => {
        const abs = Math.abs(Number(n) || 0);
        const sgn = Number(n) < 0 ? '−' : '+';
        if (devise && devise !== 'XOF' && taux) return sgn + enDevise(abs, devise, taux) + ' (≈ ' + fcfa(abs) + ')';
        return sgn + fcfa(abs);
      };
      conteneur.innerHTML = '<b style="display:block;margin-bottom:6px">Historique récent</b>' + lignes.map((r) => {
        const d = r.created_at ? new Date(r.created_at).toLocaleDateString('fr-FR', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' }) : '';
        const col = Number(r.amount_fcfa) < 0 ? '#c0392b' : '#1e8449';
        const refTxt = r.ref ? `<small style="display:inline-block;margin-top:2px;padding:1px 6px;border-radius:6px;background:rgba(128,128,128,.14);font-size:11px;word-break:break-all">Réf : ${h(r.ref)}</small>` : '';
        return `<div style="display:flex;justify-content:space-between;gap:8px;padding:8px 0;border-bottom:1px solid rgba(128,128,128,.16);font-size:13px">
          <div style="flex:1"><b>${h(r.label)}</b><br><small style="opacity:.7">${h(d)} · ${h(r.status)}</small>${refTxt ? '<br>' + refTxt : ''}</div>
          <div style="text-align:right;font-weight:700;color:${col};white-space:nowrap">${h(fmt(r.amount_fcfa))}</div>
        </div>`;
      }).join('');
    } catch (e) {
      conteneur.innerHTML = '<small style="opacity:.75">Historique indisponible : exécute le script SQL DjeliBox76.</small>';
    }
  }

  // Tableau de bord dédié par canal (KPIs + gains + retrait verrouillé + historique)
  window.ouvrirDashboardCanalDjeli = async function (channelId) {
    const modal = $('popupDashboardCanal'), corps = $('corpsDashboardCanal'), titre = $('titreDashboardCanal');
    if (!modal || !corps) return;
    const ch = (window.canauxListeCache || []).find((x) => String(x.id) === String(channelId));
    if (!ch) { dire('Canal introuvable'); return; }
    if (titre) titre.textContent = '📊 ' + (ch.title || 'Canal');
    const lien = 'https://ismoss990-web.github.io/IvoireChat/?canal=' + encodeURIComponent(ch.id);
    const dev = String(ch.vipCurrency || 'XOF').toUpperCase();
    const pays = ch.country || 'Non défini';
    corps.innerHTML = `<div class="ic-dash-kpis" style="margin-bottom:12px">
        <div class="ic-dash-kpi"><small>Abonnés</small><b>${h(ch.membersCount || 1)}</b><span>Actifs</span></div>
        <div class="ic-dash-kpi"><small>Type</small><b>${ch.accessType === 'vip' ? 'VIP' : 'Public'}</b><span>${h(ch.category || 'Général')}</span></div>
        <div class="ic-dash-kpi"><small>Devise 🔒</small><b>${h(dev)}</b><span>${h(pays)}</span></div>
        <div class="ic-dash-kpi"><small>Gains</small><b id="kpiGainsCanalDash">…</b><span>Cadeaux &amp; VIP</span></div>
      </div>
      <div style="display:flex;flex-wrap:wrap;gap:6px;margin-bottom:12px">
        <button type="button" class="btn-cmd-repondre" id="btnDashOuvrirCanal">Ouvrir le canal</button>
        <button type="button" class="btn-blanc" id="btnDashParamsCanal">⚙️ Paramètres</button>
        <button type="button" class="btn-blanc" id="btnDashLienCanal">🔗 Copier lien</button>
      </div>
      <div id="dashCanalPocheWrap" style="margin-bottom:12px"><small>Chargement du solde…</small></div>
      <div id="dashCanalHistoriqueWrap"></div>`;
    modal.classList.remove('cache');
    $('btnDashOuvrirCanal').onclick = () => { fermerDashboardCanalDjeli(); if (typeof ouvrirDetailCanal === 'function') ouvrirDetailCanal(ch.id); };
    $('btnDashParamsCanal').onclick = () => { fermerDashboardCanalDjeli(); if (typeof ouvrirCreationCanal === 'function') ouvrirCreationCanal(ch); };
    $('btnDashLienCanal').onclick = () => navigator.clipboard.writeText(lien).then(() => dire('Lien du canal copié'), () => prompt('Lien :', lien));
    try {
      const p = (await poches()).find((x) => x.kind === 'channel' && String(x.id) === String(ch.id));
      const gKpi = $('kpiGainsCanalDash'), pw = $('dashCanalPocheWrap');
      if (p) {
        if (gKpi) gKpi.innerHTML = p.devise !== 'XOF' && p.taux ? h(enDevise(p.cadeaux, p.devise, p.taux)) : fcfa(p.cadeaux);
        if (pw) { pw.innerHTML = ''; const bp = blocPoche(p); bp.open = true; pw.appendChild(bp); }
        chargerHistoriquePoche('channel', ch.id, $('dashCanalHistoriqueWrap'), p.devise, p.taux);
      } else {
        if (gKpi) gKpi.textContent = fcfa(0);
        if (pw) pw.textContent = 'Solde indisponible pour ce canal.';
      }
    } catch (_) {
      const pw = $('dashCanalPocheWrap');
      if (pw) pw.textContent = 'Exécute le script SQL DjeliBox76 pour activer les gains et retraits.';
    }
  };
  window.fermerDashboardCanalDjeli = function () {
    $('popupDashboardCanal')?.classList.add('cache');
  };

  window.ouvrirDashboardCanalActif = function () {
    $('canalMenuAdminPopup')?.classList.add('cache');
    const id = window.canalActifData?.id;
    if (id) window.ouvrirDashboardCanalDjeli(id);
    else dire('Ouvre d’abord un canal.');
  };

  // ===== DjeliBox82 : Raccordement complet public.shops + devises verrouillées =====
  window.djeliRatesCache = { XOF: 1, GNF: 0, USD: 0 };

  async function chargerTauxCache() {
    if (!sb()) return window.djeliRatesCache;
    try {
      const { data } = await sb().from('exchange_rates').select('currency_code,rate_to_xof');
      (data || []).forEach((r) => {
        const k = String(r.currency_code || '').toUpperCase();
        const v = Number(r.rate_to_xof) || 0;
        if (k && v > 0) window.djeliRatesCache[k] = v;
      });
    } catch (_) {}
    return window.djeliRatesCache;
  }

  window.djeliFormaterPrixEnDevise = function (montantXof, devise) {
    const dev = String(devise || 'XOF').toUpperCase();
    const n = Math.max(0, Number(montantXof) || 0);
    const rate = Number(window.djeliRatesCache?.[dev] || 0);
    if (dev === 'XOF' || !rate) {
      return Math.round(n).toLocaleString('fr-FR') + ' FCFA';
    }
    const local = n / rate;
    const txt = local.toLocaleString('fr-FR', { maximumFractionDigits: dev === 'USD' ? 2 : 0 });
    return dev === 'USD' ? ('$' + txt) : (txt + ' ' + dev);
  };

  function adapterShopPublic(s) {
    return {
      uid: s.owner_id,
      uidLocal: s.owner_id,
      id: s.id,
      isMultiShop: true,
      proShopId: s.id,
      nom: s.name || 'Boutique Pro',
      proShopName: s.name || 'Boutique Pro',
      proShopAvatar: s.avatar_url || '',
      proShopPhone: s.phone || '',
      photoURL: s.avatar_url || '',
      tel: s.phone || '',
      isPro: true,
      proCategory: s.category || 'Autre commerce',
      proCountry: s.country || 'CI',
      proCurrency: s.currency || 'XOF',
      proLocation: s.location || '',
      proHours: s.hours || '',
      proDescription: s.description || '',
      proSalesTerms: s.sales_terms || '',
      proPaymentMethods: Array.isArray(s.payment_methods) ? s.payment_methods : [],
      proPaymentLink: s.payment_link || '',
      deliveryCountries: Array.isArray(s.delivery_countries) ? s.delivery_countries : []
    };
  }

  // Toggle direct ⋮ button inside the shop header
  window.toggleShopDirectMenu = function (ev) {
    if (ev && ev.stopPropagation) ev.stopPropagation();
    const m = $('shopDirectMenuPopup');
    if (m) m.classList.toggle('cache');
  };
  window.closeShopDirectMenu = function () {
    $('shopDirectMenuPopup')?.classList.add('cache');
  };
  document.addEventListener('click', (e) => {
    const pop = $('shopDirectMenuPopup'), btn = $('btnShopMenuDirect');
    if (pop && !pop.classList.contains('cache') && !pop.contains(e.target) && (!btn || !btn.contains(e.target))) {
      pop.classList.add('cache');
    }
  });

  // Remplacer chargerBoutiquesPro pour charger les vraies boutiques depuis public.shops
  window.chargerBoutiquesPro = async function () {
    const box = $('listeBoutiquesPro');
    if (box && !(window.boutiquesProCache || []).length) {
      box.innerHTML = '<div class="boutiques-vide"><span class="material-icons">storefront</span><p>Chargement des boutiques…</p></div>';
    }
    if (!sb()) return;
    try {
      await chargerTauxCache();
      const [shRes, prRes] = await Promise.allSettled([
        sb().from('shops').select('*').eq('is_active', true).order('created_at', { ascending: false }).limit(80),
        sb().from('shop_products').select('*').eq('in_stock', true).order('created_at', { ascending: false }).limit(80)
      ]);
      const shops = (shRes.status === 'fulfilled' && Array.isArray(shRes.value?.data)) ? shRes.value.data : [];
      window.boutiquesProCache = shops.map(adapterShopPublic);
      const activeShopIds = new Set(shops.map((s) => s.id));
      const rawProds = (prRes.status === 'fulfilled' && Array.isArray(prRes.value?.data)) ? prRes.value.data : [];
      window.articlesRecentsCache = rawProds
        .filter((p) => p.shop_id && activeShopIds.has(p.shop_id))
        .map((r) => ({
          id: r.id,
          ownerUid: r.owner_id,
          shopId: r.shop_id,
          title: r.title || '',
          price: Number(r.price) || 0,
          promoPrice: (r.promo_price !== null && r.promo_price !== undefined && Number(r.promo_price) > 0) ? Number(r.promo_price) : null,
          priceCurrency: r.price_currency || 'XOF',
          priceAmount: Number(r.price_amount) || 0,
          stockQty: r.stock_qty,
          lowStockAlert: r.low_stock_alert,
          imageUrl: r.image_url || '',
          description: r.description || '',
          inStock: r.in_stock !== false,
          variants: r.variants || '',
          createdAt: r.created_at || ''
        }));
      const q = $('rechChats')?.value || '';
      if (typeof afficherApercuArticlesRecents === 'function') afficherApercuArticlesRecents(q);
      if (typeof afficherListeBoutiquesPro === 'function') afficherListeBoutiquesPro(q);
    } catch (e) {
      if (box) box.innerHTML = '<div class="boutiques-vide"><span class="material-icons">storefront</span><p>Erreur de chargement des boutiques.</p></div>';
    }
  };

  // Surcharge ouvrirBoutiquePro : charge la boutique exacte depuis public.shops et fixe djeliVitrine (owner, shop, currency)
  const _origVitrine = vitrineBase;
  window.ouvrirBoutiquePro = async function (clef) {
    await chargerTauxCache();
    let shop = null;
    try {
      const r1 = await sb().from('shops').select('*').eq('id', clef).maybeSingle();
      if (r1?.data) shop = r1.data;
    } catch (_) {}
    if (!shop) {
      // Fallback si appelé avec un owner_id
      try {
        const r2 = await sb().from('shops').select('*').eq('owner_id', clef).eq('is_active', true).order('created_at', { ascending: false }).limit(1).maybeSingle();
        if (r2?.data) shop = r2.data;
      } catch (_) {}
    }
    if (shop) {
      const adapted = adapterShopPublic(shop);
      window.djeliVitrine = { owner: shop.owner_id, shop: shop.id, currency: shop.currency || 'XOF' };
      const list = Array.isArray(window.boutiquesProCache) ? window.boutiquesProCache : [];
      const idxS = list.findIndex((b) => b.proShopId === shop.id);
      if (idxS >= 0) list[idxS] = adapted;
      else list.unshift(adapted);
      window.boutiquesProCache = list;
      await _origVitrine(shop.id);
      // Reformater les prix affichés dans la vitrine si devise != XOF
      const dev = String(shop.currency || 'XOF').toUpperCase();
      const rate = Number(window.djeliRatesCache?.[dev] || 0);
      if (dev !== 'XOF' && rate > 0) {
        const mod = $('popupBoutiquePro');
        if (mod) {
          mod.querySelectorAll('.produit-prix, .prix-produit-client, .vedette-prix-now').forEach((el) => {
            const raw = el.getAttribute('data-price-xof') || el.textContent.replace(/[^0-9]/g, '');
            const num = Number(raw);
            if (num > 0) {
              el.setAttribute('data-price-xof', String(num));
              el.textContent = window.djeliFormaterPrixEnDevise(num, dev);
            }
          });
        }
      }
      return;
    }
    window.djeliVitrine = { owner: String(clef), shop: null, currency: 'XOF' };
    await _origVitrine(clef);
  };

  // Corriger aussi le bouton de l'onglet Boutique Pro pour afficher la bonne liste
  chargerTauxCache();
})();
