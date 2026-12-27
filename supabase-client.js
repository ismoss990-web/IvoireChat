(async function () {
async function chargerCreateClient() {
  if (window.supabase?.createClient) return window.supabase.createClient;
  const chargerScript = (src) => new Promise((res, rej) => {
    const s = document.createElement("script");
    s.src = src;
    s.async = true;
    s.onload = () => res(window.supabase?.createClient || null);
    s.onerror = rej;
    document.head.appendChild(s);
  });
  for (const url of [
    "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/dist/umd/supabase.min.js",
    "https://unpkg.com/@supabase/supabase-js@2/dist/umd/supabase.min.js"
  ]) {
    try {
      const fn = await chargerScript(url);
      if (fn) return fn;
    } catch (_) {}
  }
  return null;
}
const createClient = await chargerCreateClient();

const cfg = window.IVOIRECHAT_CONFIG || {};
const hostsAutorises = Array.isArray(cfg.ALLOWED_HOSTS) ? cfg.ALLOWED_HOSTS.map(h => String(h || "").toLowerCase()) : [];
const hostActuel = String(window.location?.hostname || "").toLowerCase();
const domaineAutorise = !hostsAutorises.length || !hostActuel || hostsAutorises.includes(hostActuel);
if (!domaineAutorise) console.warn("[DjeliBox] Domaine non autorisé pour Supabase :", hostActuel);
const urlValide = domaineAutorise && /^https:\/\/[a-z0-9-]+\.supabase\.co$/i.test(String(cfg.SUPABASE_URL || "").trim()) && !String(cfg.SUPABASE_URL).includes("VOTRE-PROJET");
const cleValide = String(cfg.SUPABASE_ANON_KEY || "").length > 20 && !String(cfg.SUPABASE_ANON_KEY).includes("VOTRE_CLE");

let storageOk = true;
try {
  const k = "__ivc_test__";
  localStorage.setItem(k, "1");
  localStorage.removeItem(k);
} catch (_) {
  storageOk = false;
}
let supabase = null;
if (urlValide && cleValide && typeof createClient === "function") {
  try {
    supabase = createClient(cfg.SUPABASE_URL.trim(), cfg.SUPABASE_ANON_KEY.trim(), {
      auth: {
        persistSession: storageOk,
        autoRefreshToken: true,
        detectSessionInUrl: true,
        lock: async (_name, _acquireTimeout, fn) => await fn()
      }
    });
  } catch (e) {
    console.error("Erreur init Supabase:", e);
  }
}
function djeliSaveSwAuthSession(session) {
  try {
    const req = indexedDB.open("djelibox-sw-auth", 1);
    req.onupgradeneeded = () => {
      try { req.result.createObjectStore("kv"); } catch (_) {}
    };
    req.onsuccess = () => {
      try {
        const tx = req.result.transaction("kv", "readwrite");
        const store = tx.objectStore("kv");
        if (session?.access_token && session?.user?.id) {
          store.put({
            supabaseUrl: String(cfg.SUPABASE_URL || "").trim(),
            anonKey: String(cfg.SUPABASE_ANON_KEY || "").trim(),
            accessToken: session.access_token,
            userId: session.user.id
          }, "session");
        } else {
          store.delete("session");
        }
      } catch (_) {}
    };
  } catch (_) {}
}
if (supabase?.auth) {
  supabase.auth.getSession().then(({ data }) => djeliSaveSwAuthSession(data?.session || null)).catch(() => {});
  supabase.auth.onAuthStateChange((_ev, session) => djeliSaveSwAuthSession(session || null));
}


function messageErreur(err) {
  const msg = String(err?.message || err || "").toLowerCase();
  if (msg.includes("limite de") || msg.includes("quota")) return "Les inscriptions sont momentanément suspendues. Merci de réessayer un peu plus tard.";
  if (msg.includes("invalid login credentials")) return "E-mail ou mot de passe incorrect.";
  if (msg.includes("user already registered")) return "Cette adresse e-mail possède déjà un compte DjeliBox.";
  if (msg.includes("email not confirmed")) return "Confirme d’abord ton adresse e-mail via le lien reçu dans ta boîte de réception.";
  if (msg.includes("password should be at least")) return "Le mot de passe doit contenir au moins 6 caractères.";
  if (msg.includes("network") || msg.includes("fetch")) return "Connexion Internet instable. Vérifie ta connexion puis réessaie.";
  return err?.message || "Une erreur est survenue avec Supabase.";
}

function adapterUtilisateur(user) {
  if (!user) return null;
  return {
    uid: user.id,
    email: user.email || "",
    displayName: user.user_metadata?.full_name || user.user_metadata?.name || "",
    photoURL: user.user_metadata?.avatar_url || user.user_metadata?.picture || ""
  };
}

const api = {
  ready: !!supabase,
  configured: urlValide && cleValide,
  supabase,
  auth: {
    get currentUser() {
      return api._currentUser || null;
    }
  },
  _currentUser: null,
  messageErreur,

  async getAccessToken() {
    if (!supabase) return "";
    const { data, error } = await supabase.auth.getSession();
    if (error) throw error;
    return String(data?.session?.access_token || "");
  },

  async verifierLimiteInscriptions() {
    if (!supabase) return { allowed: false, reason: "Configure d’abord SUPABASE_URL et SUPABASE_ANON_KEY dans supabase-config.js." };
    const { data, error } = await supabase.rpc("check_signup_allowed");
    if (error) return { allowed: true }; // Le trigger SQL reste le garde-fou final
    if (data && data.allowed === false) {
      return {
        allowed: false,
        reason: `Les ${data.max_users || 600} places de démarrage sont actuellement toutes occupées. Réessaie bientôt !`
      };
    }
    return { allowed: true, data };
  },

  async creerCompte(email, password, nom) {
    if (!supabase) throw new Error("Supabase n’est pas encore configuré dans supabase-config.js.");
    const check = await api.verifierLimiteInscriptions();
    if (!check.allowed) throw new Error(check.reason);

    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: { full_name: nom }
      }
    });
    if (error) throw error;
    if (!data.session && data.user && !data.user.confirmed_at) {
      throw new Error("Compte créé ! Vérifie ta boîte e-mail pour confirmer ton adresse, puis connecte-toi.");
    }
    api._currentUser = adapterUtilisateur(data.user);
    return { user: api._currentUser, displayName: nom };
  },

  async connecter(email, password) {
    if (!supabase) throw new Error("Supabase n’est pas encore configuré dans supabase-config.js.");
    const { data, error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) throw error;
    api._currentUser = adapterUtilisateur(data.user);
    return { user: api._currentUser, displayName: api._currentUser.displayName };
  },

  async connecterGoogle() {
    if (!supabase) throw new Error("Supabase n’est pas encore configuré dans supabase-config.js.");
    const check = await api.verifierLimiteInscriptions();
    const { error } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: {
        redirectTo: window.location.origin + window.location.pathname
      }
    });
    if (error) throw error;
    if (!check.allowed) {
      console.warn("Quota de nouveaux inscrits atteint : seuls les comptes existants pourront se connecter.");
    }
    return { redirected: true };
  },

  async reinitialiserMotDePasse(email) {
    if (!supabase) throw new Error("Supabase n’est pas encore configuré.");
    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: window.location.origin + window.location.pathname
    });
    if (error) throw error;
  },

  async changerMotDePasse(actuel, nouveau) {
    if (!supabase) throw new Error("Supabase n’est pas configuré.");
    const email = api._currentUser?.email;
    if (!email) throw new Error("Session expirée. Reconnecte-toi.");
    const { error: verifErr } = await supabase.auth.signInWithPassword({ email, password: actuel });
    if (verifErr) throw new Error("Le mot de passe actuel est incorrect.");
    const { error } = await supabase.auth.updateUser({ password: nouveau });
    if (error) throw error;
  },

  async changerEmail(nouvelEmail) {
    if (!supabase) throw new Error("Supabase n’est pas configuré.");
    const { error } = await supabase.auth.updateUser({ email: nouvelEmail });
    if (error) throw error;
  },

  async enregistrerProfil(uid, infos) {
    if (!supabase || !uid) return;
    const { data: existant } = await supabase.from("profiles").select("id, display_name, photo_url").eq("id", uid).maybeSingle();
    if (!existant) {
      const { error } = await supabase.from("profiles").insert({
        id: uid,
        display_name: infos.displayName || "Utilisateur",
        email: infos.email || "",
        photo_url: infos.photoURL || "",
        invite_code: "IVC-" + uid.replace(/[^a-z0-9]/gi, "").slice(-9).toUpperCase()
      });
      if (error) throw error;
    } else {
      const maj = { last_seen: new Date().toISOString() };
      if (!String(existant.display_name || "").trim() && infos.displayName) maj.display_name = infos.displayName;
      if (!String(existant.photo_url || "").trim() && infos.photoURL) maj.photo_url = infos.photoURL;
      await supabase.from("profiles").update(maj).eq("id", uid);
    }
  },

  async deconnecter() {
    if (!supabase) return;
    const { error } = await supabase.auth.signOut();
    if (error) throw error;
    api._currentUser = null;
  },

  onAuthStateChanged(callback) {
    if (!supabase) return () => {};
    supabase.auth.getSession().then(({ data }) => {
      api._currentUser = adapterUtilisateur(data?.session?.user || null);
      if (api._currentUser) callback(api._currentUser);
    }).catch(() => {});
    const { data: sub } = supabase.auth.onAuthStateChange((_event, session) => {
      api._currentUser = adapterUtilisateur(session?.user || null);
      callback(api._currentUser);
    });
    return () => sub?.subscription?.unsubscribe();
  }
};

window.ivoireSupabase = api;
document.dispatchEvent(new CustomEvent("ivoirechat-supabase-ready"));

})();
