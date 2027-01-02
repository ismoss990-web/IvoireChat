
/* === DJELIBOX : TOAST NON-BLOQUANT (remplace tous les afficherToastDjeli() natifs) === */
window.afficherToastDjeli = function(msg) {
  const texte = String(msg == null ? '' : msg).trim();
  if (!texte) return;
  try {
    let box = document.getElementById('dbToastContainer');
    if (!box) {
      box = document.createElement('div');
      box.id = 'dbToastContainer';
      box.style.cssText = 'position:fixed;left:50%;bottom:calc(84px + env(safe-area-inset-bottom,0px));transform:translateX(-50%);z-index:99999;display:flex;flex-direction:column;gap:8px;align-items:center;max-width:92vw;pointer-events:none;';
      document.body.appendChild(box);
    }
    const t = document.createElement('div');
    const sombre = document.body.classList.contains('sombre');
    t.textContent = texte;
    t.style.cssText = 'pointer-events:auto;padding:11px 16px;border-radius:14px;font-size:13.5px;font-weight:600;line-height:1.35;text-align:center;max-width:360px;box-shadow:0 8px 28px rgba(0,0,0,.28);border:1px solid ' + (sombre ? 'rgba(255,165,64,.45)' : 'rgba(255,122,0,.35)') + ';background:' + (sombre ? 'rgba(20,26,33,.95)' : 'rgba(255,255,255,.97)') + ';color:' + (sombre ? '#f3f4f6' : '#111827') + ';transition:opacity .25s ease,transform .25s ease;cursor:pointer;';
    t.onclick = () => t.remove();
    box.appendChild(t);
    setTimeout(() => { t.style.opacity = '0'; t.style.transform = 'translateY(8px)'; setTimeout(() => t.remove(), 260); }, 3400);
  } catch (_) {}
};
if (typeof window !== 'undefined' && typeof window.afficherToast !== 'function') {
  window.afficherToast = window.afficherToastDjeli;
}

// ===== DJELIBOX - application avec communications Supabase multi-appareils =====
// Les anciennes clés globales sont conservées intactes comme sauvegarde.
// Aucune ancienne discussion n'est attribuée automatiquement à un compte :
// son propriétaire ne peut pas être déterminé de façon fiable sans confirmation.
let langue = localStorage.getItem('ivoirechat-lang') || 'fr';
let modeAuth = 'connexion', methodeAuth = 'email', methodeOublie = 'email';
let codeReset = '', compteReset = null;
let utilisateurs = JSON.parse(localStorage.getItem('ivoirechat-users') || '[]');
let mesChats = [];
var boutiqueActiveData = null;
var boutiquesProCache = [];
var articlesRecentsCache = [];
var categorieBoutiqueFiltre = '';
var filtrePromosBoutiquesActif = false;
function basculerFiltrePromosBoutiques() {
  filtrePromosBoutiquesActif = !filtrePromosBoutiquesActif;
  document.getElementById('btnBoutiquesPromos')?.classList.toggle('actif', filtrePromosBoutiquesActif);
  const q = document.getElementById('rechChats')?.value || '';
  if (typeof afficherApercuArticlesRecents === 'function') afficherApercuArticlesRecents(q);
}
window.basculerFiltrePromosBoutiques = basculerFiltrePromosBoutiques;
var boutiqueActiveProduits = [];
var proProduitPhotoFile = null;
var mesProduitsProCache = [];
var commandesRecuesCache = [];
var panierBoutiqueMap = {};
var canauxListeCache = [];
var mesAdhesionsCanauxMap = {};
var pubsSponsoriseesCache = [];
var filtreCanauxActif = 'tous';
var canalActifData = null;
var canalPostsCache = [];
var canalPostMediaFile = null;
var canalPhotoFile = null;
var pubImageFile = null;
var canalPostsUnsub = null;
var canalLiveRoom = null;
var canalLiveStream = null;
var canalLivePeers = {};
var canalAdViewsTracked = new Set();
var monPortefeuilleCache = { coins_balance: 0, earnings_fcfa: 0, total_earned_fcfa: 0, total_withdrawn_fcfa: 0 };
var packPiecesSelectionne = 500;
var palierCadeauActif = '3d';
var canalOngletVipActif = 'feed';
var storiesAdsCache = [];
let mesGroupes = [];
let monStatut = localStorage.getItem('ivoirechat-statut') || 'enligne';
let monNom = localStorage.getItem('ivoirechat-nom') || '';
let discussionActive = -1, secondesAppel = 0, intervalAppel = null;
let appelEnCours = false, appelAccepte = false, microCoupe = false, hautParleurOn = false, cameraOn = false;
let nomAppelEnCours = 'Contact', typeAppelEnCours = 'vocal', debutAppelAccepte = 0;
let contactsSelectionMulti = [];
let membresSelectionGroupe = [];
let adminsSelectionGroupe = [];
let contactsDisponiblesCache = [];
let mediasLocaux = [];
var historiqueAppels = [];
let showStories = true, showSearch = true, scrolled = false, showFab = true, dernierScroll = 0;
let sectionMenuActive = 'chats';
const CLE_NOTIFICATIONS = 'ivoirechat-notifications-v1';
let notificationsLocales = [];
function uidCompteActif(){return String(localStorage.getItem('ivoirechat-identifiant')||'').trim();}
function cleCompte(base){const uid=uidCompteActif();return base+':'+(uid||'hors-session');}
function lireListeCompte(base){try{const uid=uidCompteActif();const principal=uid?localStorage.getItem(base+':'+uid):null;const secours=uid?localStorage.getItem(base+'-v2:'+uid):null;const brut=principal||secours||'[]';const v=JSON.parse(brut);return Array.isArray(v)?v:[];}catch(e){console.warn('Lecture locale impossible',base,e);return [];}}
function chargerDonneesCompte(){
  mesChats=lireListeCompte('ivoirechat-chats').filter(c=>c&&typeof c==='object');
  mesGroupes=lireListeCompte('ivoirechat-groupes');
  historiqueAppels=lireListeCompte('ivoirechat-historique-appels');
  mediasLocaux=lireListeCompte('ivoirechat-medias');
  notificationsLocales=lireListeCompte(CLE_NOTIFICATIONS);
  storiesLocales=lireListeCompte('ivoirechat-stories');
  storiesArchiveLocales=lireListeCompte('ivoirechat-stories-archives');
  monStatut=lireValeurCompte('ivoirechat-statut','enligne');
  discussionActive=-1;
}
function sauvegarderListeCompte(base,valeur){try{const uid=uidCompteActif();if(!uid){console.warn('Sauvegarde ignorée : aucun compte actif',base);return false;}const brut=JSON.stringify(Array.isArray(valeur)?valeur:[]);localStorage.setItem(base+':'+uid,brut);localStorage.setItem(base+'-v2:'+uid,brut);return true;}catch(e){console.error('Sauvegarde locale impossible',base,e);return false;}}
function lireValeurCompte(base,defaut=''){return localStorage.getItem(cleCompte(base))??defaut;}
function sauverValeurCompte(base,valeur){localStorage.setItem(cleCompte(base),String(valeur??''));}
const COULEURS = ['#FF6B00','#2196F3','#E91E63','#4CAF50','#9C27B0','#009688','#795548','#3F51B5','#F44336','#00BCD4'];
const INDICATIFS = ['+225','+221','+223','+226','+227','+224','+229','+228','+237','+243','+242','+241','+233','+234','+212','+213','+216','+33','+32','+41','+34','+39','+49','+44','+1','+55','+52','+509'];
function couleurPour(nom){let s=0;for(const c of String(nom||'?'))s+=c.charCodeAt(0);return COULEURS[s%COULEURS.length];}
function heureMaintenant(){return new Date().toLocaleTimeString([],{hour:'2-digit',minute:'2-digit'});}
function libelleStatut(v){return {enligne:'En ligne',occupe:'Occupé',absent:'Absent',horsligne:'Hors ligne'}[v]||'En ligne';}
function libelleVisibilite(v){return {tous:'Tout le monde',contacts:'Mes contacts',personne:'Personne'}[v]||'Tout le monde';}
function sauvegarderChats(){const uid=uidCompteActif();if(!uid){console.warn('Aucun compte actif : chats non sauvegardés.');return false;}mesChats.forEach(c=>{if(c)c.ownerUid=uid;});return sauvegarderListeCompte('ivoirechat-chats',mesChats);}
function identifiantsPersonne(x){return [x.uid,x.uidLocal,x.identifiant,x.userId,x.email,x.tel,x.phone,x.numero].map(v=>String(v||'').trim().toLowerCase()).filter(Boolean);}
function identiteChat(c){return identifiantsPersonne(c)[0]||'';}
function identiteUtilisateur(u){return identifiantsPersonne(u)[0]||'';}
function identitesEnCommun(a,b){const ids=new Set(identifiantsPersonne(a));return identifiantsPersonne(b).some(id=>ids.has(id));}
function normaliserChats(){const uniques=[],alias=new Map(),owner=uidCompteActif();mesChats.forEach(c=>{if(!c||!c.nom)return;if(c.ownerUid&&owner&&c.ownerUid!==owner)return;c.ownerUid=owner||c.ownerUid||'';if(!Array.isArray(c.messages))c.messages=[];const groupe=c.estGroupe?'groupe:'+String(c.groupeId||c.nom).toLowerCase():'';const ids=identifiantsPersonne(c).map(x=>'user:'+x);const legacy='legacy-name:'+String(c.nom||'').trim().toLocaleLowerCase();let pos=groupe?alias.get(groupe):undefined;if(pos===undefined)for(const id of ids){if(alias.has(id)){pos=alias.get(id);break;}}if(pos===undefined&&!ids.length)pos=alias.get(legacy);if(pos!==undefined){const old=uniques[pos];old.messages=[...(old.messages||[]),...(c.messages||[])];old.nonLus=Math.max(Number(old.nonLus)||0,Number(c.nonLus)||0);if((c.updatedAt||0)>(old.updatedAt||0)){old.dernier=c.dernier;old.heure=c.heure;old.updatedAt=c.updatedAt;}for(const id of ids)alias.set(id,pos);if(groupe)alias.set(groupe,pos);}else{pos=uniques.length;uniques.push(c);for(const id of ids)alias.set(id,pos);if(!ids.length)alias.set(legacy,pos);if(groupe)alias.set(groupe,pos);}});mesChats=uniques;mesChats.sort((a,b)=>(Number(b.updatedAt)||0)-(Number(a.updatedAt)||0));sauvegarderChats();}
function echapperHTML(v){return String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));}
function photoPourAvatar(c){if(c?.estNotePerso)return lireValeurCompte('ivoirechat-photo','');let photo=c?.photoURL||c?.photo||'';if(!photo&&c){const contact=utilisateurs.find(u=>identitesEnCommun(c,u));photo=contact?.photoURL||contact?.photo||'';}return photo||'';}
function avatarHTML(c,nom,extra=''){const photo=photoPourAvatar(c);const initiales=echapperHTML((nom||'?').trim().split(/\s+/).slice(0,2).map(x=>x[0]).join('').toUpperCase());return `<div class="avatar ${extra}" style="background:${echapperHTML(c?.couleur||couleurPour(nom))}">${photo?`<img src="${echapperHTML(photo)}" alt="Photo de ${echapperHTML(nom||'profil')}"/>`:initiales}</div>`;}
function badgeProHTML(u){return u?.isPro?'<span class="badge-pro-verifie" title="Compte Pro vérifié"><span class="material-icons">verified</span></span>':'';}
function appliquerAvatar(element,photo,nom,couleur){if(!element)return;element.style.background=couleur||couleurPour(nom||'?');element.replaceChildren();if(photo){const img=document.createElement('img');img.src=photo;img.alt='Photo de '+(nom||'profil');img.className='avatar-photo-affichee';element.appendChild(img);}else element.textContent=(nom||'?').trim().split(/\s+/).slice(0,2).map(x=>x[0]).join('').toUpperCase();}
function photoUtilisateur(u){return u?.photoURL||u?.photo||'';}
function estMonCompteUtilisateur(u){if(!u)return false;const uid=uidCompteActif().toLowerCase();const uids=[u.uidLocal,u.uid,u.identifiant,u.userId].map(v=>String(v||'').trim().toLowerCase()).filter(Boolean);if(uid&&uids.length)return uids.includes(uid);const email=String(localStorage.getItem('ivoirechat-email')||'').trim().toLowerCase();const emails=[u.email,u.emailLower].map(v=>String(v||'').trim().toLowerCase()).filter(Boolean);return !!email&&emails.includes(email);}
function contactsSelectionnables(){return utilisateurs.map((u,i)=>({u,i})).filter(({u})=>!estMonCompteUtilisateur(u)&&(u.email||u.tel||u.uidLocal||u.uid));}
function actualiserPhotoDansContacts(photo){const compte=utilisateurs.find(u=>estMonCompteUtilisateur(u));if(compte){compte.photoURL=photo||'';compte.photo=photo||'';localStorage.setItem('ivoirechat-users',JSON.stringify(utilisateurs));}mesChats.forEach(c=>{if(c.estNotePerso)c.photoURL=photo||'';});sauvegarderChats();}
function lireValeurCompteParUid(cle,uid,def=''){if(!uid)return def;const v=localStorage.getItem(cle+':'+uid);return v===null?def:v;}
function statutCompte(u){
 if(!u)return 'horsligne';
 const uid=String(u.uidLocal||u.uid||'').trim();
 if(uid&&uid===uidCompteActif())return 'enligne';
 if(uid&&window.ivoireDataSync?.isUserOnline)return window.ivoireDataSync.isUserOnline(uid)?'enligne':'horsligne';
 return u.statut==='enligne'?'enligne':'horsligne';
}
function bioCompte(u){if(!u)return '';const uid=String(u.uidLocal||u.uid||'').trim();return u.bio!==undefined&&u.bio!==''?u.bio:lireValeurCompteParUid('ivoirechat-bio',uid,'');}
function trouverComptePourChat(c){if(!c||c.estGroupe)return null;if(c.estNotePerso)return compteLocalActuel();const cIds=[c.uidDestinataire,c.uid,c.uidLocal,c.identifiant].map(v=>String(v||'').trim().toLowerCase()).filter(Boolean);const cEmail=String(c.email||'').trim().toLowerCase();const cTel=numeroComparable(c.tel||c.phone||'');let u=utilisateurs.find(x=>{if(estMonCompteUtilisateur(x))return false;const xIds=[x.uidLocal,x.uid,x.identifiant].map(v=>String(v||'').trim().toLowerCase()).filter(Boolean);if(cIds.length&&xIds.some(id=>cIds.includes(id)))return true;if(cEmail&&String(x.email||'').trim().toLowerCase()===cEmail)return true;if(cTel&&numeroComparable(x.tel||x.phone||'')===cTel)return true;return false;});if(!u&&c.nom){const nomLow=c.nom.trim().toLowerCase();const cands=utilisateurs.filter(x=>!estMonCompteUtilisateur(x)&&String(x.nom||'').trim().toLowerCase()===nomLow);if(cands.length===1)u=cands[0];}return u||null;}
function synchroniserProfilDansUsers(extra={}){const compte=utilisateurs.find(u=>estMonCompteUtilisateur(u));if(!compte)return;compte.privacySettings=lirePreferences();if(monNom)compte.nom=monNom;compte.statut=extra.statut!==undefined?extra.statut:lireValeurCompte('ivoirechat-statut',monStatut||'enligne');compte.bio=extra.bio!==undefined?extra.bio:lireValeurCompte('ivoirechat-bio','');compte.pseudo=extra.pseudo!==undefined?extra.pseudo:lireValeurCompte('ivoirechat-pseudo',genererPseudoLocal(compte.nom||'DjeliBox'));if(extra.codeInvitation)compte.codeInvitation=extra.codeInvitation;else if(!compte.codeInvitation){const uid=String(compte.uidLocal||uidCompteActif()||'').trim();if(uid)compte.codeInvitation=lireValeurCompteParUid('ivoirechat-code-invitation',uid,'')||('IVC-'+uid.replace(/[^a-z0-9]/gi,'').slice(-9).toUpperCase());}localStorage.setItem('ivoirechat-users',JSON.stringify(utilisateurs));}
function trouverDoublonIdentifiant({email='',tel='',uidLocal='',exclureCompte=null}){const em=String(email||'').trim().toLowerCase();const tl=numeroComparable(tel||'');const ul=String(uidLocal||'').trim().toLowerCase();for(const u of utilisateurs){if(exclureCompte&&(u===exclureCompte||(u.uidLocal&&exclureCompte.uidLocal&&u.uidLocal===exclureCompte.uidLocal)))continue;if(em&&String(u.email||'').trim().toLowerCase()===em)return 'Cette adresse e-mail est déjà associée à un autre compte DjeliBox.';if(tl&&numeroComparable(u.tel||u.phone||'')===tl)return 'Ce numéro de téléphone est déjà associé à un autre compte DjeliBox.';if(ul&&String(u.uidLocal||'').trim().toLowerCase()===ul)return 'Cet identifiant DjeliBox est déjà utilisé par un autre compte.';}return '';}


function genererIdentifiantLocal(){return 'ivc-'+Date.now().toString(36)+'-'+Math.random().toString(36).slice(2,8);}
function separerTel(telComplet){telComplet=String(telComplet||'');for(const ind of INDICATIFS){if(telComplet.startsWith(ind))return {indicatif:ind,numero:telComplet.slice(ind.length)};}return {indicatif:'+225',numero:telComplet};}
setTimeout(function(){var s=document.getElementById('splash');var l=document.getElementById('login');var a=document.getElementById('app');if(s)s.classList.remove('actif');if(l&&!(a&&a.classList.contains('actif')))l.classList.add('actif');},2000);
function changerLangue(l){langue=['fr','en','es'].includes(l)?l:'fr';localStorage.setItem('ivoirechat-lang',langue);document.querySelectorAll('.lang-btn').forEach(b=>b.classList.toggle('actif',b.textContent.trim()==={fr:'Français',en:'English',es:'Español'}[langue]));appliquerLangue();}
function appliquerLangue(){const d={fr:{welcome:'Bienvenue sur DjeliBox',login:'Se Connecter',signup:"S'inscrire"},en:{welcome:'Welcome to DjeliBox',login:'Log in',signup:'Sign up'},es:{welcome:'Bienvenido a DjeliBox',login:'Iniciar sesión',signup:'Registrarse'}}[langue];const w=document.querySelector('#login h2');if(w)w.textContent=d.welcome;const a=document.getElementById('btnAction');if(a)a.textContent=modeAuth==='connexion'?d.login:d.signup;}
function basculerVisibiliteMdp(id, btn){
  const inp=document.getElementById(id);if(!inp)return;
  const show=inp.type==='password';inp.type=show?'text':'password';
  const ic=btn?.querySelector('.material-icons');if(ic)ic.textContent=show?'visibility':'visibility_off';
}
function basculerAuth(mode){
  modeAuth=mode;
  const c=document.getElementById('btnConnexion'),i=document.getElementById('btnInscription');
  if(c)c.classList.toggle('actif',mode==='connexion');if(i)i.classList.toggle('actif',mode==='inscription');
  const a=document.getElementById('btnAction');if(a)a.textContent=mode==='connexion'?'Se Connecter':"S'inscrire";
  const g=document.getElementById('texteGoogle');if(g)g.textContent=mode==='connexion'?'Continuer avec Google':"S'inscrire avec Google";
  const bmc=document.getElementById('blocMdpConfirm'),mc=document.getElementById('mdpConfirm');
  if(bmc)bmc.style.display=mode==='inscription'?'flex':'none';
  if(mc)mc.style.display='block';
  const bn=document.getElementById('blocNom'),cn=document.getElementById('nomUser');
  if(bn)bn.style.display=mode==='inscription'?'flex':'none';
  if(cn)cn.style.display='block';
  const oub=document.getElementById('lienMdpOublie');if(oub)oub.style.display=mode==='connexion'?'block':'none';
  const tb=document.getElementById('texteBas');
  if(tb)tb.innerHTML=mode==='connexion'?'Pas encore de compte ? <b onclick="basculerAuth(\'inscription\')">Inscris-toi</b>':'Déjà un compte ? <b onclick="basculerAuth(\'connexion\')">Connecte-toi</b>';
  basculerMethode(methodeAuth);appliquerLangue();
}
function basculerMethode(m){
  methodeAuth=m;
  const e=document.getElementById('btnEmail'),t=document.getElementById('btnTel');
  if(e)e.classList.toggle('actif',m==='email');if(t)t.classList.toggle('actif',m==='tel');
  const bf=document.getElementById('blocFormAuth'),info=document.getElementById('infoMethode'),sms=document.getElementById('smsIndisponible');
  if(bf)bf.style.display=m==='email'?'block':'none';
  if(info){
    info.style.display=m==='email'?'block':'none';
    if(m==='email')info.textContent=modeAuth==='inscription'?'Crée ton compte avec ton e-mail et un mot de passe.':'Connecte-toi avec ton e-mail et ton mot de passe.';
  }
  if(sms)sms.hidden=m!=='tel';
}
function changerPays(){const s=document.getElementById('indicatif'),a=document.getElementById('apercuTel');if(s&&a)a.textContent='Ton numéro : '+s.value+' ...';}
function normaliserTel(){const ind=document.getElementById('indicatif')?.value||'+225';let t=(document.getElementById('telUser')?.value||'').replace(/[\s()-]/g,'');if(t.startsWith(ind))t=t.slice(ind.length);if(t.startsWith('0'))t=t.slice(1);return ind+t;}
let _ivoireAuthNoticeTimer=null;
function afficherMessageAuth(message, type='erreur'){
  let zone=document.getElementById('ivoireAuthNotice');
  if(!zone){zone=document.createElement('div');zone.id='ivoireAuthNotice';zone.className='ivoire-auth-notice';zone.setAttribute('role','status');zone.onclick=()=>zone.classList.remove('visible');document.body.appendChild(zone);}
  zone.textContent=message;zone.dataset.type=type;zone.classList.add('visible');
  clearTimeout(_ivoireAuthNoticeTimer);
  _ivoireAuthNoticeTimer=setTimeout(()=>zone.classList.remove('visible'), type==='erreur'?4500:2500);
}
function finaliserSessionSupabase(user, nomSaisi=''){
  const uid=String(user.uid);const email=String(user.email||'').toLowerCase();const nom=nomSaisi||user.displayName||email.split('@')[0]||'Utilisateur';
  let compte=utilisateurs.find(u=>u.uid===uid);
  if(!compte){compte={uid,uidLocal:uid,nom,email,tel:'',statut:'enligne',bio:'',photoURL:user.photoURL||''};utilisateurs.push(compte);}
  else{compte.nom=compte.nom||nom;compte.email=email;compte.photoURL=compte.photoURL||user.photoURL||'';}
  monNom=nom;
  try{
    localStorage.setItem('ivoirechat-users',JSON.stringify(utilisateurs));
    localStorage.setItem('ivoirechat-nom',nom);localStorage.setItem('ivoirechat-email',email);localStorage.setItem('ivoirechat-identifiant',uid);
    localStorage.setItem('ivoirechat-supabase-uid',uid);
  }catch(_){}
  chargerDonneesCompte();normaliserChats();afficherStories();synchroniserProfilDansUsers();
  document.getElementById('splash')?.classList.remove('actif');document.getElementById('login')?.classList.remove('actif');document.getElementById('app')?.classList.add('actif');
  chargerProfil();afficherChats();afficherGroupes();afficherListeContacts();afficherHistoriqueAppels();afficherMedias();aller('chats');
  afficherMessageAuth('Connexion établie. Chargement des données DjeliBox…','info');
}
async function entrer(){
  const nom=(document.getElementById('nomUser')?.value||'').trim();
  const email=(document.getElementById('emailUser')?.value||'').trim().toLowerCase();
  const mdp=document.getElementById('mdpUser')?.value||'';
  const conf=document.getElementById('mdpConfirm')?.value||'';
  if(methodeAuth==='tel'){afficherMessageAuth('La connexion par téléphone nécessite encore son écran de vérification SMS. Utilise provisoirement e-mail ou Google.');return;}
  if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)){afficherMessageAuth('Entre une adresse e-mail valide.');return;}
  if(mdp.length<6){afficherMessageAuth('Le mot de passe doit contenir au moins 6 caractères.');return;}
  if(modeAuth==='inscription'&&!nom){afficherMessageAuth('Entre ton nom complet.');return;}
  if(modeAuth==='inscription'&&mdp!==conf){afficherMessageAuth('La confirmation du mot de passe ne correspond pas.');return;}
  let fb=window.ivoireSupabase;
  if(!fb?.ready){
    await new Promise(res=>{
      let done=false;
      const fin=()=>{if(!done){done=true;res();}};
      document.addEventListener('ivoirechat-supabase-ready',fin,{once:true});
      setTimeout(fin,4500);
    });
    fb=window.ivoireSupabase;
  }
  if(!fb?.ready){afficherMessageAuth('Connexion au serveur impossible. Vérifie ta connexion Internet puis réessaie.');return;}
  const bouton=document.getElementById('btnAction');if(bouton){bouton.disabled=true;bouton.textContent='Connexion…';}
  try{
    const result=modeAuth==='inscription'?await fb.creerCompte(email,mdp,nom):await fb.connecter(email,mdp);
    finaliserSessionSupabase(result.user,result.displayName||nom);
  }catch(error){afficherMessageAuth(fb.messageErreur(error));}
  finally{if(bouton){bouton.disabled=false;bouton.textContent=modeAuth==='connexion'?'Se Connecter':"S'inscrire";}}
}
async function attendreSupabasePret(){
  if(window.ivoireSupabase?.ready)return window.ivoireSupabase;
  await new Promise(res=>{
    let done=false;
    const fin=()=>{if(!done){done=true;res();}};
    document.addEventListener('ivoirechat-supabase-ready',fin,{once:true});
    setTimeout(fin,4500);
  });
  return window.ivoireSupabase;
}
async function continuerGoogle(){
  const fb=await attendreSupabasePret();if(!fb?.ready){afficherMessageAuth('Connexion au serveur impossible. Vérifie ta connexion Internet puis réessaie.');return;}
  const bouton=document.querySelector('[onclick="continuerGoogle()"]');if(bouton)bouton.disabled=true;
  try{const result=await fb.connecterGoogle();if(result?.user)finaliserSessionSupabase(result.user,result.displayName);}
  catch(error){afficherMessageAuth(fb.messageErreur(error));}
  finally{if(bouton)bouton.disabled=false;}
}
function ouvrirOublie(){document.getElementById('popupOublie')?.classList.remove('cache');document.getElementById('etapeEnvoi').style.display='block';document.getElementById('etapeCode').style.display='none';}
function fermerOublie(){document.getElementById('popupOublie')?.classList.add('cache');}
function basculerOublie(m){methodeOublie=m;document.getElementById('btnOublieEmail')?.classList.toggle('actif',m==='email');document.getElementById('btnOublieTel')?.classList.toggle('actif',m==='tel');document.getElementById('oublieBlocEmail').style.display=m==='email'?'block':'none';document.getElementById('oublieBlocTel').style.display=m==='tel'?'block':'none';}
async function envoyerCodeReset(){
  if(methodeOublie!=='email'){afficherMessageAuth('La récupération par SMS est bientôt disponible. Aucun SMS ne sera envoyé pour le moment.');return;}
  const email=(document.getElementById('oublieEmail')?.value||'').trim().toLowerCase();
  if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)){afficherMessageAuth('Entre une adresse e-mail valide.');return;}
  const fb=await attendreSupabasePret();if(!fb?.ready){afficherMessageAuth('Connexion au serveur impossible. Vérifie ta connexion Internet puis réessaie.');return;}
  try{await fb.reinitialiserMotDePasse(email);fermerOublie();afficherMessageAuth('Si un compte correspond à cette adresse, un e-mail de réinitialisation vient d’être envoyé.','succes');}
  catch(error){afficherMessageAuth(fb.messageErreur(error));}
}
function validerCodeReset(){afficherMessageAuth('La réinitialisation se fait avec le lien envoyé par Supabase à ton adresse e-mail.');}
// ===== MODIFIER E-MAIL / NUMERO : 2 ETAPES =====
let typeModifEnCours='email', methodeModifEnCours='sms', codeModifEnCours='';
function compteLocalActuel(){const uid=uidCompteActif().toLowerCase();const email=(localStorage.getItem('ivoirechat-email')||'').trim().toLowerCase();const tel=numeroComparable(localStorage.getItem('ivoirechat-tel')||'');return utilisateurs.find(u=>(uid&&String(u.uidLocal||'').trim().toLowerCase()===uid)||(email&&String(u.email||'').trim().toLowerCase()===email)||(tel&&numeroComparable(u.tel||'')===tel))||null;}
function ouvrirModifierContact(type){
  typeModifEnCours=type==='tel'?'tel':'email';
  const t=document.getElementById('titreModifierContact');if(t)t.textContent=typeModifEnCours==='tel'?'Modifier mon numéro':'Modifier mon e-mail';
  const s=document.getElementById('sousTitreModifierContact');if(s)s.textContent=typeModifEnCours==='tel'?'Choisis ton indicatif et saisis ton numéro de téléphone.':'Saisis ta nouvelle adresse e-mail.';
  document.getElementById('modifEtape1').style.display='none';
  document.getElementById('modifEtape2').style.display='none';
  document.getElementById('modifEtape3').style.display='block';
  const bInd=document.getElementById('blocNouvelIndicatif');if(bInd)bInd.style.display=typeModifEnCours==='tel'?'block':'none';
  const lbl=document.getElementById('labelNouvelleValeur');
  const inp=document.getElementById('nouvelleValeurContact');
  if(lbl&&inp){
    lbl.childNodes[0].nodeValue=typeModifEnCours==='tel'?'Nouveau numéro ':'Nouvel e-mail ';
    inp.type=typeModifEnCours==='tel'?'tel':'email';
    inp.placeholder=typeModifEnCours==='tel'?'Ex: 07 07 07 07 07':'nouveau@gmail.com';
    if(typeModifEnCours==='tel'){
      const sep=separerTel(localStorage.getItem('ivoirechat-tel')||'');
      const ni=document.getElementById('nouvelIndicatif');if(ni)ni.value=sep.indicatif;
      inp.value=sep.numero||'';
    }else{
      inp.value=localStorage.getItem('ivoirechat-email')||'';
    }
  }
  document.getElementById('popupModifierContact')?.classList.remove('cache');
}
function fermerModifierContact(){document.getElementById('popupModifierContact')?.classList.add('cache');}
async function verifierMdpModifier(){
  const val=(document.getElementById('nouvelleValeurContact')?.value||'').trim();
  if(typeModifEnCours==='tel'){
    const ind=document.getElementById('nouvelIndicatif')?.value||'+225';
    let num=val.replace(/[\s()-]/g,'');
    if(num.startsWith(ind))num=num.slice(ind.length);
    if(num.startsWith('0'))num=num.slice(1);
    const telComplet=num?ind+num:'';
    if(!telComplet||num.length<6){afficherMessageAuth('Saisis un numéro de téléphone valide.');return;}
    localStorage.setItem('ivoirechat-tel',telComplet);
    const c=utilisateurs.find(u=>estMonCompteUtilisateur(u));if(c){c.tel=telComplet;localStorage.setItem('ivoirechat-users',JSON.stringify(utilisateurs));}
    chargerProfil();
    try{
      if(window.ivoireDataSync?.enabled&&window.ivoireSupabase?.auth?.currentUser?.uid){
        await window.ivoireDataSync.saveProfile(window.ivoireSupabase.auth.currentUser.uid,{displayName:monNom||'Utilisateur',tel:telComplet});
      }
      afficherMessageAuth('Numéro enregistré : '+telComplet,'succes');
      fermerModifierContact();
    }catch(e){afficherMessageAuth(e?.message||'Impossible d’enregistrer le numéro.');}
    return;
  }
  if(!val||!val.includes('@')){afficherMessageAuth('Saisis une nouvelle adresse e-mail valide.');return;}
  try{await window.ivoireSupabase.modifierEmail(val);afficherMessageAuth('Un lien de confirmation a été envoyé à '+val,'succes');fermerModifierContact();}catch(e){afficherMessageAuth(window.ivoireSupabase?.messageErreur?.(e)||e?.message||'Modification impossible.');}
}
function choisirMethodeModif(m){methodeModifEnCours=m==='gmail'?'gmail':'sms';document.getElementById('btnModifSms')?.classList.toggle('actif',methodeModifEnCours==='sms');document.getElementById('btnModifGmail')?.classList.toggle('actif',methodeModifEnCours==='gmail');const tx=document.getElementById('texteCodeModif');if(tx&&codeModifEnCours)tx.textContent='Code de démonstration ('+(methodeModifEnCours==='sms'?'SMS':'Gmail')+') : '+codeModifEnCours+' — Envoi réel à venir avec Firebase.';}
function verifierCodeModifier(){verifierMdpModifier();}
function enregistrerNouvelleValeur(){verifierMdpModifier();}
// ===== NAVIGATION =====
let pageAvantNotifications='chats';
function retourNotifications(){aller(pageAvantNotifications||'chats');}
function aller(page){
 if(page==='notifications'){const active=document.querySelector('.page.actif');if(active&&active.id!=='page-notifications')pageAvantNotifications=active.id.replace('page-','');}
 if(['chats','contacts','appels','profil'].includes(page))sectionMenuActive=page;
 document.querySelectorAll('.page').forEach(p=>p.classList.remove('actif'));
 const c=document.getElementById('page-'+page);if(c)c.classList.add('actif');
 document.querySelectorAll('#navBas button').forEach(b=>b.classList.remove('nav-actif'));
 const map={chats:0,contacts:1,appels:2,profil:3,discussion:0,notifications:0,groupes:0};
 const btns=document.querySelectorAll('#navBas button');if(btns[map[page]||0])btns[map[page]||0].classList.add('nav-actif');
 const app=document.getElementById('app');
 if(app){app.classList.toggle('en-discussion',page==='discussion');app.classList.toggle('en-notifications',page==='notifications');}
 document.body.classList.toggle('en-discussion',page==='discussion');
 document.body.classList.toggle('en-notifications',page==='notifications');
 fermerMenuPrincipal();fermerMenuPlus();showStories=true;showSearch=true;scrolled=false;showFab=true;appliquerScrollUI();
 if(page==='chats'&&typeof window.rafraichirStatutsChatsCloud==='function'){window.rafraichirStatutsChatsCloud();}
 if(page==='appels'){afficherHistoriqueAppels();if(typeof window.chargerHistoriqueAppelsCloud==='function')window.chargerHistoriqueAppelsCloud().catch(()=>{});}
 if(page==='notifications')afficherNotifications();
 if(page==='profil'){chargerProfil();fermerRubriqueProfil();try{if(typeof actualiserCompteurBoutiquePro==='function')actualiserCompteurBoutiquePro();if(typeof estMonCompteProActif==='function'&&estMonCompteProActif()&&typeof chargerCommandesRecuesPro==='function')chargerCommandesRecuesPro().catch(()=>{});if(typeof actualiserTousLesBadges==='function')actualiserTousLesBadges();}catch(_){}}
}
function ouvrirMenu3Points(){fermerMenuNouveauChat();fermerMenuContactsPlus();const m=document.getElementById('menuPrincipal');if(!m)return;const dejaOuvert=!m.classList.contains('cache');m.classList.toggle('cache');if(dejaOuvert)return;const _inShop=window.djeliShopActif&&document.getElementById('reglage-boutique')&&!document.getElementById('reglage-boutique').classList.contains('cache')&&!document.getElementById('reglage-boutique').classList.contains('vue-liste');const sec=_inShop?'boutique-active':((sectionMenuActive==='chats'&&typeof ongletChatsActif!=='undefined'&&ongletChatsActif!=='chats')?ongletChatsActif:sectionMenuActive);m.querySelectorAll('[data-menu-section]').forEach(el=>el.classList.toggle('cache',el.dataset.menuSection!==sec));}
function fermerMenuPrincipal(){document.getElementById('menuPrincipal')?.classList.add('cache');}
let filtreChatsActif='tous';
function reinitialiserFiltreChats(){filtreChatsActif='tous';afficherChats();}
function toutMarquerChatsLus(){mesChats.forEach(c=>{c.nonLus=0;});sauvegarderChats();afficherChats();}
function actionMenuPrincipal(action){fermerMenuPrincipal();switch(action){
case 'chats-archives':afficherArchives();break;
case 'chats-favoris':ouvrirMessagesFavoris();break;
case 'chats-nonlus':filtreChatsActif=(filtreChatsActif==='nonlus'?'tous':'nonlus');afficherChats();break;
case 'boutiques-gerer':allerMaBoutiquePro();break;
case 'boutiques-actualiser':chargerBoutiquesPro();break;
case 'boutiques-rechercher':basculerRechercheTop(true);break;
case 'vip-info':afficherToastDjeli('Les Canaux & Groupes VIP arrivent à l’étape B !');break;
case 'chats-tout-lus':toutMarquerChatsLus();break;
case 'contacts-actualiser':demanderContacts();break;
case 'contacts-qrcode':ouvrirMonQRCode();break;
case 'contacts-bloques':aller('profil');ouvrirRubriqueProfil('bloques');break;
case 'contacts-gerer':ajouterContactManuel();break;
case 'contacts-inviter':inviterAmi();break;
case 'appels-historique':afficherHistoriqueAppels();document.getElementById('page-appels')?.scrollIntoView?.({block:'start'});break;
case 'appels-manques':afficherAppelsManques();break;
case 'appels-confidentialite':aller('profil');ouvrirRubriqueProfil('confidentialite');break;
case 'appels-effacer':ouvrirConfirmationIvoire('Effacer l’historique','Effacer tout l’historique des appels de ce compte sur cet appareil ?','Effacer',()=>{historiqueAppels=[];sauvegarderListeCompte('ivoirechat-historique-appels',historiqueAppels);afficherHistoriqueAppels();afficherToastIvoire('Historique des appels effacé.','success');});break;
case 'profil-deconnexion':deconnexion();break;
}}
function afficherAppelsManques(){const l=document.getElementById('listeHistoriqueAppels');if(!l)return;const manques=(historiqueAppels||[]).filter(a=>directionAppel(a)==='entrant'&&statutAppelManque(a));const barre='<div class="bandeau-appels-manques"><span>Filtre : <b>Appels manqués</b></span><button type="button" onclick="afficherHistoriqueAppels()">Tous les appels</button></div>';if(!manques.length){l.innerHTML=barre+'<p class="appel-vide">Aucun appel manqué pour le moment.</p>';return;}l.innerHTML=barre+manques.map(a=>{const nom=a.nom||'Contact',idx=historiqueAppels.indexOf(a);const contact=utilisateurs.find(u=>(u.nom||'').toLowerCase()===nom.toLowerCase());return `<div class="ligne-appel"><div class="wrap-avatar-appel">${avatarHTML(contact||{},nom)}<div class="icone-type-appel manque"><span class="material-icons">call_missed</span></div></div><div class="infos-appel"><b>${echapperHTML(nom)}</b><small>${a.kind==='video'?'Vidéo':'Vocal'} • Manqué • ${echapperHTML(a.heure||'')}</small></div><div class="actions-appel"><button class="btn-appel-ligne" onclick="appelerDepuisHistorique(${idx},'vocal')"><span class="material-icons">call</span></button><button class="btn-appel-ligne" onclick="appelerDepuisHistorique(${idx},'video')"><span class="material-icons">videocam</span></button></div></div>`;}).join('');const la=document.getElementById('listeAppels');if(la)la.innerHTML='';}

function ouvrirMenuDiscussion(){ouvrirMenuContextuel('discussion');}
function focusRecherche(){const inp=document.querySelector('.page.actif .barre-recherche input');if(inp)inp.focus();}
function appliquerScrollUI(){document.querySelectorAll('.wrap-recherche:not(.wrap-recherche-depliable)').forEach(w=>w.classList.toggle('cache-recherche',!showSearch));document.getElementById('storiesRow')?.classList.remove('cache-stories');document.querySelectorAll('.fab').forEach(f=>f.classList.toggle('cache-fab',!showFab));}
function gererScroll(el){const offset=el.scrollTop;const delta=offset-dernierScroll;if(Math.abs(delta)<8)return;if(delta>0&&offset>80){showFab=false;}else if(delta<0){showFab=true;}showStories=true;showSearch=offset<=5;scrolled=offset>80;appliquerScrollUI();dernierScroll=offset;}
// ===== NOTIFICATIONS =====
function cleNotifsLues(){return 'ivoirechat-notifs-lues:'+(uidCompteActif()||'local');}
function lireIdsNotifsLues(){try{return new Set(JSON.parse(localStorage.getItem(cleNotifsLues())||'[]'));}catch(_){return new Set();}}
function marquerIdsNotifsLues(ids){
 try{
  const s=lireIdsNotifsLues();
  (ids||[]).forEach(id=>{if(id)s.add(String(id));});
  localStorage.setItem(cleNotifsLues(),JSON.stringify([...s].slice(-400)));
 }catch(_){}
}
function sauverNotifications(){sauvegarderListeCompte(CLE_NOTIFICATIONS,notificationsLocales.slice(0,100));}
function ajouterNotification(type,titre,texte,meta={}){
 const p=lirePreferences();
 if((type==='message'&&!p.notifMessages)||(type==='groupe'&&!p.notifGroupes)||(type==='appel'&&!p.notifAppels))return;
 const id=meta.id||('notif-'+genererIdentifiantLocal());
 if(lireIdsNotifsLues().has(id))return;
 if((type==='message'||type==='groupe')&&meta.chatId){
  const existing=notificationsLocales.find(x=>!x.lue&&(x.type==='message'||x.type==='groupe')&&x.chatId===meta.chatId);
  if(existing){
   existing.count=meta.count?Number(meta.count):((Number(existing.count)||1)+1);
   existing.texte=existing.count>1?(existing.count+' nouveaux messages · '+String(texte||'').slice(0,120)):String(texte||'').slice(0,180);
   existing.date=meta.date||Date.now();
   if(meta.id)existing.id=meta.id;
   sauverNotifications();mettreCompteurNotifications();
   return;
  }
 }
 notificationsLocales.unshift({
  id,type,titre:String(titre||'Activité').slice(0,90),
  texte:String(texte||'').slice(0,180),
  date:meta.date||Date.now(),lue:false,
  chatId:meta.chatId||'',count:Number(meta.count)||1
 });
 notificationsLocales=notificationsLocales.slice(0,100);
 sauverNotifications();mettreCompteurNotifications();
}
function mettreCompteurNotifications(){
 const b=document.getElementById('badgeNotifications');if(!b)return;
 const n=notificationsLocales.filter(x=>!x.lue).reduce((sum,x)=>sum+Math.max(1,Number(x.count)||1),0);
 b.textContent=n>99?'99+':String(n);
 b.classList.toggle('cache',n===0);
}
async function synchroniserLectureNotification(n){
 if(!n)return true;
 const id=String(n.id||'');
 if(!id.startsWith('cloud-'))return true;
 const uid=uidCompteActif();
 if(!uid||!window.ivoireDataSync?.markNotificationRead){
  afficherMessageAuth?.('Impossible d’enregistrer la lecture : connexion Supabase indisponible.');
  return false;
 }
 try{return await window.ivoireDataSync.markNotificationRead(uid,id.slice(6))!==false;}
 catch(e){console.error('Lecture notification non enregistrée dans Supabase',e);afficherMessageAuth?.('La lecture de cette notification n’a pas pu être enregistrée. Vérifie ta connexion.');return false;}
}
async function ouvrirDestinationNotification(n){
 if(!n||n._lectureEnCours)return;
 if(!n.lue){n._lectureEnCours=true;const ok=await synchroniserLectureNotification(n);n._lectureEnCours=false;if(!ok)return;n.lue=true;marquerIdsNotifsLues([n.id]);sauverNotifications();mettreCompteurNotifications();afficherNotifications();}
 if((n.type==='message'||n.type==='groupe'||n.type==='group_added')&&(n.chatId||n.titre)){
  let idx=mesChats.findIndex(c=>(n.chatId&&c.id===n.chatId)||(c.nom===n.titre));
  if(idx<0&&n.chatId&&window.ivoireDataSync?.listMyChats){
   try{
    const uid=uidCompteActif();
    const remotes=uid?await window.ivoireDataSync.listMyChats(uid):[];
    const match=(remotes||[]).find(r=>r.id===n.chatId);
    if(match&&typeof chargerChatsCloud==='function'){await chargerChatsCloud();idx=mesChats.findIndex(c=>c.id===n.chatId);}
   }catch(_){}
  }
  if(idx>=0){ouvrirDiscussion(idx);return;}
  aller('chats');return;
 }
 if(n.type==='appel'){aller('appels');return;}
 aller('chats');
}
function groupeDateNotification(ts){
 const d=new Date(Number(ts)||Date.now()),now=new Date();
 const debut=x=>new Date(x.getFullYear(),x.getMonth(),x.getDate()).getTime();
 const diff=Math.floor((debut(now)-debut(d))/86400000);
 if(diff===0)return 'Aujourd’hui';if(diff===1)return 'Hier';if(diff<7)return 'Cette semaine';return 'Plus anciennes';
}
function iconeNotification(type){
 const k = String(type || 'message').toLowerCase();
 const paths={
  appel:'<path d="M6.6 10.8c1.4 2.8 3.8 5.1 6.6 6.6l2.2-2.2c.3-.3.7-.4 1-.2 1.1.4 2.3.6 3.6.6.6 0 1 .4 1 1V20c0 .6-.4 1-1 1C10.6 21 3 13.4 3 4c0-.6.4-1 1-1h3.5c.6 0 1 .4 1 1 0 1.2.2 2.4.6 3.6.1.3 0 .7-.2 1l-2.3 2.2z"/>',
  appel_entrant:'<path d="M6.6 10.8c1.4 2.8 3.8 5.1 6.6 6.6l2.2-2.2c.3-.3.7-.4 1-.2 1.1.4 2.3.6 3.6.6.6 0 1 .4 1 1V20c0 .6-.4 1-1 1C10.6 21 3 13.4 3 4c0-.6.4-1 1-1h3.5c.6 0 1 .4 1 1 0 1.2.2 2.4.6 3.6.1.3 0 .7-.2 1l-2.3 2.2z"/>',
  appel_manque:'<path d="M19.59 7 12 14.59 6.41 9H11V7H3v8h2v-4.59l7 7 9-9L19.59 7z"/>',
  canal:'<path d="M18 11v2h4v-2h-4zm-2 6.61c.96.71 2.21 1.65 3.2 2.39.4-.53.8-1.07 1.2-1.6-.99-.74-2.24-1.68-3.2-2.4-.4.54-.8 1.08-1.2 1.61zM20.4 5.6c-.4-.53-.8-1.07-1.2-1.6-.99.74-2.24 1.68-3.2 2.4.4.53.8 1.07 1.2 1.6.96-.72 2.21-1.65 3.2-2.4zM4 9c-1.1 0-2 .9-2 2v2c0 1.1.9 2 2 2h1v4h2v-4h1l5 3V6L8 9H4zm11.5 3c0-1.33-.58-2.53-1.5-3.35v6.69c.92-.81 1.5-2.01 1.5-3.34z"/>',
  boutique:'<path d="M20 4H4v2h16V4zm1 10v-2l-1-5H4l-1 5v2h1v6h10v-6h4v6h2v-6h1zm-9 4H6v-4h6v4z"/>',
  message:'<path d="M4 4h16a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H9l-5 3V6a2 2 0 0 1 2-2z"/>',
  groupe:'<path d="M8 12a3 3 0 1 0 0-6 3 3 0 0 0 0 6zm0 2c-3 0-6 1.5-6 3.5V20h12v-2.5C14 15.5 11 14 8 14zm8-3a3 3 0 1 0-2.8-4 4 4 0 0 1 0 8A3 3 0 0 0 16 11zm0 3c-.5 0-1 .03-1.5.1 1.5.8 2.5 1.9 2.5 3.4V20h5v-2.5c0-2-3-3.5-6-3.5z"/>'
 };
 return '<svg viewBox="0 0 24 24" aria-hidden="true">'+(paths[k]||paths.message)+'</svg>';
}
function afficherNotifications(){
 const l=document.getElementById('listeNotifications');if(!l)return;l.replaceChildren();
 if(!notificationsLocales.length){const p=document.createElement('p');p.className='vide';p.textContent='Aucune notification pour le moment.';l.appendChild(p);mettreCompteurNotifications();return;}
 // Regrouper les appels manqués par correspondant et masquer les "Appel ... entrant" obsolètes
 const missedSenders=new Set();
 const missedCountBySender=new Map();
 notificationsLocales.forEach(n=>{
  const txt=String(n.texte||'');
  const tit=String(n.titre||'');
  if(/appel/i.test(tit)&&/manqu/i.test(tit+' '+txt)){
   const sender=txt.split(/[—•-]/)[0].trim().toLowerCase()||tit.toLowerCase();
   missedSenders.add(sender);
   missedCountBySender.set(sender,(missedCountBySender.get(sender)||0)+1);
  }
 });
 const seenMissedGroup=new Set();
 const notifsAffichees=[];
 notificationsLocales.forEach(n=>{
  const tit=String(n.titre||'');
  const txt=String(n.texte||'');
  const estAppelEntrant=/appel\s+(vocal|vidéo)\s+entrant/i.test(tit);
  if(estAppelEntrant){
   const sender=(tit.split('•')[1]||'').trim().toLowerCase();
   if(sender&&missedSenders.has(sender))return;
  }
  const estManque=/appel/i.test(tit)&&/manqu/i.test(tit+' '+txt);
  if(estManque){
   const sender=txt.split(/[—•-]/)[0].trim().toLowerCase()||tit.toLowerCase();
   if(seenMissedGroup.has(sender))return;
   seenMissedGroup.add(sender);
   const cnt=missedCountBySender.get(sender)||1;
   if(cnt>1){
    const nomAff=txt.split(/[—•-]/)[0].trim()||'Contact';
    notifsAffichees.push({...n,titre:`${cnt} appels manqués`,texte:`${nomAff} — ${cnt} appels manqués`});
    return;
   }
  }
  notifsAffichees.push(n);
 });
 const groupes=new Map();
 notifsAffichees.forEach(n=>{const g=groupeDateNotification(n.date);if(!groupes.has(g))groupes.set(g,[]);groupes.get(g).push(n);});
 ['Aujourd’hui','Hier','Cette semaine','Plus anciennes'].forEach(g=>{
  const items=groupes.get(g);if(!items||!items.length)return;
  const section=document.createElement('section');section.className='groupe-notifications';
  const titre=document.createElement('h4');titre.textContent=g;section.appendChild(titre);
  items.forEach(n=>{
   const c=document.createElement('article');c.className='carte-notification'+(n.lue?' lue':'')+' type-'+(n.type||'message');
   const ic=document.createElement('span');ic.className='icone-notification';ic.innerHTML=iconeNotification(n.type);
   const contenu=document.createElement('div');contenu.className='contenu-notification';
   const entete=document.createElement('div');entete.className='entete-carte-notification';
   const t=document.createElement('b');t.textContent=n.titre;
   const point=document.createElement('i');point.className='indicateur-non-lue';point.setAttribute('aria-label',n.lue?'Lue':'Non lue');if(n.lue)point.hidden=true;
   entete.append(t,point);
   const tx=document.createElement('p');tx.textContent=n.texte;
   const d=document.createElement('small');d.textContent=new Date(n.date).toLocaleString('fr-FR',{day:'2-digit',month:'short',hour:'2-digit',minute:'2-digit'});
   contenu.append(entete,tx,d);
   const actions=document.createElement('div');actions.className='actions-notification';
   contenu.style.cursor='pointer';
   contenu.onclick=()=>ouvrirDestinationNotification(n);
   const li=document.createElement('button');li.textContent=n.lue?'Lue':'Marquer comme lue';li.disabled=!!n.lue;
   li.onclick=async(ev)=>{ev.stopPropagation();if(n.lue||n._lectureEnCours)return;n._lectureEnCours=true;li.disabled=true;const ok=await synchroniserLectureNotification(n);n._lectureEnCours=false;if(!ok){li.disabled=false;return;}n.lue=true;marquerIdsNotifsLues([n.id]);sauverNotifications();afficherNotifications();};
   const sup=document.createElement('button');sup.textContent='Supprimer';
   sup.onclick=(ev)=>{ev.stopPropagation();marquerIdsNotifsLues([n.id]);notificationsLocales=notificationsLocales.filter(x=>x.id!==n.id);sauverNotifications();afficherNotifications();};
   actions.append(li,sup);c.append(ic,contenu,actions);section.appendChild(c);
  });
  l.appendChild(section);
 });
 mettreCompteurNotifications();
}
async function toutMarquerNotificationsLues(){
 const bouton=document.querySelector('#page-notifications .lien-appels');
 if(bouton?.disabled)return false;
 if(bouton){bouton.disabled=true;bouton.textContent='Enregistrement…';}
 try{
  const uid=uidCompteActif();
  const contientCloud=notificationsLocales.some(n=>String(n.id||'').startsWith('cloud-'));
  if(contientCloud){
   if(!uid||!window.ivoireDataSync?.markNotificationsRead){afficherMessageAuth?.('Impossible d’enregistrer la lecture : connexion Supabase indisponible.');return false;}
   try{await window.ivoireDataSync.markNotificationsRead(uid);}
   catch(e){console.error('Marquage global des notifications impossible',e);afficherMessageAuth?.('Supabase n’a pas confirmé la lecture de toutes les notifications. Rien n’a été marqué localement. Vérifie ta connexion.');return false;}
  }
  const ids=notificationsLocales.map(n=>n.id);
  marquerIdsNotifsLues(ids);
  notificationsLocales.forEach(n=>n.lue=true);
  sauverNotifications();afficherNotifications();
  return true;
 }finally{if(bouton){bouton.disabled=false;bouton.textContent='Tout lire';}}
}
async function supprimerToutesNotifications(){
 if(!notificationsLocales.length)return;
 if(!(await confirmerIvoireAsync('Effacer les notifications','Effacer toutes les notifications de cet appareil ?','Effacer')))return;
 marquerIdsNotifsLues(notificationsLocales.map(n=>n.id));
 notificationsLocales=[];sauverNotifications();afficherNotifications();
 const uid=uidCompteActif();if(uid)window.ivoireDataSync?.markNotificationsRead?.(uid).catch(()=>{});
}
// ===== CHATS =====
function etatLectureCoche(c,m){
 if(m?.enCours)return {text:'◷',cls:'etat-envoye',title:'Envoi en cours…'};
 if(m?.lu)return {text:'✓✓',cls:'etat-lu',title:'Lu'};
 const sync=window.ivoireDataSync;
 let recu=false;
 if(sync?.isUserOnline){
  if(c?.estGroupe&&Array.isArray(c.members)){
   const me=typeof uidCompteActif==='function'?uidCompteActif():'';
   recu=c.members.some(id=>id&&id!==me&&sync.isUserOnline(id));
  }else if(c?.uid){
   recu=!!sync.isUserOnline(c.uid);
  }
 }
 if(recu)return {text:'✓✓',cls:'etat-recu',title:'Reçu (destinataire en ligne)'};
 return {text:'✓',cls:'etat-envoye',title:'Envoyé'};
}
function afficherChats(){
 assurerDiscussionPersonnelle();
 const liste=document.getElementById('listeChats');if(!liste)return;normaliserChats();synchroniserGroupesDansChats();sauvegarderChats();
 const bandeau=document.getElementById('bandeauFiltreChats');if(bandeau)bandeau.classList.toggle('cache',filtreChatsActif!=='nonlus');
 const items=mesChats.map((c,i)=>({c,i})).filter(x=>!x.c.archive&&!(typeof estDiscussionBoutique==='function'&&estDiscussionBoutique(x.c))&&(filtreChatsActif!=='nonlus'||Number(x.c.nonLus)>0));
 const vide=document.getElementById('chatsVide');if(vide)vide.style.display=items.length?'none':'block';
 const _sortedChats=items.sort((a,b)=>Number(!!b.c.estDiscussionPersonnelle)-Number(!!a.c.estDiscussionPersonnelle)||(Number(!!b.c.epingle)-Number(!!a.c.epingle))||(Number(b.c.updatedAt)||0)-(Number(a.c.updatedAt)||0));
 const _chatAds=(typeof pubsSponsoriseesCache!=='undefined'?pubsSponsoriseesCache:[]).filter(a=>a&&a.active&&(a.placement==='channels_list'||a.placement==='both'||a.placement==='all_placements'));
 const _chatAdHtml=(_chatAds[0]&&typeof cartePubSponsoriseeHTML==='function')?cartePubSponsoriseeHTML(_chatAds[0],'list'):'';
 const _chatRows=_sortedChats.map(({c,i},_idx)=>{const nom=c.estDiscussionPersonnelle?'Vous':(c.nom||'Contact'),dernier=c.dernier||'',heure=c.heure||'',nonLus=Number(c.nonLus)||0;const badgePro='';
 if(c.archive)return '';const contenu=c.dernierType==='photo'?'Photo':c.dernierType==='video'?'Vidéo':dernier;
 const stCoche=c.dernierMoi?etatLectureCoche(c,{lu:!!c.dernierLu}):null;const statut=stCoche?`<span class="etat-message ${stCoche.cls}" title="${stCoche.title}">${stCoche.text}</span>`:'';
 const _row=`<div class="chat ${nonLus?'chat-non-lu':''} ${c.epingle&&!c.estDiscussionPersonnelle?'chat-epingle':''}" data-chat-index="${i}" onclick="ouvrirDiscussion(${i})">${avatarHTML(c,nom)}<div class="chat-infos"><b>${echapperHTML(nom)}${badgePro}${c.epingle&&!c.estDiscussionPersonnelle?'<svg class="chat-pin-svg" viewBox="0 0 24 24" role="img" aria-label="Discussion épinglée"><path d="m16 3 5 5-4 1-3 4v4l-2 2-2-6-6-6 2-2 6 6h4l4-3z"/></svg>':''}</b><small>${c.dernierType==='photo'?'<span class="material-icons mini-media">photo</span>':c.dernierType==='video'?'<span class="material-icons mini-media">videocam</span>':''}${echapperHTML(contenu)}</small></div><div class="chat-droite"><div class="heure ${nonLus?'orange':''}">${echapperHTML(heure)}</div>${nonLus?`<span class="badge-nb">${nonLus}</span>`:statut}</div></div>`;
 return (_chatAdHtml&&_idx===2)?(_row+_chatAdHtml):_row;
 });
 if(_chatAdHtml&&_sortedChats.length>0&&_sortedChats.length<=2)_chatRows.push(_chatAdHtml);
 liste.innerHTML=_chatRows.join('');
 if(!_chatAds.length&&typeof window.ivoireDataSync?.listSponsoredAds==='function'&&!window._loadingChatAds){
   window._loadingChatAds=true;
   window.ivoireDataSync.listSponsoredAds('both').then(ads=>{if(Array.isArray(ads)&&ads.length){pubsSponsoriseesCache=ads;afficherChats();}}).catch(()=>{}).finally(()=>{window._loadingChatAds=false;});
 }
 if(typeof actualiserCompteurBoutiquePro==='function')actualiserCompteurBoutiquePro();}
function rechercherChats(txt){const t=(txt||'').toLowerCase();const liste=document.getElementById('listeChats');if(!liste)return;const f=mesChats.map((c,i)=>({c,i})).filter(x=>!(typeof estDiscussionBoutique==='function'&&estDiscussionBoutique(x.c))&&((x.c.nom||'').toLowerCase().includes(t)||(x.c.dernier||'').toLowerCase().includes(t)));liste.innerHTML=f.filter(x=>!x.c.archive).map(({c,i})=>`<div class="chat ${c.nonLus?'chat-non-lu':''}" data-chat-index="${i}" onclick="ouvrirDiscussion(${i})">${avatarHTML(c,c.nom||'Contact')}<div class="chat-infos"><b>${echapperHTML(c.nom||'Contact')}</b><small>${echapperHTML(c.dernier||'')}</small></div><div class="chat-droite"><div class="heure">${echapperHTML(c.heure||'')}</div>${c.nonLus?`<span class="badge-nb">${c.nonLus}</span>`:''}</div></div>`).join('');}
function trouverDiscussionPourUtilisateur(u){return mesChats.findIndex(c=>!c.estGroupe&&identitesEnCommun(c,u));}
function ouvrirDiscussionParNom(nom,creer=true,utilisateur=null){let idx=utilisateur?trouverDiscussionPourUtilisateur(utilisateur):-1;if(idx<0&&!utilisateur)idx=mesChats.findIndex(c=>!c.estGroupe&&(c.nom||'').toLocaleLowerCase()===String(nom||'').toLocaleLowerCase());if(idx<0&&creer){const compte=utilisateur||{};const uid=identiteUtilisateur(compte);const existant=uid?mesChats.findIndex(c=>!c.estGroupe&&identiteChat(c)===uid):-1;if(existant>=0)idx=existant;else{const nouveau={id:'chat-'+genererIdentifiantLocal(),nom:nom||compte.nom||'Contact',ownerUid:uidCompteActif(),uid:compte.uidLocal||compte.uid||'',uidLocal:compte.uidLocal||'',email:String(compte.email||'').toLowerCase(),tel:compte.tel||'',dernier:'',heure:'',updatedAt:Date.now(),nonLus:0,couleur:compte.couleur||couleurPour(nom),photoURL:compte.photoURL||'',isBoutiqueChat:!!compte.isBoutiqueChat,boutiqueShopId:compte.boutiqueShopId||'',boutiqueRole:compte.boutiqueRole||'',messages:[]};mesChats.unshift(nouveau);sauvegarderChats();idx=0;}}if(idx>=0)ouvrirDiscussion(idx);}
function ouvrirDiscussion(i){const c=mesChats[i];if(!c|| (c.ownerUid&&c.ownerUid!==uidCompteActif())){afficherToastDjeli('Cette discussion n’appartient pas à ce compte.');return;}discussionActive=i;c.nonLus=0;c.lastOpenedAt=Date.now();
 const readIds=[];
 notificationsLocales.forEach(n=>{
  if(!n.lue&&(n.type==='message'||n.type==='groupe')&&((c.id&&n.chatId===c.id)||n.titre===c.nom)){
   n.lue=true;readIds.push(n.id);
  }
 });
 try{if(readIds.length){marquerIdsNotifsLues(readIds);sauverNotifications();mettreCompteurNotifications();}}catch(e){console.warn('notif read',e);}
 try{if(typeof sauverPreferencesChatsCloud==='function')sauverPreferencesChatsCloud(mesChats);}catch(e){}
 try{sauvegarderChats();afficherChats();}catch(e){console.warn('afficherChats',e);}
 const nom=c.nom||'Contact';
 const nomDiscEl=document.getElementById('nomDisc');if(nomDiscEl){nomDiscEl.innerHTML=echapperHTML(nom);}
 try{const av=document.getElementById('avatarDisc');if(av)appliquerAvatar(av,photoPourAvatar(c),nom,c.couleur||couleurPour(nom));}catch(e){console.warn('avatarDisc',e);}
 try{const compteDest=trouverComptePourChat(c);const statutReel=compteDest?statutCompte(compteDest):(c.statut||'horsligne');const stEl=document.getElementById('statutDisc');if(stEl){stEl.textContent=libelleStatut(statutReel);stEl.className='statut-'+(statutReel||'enligne');}}catch(e){console.warn('statutDisc',e);}
 aller('discussion');
 try{afficherMessages();}catch(e){console.error('Erreur affichage messages discussion:',c?.id,e);}
}
function assurerDiscussionPersonnelle(){const uid=uidCompteActif();if(!uid)return;let c=mesChats.find(x=>x.estDiscussionPersonnelle&&x.ownerUid===uid);if(!c){c={nom:'Vous',ownerUid:uid,uid:'self-chat:'+uid,estDiscussionPersonnelle:true,dernier:'Message à vous-même',heure:'',updatedAt:Date.now(),nonLus:0,couleur:'#0b5d3b',photoURL:lireValeurCompte('ivoirechat-photo',''),messages:[]};mesChats.unshift(c);}c.nom='Vous';c.photoURL=lireValeurCompte('ivoirechat-photo','')||c.photoURL||'';c.epingle=false;}
function ouvrirMessageMoiMeme(){ouvrirEspaceNotes();}
const CLE_NOTES_PERSO='ivoirechat-notes-personnelles-v1';let notePersoEnEdition=null;
function lireNotesPerso(){try{return JSON.parse(lireValeurCompte(CLE_NOTES_PERSO,'[]'))||[];}catch(e){return [];}}
function ouvrirEspaceNotes(){const z=document.getElementById('espaceNotes');if(!z)return;z.classList.remove('cache');afficherNotesPerso('');}
function fermerEspaceNotes(){document.getElementById('espaceNotes')?.classList.add('cache');notePersoEnEdition=null;}
function enregistrerNotePerso(){const titre=document.getElementById('titreNotePerso'),texte=document.getElementById('texteNotePerso'),cat=document.getElementById('categorieNotePerso'),etat=document.getElementById('etatNotePerso');const contenu=(texte?.value||'').trim();if(!contenu){if(etat)etat.textContent='Ajoute un contenu avant d’enregistrer.';return;}const notes=lireNotesPerso();const n={id:notePersoEnEdition||('note-'+Date.now()),titre:(titre?.value||'').trim()||'Sans titre',texte:contenu,categorie:cat?.value||'Personnel',updatedAt:Date.now()};const i=notes.findIndex(x=>x.id===n.id);if(i>=0)notes[i]=n;else notes.unshift(n);sauverValeurCompte(CLE_NOTES_PERSO,JSON.stringify(notes));notePersoEnEdition=null;if(titre)titre.value='';if(texte)texte.value='';if(etat)etat.textContent='Note enregistrée sur cet appareil.';fermerEditeurNote();ouvrirRubriquePerso('notes');afficherNotesPerso(document.getElementById('rechercheNotesPerso')?.value||'');}
function afficherNotesPerso(terme=''){const el=document.getElementById('listeNotesPerso');if(!el)return;const t=String(terme||'').toLowerCase();const notes=lireNotesPerso().filter(n=>!n.supprime&&(n.titre+' '+n.texte+' '+n.categorie).toLowerCase().includes(t));const c=document.getElementById('compteurNotesPerso');if(c)c.textContent=notes.length+' note(s)';el.innerHTML=notes.length?notes.map(n=>`<article class="note-perso-carte"><div><span>${echapperHTML(n.categorie||'Personnel')}</span><b>${echapperHTML(n.titre||'Sans titre')}</b><p>${echapperHTML(n.texte||'')}</p></div><footer><button type="button" onclick="modifierNotePerso('${n.id}')"><span class="material-icons">edit</span> Modifier</button><button type="button" onclick="basculerFavoriNote('${n.id}')"><span class="material-icons">${n.favori?'star':'star_border'}</span> ${n.favori?'Favori':'Ajouter aux favoris'}</button><button type="button" onclick="supprimerNotePerso('${n.id}')"><span class="material-icons">delete_outline</span> Supprimer</button></footer></article>`).join(''):'<div class="notes-vide"><span class="material-icons">note_add</span><b>Aucune note trouvée</b><small>Crée ta première note avec le formulaire ci-dessus.</small></div>'; }
function modifierNotePerso(id){const n=lireNotesPerso().find(x=>x.id===id);if(!n)return;notePersoEnEdition=id;document.getElementById('titreNotePerso').value=n.titre||'';document.getElementById('texteNotePerso').value=n.texte||'';document.getElementById('categorieNotePerso').value=n.categorie||'Personnel';document.getElementById('etatNotePerso').textContent='Modification en cours.';ouvrirEditeurNote();document.getElementById('titreNotePerso').scrollIntoView({behavior:'smooth',block:'center'});}
function supprimerNotePerso(id){const notes=lireNotesPerso(),n=notes.find(x=>x.id===id);if(n){n.supprime=true;n.deletedAt=Date.now();sauverValeurCompte(CLE_NOTES_PERSO,JSON.stringify(notes));}afficherNotesPerso(document.getElementById('rechercheNotesPerso')?.value||'');}

function ouvrirMenuNouveauChat(){if(ongletChatsActif==='boutiques'){allerMaBoutiquePro();return;}fermerMenuPrincipal();fermerMenuContactsPlus();const menu=document.getElementById('menuNouveauChat');if(!menu)return;menu.classList.toggle('cache');}
function fermerMenuNouveauChat(){document.getElementById('menuNouveauChat')?.classList.add('cache');}
function actionMenuNouveauChat(action){fermerMenuNouveauChat();if(action==='discussion')ouvrirSelectionDestinataires();else if(action==='notes')ouvrirMessageMoiMeme();else if(action==='groupe')ouvrirCreationGroupe();}
function ouvrirSelectionDestinataires(){const el=document.getElementById('listeDestinataires');if(!el)return;contactsSelectionMulti=[];const moi=uidCompteActif();contactsDisponiblesCache=contactsSelectionnables();const recherche=document.getElementById('rechercheDestinataires');if(recherche)recherche.value='';rendreListeDestinataires('');const msg=document.getElementById('messageMulti');if(msg)msg.value='';majCompteurDestinataires();const etat=document.getElementById('etatNouvelleDiscussion');if(etat)etat.textContent='';document.getElementById('popupNouvelleDiscussion')?.classList.remove('cache');}
function carteContactHorizontale(u,i,selectionne,fonction){const nom=u.nom||'Contact';return `<button type="button" class="contact-horizontal ${selectionne?'selectionne':''}" aria-pressed="${selectionne?'true':'false'}" aria-label="${selectionne?'Désélectionner':'Sélectionner'} ${echapperHTML(nom)}" onclick="${fonction}(${i})">${avatarHTML(u,nom,'avatar-selection-contact')}<span class="contact-horizontal-nom">${echapperHTML(nom)}</span><span class="contact-horizontal-coche" aria-hidden="true">${selectionne?'✓':''}</span></button>`;}
function rendreListeDestinataires(terme=''){const el=document.getElementById('listeDestinataires');if(!el)return;const t=String(terme||'').toLowerCase();const liste=contactsDisponiblesCache.filter(({u})=>[u.nom,u.email,u.tel].some(v=>String(v||'').toLowerCase().includes(t)));el.innerHTML=liste.length?liste.map(({u,i})=>carteContactHorizontale(u,i,contactsSelectionMulti.includes(i),'basculerDestinataire')).join(''):'<div class="contacts-vide"><b>Aucun contact trouvé</b></div>';}
function filtrerDestinataires(v){rendreListeDestinataires(v);}
function majCompteurDestinataires(){const n=document.getElementById('nombreDestinataires');if(n)n.textContent=contactsSelectionMulti.length+' sélectionné(s)';}
function basculerDestinataire(i){contactsSelectionMulti=contactsSelectionMulti.includes(i)?contactsSelectionMulti.filter(x=>x!==i):[...contactsSelectionMulti,i];rendreListeDestinataires(document.getElementById('rechercheDestinataires')?.value||'');majCompteurDestinataires();}
function majSelectionDestinataires(input){basculerDestinataire(Number(input.value));}
function retirerDestinataire(i){basculerDestinataire(i);}
function fermerSelectionDestinataires(){document.getElementById('popupNouvelleDiscussion')?.classList.add('cache');}
function envoyerAuxDestinataires(){const texte=(document.getElementById('messageMulti')?.value||'').trim();const etat=document.getElementById('etatNouvelleDiscussion');if(!contactsSelectionMulti.length){if(etat)etat.textContent='Sélectionne au moins un contact.';return;}if(!texte){if(etat)etat.textContent='Écris un message avant de l’envoyer.';return;}const cibles=contactsSelectionMulti.map(i=>utilisateurs[i]).filter(Boolean);if(!cibles.length){if(etat)etat.textContent='Aucun destinataire valide.';return;}cibles.forEach(u=>{let idx=trouverDiscussionPourUtilisateur(u);if(idx<0){const nom=u.nom||'Contact';mesChats.unshift({nom,ownerUid:uidCompteActif(),uid:u.uidLocal||u.uid||'',email:u.email||'',tel:u.tel||'',dernier:'',heure:'',updatedAt:Date.now(),nonLus:0,couleur:u.couleur||couleurPour(nom),photoURL:photoUtilisateur(u),messages:[]});idx=0;}const chat=mesChats[idx];if(!chat.messages)chat.messages=[];chat.photoURL=photoUtilisateur(u)||chat.photoURL||'';chat.messages.push({id:'msg-'+genererIdentifiantLocal(),texte,moi:true,auteurUid:uidCompteActif(),heure:heureMaintenant(),timestamp:Date.now(),lu:false,envoiMultiple:true});chat.dernier=texte;chat.dernierMoi=true;chat.dernierType='texte';chat.heure=heureMaintenant();chat.updatedAt=Date.now();});sauvegarderChats();afficherChats();const m=document.getElementById('messageMulti');if(m)m.value='';fermerSelectionDestinataires();}
function ouvrirCreationGroupe(){membresSelectionGroupe=[];adminsSelectionGroupe=[];const nom=document.getElementById('nomNouveauGroupe');if(nom)nom.value='';const desc=document.getElementById('descriptionNouveauGroupe');if(desc)desc.value='';const r=document.getElementById('rechercheMembresGroupe');if(r)r.value='';const nc=document.getElementById('nomCreateurGroupe');if(nc)nc.textContent=monNom||'Moi';rendreMembresGroupe('');actualiserAdminsGroupe();document.getElementById('popupCreationGroupe')?.classList.remove('cache');}
function rendreMembresGroupe(terme=''){const el=document.getElementById('listeMembresGroupe');if(!el)return;const t=String(terme||'').toLowerCase();const liste=contactsSelectionnables().filter(({u})=>[u.nom,u.email,u.tel].some(v=>String(v||'').toLowerCase().includes(t)));el.innerHTML=liste.length?liste.map(({u,i})=>carteContactHorizontale(u,i,membresSelectionGroupe.includes(i),'basculerMembreGroupe')).join(''):'<div class="contacts-vide"><b>Aucun contact disponible</b><small>Les autres membres seront accessibles après configuration Firebase.</small></div>';}
function filtrerMembresGroupe(v){rendreMembresGroupe(v);}
function basculerMembreGroupe(i){if(membresSelectionGroupe.includes(i)){membresSelectionGroupe=membresSelectionGroupe.filter(x=>x!==i);adminsSelectionGroupe=adminsSelectionGroupe.filter(x=>x!==i);}else{membresSelectionGroupe.push(i);}rendreMembresGroupe(document.getElementById('rechercheMembresGroupe')?.value||'');actualiserAdminsGroupe();}
function majMembreGroupe(input){basculerMembreGroupe(Number(input.value));}
function actualiserAdminsGroupe(){const el=document.getElementById('listeAdminsGroupe');if(!el)return;const c=document.getElementById('compteurMembresGroupe');if(c)c.textContent=membresSelectionGroupe.length+' membre(s) sélectionné(s)';if(!membresSelectionGroupe.length){el.innerHTML='<small>Sélectionne d’abord les membres du groupe.</small>';return;}el.innerHTML=membresSelectionGroupe.map(i=>{const u=utilisateurs[i];if(!u)return '';return `<label class="admin-option"><input type="checkbox" value="${i}" ${adminsSelectionGroupe.includes(i)?'checked':''} onchange="majAdminGroupe(this)">${avatarHTML(u,u.nom||'Contact')}<span><b>${echapperHTML(u.nom||'Contact')}</b><small>Administrateur supplémentaire</small></span></label>`;}).join('');}
function majAdminGroupe(input){const i=Number(input.value);if(input.checked){if(!adminsSelectionGroupe.includes(i))adminsSelectionGroupe.push(i);}else adminsSelectionGroupe=adminsSelectionGroupe.filter(x=>x!==i);}
function fermerCreationGroupe(){document.getElementById('popupCreationGroupe')?.classList.add('cache');}
function validerCreationGroupe(){const nom=(document.getElementById('nomNouveauGroupe')?.value||'').trim();const description=(document.getElementById('descriptionNouveauGroupe')?.value||'').trim();if(!nom){afficherToastDjeli('Donne un nom au groupe.');return;}if(membresSelectionGroupe.length<2){afficherToastDjeli('Sélectionne au moins deux membres pour créer ce groupe.');return;}const membres=membresSelectionGroupe.map(i=>utilisateurs[i]).filter(Boolean).map(u=>({uid:String(u.uidLocal||u.uid||''),nom:u.nom||'Contact',email:u.email||'',photoURL:photoUtilisateur(u),role:adminsSelectionGroupe.includes(utilisateurs.indexOf(u))?'admin':'membre'}));const createur={uid:uidCompteActif(),nom:monNom||'Moi',photoURL:lireValeurCompte('ivoirechat-photo',''),role:'owner'};const groupe={id:'grp-'+genererIdentifiantLocal(),ownerUid:uidCompteActif(),nom,description,membres:[createur,...membres],admins:[createur.uid,...adminsSelectionGroupe.map(i=>String(utilisateurs[i]?.uidLocal||utilisateurs[i]?.uid||''))],createurUid:createur.uid,createdAt:Date.now(),couleur:couleurPour(nom),messages:[]};mesGroupes.unshift(groupe);sauvegarderListeCompte('ivoirechat-groupes',mesGroupes);synchroniserGroupesDansChats();sauvegarderChats();afficherChats();afficherGroupes();fermerCreationGroupe();}
function construireStoryCardData(x){
  return {
    id:x.id||'',
    auteur:x.auteur||'Contact',
    auteurUid:x.auteurUid||'',
    type:x.type||'texte',
    texte:x.texte||'',
    style:x.style?{...x.style}:null,
    question:x.question||'',
    options:Array.isArray(x.options)?[...x.options]:null,
    caption:x.caption||'',
    mediaId:x.mediaId||'',
    expireAt:Number(x.expireAt)||0
  };
}
function ouvrirStoryDepuisMessage(storyId,auteurUid){
  if(!storyId)return;
  const monUid=uidCompteActif();
  const liste=lireStoriesPourUid(auteurUid||monUid).filter(s=>Number(s.expireAt)>Date.now()&&peutVoirStory(s,monUid));
  if(liste.some(s=>s.id===storyId)){voirStory(storyId,auteurUid||monUid);}
  else afficherToastDjeli('Cette story a expiré ou n’est plus disponible.');
}
function creerElementStoryCard(sc){
  const card=document.createElement('button');
  card.type='button';
  card.className='msg-story-card';
  card.onclick=()=>ouvrirStoryDepuisMessage(sc.id,sc.auteurUid);
  const tag=document.createElement('div');
  tag.className='msg-story-tag';
  tag.innerHTML='<span class="material-icons">auto_stories</span><span>Story de '+echapperHTML(sc.auteur||'Contact')+'</span>';
  card.appendChild(tag);
  if(sc.type==='texte'){
    const box=document.createElement('div');
    box.className='msg-story-texte-card';
    box.textContent=sc.texte||'';
    const st=sc.style||{};
    box.style.background=typeof st.background==='string'?st.background:'#0b5d3b';
    box.style.color=/^#[0-9a-fA-F]{6}$/.test(st.textColor||'')?st.textColor:'#ffffff';
    box.style.fontFamily=storyFonts[st.fontFamily]||storyFonts.system;
    card.appendChild(box);
  }else if(sc.type==='sondage'){
    const box=document.createElement('div');
    box.className='msg-story-texte-card msg-story-poll-card';
    box.innerHTML='<b>'+echapperHTML(sc.question||'Sondage')+'</b><small>'+echapperHTML((sc.options||[]).join(' · '))+'</small>';
    card.appendChild(box);
  }else{
    const wrap=document.createElement('div');
    wrap.className='msg-story-media-wrap';
    wrap.textContent=sc.type==='video'?'Vidéo de story':'Photo de story';
    card.appendChild(wrap);
    if(sc.mediaId){
      lireFichierLocal(sc.mediaId).then(rec=>{
        if(!rec?.blob||!wrap.isConnected)return;
        const url=URL.createObjectURL(rec.blob);
        wrap.replaceChildren();
        const el=document.createElement(sc.type==='video'?'video':'img');
        el.src=url;
        if(sc.type==='video'){el.muted=true;el.playsInline=true;el.preload='metadata';}
        else el.alt='Story de '+(sc.auteur||'Contact');
        wrap.appendChild(el);
        if(sc.type==='video'){
          const play=document.createElement('span');play.className='msg-story-play';play.innerHTML='<span class="material-icons">play_arrow</span>';
          wrap.appendChild(play);
        }
      }).catch(()=>{});
    }
    if(sc.caption){
      const cap=document.createElement('div');cap.className='msg-story-caption';cap.textContent=sc.caption;
      card.appendChild(cap);
    }
  }
  return card;
}
function cleJourDate(ts){const d=new Date(ts);if(Number.isNaN(d.getTime()))return '';return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');}
function libelleDateDiscussion(ts){const d=new Date(ts);if(Number.isNaN(d.getTime()))return '';const auj=new Date();const d0=new Date(auj.getFullYear(),auj.getMonth(),auj.getDate());const d1=new Date(d.getFullYear(),d.getMonth(),d.getDate());const diff=Math.round((d0-d1)/86400000);if(diff===0)return 'Aujourd’hui';if(diff===1)return 'Hier';const txt=d.toLocaleDateString('fr-FR',{day:'numeric',month:'long',year:'numeric'});return txt.charAt(0).toUpperCase()+txt.slice(1);}
function afficherMessages(filtre=''){
  const box=document.getElementById('messagesBox');if(!box)return;
  box.innerHTML='';
  const c=mesChats[discussionActive];
  const msgs=((c&&c.messages)||[]).filter(m=>m&&((m.texte||'').trim().length>0||m.storyCard||m.mediaId||m.mediaUrl||m.location));
  const vide=document.getElementById('messageVide');
  if(vide){
    vide.style.display=msgs.length?'none':'block';
    const tv=document.getElementById('texteVide');
    const sv=vide.querySelector('small');
    if(!msgs.length&&c?._loadingMessages){
      if(tv)tv.textContent='Chargement des messages...';
      if(sv)sv.textContent='Un instant...';
    }else{
      if(tv)tv.textContent=typeof t==='function'?t('Aucun message pour le moment'):'Aucun message pour le moment';
      if(sv)sv.textContent='Dis bonjour';
    }
  }
  const f=(filtre||'').toLowerCase();
  let dernierJour='';
  let _icUnreadInserted=false;
  const _icUnreadTotal=f?0:msgs.filter(m=>!m.moi&&!m.lu).length;
  let _icFirstUnreadEl=null;
  msgs.filter(m=>{
    const txt=(m.texte||'').toLowerCase();
    const scTxt=(m.storyCard?.texte||m.storyCard?.question||m.storyCard?.caption||'').toLowerCase();
    return !f||txt.includes(f)||scTxt.includes(f);
  }).forEach((m)=>{
    try{
    const ts=Number(m.timestamp||m.date||0);
    if(ts>0){const jour=cleJourDate(ts);if(jour&&jour!==dernierJour){dernierJour=jour;const sep=document.createElement('div');sep.className='separateur-date-msg';const sp=document.createElement('span');sp.textContent=libelleDateDiscussion(ts);sep.appendChild(sp);box.appendChild(sep);}}
    if(!_icUnreadInserted&&_icUnreadTotal>0&&!m.moi&&!m.lu){_icUnreadInserted=true;const uSep=document.createElement('div');uSep.className='separateur-non-lus';uSep.innerHTML='<span>'+_icUnreadTotal+' message'+(_icUnreadTotal>1?'s':'')+' non lu'+(_icUnreadTotal>1?'s':'')+'</span>';box.appendChild(uSep);_icFirstUnreadEl=uSep;}
    if(!m.id)m.id='msg-'+genererIdentifiantLocal();
    const d=document.createElement('div');
    d.className='msg '+(m.moi?'envoye':'recu');
    d.dataset.messageId=m.id;
    if(m.replyTo){
      const original=(c.messages||[]).find(x=>String(x.id)===String(m.replyTo));
      const quote=document.createElement('div');
      quote.className='message-reponse-citee';
      const qAuteur=document.createElement('b');
      qAuteur.textContent=original?(original.moi?'Vous':(c.nom||'Contact')):'Message';
      const qTxt=document.createElement('span');
      qTxt.textContent=String(original?.texte||original?.mediaName||(original?.type==='audio'?'🎙️ Message vocal':'Message précédent')).slice(0,100);
      quote.appendChild(qAuteur);
      quote.appendChild(qTxt);
      if(original?.id){
        quote.onclick=(ev)=>{
          ev.stopPropagation();
          const target=box.querySelector('[data-message-id="'+CSS.escape(String(original.id))+'"]');
          if(target){target.scrollIntoView({behavior:'smooth',block:'center'});target.classList.add('msg-flash');setTimeout(()=>target.classList.remove('msg-flash'),1200);}
        };
      }
      d.appendChild(quote);
    }
    if(m.storyCard)d.appendChild(creerElementStoryCard(m.storyCard));
    const txtBrut=String(m.texte||'');
    const giftMatch=txtBrut.match(/^🎁\s*Cadeau envoyé\s*:\s*(.+?)\s*\(([^)]+)\)\s*$/i);
    if(giftMatch&&typeof trouverCadeauCatalogue==='function'){
      const gObj=trouverCadeauCatalogue(giftMatch[1]);
      const card=document.createElement('div');
      card.className='msg-cadeau-carte';
      card.innerHTML='<span class="msg-cadeau-ico">'+(gObj&&typeof cadeauSvgMarkup==='function'?cadeauSvgMarkup(gObj):'🎁')+'</span><div class="msg-cadeau-infos"><b>'+echapperHTML(giftMatch[1])+'</b><small>Cadeau envoyé • '+echapperHTML(giftMatch[2])+'</small></div>';
      d.appendChild(card);
    }else if(/^(?:📞|🎥)?\s*Appel\s+(vocal|vidéo)/iu.test(txtBrut.trim())){
      const isVid=/vidéo/i.test(txtBrut);
      let labelAppel=txtBrut.replace(/^[📞🎥]\s*/u,'').replace(/\uFFFD+/g,'').trim();
      const estNonRepondu=/manqu|sans réponse|refus/i.test(labelAppel);
      if(!m.moi&&estNonRepondu){
        labelAppel='Appel '+(isVid?'vidéo':'vocal')+' manqué';
      }
      const isMissed=/manqu/i.test(labelAppel)||(!m.moi&&estNonRepondu);
      const callCard=document.createElement('div');
      callCard.className='msg-appel-carte'+(isMissed?' is-missed':'');
      callCard.innerHTML='<span class="msg-appel-ico"><span class="material-icons">'+(isMissed?'call_missed':(isVid?'videocam':'call'))+'</span></span><div class="msg-appel-txt"><b>'+echapperHTML(labelAppel)+'</b><small>Appuyez pour rappeler</small></div>';
      callCard.onclick=(ev)=>{ev.stopPropagation();if(typeof lancerAppel==='function')lancerAppel(isVid?'video':'vocal');};
      d.appendChild(callCard);
    }else if(txtBrut.trim()&&(!m.storyCard||!m.storyOnly)){
      const contenu=document.createElement('span');
      contenu.className='contenu-message';
      const qTerm=String(filtre||'').trim();
      if(qTerm){
        const low=txtBrut.toLowerCase(), qLow=qTerm.toLowerCase();
        let pos=0, idxHit=low.indexOf(qLow,pos);
        if(idxHit===-1){contenu.textContent=txtBrut;}
        else{
          while(idxHit!==-1){
            if(idxHit>pos)contenu.appendChild(document.createTextNode(txtBrut.slice(pos,idxHit)));
            const mk=document.createElement('mark');mk.className='ic-hl';mk.textContent=txtBrut.slice(idxHit,idxHit+qTerm.length);
            contenu.appendChild(mk);
            pos=idxHit+qTerm.length;
            idxHit=low.indexOf(qLow,pos);
          }
          if(pos<txtBrut.length)contenu.appendChild(document.createTextNode(txtBrut.slice(pos)));
        }
      }else{
        contenu.textContent=txtBrut;
      }
      d.appendChild(contenu);
    }
    let _swX=0,_swY=0,_swMoved=false,_swBlocked=false;
    d.addEventListener('touchstart',(ev)=>{const t=ev.touches?.[0];if(!t)return;_swX=t.clientX;_swY=t.clientY;_swMoved=false;_swBlocked=false;},{passive:true});
    d.addEventListener('touchmove',(ev)=>{const t=ev.touches?.[0];if(!t||_swBlocked)return;if(typeof appuiLongDeclenche!=='undefined'&&appuiLongDeclenche){_swBlocked=true;d.style.transform='';return;}const dx=t.clientX-_swX,dy=t.clientY-_swY;if(Math.abs(dy)>18&&Math.abs(dy)>=Math.abs(dx)){_swBlocked=true;d.style.transform='';return;}if(dx<-16&&Math.abs(dx)>Math.abs(dy)*1.4){_swMoved=true;if(typeof annulerAppuiLong==='function')annulerAppuiLong();d.style.transform='translateX('+Math.max(-58,dx)+'px)';}},{passive:true});
    d.addEventListener('touchend',(ev)=>{const t=ev.changedTouches?.[0];const dx=t?(t.clientX-_swX):0;d.style.transform='';if(_swBlocked||(typeof appuiLongDeclenche!=='undefined'&&appuiLongDeclenche))return;if(_swMoved&&dx<-60&&typeof preparerReponseMessage==='function'){preparerReponseMessage(m);}},{passive:true});
    if(m.type==='location'&&m.location){const cartePosition=afficherCarteMessageLocalisation(m);if(cartePosition)d.appendChild(cartePosition);else{const avert=document.createElement('span');avert.className='contenu-message';avert.textContent='Position partagée (coordonnées non disponibles)';d.appendChild(avert);}}
    if((m.mediaId||m.mediaUrl)&&!m.storyCard)chargerApercuMediaMessage(d,m);
    const meta=document.createElement('span');
    meta.className='meta-message';
    meta.appendChild(document.createTextNode((m.favori?'★ ':'')+(m.modifie?'Modifié · ':'')+(m.heure||heureMaintenant())));
    if(m.moi){
      const sp=document.createElement('span');
      if(m.enCours){
        sp.className='etat-message';
        sp.title='Envoi en cours';
        sp.textContent=' …';
      }else{
        const st=etatLectureCoche(c,m);
        sp.className='etat-message '+st.cls;
        sp.title=st.title;
        sp.textContent=' '+st.text+(c.estGroupe&&m.lecteursTotal>1?' '+m.lecteursLus+'/'+m.lecteursTotal:'');
      }
      meta.appendChild(sp);
    }
    if(!m.moi&&!m.lu)d.dataset.icUnread='1';
    d.appendChild(meta);
    box.appendChild(d);
    }catch(msgErr){console.warn('Message ignoré (erreur rendu):',m?.id,msgErr);}
  });
  const _majBadgeMsgsBas=()=>{
    const btn=document.getElementById('btnDescendreMessages');
    const bdg=document.getElementById('badgeDescendreMessages');
    if(!btn)return;
    const dist=box.scrollHeight-box.scrollTop-box.clientHeight;
    const viewBottom=box.scrollTop+box.clientHeight+16;
    let unreadBelow=0, totalBelow=0;
    box.querySelectorAll('.msg').forEach(el=>{
      if(el.offsetTop>viewBottom){
        totalBelow++;
        if(el.dataset.icUnread==='1')unreadBelow++;
      }
    });
    const remaining=unreadBelow;
    if(dist<80){
      btn.classList.add('cache');
      if(bdg)bdg.classList.add('cache');
    }else{
      btn.classList.remove('cache');
      if(bdg){
        if(remaining>0){bdg.textContent=String(remaining);bdg.classList.remove('cache');}
        else bdg.classList.add('cache');
      }
    }
  };
  if(!box.__icUnreadScrollHook){
    box.__icUnreadScrollHook=true;
    box.addEventListener('scroll',_majBadgeMsgsBas,{passive:true});
  }
  if(_icFirstUnreadEl){
    box.scrollTop=Math.max(0,_icFirstUnreadEl.offsetTop-48);
  }else{
    box.scrollTop=box.scrollHeight;
  }
  setTimeout(_majBadgeMsgsBas,60);
  setTimeout(_majBadgeMsgsBas,280);
}
let _rechMsgMarks=[], _rechMsgIndex=-1;
function ouvrirRechercheDiscussion(){
 const p=document.getElementById('barreRechercheDiscussion');if(!p)return;p.classList.remove('cache');
 const r=document.getElementById('rechercheMessages');if(r){r.value='';filtrerMessagesDiscussion('');setTimeout(()=>r.focus(),60);}
}
function fermerRechercheDiscussion(){
 document.getElementById('barreRechercheDiscussion')?.classList.add('cache');
 const r=document.getElementById('rechercheMessages');if(r){r.value='';}
 _rechMsgMarks=[];_rechMsgIndex=-1;
 const c=document.getElementById('compteurRechMsg');if(c)c.textContent='';
 afficherMessages('');
}
function filtrerMessagesDiscussion(v){
 const term=String(v||'').trim();
 const box=document.getElementById('messagesBox');
 const prevScroll=box?box.scrollTop:0;
 afficherMessages(term);
 _rechMsgMarks=box?Array.from(box.querySelectorAll('mark.ic-hl')):[];
 const cpt=document.getElementById('compteurRechMsg');
 if(!term){_rechMsgIndex=-1;if(cpt)cpt.textContent='';if(box)box.scrollTop=prevScroll;return;}
 if(!_rechMsgMarks.length){_rechMsgIndex=-1;if(cpt)cpt.textContent='0 / 0';return;}
 _rechMsgIndex=_rechMsgMarks.length-1;
 majFocusRechercheDiscussion();
}
function majFocusRechercheDiscussion(){
 _rechMsgMarks.forEach((m,i)=>m.classList.toggle('actif',i===_rechMsgIndex));
 const cpt=document.getElementById('compteurRechMsg');
 if(cpt)cpt.textContent=_rechMsgMarks.length?`${_rechMsgIndex+1} / ${_rechMsgMarks.length}`:'0 / 0';
 const cur=_rechMsgMarks[_rechMsgIndex];
 if(cur)cur.scrollIntoView({behavior:'smooth',block:'center'});
}
function naviguerRechercheDiscussion(dir){
 if(!_rechMsgMarks.length)return;
 _rechMsgIndex=(_rechMsgIndex+dir+_rechMsgMarks.length)%_rechMsgMarks.length;
 majFocusRechercheDiscussion();
}
window.naviguerRechercheDiscussion=naviguerRechercheDiscussion;
let _typingEmitTimer=null;
function emettreEtatSaisie(etat){
 const c=mesChats[discussionActive],uid=uidCompteActif();
 if(c?.id&&uid&&window.ivoireDataSync?.setTypingStatus){
  window.ivoireDataSync.setTypingStatus(c.id,uid,etat,monNom||'');
 }
}
function autoAjusterChamp(inp,maxPx=140){
 if(!inp)return;
 inp.style.setProperty('height','auto','important');
 if(!inp.value){inp.style.removeProperty('height');return;}
 const target=Math.min(Math.max(inp.scrollHeight,44),maxPx);
 inp.style.setProperty('height',target+'px','important');
 inp.scrollTop=inp.scrollHeight;
}
window.autoAjusterChamp=autoAjusterChamp;
function surSaisieMessage(){
 const inp=document.getElementById('inputMsg');
 if(inp&&inp.value.trim().length>0){
  emettreEtatSaisie('typing');
  clearTimeout(_typingEmitTimer);
  _typingEmitTimer=setTimeout(()=>emettreEtatSaisie(false),2500);
 }else{
  clearTimeout(_typingEmitTimer);
  emettreEtatSaisie(false);
 }
 const mic=document.getElementById('btnMic'),env=document.getElementById('btnEnvoi');
 const aTexte=inp&&inp.value.trim().length>0;
 if(mic)mic.style.display=aTexte?'none':'flex';
 if(env)env.style.display=aTexte?'flex':'none';
 autoAjusterChamp(inp,140);
}
// Réajuste automatiquement #inputMsg même quand un texte prérempli est injecté par script
(function(){
 const hook=()=>{
  const inp=document.getElementById('inputMsg');
  if(!inp||inp.__icAutoHook)return;
  inp.__icAutoHook=true;
  const desc=Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype,'value');
  if(desc&&desc.set&&desc.get){
   Object.defineProperty(inp,'value',{
    get(){return desc.get.call(this);},
    set(v){desc.set.call(this,v);requestAnimationFrame(()=>surSaisieMessage());}
   });
  }
  inp.addEventListener('focus',()=>autoAjusterChamp(inp,140));
 };
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',hook);
 else hook();
})();
function envoyerMsg(){const chatCur=mesChats[discussionActive];if(chatCur?.bloque){afficherMessageAuth('Contact bloqué. Débloque-le dans le menu pour lui écrire.','info');return;}const inp=document.getElementById('inputMsg');if(!inp||!inp.value.trim())return;const texte=inp.value.trim();if(discussionActive<0||!mesChats[discussionActive]){afficherToastDjeli('Ouvre une discussion d’abord.');return;}const c=mesChats[discussionActive];if(c.bloque){afficherToastDjeli('Cette discussion est bloquée.');return;}if(!c.messages)c.messages=[];c.messages.push({id:'msg-'+genererIdentifiantLocal(),texte,moi:true,auteurUid:uidCompteActif(),heure:heureMaintenant(),timestamp:Date.now(),lu:false});c.dernier=texte;c.dernierMoi=true;c.dernierType='texte';c.heure=heureMaintenant();c.updatedAt=Date.now();sauvegarderChats();afficherChats();afficherMessages();inp.value='';surSaisieMessage();}
function basculerMenuPlus(){const m=document.getElementById('menuPlus');if(!m)return;m.classList.toggle('cache');}
function fermerMenuPlus(){document.getElementById('menuPlus')?.classList.add('cache');}
function ouvrirCamera(){fermerMenuPlus();document.getElementById('inputCamera')?.click();}
function ouvrirGalerie(){fermerMenuPlus();document.getElementById('inputPhotoGalerie')?.click();}
function ouvrirVideo(){fermerMenuPlus();document.getElementById('inputVideoFichier')?.click();}
function ouvrirDoc(){fermerMenuPlus();document.getElementById('inputDocFichier')?.click();}
function ouvrirAudio(){fermerMenuPlus();document.getElementById('inputAudioFichier')?.click();}
function partagerContact(){fermerMenuPlus();const zone=document.getElementById('popupContactsPartage');if(!zone)return;const liste=contactsSelectionnables();zone.innerHTML=`<div class="fond-menu-contextuel" onclick="fermerPartageContact()"></div><div class="carte-menu-contextuel"><div class="entete-menu-contextuel"><b>Partager un contact</b><button onclick="fermerPartageContact()">×</button></div>${liste.length?liste.map(({u,i})=>`<button class="action-contextuelle action-contact-partage" onclick="confirmerPartageContact(${i})">${avatarHTML(u,u.nom||'Contact')}<span class="contact-partage-txt"><b>${echapperHTML(u.nom||'Contact')}</b><small>${echapperHTML(u.pseudo?(u.pseudo.startsWith('@')?u.pseudo:'@'+u.pseudo):(u.tel||'Contact DjeliBox'))}</small></span><span class="material-icons contact-partage-ico">send</span></button>`).join(''):'<p>Aucun contact enregistré à partager sur cet appareil.</p>'}</div>`;zone.classList.remove('cache');}
function fermerPartageContact(){document.getElementById('popupContactsPartage')?.classList.add('cache');}
function confirmerPartageContact(i){const u=utilisateurs[i];if(!u||discussionActive<0)return;const infos=[u.nom||'Contact',u.tel||'',u.email||''].filter(Boolean).join(' • ');const c=mesChats[discussionActive];if(!c.messages)c.messages=[];c.messages.push({id:'msg-'+genererIdentifiantLocal(),texte:'Contact partagé : '+infos,moi:true,auteurUid:uidCompteActif(),heure:heureMaintenant(),timestamp:Date.now(),type:'contact'});c.dernier='Contact partagé : '+(u.nom||'Contact');c.dernierMoi=true;c.updatedAt=Date.now();sauvegarderChats();afficherMessages();afficherChats();fermerPartageContact();}
function afficherArchives(){const zone=document.getElementById('popupArchives');if(!zone)return;const archives=mesChats.map((c,i)=>({c,i})).filter(x=>x.c.archive);zone.innerHTML=`<div class="fond-menu-contextuel" onclick="fermerArchives()"></div><div class="carte-menu-contextuel"><div class="entete-menu-contextuel"><b>Discussions archivées</b><button onclick="fermerArchives()">×</button></div>${archives.length?archives.map(({c,i})=>`<div class="ligne-archive"><span>${echapperHTML(c.nom||'Discussion')}</span><button onclick="restaurerArchive(${i})">Restaurer</button></div>`).join(''):'<p>Aucune discussion archivée.</p>'}</div>`;zone.classList.remove('cache');}
function fermerArchives(){document.getElementById('popupArchives')?.classList.add('cache');}
function restaurerArchive(i){if(mesChats[i])mesChats[i].archive=false;sauvegarderChats();afficherChats();afficherArchives();}

function partagerLocalisation(){
 fermerMenuPlus();
 if(discussionActive<0||!mesChats[discussionActive]){afficherToastDjeli('Ouvre une discussion avant de partager ta position.');return;}
 ouvrirOptionsLocalisation();
}
function ouvrirOptionsLocalisation(){
 const zone=document.getElementById('popupLocalisation');
 if(!zone){afficherToastDjeli('Le panneau de localisation est indisponible.');return;}
 zone.classList.remove('cache');
}
function fermerOptionsLocalisation(){document.getElementById('popupLocalisation')?.classList.add('cache');}
function demanderPositionActuelle(){
 fermerOptionsLocalisation();
 if(!navigator.geolocation){afficherToastDjeli('Ce téléphone ou ce navigateur ne prend pas en charge la géolocalisation.');return;}
 if(!window.isSecureContext){afficherToastDjeli('Pour protéger ta position, ouvre DjeliBox depuis une connexion sécurisée HTTPS ou localhost.');return;}
 const bouton=document.getElementById('btnPositionActuelle');
 if(bouton){bouton.disabled=true;bouton.textContent='Localisation en cours…';}
 navigator.geolocation.getCurrentPosition(position=>{
  if(bouton){bouton.disabled=false;bouton.textContent='Partager ma position actuelle';}
  const lat=Number(position.coords.latitude),lng=Number(position.coords.longitude);
  if(!Number.isFinite(lat)||!Number.isFinite(lng)){afficherToastDjeli('La position reçue est invalide. Réessaie.');return;}
  const c=mesChats[discussionActive];if(!c){afficherToastDjeli('Cette discussion n’est plus disponible.');return;}
  if(!c.messages)c.messages=[];
  const precision=Number.isFinite(position.coords.accuracy)?Math.round(position.coords.accuracy):null;
  const msg={id:'msg-'+genererIdentifiantLocal(),texte:'Ma position actuelle',type:'location',location:{latitude:lat,longitude:lng,accuracy:precision,provider:'device',sharedAt:Date.now()},moi:true,auteurUid:uidCompteActif(),heure:heureMaintenant(),timestamp:Date.now(),lu:false};
  c.messages.push(msg);c.dernier='📍 Position partagée';c.dernierMoi=true;c.dernierType='location';c.heure=heureMaintenant();c.updatedAt=Date.now();
  sauvegarderChats();afficherMessages();afficherChats();
 },error=>{
  if(bouton){bouton.disabled=false;bouton.textContent='Partager ma position actuelle';}
  let message='Impossible de récupérer ta position. Vérifie les réglages de localisation et réessaie.';
  if(error&&error.code===1)message='Autorisation refusée. Autorise la localisation pour DjeliBox dans les réglages du téléphone.';
  else if(error&&error.code===2)message='Position indisponible. Vérifie le GPS et la connexion, puis réessaie.';
  else if(error&&error.code===3)message='La demande de localisation a expiré. Réessaie dans un endroit où le GPS capte mieux.';
  afficherToastDjeli(message);
 },{enableHighAccuracy:true,timeout:25000,maximumAge:0});
}
function afficherCarteMessageLocalisation(message){
 const loc=message.location||{};
 const lat=Number(loc.latitude),lng=Number(loc.longitude);
 if(!Number.isFinite(lat)||!Number.isFinite(lng))return null;
 const carte=document.createElement('div');carte.className='carte-position-message';
 const apercu=document.createElement('div');apercu.className='apercu-carte-position';
 const delta=0.006, bbox=[lng-delta,lat-delta,lng+delta,lat+delta].map(v=>v.toFixed(6)).join('%2C');
 const map=document.createElement('iframe');
 map.title='Carte OpenStreetMap de la position partagée';
 map.loading='lazy';map.referrerPolicy='no-referrer';
 map.src='https://www.openstreetmap.org/export/embed.html?bbox='+bbox+'&layer=mapnik&marker='+encodeURIComponent(lat+','+lng);
 map.style.cssText='display:block;width:100%;height:100%;border:0;';
 apercu.appendChild(map);
 const infos=document.createElement('div');infos.className='infos-carte-position';
 const titre=document.createElement('b');titre.textContent='Position actuelle';
 const coord=document.createElement('small');coord.textContent=lat.toFixed(5)+', '+lng.toFixed(5)+(loc.accuracy?' · précision ±'+loc.accuracy+' m':'');
 const lien=document.createElement('a');lien.href='https://www.openstreetmap.org/?mlat='+encodeURIComponent(lat)+'&mlon='+encodeURIComponent(lng)+'#map=16/'+encodeURIComponent(lat)+'/'+encodeURIComponent(lng);lien.target='_blank';lien.rel='noopener noreferrer';lien.className='ouvrir-carte-position';lien.textContent='Ouvrir la carte';
 const google=document.createElement('a');google.href='https://www.google.com/maps?q='+encodeURIComponent(lat+','+lng);google.target='_blank';google.rel='noopener noreferrer';google.className='ouvrir-carte-position';google.textContent='Google Maps';
 const attribution=document.createElement('small');attribution.textContent='Carte © OpenStreetMap';attribution.style.cssText='display:block;margin-top:5px;font-size:10px;opacity:.7';
 infos.append(titre,coord,lien,google,attribution);carte.append(apercu,infos);return carte;
}
let watchPositionId=null, lastLiveLocSentAt=0, liveLocTimer=null;
function activerPartagePositionTempsReel(){
 fermerOptionsLocalisation();
 const c=mesChats[discussionActive];
 if(!c?.id){afficherToastDjeli('Ouvre une discussion connectée avant de partager ta position en direct.');return;}
 if(!navigator.geolocation||!window.isSecureContext){afficherToastDjeli('La géolocalisation nécessite un navigateur compatible et HTTPS.');return;}
 if(watchPositionId!==null){arreterPartagePositionTempsReel();return;}
 const dureeMin=window.IVOIRECHAT_CONFIG?.QUOTAS?.DUREE_POSITION_TEMPS_REEL_MINUTES||30;
 const intervalMs=window.IVOIRECHAT_CONFIG?.QUOTAS?.INTERVALLE_POSITION_TEMPS_REEL_MS||10000;
 watchPositionId=navigator.geolocation.watchPosition(async pos=>{
  const now=Date.now();
  if(now-lastLiveLocSentAt<intervalMs)return;
  lastLiveLocSentAt=now;
  try{
   await window.ivoireDataSync.updateLiveLocation(c.id,uidCompteActif(),{latitude:pos.coords.latitude,longitude:pos.coords.longitude,accuracy:Math.round(pos.coords.accuracy||0)},dureeMin);
  }catch(e){console.warn('Maj position en direct impossible',e);}
 },err=>{
  afficherToastDjeli('Position en direct impossible : '+(err?.message||'vérifie ton GPS.'));
  arreterPartagePositionTempsReel();
 },{enableHighAccuracy:true,maximumAge:5000,timeout:20000});
 liveLocTimer=setTimeout(arreterPartagePositionTempsReel,dureeMin*60*1000);
 window.ivoireDataSync.sendMessage(c.id,{authorUid:uidCompteActif(),type:'text',text:'📍 Partage de position en direct activé ('+dureeMin+' min).'}).catch(()=>{});
}
function arreterPartagePositionTempsReel(){
 if(watchPositionId!==null){navigator.geolocation.clearWatch(watchPositionId);watchPositionId=null;}
 if(liveLocTimer){clearTimeout(liveLocTimer);liveLocTimer=null;}
 const c=mesChats[discussionActive];
 if(c?.id&&window.ivoireDataSync?.enabled)window.ivoireDataSync.stopLiveLocation(c.id,uidCompteActif()).catch(()=>{});
}
let timerRechercheLieu=null;
function rechercherLieuLocalisation(){
 fermerOptionsLocalisation();
 const p=document.getElementById('popupRechercheLieu');
 if(!p)return;
 const inp=document.getElementById('inputRechercheLieu');if(inp)inp.value='';
 const res=document.getElementById('resultatsRechercheLieu');
 if(res)res.innerHTML='<p class="note-localisation-privee">Tape au moins 2 caractères pour rechercher un lieu sur OpenStreetMap.</p>';
 p.classList.remove('cache');
 setTimeout(()=>inp?.focus(),80);
}
function fermerRechercheLieu(){document.getElementById('popupRechercheLieu')?.classList.add('cache');}
function executerRechercheLieu(val){
 clearTimeout(timerRechercheLieu);
 const box=document.getElementById('resultatsRechercheLieu');if(!box)return;
 const q=String(val||'').trim();
 if(q.length<2){box.innerHTML='<p class="note-localisation-privee">Tape au moins 2 caractères pour rechercher.</p>';return;}
 box.innerHTML='<p class="note-localisation-privee">Recherche en cours…</p>';
 timerRechercheLieu=setTimeout(async()=>{
  try{
   const lieux=await window.ivoireDataSync.searchPlacesOSM(q);
   if(!lieux.length){box.innerHTML='<p class="note-localisation-privee">Aucun lieu trouvé pour « '+echapperHTML(q)+' ».</p>';return;}
   box.innerHTML='';
   lieux.forEach(lieu=>{
    const btn=document.createElement('button');btn.type='button';btn.className='item-lieu-osm';
    btn.innerHTML='<span class="material-icons">location_on</span><div><b>'+echapperHTML(lieu.shortName)+'</b><small>'+echapperHTML(lieu.name)+'</small></div>';
    btn.onclick=async()=>{
     fermerRechercheLieu();
     const c=mesChats[discussionActive];if(!c?.id)return;
     await window.ivoireDataSync.sendMessage(c.id,{authorUid:uidCompteActif(),type:'location',text:'📍 '+lieu.shortName,location:{latitude:lieu.latitude,longitude:lieu.longitude,accuracy:null}});
    };
    box.appendChild(btn);
   });
  }catch(e){box.innerHTML='<p class="note-localisation-privee">Erreur lors de la recherche OpenStreetMap.</p>';}
 },450);
}

// ===== CONTACTS =====
let contactsTelephone=[];
function cleContactsTelephone(){return 'ivoirechat-contacts-tel:'+(uidCompteActif()||'local');}
function chargerContactsTelephoneCompte(){
 try{
  const key=cleContactsTelephone();
  const saved=JSON.parse(localStorage.getItem(key)||'null');
  if(Array.isArray(saved)){contactsTelephone=saved;return contactsTelephone;}
  const legacy=JSON.parse(localStorage.getItem('ivoirechat-contacts-tel')||'[]');
  contactsTelephone=Array.isArray(legacy)?legacy:[];
  if(uidCompteActif()&&contactsTelephone.length)localStorage.setItem(key,JSON.stringify(contactsTelephone));
 }catch(_){contactsTelephone=[];}
 return contactsTelephone;
}
function sauvegarderContactsTelephone(){
 try{const value=JSON.stringify(contactsTelephone);localStorage.setItem(cleContactsTelephone(),value);localStorage.setItem('ivoirechat-contacts-tel',value);return true;}catch(e){console.warn('Sauvegarde des contacts du téléphone impossible',e);return false;}
}
function cleUniqueContactTelephone(c){
 const normaliser=v=>String(v||'').replace(/[^0-9+]/g,'');
 const tels=(c.tel||[]).map(normaliser).filter(Boolean).sort();
 const emails=(c.email||[]).map(v=>String(v||'').trim().toLowerCase()).filter(Boolean).sort();
 if(tels.length)return 'tel:'+tels.join('|');
 if(emails.length)return 'email:'+emails.join('|');
 return 'name:'+String(c.name||'Contact').trim().toLowerCase();
}
function fusionnerContactsTelephone(nouveaux){
 const normaliserTel=v=>String(v||'').replace(/[^0-9+]/g,'');
 const normaliserEmail=v=>String(v||'').trim().toLowerCase();
 const liste=[...(contactsTelephone||[])];
 (nouveaux||[]).forEach(raw=>{
  const c={name:String(raw.name||'Contact'),tel:Array.isArray(raw.tel)?raw.tel:[],email:Array.isArray(raw.email)?raw.email:[]};
  const tels=new Set(c.tel.map(normaliserTel).filter(Boolean));
  const emails=new Set(c.email.map(normaliserEmail).filter(Boolean));
  const nom=String(c.name||'').trim().toLowerCase();
  let previous=liste.find(existing=>{
   const et=(existing.tel||[]).map(normaliserTel),ee=(existing.email||[]).map(normaliserEmail);
   return et.some(v=>tels.has(v))||ee.some(v=>emails.has(v))||(!tels.size&&!emails.size&&nom&&String(existing.name||'').trim().toLowerCase()===nom);
  });
  if(previous){
   previous.tel=[...new Set([...(previous.tel||[]),...c.tel])];
   previous.email=[...new Set([...(previous.email||[]),...c.email])];
   if(c.name&&c.name!=='Contact')previous.name=c.name;
  }else liste.push(c);
 });
 contactsTelephone=liste;sauvegarderContactsTelephone();return contactsTelephone;
}
chargerContactsTelephoneCompte();
function ouvrirMenuContactsPlus(){fermerMenuPrincipal();fermerMenuNouveauChat();const m=document.getElementById('menuContactsPlus');if(m)m.classList.toggle('cache');}
function fermerMenuContactsPlus(){document.getElementById('menuContactsPlus')?.classList.add('cache');}
function extraireCodeInvitation(raw){const txt=String(raw||'').trim();if(!txt)return '';try{if(/^(https?:|ivoirechat:)/i.test(txt)){const u=new URL(txt);const c=u.searchParams.get('invite')||u.searchParams.get('code');if(c)return c.trim().toUpperCase();}}catch(e){}const m=txt.match(/[?&](?:invite|code)=([^&#\s]+)/i);if(m)return decodeURIComponent(m[1]).trim().toUpperCase();const mCode=txt.match(/IVC-[A-Z0-9]{4,}/i);return mCode?mCode[0].toUpperCase():txt.toUpperCase();}
function codeInvitationPourCompte(u){if(!u)return '';if(u.codeInvitation)return String(u.codeInvitation).trim().toUpperCase();const uid=String(u.uidLocal||u.uid||'').trim();if(!uid)return '';return 'IVC-'+uid.replace(/[^a-z0-9]/gi,'').slice(-9).toUpperCase();}
function codeInvitationPersonnel(){const compte=compteLocalActuel();if(compte?.codeInvitation)return String(compte.codeInvitation).trim().toUpperCase();const uid=uidCompteActif()||'local';let code=String(lireValeurCompte('ivoirechat-code-invitation','')||'').trim().toUpperCase();if(!code){code='IVC-'+uid.replace(/[^a-z0-9]/gi,'').slice(-9).toUpperCase();sauverValeurCompte('ivoirechat-code-invitation',code);}if(compte&&!compte.codeInvitation){compte.codeInvitation=code;localStorage.setItem('ivoirechat-users',JSON.stringify(utilisateurs));}return code;}
function trouverCompteParCodeInvitation(raw){const code=extraireCodeInvitation(raw);if(!code)return null;return utilisateurs.find(u=>codeInvitationPourCompte(u)===code)||null;}
function lienInvitationPersonnel(){const code=codeInvitationPersonnel();if(/^https?:$/.test(location.protocol)){const u=new URL(location.href);u.search='';u.hash='';u.searchParams.set('invite',code);return u.toString();}return 'ivoirechat://invite?code='+encodeURIComponent(code);}
function texteInvitationPersonnel(){return 'Rejoins-moi sur DjeliBox !\nMon code d’invitation : '+codeInvitationPersonnel()+'\nLien : '+lienInvitationPersonnel()+'\n\nDjeliBox — Rapproche les cœurs, au-delà des frontières.';}
async function copierTexteInvitation(){const t=texteInvitationPersonnel();try{await navigator.clipboard.writeText(t);afficherToastDjeli('Invitation copiée. Tu peux maintenant la coller dans WhatsApp, SMS ou e-mail.');}catch(e){afficherZoneCopieInvitation(t);}}
function afficherZoneCopieInvitation(t){const el=document.getElementById('texteInvitationCopie');if(el){el.value=t;el.focus();el.select();}else afficherToastDjeli(t);}
async function inviterAmi(){fermerMenuContactsPlus();ouvrirInvitationAmis();}
function ouvrirInvitationAmis(){const code=codeInvitationPersonnel();const lien=lienInvitationPersonnel();let modal=document.getElementById('popupInvitationAmis');if(!modal){modal=document.createElement('div');modal.id='popupInvitationAmis';modal.className='popup cache';modal.onclick=e=>{if(e.target===modal)fermerInvitationAmis();};modal.innerHTML=`<div class="popup-carte invitation-carte"><button class="invitation-fermer" onclick="fermerInvitationAmis()" aria-label="Fermer">×</button><div class="invitation-entete"><span class="material-icons">person_add_alt_1</span><h3>Inviter à rejoindre DjeliBox</h3><p>Fais découvrir DjeliBox à tes amis.</p></div><div class="invitation-code"><small>Mon code d’invitation</small><b id="codeInvitationAffiche"></b></div><label class="invitation-lien-label">Mon lien d’invitation<textarea id="texteInvitationCopie" rows="3" readonly></textarea></label><button class="btn-gradient" onclick="partagerInvitation()"><span class="material-icons">share</span> Partager l’invitation</button><button class="btn-blanc" onclick="copierTexteInvitation()"><span class="material-icons">content_copy</span> Copier le lien et le code</button><button class="btn-blanc" onclick="ouvrirMonQRCode()"><span class="material-icons">qr_code_2</span> Afficher mon QR code</button><p class="note-prototype">Chaque compte possède son propre code et lien d’invitation. Sur cet appareil, le scan ou le lien retrouve directement ton profil ; le partage entre téléphones utilisera Firebase.</p></div>`;document.body.appendChild(modal);}modal.querySelector('#codeInvitationAffiche').textContent=code;modal.querySelector('#texteInvitationCopie').value=lien;modal.classList.remove('cache');}
function fermerInvitationAmis(){document.getElementById('popupInvitationAmis')?.classList.add('cache');}
async function partagerInvitation(){const data={title:'Rejoins DjeliBox',text:texteInvitationPersonnel()};try{if(navigator.share)await navigator.share(data);else await copierTexteInvitation();}catch(e){if(e?.name!=='AbortError')copierTexteInvitation();}}
function ouvrirMonQRCode(){const code=codeInvitationPersonnel();const payload=lienInvitationPersonnel();const pseudo=lireValeurCompte('ivoirechat-pseudo',genererPseudoLocal(monNom||'DjeliBox'));let modal=document.getElementById('popupMonQRCode');if(!modal){modal=document.createElement('div');modal.id='popupMonQRCode';modal.className='popup cache';modal.onclick=e=>{if(e.target===modal)fermerMonQRCode();};modal.innerHTML=`<div class="popup-carte qr-carte"><button class="invitation-fermer" onclick="fermerMonQRCode()" aria-label="Fermer">×</button><div class="invitation-entete"><span class="material-icons">qr_code_2</span><h3>Mon QR code DjeliBox</h3><p id="qrCodeProprietaire"></p></div><div id="qrCodeVisuel" class="qr-visuel"><span>Préparation du QR code…</span></div><b id="qrCodeIdentifiant" class="qr-code-texte"></b><button class="btn-gradient" onclick="telechargerMonQRCode()"><span class="material-icons">download</span> Enregistrer le QR code</button><button class="btn-blanc" onclick="partagerQRInvitation()"><span class="material-icons">share</span> Partager mon QR code</button><button class="btn-blanc" onclick="scannerQRInvitation()"><span class="material-icons">photo_camera</span> Scanner ou saisir un code</button><p class="note-prototype">Ce QR code est lié à ton compte unique. En le scannant (ou via ton code), tes contacts retrouvent directement ton profil.</p></div>`;document.body.appendChild(modal);}modal.classList.remove('cache');const prop=document.getElementById('qrCodeProprietaire');if(prop)prop.textContent=(monNom||'Mon compte')+' • '+pseudo;document.getElementById('qrCodeIdentifiant').textContent=code;const zone=document.getElementById('qrCodeVisuel');zone.innerHTML='';if(window.QRCode){new QRCode(zone,{text:payload,width:220,height:220,colorDark:'#17211c',colorLight:'#ffffff',correctLevel:QRCode.CorrectLevel.M});}else{zone.innerHTML='<p>La bibliothèque QR n’a pas pu être chargée. Vérifie ta connexion Internet puis réessaie.</p>';}}
function fermerMonQRCode(){document.getElementById('popupMonQRCode')?.classList.add('cache');}
function telechargerMonQRCode(){const zone=document.getElementById('qrCodeVisuel');const img=zone?.querySelector('img');const canvas=zone?.querySelector('canvas');const src=img?.src||(canvas?.toDataURL?canvas.toDataURL('image/png'):'');if(!src){afficherToastDjeli('Le QR code n’est pas encore prêt.');return;}const a=document.createElement('a');a.href=src;a.download='Mon-QR-DjeliBox.png';document.body.appendChild(a);a.click();a.remove();}
async function partagerQRInvitation(){const zone=document.getElementById('qrCodeVisuel');const canvas=zone?.querySelector('canvas');let blob=null;if(canvas)blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/png'));if(blob&&navigator.share&&navigator.canShare){const f=new File([blob],'Mon-QR-DjeliBox.png',{type:'image/png'});if(navigator.canShare({files:[f]})){try{await navigator.share({files:[f],title:'Mon QR code DjeliBox',text:'Scanne mon QR code pour recevoir mon invitation DjeliBox.'});return;}catch(e){if(e?.name==='AbortError')return;}}}telechargerMonQRCode();}
let scannerStreamIvoire=null,scannerFrameIvoire=null;
function traiterCodeInvitationRecu(raw){const code=extraireCodeInvitation(raw);if(!code){afficherToastDjeli('Code ou lien d’invitation invalide.');return;}const u=trouverCompteParCodeInvitation(code);if(!u){afficherToastDjeli('Code détecté : '+code+'\nAucun compte local ne correspond sur cet appareil (la recherche entre téléphones sera activée avec Firebase).');return;}if(!uidCompteActif()){localStorage.setItem('ivoirechat-invite-en-attente',code);basculerAuth('inscription');afficherToastDjeli('Invitation de '+(u.nom||'ce contact')+' ('+code+') détectée ! Inscris-toi pour le rejoindre.');return;}if(estMonCompteUtilisateur(u)){afficherToastDjeli('C’est ton propre code QR / code d’invitation ('+code+').');return;}fermerMonQRCode();fermerInvitationAmis();const idx=utilisateurs.indexOf(u);if(idx>=0)voirProfilContact(idx);}
function validerCodeInvitationManuel(){const inp=document.getElementById('inputCodeInvitationManuel');const val=String(inp?.value||'').trim();if(!val){afficherToastDjeli('Colle un lien ou saisis un code IVC-...');return;}fermerScannerQR();traiterCodeInvitationRecu(val);}
async function scannerQRInvitation(){let modal=document.getElementById('popupScannerQR');if(!modal){modal=document.createElement('div');modal.id='popupScannerQR';modal.className='popup cache';modal.onclick=e=>{if(e.target===modal)fermerScannerQR();};modal.innerHTML=`<div class="popup-carte qr-carte"><button class="invitation-fermer" onclick="fermerScannerQR()" aria-label="Fermer">×</button><h3>Scanner un QR code</h3><video id="videoScannerQR" autoplay playsinline></video><p id="etatScannerQR">Autorise l’accès à la caméra.</p><div class="qr-manuel-box"><label for="inputCodeInvitationManuel">Ou saisis / colle un code ou lien d’invitation</label><div class="qr-manuel-ligne"><input id="inputCodeInvitationManuel" placeholder="Code IVC-... ou e-mail (ami@gmail.com)"/><button type="button" class="btn-gradient" onclick="validerCodeInvitationManuel()">Valider</button></div></div><button class="btn-blanc" onclick="fermerScannerQR()">Fermer</button></div>`;document.body.appendChild(modal);}modal.classList.remove('cache');const inp=document.getElementById('inputCodeInvitationManuel');if(inp)inp.value='';if(!('BarcodeDetector'in window)){const et=document.getElementById('etatScannerQR');if(et)et.textContent='Caméra QR non prise en charge ici — utilise le champ ci-dessous pour entrer le code ou le lien.';return;}try{scannerStreamIvoire=await navigator.mediaDevices.getUserMedia({video:{facingMode:{ideal:'environment'}},audio:false});const video=document.getElementById('videoScannerQR');video.srcObject=scannerStreamIvoire;await video.play();const detector=new BarcodeDetector({formats:['qr_code']});const analyser=async()=>{if(modal.classList.contains('cache')||!video.videoWidth)return;try{const codes=await detector.detect(video);if(codes.length){const raw=codes[0].rawValue;document.getElementById('etatScannerQR').textContent='Code détecté !';fermerScannerQR();traiterCodeInvitationRecu(raw);return;}}catch(e){}scannerFrameIvoire=requestAnimationFrame(analyser);};analyser();}catch(e){document.getElementById('etatScannerQR').textContent='Caméra indisponible — saisis ou colle le code d’invitation ci-dessous.';}}
function fermerScannerQR(){if(scannerFrameIvoire)cancelAnimationFrame(scannerFrameIvoire);scannerFrameIvoire=null;if(scannerStreamIvoire){scannerStreamIvoire.getTracks().forEach(t=>t.stop());scannerStreamIvoire=null;}const v=document.getElementById('videoScannerQR');if(v)v.srcObject=null;document.getElementById('popupScannerQR')?.classList.add('cache');}
function ajouterContactManuel(){fermerMenuContactsPlus();fermerMenuPrincipal();const p=document.getElementById('popupAjouterContact');if(!p)return;const inp=document.getElementById('inputAjoutContact');if(inp){inp.value='';}rechercherContactAjout('');p.classList.remove('cache');setTimeout(()=>inp?.focus(),60);}
function fermerAjouterContact(){document.getElementById('popupAjouterContact')?.classList.add('cache');}
function identifiantsPublicsCompte(u){const p=preferencesPubliquesCompte(u);if(!autoriseVisibilite(u,p.privacyProfil))return 'Informations masquées';const em=autoriseVisibilite(u,p.privacyEmail)?(u.email||''):'';const tl=autoriseVisibilite(u,p.privacyTel)?(u.tel||''):'';return [em,tl].filter(Boolean).join(' • ')||'Identifiants masqués';}
function rechercherContactAjout(val){const box=document.getElementById('resultatAjoutContact');if(!box)return;const q=String(val||'').trim().toLowerCase();const dispos=utilisateurs.filter(u=>!estMonCompteUtilisateur(u)&&(u.nom||u.email||u.tel||u.uidLocal));const matches=q?dispos.filter(u=>[u.nom,u.pseudo,u.email,u.tel,u.uidLocal,u.codeInvitation].some(v=>String(v||'').toLowerCase().includes(q))):dispos.slice(0,4);if(!matches.length){box.innerHTML='<div class="ajout-vide"><b>Aucun compte trouvé sur cet appareil</b><small>Vérifie l’orthographe, scanne son QR code ou envoie-lui une invitation DjeliBox.</small></div>';return;}box.innerHTML=matches.map(u=>{const idx=utilisateurs.indexOf(u),nom=u.nom||'Contact',pseudo=u.pseudo?u.pseudo+' • ':'',st=libelleStatut(statutCompte(u));return `<div class="carte-resultat-contact">${avatarHTML(u,nom)}<div class="infos-resultat-contact"><b>${echapperHTML(nom)}</b><small>${echapperHTML(pseudo+st)}</small><small>${echapperHTML(identifiantsPublicsCompte(u))}</small></div><div class="actions-resultat-contact"><button type="button" class="btn-blanc" onclick="fermerAjouterContact();voirProfilContact(${idx})">Profil</button><button type="button" class="btn-gradient" onclick="fermerAjouterContact();ouvrirDiscussionDepuisContact(${idx})">Écrire</button></div></div>`;}).join('');}
function ouvrirMessagesFavoris(){const p=document.getElementById('popupMessagesFavoris');const box=document.getElementById('listeMessagesFavoris');if(!p||!box)return;const favs=[];mesChats.forEach((c,ci)=>{(c.messages||[]).forEach(m=>{if(m&&m.favori)favs.push({c,ci,m});});});if(!favs.length){box.innerHTML='<div class="ajout-vide"><b>Aucun message favori</b><small>Appuie longuement sur un message dans une discussion puis choisis « Ajouter aux favoris ».</small></div>';}else{box.innerHTML=favs.map(({c,ci,m})=>`<div class="carte-favori"><div><b>${echapperHTML(c.nom||'Discussion')}</b><small>${echapperHTML(m.heure||'')}</small><p>${echapperHTML(m.texte||(m.storyCard?'Story partagée':'Média'))}</p></div><div class="actions-favori"><button type="button" class="btn-gradient" onclick="fermerMessagesFavoris();ouvrirDiscussion(${ci})">Ouvrir</button><button type="button" class="btn-blanc" onclick="retirerFavoriDepuisListe(${ci},'${echapperHTML(m.id||'')}')">Retirer</button></div></div>`).join('');}p.classList.remove('cache');}
function fermerMessagesFavoris(){document.getElementById('popupMessagesFavoris')?.classList.add('cache');}
function retirerFavoriDepuisListe(ci,msgId){const c=mesChats[ci];const m=(c?.messages||[]).find(x=>x.id===msgId);if(m)m.favori=false;sauvegarderChats();if(discussionActive===ci)afficherMessages();ouvrirMessagesFavoris();}
function copierIdentifiantProfil(){const val=document.getElementById('inputIdentifiant')?.value||'';if(!val)return;navigator.clipboard?.writeText(val).then(()=>afficherToastDjeli('Identifiant copié : '+val)).catch(()=>afficherToastDjeli('Ton identifiant : '+val));}
function afficherListeContacts(){afficherContacts();}
function afficherContacts(){chargerContactsTelephoneCompte();const el=document.getElementById('listeContacts');if(!el)return;const monId=(localStorage.getItem('ivoirechat-identifiant')||'').toLowerCase(),monEmail=(localStorage.getItem('ivoirechat-email')||'').toLowerCase(),monTel=localStorage.getItem('ivoirechat-tel')||'';const liste=utilisateurs.filter(u=>{const ids=identifiantsPersonne(u);return !(ids.includes(monId)&&monId)&&!(u.email&&u.email.toLowerCase()===monEmail)&&!(u.tel&&u.tel===monTel);});const statut=document.getElementById('statutContacts');if(!liste.length){el.innerHTML='<div class="contacts-vide"><span class="material-icons">people_outline</span><b>Aucun contact pour le moment</b><small>Les contacts DjeliBox disponibles sur cet appareil apparaîtront ici.</small></div>';}else{el.innerHTML=liste.map(u=>{const nom=u.nom||'Contact',idx=utilisateurs.indexOf(u);return `<div class="chat ligne-contact"><button class="avatar-action" onclick="voirPhotoContact(${idx})" aria-label="Voir la photo">${avatarHTML(u,nom)}</button><button class="contact-identite" onclick="voirProfilContact(${idx})"><b>${echapperHTML(nom)}</b><small>${u.pseudo?echapperHTML(u.pseudo)+' • ':''}<span class="statut-${statutCompte(u)}">${echapperHTML(libelleStatut(statutCompte(u)))}</span></small></button><button class="contact-action" onclick="ouvrirDiscussionDepuisContact(${idx})" aria-label="Écrire"><span class="material-icons">chat_bubble_outline</span></button></div>`;}).join('');}const tel=document.getElementById('listeContactsTel');if(tel){tel.innerHTML=contactsTelephone.map((c,i)=>{const compte=trouverCompteParTelephone((c.tel||[])[0]||'');return `<div class="chat ligne-contact">${avatarHTML(compte||{couleur:couleurPour(c.name)},c.name)}<div class="contact-identite"><b>${echapperHTML(c.name)}</b><small>${compte?'Sur DjeliBox':echapperHTML((c.tel||[])[0]||'Non inscrit')}</small></div><button class="contact-action" onclick="agirContactTelephone(${i})"><span class="material-icons">${compte?'chat_bubble_outline':'person_add'}</span></button></div>`;}).join('');}if(statut&&contactsTelephone.length)statut.textContent=contactsTelephone.length+' contact(s) du téléphone sélectionné(s).';}
function ouvrirDiscussionDepuisContact(i){const u=utilisateurs[i];if(u)ouvrirDiscussionParNom(u.nom||'Contact',true,u);}
function voirPhotoContact(i){const u=utilisateurs[i];if(!u)return;const photo=u.photoURL||u.photo;if(photo){const w=window.open('','_blank');if(w){const im=w.document.createElement('img');im.src=photo;im.alt=u.nom||'Photo du contact';im.style.maxWidth='100%';im.style.maxHeight='90vh';w.document.body.appendChild(im);}}else afficherToastDjeli('Ce contact n’a pas encore ajouté de photo.');}
let contactProfilActifIndex=-1;
function preferencesPubliquesCompte(u){if(!u)return {...PREFERENCES_DEFAUT};const uid=String(u.uidLocal||u.uid||'').trim();let stock=u.privacySettings||{};if(uid){try{stock={...JSON.parse(localStorage.getItem(CLE_PREFERENCES+':'+uid)||'{}'),...stock};}catch(e){}}return {...PREFERENCES_DEFAUT,...stock};}
function visiteurEstContactDe(u){if(!u)return false;return mesChats.some(c=>!c.estGroupe&&!c.estDiscussionPersonnelle&&identitesEnCommun(c,u));}
function autoriseVisibilite(u,regle){if(regle==='tous')return true;if(regle==='personne')return false;if(regle==='contacts')return visiteurEstContactDe(u);return true;}
function remplirEtOuvrirProfilContact(u,fallbackChat=null){const zone=document.getElementById('popupProfilContact');if(!zone)return;const nom=(u?.nom||fallbackChat?.nom||'Contact'),av=document.getElementById('profilContactAvatar'),prefs=preferencesPubliquesCompte(u),moi=!!(u&&estMonCompteUtilisateur(u));const profilVisible=moi||autoriseVisibilite(u,prefs.privacyProfil);const photo=profilVisible?(u?photoUtilisateur(u):photoPourAvatar(fallbackChat||{})):'';if(av)appliquerAvatar(av,photo,nom,(u?.couleur||fallbackChat?.couleur||couleurPour(nom)));const titre=document.getElementById('profilContactNom');if(titre)titre.innerHTML=echapperHTML(nom);const stEl=document.getElementById('profilContactStatut');if(stEl){const statutVisible=moi||(prefs.privacyEnLigne&&autoriseVisibilite(u,prefs.privacyDernierePresence));const st=statutVisible?(u?statutCompte(u):(fallbackChat?.statut||'horsligne')):'hors ligne';stEl.textContent=statutVisible?libelleStatut(st):'Présence masquée';}const infos=document.getElementById('profilContactIdentifiants');if(infos){if(!profilVisible){infos.textContent='Informations du profil masquées par ce contact.';}else{const pseudo=u?.pseudo||'';const em=(moi||autoriseVisibilite(u,prefs.privacyEmail))?(u?.email||fallbackChat?.email||''):'';const tl=(moi||autoriseVisibilite(u,prefs.privacyTel))?(u?.tel||fallbackChat?.tel||''):'';infos.textContent=[pseudo,em,tl].filter(Boolean).join(' • ')||'Aucun identifiant affichable';}}const bio=document.getElementById('profilContactBio');if(bio){const b=profilVisible?(u?bioCompte(u):(fallbackChat?.bio||'')):'';bio.textContent=b||(profilVisible?'Aucune présentation enregistrée.':'Présentation masquée.');}const idx=u?utilisateurs.indexOf(u):-1;contactProfilActifIndex=idx;const btn=document.getElementById('btnEcrireProfilContact');if(btn)btn.classList.toggle('cache',idx<0||estMonCompteUtilisateur(u));const btnBoutique=document.getElementById('btnVoirBoutiqueProfilContact');if(btnBoutique){btnBoutique.classList.add('cache');btnBoutique.dataset.uid='';}zone.classList.remove('cache');}
function ecrireDepuisProfilContact(){if(contactProfilActifIndex<0)return;const u=utilisateurs[contactProfilActifIndex];fermerProfilContact();if(u)ouvrirDiscussionParNom(u.nom||'Contact',true,u);}
function voirProfilContact(i){const u=utilisateurs[i];if(!u)return;remplirEtOuvrirProfilContact(u,null);rafraichirProfilContactCloud(u,null);}
function actionAppelProfilContact(type){const u=utilisateurs[contactProfilActifIndex];if(!u){afficherToastDjeli('Ouvre le profil d’un contact pour lancer cette action.');return;}const idx=trouverDiscussionPourUtilisateur(u);if(idx<0){ouvrirDiscussionParNom(u.nom||'Contact',true,u);}else ouvrirDiscussion(idx);lancerAppel(type,u.nom||'Contact');}
function fermerProfilContact(){document.getElementById('popupProfilContact')?.classList.add('cache');}
function numeroComparable(v){return String(v||'').replace(/\D/g,'').replace(/^0+/,'');}
function trouverCompteParTelephone(tel){const cible=numeroComparable(tel);if(!cible)return null;return utilisateurs.find(u=>{const n=numeroComparable(u.tel||u.phone);return !!n&&(n===cible||n.endsWith(cible)||cible.endsWith(n));});}
function agirContactTelephone(i){const c=contactsTelephone[i];if(!c)return;const compte=trouverCompteParTelephone((c.tel||[])[0]||'');if(compte)ouvrirDiscussionDepuisContact(utilisateurs.indexOf(compte));else inviterContactTel(c.name,(c.tel||[])[0]||'');}
function rechercherContacts(txt){rechercherContactsUI(txt);}
function rechercherContactsUI(txt){const t=(txt||'').toLowerCase(),el=document.getElementById('listeContacts');if(!el)return;const liste=utilisateurs.filter(u=>{const moi=(u.email&&u.email.toLowerCase()===(localStorage.getItem('ivoirechat-email')||'').toLowerCase())||(u.tel&&u.tel===(localStorage.getItem('ivoirechat-tel')||''));return !moi&&[u.nom,u.email,u.tel,u.uidLocal].some(v=>String(v||'').toLowerCase().includes(t));});if(!liste.length){el.innerHTML='<div class="contacts-vide"><b>Aucun contact correspondant</b><small>Essaie avec un autre nom, e-mail ou numéro.</small></div>';return;}el.innerHTML=liste.map(u=>{const nom=u.nom||'Contact',idx=utilisateurs.indexOf(u);return `<div class="chat ligne-contact">${avatarHTML(u,nom)}<button class="contact-identite" onclick="voirProfilContact(${idx})"><b>${echapperHTML(nom)}</b><small>Sur DjeliBox</small></button><button class="contact-action" onclick="ouvrirDiscussionDepuisContact(${idx})"><span class="material-icons">chat_bubble_outline</span></button></div>`;}).join('');}
async function demanderContacts(){const statut=document.getElementById('statutContacts');if(!window.isSecureContext){if(statut)statut.textContent='Pour protéger tes données, l’accès aux contacts demande une page sécurisée (HTTPS) et un navigateur compatible.';afficherToastDjeli('L’accès aux contacts du téléphone nécessite HTTPS et une fonction de sélection compatible.');return;}
 if(!navigator.contacts?.select){if(statut)statut.textContent='Ce navigateur ne propose pas encore le sélecteur de contacts. Les contacts DjeliBox restent consultables.';afficherToastDjeli('La sélection des contacts n’est pas prise en charge dans ce navigateur. Cette fonction complète pourra être activée dans une application Android native.');return;}
 try{chargerContactsTelephoneCompte();const result=await navigator.contacts.select(['name','tel'],{multiple:true});fusionnerContactsTelephone((result||[]).map(c=>({name:(c.name||[])[0]||'Contact',tel:c.tel||[],email:c.email||[]})));afficherContacts();if(statut)statut.textContent=contactsTelephone.length+' contact(s) sélectionné(s).';}catch(e){if(statut)statut.textContent='Sélection annulée ou accès refusé. Les autres fonctions restent disponibles.';}}
// ===== STORIES : EXPERIENCE LOCALE AMELIOREE =====
let storiesLocales=[];
let storiesArchiveLocales=[];
let storyAudienceEnCours='contacts';
let storyExcludedUids=[];
let storyAllowedUids=[];
let storyPendingMedia=null;
let storyActiveIndex=0, storyTimer=null, storyObjectUrl=null, storyDebut=0, storyDuree=6000, storyElapsed=0, storyPause=false, storyPointer=null;
function sauvegarderStories(){sauvegarderListeCompte('ivoirechat-stories',storiesLocales);}
function sauvegarderStoriesPourAuteur(auteurUid,liste){
  const uid=String(auteurUid||'').trim();
  if(!uid||uid===uidCompteActif()){storiesLocales=liste;sauvegarderStories();return;}
  try{
    const brut=JSON.stringify(Array.isArray(liste)?liste:[]);
    localStorage.setItem('ivoirechat-stories:'+uid,brut);
    localStorage.setItem('ivoirechat-stories-v2:'+uid,brut);
  }catch(e){console.warn('Sauvegarde story auteur impossible',e);}
}
function lireStoriesPourUid(uid){
  const id=String(uid||'').trim();
  if(!id)return [];
  if(id===uidCompteActif())return storiesLocales;
  try{
    const brut=localStorage.getItem('ivoirechat-stories:'+id)||localStorage.getItem('ivoirechat-stories-v2:'+id)||'[]';
    const arr=JSON.parse(brut);
    return Array.isArray(arr)?arr:[];
  }catch(e){return [];}
}
function sauvegarderArchivesStories(){sauvegarderListeCompte('ivoirechat-stories-archives',storiesArchiveLocales);}
function nettoyerStories(){
  const maintenant=Date.now();
  const expirees=storiesLocales.filter(x=>Number(x.expireAt)<=maintenant);
  expirees.forEach(x=>{
    if(x.auteurUid===uidCompteActif()&&!storiesArchiveLocales.some(a=>a.id===x.id)){
      x.archivee=true;
      storiesArchiveLocales.unshift(x);
    }
  });
  storiesLocales=storiesLocales.filter(x=>Number(x.expireAt)>maintenant);
  sauvegarderStories();
  sauvegarderArchivesStories();
}
function peutVoirStory(story,viewerUid){
  if(!story)return false;
  const monUid=String(viewerUid||'').trim();
  if(!monUid)return false;
  if(story.auteurUid===monUid)return true;
  const aud=story.audience||'contacts';
  if(aud==='personne')return false;
  if(aud==='sauf')return !(Array.isArray(story.excludedUids)&&story.excludedUids.includes(monUid));
  if(aud==='selection')return Array.isArray(story.allowedUids)&&story.allowedUids.includes(monUid);
  return true;
}
function lireToutesStoriesVisibles(){
  const monUid=uidCompteActif(), maintenant=Date.now();
  const uids=new Set([monUid]);
  (utilisateurs||[]).forEach(u=>{const id=String(u.uidLocal||u.uid||'').trim();if(id)uids.add(id);});
  const resultat=[];
  uids.forEach(uid=>{
    const arr=lireStoriesPourUid(uid).filter(s=>s&&Number(s.expireAt)>maintenant&&peutVoirStory(s,monUid));
    arr.forEach(s=>resultat.push(s));
  });
  return resultat;
}
function creerConteneurStory(){
  if(document.getElementById('storyViewer'))return;
  const d=document.createElement('div');
  d.id='storyViewer';
  d.className='story-viewer cache';
  d.innerHTML=`<div class="story-viewer-carte"><div class="story-progress" id="storyProgress"></div><header><button onclick="storyPrecedente()" aria-label="Story précédente">‹</button><div class="avatar story-header-avatar" id="storyAvatarAuteur">?</div><div class="story-header-meta"><b id="storyAuteur">Ma story</b><small id="storyTemps"></small></div><button onclick="fermerStoryViewer()" aria-label="Fermer">×</button></header><div class="story-contenu" id="storyContenu"></div><div id="storyCaptionAffiche" class="story-caption cache"></div><div id="storyReactions" class="story-reactions"></div><div class="story-outils"><button type="button" id="storyBtnRepondrePrive" onclick="ouvrirReponsePriveeStory()"><span class="material-icons">reply</span> Répondre</button><button type="button" onclick="ouvrirCommentairesStory()"><span class="material-icons">chat_bubble_outline</span> Commentaires <b id="storyNbCommentaires">0</b></button><button type="button" id="storyVoirVues" onclick="ouvrirVuesStory()"><span class="material-icons">visibility</span> Vues <b id="storyNbVues">0</b></button><button type="button" onclick="partagerStoryActive()"><span class="material-icons">share</span> Partager</button></div><div class="story-bas"><button id="storySupprimer" onclick="supprimerStoryActive()"><span class="material-icons">delete_outline</span> Supprimer</button><button onclick="storySuivante()">Suivant <span class="material-icons">chevron_right</span></button></div></div>`;
  d.addEventListener('click',e=>{if(e.target===d)fermerStoryViewer();});
  const carte=d.querySelector('.story-viewer-carte');
  if(carte){
    carte.addEventListener('pointerdown',storyPointerDown);
    carte.addEventListener('pointerup',storyPointerUp);
    carte.addEventListener('pointercancel',storyPointerCancel);
    carte.addEventListener('contextmenu',e=>e.preventDefault());
  }
  document.body.appendChild(d);
}
let storyEditorStyle={background:'#0b5d3b',textColor:'#ffffff',fontFamily:'system',fontSize:30,textAlign:'center'};
const storyFonts={system:'system-ui, sans-serif',classic:'Georgia, serif',modern:'Arial, sans-serif',rounded:'Trebuchet MS, sans-serif',mono:'Courier New, monospace',elegant:'Palatino Linotype, Book Antiqua, serif'};
function creerMenuCreationStory(){
  let d=document.getElementById('storyCreateModal');
  if(d)return d;
  d=document.createElement('div');
  d.id='storyCreateModal';
  d.className='story-create-modal cache';
  d.innerHTML=`<section class="story-create-card" role="dialog" aria-modal="true" aria-labelledby="storyCreateTitle"><header><div class="story-header-left"><button type="button" id="storyBackBtn" class="story-back-btn cache" onclick="retourMenuCreationStory()" aria-label="Retour"><span class="material-icons">arrow_back</span></button><b id="storyCreateTitle">Créer une story</b></div><button type="button" onclick="fermerCreationStory()" aria-label="Fermer">×</button></header><p>Choisis le type de contenu à partager.</p><div class="story-create-options"><button type="button" onclick="choisirTypeStory('texte')"><span class="material-icons">text_fields</span><b>Texte</b><small>Écrire un statut</small></button><button type="button" onclick="choisirTypeStory('photo')"><span class="material-icons">photo_camera</span><b>Photo</b><small>Choisir une image</small></button><button type="button" onclick="choisirTypeStory('video')"><span class="material-icons">videocam</span><b>Vidéo</b><small>Choisir une vidéo</small></button><button type="button" onclick="choisirTypeStory('sondage')"><span class="material-icons">poll</span><b>Sondage</b><small>Poser une question</small></button></div><label class="story-audience-general">Qui peut voir cette story ?<select id="storyAudienceSelect" onchange="changerAudienceStory(this.value)"><option value="tous">Tout le monde</option><option value="contacts">Mes contacts</option><option value="sauf">Mes contacts sauf…</option><option value="selection">Partager uniquement avec…</option><option value="personne">Moi uniquement</option></select></label><div id="storyAudienceContactsBox" class="story-audience-contacts cache"></div><button type="button" class="story-archive-open" onclick="ouvrirArchivesStories()">Mes archives de stories</button><div id="storyTextEditor" class="story-text-editor cache"><label for="storyTextInput">Ton texte</label><textarea id="storyTextInput" maxlength="500" placeholder="Écris ta story…" oninput="actualiserApercuStory()"></textarea><small>500 caractères maximum</small><label>Fond de la story</label><div class="story-palette"><button type="button" style="--swatch:#0b5d3b" aria-label="Vert DjeliBox" onclick="choisirFondStory('#0b5d3b')"></button><button type="button" style="--swatch:#123b75" aria-label="Bleu" onclick="choisirFondStory('#123b75')"></button><button type="button" style="--swatch:#713b91" aria-label="Violet" onclick="choisirFondStory('#713b91')"></button><button type="button" style="--swatch:#b83d58" aria-label="Rose" onclick="choisirFondStory('#b83d58')"></button><button type="button" style="--swatch:#d97706" aria-label="Orange" onclick="choisirFondStory('#d97706')"></button><button type="button" style="--swatch:#171717" aria-label="Noir" onclick="choisirFondStory('#171717')"></button><button type="button" style="--swatch:linear-gradient(135deg,#0b5d3b,#123b75)" aria-label="Dégradé vert bleu" onclick="choisirFondStory('linear-gradient(135deg,#0b5d3b,#123b75)')"></button><button type="button" style="--swatch:linear-gradient(135deg,#713b91,#b83d58)" aria-label="Dégradé violet rose" onclick="choisirFondStory('linear-gradient(135deg,#713b91,#b83d58)')"></button></div><div class="story-control-grid"><label>Police<select id="storyFontSelect" onchange="actualiserStyleStory()"><option value="system">Classique</option><option value="classic">Sérif</option><option value="modern">Moderne</option><option value="rounded">Arrondie</option><option value="mono">Machine à écrire</option><option value="elegant">Élégante</option></select></label><label>Taille<select id="storySizeSelect" onchange="actualiserStyleStory()"><option value="22">Petite</option><option value="26">Moyenne</option><option value="30" selected>Grande</option><option value="36">Très grande</option><option value="42">XXL</option></select></label><label>Couleur du texte<div class="story-text-swatches" id="storyTextSwatches"><button type="button" class="actif" style="--tswatch:#ffffff" aria-label="Blanc" onclick="choisirCouleurTexteStory('#ffffff',this)"></button><button type="button" style="--tswatch:#111111" aria-label="Noir" onclick="choisirCouleurTexteStory('#111111',this)"></button><button type="button" style="--tswatch:#ffd43b" aria-label="Jaune" onclick="choisirCouleurTexteStory('#ffd43b',this)"></button><button type="button" style="--tswatch:#74c0fc" aria-label="Bleu clair" onclick="choisirCouleurTexteStory('#74c0fc',this)"></button><button type="button" style="--tswatch:#faa2c1" aria-label="Rose" onclick="choisirCouleurTexteStory('#faa2c1',this)"></button></div></label><label>Alignement<select id="storyAlignSelect" onchange="actualiserStyleStory()"><option value="left">Gauche</option><option value="center" selected>Centre</option><option value="right">Droite</option></select></label></div><div class="story-preview-label">Aperçu</div><div id="storyTextPreview" class="story-text-preview">Ta story apparaîtra ici</div><div class="story-media-preview-actions"><button type="button" class="btn-blanc" onclick="retourMenuCreationStory()">Annuler</button><button type="button" class="story-btn-publier" onclick="publierStoryTexte()">Publier la story</button></div></div><div id="storyPollEditor" class="story-text-editor cache"><label for="storyPollQuestion">Question du sondage</label><input id="storyPollQuestion" maxlength="160" placeholder="Ex. On sort ce soir ?"/><label for="storyPollOptA">Option 1</label><input id="storyPollOptA" maxlength="60" placeholder="Ex. Oui, carrément !"/><label for="storyPollOptB">Option 2</label><input id="storyPollOptB" maxlength="60" placeholder="Ex. Une prochaine fois"/><div class="story-media-preview-actions"><button type="button" class="btn-blanc" onclick="retourMenuCreationStory()">Annuler</button><button type="button" class="story-btn-publier" onclick="publierStorySondage()">Publier le sondage</button></div></div><div id="storyMediaPreviewBox" class="story-media-preview-box cache"><div class="story-preview-label">Aperçu avant publication</div><div id="storyMediaPreviewRender" class="story-media-preview-render"></div><label class="story-caption-label" for="storyCaptionInput">Légende (facultative)</label><input id="storyCaptionInput" maxlength="200" placeholder="Ajouter une légende…"/><div class="story-media-preview-actions"><button type="button" class="btn-blanc" onclick="annulerPreviewMedia()">Annuler</button><button type="button" class="story-btn-publier" onclick="publierStoryMedia()">Publier la story</button></div></div></section>`;
  d.addEventListener('click',e=>{if(e.target===d)fermerCreationStory();});
  document.body.appendChild(d);
  return d;
}
function changerAudienceStory(val){
  storyAudienceEnCours=val||'contacts';
  const box=document.getElementById('storyAudienceContactsBox');
  if(!box)return;
  if(val!=='sauf'&&val!=='selection'){box.classList.add('cache');box.innerHTML='';return;}
  const liste=contactsSelectionnables();
  if(!liste.length){
    box.innerHTML='<small class="story-audience-empty">Aucun autre compte local disponible sur cet appareil pour filtrer.</small>';
    box.classList.remove('cache');
    return;
  }
  const titre=val==='sauf'?'Masquer pour :':'Partager uniquement avec :';
  const cibleArr=val==='sauf'?storyExcludedUids:storyAllowedUids;
  box.innerHTML=`<small>${titre}</small><div class="story-audience-list">${liste.map(({u})=>{
    const id=String(u.uidLocal||u.uid||'');
    if(!id)return '';
    const checked=cibleArr.includes(id)?'checked':'';
    return `<label><input type="checkbox" value="${echapperHTML(id)}" ${checked} onchange="majAudienceContactStory('${val}',this)"><span>${echapperHTML(u.nom||'Contact')}</span></label>`;
  }).join('')}</div>`;
  box.classList.remove('cache');
}
function majAudienceContactStory(mode,input){
  const id=String(input.value||'');
  if(!id)return;
  if(mode==='sauf'){
    if(input.checked){if(!storyExcludedUids.includes(id))storyExcludedUids.push(id);}
    else storyExcludedUids=storyExcludedUids.filter(x=>x!==id);
  }else{
    if(input.checked){if(!storyAllowedUids.includes(id))storyAllowedUids.push(id);}
    else storyAllowedUids=storyAllowedUids.filter(x=>x!==id);
  }
}
function basculerEtapeStory(mode){
  const modal=document.getElementById('storyCreateModal');
  if(!modal)return;
  const estMenu=(mode==='menu');
  const titres={menu:'Créer une story',texte:'Story texte',photo:'Story photo',video:'Story vidéo',sondage:'Story sondage'};
  const titreEl=document.getElementById('storyCreateTitle');
  if(titreEl)titreEl.textContent=titres[mode]||'Créer une story';
  document.getElementById('storyBackBtn')?.classList.toggle('cache',estMenu);
  modal.querySelector('.story-create-card > p')?.classList.toggle('cache',!estMenu);
  modal.querySelector('.story-create-options')?.classList.toggle('cache',!estMenu);
  modal.querySelector('.story-archive-open')?.classList.toggle('cache',!estMenu);
  modal.querySelector('.story-create-card')?.classList.toggle('story-step-editor',!estMenu);
  document.getElementById('storyTextEditor')?.classList.toggle('cache',mode!=='texte');
  document.getElementById('storyPollEditor')?.classList.toggle('cache',mode!=='sondage');
  document.getElementById('storyMediaPreviewBox')?.classList.toggle('cache',mode!=='photo'&&mode!=='video');
}
function retourMenuCreationStory(){
  annulerPreviewMedia(false);
  basculerEtapeStory('menu');
}
function ouvrirCreationStory(){
  const d=creerMenuCreationStory();
  annulerPreviewMedia(true);
  d.classList.remove('cache');
  basculerEtapeStory('menu');
  const sel=document.getElementById('storyAudienceSelect');
  if(sel)changerAudienceStory(sel.value);
}
function fermerCreationStory(){
  annulerPreviewMedia(false);
  document.getElementById('storyCreateModal')?.classList.add('cache');
}
function choisirTypeStory(type){
  if(type==='texte'){
    annulerPreviewMedia(false);
    storyEditorStyle={background:'#0b5d3b',textColor:'#ffffff',fontFamily:'system',fontSize:30,textAlign:'center'};
    basculerEtapeStory('texte');
    actualiserApercuStory();
    document.getElementById('storyTextInput')?.focus();
    return;
  }
  if(type==='sondage'){
    annulerPreviewMedia(false);
    basculerEtapeStory('sondage');
    document.getElementById('storyPollQuestion')?.focus();
    return;
  }
  const input=document.getElementById(type==='photo'?'inputStoryPhoto':'inputStoryVideo');
  if(input)input.click();
}
function publierStorySondage(){
  const q=(document.getElementById('storyPollQuestion')?.value||'').trim();
  const a=(document.getElementById('storyPollOptA')?.value||'').trim();
  const b=(document.getElementById('storyPollOptB')?.value||'').trim();
  if(!q||!a||!b){afficherToastDjeli('Remplis la question et les deux options du sondage.');return;}
  storyAudienceEnCours=document.getElementById('storyAudienceSelect')?.value||'contacts';
  enregistrerStory({type:'sondage',question:q,options:[a,b],votes:{}});
  document.getElementById('storyPollQuestion').value='';
  document.getElementById('storyPollOptA').value='';
  document.getElementById('storyPollOptB').value='';
  fermerCreationStory();
}
function choisirFondStory(value){storyEditorStyle.background=value;actualiserApercuStory();}
function choisirCouleurTexteStory(color,btn){
  storyEditorStyle.textColor=color;
  document.querySelectorAll('#storyTextSwatches button').forEach(b=>b.classList.remove('actif'));
  if(btn)btn.classList.add('actif');
  actualiserApercuStory();
}
function actualiserStyleStory(){
  const font=document.getElementById('storyFontSelect')?.value||'system';
  storyEditorStyle.fontFamily=font;
  storyEditorStyle.fontSize=Number(document.getElementById('storySizeSelect')?.value||30);
  storyEditorStyle.textAlign=document.getElementById('storyAlignSelect')?.value||'center';
  actualiserApercuStory();
}
function actualiserApercuStory(){
  const preview=document.getElementById('storyTextPreview');
  if(!preview)return;
  const text=document.getElementById('storyTextInput')?.value.trim()||'Ta story apparaîtra ici';
  preview.textContent=text;
  preview.style.background=storyEditorStyle.background;
  preview.style.color=storyEditorStyle.textColor;
  preview.style.fontFamily=storyFonts[storyEditorStyle.fontFamily]||storyFonts.system;
  preview.style.fontSize=storyEditorStyle.fontSize+'px';
  preview.style.textAlign=storyEditorStyle.textAlign;
}
function publierStoryTexte(){
  const el=document.getElementById('storyTextInput'),texte=(el?.value||'').trim();
  if(!texte){afficherToastDjeli('Écris un texte avant de publier.');return;}
  if(texte.length>500){afficherToastDjeli('Le texte est trop long (500 caractères maximum).');return;}
  storyAudienceEnCours=document.getElementById('storyAudienceSelect')?.value||'contacts';
  enregistrerStory({type:'texte',texte,style:{...storyEditorStyle}});
  if(el)el.value='';
  fermerCreationStory();
}
async function choisirReactionStory(emoji){
  const x=(window._ivoireStoriesActives||[])[storyActiveIndex];
  if(!x)return;
  const uid=uidCompteActif();if(!uid)return;
  x.reactions=x.reactions&&typeof x.reactions==='object'?x.reactions:{};
  const retirer=x.reactions[uid]?.emoji===emoji;
  if(window.ivoireDataSync?.enabled&&window.ivoireSupabase?.auth?.currentUser){
    try{await window.ivoireDataSync.setStoryReaction(x.id,uid,retirer?'':emoji,monNom||'Moi');}
    catch(e){afficherToastDjeli('Réaction non enregistrée : '+(e?.message||'erreur Supabase'));return;}
  }
  if(retirer)delete x.reactions[uid];else x.reactions[uid]={emoji,nom:monNom||'Moi',date:Date.now()};
  const listeAuteur=lireStoriesPourUid(x.auteurUid),cible=listeAuteur.find(s=>s.id===x.id);
  if(cible){cible.reactions=x.reactions;sauvegarderStoriesPourAuteur(x.auteurUid,listeAuteur);}
  afficherReactionsStory(x);afficherStories();
}
function afficherReactionsStory(x){
  const zone=document.getElementById('storyReactions');
  if(!zone)return;
  const uid=uidCompteActif();
  const maReaction=x.reactions?.[uid]?.emoji||'';
  const r=Object.values(x.reactions||{});
  zone.innerHTML=`<div class="story-reaction-buttons">${['❤️','👍','😂','😮','👏'].map(e=>`<button type="button" class="${maReaction===e?'actif':''}" onclick="choisirReactionStory('${e}')" aria-label="Réagir ${e}">${e}</button>`).join('')}</div><small>${r.length?`Réactions (${r.length}) : `+r.map(v=>echapperHTML(v.nom||'Utilisateur')+' '+v.emoji).join(' · '):'Aucune réaction pour le moment'}</small>`;
}
async function traiterFichierStory(e,type){
  const f=e.target.files?.[0];
  if(!f)return;
  const mimeOK=type==='photo'?f.type.startsWith('image/'):f.type.startsWith('video/');
  if(!mimeOK){afficherToastDjeli('Le fichier choisi ne correspond pas au type demandé.');e.target.value='';return;}
  const limite=type==='video'?30*1024*1024:10*1024*1024;
  if(f.size>limite){afficherToastDjeli(type==='video'?'La vidéo dépasse 30 Mo.':'La photo dépasse 10 Mo.');e.target.value='';return;}
  let url='';
  if(type==='photo'){
    try{
      url=await new Promise((resolve,reject)=>{
        const reader=new FileReader();
        reader.onload=()=>resolve(String(reader.result||''));
        reader.onerror=()=>reject(new Error('Lecture photo impossible'));
        reader.readAsDataURL(f);
      });
    }catch(_err){
      url=URL.createObjectURL(f);
    }
  }else{
    url=URL.createObjectURL(f);
    const vTest=document.createElement('video');
    vTest.preload='metadata';
    vTest.src=url;
    const duree=await new Promise(resolve=>{
      vTest.addEventListener('loadedmetadata',()=>resolve(vTest.duration||0),{once:true});
      vTest.addEventListener('error',()=>resolve(0),{once:true});
      setTimeout(()=>resolve(0),2500);
    });
    if(Number.isFinite(duree)&&duree>60){
      URL.revokeObjectURL(url);
      e.target.value='';
      afficherToastDjeli('La vidéo dépasse 60 secondes. Choisis un clip plus court.');
      return;
    }
  }
  annulerPreviewMedia(false);
  storyPendingMedia={file:f,type,url};
  const modal=creerMenuCreationStory();
  modal.classList.remove('cache');
  document.getElementById('storyTextEditor')?.classList.add('cache');
  const box=document.getElementById('storyMediaPreviewBox');
  const render=document.getElementById('storyMediaPreviewRender');
  const cap=document.getElementById('storyCaptionInput');
  if(cap)cap.value='';
  if(render){
    render.replaceChildren();
    if(type==='photo'){
      const img=document.createElement('img');
      img.src=url;
      img.alt='Aperçu photo';
      render.appendChild(img);
    }else{
      const vid=document.createElement('video');
      vid.src=url;
      vid.controls=true;
      vid.playsInline=true;
      render.appendChild(vid);
    }
  }
  basculerEtapeStory(type==='video'?'video':'photo');
  e.target.value='';
}
function annulerPreviewMedia(cacher=true){
  if(storyPendingMedia?.url&&storyPendingMedia.url.startsWith('blob:')){try{URL.revokeObjectURL(storyPendingMedia.url);}catch(_e){}}
  storyPendingMedia=null;
  const render=document.getElementById('storyMediaPreviewRender');
  if(render)render.replaceChildren();
  const box=document.getElementById('storyMediaPreviewBox');
  if(box&&cacher)box.classList.add('cache');
  if(cacher)basculerEtapeStory('menu');
}
async function compresserImageStory(file){
  if(!file||!file.type.startsWith('image/')||file.size<250*1024)return file;
  try{
    const bmpUrl=URL.createObjectURL(file);
    const img=new Image();
    await new Promise((res,rej)=>{img.onload=res;img.onerror=rej;img.src=bmpUrl;});
    const maxDim=1280;
    let w=img.naturalWidth||img.width, h=img.naturalHeight||img.height;
    if(w>maxDim||h>maxDim){const ratio=Math.min(maxDim/w,maxDim/h);w=Math.round(w*ratio);h=Math.round(h*ratio);}
    const canvas=document.createElement('canvas');canvas.width=w;canvas.height=h;
    canvas.getContext('2d').drawImage(img,0,0,w,h);
    URL.revokeObjectURL(bmpUrl);
    const blob=await new Promise(res=>canvas.toBlob(res,'image/jpeg',0.82));
    if(blob&&blob.size<file.size)return new File([blob],(file.name||'story').replace(/\.[^.]+$/,'')+'.jpg',{type:'image/jpeg'});
  }catch(_e){}
  return file;
}
async function publierStoryMedia(){
  if(!storyPendingMedia?.file)return;
  const {file,type}=storyPendingMedia;
  const finalFile=type==='photo'?await compresserImageStory(file):file;
  const caption=(document.getElementById('storyCaptionInput')?.value||'').trim().slice(0,200);
  const mediaId='story-media-'+Date.now().toString(36)+'-'+Math.random().toString(36).slice(2,7);
  try{
    await stockerFichierLocal(finalFile,{id:mediaId,nom:finalFile.name||'Story',type:'story-'+type,taille:finalFile.size,date:new Date().toISOString()});
    storyAudienceEnCours=document.getElementById('storyAudienceSelect')?.value||'contacts';
    enregistrerStory({type,mediaId,nom:finalFile.name||'Story',caption});
    fermerCreationStory();
  }catch(err){
    console.error(err);
    afficherToastDjeli('Impossible d’enregistrer ce média sur cet appareil. Vérifie l’espace disponible.');
  }
}
function enregistrerStory(data){
  const story={
    ...data,
    id:'story-'+Date.now().toString(36)+'-'+Math.random().toString(36).slice(2,6),
    auteur:monNom||'Moi',
    auteurUid:uidCompteActif(),
    audience:storyAudienceEnCours||'contacts',
    excludedUids:storyAudienceEnCours==='sauf'?[...storyExcludedUids]:[],
    allowedUids:storyAudienceEnCours==='selection'?[...storyAllowedUids]:[],
    createdAt:Date.now(),
    expireAt:Date.now()+24*60*60*1000,
    vues:[],
    reactions:{},
    commentaires:[],
    partages:0
  };
  storiesLocales.unshift(story);
  sauvegarderStories();
  afficherStories();
  // Story enregistrée
}
async function afficherStories(){
  nettoyerStories();
  document.querySelectorAll('#storiesRow [data-preview-url]').forEach(el=>{
    if(el.dataset.previewUrl){URL.revokeObjectURL(el.dataset.previewUrl);el.dataset.previewUrl='';}
  });
  const row=document.getElementById('storiesRow');
  if(!row)return;
  const monUid=uidCompteActif();
  const toutes=lireToutesStoriesVisibles();
  const parAuteur=new Map();
  toutes.forEach(s=>{
    const key=s.auteurUid||'autre';
    if(!parAuteur.has(key))parAuteur.set(key,[]);
    parAuteur.get(key).push(s);
  });
  let html=`<div class="story" onclick="ouvrirCreationStory()"><div class="cercle-story moi"><span class="material-icons">add</span></div><small>Ma story</small></div>`;
  const groupes=[];
  if(parAuteur.has(monUid)){groupes.push({uid:monUid,moi:true,liste:parAuteur.get(monUid)});parAuteur.delete(monUid);}
  parAuteur.forEach((liste,uid)=>groupes.push({uid,moi:false,liste}));
  const storyAds = await chargerPubsStoriesActives();
  let adRingIdx = 0;
  const ringAdHtml = (ad) => {
    const img = ad.imageUrl
      ? `<img src="${echapperHTML(ad.imageUrl)}" alt="Sponsorisé"/>`
      : `<span class="material-icons" style="color:#FF7A00">campaign</span>`;
    return `<div class="story story-pub-ring" onclick="ouvrirStoryPubDirecte('${echapperHTML(ad.id)}')"><div class="cercle-story story-pub-anneau">${img}<span class="story-pub-pill">Pub</span></div><small class="story-pub-label">Sponsorisé</small></div>`;
  };
  groupes.forEach((g,idx)=>{
    const liste=g.liste.sort((a,b)=>a.createdAt-b.createdAt);
    const derniere=liste[liste.length-1];
    const toutesVues=liste.every(s=>Array.isArray(s.vues)&&s.vues.includes(monUid));
    const nomAffiche=g.moi?`Ma story (${liste.length})`:(derniere.auteur||'Contact');
    html+=`<div class="story" onclick="voirStory('${derniere.id}','${echapperHTML(g.uid)}')"><div class="cercle-story story-publiee ${toutesVues?'story-vue':''}" id="storyAvatarPreview_${idx}"><span class="material-icons">${derniere.type==='texte'?'text_fields':derniere.type==='sondage'?'poll':derniere.type==='video'?'videocam':'photo'}</span></div><small>${echapperHTML(nomAffiche)}</small></div>`;
    g.derniere=derniere;
    g.elId='storyAvatarPreview_'+idx;
    if (storyAds.length && (idx + 1) % 3 === 0) {
      html += ringAdHtml(storyAds[adRingIdx % storyAds.length]);
      adRingIdx++;
    }
  });
  if (storyAds.length && adRingIdx === 0) {
    html += ringAdHtml(storyAds[0]);
  }
  row.innerHTML=html;
  for(const g of groupes){
    const av=document.getElementById(g.elId);
    const derniere=g.derniere;
    if(!av||!derniere)continue;
    if(derniere.type==='texte'||derniere.type==='sondage'){
      av.innerHTML=`<span class="story-mini-texte" style="background:${(derniere.style?.background||'#0b5d3b').replace(/"/g,'')}">${echapperHTML((derniere.type==='sondage'?derniere.question:derniere.texte||'').slice(0,28))}</span>`;
    }else if(derniere.type==='photo'&&(derniere.mediaUrl||derniere.mediaId)){
      try{
        let url=derniere.mediaUrl||'';
        if(!url&&derniere.mediaId){const rec=await lireFichierLocal(derniere.mediaId);if(rec?.blob){url=URL.createObjectURL(rec.blob);av.dataset.previewUrl=url;}}
        if(url){
          av.innerHTML=`<img src="${echapperHTML(url)}" alt="Aperçu story"><span class="story-mini-badge">${Object.keys(derniere.reactions||{}).length?'♥':''}</span>`;
        }
      }catch(e){console.warn('Aperçu story indisponible',e);}
    }else if(derniere.type==='video'&&(derniere.mediaUrl||derniere.mediaId)){
      if(derniere.mediaUrl&&!derniere.mediaId){
        av.innerHTML=`<video src="${echapperHTML(derniere.mediaUrl)}#t=0.1" muted playsinline preload="metadata" style="width:100%;height:100%;object-fit:cover"></video><span class="story-mini-badge">▶</span>`;
      }else
      try{
        const rec=await lireFichierLocal(derniere.mediaId);
        if(rec?.blob){
          const url=URL.createObjectURL(rec.blob),video=document.createElement('video');
          video.muted=true;video.playsInline=true;video.preload='metadata';video.src=url;
          await new Promise(resolve=>{video.addEventListener('loadeddata',resolve,{once:true});video.addEventListener('error',resolve,{once:true});setTimeout(resolve,1800);});
          if(video.videoWidth&&video.videoHeight){
            const canvas=document.createElement('canvas');canvas.width=120;canvas.height=120;
            const ctx=canvas.getContext('2d'),scale=Math.max(120/video.videoWidth,120/video.videoHeight),w=video.videoWidth*scale,h=video.videoHeight*scale;
            ctx.drawImage(video,(120-w)/2,(120-h)/2,w,h);
            av.innerHTML=`<img src="${canvas.toDataURL('image/jpeg',.72)}" alt="Aperçu vidéo"><span class="story-mini-badge">▶</span>`;
          }else av.innerHTML='<span class="material-icons">play_circle_filled</span><span class="story-mini-badge">VIDÉO</span>';
          URL.revokeObjectURL(url);
        }
      }catch(e){av.innerHTML='<span class="material-icons">play_circle_filled</span><span class="story-mini-badge">VIDÉO</span>';}
    }
  }
}

function ouvrirStoryPubDirecte(adId){
  const ad=(storiesAdsCache||[]).find(a=>String(a.id)===String(adId));
  if(!ad)return;
  window._ivoireStoriesActives=[{
    id:'ad-story-'+ad.id,
    adId:ad.id,
    isSponsoredAd:true,
    auteur:ad.title||'Sponsorisé',
    subtitle:ad.subtitle||'',
    ctaLabel:ad.ctaLabel||'Découvrir',
    targetUrl:ad.targetUrl||'',
    shopOwnerId:ad.shopOwnerId||'',
    ownerId:ad.ownerId||'',
    imageUrl:ad.imageUrl||'',
    type:'ad',
    expireAt:Date.now()+86400000
  }];
  storyActiveIndex=0;
  creerConteneurStory();
  afficherStoryActive();
}
window.ouvrirStoryPubDirecte=ouvrirStoryPubDirecte;

async function chargerPubsStoriesActives(){
  if(!storiesAdsCache.length){
    try{const loc=JSON.parse(localStorage.getItem('ivoirechat-stories-ads-cache')||'[]');if(Array.isArray(loc)&&loc.length)storiesAdsCache=loc;}catch(_){}
  }
  if(!window.ivoireDataSync?.listSponsoredAds)return storiesAdsCache||[];
  try{
    const ads=await window.ivoireDataSync.listSponsoredAds('stories');
    if(Array.isArray(ads)){
      storiesAdsCache=ads;
      try{localStorage.setItem('ivoirechat-stories-ads-cache',JSON.stringify(ads));}catch(_){}
    }
    return storiesAdsCache;
  }catch(_){return storiesAdsCache||[];}
}
async function voirStory(id,auteurUid){
  nettoyerStories();
  const monUid=uidCompteActif();
  const cibleUid=auteurUid||monUid;
  const baseListe=lireStoriesPourUid(cibleUid).filter(s=>Number(s.expireAt)>Date.now()&&peutVoirStory(s,monUid)).sort((a,b)=>a.createdAt-b.createdAt);
  if(!baseListe.length)return;
  const idx=baseListe.findIndex(s=>s.id===id);
  const ads=await chargerPubsStoriesActives();
  const liste=[];
  baseListe.forEach((st,i)=>{
    liste.push(st);
    if(ads.length && ((i+1)%3===0 || (baseListe.length<3 && i===baseListe.length-1))){
      const ad=ads[Math.floor(i/3)%ads.length];
      if(ad) liste.push({
        id:'ad-story-'+ad.id+'-'+i,
        adId:ad.id,
        isSponsoredAd:true,
        auteur:ad.title||'Sponsorisé',
        subtitle:ad.subtitle||'',
        ctaLabel:ad.ctaLabel||'Découvrir',
        targetUrl:ad.targetUrl||'',
        shopOwnerId:ad.shopOwnerId||'',
    ownerId:ad.ownerId||'',
        imageUrl:ad.imageUrl||'',
        type:'ad',
        expireAt:Date.now()+86400000
      });
    }
  });
  storyActiveIndex=idx>=0?liste.findIndex(s=>s.id===baseListe[idx].id):0;
  if(storyActiveIndex<0)storyActiveIndex=0;
  window._ivoireStoriesActives=liste;
  creerConteneurStory();
  afficherStoryActive();
}
async function afficherStoryActive(){
  const liste=window._ivoireStoriesActives||[],x=liste[storyActiveIndex];
  if(!x){fermerStoryViewer();return;}
  clearTimeout(storyTimer);
  if(storyObjectUrl){URL.revokeObjectURL(storyObjectUrl);storyObjectUrl=null;}
  const viewer=document.getElementById('storyViewer'),contenu=document.getElementById('storyContenu'),auteur=document.getElementById('storyAuteur'),temps=document.getElementById('storyTemps'),progress=document.getElementById('storyProgress'),del=document.getElementById('storySupprimer'),avAuteur=document.getElementById('storyAvatarAuteur'),capEl=document.getElementById('storyCaptionAffiche');
  if(!viewer||!contenu)return;
  viewer.classList.remove('cache');
  viewer.classList.toggle('story-is-ad',!!x.isSponsoredAd);
  const rxBar=document.getElementById('storyReactions');
  const outilsBar=document.querySelector('#storyViewer .story-outils');
  if(rxBar) rxBar.style.display=x.isSponsoredAd?'none':'';
  if(outilsBar) outilsBar.style.display=x.isSponsoredAd?'none':'';
  if(x.isSponsoredAd){
    const _majHeaderPub=(sh)=>{
      const nomSh=sh?nomBoutiqueAffiche(sh):(x.shopName||'Boutique Pro');
      const avSh=sh?photoBoutiqueSeule(sh):(x.shopAvatar||'');
      if(auteur) auteur.innerHTML=echapperHTML(nomSh)+(sh?badgeProHTML({isPro:true}):'');
      if(avAuteur) appliquerAvatar(avAuteur,avSh,nomSh,'#FF7A00');
    };
    const _shCache=trouverBoutiquePourPub(x);
    _majHeaderPub(_shCache);
    if(!_shCache&&window.ivoireDataSync?.getProShopById){
      const _clefPub=extraireClefBoutiquePub(x);
      if(_clefPub) window.ivoireDataSync.getProShopById(_clefPub).then(sh=>{if(sh&&window._ivoireStoriesActives?.[storyActiveIndex]?.id===x.id)_majHeaderPub(sh);}).catch(()=>{});
    }
    if(capEl){capEl.textContent='';capEl.classList.add('cache');}
    temps.textContent='Sponsorisé';
    if(del)del.style.display='none';
    const vb=document.getElementById('storyVoirVues');if(vb)vb.style.display='none';
    const rb=document.getElementById('storyBtnRepondrePrive');if(rb)rb.style.display='none';
    contenu.replaceChildren();
    contenu.classList.remove('story-contenu-media');
    const card=document.createElement('div');
    card.className='story-ad-fullscreen';
    card.innerHTML=`<span class="story-ad-badge">Sponsorisé</span>${x.imageUrl?`<img class="story-ad-img" src="${echapperHTML(x.imageUrl)}" alt="Annonce"/>`:`<div class="story-ad-ico"><span class="material-icons">campaign</span></div>`}<h3>${echapperHTML(x.auteur||'Offre partenaire')}</h3>${x.subtitle?`<p>${echapperHTML(x.subtitle)}</p>`:''}<div class="story-ad-actions-row"><button type="button" class="btn-gradient story-ad-cta" onclick="event.stopPropagation();ouvrirPubDepuisStory('${echapperHTML(x.adId)}')">${echapperHTML(x.ctaLabel||'Voir l’offre')}</button><button type="button" class="story-ad-share-btn" onclick="event.stopPropagation();partagerPubDepuisStory('${echapperHTML(x.adId)}')"><span class="material-icons">share</span><span>Partager</span></button></div>`;
    contenu.appendChild(card);
    if(window.ivoireDataSync?.trackAdView && x.adId) window.ivoireDataSync.trackAdView(x.adId);
    storyDuree=7000;storyElapsed=0;storyDebut=Date.now();storyPause=false;storyPointer=null;
    progress.innerHTML=liste.map(()=>'<span class="story-progress-segment"><i></i></span>').join('');
    progress.style.display='flex';progress.style.gap='4px';
    mettreAJourBarresStories();demarrerProgressStory();
    return;
  }
  const nomAuteur=x.auteur||'Utilisateur';
  auteur.textContent=nomAuteur;
  if(avAuteur){
    const photoAuteur=x.auteurUid===uidCompteActif()?lireValeurCompte('ivoirechat-photo',''):photoUtilisateur(utilisateurs.find(u=>String(u.uidLocal||u.uid||'')===String(x.auteurUid))||{});
    appliquerAvatar(avAuteur,photoAuteur,nomAuteur,couleurPour(nomAuteur));
  }
  if(capEl){
    if(x.caption&&x.type!=='texte'){capEl.textContent=x.caption;capEl.classList.remove('cache');}
    else{capEl.textContent='';capEl.classList.add('cache');}
  }
  afficherReactionsStory(x);
  if(window.ivoireDataSync?.enabled&&window.ivoireSupabase?.auth?.currentUser&&x.id&&!x._cloudInteractionsLoaded){
    x._cloudInteractionsLoaded=true;
    window.ivoireDataSync.getStoryInteractions(x.id,uidCompteActif(),x.auteurUid).then(async data=>{
      if(window._ivoireStoriesActives?.[storyActiveIndex]?.id!==x.id)return;
      x.reactions=data.reactions||{};x.vues=data.views||[];x.commentaires=data.comments||[];afficherReactionsStory(x);
      const v=document.getElementById('storyNbVues'),c=document.getElementById('storyNbCommentaires');if(v)v.textContent=String(x.vues.length);if(c)c.textContent=String(x.commentaires.length);
      const viewerUid=uidCompteActif();if(viewerUid&&viewerUid!==x.auteurUid&&!x.vues.includes(viewerUid)){try{await window.ivoireDataSync.addStoryView(x.id,viewerUid);x.vues.push(viewerUid);if(v)v.textContent=String(x.vues.length);}catch(err){console.warn('Vue de story non enregistrée',err);}}
    }).catch(e=>{x._cloudInteractionsLoaded=false;console.warn('Interactions de story indisponibles',e);});
  }
  const owner=x.auteurUid===uidCompteActif();
  const repBtn=document.getElementById('storyBtnRepondrePrive');if(repBtn)repBtn.style.display=owner?'none':'inline-flex';
  const views=Array.isArray(x.vues)?x.vues:[];
  const comments=Array.isArray(x.commentaires)?x.commentaires:[];
  const nbv=document.getElementById('storyNbVues'),nbc=document.getElementById('storyNbCommentaires'),viewBtn=document.getElementById('storyVoirVues');
  if(nbv)nbv.textContent=String(views.length);
  if(nbc)nbc.textContent=String(comments.length);
  if(viewBtn)viewBtn.style.display=owner?'inline-flex':'none';
  temps.textContent='Expire dans '+Math.max(1,Math.ceil((x.expireAt-Date.now())/3600000))+' h';
  del.style.display=owner?'inline-flex':'none';
  contenu.replaceChildren();
  contenu.classList.remove('story-contenu-media');
  storyDuree=6000;
  storyElapsed=0;storyDebut=Date.now();storyPause=false;storyPointer=null;
  if(x.type==='sondage'){
    const box=document.createElement('div');box.className='story-texte story-sondage-box';
    const q=document.createElement('div');q.className='story-sondage-question';q.textContent=x.question||'Sondage';
    box.appendChild(q);
    const opts=document.createElement('div');opts.className='story-sondage-options';
    const votes=x.votes&&typeof x.votes==='object'?x.votes:{};
    const totalVotes=Object.keys(votes).length;
    const monVote=votes[uidCompteActif()];
    (x.options||['Oui','Non']).forEach((opt,idx)=>{
      const count=Object.values(votes).filter(v=>v===idx).length;
      const pct=totalVotes?Math.round((count/totalVotes)*100):0;
      const btn=document.createElement('button');btn.type='button';
      btn.className='story-sondage-btn'+(monVote===idx?' actif':'');
      const fillPct=monVote!==undefined?pct:0;
      btn.innerHTML=`<span class="story-sondage-fill" style="width:${fillPct}%"></span><span class="story-sondage-label">${echapperHTML(opt)}</span>${monVote!==undefined?`<b class="story-sondage-pct">${pct}%</b>`:''}`;
      btn.onclick=()=>voterSondageStory(idx);
      opts.appendChild(btn);
    });
    box.appendChild(opts);
    if(totalVotes){const tot=document.createElement('small');tot.className='story-sondage-total';tot.textContent=totalVotes+' vote(s)';box.appendChild(tot);}
    contenu.appendChild(box);
  }else if(x.type==='texte'){
    const t=document.createElement('div');t.className='story-texte';t.textContent=x.texte||'';const st=x.style||{};t.style.background=typeof st.background==='string'?st.background:'#0b5d3b';t.style.color=/^#[0-9a-fA-F]{6}$/.test(st.textColor||'')?st.textColor:'#ffffff';t.style.fontFamily=storyFonts[st.fontFamily]||storyFonts.system;t.style.fontSize=Math.min(42,Math.max(18,Number(st.fontSize)||30))+'px';t.style.textAlign=['left','center','right'].includes(st.textAlign)?st.textAlign:'center';contenu.appendChild(t);
  }else if(x.mediaUrl||x.mediaId){
    try{
      let mediaSrc=x.mediaUrl||'';
      if(!mediaSrc&&x.mediaId){
        const rec=await lireFichierLocal(x.mediaId);if(!rec)throw new Error('Média absent');
        storyObjectUrl=URL.createObjectURL(rec.blob);
        mediaSrc=storyObjectUrl;
      }
      if(!mediaSrc)throw new Error('Média absent');
      contenu.classList.add('story-contenu-media');
      const fond=document.createElement(x.type==='video'?'video':'div');fond.className='story-media-backdrop';
      if(x.type==='video'){fond.src=mediaSrc;fond.muted=true;fond.loop=true;fond.autoplay=true;fond.playsInline=true;fond.setAttribute('aria-hidden','true');}
      else fond.style.backgroundImage=`url("${mediaSrc}")`;
      contenu.appendChild(fond);
      const el=document.createElement(x.type==='video'?'video':'img');el.className='story-media-principal';el.src=mediaSrc;
      if(x.type==='video'){
        el.controls=true;el.autoplay=true;el.playsInline=true;el.preload='metadata';
        el.addEventListener('loadedmetadata',()=>{if(Number.isFinite(el.duration)&&el.duration>0){storyDuree=el.duration*1000;storyElapsed=el.currentTime*1000;mettreAJourBarresStories();}},{once:true});
        el.addEventListener('timeupdate',()=>{if(Number.isFinite(el.duration)&&el.duration>0){storyDuree=el.duration*1000;storyElapsed=el.currentTime*1000;mettreAJourBarresStories();}});
        el.addEventListener('play',()=>{fond.play?.().catch(()=>{});storyPause=false;clearTimeout(storyTimer);});
        el.addEventListener('pause',()=>{fond.pause?.();storyElapsed=el.currentTime*1000;storyPause=true;clearTimeout(storyTimer);mettreAJourBarresStories();});
        el.onended=()=>storySuivante();
        fond.play?.().catch(()=>{});
      }else el.alt='Story de '+(x.auteur||'utilisateur');
      contenu.appendChild(el);
    }catch(e){const msg=document.createElement('p');msg.className='story-erreur';msg.textContent='Ce média n’est plus disponible sur cet appareil.';contenu.appendChild(msg);}
  }
  x.vues=Array.isArray(x.vues)?x.vues:[];
  const uid=uidCompteActif();
  if(uid&&uid!==x.auteurUid&&!x.vues.includes(uid)&&!(window.ivoireDataSync?.enabled&&window.ivoireSupabase?.auth?.currentUser)){
    x.vues.push(uid);const listeAuteur=lireStoriesPourUid(x.auteurUid),cible=listeAuteur.find(s=>s.id===x.id);
    if(cible){cible.vues=x.vues;sauvegarderStoriesPourAuteur(x.auteurUid,listeAuteur);}
  }
  progress.innerHTML=liste.map((_,i)=>'<span class="story-progress-segment"><i></i></span>').join('');
  progress.style.display='flex';progress.style.gap='4px';
  mettreAJourBarresStories();
  if(x.type!=='video')demarrerProgressStory();
}
function mettreAJourBarresStories(){
  const segments=document.querySelectorAll('#storyProgress .story-progress-segment i');
  segments.forEach((bar,i)=>{bar.style.width=(i<storyActiveIndex?'100%':i===storyActiveIndex?Math.min(100,(storyElapsed/storyDuree)*100)+'%':'0%');});
}
function demarrerProgressStory(){
  clearTimeout(storyTimer);if(storyPause)return;
  const tick=()=>{
    if(storyPause)return;
    storyElapsed=Math.min(storyDuree,storyElapsed+(Date.now()-storyDebut));storyDebut=Date.now();
    mettreAJourBarresStories();
    if(storyElapsed>=storyDuree){storySuivante();return;}
    storyTimer=setTimeout(tick,60);
  };
  storyDebut=Date.now();storyTimer=setTimeout(tick,60);
}
function mettreEnPauseStory(masquerInterface=false){
  if(masquerInterface)document.getElementById('storyViewer')?.classList.add('story-en-pause');
  if(storyPause)return;
  storyElapsed=Math.min(storyDuree,storyElapsed+(Date.now()-storyDebut));
  storyPause=true;clearTimeout(storyTimer);mettreAJourBarresStories();
  const video=document.querySelector('#storyContenu video.story-media-principal');if(video&&!video.paused)video.pause();
}
function reprendreStory(){
  const viewer=document.getElementById('storyViewer');
  viewer?.classList.remove('story-en-pause');
  if(!viewer||viewer.classList.contains('cache'))return;
  const video=document.querySelector('#storyContenu video.story-media-principal');
  if(video){if(video.paused)video.play().catch(()=>{});return;}
  if(!storyPause)return;
  storyPause=false;storyDebut=Date.now();
  demarrerProgressStory();
}
function storyPointerDown(e){
  if(e.target.closest('button,.story-reactions,.story-outils,.story-bas,input,select,textarea'))return;
  if(e.button!==undefined&&e.button!==0)return;
  if(e.target.closest('video'))return;
  storyPointer={id:e.pointerId,x:e.clientX,y:e.clientY,at:Date.now(),isVideo:false};
  try{e.currentTarget.setPointerCapture(e.pointerId);}catch(_e){}
  mettreEnPauseStory(true);
}
function bloquerClicFurtifStory(){
  const fn=(ev)=>{ev.preventDefault();ev.stopPropagation();};
  document.addEventListener('click',fn,true);
  setTimeout(()=>document.removeEventListener('click',fn,true),380);
}
function storyPointerUp(e){
  if(!storyPointer||e.pointerId!==storyPointer.id)return;
  const p=storyPointer;storyPointer=null;
  const duration=Date.now()-p.at,dx=Math.abs(e.clientX-p.x),dy=Math.abs(e.clientY-p.y);
  if(p.isVideo){return;}
  const curStory=(window._ivoireStoriesActives||[])[storyActiveIndex];
  if(curStory&&curStory.isSponsoredAd){
    if(duration<260&&dx<24&&dy<24){
      bloquerClicFurtifStory();
      if(storyPause)reprendreStory();else mettreEnPauseStory(true);
      return;
    }
    reprendreStory();
    return;
  }
  if(duration<260&&dx<24&&dy<24){
    bloquerClicFurtifStory();
    reprendreStory();
    const rect=e.currentTarget.getBoundingClientRect();
    if(e.clientX>rect.left+rect.width/2)storySuivante();else storyPrecedente();
    return;
  }
  reprendreStory();
}
function storyPointerCancel(){storyPointer=null;reprendreStory();}
function storySuivante(){const l=window._ivoireStoriesActives||[];if(storyActiveIndex<l.length-1){storyActiveIndex++;afficherStoryActive();}else fermerStoryViewer();}
function storyPrecedente(){if(storyActiveIndex>0){storyActiveIndex--;afficherStoryActive();}else fermerStoryViewer();}
function fermerStoryViewer(){bloquerClicFurtifStory();clearTimeout(storyTimer);storyPause=false;storyPointer=null;document.querySelectorAll('#storyContenu video').forEach(video=>{video.pause();video.removeAttribute('src');video.load();});const v=document.getElementById('storyViewer');if(v)v.classList.add('cache');if(storyObjectUrl){URL.revokeObjectURL(storyObjectUrl);storyObjectUrl=null;}window._ivoireStoriesActives=[];afficherStories();}
async function supprimerStoryActive(){const x=(window._ivoireStoriesActives||[])[storyActiveIndex];if(!x||x.auteurUid!==uidCompteActif())return;if(!(await confirmerIvoireAsync('Supprimer la story','Supprimer définitivement cette story ?','Supprimer')))return;if(window.ivoireDataSync?.enabled&&window.ivoireSupabase?.auth?.currentUser){try{await window.ivoireDataSync.deleteStory(x.id);}catch(e){afficherToastDjeli('Suppression de la story impossible : '+(e?.message||'erreur Supabase'));return;}}if(x.mediaId)try{await supprimerFichierLocal(x.mediaId);}catch(e){console.warn(e);}storiesLocales=storiesLocales.filter(s=>s.id!==x.id);sauvegarderStories();afficherStories();const l=window._ivoireStoriesActives||[];l.splice(storyActiveIndex,1);if(l.length){storyActiveIndex=Math.min(storyActiveIndex,l.length-1);afficherStoryActive();}else fermerStoryViewer();}
// ===== INTERACTIONS STORIES : commentaires, vues, archives et partage =====
function storyActive(){return (window._ivoireStoriesActives||[])[storyActiveIndex]||null;}
function sauvegarderCommentairesStory(x){
  const listeAuteur=lireStoriesPourUid(x.auteurUid);
  const cible=listeAuteur.find(s=>s.id===x.id);
  if(cible){cible.commentaires=x.commentaires;sauvegarderStoriesPourAuteur(x.auteurUid,listeAuteur);}
}
function creerPanneauStory(id,titre){
  let el=document.getElementById(id);
  if(el)return el;
  el=document.createElement('div');
  el.id=id;
  el.className='story-panel cache';
  el.innerHTML=`<section class="story-panel-card" role="dialog" aria-modal="true"><header><b>${titre}</b><button type="button" onclick="fermerPanneauStory('${id}')" aria-label="Fermer">×</button></header><div class="story-panel-content" id="${id}Content"></div></section>`;
  el.addEventListener('click',e=>{if(e.target===el)fermerPanneauStory(id);});
  document.body.appendChild(el);
  return el;
}
function fermerPanneauStory(id){
  document.getElementById(id)?.classList.add('cache');
  if(id==='storyCommentsPanel'||id==='storyViewsPanel'||id==='storyReplyPanel'||id==='storySharePanel')reprendreStory();
}
function ouvrirCommentairesStory(){
  const x=storyActive();if(!x)return;
  mettreEnPauseStory();
  const p=creerPanneauStory('storyCommentsPanel','Commentaires');
  const c=document.getElementById('storyCommentsPanelContent');
  const arr=Array.isArray(x.commentaires)?x.commentaires:[];
  c.replaceChildren();
  if(!arr.length){const vide=document.createElement('p');vide.className='story-panel-empty';vide.textContent='Aucun commentaire pour le moment.';c.appendChild(vide);}
  arr.forEach((item,i)=>{
    const ligne=document.createElement('article');ligne.className='story-comment';
    const auteur=document.createElement('b');auteur.textContent=item.nom||'Utilisateur';
    const texte=document.createElement('p');texte.textContent=item.texte||'';
    const meta=document.createElement('small');meta.textContent=new Date(item.date||Date.now()).toLocaleString();
    ligne.append(auteur,texte,meta);
    const actions=document.createElement('div');actions.className='story-comment-actions';
    const repondre=document.createElement('button');repondre.textContent='Répondre';repondre.onclick=()=>repondreCommentaireStory(i);actions.appendChild(repondre);
    if(item.uid===uidCompteActif()||x.auteurUid===uidCompteActif()){const supprimer=document.createElement('button');supprimer.textContent='Supprimer';supprimer.onclick=()=>supprimerCommentaireStory(i);actions.appendChild(supprimer);}
    if(Array.isArray(item.reponses))item.reponses.forEach(rep=>{const r=document.createElement('p');r.className='story-comment-reply';r.textContent=(rep.nom||'Utilisateur')+' : '+rep.texte;ligne.appendChild(r);});
    ligne.appendChild(actions);c.appendChild(ligne);
  });
  const form=document.createElement('form');form.className='story-comment-form';
  const input=document.createElement('textarea');input.maxLength=500;input.placeholder='Écrire un commentaire…';input.required=true;
  const send=document.createElement('button');send.type='submit';send.textContent='Envoyer';
  form.append(input,send);
  form.onsubmit=async e=>{
    e.preventDefault();
    const txt=input.value.trim();if(!txt)return;
    x.commentaires=Array.isArray(x.commentaires)?x.commentaires:[];
    if(window.ivoireDataSync?.enabled&&window.ivoireSupabase?.auth?.currentUser){
      try{const item=await window.ivoireDataSync.addStoryComment(x.id,uidCompteActif(),monNom||'Moi',txt);x.commentaires.push(item);}
      catch(err){afficherToastDjeli('Commentaire non enregistré : '+(err?.message||'erreur Supabase'));return;}
    }else{x.commentaires.push({id:'com-'+Date.now(),uid:uidCompteActif(),nom:monNom||'Moi',texte:txt,date:Date.now(),reponses:[]});sauvegarderCommentairesStory(x);}
    ouvrirCommentairesStory();const n=document.getElementById('storyNbCommentaires');if(n)n.textContent=String(x.commentaires.length);
  };
  c.appendChild(form);
  p.classList.remove('cache');
}
function repondreCommentaireStory(i){
  const x=storyActive(),item=x?.commentaires?.[i];if(!item)return;
  if(window.ivoireDataSync?.enabled&&window.ivoireSupabase?.auth?.currentUser){afficherToastDjeli('Les réponses aux commentaires seront activées dans une prochaine étape. Le commentaire reste disponible.');return;}
  ouvrirSaisieIvoire('Répondre au commentaire', 'Réponse à ' + (item.nom || 'Utilisateur'), 'Écris ta réponse…', '', 'Répondre', (val) => {
    const txt = String(val || '').trim();
    if (!txt) { showSaisieErrIvoire('Écris une réponse.'); return false; }
    item.reponses = Array.isArray(item.reponses) ? item.reponses : [];
    item.reponses.push({ uid: uidCompteActif(), nom: monNom || 'Moi', texte: txt.slice(0, 500), date: Date.now() });
    sauvegarderCommentairesStory(x);
    ouvrirCommentairesStory();
    afficherToastIvoire('Réponse ajoutée.', 'success');
  });
}
async function supprimerCommentaireStory(i){
  const x=storyActive();if(!x||!Array.isArray(x.commentaires)||!x.commentaires[i])return;
  ouvrirConfirmationIvoire('Supprimer le commentaire','Supprimer ce commentaire ?','Supprimer',async()=>{
    const item=x.commentaires[i];if(!item)return;
    if(window.ivoireDataSync?.enabled&&window.ivoireSupabase?.auth?.currentUser){try{await window.ivoireDataSync.deleteStoryComment(x.id,item.id);}catch(e){afficherToastIvoire('Suppression impossible : '+(e?.message||'erreur Supabase'),'error');return;}}
    x.commentaires.splice(i,1);sauvegarderCommentairesStory(x);ouvrirCommentairesStory();
    const n=document.getElementById('storyNbCommentaires');if(n)n.textContent=String(x.commentaires.length);
    afficherToastIvoire('Commentaire supprimé.','success');
  });
}
function ouvrirVuesStory(){
  const x=storyActive();if(!x||x.auteurUid!==uidCompteActif())return;
  mettreEnPauseStory();
  const p=creerPanneauStory('storyViewsPanel','Personnes ayant vu la story');
  const c=document.getElementById('storyViewsPanelContent');
  c.replaceChildren();
  const ids=Array.isArray(x.vues)?x.vues:[];
  const total=document.createElement('p');total.className='story-panel-total';total.textContent=ids.length+' vue(s) enregistrée(s)';c.appendChild(total);
  ids.forEach(id=>{
    const u=utilisateurs.find(v=>String(v.uidLocal||v.uid||'')===String(id));
    const li=document.createElement('p');li.className='story-viewer-row';li.textContent=u?.nom||(id===uidCompteActif()?'Moi':'Utilisateur');c.appendChild(li);
  });
  p.classList.remove('cache');
}
function voterSondageStory(idx){
  const x=storyActive();if(!x||x.type!=='sondage')return;
  const uid=uidCompteActif();if(!uid)return;
  x.votes=x.votes&&typeof x.votes==='object'?x.votes:{};
  x.votes[uid]=idx;
  const listeAuteur=lireStoriesPourUid(x.auteurUid);
  const cible=listeAuteur.find(s=>s.id===x.id);
  if(cible){cible.votes=x.votes;sauvegarderStoriesPourAuteur(x.auteurUid,listeAuteur);}
  afficherStoryActive();
}
function ouvrirReponsePriveeStory(){
  const x=storyActive();if(!x||x.auteurUid===uidCompteActif())return;
  mettreEnPauseStory();
  const p=creerPanneauStory('storyReplyPanel','Répondre en privé à '+(x.auteur||'Contact'));
  const c=document.getElementById('storyReplyPanelContent');
  c.replaceChildren();
  const resume=document.createElement('p');resume.className='story-panel-empty';
  resume.textContent='Story : '+(x.type==='texte'?(x.texte||'').slice(0,80):x.type==='sondage'?(x.question||'Sondage'):(x.caption||x.nom||'Média'));
  const form=document.createElement('form');form.className='story-comment-form';
  const input=document.createElement('textarea');input.maxLength=500;input.placeholder='Écris ta réponse privée…';input.required=true;
  const send=document.createElement('button');send.type='submit';send.textContent='Envoyer';
  form.append(input,send);
  form.onsubmit=async e=>{
    e.preventDefault();
    const txt=input.value.trim();if(!txt)return;
    if(window.ivoireDataSync?.enabled&&window.ivoireSupabase?.auth?.currentUser){
      try{const sync=window.ivoireDataSync,uid=window.ivoireSupabase.auth.currentUser.uid,chat=await sync.createOrGetPrivateChat(uid,x.auteurUid);await sync.sendMessage(chat.id,{authorUid:uid,type:'text',text:'Réponse à la story de '+(x.auteur||'Contact')+' : '+txt});fermerPanneauStory('storyReplyPanel');afficherToastDjeli('Réponse envoyée dans la discussion privée.');}
      catch(err){afficherToastDjeli('Réponse non envoyée : '+(err?.message||'erreur Supabase'));}return;
    }
    const auteurUser=utilisateurs.find(u=>String(u.uidLocal||u.uid||'')===String(x.auteurUid))||{nom:x.auteur||'Contact',uidLocal:x.auteurUid};
    let idx=trouverDiscussionPourUtilisateur(auteurUser);
    if(idx<0){
      mesChats.unshift({id:'chat-'+genererIdentifiantLocal(),nom:auteurUser.nom||'Contact',ownerUid:uidCompteActif(),uid:auteurUser.uidLocal||'',uidLocal:auteurUser.uidLocal||'',email:auteurUser.email||'',tel:auteurUser.tel||'',dernier:'',heure:'',updatedAt:Date.now(),nonLus:0,couleur:couleurPour(auteurUser.nom||'Contact'),photoURL:photoUtilisateur(auteurUser),messages:[]});
      idx=0;
    }
    const chat=mesChats[idx];if(!chat.messages)chat.messages=[];
    chat.messages.push({id:'msg-'+genererIdentifiantLocal(),texte:txt,storyCard:construireStoryCardData(x),storyOnly:false,moi:true,auteurUid:uidCompteActif(),heure:heureMaintenant(),timestamp:Date.now(),lu:false});
    chat.dernier='Réponse à la story : '+txt;chat.dernierMoi=true;chat.dernierType='texte';chat.heure=heureMaintenant();chat.updatedAt=Date.now();
    sauvegarderChats();afficherChats();
    fermerPanneauStory('storyReplyPanel');
    afficherToastDjeli('Réponse envoyée dans votre discussion privée.');
  };
  c.append(resume,form);
  p.classList.remove('cache');
  input.focus();
}
async function telechargerStoryActive(){
  const x=storyActive();if(!x||!x.mediaId)return;
  try{
    const rec=await lireFichierLocal(x.mediaId);
    if(!rec?.blob){afficherToastDjeli('Média introuvable sur cet appareil.');return;}
    const url=URL.createObjectURL(rec.blob);
    const a=document.createElement('a');a.href=url;a.download=x.nom||('story-djelibox.'+(x.type==='video'?'mp4':'jpg'));
    document.body.appendChild(a);a.click();a.remove();
    setTimeout(()=>URL.revokeObjectURL(url),1500);
  }catch(_e){afficherToastDjeli('Téléchargement impossible.');}
}
async function transfererStoryVersChat(chatIndex){
  const x=storyActive(), chat=mesChats[chatIndex];
  if(!x||!chat)return;
  if(window.ivoireDataSync?.enabled&&window.ivoireSupabase?.auth?.currentUser){
    if(x.type!=='texte'){afficherToastDjeli('Le transfert des stories avec médias ou sondages sera activé après la configuration du stockage distant.');return;}
    try{const uid=window.ivoireSupabase.auth.currentUser.uid;await window.ivoireDataSync.sendMessage(chat.id,{authorUid:uid,type:'text',text:'Story de '+(x.auteur||'Utilisateur')+' : '+(x.texte||'')});fermerPanneauStory('storySharePanel');afficherToastDjeli('Story texte partagée dans la discussion avec '+(chat.nom||'Contact')+'.');}
    catch(e){afficherToastDjeli('Partage impossible : '+(e?.message||'erreur Supabase'));}return;
  }
  if(!chat.messages)chat.messages=[];
  const resume=x.type==='texte'?(x.texte||'').slice(0,45):x.type==='sondage'?(x.question||'Sondage'):(x.caption||'Story de '+(x.auteur||'Contact'));
  chat.messages.push({id:'msg-'+genererIdentifiantLocal(),texte:'',storyCard:construireStoryCardData(x),storyOnly:true,moi:true,auteurUid:uidCompteActif(),heure:heureMaintenant(),timestamp:Date.now(),mediaId:x.mediaId||undefined,mediaType:x.type==='photo'||x.type==='video'?x.type:undefined});
  chat.dernier='Story : '+resume;chat.dernierMoi=true;chat.dernierType='texte';chat.heure=heureMaintenant();chat.updatedAt=Date.now();
  sauvegarderChats();afficherChats();
  fermerPanneauStory('storySharePanel');
  afficherToastDjeli('Story partagée dans la discussion avec '+(chat.nom||'Contact')+'.');
}
async function partagerStoryActive(){
  const x=storyActive();if(!x)return;
  mettreEnPauseStory();
  const p=creerPanneauStory('storySharePanel','Partager / Enregistrer');
  const c=document.getElementById('storySharePanelContent');
  c.replaceChildren();
  if(x.mediaId){
    const dl=document.createElement('button');dl.className='btn-blanc';dl.textContent='Télécharger sur cet appareil';
    dl.onclick=()=>telechargerStoryActive();
    c.appendChild(dl);
  }
  const sys=document.createElement('button');sys.className='btn-blanc';sys.textContent='Partager vers une autre appli / Copier';
  sys.onclick=async()=>{
    const texte=x.type==='texte'?x.texte:x.type==='sondage'?x.question:(x.caption||'Story DjeliBox de '+(x.auteur||'un contact'));
    try{
      if(navigator.share)await navigator.share({title:'Story DjeliBox',text:texte});
      else if(navigator.clipboard?.writeText){await navigator.clipboard.writeText(texte);afficherToastDjeli('Texte copié.');}
    }catch(e){if(e?.name!=='AbortError')console.warn(e);}
  };
  c.appendChild(sys);
  const titreChats=document.createElement('small');titreChats.textContent='Transférer dans une discussion :';c.appendChild(titreChats);
  if(!mesChats.length){
    const vide=document.createElement('p');vide.className='story-panel-empty';vide.textContent='Aucune discussion ouverte pour transférer.';c.appendChild(vide);
  }else{
    mesChats.forEach((ch,i)=>{
      const b=document.createElement('button');b.className='story-viewer-row story-share-chat-btn';b.textContent=ch.nom||'Discussion';
      b.onclick=()=>transfererStoryVersChat(i);
      c.appendChild(b);
    });
  }
  p.classList.remove('cache');
}
function ouvrirArchivesStories(){
  nettoyerStories();
  const p=creerPanneauStory('storyArchivesPanel','Archives de stories');
  const c=document.getElementById('storyArchivesPanelContent');
  c.replaceChildren();
  if(!storiesArchiveLocales.length){const vide=document.createElement('p');vide.className='story-panel-empty';vide.textContent='Aucune story archivée pour le moment. Les stories expirées de ce compte apparaîtront ici.';c.appendChild(vide);}
  storiesArchiveLocales.forEach((x,i)=>{
    const ligne=document.createElement('article');ligne.className='story-comment';
    const titre=document.createElement('b');titre.textContent=(x.type==='texte'?'Story texte':x.type==='photo'?'Story photo':'Story vidéo')+' · '+new Date(x.createdAt).toLocaleDateString();
    const detail=document.createElement('p');detail.textContent=x.type==='texte'?(x.texte||''):(x.caption||x.nom||'Média enregistré sur cet appareil');
    const actions=document.createElement('div');actions.className='story-comment-actions';
    const repub=document.createElement('button');repub.textContent='Republier';
    repub.onclick=()=>{
      const copie={...x,id:undefined,createdAt:undefined,expireAt:undefined,vues:[],reactions:{},commentaires:[],archivee:false};
      delete copie.id;
      enregistrerStory(copie);
      fermerPanneauStory('storyArchivesPanel');
    };
    const del=document.createElement('button');del.textContent='Supprimer';
    del.onclick=async()=>{
      if(!(await confirmerIvoireAsync('Supprimer l’archive','Supprimer cette archive ?','Supprimer')))return;
      if(x.mediaId){try{await supprimerFichierLocal(x.mediaId);}catch(_e){}}
      storiesArchiveLocales.splice(i,1);
      sauvegarderArchivesStories();
      ouvrirArchivesStories();
    };
    actions.append(repub,del);ligne.append(titre,detail,actions);c.appendChild(ligne);
  });
  p.classList.remove('cache');
}
// ===== GROUPES =====
function normaliserGroupes(){const owner=uidCompteActif();mesGroupes=mesGroupes.filter(g=>!g.ownerUid||!owner||g.ownerUid===owner);mesGroupes.forEach(g=>{g.ownerUid=owner||g.ownerUid||'';if(!Array.isArray(g.membres))g.membres=[];if(!Array.isArray(g.admins))g.admins=[g.createurUid||owner].filter(Boolean);if(!g.createurUid)g.createurUid=owner;if(!Array.isArray(g.messages))g.messages=[];if(!g.couleur)g.couleur=couleurPour(g.nom);});sauvegarderListeCompte('ivoirechat-groupes',mesGroupes);synchroniserGroupesDansChats();sauvegarderChats();}
function synchroniserGroupesDansChats(){const owner=uidCompteActif();(mesGroupes||[]).forEach(g=>{if(!g||!g.id||!g.nom)return;let chat=mesChats.find(c=>c.estGroupe&&String(c.groupeId||'')===String(g.id));if(!chat){chat={ownerUid:owner,nom:g.nom,dernier:g.messages?.length?'': 'Groupe créé',heure:'',updatedAt:Number(g.createdAt)||Date.now(),nonLus:0,couleur:g.couleur||couleurPour(g.nom),photoURL:g.photoURL||'',messages:Array.isArray(g.messages)?g.messages:[],estGroupe:true,groupeId:g.id};mesChats.push(chat);}else{chat.ownerUid=owner;chat.nom=g.nom;chat.couleur=g.couleur||chat.couleur||couleurPour(g.nom);chat.photoURL=g.photoURL||chat.photoURL||'';if(!Array.isArray(chat.messages))chat.messages=Array.isArray(g.messages)?g.messages:[];}});mesChats.sort((a,b)=>(Number(b.updatedAt)||0)-(Number(a.updatedAt)||0));}
function creerGroupe(){ouvrirCreationGroupe();}
function afficherGroupes(){const l=document.getElementById('listeGroupes');if(!l)return;const v=document.getElementById('groupesVide');if(v)v.style.display=mesGroupes.length?'none':'block';l.innerHTML=mesGroupes.map((g,i)=>`<div class="carte-groupe"><button class="groupe-ouvrir" onclick="ouvrirGroupe(${i})"><div class="avatar" style="background:${g.couleur||couleurPour(g.nom)}">${(g.nom||'G')[0].toUpperCase()}</div><div><b>${g.nom}</b><small>${(g.membres||[]).length} membre(s) • ${(g.admins||[]).length} admin(s)</small></div></button><button class="groupe-gerer" onclick="gererGroupe(${i})">Gérer</button></div>`).join('');}
function ouvrirGroupe(i){const g=mesGroupes[i];if(!g)return;let idx=mesChats.findIndex(c=>c.estGroupe&&(c.groupeId===g.id||(c.nom||'')===g.nom));if(idx<0){mesChats.unshift({ownerUid:uidCompteActif(),nom:g.nom,dernier:'Groupe',heure:'',updatedAt:Date.now(),nonLus:0,couleur:g.couleur||couleurPour(g.nom),messages:g.messages||[],estGroupe:true,groupeId:g.id||('g-'+i)});idx=0;sauvegarderChats();}afficherChats();ouvrirDiscussion(idx);}
function gererGroupe(i){const g=mesGroupes[i];if(!g)return;ouvrirConfirmationIvoire('Supprimer le groupe','Supprimer le groupe « '+g.nom+' » de cet appareil ?','Supprimer',()=>{mesGroupes.splice(i,1);sauvegarderListeCompte('ivoirechat-groupes',mesGroupes);afficherGroupes();afficherToastIvoire('Groupe supprimé.','info');});}
// ===== APPELS =====
let filtreHistoriqueAppels='tous';
let rechercheHistoriqueAppels='';
function filtrerHistoriqueAppels(f){filtreHistoriqueAppels=f||'tous';afficherHistoriqueAppels(rechercheHistoriqueAppels);}
function statutAppelManque(a){
 const valeurs=[a?.statut,a?.status,a?.type].filter(Boolean).map(v=>String(v).toLowerCase());
 return valeurs.some(v=>['manque','manqué','missed','rejected','refuse','refusé','cancelled','canceled','sans réponse','sans reponse','no_answer','no-answer'].includes(v));
}
function directionAppel(a){
 const d=String(a?.direction||'').toLowerCase();
 if(['entrant','incoming','in'].includes(d))return 'entrant';
 if(['sortant','outgoing','out'].includes(d))return 'sortant';
 const uid=typeof uidCompteActif==='function'?uidCompteActif():'';
 if(uid&&a?.callee_id===uid)return 'entrant';
 if(uid&&a?.caller_id===uid)return 'sortant';
 return 'sortant';
}
async function actualiserHistoriqueAppels(){
 const bouton=document.querySelector('.entete-appels .lien-appels');
 if(bouton){bouton.disabled=true;bouton.textContent='Actualisation…';}
 try{
  if(typeof window.chargerHistoriqueAppelsCloud==='function') await window.chargerHistoriqueAppelsCloud({silencieux:true});
  afficherHistoriqueAppels(rechercheHistoriqueAppels);
 }catch(e){
  console.error('[DjeliBox] Actualisation de l’historique impossible :',e);
  afficherHistoriqueAppels(rechercheHistoriqueAppels);
  if(typeof afficherMessageAuth==='function') afficherMessageAuth('Impossible d’actualiser les appels depuis Supabase. Vérifie ta connexion.','info');
 }finally{if(bouton){bouton.disabled=false;bouton.textContent='Actualiser';}}
}
function libelleGroupeAppel(ts){
 if(!Number(ts))return 'Date non disponible';
 const d=new Date(Number(ts)),n=new Date();
 const jour=x=>new Date(x.getFullYear(),x.getMonth(),x.getDate()).getTime();
 const diff=Math.floor((jour(n)-jour(d))/86400000);
 if(diff===0)return 'Aujourd’hui';if(diff===1)return 'Hier';
 return d.toLocaleDateString('fr-FR',{day:'numeric',month:'long',year:'numeric'});
}
function afficherHistoriqueAppels(filtre=''){
 const l=document.getElementById('listeHistoriqueAppels');if(!l)return;
 rechercheHistoriqueAppels=String(filtre||'');
 const terme=rechercheHistoriqueAppels.toLowerCase();
 const liste=(historiqueAppels||[]).filter(a=>{
  const direction=directionAppel(a),manque=statutAppelManque(a);
  return (a.nom||'').toLowerCase().includes(terme)&&
   (filtreHistoriqueAppels==='tous'||
    (filtreHistoriqueAppels==='manques'&&manque&&direction==='entrant')||
    (filtreHistoriqueAppels==='entrants'&&direction==='entrant'&&!manque)||
    (filtreHistoriqueAppels==='sortants'&&direction==='sortant'));
 });
 const filtres='<div class="filtres-historique-appels">'+
  '<button class="'+(filtreHistoriqueAppels==='tous'?'actif':'')+'" onclick="filtrerHistoriqueAppels(\'tous\')">Tous</button>'+
  '<button class="'+(filtreHistoriqueAppels==='manques'?'actif':'')+'" onclick="filtrerHistoriqueAppels(\'manques\')">Manqués</button>'+
  '<button class="'+(filtreHistoriqueAppels==='entrants'?'actif':'')+'" onclick="filtrerHistoriqueAppels(\'entrants\')">Entrants</button>'+
  '<button class="'+(filtreHistoriqueAppels==='sortants'?'actif':'')+'" onclick="filtrerHistoriqueAppels(\'sortants\')">Sortants</button></div>';
 if(!liste.length){l.innerHTML=filtres+'<p class="appel-vide">Aucun appel dans cette catégorie.</p>';return;}
 const groupes=new Map();
 liste.forEach(a=>{const g=libelleGroupeAppel(a.timestamp);if(!groupes.has(g))groupes.set(g,[]);groupes.get(g).push(a);});
 const ordre=['Aujourd’hui','Hier'];
 const keys=[...ordre.filter(k=>groupes.has(k)),...Array.from(groupes.keys()).filter(k=>!ordre.includes(k))];
 let contenu=filtres;
 keys.forEach(g=>{
  contenu+='<h4 class="titre-groupe-appels">'+echapperHTML(g)+'</h4>';
  contenu+=groupes.get(g).map(a=>{
   const nom=a.nom||'Contact',idx=historiqueAppels.indexOf(a),direction=directionAppel(a);
   const manque=statutAppelManque(a)&&direction==='entrant',entrant=direction==='entrant';
   const couleur=manque?'manque':(entrant?'entrant':'sortant');
   const type=a.kind==='video'?'Vidéo':'Audio';
   const secondes=Number(a.dureeSeconds??a.duree??0);
   const duree=!manque&&Number.isFinite(secondes)&&secondes>0?' · '+String(Math.floor(secondes/60)).padStart(2,'0')+':'+String(secondes%60).padStart(2,'0'):'';
   const sens=manque?(entrant?'Appel entrant manqué':'Appel sortant sans réponse'):(entrant?'Appel entrant reçu':'Appel sortant');
   const date=a.timestamp?new Date(Number(a.timestamp)):null;
   const heure=a.heure||(date?date.toLocaleTimeString('fr-FR',{hour:'2-digit',minute:'2-digit'}):'Heure non disponible');
   const contact=utilisateurs.find(u=>(u.nom||'').toLowerCase()===nom.toLowerCase());
   const svgPath=manque?'M6 6l12 12M18 6L6 18':(entrant?'M17 7L7 17M15 17H7V9':'M7 17l10-10M9 7h8v8');
   return '<div class="ligne-appel"><div class="wrap-avatar-appel">'+avatarHTML(contact||{},nom)+
    '<span class="icone-type-appel '+couleur+'"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+svgPath+'"/></svg></span></div>'+
    '<div class="infos-appel"><b>'+echapperHTML(nom)+'</b><small>'+type+' · '+sens+duree+' · '+echapperHTML(heure)+'</small></div>'+
    '<div class="actions-appel"><button class="btn-appel-ligne" onclick="appelerDepuisHistorique('+idx+',\'vocal\')" aria-label="Rappeler en audio"><span class="material-icons">call</span></button><button class="btn-appel-ligne" onclick="appelerDepuisHistorique('+idx+',\'video\')" aria-label="Rappeler en vidéo"><span class="material-icons">videocam</span></button></div></div>';
  }).join('');
 });
 l.innerHTML=contenu;
 const la=document.getElementById('listeAppels');if(la)la.innerHTML='';
}
function rechercherAppels(txt){afficherHistoriqueAppels(txt||'');}
let selectionAppelGroupe=[];
function majBarreAppelGroupe(){
 const b=document.getElementById('barreAppelGroupe'),nb=document.getElementById('nbSelectionAppelGroupe');
 if(!b||!nb)return;
 if(selectionAppelGroupe.length>=2){
  nb.textContent=`${selectionAppelGroupe.length} sélectionnés (groupe)`;
  b.classList.remove('cache');
 }else{
  b.classList.add('cache');
 }
}
function basculerSelectionAppelGroupe(uid,cb){
 const id=String(uid||'');if(!id)return;
 if(cb?.checked){
  if(selectionAppelGroupe.length>=3){cb.checked=false;afficherMessageAuth('Maximum 3 contacts (4 personnes avec toi) pour garder une bonne qualité vidéo.','info');return;}
  if(!selectionAppelGroupe.includes(id))selectionAppelGroupe.push(id);
 }else{
  selectionAppelGroupe=selectionAppelGroupe.filter(x=>x!==id);
 }
 majBarreAppelGroupe();
}
async function lancerAppelGroupeSelection(type){
 if(selectionAppelGroupe.length<2){afficherMessageAuth('Coche au moins 2 contacts pour un appel de groupe.','info');return;}
 const noms=selectionAppelGroupe.map(uid=>utilisateurs.find(u=>u.uid===uid)?.nom||'Contact').slice(0,2).join(', ');
 const label=selectionAppelGroupe.length>2?`${noms} +${selectionAppelGroupe.length-2}`:noms;
 const membres=[...selectionAppelGroupe];
 fermerSelecteurAppel();
 try{
  await window.ivoireCalls.startGroupCall(membres,label,type||'video');
 }catch(e){
  afficherMessageAuth(e?.message||'Impossible de démarrer l’appel de groupe.','erreur');
 }
}
function ouvrirSelecteurAppel(){
 const p=document.getElementById('popupChoisirAppel');if(!p)return;
 selectionAppelGroupe=[];
 majBarreAppelGroupe();
 const inp=document.getElementById('rechAppelContact');if(inp)inp.value='';
 filtrerContactsAppel('');
 p.classList.remove('cache');
}
function fermerSelecteurAppel(){document.getElementById('popupChoisirAppel')?.classList.add('cache');}
function filtrerContactsAppel(txt){
 const box=document.getElementById('listeContactsAppel');if(!box)return;
 const q=String(txt||'').trim().toLowerCase();
 const monEmail=(localStorage.getItem('ivoirechat-email')||'').toLowerCase();
 const monTel=localStorage.getItem('ivoirechat-tel')||'';
 const liste=utilisateurs.filter(u=>{
  const estMoi=(u.uid&&u.uid===window.ivoireSupabase?.currentUser?.uid)||(u.email&&u.email.toLowerCase()===monEmail)||(u.tel&&monTel&&u.tel===monTel);
  if(estMoi||!u.uid)return false;
  return !q||[u.nom,u.pseudo,u.email,u.tel].some(v=>String(v||'').toLowerCase().includes(q));
 });
 if(!liste.length){
  box.innerHTML='<div class="vide" style="margin:8px 0;padding:18px"><p style="margin:0 0 6px">Aucun contact disponible</p><small>Ajoute ou invite un contact depuis l’onglet Contacts pour pouvoir l’appeler.</small><button type="button" class="btn-gradient" style="margin-top:12px" onclick="fermerSelecteurAppel();aller(\'contacts\')">Aller dans Contacts</button></div>';
  return;
 }
 box.innerHTML=liste.map(u=>{
  const idx=utilisateurs.indexOf(u),nom=u.nom||'Contact',checked=selectionAppelGroupe.includes(u.uid)?'checked':'';
  return `<div class="ligne-contact-appel"><input type="checkbox" class="check-appel" ${checked} onchange="basculerSelectionAppelGroupe('${echapperHTML(u.uid)}',this)" aria-label="Sélectionner pour appel de groupe"/>${avatarHTML(u,nom)}<div class="infos-contact-appel"><b>${echapperHTML(nom)}</b><small>${echapperHTML(u.pseudo||'Sur DjeliBox')}</small></div><button type="button" class="btn-appel-rapide" onclick="appelerContactDepuisListe(${idx},'vocal')" aria-label="Appel vocal"><span class="material-icons">call</span></button><button type="button" class="btn-appel-rapide video" onclick="appelerContactDepuisListe(${idx},'video')" aria-label="Appel vidéo"><span class="material-icons">videocam</span></button></div>`;
 }).join('');
}
async function appelerContactDepuisListe(idx,type){
 const u=utilisateurs[idx];if(!u)return;
 fermerSelecteurAppel();
 await ouvrirDiscussionParNom(u.nom||'Contact',true,u);
 lancerAppel(type||'vocal',u.nom||'Contact');
}
async function appelerDepuisHistorique(idx,type){
 const a=historiqueAppels[idx];if(!a)return;
 const u=utilisateurs.find(x=>(a.uid&&x.uid===a.uid)||(x.nom&&x.nom===a.nom));
 if(u)await ouvrirDiscussionParNom(u.nom||'Contact',true,u);
 lancerAppel(type||'vocal',a.nom||'Contact');
}
function lancerAppelGroupe(nom){lancerAppel('video',nom||'Groupe');}
function actualiserDureeAppel(){const m=String(Math.floor(secondesAppel/60)).padStart(2,'0'),s=String(secondesAppel%60).padStart(2,'0');const txt=m+':'+s;const d=document.getElementById('dureeAppel');if(d)d.textContent=txt;majBandeauAppelReduit(txt);}
async function lancerAppel(type,nomForce){
 const chat=mesChats[discussionActive]||{};
 const nom=nomForce||chat.nom||document.getElementById('nomDisc')?.textContent||'Contact';
 if(!nom||nom==='...'||nom==='Contact'){ouvrirSelecteurAppel();return;}
 if(!chat.uid||chat.estGroupe){afficherMessageAuth('Sélectionne un contact ou une discussion privée pour passer un appel.','info');ouvrirSelecteurAppel();return;}
 nomAppelEnCours=nom;typeAppelEnCours=type||'vocal';microCoupe=false;hautParleurOn=true;cameraOn=(typeAppelEnCours==='video');actualiserEtatCommandesAppel();
 const av=document.getElementById('avatarAppel');if(av)appliquerAvatar(av,photoPourAvatar(chat),nom,chat.couleur||couleurPour(nom));
 appelEnCours=true;
 try{
  await window.ivoireCalls.startCall(chat.uid,nom,typeAppelEnCours,chat.id||null);
 }catch(e){
  appelEnCours=false;
  afficherToastDjeli(e?.message||'Impossible de démarrer l’appel.');
 }
}
async function accepterAppel(){if(window.ivoireCalls?.enabled)await window.ivoireCalls.acceptIncomingCall();}
async function raccrocher(){
 let duree=0;
 try{
  if(window.ivoireCalls?.enabled){duree=await Promise.race([window.ivoireCalls.hangUp(),new Promise(r=>setTimeout(()=>r(0),1500))]);}
 }catch(_){}
 finally{
  appelEnCours=false;microCoupe=false;hautParleurOn=true;cameraOn=false;
  const ecr=document.getElementById('ecranAppel');
  if(ecr){ecr.classList.add('cache');ecr.classList.remove('appel-video-actif','video-connectee','appel-reduit');ecr.style.left='';ecr.style.top='';ecr.style.right='';ecr.style.bottom='';}
  reinitialiserBandeauAppelReduit();
  actualiserEtatCommandesAppel();
 }
 if(!window.ivoireCalls?.enabled){historiqueAppels.unshift({nom:nomAppelEnCours||'Contact',kind:typeAppelEnCours,direction:'sortant',statut:duree>0?'repondu':'sans réponse',type:'Sortant',duree:duree||0,heure:heureMaintenant(),timestamp:Date.now()});sauvegarderListeCompte('ivoirechat-historique-appels',historiqueAppels);}
 afficherHistoriqueAppels();
}
function actualiserEtatCommandesAppel(){const m=document.getElementById('btnMicroAppel'),h=document.getElementById('btnHautParleur');if(m){m.innerHTML=microCoupe?'<svg class="svg-etat-appel" viewBox="0 0 24 24"><path d="M12 2a3 3 0 0 0-3 3v6a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3ZM5 10v1a7 7 0 0 0 14 0v-1M12 18v4m-4 0h8M3 3l18 18"/></svg>':'<svg class="svg-etat-appel" viewBox="0 0 24 24"><path d="M12 2a3 3 0 0 0-3 3v6a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3ZM5 10v1a7 7 0 0 0 14 0v-1M12 18v4m-4 0h8"/></svg>';m.classList.toggle('etat-coupe',microCoupe);m.setAttribute('aria-label',microCoupe?'Activer le micro':'Couper le micro');m.setAttribute('aria-pressed',String(microCoupe));}if(h){h.innerHTML=hautParleurOn?'<svg class="svg-etat-appel" viewBox="0 0 24 24"><path d="M4 10v4h4l5 4V6l-5 4zM16 9a5 5 0 0 1 0 6M18.5 6.5a9 9 0 0 1 0 11"/></svg>':'<svg class="svg-etat-appel" viewBox="0 0 24 24"><path d="M4 10v4h4l5 4V6l-5 4zM16 9l5 6m0-6-5 6"/></svg>';h.classList.toggle('etat-coupe',!hautParleurOn);h.setAttribute('aria-label',hautParleurOn?'Désactiver le haut-parleur':'Activer le haut-parleur');h.setAttribute('aria-pressed',String(hautParleurOn));}}
function majBoutonBandeauMicro(){
  const bm=document.getElementById('btnBandeauMicro');
  if(!bm)return;
  bm.classList.toggle('coupe',microCoupe);
  bm.innerHTML=microCoupe?'<span class="material-icons">mic_off</span>':'<span class="material-icons">mic</span>';
  bm.setAttribute('aria-pressed',String(microCoupe));
}
function majBandeauAppelReduit(dureeForce){
  const el=document.getElementById('bandeauAppelTexte');
  if(!el)return;
  const nom=nomAppelEnCours||document.getElementById('nomAppel')?.textContent||'Contact';
  const d=dureeForce||document.getElementById('dureeAppel')?.textContent||'00:00';
  const enCom=d&&d!=='00:00';
  const ecrEl=document.getElementById('ecranAppel');const estVid=!!(ecrEl&&(ecrEl.classList.contains('appel-video-actif')||ecrEl.classList.contains('video-connectee')));
  el.textContent=enCom?`${nom} · ${d}`:`${nom} — ${estVid?'Appel vidéo':'Appel'}`;
  majBoutonBandeauMicro();
}
function reinitialiserBandeauAppelReduit(){
  if(document.body.classList.contains('appel-reduit'))document.body.classList.remove('appel-reduit');
  const band=document.getElementById('bandeauAppelReduit');
  if(band&&!band.classList.contains('cache'))band.classList.add('cache');
  const ecr=document.getElementById('ecranAppel');
  if(ecr&&ecr.classList.contains('appel-reduit')){
    ecr.classList.remove('appel-reduit');
    ecr.style.left='';ecr.style.top='';ecr.style.right='';ecr.style.bottom='';
  }
}
function reduireAppel(){
  const ecr=document.getElementById('ecranAppel');
  const band=document.getElementById('bandeauAppelReduit');
  if(!ecr||ecr.classList.contains('cache'))return;
  ecr.classList.add('appel-reduit');
  document.body.classList.add('appel-reduit');
  if(band)band.classList.remove('cache');
  majBandeauAppelReduit();
}
function agrandirAppel(){
  const ecr=document.getElementById('ecranAppel');
  const band=document.getElementById('bandeauAppelReduit');
  if(ecr){ecr.classList.remove('appel-reduit');ecr.style.left='';ecr.style.top='';ecr.style.right='';ecr.style.bottom='';}
  document.body.classList.remove('appel-reduit');
  if(band)band.classList.add('cache');
}
window.reduireAppel=reduireAppel;
window.agrandirAppel=agrandirAppel;

(function initCallPipAndObserver(){
  const setup=()=>{
    const ecr=document.getElementById('ecranAppel');
    if(!ecr||ecr.dataset.pipBound==='1')return;
    ecr.dataset.pipBound='1';
    let dragging=false,moved=false,startX=0,startY=0,origX=0,origY=0;
    ecr.addEventListener('pointerdown',(e)=>{
      if(!ecr.classList.contains('appel-reduit'))return;
      dragging=true;moved=false;
      const rect=ecr.getBoundingClientRect();
      startX=e.clientX;startY=e.clientY;origX=rect.left;origY=rect.top;
      ecr.style.left=rect.left+'px';ecr.style.top=rect.top+'px';ecr.style.right='auto';ecr.style.bottom='auto';
      try{ecr.setPointerCapture(e.pointerId);}catch(_){}
    });
    ecr.addEventListener('pointermove',(e)=>{
      if(!dragging||!ecr.classList.contains('appel-reduit'))return;
      const dx=e.clientX-startX,dy=e.clientY-startY;
      if(Math.abs(dx)>6||Math.abs(dy)>6)moved=true;
      const maxX=Math.max(8,window.innerWidth-ecr.offsetWidth-8);
      const maxY=Math.max(64,window.innerHeight-ecr.offsetHeight-8);
      ecr.style.left=Math.min(maxX,Math.max(8,origX+dx))+'px';
      ecr.style.top=Math.min(maxY,Math.max(64,origY+dy))+'px';
    });
    const end=()=>{
      if(!dragging)return;
      dragging=false;
      if(!moved&&ecr.classList.contains('appel-reduit'))agrandirAppel();
    };
    ecr.addEventListener('pointerup',end);
    ecr.addEventListener('pointercancel',end);
    const mo=new MutationObserver(()=>{
      if(!ecr.classList.contains('cache'))return;
      const band=document.getElementById('bandeauAppelReduit');
      if(ecr.classList.contains('appel-reduit')||document.body.classList.contains('appel-reduit')||(band&&!band.classList.contains('cache'))){
        reinitialiserBandeauAppelReduit();
      }
    });
    mo.observe(ecr,{attributes:true,attributeFilter:['class']});
  };
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',setup);
  else setup();
})();
function couperMicro(){if(!window.ivoireCalls?.enabled)return;microCoupe=window.ivoireCalls.toggleMute();actualiserEtatCommandesAppel();majBoutonBandeauMicro();}
function basculerHautParleur(){
 hautParleurOn=!hautParleurOn;
 actualiserEtatCommandesAppel();
 const aud=document.getElementById('audioDistantAppel');
 if(aud){aud.muted=!hautParleurOn;aud.volume=hautParleurOn?1:0;}
 const vid=document.getElementById('videoDistantAppel');
 if(vid){vid.muted=!hautParleurOn;vid.volume=hautParleurOn?1:0;}
 document.querySelectorAll('#audioGroupeContainer audio,#grilleVideoGroupe video').forEach(el=>{el.muted=!hautParleurOn;el.volume=hautParleurOn?1:0;});
}
function basculerCameraAppel(){
 if(!window.ivoireCalls?.enabled)return;
 cameraOn=window.ivoireCalls.toggleCamera();
 const btn=document.getElementById('btnCameraAppel');
 if(btn){
  btn.classList.toggle('etat-coupe',!cameraOn);
  btn.innerHTML='<span class="material-icons">'+(cameraOn?'videocam':'videocam_off')+'</span>';
 }
 document.getElementById('videoLocalAppel')?.classList.toggle('camera-coupee',!cameraOn);
}
// ===== PROFIL / PREFERENCES =====
function changerPhoto(e){const file=e?.target?.files?.[0];if(!file)return;if(!file.type.startsWith('image/')){afficherToastDjeli('Choisis un fichier image.');return;}if(file.size>2*1024*1024){afficherToastDjeli('La photo doit faire 2 Mo maximum.');return;}const r=new FileReader();r.onload=()=>{const im=document.getElementById('photoProfil');if(im){im.src=r.result;im.style.display='block';}document.getElementById('lettreProfil').style.display='none';sauverValeurCompte('ivoirechat-photo',r.result);actualiserPhotoDansContacts(r.result);const av=document.getElementById('avatarMoi');appliquerAvatar(av,r.result,monNom||'Moi','#FF6B00');if(discussionActive>=0&&mesChats[discussionActive]?.estNotePerso){appliquerAvatar(document.getElementById('avatarDisc'),r.result,'Mes notes','#FF6B00');}afficherChats();afficherListeContacts();};r.readAsDataURL(file);}
function changerMonStatut(v){monStatut=v;sauverValeurCompte('ivoirechat-statut',v);synchroniserProfilDansUsers({statut:v});chargerProfil();}
function basculerEditionProfil(){const d=document.getElementById('editionProfil');if(!d)return;d.open=!d.open;if(d.open)d.scrollIntoView({behavior:'smooth',block:'start'});}
function afficherInfoProfil(titre,texte){const zone=document.getElementById('etatProfil');if(zone){zone.textContent=titre+' : '+texte;zone.scrollIntoView({behavior:'smooth',block:'nearest'});}else afficherToastDjeli(titre+'\n'+texte);}
function supprimerPhotoProfil(){sauverValeurCompte('ivoirechat-photo','');actualiserPhotoDansContacts('');const im=document.getElementById('photoProfil');if(im){im.removeAttribute('src');im.style.display='none';}const lt=document.getElementById('lettreProfil');if(lt){lt.textContent=(monNom||'I').trim().charAt(0).toUpperCase();lt.style.display='block';}appliquerAvatar(document.getElementById('avatarMoi'),'',monNom||'Moi','#FF6B00');chargerProfil();afficherChats();afficherListeContacts();}
function sauverProfil(){const val=id=>String(document.getElementById(id)?.value||'').trim();const nom=val('inputNom');if(!nom){afficherToastDjeli('Le nom ne peut pas être vide.');return;}const email=val('inputEmail').toLowerCase();if(email&&!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)){afficherToastDjeli('E-mail invalide.');return;}const ind=document.getElementById('indicatifProfil')?.value||'+225';let num=val('inputTel').replace(/[\s()-]/g,'');if(num.startsWith(ind))num=num.slice(ind.length);if(num.startsWith('0'))num=num.slice(1);const telComplet=num?ind+num:'';monNom=nom;localStorage.setItem('ivoirechat-nom',nom);localStorage.setItem('ivoirechat-email',email);localStorage.setItem('ivoirechat-tel',telComplet);sauverValeurCompte('ivoirechat-bio',val('inputBio'));sauverValeurCompte('ivoirechat-statut',val('monStatut')||'enligne');sauverValeurCompte('ivoirechat-naissance',val('inputNaissance'));const pseudo=val('inputPseudo')||genererPseudoLocal(nom);sauverValeurCompte('ivoirechat-pseudo',pseudo);const c=utilisateurs.find(u=>estMonCompteUtilisateur(u));const errD=trouverDoublonIdentifiant({email,tel:telComplet,exclureCompte:c});if(errD){afficherToastDjeli(errD);return;}const stVal=val('monStatut')||'enligne';monStatut=stVal;const bioVal=val('inputBio');if(c){c.nom=nom;if(email)c.email=email;if(telComplet)c.tel=telComplet;c.statut=stVal;c.bio=bioVal;c.pseudo=pseudo;c.photoURL=lireValeurCompte('ivoirechat-photo','');c.photo=c.photoURL;localStorage.setItem('ivoirechat-users',JSON.stringify(utilisateurs));}chargerProfil();afficherChats();afficherListeContacts();const ed=document.getElementById('editionProfil');if(ed)ed.open=false;const etat=document.getElementById('etatProfil');if(etat)etat.textContent='Profil mis à jour.';}
function genererPseudoLocal(nom){const base=String(nom||'djelibox').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,'.').replace(/^\.|\.$/g,'')||'ivoirechat';return '@'+base;}
function chargerProfil(){const get=(id,key)=>{const e=document.getElementById(id);if(e)e.value=localStorage.getItem(key)||'';};get('inputNom','ivoirechat-nom');get('inputEmail','ivoirechat-email');get('inputBio',cleCompte('ivoirechat-bio'));get('inputNaissance',cleCompte('ivoirechat-naissance'));let id=localStorage.getItem('ivoirechat-identifiant');if(!id){id=genererIdentifiantLocal();localStorage.setItem('ivoirechat-identifiant',id);}const ch=document.getElementById('inputIdentifiant');if(ch)ch.value=id;let pseudo=lireValeurCompte('ivoirechat-pseudo','');if(!pseudo){pseudo=genererPseudoLocal(monNom||'DjeliBox');sauverValeurCompte('ivoirechat-pseudo',pseudo);}const ip=document.getElementById('inputPseudo');if(ip)ip.value=pseudo;const nomAff=document.getElementById('profilNomAffiche');if(nomAff)nomAff.textContent=monNom||'Mon profil';const pseudoAff=document.getElementById('profilPseudoAffiche');if(pseudoAff)pseudoAff.textContent=pseudo;const bioAff=document.getElementById('profilBioAffiche');if(bioAff)bioAff.textContent=lireValeurCompte('ivoirechat-bio','')||'Ajoute une courte présentation à ton profil.';const telAff=document.getElementById('profilTelAffiche');if(telAff)telAff.textContent=localStorage.getItem('ivoirechat-tel')||'Numéro non renseigné';const naissanceAff=document.getElementById('profilNaissanceAffiche');if(naissanceAff){const dn=lireValeurCompte('ivoirechat-naissance','');naissanceAff.textContent=/^\d{4}-\d{2}-\d{2}$/.test(dn)?dn.split('-').reverse().join('/'):(dn||'À renseigner');}const statutAff=document.getElementById('profilStatutAffiche');if(statutAff)statutAff.textContent=libelleStatut(lireValeurCompte('ivoirechat-statut','enligne'));const st=document.getElementById('monStatut');if(st)st.value=lireValeurCompte('ivoirechat-statut','enligne');const ph=lireValeurCompte('ivoirechat-photo','');{const im=document.getElementById('photoProfil');const lt=document.getElementById('lettreProfil');if(ph){if(im){im.src=ph;im.style.display='block';}if(lt)lt.style.display='none';}else{if(im){im.removeAttribute('src');im.style.display='none';}if(lt){lt.textContent=(monNom||'I').trim().charAt(0).toUpperCase();lt.style.display='block';}}}const bioResume=document.getElementById('profilBioResume');if(bioResume)bioResume.textContent=lireValeurCompte('ivoirechat-bio','')||'Modifier ma présentation personnelle';const av=document.getElementById('avatarMoi');if(av)appliquerAvatar(av,ph,monNom||'Moi','#FF6B00');const telComplet=localStorage.getItem('ivoirechat-tel')||'';const sep=separerTel(telComplet);const indEl=document.getElementById('indicatifProfil');if(indEl)indEl.value=sep.indicatif;const telEl=document.getElementById('inputTel');if(telEl)telEl.value=sep.numero;const ce=document.getElementById('compteEmail');if(ce)ce.value=localStorage.getItem('ivoirechat-email')||'';const ct=document.getElementById('compteTel');if(ct)ct.value=telComplet;const p=lirePreferences();const ve=document.getElementById('visibiliteEmailProfil');if(ve)ve.textContent='Visible par : '+libelleVisibilite(p.privacyEmail);const vt=document.getElementById('visibiliteTelProfil');if(vt)vt.textContent='Visible par : '+libelleVisibilite(p.privacyTel);}
function changerTheme(sombre){document.body.classList.toggle('sombre',!!sombre);sauverValeurCompte('ivoirechat-theme',sombre?'sombre':'clair');}
function initialiserTheme(){const s=lireValeurCompte('ivoirechat-theme','clair')==='sombre';document.body.classList.toggle('sombre',s);const t=document.getElementById('reglageTheme');if(t)t.checked=s;}
const CLE_PREFERENCES='ivoirechat-preferences-v1';const PREFERENCES_DEFAUT={privacyProfil:'tous',privacyTel:'tous',privacyEmail:'tous',privacyDernierePresence:'contacts',privacyEnLigne:true,privacyLecture:true,privacyAppels:'tous',privacyMessages:'tous',appelsSilencieuxInconnus:false,privacyGroupes:'contacts',notifSons:true,notifMessages:true,notifGroupes:true,notifAppels:true,economieDonnees:false};
function lirePreferences(){try{return {...PREFERENCES_DEFAUT,...JSON.parse(lireValeurCompte(CLE_PREFERENCES,'{}'))};}catch(e){return {...PREFERENCES_DEFAUT};}}
window.ivoireDataSaverEnabled=function(){try{return !!lirePreferences().economieDonnees;}catch(_){return false;}};
function sauverPreferences(){const ids=['privacyProfil','privacyTel','privacyEmail','privacyDernierePresence','privacyEnLigne','privacyLecture','privacyAppels','privacyMessages','appelsSilencieuxInconnus','privacyGroupes','notifSons','notifMessages','notifGroupes','notifAppels','economieDonnees'];const v={};ids.forEach(id=>{const el=document.getElementById(id);if(el)v[id]=el.type==='checkbox'?el.checked:el.value;});const prefs={...lirePreferences(),...v};sauverValeurCompte(CLE_PREFERENCES,JSON.stringify(prefs));const compte=compteLocalActuel();if(compte){compte.privacySettings=prefs;compte.email=localStorage.getItem('ivoirechat-email')||compte.email||'';compte.tel=localStorage.getItem('ivoirechat-tel')||compte.tel||'';compte.nom=monNom||compte.nom;compte.pseudo=lireValeurCompte('ivoirechat-pseudo',compte.pseudo||'');compte.bio=lireValeurCompte('ivoirechat-bio',compte.bio||'');compte.photoURL=lireValeurCompte('ivoirechat-photo',compte.photoURL||'');localStorage.setItem('ivoirechat-users',JSON.stringify(utilisateurs));}chargerProfil();}
function chargerPreferences(){const p=lirePreferences();Object.keys(p).forEach(id=>{const el=document.getElementById(id);if(el){if(el.type==='checkbox')el.checked=!!p[id];else el.value=p[id];}});chargerProfil();}
function ouvrirRubriqueProfil(nom){
 const accueil=document.getElementById('profilAccueil');
 if(accueil)accueil.classList.add('cache');
 document.querySelectorAll('#page-profil .profil-rubrique-detail').forEach(el=>el.classList.add('cache'));
 const panneau=document.getElementById('reglage-'+nom);
 if(panneau)panneau.classList.remove('cache');
 if(nom==='confidentialite'||nom==='notifications'){chargerPreferences();if(nom==='notifications'&&typeof actualiserStatutPush==='function')actualiserStatutPush();}
 if(nom==='securite'){
  ['securiteMdpActuel','securiteMdpNouveau','securiteMdpConfirmation'].forEach(id=>{const el=document.getElementById(id);if(el)el.value='';});
 }
 if(nom==='apparence')initialiserTheme();
 if(nom==='stockage'){chargerPreferences();afficherMedias();actualiserResumeStockage();}
 if(nom==='bloques')afficherComptesBloques();
 if(nom==='boutique')afficherVueBoutiquesDjeli(true);
 if(nom==='boutique'&&typeof chargerRubriqueBoutiquePro==='function')chargerRubriqueBoutiquePro();
  if(nom==='canaux'&&typeof chargerMesCanauxProfil==='function')chargerMesCanauxProfil();
  if(nom==='wallet'&&typeof chargerPortefeuilleProfil==='function')chargerPortefeuilleProfil();
}
function lireCacheTaillesMedias(){try{return JSON.parse(localStorage.getItem('ivoirechat-media-sizes')||'{}')||{};}catch(_){return {};}}
function sauverTailleMediaCache(url,taille){if(!url||!(Number(taille)>0))return;try{const c=lireCacheTaillesMedias();c[url]=Number(taille);localStorage.setItem('ivoirechat-media-sizes',JSON.stringify(c));}catch(_){}}
function normaliserTypeStockage(t){const v=String(t||'').toLowerCase();if(v==='photo'||v==='image')return 'photo';if(v==='video')return 'video';if(v==='audio'||v==='vocal')return 'audio';return 'doc';}
function rendreDiagrammeStockage(stats,totalGlobal){
 const wrap=document.getElementById('stockageDiagrammeWrap');
 if(!wrap)return;
 const cats=[
  {key:'photo',label:'Photos',color:'#FF7A00',bytes:stats.photo.bytes,count:stats.photo.count},
  {key:'video',label:'Vidéos',color:'#7B2FF7',bytes:stats.video.bytes,count:stats.video.count},
  {key:'audio',label:'Vocaux / Audios',color:'#16A34A',bytes:stats.audio.bytes,count:stats.audio.count},
  {key:'doc',label:'Documents',color:'#2563EB',bytes:stats.doc.bytes,count:stats.doc.count},
  {key:'calls',label:'Appels (audio/vidéo)',color:'#EC4899',bytes:stats.calls.bytes,count:stats.calls.count},
  {key:'local',label:'Messages & cache',color:'#64748B',bytes:stats.local.bytes,count:0}
 ];
 const total=Math.max(1,totalGlobal);
 const R=52,C=2*Math.PI*R;
 let offset=0;
 const arcs=cats.filter(c=>c.bytes>0).map(c=>{
  const len=(c.bytes/total)*C;
  const arc=`<circle cx="68" cy="68" r="${R}" fill="none" stroke="${c.color}" stroke-width="16" stroke-dasharray="${len.toFixed(2)} ${C.toFixed(2)}" stroke-dashoffset="${(-offset).toFixed(2)}" stroke-linecap="butt"/>`;
  offset+=len;
  return arc;
 }).join('');
 const segs=cats.filter(c=>c.bytes>0).map(c=>{
  const pct=Math.max(2,(c.bytes/total)*100);
  return `<div class="stockage-barre-seg" style="width:${pct.toFixed(1)}%;background:${c.color}" title="${c.label}: ${tailleLisible(c.bytes)}"></div>`;
 }).join('');
 const legende=cats.map(c=>{
  const pct=totalGlobal>0?Math.round((c.bytes/totalGlobal)*100):0;
  const countTxt=c.count>0?` (${c.count})`:'';
  return `<div class="stockage-legende-item"><span class="stockage-legende-gauche"><span class="stockage-puce" style="background:${c.color}"></span><span class="stockage-legende-nom">${c.label}</span><span class="stockage-legende-count">${countTxt}</span></span><span class="stockage-legende-droite">${tailleLisible(c.bytes)} • ${pct}%</span></div>`;
 }).join('');
 wrap.innerHTML=`<div class="stockage-donut-row"><div class="stockage-donut-svg-box"><svg class="stockage-donut-svg" viewBox="0 0 136 136"><circle cx="68" cy="68" r="${R}" fill="none" stroke="rgba(120,120,120,.14)" stroke-width="16"/>${arcs}</svg><div class="stockage-donut-centre"><b>${tailleLisible(totalGlobal)}</b><small>${stats.totalMedias} média${stats.totalMedias>1?'s':''}</small></div></div><div class="stockage-legende">${legende}</div></div><div class="stockage-barre-multi">${segs||'<div class="stockage-barre-seg" style="width:100%;background:#e5e7eb"></div>'}</div>`;
}
function rendreTopChatsStockage(chatStats){
 const box=document.getElementById('stockageTopChats');
 if(!box)return;
 const actifs=chatStats.filter(x=>x.bytes>0||x.count>0).sort((a,b)=>b.bytes-a.bytes||b.count-a.count).slice(0,6);
 if(!actifs.length){box.innerHTML='<p class="reglage-sous-texte">Aucun média échangé dans tes discussions pour le moment.</p>';return;}
 box.innerHTML='';
 actifs.forEach(item=>{
  const row=document.createElement('div');row.className='stockage-top-chat';
  const info=document.createElement('div');info.className='stockage-top-chat-info';
  const b=document.createElement('b');b.textContent=item.chat.nom||'Discussion';
  const sm=document.createElement('small');sm.textContent=`${item.count} média${item.count>1?'s':''} • ${(item.chat.messages||[]).length} message${(item.chat.messages||[]).length>1?'s':''}`;
  info.append(b,sm);
  const right=document.createElement('span');right.className='stockage-top-chat-taille';
  right.innerHTML=`<span>${tailleLisible(item.bytes)}</span><span class="material-icons" style="font-size:18px;color:#888">chevron_right</span>`;
  row.append(info,right);
  row.onclick=()=>{if(typeof window.ivoireOuvrirMediasDiscussion==='function')window.ivoireOuvrirMediasDiscussion(item.chat);};
  box.appendChild(row);
 });
}
let _ivoireStockageHeadEnCours=false;
async function actualiserResumeStockage(){
 const stats={photo:{bytes:0,count:0},video:{bytes:0,count:0},audio:{bytes:0,count:0},doc:{bytes:0,count:0},calls:{bytes:0,count:0},local:{bytes:0,count:0},totalMedias:0};
 try{
  const uid=uidCompteActif()||'local';
  const cData=JSON.parse(localStorage.getItem('ivoirechat-call-data:'+uid)||localStorage.getItem('ivoirechat-call-data:local')||'{}');
  const callVidBytes=Number(cData.videoBytes||0);
  const callAudBytes=Number(cData.audioBytes||0);
  stats.calls.bytes=Number(cData.totalBytes||(callAudBytes+callVidBytes)||0);
  stats.calls.count=Number(cData.callsCount||0);
  if(callVidBytes>0){stats.video.bytes+=callVidBytes;stats.video.count=Math.max(stats.video.count, stats.calls.count);}
 }catch(_){}
 let localBytes=0;
 for(let i=0;i<localStorage.length;i++){const k=localStorage.key(i);if(k&&k.startsWith('ivoirechat-')&&k!=='ivoirechat-media-sizes')localBytes+=new Blob([localStorage.getItem(k)||'']).size;}
 stats.local.bytes=localBytes;
 const vus=new Set();
 const sizeCache=lireCacheTaillesMedias();
 const urlsInconnues=[];
 const idbItems=new Map();
 try{
  const db=await ouvrirBaseMedias();
  const rows=await new Promise((resolve,reject)=>{const tx=db.transaction(IVC_STORE,'readonly'),rq=tx.objectStore(IVC_STORE).getAll();rq.onsuccess=()=>resolve(rq.result||[]);rq.onerror=()=>reject(rq.error);tx.oncomplete=()=>db.close();tx.onerror=()=>{db.close();reject(tx.error);};});
  rows.forEach(r=>{
   const sz=Number(r.blob?.size||r.taille||0);
   const t=normaliserTypeStockage(r.type);
   idbItems.set(r.id,{type:t,size:sz});
   if(r.id)vus.add('idb:'+r.id);
   stats[t].bytes+=sz;stats[t].count++;stats.totalMedias++;
  });
 }catch(e){console.warn('Taille IndexedDB indisponible',e);}
 const chatStats=(Array.isArray(mesChats)?mesChats:[]).map(c=>{
  let cBytes=0,cCount=0;
  (c.messages||[]).forEach(m=>{
   if(!m)return;
   if(m.texte)cBytes+=new Blob([String(m.texte)]).size;
   if(m.mediaUrl){
    const t=normaliserTypeStockage(m.mediaType||(m.type==='audio'?'audio':'doc'));
    const cached=Number(m.mediaSize||sizeCache[m.mediaUrl]||0);
    cCount++;
    if(cached>0)cBytes+=cached;
    else if(/^https?:\/\//i.test(m.mediaUrl)&&!urlsInconnues.includes(m.mediaUrl))urlsInconnues.push(m.mediaUrl);
    if(!vus.has('url:'+m.mediaUrl)){
     vus.add('url:'+m.mediaUrl);
     stats[t].count++;stats.totalMedias++;
     if(cached>0)stats[t].bytes+=cached;
    }
   }else if(m.mediaId&&idbItems.has(m.mediaId)){
    cCount++;cBytes+=idbItems.get(m.mediaId).size;
   }
  });
  return {chat:c,bytes:cBytes,count:cCount};
 });
 const total=stats.photo.bytes+stats.video.bytes+stats.audio.bytes+stats.doc.bytes+stats.calls.bytes+stats.local.bytes;
 const el=document.getElementById('stockageTxt');if(el)el.textContent=tailleLisible(total);
 rendreDiagrammeStockage(stats,total);
 rendreTopChatsStockage(chatStats);
 if(urlsInconnues.length&&!_ivoireStockageHeadEnCours){
  _ivoireStockageHeadEnCours=true;
  Promise.allSettled(urlsInconnues.slice(0,25).map(async u=>{
   try{
    const resp=await fetch(u,{method:'HEAD'});
    const len=Number(resp.headers.get('content-length')||0);
    if(len>0)sauverTailleMediaCache(u,len);
   }catch(_){}
  })).finally(()=>{
   _ivoireStockageHeadEnCours=false;
   const pan=document.getElementById('reglage-stockage');
   if(pan&&!pan.classList.contains('cache'))actualiserResumeStockage();
  });
 }
 return total;
}
function afficherComptesBloques(){
 const el=document.getElementById('listeComptesBloques');if(!el)return;
 const bloques=mesChats.map((c,i)=>({c,i})).filter(x=>x.c&&x.c.bloque);
 if(!bloques.length){el.innerHTML='<div class="reglage-vide"><span class="material-icons">check_circle_outline</span><b>Aucun compte bloqué</b><small>Les personnes que tu bloques apparaîtront ici.</small></div>';return;}
 el.innerHTML=bloques.map(({c,i})=>`<div class="ligne-archive"><span>${echapperHTML(c.nom||'Contact')}</span><button onclick="debloquerContact(${i})">Débloquer</button></div>`).join('');
}
function debloquerContact(i){
 if(!mesChats[i])return;
 mesChats[i].bloque=false;sauvegarderChats();afficherChats();afficherComptesBloques();
}
function fermerRubriqueProfil(){
 document.querySelectorAll('#page-profil .profil-rubrique-detail').forEach(el=>el.classList.add('cache'));
 const accueil=document.getElementById('profilAccueil');
 if(accueil)accueil.classList.remove('cache');
}
function changerMotDePasseLocal(){afficherMessageAuth('La modification du mot de passe nécessite la vérification Supabase sécurisée.');}
async function afficherInfosStockage(){try{const total=await actualiserResumeStockage();afficherToastDjeli('Données DjeliBox sur cet appareil (stockage local + médias IndexedDB) : environ '+tailleLisible(total)+'.');}catch(e){console.warn('Mesure du stockage impossible',e);afficherToastDjeli('Impossible de mesurer tout le stockage sur cet appareil.');}}
async function viderCache(){
 if(!(await confirmerIvoireAsync('Nettoyer le cache','Supprimer uniquement les caches temporaires du navigateur ? Tes discussions, comptes et médias enregistrés seront conservés.','Nettoyer')))return;
 let supprimes=0;try{if('caches' in window){const noms=await caches.keys();for(const nom of noms){if(/^ivoirechat(?:-|$)/i.test(nom)){if(await caches.delete(nom))supprimes++;}}}else{afficherToastDjeli('Ce navigateur ne donne pas accès au nettoyage des caches. Aucune donnée n’a été supprimée.');return;}await actualiserResumeStockage();afficherToastDjeli(supprimes?`${supprimes} cache(s) temporaire(s) supprimé(s). Tes données personnelles ont été conservées.`:'Aucun cache temporaire DjeliBox à supprimer. Tes données ont été conservées.');}catch(e){console.warn('Nettoyage du cache impossible',e);afficherToastDjeli('Le navigateur n’a pas permis de nettoyer les caches. Aucune discussion ni média n’a été supprimé.');}
}
function blobEnDataURL(blob){return new Promise((resolve,reject)=>{const r=new FileReader();r.onload=()=>resolve(String(r.result||''));r.onerror=()=>reject(r.error||new Error('Lecture média impossible'));r.readAsDataURL(blob);});}
function dataURLVersBlob(dataURL){const m=String(dataURL||'').match(/^data:([^;,]+)?(;base64)?,(.*)$/s);if(!m)throw new Error('Média de sauvegarde invalide.');const mime=m[1]||'application/octet-stream';const bin=m[2]?atob(m[3]):decodeURIComponent(m[3]);const bytes=new Uint8Array(bin.length);for(let i=0;i<bin.length;i++)bytes[i]=bin.charCodeAt(i);return new Blob([bytes],{type:mime});}
async function lireTousMediasIDB(){const db=await ouvrirBaseMedias();return new Promise((resolve,reject)=>{const tx=db.transaction(IVC_STORE,'readonly'),rq=tx.objectStore(IVC_STORE).getAll();rq.onsuccess=()=>resolve(rq.result||[]);rq.onerror=()=>reject(rq.error);tx.oncomplete=()=>db.close();tx.onerror=()=>{db.close();reject(tx.error);};});}
async function exporterSauvegardeLocale(){
 try{const medias=[];for(const meta of mediasLocaux){const rec=await lireFichierLocal(meta.id);if(rec?.blob)medias.push({...meta,dataURL:await blobEnDataURL(rec.blob)});}
 const paquet={application:'DjeliBox',format:'ivoirechat-local-backup',version:2,createdAt:new Date().toISOString(),contenuInclus:['discussions et messages locaux','groupes locaux','notifications locales','métadonnées et fichiers médias présents dans IndexedDB'],limites:['Cette sauvegarde ne contient pas les données hébergées dans Firebase.','Les stories, réglages et données de compte ne sont pas inclus.'],chats:mesChats,groupes:mesGroupes,notifications:notificationsLocales,medias};
 const blob=new Blob([JSON.stringify(paquet)],{type:'application/json'});if(blob.size>150*1024*1024&&!(await confirmerIvoireAsync('Sauvegarde volumineuse','La sauvegarde dépasse 150 Mo. Le navigateur peut manquer de mémoire. Continuer ?','Continuer')))return;
 const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='ivoirechat-sauvegarde-'+new Date().toISOString().slice(0,10)+'.json';document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),3000);afficherToastDjeli(`Sauvegarde exportée (${tailleLisible(blob.size)}). Médias inclus : ${medias.length}/${mediasLocaux.length}. Les données Supabase et les stories ne sont pas incluses.`);
 }catch(e){console.error('Export sauvegarde impossible',e);afficherToastDjeli('Impossible de créer la sauvegarde complète. Vérifie l’espace disponible sur ton appareil.');}
}
async function importerSauvegardeLocale(event){
 const f=event?.target?.files?.[0];if(!f)return;
 let db=null,localAvant=null;
 try{
  if(window.ivoireSupabase?.auth?.currentUser)throw new Error('Tu es connecté à Supabase. Cette sauvegarde est locale et ne peut pas remplacer les discussions du cloud. Déconnecte-toi avant de restaurer une sauvegarde locale.');
  if(f.size>200*1024*1024)throw new Error('Fichier trop volumineux pour une restauration sûre dans le navigateur (limite : 200 Mo).');
  const contenu=JSON.parse(await f.text());
  if(!contenu||contenu.format!=='ivoirechat-local-backup'||!Array.isArray(contenu.chats)||![1,2].includes(Number(contenu.version)))throw new Error('Fichier non reconnu ou version incompatible.');
  if(Number(contenu.version)===2&&(!Array.isArray(contenu.groupes)||!Array.isArray(contenu.notifications)||!Array.isArray(contenu.medias)))throw new Error('La sauvegarde V2 est incomplète : groupes, notifications et médias doivent être présents.');
  const groupes=Array.isArray(contenu.groupes)?contenu.groupes:[];
  const notifications=Array.isArray(contenu.notifications)?contenu.notifications:[];
  const mediasSource=Array.isArray(contenu.medias)?contenu.medias:[];
  if(!contenu.chats.every(x=>x&&typeof x==='object'&&!Array.isArray(x))||!groupes.every(x=>x&&typeof x==='object'&&!Array.isArray(x))||!notifications.every(x=>x&&typeof x==='object'&&!Array.isArray(x)))throw new Error('La sauvegarde contient des données de discussion, groupe ou notification invalides.');
  const ids=new Set();let volumeMedias=0;
  const mediasRestaures=mediasSource.map(m=>{
   if(!m||typeof m!=='object'||typeof m.id!=='string'||!m.id.trim()||typeof m.dataURL!=='string'||ids.has(m.id))throw new Error('Un média de la sauvegarde est invalide ou possède un identifiant en double.');
   ids.add(m.id);const blob=dataURLVersBlob(m.dataURL);volumeMedias+=blob.size;
   if(volumeMedias>180*1024*1024)throw new Error('Les médias dépassent la limite de restauration sûre (180 Mo).');
   return {...m,blob};
  });
  const chatsRestaures=contenu.chats;
  const notificationsRestaures=notifications.slice(0,100);
  if(!(await confirmerIvoireAsync('Restaurer la sauvegarde',`${chatsRestaures.length} discussion(s), ${groupes.length} groupe(s), ${notificationsRestaures.length} notification(s) et ${mediasRestaures.length} média(s) seront restaurés localement. Les données Supabase ne sont pas concernées.`,'Restaurer')))return;

  // Préparer les écritures locales avant de toucher à IndexedDB.
  const uid=uidCompteActif();if(!uid)throw new Error('Aucun compte local actif. Connecte-toi à ton compte local avant la restauration.');
  const cles=['ivoirechat-chats:'+uid,'ivoirechat-chats-v2:'+uid,'ivoirechat-groupes:'+uid,'ivoirechat-groupes-v2:'+uid,CLE_NOTIFICATIONS+':'+uid,CLE_NOTIFICATIONS+'-v2:'+uid,'ivoirechat-medias:'+uid,'ivoirechat-medias-v2:'+uid];
  localAvant=new Map(cles.map(k=>[k,localStorage.getItem(k)]));
  const mediasMeta=mediasRestaures.map(({dataURL,blob,...m})=>({...m,taille:Number(m.taille)||blob.size}));
  const ecrireListe=(base,val)=>{const brut=JSON.stringify(val);localStorage.setItem(base+':'+uid,brut);localStorage.setItem(base+'-v2:'+uid,brut);};
  try{
   ecrireListe('ivoirechat-chats',chatsRestaures);ecrireListe('ivoirechat-groupes',groupes);ecrireListe('ivoirechat-notifications',notificationsRestaures);ecrireListe('ivoirechat-medias',mediasMeta);
  }catch(e){for(const [k,v] of localAvant){try{if(v===null)localStorage.removeItem(k);else localStorage.setItem(k,v);}catch(_){}}localAvant=null;throw new Error('Espace local insuffisant pour préparer la restauration. Aucune discussion ni média existant n’a été remplacé.');}

  db=await ouvrirBaseMedias();
  await new Promise((resolve,reject)=>{
   const tx=db.transaction(IVC_STORE,'readwrite'),store=tx.objectStore(IVC_STORE);
   (mediasLocaux||[]).forEach(m=>{if(m?.id)store.delete(m.id);});
   mediasRestaures.forEach(m=>store.put({id:m.id,blob:m.blob,nom:m.nom||'Fichier',type:m.type||'document',taille:Number(m.taille)||m.blob.size,date:m.date||new Date().toISOString()}));
   tx.oncomplete=resolve;tx.onerror=()=>reject(tx.error||new Error('Écriture des médias impossible'));tx.onabort=()=>reject(tx.error||new Error('Restauration des médias annulée'));
  });
  db.close();db=null;localAvant=null;
  mesChats=chatsRestaures;mesGroupes=groupes;notificationsLocales=notificationsRestaures;mediasLocaux=mediasMeta;
  normaliserGroupes();afficherChats();afficherGroupes();afficherNotifications();await afficherMedias();await actualiserResumeStockage();
  afficherToastDjeli('Sauvegarde locale restaurée sur cet appareil. Les données Supabase, les stories et les réglages ne sont pas inclus.');
 }catch(e){if(db)try{db.close();}catch(_){}if(localAvant){for(const [k,v] of localAvant){try{if(v===null)localStorage.removeItem(k);else localStorage.setItem(k,v);}catch(_){}}}console.error('Import sauvegarde impossible',e);afficherToastDjeli(e.message||'Restauration impossible. Vérifie l’espace disponible sur ton appareil.');}
 finally{if(event?.target)event.target.value='';}
}
function supprimerCompte(){ouvrirSaisieIvoire('Supprimer les données locales','Cette action efface les données DjeliBox de cet appareil. Tape SUPPRIMER en majuscules pour confirmer.','SUPPRIMER','','Supprimer',(val)=>{if(String(val||'').trim()!=='SUPPRIMER'){showSaisieErrIvoire('Tape exactement SUPPRIMER en majuscules.');return false;}localStorage.clear();if(indexedDB?.deleteDatabase)try{indexedDB.deleteDatabase('ivoirechat-medias-db');}catch(_){}location.reload();});}
function deconnexion(){const p=document.getElementById('popupDeconnexion');if(p){p.classList.remove('cache');return;}return confirmerDeconnexion();}function fermerPopupDeconnexion(){document.getElementById('popupDeconnexion')?.classList.add('cache');}async function confirmerDeconnexion(){const bouton=document.querySelector('[onclick="confirmerDeconnexion()"]');if(bouton){bouton.disabled=true;bouton.textContent='Déconnexion…';}sauvegarderChats();sauvegarderListeCompte('ivoirechat-groupes',mesGroupes);sauvegarderListeCompte('ivoirechat-historique-appels',historiqueAppels);sauvegarderListeCompte('ivoirechat-medias',mediasLocaux);sauverNotifications();sauvegarderStories();try{const reg=await navigator.serviceWorker?.getRegistration(),sub=await reg?.pushManager?.getSubscription();if(sub){const fin=sub.endpoint;await sub.unsubscribe();await window.ivoireDataSync?.removePushSubscription?.(uidCompteActif(),fin);}}catch(e){console.warn('Retrait push impossible',e);}try{if(window.ivoireSupabase?.auth?.currentUser)await window.ivoireSupabase.deconnecter();}catch(e){console.error('Déconnexion Supabase impossible',e);afficherMessageAuth('La déconnexion sécurisée a échoué. Vérifie Internet puis réessaie.');if(bouton){bouton.disabled=false;bouton.textContent='Se déconnecter';}return false;}fermerPopupDeconnexion();['ivoirechat-identifiant','ivoirechat-nom','ivoirechat-email','ivoirechat-tel','ivoirechat-supabase-uid'].forEach(k=>localStorage.removeItem(k));mesChats=[];mesGroupes=[];historiqueAppels=[];mediasLocaux=[];notificationsLocales=[];storiesLocales=[];discussionActive=-1;clearInterval(intervalAppel);document.getElementById('ecranAppel')?.classList.add('cache');document.getElementById('app')?.classList.remove('actif');document.getElementById('login')?.classList.add('actif');document.body.classList.remove('en-discussion');if(bouton){bouton.disabled=false;bouton.textContent='Se déconnecter';}return true;}
// ===== MEDIAS =====
const IVC_DB='ivoirechat-medias-db',IVC_STORE='fichiers';let enregistrementVocalActif=null,fluxMicroVocal=null,morceauxVocal=[],vocalEnAttente=null,vocalApercuUrl=null,vocalDureeEnAttente=0,vocalDebutMs=0;
function ouvrirBaseMedias(){return new Promise((res,rej)=>{if(!window.indexedDB){rej(new Error('IndexedDB indisponible'));return;}const req=indexedDB.open(IVC_DB,1);req.onupgradeneeded=()=>{const db=req.result;if(!db.objectStoreNames.contains(IVC_STORE))db.createObjectStore(IVC_STORE,{keyPath:'id'});};req.onsuccess=()=>res(req.result);req.onerror=()=>rej(req.error);});}
async function stockerFichierLocal(file,meta){const db=await ouvrirBaseMedias();return new Promise((res,rej)=>{const tx=db.transaction(IVC_STORE,'readwrite');tx.objectStore(IVC_STORE).put({id:meta.id,blob:file,nom:meta.nom,type:meta.type,taille:meta.taille,date:meta.date});tx.oncomplete=()=>{db.close();res(true);};tx.onerror=()=>{db.close();rej(tx.error);};});}
async function lireFichierLocal(id){const db=await ouvrirBaseMedias();return new Promise((res,rej)=>{const tx=db.transaction(IVC_STORE,'readonly'),rq=tx.objectStore(IVC_STORE).get(id);rq.onsuccess=()=>{db.close();res(rq.result||null);};rq.onerror=()=>{db.close();rej(rq.error);};});}
async function supprimerFichierLocal(id){const db=await ouvrirBaseMedias();return new Promise((res,rej)=>{const tx=db.transaction(IVC_STORE,'readwrite');tx.objectStore(IVC_STORE).delete(id);tx.oncomplete=()=>{db.close();res();};tx.onerror=()=>{db.close();rej(tx.error);};});}
function tailleLisible(n){return n<1024*1024?(n/1024).toFixed(0)+' Ko':(n/1024/1024).toFixed(1)+' Mo';}
const IVOIRE_LIMITES_MEDIA = {
  image: 2 * 1024 * 1024,
  video: 10 * 1024 * 1024,
  audio: 3 * 1024 * 1024,
  doc: 5 * 1024 * 1024
};
function typeMediaQuota(file, hint = '') {
  const mime = String(file?.type || '').toLowerCase();
  if (mime.startsWith('image/') || hint === 'camera' || hint === 'image' || hint === 'photo') return 'image';
  if (mime.startsWith('video/') || hint === 'video') return 'video';
  if (mime.startsWith('audio/') || hint === 'audio') return 'audio';
  return 'doc';
}
async function compresserImageAuto(file, maxDim = 1280, quality = 0.78) {
  try {
    if (!file || !String(file.type || '').startsWith('image/') || String(file.type || '').includes('gif')) return file;
    const url = URL.createObjectURL(file);
    const img = await new Promise((resolve, reject) => {
      const i = new Image();
      i.onload = () => resolve(i);
      i.onerror = reject;
      i.src = url;
    });
    URL.revokeObjectURL(url);
    let w = img.naturalWidth || img.width;
    let h = img.naturalHeight || img.height;
    if (!w || !h) return file;
    if (w > maxDim || h > maxDim) {
      if (w >= h) { h = Math.round((h * maxDim) / w); w = maxDim; }
      else { w = Math.round((w * maxDim) / h); h = maxDim; }
    }
    const canvas = document.createElement('canvas');
    canvas.width = w; canvas.height = h;
    const ctx = canvas.getContext('2d');
    if (!ctx) return file;
    ctx.drawImage(img, 0, 0, w, h);
    const blob = await new Promise(res => canvas.toBlob(res, 'image/jpeg', quality));
    if (!blob || blob.size >= file.size) return file;
    const baseName = String(file.name || 'photo.jpg').replace(/\.[^.]+$/, '') + '.jpg';
    return new File([blob], baseName, { type: 'image/jpeg', lastModified: Date.now() });
  } catch (_) {
    return file;
  }
}
async function preparerEtValiderMedias(rawFiles, hint = '', maxCount = 4) {
  const list = Array.from(rawFiles || []);
  const tropDeFichiers = list.length > maxCount;
  const valides = [];
  const refuses = [];
  for (const raw of list.slice(0, maxCount)) {
    const kind = typeMediaQuota(raw, hint);
    const file = kind === 'image' ? await compresserImageAuto(raw, 1280, 0.78) : raw;
    const maxBytes = IVOIRE_LIMITES_MEDIA[kind] || IVOIRE_LIMITES_MEDIA.doc;
    if (file.size > maxBytes) {
      const maxMo = Math.round(maxBytes / (1024 * 1024));
      refuses.push({ name: raw.name || 'Fichier', maxMo, kind });
      continue;
    }
    valides.push(file);
  }
  if (tropDeFichiers && typeof afficherToastIvoire === 'function') {
    afficherToastIvoire('Maximum ' + maxCount + ' fichiers à la fois : les ' + maxCount + ' premiers sont retenus.', 'info');
  }
  if (refuses.length && typeof afficherToastIvoire === 'function') {
    const msg = refuses.map(r => r.name + ' (> ' + r.maxMo + ' Mo)').join(', ');
    afficherToastIvoire('Fichier(s) ignoré(s) : ' + msg, 'error');
  }
  return valides;
}
window.compresserImageAuto = compresserImageAuto;
window.preparerEtValiderMedias = preparerEtValiderMedias;
async function envoyerFichier(e,type){
 const rawFiles=Array.from(e?.target?.files||[]);
 if(!rawFiles.length)return;
 const files=await preparerEtValiderMedias(rawFiles,type,4);
 if(!files.length){if(e?.target)e.target.value='';return;}
 const box=document.getElementById('messagesBox');
 let sentCount=0;
 try{
  for(const file of files){
   const isVid=String(file.type||'').startsWith('video/')||type==='video';
   const id='media-'+Date.now().toString(36)+'-'+Math.random().toString(36).slice(2,8);
   const typeFinal=type==='camera'?'photo':(type==='galerie'?(isVid?'video':'photo'):type);
   const meta={id,nom:file.name||'Fichier',type:typeFinal,taille:file.size,date:new Date().toISOString(),...(typeFinal==='audio'?{durationSeconds:Number(file.ivoireDurationSeconds)||0}:{})};
   await stockerFichierLocal(file,meta);
   mediasLocaux.unshift(meta);
   const url=URL.createObjectURL(file);
   const label=meta.type==='photo'?'Photo':meta.type==='video'?'Vidéo':meta.type==='audio'?'Message vocal':meta.nom;
   if(discussionActive>=0&&mesChats[discussionActive]){
    const c=mesChats[discussionActive];
    if(!c.messages)c.messages=[];
    c.messages.push({id:'msg-'+genererIdentifiantLocal(),texte:label,moi:true,auteurUid:uidCompteActif(),heure:heureMaintenant(),timestamp:Date.now(),mediaId:id,mediaType:meta.type,...(meta.type==='audio'?{durationSeconds:meta.durationSeconds||0}:{})});
    c.dernier=meta.type==='photo'?'Photo':meta.type==='video'?'Vidéo':meta.type==='audio'?'Message vocal':'Document';
    c.dernierType=meta.type;
    c.dernierMoi=true;
    c.heure=heureMaintenant();
    c.updatedAt=Date.now();
   }
   if(box){
    const div=document.createElement('div');
    div.className='msg envoye';
    div.textContent=label;
    if(meta.type==='photo'){const im=document.createElement('img');im.src=url;div.appendChild(im);}
    else if(meta.type==='video'){const v=document.createElement('video');v.src=url;v.controls=true;div.appendChild(v);}
    else if(meta.type==='audio'){const a=document.createElement('audio');a.src=url;a.controls=true;div.appendChild(a);}
    box.appendChild(div);
   }
   sentCount++;
  }
  if(sentCount>0){
   sauvegarderListeCompte('ivoirechat-medias',mediasLocaux);
   if(discussionActive>=0&&mesChats[discussionActive]){sauvegarderChats();afficherChats();}
   afficherMedias();
   if(box)box.scrollTop=box.scrollHeight;
  }
 }catch(err){
  if(typeof afficherToastIvoire==='function')afficherToastIvoire('Impossible de conserver ce fichier sur cet appareil.','error');
 }finally{
  if(e?.target)e.target.value='';
 }
}
function formaterDureeAudio(secondes){const s=Math.max(0,Math.floor(Number(secondes)||0));return Math.floor(s/60).toString().padStart(2,'0')+':'+(s%60).toString().padStart(2,'0');}
function afficherApercuVocal(blob,fallbackSec=0){
 vocalEnAttente=blob;vocalDureeEnAttente=Math.max(0,Number(fallbackSec)||0);
 if(vocalApercuUrl)URL.revokeObjectURL(vocalApercuUrl);
 vocalApercuUrl=URL.createObjectURL(blob);
 const popup=document.getElementById('popupApercuVocal'),audio=document.getElementById('audioApercuVocal'),duree=document.getElementById('dureeApercuVocal');
 if(!popup||!audio){return;}
 audio.src=vocalApercuUrl;
 audio.onloadedmetadata=()=>{
  if(Number.isFinite(audio.duration)&&audio.duration>0)vocalDureeEnAttente=audio.duration;
  if(duree)duree.textContent=formaterDureeAudio(vocalDureeEnAttente);
 };
 if(duree)duree.textContent=vocalDureeEnAttente>0?formaterDureeAudio(vocalDureeEnAttente):'00:01';
 popup.classList.remove('cache');
}
function annulerApercuVocal(){const popup=document.getElementById('popupApercuVocal'),audio=document.getElementById('audioApercuVocal');if(audio){audio.pause();audio.removeAttribute('src');audio.load();}popup?.classList.add('cache');vocalEnAttente=null;vocalDureeEnAttente=0;if(vocalApercuUrl){URL.revokeObjectURL(vocalApercuUrl);vocalApercuUrl=null;}}
async function envoyerApercuVocal(){
 if(!vocalEnAttente)return;
 const blob=vocalEnAttente,duree=vocalDureeEnAttente;
 annulerApercuVocal();
 const bType=(blob.type||'audio/webm').toLowerCase();
 const ext=bType.includes('mp4')?'mp4':(bType.includes('ogg')?'ogg':'webm');
 const file=new File([blob],'message-vocal-'+Date.now()+'.'+ext,{type:blob.type||'audio/webm'});
 file.ivoireDurationSeconds=duree;
 await envoyerFichier({target:{files:[file],value:''}},'audio');
}
let vocalTimerLive=null,vocalSecondesLive=0,vocalEnPause=false,vocalActionApresStop='send';
function majAffichageBarreVocale(active){
 const normale=document.querySelector('#page-discussion .barre-ecrire:not(.barre-enregistrement-vocal)');
 const barre=document.getElementById('barreEnregistrementVocal');
 if(normale)normale.classList.toggle('cache',active);
 if(barre)barre.classList.toggle('cache',!active);
 const pt=document.getElementById('pointEnregActif'),ondes=document.getElementById('ondesEnregLive'),btnP=document.getElementById('btnVocalPause');
 if(pt)pt.classList.toggle('en-pause',vocalEnPause);
 if(ondes)ondes.classList.toggle('en-pause',vocalEnPause);
 if(btnP)btnP.innerHTML='<span class="material-icons">'+(vocalEnPause?'mic':'pause')+'</span>';
}
function majTimerVocalLive(){
 const el=document.getElementById('dureeEnregLive');
 if(!el)return;
 const m=Math.floor(vocalSecondesLive/60),s=String(vocalSecondesLive%60).padStart(2,'0');
 el.textContent=m+':'+s;
}
function annulerEnregistrementVocal(){
 vocalActionApresStop='cancel';
 clearInterval(vocalTimerLive);vocalTimerLive=null;
 emettreEtatSaisie(false);
 if(enregistrementVocalActif&&enregistrementVocalActif.state!=='inactive'){try{enregistrementVocalActif.stop();}catch(_){}}
 else{fluxMicroVocal?.getTracks().forEach(t=>t.stop());fluxMicroVocal=null;enregistrementVocalActif=null;majAffichageBarreVocale(false);}
}
function basculerPauseVocal(){
 if(!enregistrementVocalActif)return;
 if(enregistrementVocalActif.state==='recording'&&typeof enregistrementVocalActif.pause==='function'){
  enregistrementVocalActif.pause();vocalEnPause=true;
 }else if(enregistrementVocalActif.state==='paused'&&typeof enregistrementVocalActif.resume==='function'){
  enregistrementVocalActif.resume();vocalEnPause=false;
 }
 majAffichageBarreVocale(true);
}
function envoyerEnregistrementVocal(){
 vocalActionApresStop='send';
 clearInterval(vocalTimerLive);vocalTimerLive=null;
 emettreEtatSaisie(false);
 if(enregistrementVocalActif&&enregistrementVocalActif.state!=='inactive'){enregistrementVocalActif.stop();}
}
async function enregistrerVocal(){
 if(enregistrementVocalActif){envoyerEnregistrementVocal();return;}
 if(discussionActive<0||!mesChats[discussionActive]){afficherToastDjeli('Ouvre une discussion avant d’enregistrer un message vocal.');return;}
 if(mesChats[discussionActive].bloque){afficherMessageAuth('Contact bloqué. Débloque-le dans le menu pour lui écrire.','info');return;}
 if(!navigator.mediaDevices?.getUserMedia||!window.MediaRecorder){afficherToastDjeli('L’enregistrement vocal n’est pas pris en charge par ce navigateur.');return;}
 if(!window.isSecureContext){afficherToastDjeli('Le microphone nécessite une connexion sécurisée HTTPS ou localhost.');return;}
 try{
  try{fluxMicroVocal=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true,noiseSuppression:true,autoGainControl:true,channelCount:1,sampleRate:48000}});}
  catch(_){fluxMicroVocal=await navigator.mediaDevices.getUserMedia({audio:true});}
  morceauxVocal=[];vocalSecondesLive=0;vocalEnPause=false;vocalActionApresStop='send';
  const mime=['audio/webm;codecs=opus','audio/webm','audio/mp4'].find(t=>MediaRecorder.isTypeSupported?.(t));
  const recOpts={...(mime?{mimeType:mime}:{}),audioBitsPerSecond:24000};
  try{enregistrementVocalActif=new MediaRecorder(fluxMicroVocal,recOpts);}
  catch(_){enregistrementVocalActif=new MediaRecorder(fluxMicroVocal,mime?{mimeType:mime}:undefined);}
  const recorder=enregistrementVocalActif;
  recorder.ondataavailable=e=>{if(e.data&&e.data.size)morceauxVocal.push(e.data);};
  vocalDebutMs=Date.now();
  recorder.onstop=async()=>{
   clearInterval(vocalTimerLive);vocalTimerLive=null;
   emettreEtatSaisie(false);
   const sec=Math.max(1,vocalSecondesLive||Math.round((Date.now()-vocalDebutMs)/1000));
   const mimeOut=recorder.mimeType||'audio/webm';
   const blob=new Blob(morceauxVocal,{type:mimeOut});
   fluxMicroVocal?.getTracks().forEach(t=>t.stop());fluxMicroVocal=null;enregistrementVocalActif=null;
   majAffichageBarreVocale(false);
   if(vocalActionApresStop==='cancel'||!blob.size)return;
   const bType=mimeOut.toLowerCase();
   const ext=bType.includes('mp4')?'mp4':(bType.includes('ogg')?'ogg':'webm');
   const file=new File([blob],'message-vocal-'+Date.now()+'.'+ext,{type:mimeOut});
   file.ivoireDurationSeconds=sec;
   await envoyerFichier({target:{files:[file],value:''}},'audio');
  };
  let _vocalAudioCtx=null,_vocalAnimId=0;
  try{
   const AC=window.AudioContext||window.webkitAudioContext;
   const ondesEl=document.getElementById('ondesEnregLive');
   if(AC&&ondesEl){
    _vocalAudioCtx=new AC();
    const src=_vocalAudioCtx.createMediaStreamSource(fluxMicroVocal);
    const analyser=_vocalAudioCtx.createAnalyser();analyser.fftSize=32;
    src.connect(analyser);
    const data=new Uint8Array(analyser.frequencyBinCount);
    const spans=Array.from(ondesEl.querySelectorAll('span'));
    const tick=()=>{
     if(!enregistrementVocalActif)return;
     analyser.getByteFrequencyData(data);
     if(!vocalEnPause){
      spans.forEach((sp,idx)=>{
       const val=data[(idx*2)%data.length]||0;
       const h=Math.max(4,Math.min(24,Math.round(4+(val/255)*20)));
       sp.style.height=h+'px';
      });
     }
     _vocalAnimId=requestAnimationFrame(tick);
    };
    _vocalAnimId=requestAnimationFrame(tick);
   }
  }catch(_){}
  const _origOnStop=recorder.onstop;
  recorder.onstop=async(ev)=>{
   if(_vocalAnimId)cancelAnimationFrame(_vocalAnimId);
   if(_vocalAudioCtx)try{_vocalAudioCtx.close();}catch(_){}
   const ondesEl=document.getElementById('ondesEnregLive');
   if(ondesEl)ondesEl.querySelectorAll('span').forEach(sp=>{sp.style.height='';});
   if(typeof _origOnStop==='function')await _origOnStop(ev);
  };
  recorder.start(250);
  majAffichageBarreVocale(true);
  majTimerVocalLive();
  emettreEtatSaisie('recording');
  vocalTimerLive=setInterval(()=>{
   if(!vocalEnPause){vocalSecondesLive++;majTimerVocalLive();if(vocalSecondesLive%3===0)emettreEtatSaisie('recording');}
  },1000);
 }catch(err){
  clearInterval(vocalTimerLive);vocalTimerLive=null;
  emettreEtatSaisie(false);
  fluxMicroVocal?.getTracks().forEach(t=>t.stop());fluxMicroVocal=null;enregistrementVocalActif=null;
  majAffichageBarreVocale(false);
  afficherToastDjeli('Impossible de démarrer le microphone. Vérifie son autorisation pour DjeliBox.');
 }
}
async function afficherMedias(f='tous'){const grid=document.getElementById('gridMedia');if(!grid)return;const liste=mediasLocaux.filter(m=>f==='tous'||m.type===f);grid.innerHTML='';if(!liste.length){grid.innerHTML='<p>Aucun média enregistré sur cet appareil.</p>';return;}for(const m of liste){const card=document.createElement('div');card.className='carte-media carte-media-fichier';const t=document.createElement('b');t.textContent=m.type==='photo'?'Photo':m.type==='video'?'Vidéo':m.type==='audio'?'Audio':'Document';const n=document.createElement('small');n.textContent=m.nom+' - '+tailleLisible(m.taille);const o=document.createElement('button');o.textContent='Ouvrir';o.onclick=async()=>{try{const rec=await lireFichierLocal(m.id);if(!rec){afficherToastDjeli('Fichier introuvable.');return;}const url=URL.createObjectURL(rec.blob);const w=window.open('','_blank');if(!w)return;const el=m.type==='photo'?w.document.createElement('img'):w.document.createElement(m.type);el.src=url;if(m.type!=='photo')el.controls=true;el.style.maxWidth='100%';w.document.body.appendChild(el);}catch(e){afficherToastDjeli('Impossible d’ouvrir ce média.');}};const s=document.createElement('button');s.textContent='Supprimer';s.onclick=async()=>{if(!(await confirmerIvoireAsync('Supprimer le média','Supprimer ce média de cet appareil ?','Supprimer')))return;await supprimerFichierLocal(m.id);mediasLocaux=mediasLocaux.filter(x=>x.id!==m.id);sauvegarderListeCompte('ivoirechat-medias',mediasLocaux);afficherMedias(f);};card.append(t,n,o,s);grid.appendChild(card);}}
function filtrerMedia(f,btn){document.querySelectorAll('.tabs-media button').forEach(b=>b.classList.remove('actif'));if(btn)btn.classList.add('actif');afficherMedias(f);}
function supprimerMedias(){mediasLocaux=[];sauvegarderListeCompte('ivoirechat-medias',[]);afficherMedias();afficherToastDjeli('Médias supprimés');}
// ===== INIT =====
if(uidCompteActif()){chargerDonneesCompte();normaliserChats();afficherChats();normaliserGroupes();afficherGroupes();afficherStories();}else{mesChats=[];mesGroupes=[];}changerPays();afficherListeContacts();chargerProfil();initialiserTheme();afficherHistoriqueAppels();afficherMedias();basculerAuth('connexion');appliquerLangue();mettreCompteurNotifications();
document.getElementById('messagesBox')?.addEventListener('click',fermerMenuPlus);
document.addEventListener('click',function(e){if(!e.target.closest('#menuNouveauChat')&&!e.target.closest('#page-chats .fab'))fermerMenuNouveauChat();if(!e.target.closest('#menuPrincipal')&&!e.target.closest('button[onclick="ouvrirMenu3Points()"]'))fermerMenuPrincipal();if(!e.target.closest('#menuContactsPlus')&&!e.target.closest('button[onclick="ouvrirMenuContactsPlus()"]'))fermerMenuContactsPlus();});

// ===== MENUS CONTEXTUELS ET GESTION DES DISCUSSIONS =====
let contexteActuel=null, minuteurAppuiLong=null, appuiLongDeclenche=false;
function ouvrirMenuContextuel(type, index=null, messageId=null){
  contexteActuel={type,index,messageId};window.contexteActuel=contexteActuel;const zone=document.getElementById('menuContextuel');if(!zone)return;
  const chat=type==='chat'?mesChats[index]:mesChats[discussionActive];const nom=chat?.nom||'Discussion';
  let actions=[];
  if(type==='message'){
    const m=(chat?.messages||[]).find(x=>x.id===messageId);if(!m)return;
    actions=[...(m.moi?[['edit','Modifier'],['delete-all','Supprimer pour tout le monde']]:[]),[m.favori?'unfavorite':'favorite',m.favori?'Retirer des favoris':'Ajouter aux favoris'],['delete-me','Supprimer pour moi'],['copy','Copier'],['reply','Répondre']];
  }else if(type==='chat'){
    actions=[[chat?.epingle?'unpin':'pin',chat?.epingle?'Désépingler':'Épingler la discussion'],[chat?.archive?'unarchive':'archive',chat?.archive?'Restaurer la discussion':'Archiver la discussion'],['unread','Marquer comme non lu'],[chat?.silence?'unsilence':'silence',chat?.silence?'Réactiver les notifications':'Désactiver les notifications'],['remove','Supprimer la discussion']];
  }else{
    actions=[['profile','Voir le profil'],['search','Rechercher dans la discussion'],['media','Médias, liens et documents'],[chat?.silence?'unsilence':'silence',chat?.silence?'Réactiver les notifications':'Désactiver les notifications'],[chat?.epingle?'unpin':'pin',chat?.epingle?'Désépingler la discussion':'Épingler la discussion'],[chat?.bloque?'unblock':'block',chat?.bloque?'Débloquer le contact':'Bloquer le contact'],['report','Signaler le contact'],['clear','Effacer la discussion']];
  }
  const icoMap={edit:'edit','delete-all':'delete_forever','delete-me':'delete_outline',favorite:'star',unfavorite:'star_border',copy:'content_copy',reply:'reply',pin:'push_pin',unpin:'push_pin',archive:'archive',unarchive:'unarchive',unread:'mark_chat_unread',silence:'notifications_off',unsilence:'notifications_active',remove:'delete',profile:'person',search:'search',media:'photo_library',block:'block',unblock:'check_circle',report:'flag',clear:'cleaning_services'};
  zone.innerHTML=`<div class="fond-menu-contextuel" onclick="fermerMenuContextuel()"></div><div class="carte-menu-contextuel" role="menu"><div class="entete-menu-contextuel"><b>${echapperHTML(type==='message'?'Options du message':type==='chat'?'Gérer la discussion':nom)}</b><button onclick="fermerMenuContextuel()" aria-label="Fermer">×</button></div>${actions.map(([a,l])=>`<button class="action-contextuelle ${a.includes('delete')||a==='remove'||a==='clear'||a==='block'||a==='report'?'action-danger':''}" onclick="executerActionContextuelle('${a}')"><span class="material-icons menu-ctx-ico">${icoMap[a]||'chevron_right'}</span>${echapperHTML(l)}</button>`).join('')}</div>`;
  zone.classList.remove('cache');
}

function preparerReponseMessage(m){
  if(!m)return;
  window.ivoireReplyTargetId=m.id;
  const c=mesChats[discussionActive];
  const band=document.getElementById('bandeauReponseMsg');
  const aut=document.getElementById('bandeauReponseAuteur');
  const ext=document.getElementById('bandeauReponseExtrait');
  if(aut)aut.textContent=m.moi?'Vous':(c?.nom||'Contact');
  if(ext)ext.textContent=String(m.texte||m.mediaName||(m.type==='audio'?'🎙️ Message vocal':'Média')).slice(0,80);
  if(band)band.classList.remove('cache');
  const inp=document.getElementById('inputMsg');
  if(inp){inp.focus();if(typeof surSaisieMessage==='function')surSaisieMessage();}
}
window.preparerReponseMessage=preparerReponseMessage;

function annulerReponseMessage(){
  window.ivoireReplyTargetId=null;
  document.getElementById('bandeauReponseMsg')?.classList.add('cache');
}
window.annulerReponseMessage=annulerReponseMessage;

function fermerMenuContextuel(){document.getElementById('menuContextuel')?.classList.add('cache');contexteActuel=null;window.contexteActuel=null;}
async function executerActionContextuelle(action){const ctx=contexteActuel;if(!ctx)return;const c=ctx.type==='chat'?mesChats[ctx.index]:mesChats[discussionActive];if(!c)return;
  if(ctx.type==='message'){
    const i=(c.messages||[]).findIndex(m=>m.id===ctx.messageId);if(i<0)return;const m=c.messages[i];
    if(action==='edit'){if(!m.moi)return;ouvrirEditeurMessage(m.id,m.texte||'');fermerMenuContextuel();return;}
    else if(action==='delete-all'){if(!m.moi||!(await confirmerIvoireAsync('Supprimer le message','Retirer ce message de cet appareil ?','Supprimer')))return;c.messages.splice(i,1);}
    else if(action==='delete-me'){if(!(await confirmerIvoireAsync('Supprimer pour moi','Supprimer ce message de cette discussion sur cet appareil ?','Supprimer')))return;c.messages.splice(i,1);}
    else if(action==='favorite'||action==='unfavorite'){m.favori=(action==='favorite');}else if(action==='copy'){navigator.clipboard?.writeText(m.texte||'').then(()=>afficherToastDjeli('Message copié.')).catch(()=>afficherToastDjeli('Copie non disponible dans ce navigateur.'));}
    else if(action==='reply'){preparerReponseMessage(m);}
    if(action.startsWith('delete')){c.dernier=c.messages.at(-1)?.texte||'';c.dernierMoi=!!c.messages.at(-1)?.moi;}
    sauvegarderChats();afficherMessages();afficherChats();fermerMenuContextuel();return;
  }
  if(action==='pin'||action==='unpin')c.epingle=action==='pin';
  else if(action==='archive'||action==='unarchive')c.archive=action==='archive';
  else if(action==='silence'||action==='unsilence')c.silence=action==='silence';
  else if(action==='unread')c.nonLus=Math.max(1,Number(c.nonLus)||0);
  else if(action==='remove'){if(!(await confirmerIvoireAsync('Retirer la discussion','Retirer cette discussion de ta liste ? Son historique local sera supprimé.','Retirer')))return;mesChats.splice(ctx.index,1);}
  else if(action==='profile'){fermerMenuContextuel();ouvrirProfilContact();return;}
  else if(action==='search'){fermerMenuContextuel();ouvrirRechercheDiscussion();return;}
  else if(action==='media'){fermerMenuContextuel();document.body.classList.remove('en-discussion');aller('profil');ouvrirRubriqueProfil('stockage');afficherMedias();return;}
  else if(action==='block'){if(!(await confirmerIvoireAsync('Bloquer le contact','Bloquer ce contact sur cet appareil ?','Bloquer')))return;c.bloque=true;}else if(action==='unblock'){if(!(await confirmerIvoireAsync('Débloquer le contact','Débloquer ce contact ?','Débloquer')))return;c.bloque=false;}
  else if(action==='report'){fermerMenuContextuel();if(typeof ouvrirSignalement==='function'){ouvrirSignalement('user',c.uid||c.id||'',c.nom||'Contact');}return;}
  else if(action==='clear'){
    if(!(await confirmerIvoireAsync('Effacer la discussion','Effacer tous les messages de cette discussion ?','Effacer')))return;
    const uid=uidCompteActif();
    if(uid&&c.messages?.length){
      try{
        const key='ivoirechat-deleted-msgs:'+uid;
        const del=new Set(JSON.parse(localStorage.getItem(key)||'[]'));
        c.messages.forEach(m=>{if(m?.id)del.add(m.id);});
        localStorage.setItem(key,JSON.stringify([...del].slice(-500)));
      }catch(_){}
    }
    c.messages=[];c.dernier='';
    if(typeof afficherMessages==='function')afficherMessages();
  }
  if(typeof sauverPreferencesChatsCloud==='function')sauverPreferencesChatsCloud(mesChats);sauvegarderChats();afficherChats();fermerMenuContextuel();
}
let _icMenuOpenedAt=0,_icLpStartX=0,_icLpStartY=0;
function demarrerAppuiLong(type,index,id){appuiLongDeclenche=false;clearTimeout(minuteurAppuiLong);minuteurAppuiLong=setTimeout(()=>{appuiLongDeclenche=true;_icMenuOpenedAt=Date.now();ouvrirMenuContextuel(type,index,id);},520);}
function annulerAppuiLong(){clearTimeout(minuteurAppuiLong);}
document.addEventListener('pointerdown',e=>{
 if(e.target.closest('#menuContextuel'))return;
 _icLpStartX=e.clientX||0;_icLpStartY=e.clientY||0;
 const msg=e.target.closest('#messagesBox .msg');
 const chat=e.target.closest('#listeChats .chat');
 if(msg){demarrerAppuiLong('message',null,msg.dataset.messageId);}
 else if(chat){demarrerAppuiLong('chat',Number(chat.dataset.chatIndex),null);}
});
document.addEventListener('pointermove',e=>{
 if(!minuteurAppuiLong)return;
 if(Math.abs((e.clientX||0)-_icLpStartX)>10||Math.abs((e.clientY||0)-_icLpStartY)>10){annulerAppuiLong();}
},{passive:true});
function finAppuiLong(){annulerAppuiLong();if(appuiLongDeclenche)setTimeout(()=>{appuiLongDeclenche=false;},380);}
document.addEventListener('pointerup',finAppuiLong);document.addEventListener('pointercancel',finAppuiLong);
document.addEventListener('click',e=>{
 if(_icMenuOpenedAt&&Date.now()-_icMenuOpenedAt<380){e.preventDefault();e.stopImmediatePropagation();return;}
 if(e.target.closest('#menuContextuel')){appuiLongDeclenche=false;return;}
 if(appuiLongDeclenche){e.preventDefault();e.stopImmediatePropagation();appuiLongDeclenche=false;}
},true);


function ouvrirEditeurMessage(id,texte){const zone=document.getElementById('popupEditionMessage');if(!zone)return;zone.innerHTML=`<div class="fond-menu-contextuel" onclick="fermerEditeurMessage()"></div><div class="carte-menu-contextuel editeur-message"><div class="entete-menu-contextuel"><b>Modifier le message</b><button onclick="fermerEditeurMessage()">×</button></div><textarea id="texteEditionMessage" rows="4" maxlength="5000"></textarea><small class="note-reglage">La modification sera synchronisée avec les participants de la discussion.</small><div class="actions-edition-message"><button onclick="fermerEditeurMessage()">Annuler</button><button onclick="enregistrerEditionMessage('${id}')">Enregistrer</button></div></div>`;zone.classList.remove('cache');const input=document.getElementById('texteEditionMessage');input.value=texte;input.focus();}
function fermerEditeurMessage(){document.getElementById('popupEditionMessage')?.classList.add('cache');}
function enregistrerEditionMessage(id){const c=mesChats[discussionActive],m=(c?.messages||[]).find(x=>x.id===id),input=document.getElementById('texteEditionMessage');if(!m||!m.moi||!input)return;const texte=input.value.trim();if(!texte){afficherToastDjeli('Le message ne peut pas être vide.');return;}m.texte=texte;m.modifie=true;m.updatedAt=Date.now();c.dernier=texte;c.updatedAt=Date.now();sauvegarderChats();afficherMessages();afficherChats();fermerEditeurMessage();}

async function chargerApercuMediaMessage(element,message){try{const rec=await lireFichierLocal(message.mediaId);if(!rec?.blob||!element.isConnected)return;const url=URL.createObjectURL(rec.blob);let media;if(message.mediaType==='photo'){element.classList.add('msg-avec-media');media=document.createElement('img');media.onclick=(ev)=>{ev.stopPropagation();if(typeof ouvrirApercuPhotoModal==='function')ouvrirApercuPhotoModal(url,message.mediaName||'Photo');};}else if(message.mediaType==='video'){media=document.createElement('video');media.controls=true;}else if(message.mediaType==='audio'){const bloc=document.createElement('div');bloc.className='lecteur-vocal-message';media=document.createElement('audio');media.controls=true;media.preload='metadata';const duree=document.createElement('small');duree.className='duree-vocal-message';duree.textContent=formaterDureeAudio(message.durationSeconds||0);media.addEventListener('loadedmetadata',()=>{if(Number.isFinite(media.duration))duree.textContent=formaterDureeAudio(media.duration);},{once:true});bloc.append(media,duree);media.src=url;bloc.className='lecteur-vocal-message';bloc.querySelector('audio').className='apercu-media-message';element.insertBefore(bloc,element.querySelector('.meta-message'));return;}else return;media.src=url;media.className='apercu-media-message';element.insertBefore(media,element.querySelector('.meta-message'));}catch(e){console.warn('Aperçu média indisponible',e);}}

async function rafraichirProfilContactCloud(u,fallbackChat=null){
  const targetUid=String(u?.uid||fallbackChat?.uid||'').trim();
  if(!targetUid||!window.ivoireDataSync?.enabled)return;
  try{
    const list=await window.ivoireDataSync.getPublicProfiles([targetUid]);
    const pr=list?.[0];if(!pr)return;
    let cible=utilisateurs.find(x=>x.uid===targetUid||x.uidLocal===targetUid);
    const maj={uid:targetUid,uidLocal:targetUid,nom:pr.displayName||'Utilisateur',email:pr.email||'',tel:pr.tel||'',pseudo:pr.pseudo||'',photoURL:pr.photoURL||'',bio:pr.bio||'',codeInvitation:pr.codeInvitation||'',privacySettings:pr.privacySettings||{},statut:pr.statut||'horsligne'};
    if(cible){Object.assign(cible,maj);}else{cible=maj;utilisateurs.push(cible);}
    if(!document.getElementById('popupProfilContact')?.classList.contains('cache')){
      remplirEtOuvrirProfilContact(cible,fallbackChat);
    }
  }catch(_){}
}
function ouvrirProfilContact(){const c=mesChats[discussionActive];if(!c)return;const u=trouverComptePourChat(c);remplirEtOuvrirProfilContact(u,c);if(!c.estGroupe&&!c.estDiscussionPersonnelle)rafraichirProfilContactCloud(u,c);}

// ===== ESPACE PERSONNEL ORGANISE =====
let rubriquePersoActive='notes';
function ouvrirEditeurNote(){const e=document.getElementById('editeurNotePerso');if(!e)return;e.classList.remove('cache');document.getElementById('titreEditeurNote').textContent=notePersoEnEdition?'Modifier la note':'Nouvelle note';document.getElementById('titreNotePerso')?.focus();}
function fermerEditeurNote(){document.getElementById('editeurNotePerso')?.classList.add('cache');notePersoEnEdition=null;const t=document.getElementById('titreNotePerso'),v=document.getElementById('texteNotePerso');if(t)t.value='';if(v)v.value='';}
function ouvrirRubriquePerso(r){rubriquePersoActive=r;document.querySelectorAll('.note-rubrique').forEach(b=>b.classList.toggle('active',b.dataset.rubrique===r));const titres={notes:['Mes notes','Tes idées, bien organisées'],documents:['Documents','Tes fichiers conservés sur cet appareil'],photos:['Photos','Tes images personnelles'],videos:['Vidéos','Tes vidéos personnelles'],enregistres:['Éléments enregistrés','Retrouve tes contenus conservés'],favoris:['Favoris','Tes contenus préférés'],corbeille:['Corbeille','Notes supprimées récemment']};const a=titres[r]||titres.notes;document.getElementById('titreRubriquePerso').textContent=a[0];document.getElementById('sousTitreRubriquePerso').textContent=a[1];document.getElementById('btnNouvelleNote').classList.toggle('cache',r!=='notes');fermerEditeurNote();afficherRubriquePerso();}
function rechercherEspacePerso(v){if(rubriquePersoActive==='notes')afficherNotesPerso(v);else afficherRubriquePerso(v);}
function afficherRubriquePerso(terme=''){const el=document.getElementById('listeNotesPerso');if(!el)return;const q=String(terme||'').toLowerCase();if(rubriquePersoActive==='notes'){afficherNotesPerso(terme);return;}if(rubriquePersoActive==='corbeille'){const sup=lireNotesPerso().filter(n=>n.supprime&&String(n.titre+' '+n.texte).toLowerCase().includes(q));document.getElementById('compteurNotesPerso').textContent=sup.length+' élément(s)';el.innerHTML=sup.length?sup.map(n=>`<article class="note-perso-carte"><b>${echapperHTML(n.titre||'Sans titre')}</b><p>${echapperHTML(n.texte||'')}</p><footer><button type="button" onclick="restaurerNotePerso('${n.id}')">Restaurer</button><button type="button" onclick="supprimerDefinitivementNotePerso('${n.id}')">Supprimer définitivement</button></footer></article>`).join(''):'<div class="notes-vide"><b>Corbeille vide</b><small>Les notes supprimées apparaîtront ici.</small></div>';return;}if(['documents','photos','videos'].includes(rubriquePersoActive)){const type={documents:'document',photos:'photo',videos:'video'}[rubriquePersoActive];const items=(mediasLocaux||[]).filter(m=>(m.type===type||type==='document'&&['document','fichier'].includes(m.type))&&String(m.nom||'').toLowerCase().includes(q));document.getElementById('compteurNotesPerso').textContent=items.length+' élément(s)';el.innerHTML=items.length?items.map(m=>`<article class="note-perso-carte"><b>${echapperHTML(m.nom||'Fichier')}</b><p>${tailleLisible(m.taille||0)} · ${echapperHTML(m.date||'')}</p><footer><button type="button" onclick="ouvrirMediaPerso('${m.id}')">Ouvrir</button><button type="button" onclick="supprimerMediaPerso('${m.id}')">Supprimer</button></footer></article>`).join(''):'<div class="notes-vide"><b>Aucun élément</b><small>Les fichiers ajoutés depuis les Djélis jointes apparaîtront ici.</small></div>';return;}const notes=lireNotesPerso().filter(n=>rubriquePersoActive==='favoris'?!!n.favori:!!n.enregistre&&String(n.titre+' '+n.texte).toLowerCase().includes(q));document.getElementById('compteurNotesPerso').textContent=notes.length+' note(s)';el.innerHTML=notes.length?notes.map(n=>`<article class="note-perso-carte"><b>${echapperHTML(n.titre||'Sans titre')}</b><p>${echapperHTML(n.texte||'')}</p><footer><button type="button" onclick="modifierNotePerso('${n.id}')">Modifier</button><button type="button" onclick="basculerFavoriNote('${n.id}')">${n.favori?'Retirer des favoris':'Ajouter aux favoris'}</button></footer></article>`).join(''):'<div class="notes-vide"><b>Aucun élément pour le moment</b><small>Les éléments ajoutés à cette rubrique seront affichés ici.</small></div>';}
function basculerFavoriNote(id){const a=lireNotesPerso(),n=a.find(x=>x.id===id);if(!n)return;n.favori=!n.favori;sauverValeurCompte(CLE_NOTES_PERSO,JSON.stringify(a));afficherRubriquePerso();}
async function ouvrirMediaPerso(id){const m=(mediasLocaux||[]).find(x=>x.id===id);if(!m)return;try{const rec=await lireFichierLocal(id);if(!rec?.blob){afficherToastDjeli('Fichier introuvable sur cet appareil.');return;}const url=URL.createObjectURL(rec.blob),w=window.open('','_blank');if(!w){URL.revokeObjectURL(url);return;}const e=document.createElement(m.type==='photo'?'img':m.type==='video'?'video':'a');e.src=url;if(e.tagName==='VIDEO')e.controls=true;if(e.tagName==='A'){e.href=url;e.download=m.nom||'document';e.textContent='Ouvrir le document';}e.style.maxWidth='100%';w.document.body.appendChild(e);}catch(e){afficherToastDjeli('Impossible d’ouvrir ce fichier.');}}
async function supprimerMediaPerso(id){if(!(await confirmerIvoireAsync('Supprimer le fichier','Supprimer ce fichier de cet appareil ?','Supprimer')))return;await supprimerFichierLocal(id);mediasLocaux=mediasLocaux.filter(x=>x.id!==id);sauvegarderListeCompte('ivoirechat-medias',mediasLocaux);afficherRubriquePerso();afficherToastIvoire('Fichier supprimé.','success');}

function restaurerNotePerso(id){const a=lireNotesPerso(),n=a.find(x=>x.id===id);if(!n)return;n.supprime=false;delete n.deletedAt;sauverValeurCompte(CLE_NOTES_PERSO,JSON.stringify(a));afficherRubriquePerso();}
function supprimerDefinitivementNotePerso(id){const a=lireNotesPerso().filter(x=>x.id!==id);sauverValeurCompte(CLE_NOTES_PERSO,JSON.stringify(a));afficherRubriquePerso();}

// ===== COUCHE CLOUD SUPABASE DJELIBOX =====
(function installerCoucheCloudSupabase(){
  const waitForSync=()=>new Promise((resolve,reject)=>{
    if(window.ivoireDataSync?.enabled)return resolve(window.ivoireDataSync);
    const timer=setTimeout(()=>reject(new Error('Supabase ne répond pas. Vérifie supabase-config.js.')),12000);
    document.addEventListener('ivoirechat-sync-ready',()=>{clearTimeout(timer);window.ivoireDataSync?.enabled?resolve(window.ivoireDataSync):reject(new Error('Synchronisation Supabase indisponible.'));},{once:true});
  });
  let cloudUnsubs=[],cloudLoadPromise=null,cloudLoadUid='',cloudSessionVersion=0,sessionFinalisationPromise=null,sessionFinalisationUid='',cloudUid='',activeChatUnsub=null,chatListUnsub=null,chatListVersion=0,presenceWriterStop=null,activePresenceUnsub=null,activeLiveLocUnsub=null;

  function cloudNotice(message,type='erreur'){if(typeof afficherMessageAuth==='function')afficherMessageAuth(message,type);else afficherToastDjeli(message);}
  function clePreferencesChatsCloud(){return 'ivoirechat-cloud-chat-prefs-v1:'+String(cloudUid||'');}
  function lirePreferencesChatsCloud(){try{return JSON.parse(localStorage.getItem(clePreferencesChatsCloud())||'{}')||{};}catch(_){return {};}}
  function sauvegarderPreferencesChatsCloud(){const prefs={};mesChats.forEach(c=>{if(!c?.id)return;const p={};['epingle','archive','silence','nonLus','bloque','lastOpenedAt'].forEach(k=>{if(c[k])p[k]=c[k];});if(Object.keys(p).length)prefs[c.id]=p;});try{localStorage.setItem(clePreferencesChatsCloud(),JSON.stringify(prefs));}catch(e){}}

  function cleCacheMessagesCloud(){return 'ivoirechat-cloud-msgs-v1:'+String(cloudUid||'');}
  function lireToutCacheMessagesCloud(){try{return JSON.parse(localStorage.getItem(cleCacheMessagesCloud())||'{}')||{};}catch(_){return {};}}
  function lireCacheMessagesCloud(chatId){
    if(!chatId||!cloudUid)return [];
    const all=lireToutCacheMessagesCloud();
    const list=all[chatId];
    return Array.isArray(list)?list:[];
  }
  function sauverCacheMessagesCloud(chatId,messages){
    if(!chatId||!cloudUid)return;
    try{
      const all=lireToutCacheMessagesCloud();
      all[chatId]=(Array.isArray(messages)?messages:[]).slice(-50);
      localStorage.setItem(cleCacheMessagesCloud(),JSON.stringify(all));
    }catch(_){}
  }
  window.mapperMessagesCloud = mapperMessagesCloud;
  function mapperMessagesCloud(chat,docs){
    let _delSet=new Set();
    try{_delSet=new Set([...(JSON.parse(localStorage.getItem('ivoirechat-deleted-msgs:'+String(uidCompteActif()||'local'))||[])),...(JSON.parse(localStorage.getItem('ivoirechat-hidden-msgs-cloud:'+String(uidCompteActif()||'local'))||[]))]);}catch(_){}
    return (docs||[]).filter(x=>!_delSet.has(x.id)).map(x=>{
      const date=x.created_at?new Date(x.created_at):new Date();
      const readBy=Array.isArray(x.read_by)?x.read_by:[];
      const recipients=(chat.members||[]).filter(uid=>uid!==x.author_id);
      const readCount=recipients.filter(uid=>readBy.includes(uid)).length;
      return {
        id:x.id,texte:x.text||'',type:x.type||'text',location:x.location||null,
        mediaUrl:x.media_url||'',mediaType:x.media_type||'',mediaName:x.media_name||'',durationSeconds:x.duration_seconds||0,
        moi:x.author_id===cloudUid,auteurUid:x.author_id,timestamp:date.getTime(),
        heure:date.toLocaleTimeString([],{hour:'2-digit',minute:'2-digit'}),
        lu:recipients.length>0&&readCount===recipients.length,lecteursLus:readCount,lecteursTotal:recipients.length,
        modifie:!!x.edited,favori:Array.isArray(x.favorited_by)&&x.favorited_by.includes(cloudUid),reactions:x.reactions||{},replyTo:x.reply_to||null
      };
    });
  }
  async function prechargerMessagesRecentsCloud(sync,uid,version){
    if(!sync?.loadMessages||!Array.isArray(mesChats)||!mesChats.length)return;
    const cibles=[...mesChats].sort((a,b)=>(b.updatedAt||0)-(a.updatedAt||0)).slice(0,10);
    await Promise.allSettled(cibles.map(async chat=>{
      if(!chat?.id||version!==cloudSessionVersion||cloudUid!==uid)return;
      try{
        const docs=await sync.loadMessages(chat.id);
        if(version!==cloudSessionVersion||cloudUid!==uid)return;
        chat.messages=mapperMessagesCloud(chat,docs);
        chat._messagesLoaded=true;
        chat._loadingMessages=false;
        sauverCacheMessagesCloud(chat.id,chat.messages);
        if(mesChats[discussionActive]?.id===chat.id&&document.getElementById('page-discussion')?.classList.contains('actif')){
          afficherMessages();
        }
      }catch(_){}
    }));
  }

  function cloudChatFromDoc(d,profiles){
    const members=Array.isArray(d.members)?d.members:[];
    const other=members.find(x=>x!==cloudUid)||'';
    const p=profiles.get(other)||{},prefs=lirePreferencesChatsCloud()[d.id]||{};
    const cachedMsgs=lireCacheMessagesCloud(d.id);
    return {
      id:d.id,remoteId:d.id,ownerUid:cloudUid,uid:other,uidDestinataire:other,
      nom:d.type==='group'?(d.title||'Groupe'):(p.displayName||'Utilisateur'),
      estGroupe:d.type==='group',groupeId:d.type==='group'?d.id:'',
      members,admins:Array.isArray(d.admins)?d.admins:[],groupOwnerUid:d.ownerUid||d.createdBy||'',
      type:d.type,dernier:d.lastMessage||'',
      heure:d.updatedAtMillis?new Date(d.updatedAtMillis).toLocaleTimeString([],{hour:'2-digit',minute:'2-digit'}):'',
      updatedAt:d.updatedAtMillis||Date.now(),
      nonLus:Number(prefs.nonLus)||0,lastOpenedAt:Number(prefs.lastOpenedAt)||0,epingle:!!prefs.epingle,archive:!!prefs.archive,silence:!!prefs.silence,bloque:!!prefs.bloque,
      couleur:couleurPour(p.displayName||d.title||'DjeliBox'),photoURL:p.photoURL||'',messages:cachedMsgs
    };
  }

  function ecouterLocalisationTempsReelChat(chat){
    if(activeLiveLocUnsub){try{activeLiveLocUnsub();}catch(_){}activeLiveLocUnsub=null;}
    const bandeau=document.getElementById('bandeauPositionTempsReel');
    if(!chat?.id||!window.ivoireDataSync?.listenLiveLocations){if(bandeau)bandeau.classList.add('cache');return;}
    activeLiveLocUnsub=window.ivoireDataSync.listenLiveLocations(chat.id,rows=>{
      if(!bandeau)return;
      if(!rows||!rows.length){bandeau.classList.add('cache');bandeau.innerHTML='';return;}
      const moi=rows.find(r=>r.user_id===cloudUid);
      const autre=rows.find(r=>r.user_id!==cloudUid)||rows[0];
      const mapUrl='https://www.openstreetmap.org/?mlat='+encodeURIComponent(autre.latitude)+'&mlon='+encodeURIComponent(autre.longitude)+'#map=16/'+encodeURIComponent(autre.latitude)+'/'+encodeURIComponent(autre.longitude);
      bandeau.innerHTML='<span>📍 Position en direct active</span><div class="actions-live-loc"><a href="'+mapUrl+'" target="_blank" rel="noopener noreferrer">Voir sur la carte</a>'+(moi?'<button type="button" onclick="arreterPartagePositionTempsReel()">Arrêter</button>':'')+'</div>';
      bandeau.classList.remove('cache');
    });
  }

  function ecouterMessagesCloud(chat){
    if(!chat?.id||!window.ivoireDataSync)return;
    arreterEcouteMessagesActive();
    const stop=window.ivoireDataSync.listenToMessages(chat.id,docs=>{
      chat.messages=mapperMessagesCloud(chat,docs);
      chat._loadingMessages=false;
      chat._messagesLoaded=true;
      sauverCacheMessagesCloud(chat.id,chat.messages);
      const last=chat.messages[chat.messages.length-1];
      if(last){chat.dernier=last.type==='location'?'📍 Position partagée':(last.texte||last.mediaName||'Média');chat.dernierType=last.type;chat.dernierMoi=last.moi;chat.dernierLu=!!last.lu;chat.updatedAt=last.timestamp;}
      if(typeof afficherChats==='function')afficherChats();
      mesChats.sort((a,b)=>(b.updatedAt||0)-(a.updatedAt||0));
      const activeIndex=mesChats.findIndex(c=>c.id===chat.id);
      if(activeIndex>=0)discussionActive=activeIndex;
      if(activeIndex>=0&&document.getElementById('page-discussion')?.classList.contains('actif')){
        afficherMessages();
        const unread=(docs||[]).filter(d=>d.author_id!==cloudUid&&!(Array.isArray(d.read_by)&&d.read_by.includes(cloudUid))).map(d=>d.id);
        if(unread.length&&lirePreferences().privacyLecture!==false)window.ivoireDataSync.markMessagesRead(chat.id,unread,cloudUid).catch(()=>{});
      }
      afficherChats();
    },err=>{
      chat._loadingMessages=false;
      chat._messagesLoaded=true;
      if(mesChats[discussionActive]?.id===chat.id)afficherMessages();
      cloudNotice('Impossible de charger les messages : '+(err?.message||'erreur Supabase'));
    });
    activeChatUnsub=stop;cloudUnsubs=[stop];
  }

  function arreterEcouteMessagesActive(){if(activeChatUnsub){try{activeChatUnsub();}catch(_){}activeChatUnsub=null;}if(activeLiveLocUnsub){try{activeLiveLocUnsub();}catch(_){}activeLiveLocUnsub=null;}cloudUnsubs=[];}
  function arreterEcoutePresenceActive(){if(activePresenceUnsub){try{activePresenceUnsub();}catch(_){}activePresenceUnsub=null;}}

  async function demarrerPresenceCloud(sync,uid){
    if(!sync?.presenceAvailable)return;
    if(presenceWriterStop){try{await presenceWriterStop();}catch(_){}presenceWriterStop=null;}
    const prefs=lirePreferences(),visibility=prefs.privacyEnLigne===false?'personne':(prefs.privacyDernierePresence||'contacts');
    const stop=await sync.startPresence(uid,visibility);if(typeof stop==='function')presenceWriterStop=stop;
  }

  function ecouterPresenceCloud(chat){
    arreterEcoutePresenceActive();if(!chat?.uid||chat.estGroupe||!window.ivoireDataSync?.presenceAvailable)return;
    activePresenceUnsub=window.ivoireDataSync.listenPresence(chat.uid,data=>{
      const statut=data?.state==='online'?'enligne':'horsligne';chat.statut=statut;
      const contact=utilisateurs.find(u=>u.uid===chat.uid);if(contact)contact.statut=statut;
      if(document.getElementById('page-discussion')?.classList.contains('actif')&&mesChats[discussionActive]?.id===chat.id){
        const st=document.getElementById('statutDisc');if(st){st.textContent=libelleStatut(statut);st.className='statut-'+statut;}
      }
      afficherChats();
    });
  }

  let hiddenChatsCloudSet=new Set();
  let blockedUsersCloudSet=new Set();
  async function chargerMasquagesCloud(sync,uid){
    try{
      const [rMsgs,rChats,rBlocked]=await Promise.allSettled([sync.listHiddenMessages?.(uid),sync.listHiddenChats?.(uid),sync.listBlockedUsers?.(uid)]);
      const msgIds=rMsgs.status==='fulfilled'&&Array.isArray(rMsgs.value)?rMsgs.value:[];
      const chatIds=rChats.status==='fulfilled'&&Array.isArray(rChats.value)?rChats.value:[];
      const blockedIds=rBlocked.status==='fulfilled'&&Array.isArray(rBlocked.value)?rBlocked.value:[];
      localStorage.setItem('ivoirechat-hidden-msgs-cloud:'+uid,JSON.stringify(msgIds||[]));
      localStorage.setItem('ivoirechat-hidden-chats-cloud:'+uid,JSON.stringify(chatIds||[]));
      hiddenChatsCloudSet=new Set(chatIds||[]);
      blockedUsersCloudSet=new Set(blockedIds||[]);
      localStorage.setItem('ivoirechat-blocked-users-cloud:'+uid,JSON.stringify(blockedIds||[]));
      mesChats=(mesChats||[]).filter(c=>!hiddenChatsCloudSet.has(c.id));
      mesChats.forEach(c=>{if(c.uid)c.bloque=blockedUsersCloudSet.has(c.uid);});
      const active=mesChats[discussionActive];
      if(active?.id&&sync.loadAllMessages){const docs=await sync.loadAllMessages(active.id);if(mesChats[discussionActive]?.id===active.id){active.messages=mapperMessagesCloud(active,docs);active._messagesLoaded=true;if(document.getElementById('page-discussion')?.classList.contains('actif'))afficherMessages();}}
    }catch(e){console.warn('[DjeliBox] Masquages personnels non chargés :',e?.message||e);}
  }

  function ecouterListeChatsCloud(sync,uid,profileMap){
    const masquagesPromise=chargerMasquagesCloud(sync,uid).then(()=>{ if(cloudUid===uid) afficherChats(); }).catch(()=>{});
    if(chatListUnsub){try{chatListUnsub();}catch(_){}chatListUnsub=null;}
    if(window._ivoireNotifUnsub){try{window._ivoireNotifUnsub();}catch(_){}window._ivoireNotifUnsub=null;}
    try{notificationsLocales=lireListeCompte(CLE_NOTIFICATIONS).filter(n=>!['message','groupe','appel'].includes(String(n.type||'')));sauverNotifications();mettreCompteurNotifications();}catch(_){}
    if(typeof sync.listenAllPresence==='function'){
      if(window._ivoireAllPresenceUnsub){try{window._ivoireAllPresenceUnsub();}catch(_){}window._ivoireAllPresenceUnsub=null;}
      window._ivoireAllPresenceUnsub=sync.listenAllPresence(()=>{
        if(typeof afficherContacts==='function')afficherContacts();
        if(typeof afficherChats==='function')afficherChats();
        const cur=mesChats[discussionActive];
        if(cur&&!cur.estGroupe&&!cur.estNotePerso&&document.getElementById('page-discussion')?.classList.contains('actif')){
          const on=sync.isUserOnline?.(cur.uid);
          cur.statut=on?'enligne':'horsligne';
          const st=document.getElementById('statutDisc');
          if(st&&!st.classList.contains('statut-ecrit')){st.textContent=libelleStatut(cur.statut);st.className='statut-'+cur.statut;}
        }
      });
    }
    if(typeof sync.listenToNotifications==='function'){
      window._ivoireNotifUnsub=sync.listenToNotifications(uid,rows=>{
        if(!Array.isArray(rows))return;
        let changed=false;
        rows.forEach(r=>{
          const type=String(r.type||'info');
          if(type==='message'||(type==='groupe'&&!r.chat_id))return;
          const cid='cloud-'+r.id;
          const idx=notificationsLocales.findIndex(x=>x.id===cid);
          const item={id:cid,type,titre:r.title||'Notification',texte:r.body||'',chatId:r.chat_id||'',date:r.created_at?new Date(r.created_at).getTime():Date.now(),lue:!!r.read};
          if(idx>=0){const old=notificationsLocales[idx];if(old.lue!==item.lue||old.titre!==item.titre||old.texte!==item.texte||old.date!==item.date){Object.assign(old,item);changed=true;}}
          else{notificationsLocales.unshift(item);changed=true;}
        });
        if(changed){
          notificationsLocales.sort((a,b)=>(b.date||0)-(a.date||0));
          notificationsLocales=notificationsLocales.slice(0,100);
          sauverNotifications();
          mettreCompteurNotifications();
          if(document.getElementById('page-notifications')?.classList.contains('actif'))afficherNotifications();
          if(rows.some(r=>r.type==='appel')&&typeof window.chargerHistoriqueAppelsCloud==='function')window.chargerHistoriqueAppelsCloud().catch(()=>{});
        }
      });
    }
    const prevChatUpdated=new Map();
    let initialChatsLoaded=false;
    chatListUnsub=sync.listenToUserChats(uid,docs=>{
      const version=++chatListVersion;
      (async()=>{
        await masquagesPromise;
        const needed=[...new Set((docs||[]).flatMap(d=>d.members||[]).filter(id=>!profileMap.has(id)))].slice(0,200);
        if(needed.length){try{(await sync.getPublicProfiles(needed)).forEach(p=>profileMap.set(p.uid,p));}catch(_){}}
        if(version!==chatListVersion)return;
        const activeId=mesChats[discussionActive]?.id||'';
        let hiddenChats=[];try{hiddenChats=JSON.parse(localStorage.getItem('ivoirechat-hidden-chats-cloud:'+uid)||'[]');}catch(_){}
        const hiddenSet=new Set([...hiddenChats,...hiddenChatsCloudSet]);
        const next=(docs||[]).filter(raw=>!hiddenSet.has(raw.id)).map(raw=>{
          const old=mesChats.find(c=>c.id===raw.id),converted=cloudChatFromDoc(raw,profileMap);
          if(converted.uid)converted.bloque=blockedUsersCloudSet.has(converted.uid);
          if(old){const messages=old.messages||[],dernierMoi=!!old.dernierMoi,dernierLu=!!old.dernierLu;Object.assign(old,converted,{messages,dernierMoi,dernierLu});return old;}
          return converted;
        });
        next.sort((a,b)=>(b.updatedAt||0)-(a.updatedAt||0));
        const openId=(document.getElementById('app')?.classList.contains('en-discussion')||document.getElementById('page-discussion')?.classList.contains('actif'))?(mesChats[discussionActive]?.id||''):'';
        const prefsMap=lirePreferencesChatsCloud();
        (docs||[]).forEach(raw=>{
          const prevAt=prevChatUpdated.get(raw.id)||0;
          const curAt=Number(raw.updatedAtMillis||raw.updatedAt)||0;
          const converted=next.find(x=>x.id===raw.id);
          const p=prefsMap[raw.id]||{};
          const lastOpened=Number(p.lastOpenedAt)||0;
          if(initialChatsLoaded){
            if(converted&&curAt>prevAt&&raw.lastMessageSenderId&&raw.lastMessageSenderId!==uid&&raw.id!==openId&&!converted.silence&&!converted.bloque){
              if(converted){converted.nonLus=(Number(converted.nonLus)||0)+1;}
            }
          }else{
            if(converted&&curAt>lastOpened&&raw.lastMessageSenderId&&raw.lastMessageSenderId!==uid&&raw.id!==openId&&!converted.silence&&!converted.bloque){
              if(converted){converted.nonLus=Math.max(1,Number(converted.nonLus)||0);}
            }
          }
          if(converted&&raw.id===openId){converted.nonLus=0;}
        });
        sauverPreferencesChatsCloud(next);
        (docs||[]).forEach(raw=>prevChatUpdated.set(raw.id,Number(raw.updatedAtMillis||raw.updatedAt)||0));
        initialChatsLoaded=true;
        if(typeof sync.getUnreadCounts==='function'&&next.length){
          try{
            const counts=await sync.getUnreadCounts(uid,next.map(x=>x.id).filter(Boolean));
            next.forEach(c=>{if(c.id!==openId)c.nonLus=Math.max(Number(c.nonLus)||0,counts[c.id]||0);else c.nonLus=0;});
          }catch(_){}
        }
        mesChats=next;
        discussionActive=activeId?mesChats.findIndex(c=>c.id===activeId):-1;
        mesGroupes=mesChats.filter(c=>c.estGroupe).map(c=>({id:c.id,nom:c.nom,membres:(c.members||[]).map(memberUid=>({uid:memberUid,nom:profileMap.get(memberUid)?.displayName||'Utilisateur'})),admins:c.admins||[],createurUid:c.groupOwnerUid||'',ownerUid:c.groupOwnerUid||'',messages:[]}));
        afficherChats();afficherGroupes();
        if(typeof sync.getLastMessageStatuses==='function'&&mesChats.length){
          sync.getLastMessageStatuses(uid,mesChats.map(x=>x.id).filter(Boolean)).then(statuses=>{
            if(version!==chatListVersion)return;
            let changedStatus=false;
            mesChats.forEach(c=>{const st=statuses[c.id];if(st){const dm=(st.authorId===uid),dl=!!st.readByOthers;if(c.dernierMoi!==dm||c.dernierLu!==dl){c.dernierMoi=dm;c.dernierLu=dl;changedStatus=true;}}});
            if(changedStatus)afficherChats();
          }).catch(()=>{});
        }
      })().catch(()=>{});
    },err=>cloudNotice('Mise à jour des discussions impossible : '+(err?.message||'erreur Supabase')));
  }

  // Afficher les médias distants (Storage URL) dans les bulles de message
  const origChargerApercu=chargerApercuMediaMessage;
  chargerApercuMediaMessage=async function(element,message){
    if(message.mediaUrl){
      let media;
      if(message.mediaType==='photo'){
       element.classList.add('msg-avec-media');
       media=document.createElement('img');media.src=message.mediaUrl;media.alt='Photo';media.loading='lazy';
       media.onclick=(ev)=>{ev.stopPropagation();if(typeof ouvrirApercuPhotoModal==='function')ouvrirApercuPhotoModal(message.mediaUrl,message.mediaName||'Photo');};
      }
      else if(message.mediaType==='video'){
        const wrap=creerLecteurVideoIvoire({url:message.mediaUrl,isCanal:false});
        element.insertBefore(wrap,element.querySelector('.meta-message'));
        return;
      }
      else if(message.mediaType==='audio'){
        const activeChatObj=mesChats[discussionActive]||{};
        const sentByMe=!!message.moi;
        const senderAv=sentByMe?((typeof lireValeurCompte==='function'?lireValeurCompte('ivoirechat-photo',''):'')||(document.querySelector('#avatarProfil img,#photoProfil img,.profil-avatar img')?.src||'')):(typeof photoPourAvatar==='function'?photoPourAvatar(activeChatObj):'');
        const senderNm=sentByMe?(monNom||'Moi'):(activeChatObj.nom||'Contact');
        const bloc=creerLecteurVocalIvoire({url:message.mediaUrl,id:message.id,durationSeconds:message.durationSeconds,isCanal:false,isSent:sentByMe,avatarUrl:senderAv,authorName:senderNm});
        element.insertBefore(bloc,element.querySelector('.meta-message'));
        return;
      }
      else{media=document.createElement('a');media.href=message.mediaUrl;media.target='_blank';media.rel='noopener noreferrer';media.textContent='📎 '+(message.mediaName||'Ouvrir le document');media.style.color='inherit';media.style.fontWeight='700';}
      media.className='apercu-media-message';
      element.insertBefore(media,element.querySelector('.meta-message'));
      return;
    }
    return origChargerApercu(element,message);
  };

  const originalAllerCloud=aller;
  aller=function(page){originalAllerCloud(page);if(page!=='discussion'){discussionActive=-1;arreterEcouteMessagesActive();arreterEcoutePresenceActive();}};
  const originalOpenDiscussionCloud=ouvrirDiscussion;
  ouvrirDiscussion=function(index){
    const cPre=mesChats[index];
    const targetId=cPre?.id||'';
    if(cPre?.id&&!cPre.bloque&&(!Array.isArray(cPre.messages)||!cPre.messages.length)&&!cPre._messagesLoaded){
      cPre._loadingMessages=true;
    }else if(cPre){
      cPre._loadingMessages=false;
    }
    originalOpenDiscussionCloud(index);
    const c=(targetId?mesChats.find(x=>x&&x.id===targetId):mesChats[index])||cPre;
    if(c&&c._loadingMessages){
      setTimeout(()=>{
        if(c._loadingMessages){
          c._loadingMessages=false;
          if(mesChats[discussionActive]?.id===c.id)afficherMessages();
        }
      },6000);
    }
    if(c?.id&&!c.bloque&&document.getElementById('page-discussion')?.classList.contains('actif')){
      ecouterMessagesCloud(c);
      ecouterPresenceCloud(c);
      ecouterLocalisationTempsReelChat(c);
    }else if(c){
      c._loadingMessages=false;
      if(mesChats[discussionActive]?.id===c.id)afficherMessages();
    }
  };

  function nettoyerEcoutesCloud(){cloudSessionVersion++;cloudLoadPromise=null;cloudLoadUid='';arreterEcouteMessagesActive();arreterEcoutePresenceActive();if(chatListUnsub){try{chatListUnsub();}catch(_){}chatListUnsub=null;}chatListVersion++;if(presenceWriterStop){presenceWriterStop().catch(()=>{});presenceWriterStop=null;}cloudUid='';sessionFinalisationUid='';sessionFinalisationPromise=null;}
  const originalLogoutCloud=confirmerDeconnexion;
  confirmerDeconnexion=async function(){const ok=await originalLogoutCloud();if(ok)nettoyerEcoutesCloud();return ok;};

  let _authListenerBranche=false;
  function brancherEcouteAuthCloud(){
    if(_authListenerBranche||!window.ivoireSupabase?.onAuthStateChanged)return;
    _authListenerBranche=true;
    window.ivoireSupabase.onAuthStateChanged(user=>{
      if(user){
        const appEl=document.getElementById('app');
        const ecranLoginActif=!appEl||!appEl.classList.contains('actif');
        if(!uidCompteActif()||uidCompteActif()!==user.uid||ecranLoginActif){
          finaliserSessionSupabase(user,user.displayName||'');
        }
      }else{nettoyerEcoutesCloud();}
    });
  }
  document.addEventListener('ivoirechat-supabase-ready',brancherEcouteAuthCloud);
  if(window.ivoireSupabase?.ready)brancherEcouteAuthCloud();

  window.rafraichirStatutsChatsCloud=async function(){
    if(!cloudUid||!window.ivoireDataSync?.getLastMessageStatuses||!mesChats.length)return;
    try{
      const statuses=await window.ivoireDataSync.getLastMessageStatuses(cloudUid,mesChats.map(x=>x.id).filter(Boolean));
      let changed=false;
      mesChats.forEach(c=>{const st=statuses[c.id];if(st){const dm=(st.authorId===cloudUid),dl=!!st.readByOthers;if(c.dernierMoi!==dm||c.dernierLu!==dl){c.dernierMoi=dm;c.dernierLu=dl;changed=true;}}});
      if(changed&&typeof afficherChats==='function')afficherChats();
    }catch(_){}
  };
  function chargerDonneesCloud(uid){
    uid=String(uid||'').trim();if(!uid)return Promise.resolve(false);
    if(cloudLoadPromise&&cloudLoadUid===uid)return cloudLoadPromise;
    const version=cloudSessionVersion;cloudLoadUid=uid;cloudUid=uid;
    cloudLoadPromise=(async()=>{
      try{
        const sync=await waitForSync();if(version!==cloudSessionVersion||cloudUid!==uid)return false;
        arreterEcouteMessagesActive();if(chatListUnsub){try{chatListUnsub();}catch(_){}chatListUnsub=null;}
        const [contactRefs,chatDocs]=await Promise.all([sync.listMyContacts(uid),sync.listMyChats(uid)]);
        if(version!==cloudSessionVersion||cloudUid!==uid)return false;
        const profileIds=[uid,...contactRefs.map(x=>x.uid),...chatDocs.flatMap(c=>c.members||[])];
        const profiles=await sync.getPublicProfiles(profileIds);
        const profileMap=new Map(profiles.map(p=>[p.uid,p]));const me=profileMap.get(uid)||{};
        const _photoLocaleExistante=lireValeurCompte('ivoirechat-photo','');if(me.photoURL){sauverValeurCompte('ivoirechat-photo',me.photoURL);}else if(_photoLocaleExistante){me.photoURL=_photoLocaleExistante;}
        if(me.tel){localStorage.setItem('ivoirechat-tel',me.tel);}
        const otherUids=[...new Set([...contactRefs.map(c=>c.uid),...chatDocs.flatMap(c=>c.members||[])])].filter(id=>id&&id!==uid);
        utilisateurs=[{uid,uidLocal:uid,nom:me.displayName||monNom,email:me.email||'',tel:me.tel||'',pseudo:me.pseudo||'',photoURL:me.photoURL||'',bio:me.bio||'',codeInvitation:me.codeInvitation||'',privacySettings:me.privacySettings||lirePreferences(),statut:me.statut||'enligne',isPro:!!me.isPro,proCategory:me.proCategory||'',proLocation:me.proLocation||'',proHours:me.proHours||'',proDescription:me.proDescription||'',proCurrency:me.proCurrency||'XOF',proPaymentMethods:Array.isArray(me.proPaymentMethods)?me.proPaymentMethods:[],proPaymentLink:me.proPaymentLink||'',proShopName:me.proShopName||'',proSalesTerms:me.proSalesTerms||'',proShopId:me.proShopId||'',proShopAvatar:me.proShopAvatar||'',proShopPhone:me.proShopPhone||''},...otherUids.map(cid=>{const pr=profileMap.get(cid)||{};return {uid:cid,uidLocal:cid,nom:pr.displayName||'Utilisateur',email:pr.email||'',tel:pr.tel||'',pseudo:pr.pseudo||'',photoURL:pr.photoURL||'',bio:pr.bio||'',codeInvitation:pr.codeInvitation||'',privacySettings:pr.privacySettings||{},statut:pr.statut||'horsligne',isPro:!!pr.isPro,proCategory:pr.proCategory||'',proLocation:pr.proLocation||'',proHours:pr.proHours||'',proDescription:pr.proDescription||'',proCurrency:pr.proCurrency||'XOF',proPaymentMethods:Array.isArray(pr.proPaymentMethods)?pr.proPaymentMethods:[],proPaymentLink:pr.proPaymentLink||'',proShopName:pr.proShopName||'',proSalesTerms:pr.proSalesTerms||'',proShopId:pr.proShopId||'',proShopAvatar:pr.proShopAvatar||'',proShopPhone:pr.proShopPhone||''};})];
        mesChats=chatDocs.map(d=>cloudChatFromDoc(d,profileMap));
        mesGroupes=mesChats.filter(c=>c.estGroupe).map(c=>({id:c.id,nom:c.nom,membres:(c.members||[]).map(memberUid=>({uid:memberUid,nom:profileMap.get(memberUid)?.displayName||'Utilisateur'})),admins:c.admins||[],createurUid:c.groupOwnerUid||'',ownerUid:c.groupOwnerUid||'',messages:[]}));
        chargerProfil();afficherContacts();afficherGroupes();afficherChats();
        const chatIds=mesChats.map(x=>x.id).filter(Boolean);
        Promise.allSettled([
          (typeof sync.getUnreadCounts==='function'&&chatIds.length)?sync.getUnreadCounts(uid,chatIds):Promise.resolve({}),
          (typeof sync.getLastMessageStatuses==='function'&&chatIds.length)?sync.getLastMessageStatuses(uid,chatIds):Promise.resolve({}),
          sync.listVisibleStories(uid)
        ]).then(([rUnread,rStatus,rStories])=>{
          if(version!==cloudSessionVersion||cloudUid!==uid)return;
          const counts=rUnread.status==='fulfilled'?(rUnread.value||{}):{};
          const statuses=rStatus.status==='fulfilled'?(rStatus.value||{}):{};
          mesChats.forEach(c=>{
            c.nonLus=Number(counts[c.id])||0;
            const st=statuses[c.id];
            if(st){c.dernierMoi=(st.authorId===uid);c.dernierLu=!!st.readByOthers;}
          });
          if(rStories.status==='fulfilled'&&Array.isArray(rStories.value)){
            storiesLocales=rStories.value.map(st=>({id:st.id,auteurUid:st.author_id,auteur:profileMap.get(st.author_id)?.displayName||'Utilisateur',type:st.type||'texte',texte:st.text||'',style:st.style||null,question:st.question||'',options:st.options||null,votes:st.votes||{},mediaUrl:st.media_url||'',caption:st.caption||'',audience:st.audience,createdAt:new Date(st.created_at).getTime(),expireAt:new Date(st.expires_at).getTime(),vues:st.views||[],reactions:st.reactions||{},commentaires:[]}));
            afficherStories();
          }
          afficherChats();
        });
        ecouterListeChatsCloud(sync,uid,profileMap);
        if(window._ivoireStoriesUnsub){try{window._ivoireStoriesUnsub();}catch(_){}window._ivoireStoriesUnsub=null;}
        if(typeof sync.listenToStories==='function'){
          window._ivoireStoriesUnsub=sync.listenToStories(uid,async remoteStories=>{
            if(version!==cloudSessionVersion||cloudUid!==uid)return;
            const missing=[...new Set((remoteStories||[]).map(st=>st.author_id).filter(id=>id&&!profileMap.has(id)))];
            if(missing.length){try{(await sync.getPublicProfiles(missing)).forEach(p=>profileMap.set(p.uid,p));}catch(_){}}
            storiesLocales=(remoteStories||[]).map(st=>({id:st.id,auteurUid:st.author_id,auteur:profileMap.get(st.author_id)?.displayName||'Utilisateur',type:st.type||'texte',texte:st.text||'',style:st.style||null,question:st.question||'',options:st.options||null,votes:st.votes||{},mediaUrl:st.media_url||'',caption:st.caption||'',audience:st.audience,createdAt:new Date(st.created_at).getTime(),expireAt:new Date(st.expires_at).getTime(),vues:st.views||[],reactions:st.reactions||{},commentaires:[]}));
            if(typeof afficherStories==='function')afficherStories();
          });
        }
        prechargerMessagesRecentsCloud(sync,uid,version).catch(()=>{});
        demarrerPresenceCloud(sync,uid).catch(()=>{});
        document.getElementById('ivoireAuthNotice')?.classList.remove('visible');return true;
      }catch(e){cloudNotice('Erreur de chargement Supabase : '+(e?.message||''));return false;}
      finally{cloudLoadPromise=null;cloudLoadUid='';}
    })();
    return cloudLoadPromise;
  }

  const originalLoadAccount=chargerDonneesCompte;
  chargerDonneesCompte=function(){originalLoadAccount();mesChats=[];mesGroupes=[];storiesLocales=[];storiesArchiveLocales=[];notificationsLocales=[];};
  assurerDiscussionPersonnelle=function(){};
  sauvegarderChats=function(){sauvegarderPreferencesChatsCloud();return true;};
  sauvegarderStories=function(){return true;};
  sauvegarderArchivesStories=function(){return true;};
  lireStoriesPourUid=function(uid){return (storiesLocales||[]).filter(s=>String(s.auteurUid||'')===String(uid||''));};

  const originalFinaliser=finaliserSessionSupabase;
  finaliserSessionSupabase=function(user,nom){
    const uid=String(user?.uid||'');if(!uid)return Promise.resolve(false);
    if(sessionFinalisationPromise&&sessionFinalisationUid===uid)return sessionFinalisationPromise;
    sessionFinalisationUid=uid;
    sessionFinalisationPromise=(async()=>{
      originalFinaliser(user,nom);
      mesChats=[];mesGroupes=[];afficherChats();
      try{await window.ivoireSupabase.enregistrerProfil(uid,{displayName:nom||user.displayName||'',email:user.email||'',photoURL:user.photoURL||''});}
      catch(e){cloudNotice(window.ivoireSupabase.messageErreur(e));return false;}
      return await chargerDonneesCloud(uid);
    })();
    return sessionFinalisationPromise;
  };

  ouvrirDiscussionParNom=async function(nom,creer=true,u=null){
    if(!creer||(!u?.uid&&!u?.uidLocal)){cloudNotice('Sélectionne un compte valide.');return;}
    try{
      const sync=await waitForSync(),other=String(u.uid||u.uidLocal);
      await sync.addContact(cloudUid,other).catch(()=>{});
      const remote=await sync.createOrGetPrivateChat(cloudUid,other);
      await sync.hideChatForUser(cloudUid,remote.id,false).catch(()=>{});
      hiddenChatsCloudSet.delete(remote.id);
      try{const hidden=JSON.parse(localStorage.getItem('ivoirechat-hidden-chats-cloud:'+cloudUid)||'[]').filter(id=>id!==remote.id);localStorage.setItem('ivoirechat-hidden-chats-cloud:'+cloudUid,JSON.stringify(hidden));}catch(_){}
      let idx=mesChats.findIndex(c=>c.id===remote.id);
      if(idx<0){const profile=(await sync.getPublicProfiles([other]))[0]||u;const c=cloudChatFromDoc(remote,new Map([[other,profile]]));mesChats.unshift(c);idx=0;}
      ouvrirDiscussion(idx);
    }catch(e){cloudNotice('Impossible d’ouvrir la discussion : '+(e?.message||''));}
  };

  envoyerMsg=async function(){
    const inp=document.getElementById('inputMsg'),texte=(inp?.value||'').trim(),c=mesChats[discussionActive];
    if(!texte||!c)return;
    if(c.bloque){cloudNotice('Ce contact est bloqué.');return;}
    const maxLen=window.IVOIRECHAT_CONFIG?.QUOTAS?.MAX_LONGUEUR_MESSAGE||2000;
    if(texte.length>maxLen){cloudNotice('Message trop long ('+maxLen+' caractères maximum).');return;}
    try{await (await waitForSync()).sendMessage(c.id,{authorUid:cloudUid,type:'text',text:texte,replyTo:window.ivoireReplyTargetId||null});inp.value='';inp.placeholder='Message';annulerReponseMessage();surSaisieMessage();}
    catch(e){cloudNotice('Message non envoyé : '+(e?.message||''));}
  };

  demanderPositionActuelle=function(){
    fermerOptionsLocalisation();const c=mesChats[discussionActive];if(!c?.id){cloudNotice('Ouvre une discussion d’abord.');return;}
    if(!navigator.geolocation||!window.isSecureContext){cloudNotice('La localisation nécessite HTTPS ou localhost.');return;}
    const b=document.getElementById('btnPositionActuelle');if(b){b.disabled=true;b.textContent='Localisation en cours…';}
    navigator.geolocation.getCurrentPosition(async pos=>{
      try{await (await waitForSync()).sendMessage(c.id,{authorUid:cloudUid,type:'location',text:'Ma position actuelle',location:{latitude:Number(pos.coords.latitude),longitude:Number(pos.coords.longitude),accuracy:Math.round(pos.coords.accuracy||0)}});}
      catch(e){cloudNotice('Position non envoyée : '+(e?.message||''));}
      finally{if(b){b.disabled=false;b.textContent='Partager ma position actuelle';}}
    },err=>{if(b){b.disabled=false;b.textContent='Partager ma position actuelle';}cloudNotice(err.code===1?'Autorisation GPS refusée.':'Position indisponible.');},{enableHighAccuracy:true,timeout:25000,maximumAge:0});
  };

  rechercherContactAjout=async function(term){
    const box=document.getElementById('resultatAjoutContact');if(!box)return;
    const q=String(term||'').trim();
    if(!q){box.innerHTML='<div class="ajout-vide"><b>Recherche un utilisateur DjeliBox</b><small>Nom, @pseudo, e-mail ou code IVC-...</small></div>';return;}
    try{
      const sync=await waitForSync(),found=await sync.searchProfiles(q,20);
      const others=found.filter(p=>p.uid!==cloudUid);
      utilisateurs=utilisateurs.filter(u=>u.uid===cloudUid);
      utilisateurs.push(...others.map(p=>({uid:p.uid,uidLocal:p.uid,nom:p.displayName||'Utilisateur',pseudo:p.pseudo||'',photoURL:p.photoURL||'',bio:p.bio||'',privacySettings:p.privacySettings||{}})));
      if(!others.length){box.innerHTML='<div class="ajout-vide"><b>Aucun compte trouvé</b><small>Vérifie l’orthographe ou invite ton ami.</small></div>';return;}
      box.innerHTML=others.map(p=>{const idx=utilisateurs.findIndex(u=>u.uid===p.uid);return `<div class="carte-resultat-contact">${avatarHTML(p,p.displayName||'Utilisateur')}<div class="infos-resultat-contact"><b>${echapperHTML(p.displayName||'Utilisateur')}</b><small>${echapperHTML(p.pseudo||'')}</small></div><div class="actions-resultat-contact"><button type="button" class="btn-blanc" onclick="fermerAjouterContact();voirProfilContact(${idx})">Profil</button><button type="button" class="btn-gradient" onclick="fermerAjouterContact();ouvrirDiscussionDepuisContact(${idx})">Écrire</button></div></div>`;}).join('');
    }catch(e){box.innerHTML='<div class="ajout-vide"><b>Recherche impossible</b><small>'+echapperHTML(e?.message||'')+'</small></div>';}
  };

  ouvrirDiscussionDepuisContact=async function(i){const u=utilisateurs[i];if(!u?.uid)return;await ouvrirDiscussionParNom(u.nom||'Utilisateur',true,u);};

  envoyerAuxDestinataires=async function(){
    const text=(document.getElementById('messageMulti')?.value||'').trim(),etat=document.getElementById('etatNouvelleDiscussion');
    if(!text){if(etat)etat.textContent='Écris un message avant de l’envoyer.';return;}
    const targets=contactsSelectionMulti.map(i=>utilisateurs[i]).filter(u=>u?.uid&&u.uid!==cloudUid);
    if(!targets.length){if(etat)etat.textContent='Sélectionne au moins un contact.';return;}
    try{const sync=await waitForSync();for(const u of targets){const chat=await sync.createOrGetPrivateChat(cloudUid,u.uid);await sync.sendMessage(chat.id,{authorUid:cloudUid,type:'text',text});}await chargerDonneesCloud(cloudUid);document.getElementById('messageMulti').value='';fermerSelectionDestinataires();}
    catch(e){cloudNotice('Envoi interrompu : '+(e?.message||''));}
  };

  confirmerPartageContact=async function(i){const u=utilisateurs[i],c=mesChats[discussionActive];if(!u?.uid||!c?.id)return;try{await (await waitForSync()).sendMessage(c.id,{authorUid:cloudUid,type:'contact',text:'Contact partagé : '+(u.nom||'Contact')+' • '+(u.pseudo||u.uid)});fermerPartageContact();}catch(e){cloudNotice('Partage impossible : '+(e?.message||''));}};

  // Médias réels via Supabase Storage (photos compressées, audio, vidéo, documents)
  envoyerFichier=async function(e,type){
    const file=e?.target?.files?.[0];if(!file)return;
    const c=mesChats[discussionActive];
    if(!c?.id){cloudNotice('Ouvre une discussion avant d’envoyer un fichier.');e.target.value='';return;}
    const typeFinal=type==='camera'?'photo':(type==='galerie'?(file.type.startsWith('video/')?'video':'photo'):type);
    const dur=Number(file.ivoireDurationSeconds)||0;
    const tempId='temp-'+Date.now()+'-'+Math.random().toString(36).slice(2,6);
    const localUrl=(typeFinal==='audio'||typeFinal==='photo'||typeFinal==='video')?URL.createObjectURL(file):'';
    const tempMsg={id:tempId,texte:typeFinal==='doc'?(file.name||'Document'):'',type:typeFinal,mediaUrl:localUrl,mediaType:typeFinal,mediaName:file.name||'',durationSeconds:dur,moi:true,auteurUid:cloudUid,heure:heureMaintenant(),timestamp:Date.now(),lu:false,enCours:true};
    if(!Array.isArray(c.messages))c.messages=[];
    c.messages.push(tempMsg);
    c.dernier=typeFinal==='audio'?'Message vocal':(typeFinal==='photo'?'Photo':(typeFinal==='video'?'Vidéo':(file.name||'Document')));
    c.dernierType=typeFinal;c.dernierMoi=true;c.dernierLu=false;c.heure=tempMsg.heure;c.updatedAt=tempMsg.timestamp;
    if(typeof afficherMessages==='function')afficherMessages();
    if(typeof afficherChats==='function')afficherChats();
    try{
      const sync=await waitForSync();
      const uploaded=await sync.uploadMedia(cloudUid,file,'chats');
      if(uploaded?.url&&uploaded?.size&&typeof sauverTailleMediaCache==='function')sauverTailleMediaCache(uploaded.url,uploaded.size);
      await sync.sendMessage(c.id,{authorUid:cloudUid,type:typeFinal,text:typeFinal==='doc'?uploaded.name:'',mediaUrl:uploaded.url,mediaType:typeFinal,mediaName:uploaded.name,durationSeconds:dur});
      c.messages=(c.messages||[]).filter(m=>m.id!==tempId);
      if(localUrl)try{URL.revokeObjectURL(localUrl);}catch(_){}
    }catch(err){
      c.messages=(c.messages||[]).filter(m=>m.id!==tempId);
      if(localUrl)try{URL.revokeObjectURL(localUrl);}catch(_){}
      if(typeof afficherMessages==='function')afficherMessages();
      cloudNotice(err?.message||'Envoi du média impossible.');
    }finally{if(e?.target)e.target.value='';}
  };

  changerPhoto=async function(e){
    const file=e?.target?.files?.[0];if(!file)return;
    try{
      const sync=await waitForSync();
      const uploaded=await sync.uploadMedia(cloudUid,file,'avatars');
      await sync.saveProfile(cloudUid,{displayName:monNom||'Utilisateur',photoURL:uploaded.url});
      sauverValeurCompte('ivoirechat-photo',uploaded.url);actualiserPhotoDansContacts(uploaded.url);chargerProfil();
      cloudNotice('Photo de profil mise à jour !','succes');
    }catch(err){cloudNotice(err?.message||'Mise à jour de la photo impossible.');}
    finally{if(e?.target)e.target.value='';}
  };

  enregistrerStory=async function(data){
    try{
      const sync=await waitForSync();
      let mediaUrl='';
      if(data?.mediaId){
        const rec=await lireFichierLocal(data.mediaId);
        if(rec?.blob){const defName=data.type==='video'?'story.mp4':'story.jpg',defType=data.type==='video'?'video/mp4':'image/jpeg';const up=await sync.uploadMedia(cloudUid,new File([rec.blob],data.nom||defName,{type:rec.blob.type||defType}),'stories');mediaUrl=up.url;}
      }
      const id=await sync.publishStory({authorUid:cloudUid,type:data.type||'texte',text:data.texte||'',style:data.style||null,question:data.question||'',options:data.options||null,mediaUrl,caption:data.caption||'',audience:storyAudienceEnCours||'contacts',excludedUids:storyExcludedUids,allowedUids:storyAllowedUids});
      storiesLocales.unshift({id,auteurUid:cloudUid,auteur:monNom,type:data.type||'texte',texte:data.texte||'',style:data.style||null,question:data.question||'',options:data.options||null,mediaUrl,caption:data.caption||'',audience:storyAudienceEnCours||'contacts',createdAt:Date.now(),expireAt:Date.now()+86400000,vues:[],reactions:{},commentaires:[]});
      afficherStories();cloudNotice('Story publiée pour 24 h !','succes');
    }catch(e){cloudNotice('Publication story impossible : '+(e?.message||''));}
  };

  validerCreationGroupe=async function(){
    const nom=(document.getElementById('nomNouveauGroupe')?.value||'').trim(),desc=(document.getElementById('descriptionNouveauGroupe')?.value||'').trim();
    if(!nom){afficherToastDjeli('Donne un nom au groupe.');return;}
    const selected=membresSelectionGroupe.map(i=>utilisateurs[i]).filter(u=>u?.uid&&u.uid!==cloudUid);
    if(selected.length<2){afficherToastDjeli('Sélectionne au moins deux autres utilisateurs.');return;}
    const selectedAdmins=adminsSelectionGroupe.map(i=>utilisateurs[i]?.uid).filter(Boolean);
    try{const sync=await waitForSync();await sync.createGroupChat(cloudUid,nom,selected.map(u=>u.uid),selectedAdmins,desc);await chargerDonneesCloud(cloudUid);fermerCreationGroupe();}
    catch(e){cloudNotice('Création du groupe impossible : '+(e?.message||''));}
  };

  const originalContextAction=executerActionContextuelle;
  function ouvrirApercuPhotoModal(src,titre){
    if(!src)return;
    document.getElementById('ivoireMediaLightbox')?.remove();
    const lb=document.createElement('div');lb.id='ivoireMediaLightbox';lb.className='ivoire-media-lightbox';
    const btn=document.createElement('button');btn.type='button';btn.className='ivoire-media-lightbox-close';btn.textContent='×';btn.onclick=()=>lb.remove();
    const img=document.createElement('img');img.src=src;img.alt=titre||'Photo';
    lb.append(btn,img);
    lb.addEventListener('click',e=>{if(e.target===lb)lb.remove();});
    document.body.appendChild(lb);
  }
  function ouvrirMediasLiensDiscussion(chat){
    const anciens=document.getElementById('ivoireMediaDiscussionModal');anciens?.remove();
    const entries=[];
    (chat?.messages||[]).forEach(m=>{
      if(!m)return;
      const auteur=m.moi?'Moi':(m.auteurNom||chat?.nom||'Contact');
      const dateTxt=m.heure||(m.timestamp?new Date(m.timestamp).toLocaleDateString('fr-FR'):'');
      if(m.mediaUrl||m.mediaId){
        const rawT=String(m.mediaType||m.type||'doc').toLowerCase();
        const cat=rawT==='photo'||rawT==='image'?'photo':(rawT==='video'?'video':(rawT==='audio'||rawT==='vocal'?'audio':'doc'));
        const durTxt=cat==='audio'&&m.durationSeconds?formaterDureeAudio(m.durationSeconds):'';
        const titre=cat==='audio'?('Message vocal'+(durTxt?' • '+durTxt:'')):(m.mediaName||(cat==='photo'?'Photo':cat==='video'?'Vidéo':'Document'));
        entries.push({cat,titre,url:m.mediaUrl||'',mediaId:m.mediaId||'',auteur,dateTxt,durTxt});
      }
      const urls=String(m.texte||'').match(/https?:\/\/[^\s]+/gi)||[];
      urls.forEach(u=>{
        if(u!==m.mediaUrl){
          let host=u;try{host=new URL(u).hostname.replace(/^www\./,'');}catch(_){}
          entries.push({cat:'lien',titre:host,url:u,mediaId:'',auteur,dateTxt,sousTitre:u});
        }
      });
    });
    const listRev=entries.slice().reverse();
    const counts={tous:listRev.length,photo:0,video:0,audio:0,doc:0,lien:0};
    listRev.forEach(x=>{if(counts[x.cat]!==undefined)counts[x.cat]++;});

    const modal=document.createElement('div');modal.id='ivoireMediaDiscussionModal';modal.className='fond-menu-contextuel ivoire-media-modal';
    const carte=document.createElement('section');carte.className='carte-menu-contextuel ivoire-media-carte';
    const head=document.createElement('div');head.className='entete-menu-contextuel';
    const title=document.createElement('b');title.textContent='Médias, liens et documents';
    const close=document.createElement('button');close.type='button';close.textContent='×';close.onclick=()=>modal.remove();
    head.append(title,close);carte.appendChild(head);

    const tabsWrap=document.createElement('div');tabsWrap.className='ivoire-media-tabs';
    const body=document.createElement('div');body.className='ivoire-media-body';
    const tabDefs=[['tous','Tous'],['photo','Photos'],['video','Vidéos'],['audio','Audios'],['doc','Docs'],['lien','Liens']];
    let actif='tous';

    const resoudreUrl=(item)=>new Promise(async res=>{
      if(item.url)return res(item.url);
      if(item.mediaId&&typeof lireFichierLocal==='function'){
        try{const rec=await lireFichierLocal(item.mediaId);if(rec?.blob)return res(URL.createObjectURL(rec.blob));}catch(_){}
      }
      res('');
    });

    const renderBody=()=>{
      body.innerHTML='';
      tabsWrap.querySelectorAll('button').forEach(b=>b.classList.toggle('actif',b.dataset.cat===actif));
      if(actif==='tous'){
        const catGrid=document.createElement('div');catGrid.className='ivoire-media-cats-grid';
        const catMeta=[
          ['photo','image','Photo',counts.photo+' photo'+(counts.photo>1?'s':'')],
          ['video','videocam','Vidéo',counts.video+' vidéo'+(counts.video>1?'s':'')],
          ['audio','mic','Audio',counts.audio+' audio'+(counts.audio>1?'s':'')],
          ['doc','description','Doc',counts.doc+' doc'+(counts.doc>1?'s':'')],
          ['lien','link','Lien',counts.lien+' lien'+(counts.lien>1?'s':'')]
        ];
        catMeta.forEach(([k,ico,nom,sub])=>{
          const cBtn=document.createElement('button');cBtn.type='button';cBtn.className='ivoire-media-cat-card ivoire-media-cat-'+k;
          cBtn.innerHTML=`<span class="material-icons">${ico}</span><b>${nom}</b><small>${sub}</small>`;
          cBtn.onclick=()=>{actif=k;renderBody();};
          catGrid.appendChild(cBtn);
        });
        body.appendChild(catGrid);
      }

      const filtres=actif==='tous'?listRev:listRev.filter(x=>x.cat===actif);
      if(!filtres.length){
        const empty=document.createElement('div');empty.className='ivoire-media-empty';
        empty.textContent=actif==='tous'?'Aucun média, lien ou document dans cette discussion.':'Aucun élément dans cette catégorie.';
        body.appendChild(empty);
        return;
      }

      if(actif==='photo'){
        const pGrid=document.createElement('div');pGrid.className='ivoire-media-photo-grid';
        filtres.forEach(item=>{
          const pBtn=document.createElement('button');pBtn.type='button';pBtn.className='ivoire-media-photo-item';
          const img=document.createElement('img');img.alt=item.titre;img.loading='lazy';
          const cap=document.createElement('span');cap.textContent=item.dateTxt||item.auteur;
          pBtn.append(img,cap);
          resoudreUrl(item).then(u=>{if(u){img.src=u;pBtn.onclick=()=>ouvrirApercuPhotoModal(u,item.titre);}});
          pGrid.appendChild(pBtn);
        });
        body.appendChild(pGrid);
        return;
      }

      if(actif==='tous'){
        const secTitle=document.createElement('div');secTitle.className='ivoire-media-section-titre';secTitle.textContent='Récents ('+filtres.length+')';
        body.appendChild(secTitle);
      }

      const listEl=document.createElement('div');listEl.className='ivoire-media-list';
      const iconMap={photo:'image',video:'videocam',audio:'mic',doc:'description',lien:'link'};
      filtres.forEach(item=>{
        const card=document.createElement('div');card.className='ivoire-media-item-card';
        const rowHead=document.createElement('div');rowHead.className='ivoire-media-item-head';
        const left=document.createElement('div');left.className='ivoire-media-item-left';
        const badge=document.createElement('div');badge.className='ivoire-media-badge '+item.cat;
        badge.innerHTML=`<span class="material-icons">${iconMap[item.cat]||'insert_drive_file'}</span>`;
        const meta=document.createElement('div');meta.className='ivoire-media-item-meta';
        const b=document.createElement('b');b.textContent=item.titre;
        const sm=document.createElement('small');sm.textContent=[item.auteur,item.dateTxt,item.sousTitre].filter(Boolean).join(' • ');
        meta.append(b,sm);
        left.append(badge,meta);
        rowHead.appendChild(left);
        card.appendChild(rowHead);

        resoudreUrl(item).then(u=>{
          if(!u)return;
          if(item.cat==='photo'){
            const thumb=document.createElement('img');thumb.src=u;thumb.style.cssText='width:42px;height:42px;border-radius:10px;object-fit:cover;cursor:pointer;flex-shrink:0';
            thumb.onclick=()=>ouvrirApercuPhotoModal(u,item.titre);
            badge.replaceWith(thumb);
            const btn=document.createElement('button');btn.type='button';btn.className='ivoire-media-open-btn';btn.textContent='Voir';
            btn.onclick=()=>ouvrirApercuPhotoModal(u,item.titre);
            rowHead.appendChild(btn);
          }else if(item.cat==='audio'){
            const aud=document.createElement('audio');aud.controls=true;aud.preload='metadata';aud.src=u;aud.className='ivoire-media-audio-player';
            card.appendChild(aud);
          }else if(item.cat==='video'){
            const vid=document.createElement('video');vid.controls=true;vid.preload='metadata';vid.src=u;vid.className='ivoire-media-video-player';
            card.appendChild(vid);
          }else{
            const link=document.createElement('a');link.href=u;link.target='_blank';link.rel='noopener noreferrer';link.className='ivoire-media-open-btn';link.textContent='Ouvrir';
            rowHead.appendChild(link);
          }
        });
        listEl.appendChild(card);
      });
      body.appendChild(listEl);
    };

    tabDefs.forEach(([k,label])=>{
      const b=document.createElement('button');b.type='button';b.dataset.cat=k;b.textContent=label;
      b.onclick=()=>{actif=k;renderBody();};
      tabsWrap.appendChild(b);
    });
    carte.append(tabsWrap,body);
    renderBody();
    modal.appendChild(carte);modal.addEventListener('click',e=>{if(e.target===modal)modal.remove();});document.body.appendChild(modal);
  }
  window.ivoireOuvrirMediasDiscussion=ouvrirMediasLiensDiscussion;
  const originalSaveProfile=sauverProfil;
  sauverProfil=async function(){originalSaveProfile();try{const sync=await waitForSync();await sync.saveProfile(cloudUid,{displayName:monNom,pseudo:lireValeurCompte('ivoirechat-pseudo',''),bio:lireValeurCompte('ivoirechat-bio',''),statut:monStatut||'enligne',tel:localStorage.getItem('ivoirechat-tel')||'',privacySettings:lirePreferences()});cloudNotice('Profil enregistré !','succes');}catch(e){cloudNotice('Profil non synchronisé : '+(e?.message||''));}};
  const originalSavePreferences=sauverPreferences;
  sauverPreferences=async function(){originalSavePreferences();if(!cloudUid)return;try{const sync=await waitForSync();await sync.updatePrivacySettings(cloudUid,lirePreferences());await demarrerPresenceCloud(sync,cloudUid);}catch(_){}};
  changerMotDePasseLocal=async function(){const actuel=document.getElementById('securiteMdpActuel')?.value||'',nouveau=document.getElementById('securiteMdpNouveau')?.value||'',confirmation=document.getElementById('securiteMdpConfirmation')?.value||'';if(!actuel||nouveau.length<6||nouveau!==confirmation){afficherToastDjeli('Vérifie tes mots de passe (6 caractères minimum).');return;}try{await window.ivoireSupabase.changerMotDePasse(actuel,nouveau);['securiteMdpActuel','securiteMdpNouveau','securiteMdpConfirmation'].forEach(id=>{const el=document.getElementById(id);if(el)el.value='';});cloudNotice('Mot de passe mis à jour !','succes');}catch(e){cloudNotice(e?.message||'Erreur.');}};
  executerActionContextuelle=async function(action){
    const ctx=contexteActuel;
    const c=ctx?.type==='chat'?mesChats[ctx.index]:mesChats[discussionActive];
    if(!ctx||!c)return;
    try{
      const sync=await waitForSync();
      if(ctx.type==='message'){
        const idx=(c.messages||[]).findIndex(x=>String(x.id)===String(ctx.messageId));
        const m=idx>=0?c.messages[idx]:null;
        if(!m)return;
        if(action==='delete-all'){
          if(!m.moi||!c.id)return;
          if(!(await confirmerIvoireAsync('Supprimer pour tous','Supprimer ce message pour tout le monde ?','Supprimer')))return;
          await sync.deleteMessage(c.id,m.id);
          c.messages.splice(idx,1);
          const dernierRestant=c.messages[c.messages.length-1];c.dernier=dernierRestant?.texte||dernierRestant?.mediaName||'';
          if(typeof afficherMessages==='function')afficherMessages();
          if(typeof afficherChats==='function')afficherChats();
          fermerMenuContextuel();
          afficherMessageAuth('Message supprimé pour tout le monde.','succes');
          return;
        }
        if(action==='delete-me'){
          if(!(await confirmerIvoireAsync('Masquer le message','Masquer ce message uniquement dans ton compte, sur tes appareils connectés ?','Masquer')))return;
          await sync.hideMessagesForUser(cloudUid,c.id,[m.id]);
          const key='ivoirechat-hidden-msgs-cloud:'+cloudUid;
          let ids=[];try{ids=JSON.parse(localStorage.getItem(key)||'[]');}catch(_){}
          if(!ids.includes(m.id))ids.push(m.id);
          localStorage.setItem(key,JSON.stringify(ids));
          c.messages.splice(idx,1);
          if(typeof afficherMessages==='function')afficherMessages();
          if(typeof afficherChats==='function')afficherChats();
          fermerMenuContextuel();
          afficherMessageAuth('Message masqué dans ton compte.','succes');
          return;
        }
        if(action==='favorite'||action==='unfavorite'){
          await sync.setMessageFavorite(c.id,m.id,cloudUid,action==='favorite');
          m.favori=action==='favorite';
          if(typeof afficherMessages==='function')afficherMessages();
          fermerMenuContextuel();
          afficherMessageAuth(m.favori?'Ajouté aux favoris.':'Retiré des favoris.','succes');
          return;
        }
        if(action==='edit'){
          if(!m.moi)return;
          ouvrirEditeurMessage(m.id,m.texte||'');
          fermerMenuContextuel();
          return;
        }
        if(action==='reply'){preparerReponseMessage(m);fermerMenuContextuel();return;}
        if(action==='copy'){
          const txt=String(m.texte||'');
          try{if(navigator.clipboard?.writeText)await navigator.clipboard.writeText(txt);else{const ta=document.createElement('textarea');ta.value=txt;ta.style.position='fixed';ta.style.opacity='0';document.body.appendChild(ta);ta.select();const ok=document.execCommand('copy');ta.remove();if(!ok)throw new Error('Copie indisponible');}afficherMessageAuth('Message copié.','succes');}
          catch(_){afficherMessageAuth('La copie n’est pas disponible dans ce navigateur.','erreur');}
          fermerMenuContextuel();
          return;
        }
      }
      if(action==='pin'||action==='unpin')c.epingle=action==='pin';
      else if(action==='silence'||action==='unsilence')c.silence=action==='silence';
      else if(action==='archive'||action==='unarchive')c.archive=action==='archive';
      else if(action==='block'||action==='unblock'){
        if(!c.uid){afficherMessageAuth('Impossible d’identifier ce contact.','erreur');return;}
        if(!(await confirmerIvoireAsync(action==='block'?'Bloquer le contact':'Débloquer le contact',action==='block'?'Bloquer ce contact ?':'Débloquer ce contact ?',action==='block'?'Bloquer':'Débloquer')))return;
        await sync.setUserBlocked(cloudUid,c.uid,action==='block');
        c.bloque=action==='block';
        if(action==='block')blockedUsersCloudSet.add(c.uid);else blockedUsersCloudSet.delete(c.uid);
        localStorage.setItem('ivoirechat-blocked-users-cloud:'+cloudUid,JSON.stringify([...blockedUsersCloudSet]));
      }
      else if(action==='remove'){
        if(!c.id||!(await confirmerIvoireAsync('Retirer la discussion','Retirer cette discussion de ta liste sur tous tes appareils ?','Retirer')))return;
        await sync.hideChatForUser(cloudUid,c.id,true);
        const key='ivoirechat-hidden-chats-cloud:'+cloudUid;
        let ids=[];try{ids=JSON.parse(localStorage.getItem(key)||'[]');}catch(_){}
        if(!ids.includes(c.id))ids.push(c.id);
        localStorage.setItem(key,JSON.stringify(ids));
        mesChats.splice(ctx.index,1);
        discussionActive=-1;
        sauvegarderChats();afficherChats();fermerMenuContextuel();
        afficherMessageAuth('Discussion retirée de ta liste.','succes');
        return;
      }
      else if(action==='clear'){
        if(!c.id||!(await confirmerIvoireAsync('Effacer la discussion','Effacer tous les messages de cette discussion uniquement pour ton compte ?','Effacer')))return;
        const ids=await sync.hideAllMessagesForUser(cloudUid,c.id);
        const key='ivoirechat-hidden-msgs-cloud:'+cloudUid;
        let hidden=[];try{hidden=JSON.parse(localStorage.getItem(key)||'[]');}catch(_){}
        localStorage.setItem(key,JSON.stringify([...new Set([...hidden,...ids])]));
        c.messages=[];c.dernier='';
        if(typeof afficherMessages==='function')afficherMessages();
      }
      else if(action==='report'){
        fermerMenuContextuel();
        ouvrirSaisieIvoire('Signaler cette discussion','Explique brièvement le motif du signalement.','Ex. spam, arnaque, abus…','','Envoyer',async(val)=>{
          const motif=String(val||'').trim();
          if(!motif){showSaisieErrIvoire('Entre un motif.');return false;}
          try{await sync.submitReport(cloudUid,c.id||'',c.uid||null,motif);afficherToastIvoire('Signalement envoyé à la modération.','success');}
          catch(e){afficherToastIvoire('Impossible d’envoyer le signalement.','error');}
        });
        return;
      }
      else if(action==='profile'){originalContextAction(action);return;}
      else if(action==='search'||action==='media'){
        if(c.id&&sync.loadAllMessages){const docs=await sync.loadAllMessages(c.id);c.messages=mapperMessagesCloud(c,docs);c._messagesLoaded=true;}
        if(action==='search'){originalContextAction(action);return;}
        fermerMenuContextuel();ouvrirMediasLiensDiscussion(c);return;
      }
      else if(action==='unread')c.nonLus=Math.max(1,Number(c.nonLus)||0);
      else { originalContextAction(action); return; }
      if(typeof sauverPreferencesChatsCloud==='function')sauverPreferencesChatsCloud(mesChats);
      if(typeof sauvegarderChats==='function')sauvegarderChats();
      if(typeof afficherChats==='function')afficherChats();
      fermerMenuContextuel();
      if(action==='block')afficherMessageAuth('Contact bloqué sur ce compte.','succes');
      else if(action==='unblock')afficherMessageAuth('Contact débloqué.','succes');
      else if(action==='pin'||action==='unpin')afficherMessageAuth(action==='pin'?'Discussion épinglée.':'Discussion désépinglée.','succes');
      else if(action==='silence'||action==='unsilence')afficherMessageAuth(action==='silence'?'Notifications désactivées pour cette discussion.':'Notifications réactivées.','succes');
    }catch(e){cloudNotice('Action impossible : '+(e?.message||'Erreur Supabase.'));}
  };
  enregistrerEditionMessage=async function(id){
    const c=mesChats[discussionActive],input=document.getElementById('texteEditionMessage');
    if(!c?.id||!input)return;
    const value=input.value.trim();
    if(!value){afficherMessageAuth('Le message ne peut pas être vide.','info');return;}
    const m=(c.messages||[]).find(x=>x.id===id);
    try{
      await (await waitForSync()).updateMessage(c.id,id,value);
      if(m){m.texte=value;m.modifie=true;}
      if(typeof afficherMessages==='function')afficherMessages();
      fermerEditeurMessage();
      afficherMessageAuth('Message modifié pour tous les participants.','succes');
    }catch(e){cloudNotice('Modification impossible : '+(e?.message||''));}
  };
})();

// ===== MISES A NIVEL PRO : GEOLOCALISATION AVANCEE & 100% CLOUD SUPABASE =====
(function installerAmeliorationsProDjeliBox() {
  let dureeLiveLocMinutes = 30;
  let lastKnownGps = null;
  let replyTargetMsg = null;
  let typingStopFn = null;
  let typingTimeout = null;
  let typingHideTimer = null;
  let liveMapRefreshTimer = null;
  let activeLiveRows = [];

  window.choisirDureeLiveLoc = function (min) {
    dureeLiveLocMinutes = [15, 30, 60].includes(Number(min)) ? Number(min) : 30;
    document.querySelectorAll('#dureesLiveLoc .chip-duree-loc').forEach(btn => {
      btn.classList.toggle('actif', Number(btn.dataset.minutes) === dureeLiveLocMinutes);
    });
    const st = document.getElementById('sousTitreLiveLoc');
    if (st) st.textContent = 'Mise à jour continue pendant ' + (dureeLiveLocMinutes === 60 ? '1 heure' : dureeLiveLocMinutes + ' min');
  };

  function distanceHaversine(lat1, lon1, lat2, lon2) {
    const R = 6371000;
    const toRad = d => (d * Math.PI) / 180;
    const dLat = toRad(lat2 - lat1), dLon = toRad(lon2 - lon1);
    const a = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
    const d = 2 * R * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return d < 1000 ? Math.round(d) + ' m' : (d / 1000).toFixed(1).replace('.', ',') + ' km';
  }

  // Enrichir l'ouverture du menu localisation avec statut GPS en direct
  const origOuvrirLoc = window.ouvrirOptionsLocalisation;
  window.ouvrirOptionsLocalisation = function () {
    if (typeof origOuvrirLoc === 'function') origOuvrirLoc();
    const st = document.getElementById('statutGpsModal');
    if (st && navigator.geolocation && window.isSecureContext) {
      st.textContent = lastKnownGps ? '📍 GPS prêt (±' + Math.round(lastKnownGps.accuracy || 15) + ' m)' : '📍 Détection GPS en cours…';
      navigator.geolocation.getCurrentPosition(pos => {
        lastKnownGps = { lat: pos.coords.latitude, lng: pos.coords.longitude, accuracy: pos.coords.accuracy };
        if (st) st.textContent = '📍 GPS actif : ' + lastKnownGps.lat.toFixed(4) + ', ' + lastKnownGps.lng.toFixed(4) + ' (±' + Math.round(lastKnownGps.accuracy || 15) + ' m)';
      }, () => {
        if (st) st.textContent = '📍 OpenStreetMap prêt (autorise le GPS pour ta position exacte)';
      }, { enableHighAccuracy: true, timeout: 5000, maximumAge: 60000 });
    }
  };

  // Recherche rapide par categorie dans #popupRechercheLieu
  window.rechercherCategorieLieu = function (cat) {
    const inp = document.getElementById('inputRechercheLieu');
    const query = lastKnownGps ? cat : cat + ' Abidjan';
    if (inp) inp.value = query;
    if (typeof window.executerRechercheLieu === 'function') window.executerRechercheLieu(query);
  };

  // Enrichir l'affichage des resultats de lieux avec distance & icone
  const origExecSearch = window.executerRechercheLieu;
  window.executerRechercheLieu = function (val) {
    clearTimeout(window.timerRechercheLieu);
    const box = document.getElementById('resultatsRechercheLieu');
    if (!box) return;
    const q = String(val || '').trim();
    if (q.length < 2) {
      box.innerHTML = '<p class="note-localisation-privee">Tape au moins 2 caractères ou choisis une catégorie.</p>';
      return;
    }
    box.innerHTML = '<p class="note-localisation-privee">Recherche sur OpenStreetMap…</p>';
    window.timerRechercheLieu = setTimeout(async () => {
      try {
        const items = await window.ivoireDataSync.searchPlacesOSM(q);
        if (!items.length) {
          box.innerHTML = '<p class="note-localisation-privee">Aucun lieu trouvé pour « ' + echapperHTML(q) + ' ».</p>';
          return;
        }
        box.innerHTML = items.map((it, i) => {
          const dist = lastKnownGps ? ' · à ' + distanceHaversine(lastKnownGps.lat, lastKnownGps.lng, it.latitude, it.longitude) : '';
          return '<button type="button" class="option-localisation" data-osm-idx="' + i + '">' +
            '<span class="icone-option-localisation lieu"><span class="material-icons">place</span></span>' +
            '<span><b>' + echapperHTML(it.name) + '</b><small>' + echapperHTML(it.displayName) + echapperHTML(dist) + '</small></span></button>';
        }).join('');
        box.querySelectorAll('[data-osm-idx]').forEach(btn => {
          btn.onclick = async () => {
            const item = items[Number(btn.dataset.osmIdx)];
            const c = mesChats[discussionActive];
            if (!c?.id || !item) return;
            fermerRechercheLieu();
            await window.ivoireDataSync.sendMessage(c.id, {
              authorUid: uidCompteActif(),
              type: 'location',
              text: '📍 ' + item.name,
              location: { latitude: item.latitude, longitude: item.longitude, placeName: item.name, address: item.displayName, kind: 'place' }
            });
          };
        });
      } catch (_) {
        if (typeof origExecSearch === 'function') origExecSearch(val);
      }
    }, 350);
  };

  // Rendu pro des cartes de localisation dans les bulles de discussion
  window.afficherCarteMessageLocalisation = function (message) {
    const loc = message.location || {};
    const lat = Number(loc.latitude), lng = Number(loc.longitude);
    if (!Number.isFinite(lat) || !Number.isFinite(lng)) return null;
    const carte = document.createElement('div');
    carte.className = 'carte-position-message';

    const apercu = document.createElement('div');
    apercu.className = 'apercu-carte-position';
    const delta = 0.0055;
    const bbox = [lng - delta, lat - delta, lng + delta, lat + delta].map(v => v.toFixed(6)).join('%2C');
    const map = document.createElement('iframe');
    map.title = 'Carte OpenStreetMap';
    map.loading = 'lazy';
    map.referrerPolicy = 'no-referrer';
    map.src = 'https://www.openstreetmap.org/export/embed.html?bbox=' + bbox + '&layer=mapnik&marker=' + encodeURIComponent(lat + ',' + lng);
    map.style.cssText = 'display:block;width:100%;height:100%;border:0;';
    apercu.appendChild(map);

    const badge = document.createElement('span');
    badge.className = 'badge-carte-loc' + (loc.kind === 'live' ? ' live' : '');
    badge.innerHTML = loc.kind === 'live'
      ? '<span class="point-live-pulse"></span> En direct'
      : (loc.kind === 'place' ? '📌 Lieu partagé' : '📍 Position actuelle');
    apercu.appendChild(badge);
    carte.appendChild(apercu);

    const infos = document.createElement('div');
    infos.className = 'infos-carte-position';
    const titre = document.createElement('div');
    titre.className = 'titre-lieu-msg';
    titre.textContent = loc.placeName || (loc.kind === 'live' ? 'Position en temps réel' : 'Position GPS partagée');
    infos.appendChild(titre);

    const coords = document.createElement('div');
    coords.className = 'coords-lieu-msg';
    const acc = loc.accuracy ? ' · Précision ±' + Math.round(Number(loc.accuracy)) + ' m' : '';
    coords.textContent = lat.toFixed(5) + ', ' + lng.toFixed(5) + acc;
    infos.appendChild(coords);

    const actions = document.createElement('div');
    actions.className = 'actions-carte-position';
    const gmaps = document.createElement('a');
    gmaps.href = 'https://www.google.com/maps?q=' + encodeURIComponent(lat + ',' + lng);
    gmaps.target = '_blank'; gmaps.rel = 'noopener noreferrer';
    gmaps.textContent = 'Google Maps';
    const route = document.createElement('a');
    route.href = 'https://www.google.com/maps/dir/?api=1&destination=' + encodeURIComponent(lat + ',' + lng);
    route.target = '_blank'; route.rel = 'noopener noreferrer';
    route.textContent = 'Itinéraire';
    actions.appendChild(gmaps);
    actions.appendChild(route);
    infos.appendChild(actions);
    carte.appendChild(infos);
    return carte;
  };

  // Modale carte temps reel + bandeau ameliore
  window.ouvrirCarteTempsReel = function () {
    const modal = document.getElementById('popupCarteTempsReel');
    if (!modal || !activeLiveRows.length) return;
    modal.classList.remove('cache');
    mettreAJourCarteTempsReelModal();
  };
  window.fermerCarteTempsReel = function () {
    document.getElementById('popupCarteTempsReel')?.classList.add('cache');
  };
  function mettreAJourCarteTempsReelModal() {
    const box = document.getElementById('conteneurCarteLive');
    const infos = document.getElementById('infosCarteLive');
    if (!box || !activeLiveRows.length) return;
    const uid = typeof uidCompteActif === 'function' ? uidCompteActif() : '';
    const target = activeLiveRows.find(r => r.user_id !== uid) || activeLiveRows[0];
    const lat = Number(target.latitude), lng = Number(target.longitude);
    const delta = 0.005;
    const bbox = [lng - delta, lat - delta, lng + delta, lat + delta].map(v => v.toFixed(6)).join('%2C');
    box.innerHTML = '<iframe title="Position en direct" style="width:100%;height:100%;border:0" src="https://www.openstreetmap.org/export/embed.html?bbox=' + bbox + '&layer=mapnik&marker=' + encodeURIComponent(lat + ',' + lng) + '"></iframe>';
    if (infos) {
      const restMs = Math.max(0, new Date(target.expires_at).getTime() - Date.now());
      const restMin = Math.ceil(restMs / 60000);
      infos.innerHTML = '<span>⏱️ ' + restMin + ' min restantes · ±' + Math.round(Number(target.accuracy || 15)) + ' m</span>' +
        '<a href="https://www.google.com/maps/dir/?api=1&destination=' + encodeURIComponent(lat + ',' + lng) + '" target="_blank" rel="noopener noreferrer" style="color:#0b7a53;font-weight:700">Itinéraire Google Maps</a>';
    }
  }

  // Surcharge activerPartagePositionTempsReel pour utiliser la duree choisie et envoyer un message carte
  window.activerPartagePositionTempsReel = function () {
    fermerOptionsLocalisation();
    const c = mesChats[discussionActive];
    if (!c?.id) { afficherToastDjeli('Ouvre une discussion connectée avant de partager ta position en direct.'); return; }
    if (!navigator.geolocation || !window.isSecureContext) { afficherToastDjeli('La géolocalisation nécessite HTTPS.'); return; }
    if (window.watchPositionId !== null && window.watchPositionId !== undefined) {
      if (typeof window.arreterPartagePositionTempsReel === 'function') window.arreterPartagePositionTempsReel();
      return;
    }
    const dureeMin = dureeLiveLocMinutes || 30;
    const intervalMs = window.IVOIRECHAT_CONFIG?.QUOTAS?.INTERVALLE_POSITION_TEMPS_REEL_MS || 10000;
    let firstSent = false;
    window.lastLiveLocSentAt = 0;
    window.watchPositionId = navigator.geolocation.watchPosition(async pos => {
      const now = Date.now();
      if (now - (window.lastLiveLocSentAt || 0) < intervalMs) return;
      window.lastLiveLocSentAt = now;
      const uid = uidCompteActif();
      try {
        await window.ivoireDataSync.updateLiveLocation(c.id, uid, {
          latitude: pos.coords.latitude,
          longitude: pos.coords.longitude,
          accuracy: pos.coords.accuracy
        }, dureeMin);
        if (!firstSent) {
          firstSent = true;
          await window.ivoireDataSync.sendMessage(c.id, {
            authorUid: uid,
            type: 'location',
            text: '🟢 Position en direct (' + dureeMin + ' min)',
            location: { latitude: pos.coords.latitude, longitude: pos.coords.longitude, accuracy: pos.coords.accuracy, kind: 'live', placeName: 'Position en direct (' + dureeMin + ' min)' }
          });
        }
      } catch (_) {}
    }, () => {
      if (typeof window.arreterPartagePositionTempsReel === 'function') window.arreterPartagePositionTempsReel();
    }, { enableHighAccuracy: true, maximumAge: 5000, timeout: 10000 });
    window.liveLocationStopTimer = setTimeout(() => {
      if (typeof window.arreterPartagePositionTempsReel === 'function') window.arreterPartagePositionTempsReel();
    }, dureeMin * 60 * 1000);
  };

  const origStopLive = window.arreterPartagePositionTempsReel;
  window.arreterPartagePositionTempsReel = function () {
    if (typeof origStopLive === 'function') origStopLive();
    const c = mesChats[discussionActive];
    const uid = typeof uidCompteActif === 'function' ? uidCompteActif() : '';
    if (c?.id && uid && window.ivoireDataSync?.stopLiveLocation) {
      window.ivoireDataSync.stopLiveLocation(c.id, uid).catch(() => {});
    }
  };

  // Indicateur de frappe ("est en train d'ecrire...")
  const origSurSaisie = window.surSaisieMessage;
  window.surSaisieMessage = function () {
    if (typeof origSurSaisie === 'function') origSurSaisie();
    const c = mesChats[discussionActive];
    const uid = typeof uidCompteActif === 'function' ? uidCompteActif() : '';
    if (!c?.id || !uid || !window.ivoireDataSync?.sendTyping) return;
    const inp = document.getElementById('inputMsg');
    const typing = !!(inp && inp.value.trim().length > 0);
    window.ivoireDataSync.sendTyping(c.id, uid, typing, monNom || 'Contact');
    clearTimeout(typingTimeout);
    if (typing) {
      typingTimeout = setTimeout(() => {
        window.ivoireDataSync.sendTyping(c.id, uid, false, monNom || 'Contact');
      }, 2500);
    }
  };

  // Reponses citees + Reactions emoji sur les messages
  window.basculerReactionCloud = async function (messageId, emoji) {
    const uid = typeof uidCompteActif === 'function' ? uidCompteActif() : '';
    if (!uid || !messageId || !window.ivoireDataSync?.toggleMessageReaction) return;
    const c = mesChats[discussionActive];
    const m = (c?.messages || []).find(x => x.id === messageId);
    if (m) {
      m.reactions = m.reactions || {};
      const arr = Array.isArray(m.reactions[emoji]) ? [...m.reactions[emoji]] : [];
      const i = arr.indexOf(uid);
      if (i >= 0) arr.splice(i, 1); else arr.push(uid);
      if (arr.length) m.reactions[emoji] = arr; else delete m.reactions[emoji];
      if (typeof afficherMessages === 'function') { afficherMessages(); const mb = document.getElementById('messagesBox'); if (mb && mb.scrollHeight - mb.scrollTop - mb.clientHeight < 180) mb.scrollTop = mb.scrollHeight; }
    }
    if (typeof fermerMenuContextuel === 'function') fermerMenuContextuel();
    try {
      await window.ivoireDataSync.toggleMessageReaction(messageId, uid, emoji);
    } catch (_) {}
  };

  // Enrichir le menu contextuel message avec la barre de reactions rapides
  const origOuvrirMenuCtx = window.ouvrirMenuContextuel;
  window.ouvrirMenuContextuel = function (type, index, messageId) {
    if (typeof origOuvrirMenuCtx === 'function') origOuvrirMenuCtx(type, index, messageId);
    if (type !== 'message') return;
    const carte = document.querySelector('#menuContextuel .carte-menu-contextuel');
    if (!carte || carte.querySelector('.barre-reactions-rapides')) return;
    const bar = document.createElement('div');
    bar.className = 'barre-reactions-rapides';
    ['👍', '❤️', '😂', '😮', '😢', '🙏'].forEach(em => {
      const b = document.createElement('button');
      b.type = 'button';
      b.textContent = em;
      b.onclick = () => window.basculerReactionCloud(messageId, em);
      bar.appendChild(b);
    });
    const entete = carte.querySelector('.entete-menu-contextuel');
    if (entete) entete.after(bar);
  };

  // Charger notes personnelles, historique d'appels et notifications depuis Supabase
  window.chargerHistoriqueAppelsCloud = async function (options = {}) {
    const uid = typeof uidCompteActif === 'function' ? uidCompteActif() : '';
    if (!uid || !window.ivoireDataSync?.listCallLogs) return [];
    const logs = await window.ivoireDataSync.listCallLogs(uid);
    if (!Array.isArray(logs)) return [];
    const cloudHistory = logs.map(l => {
      const entrant = l.callee_id === uid;
      const otherId = entrant ? l.caller_id : l.callee_id;
      const u = (utilisateurs || []).find(x => String(x.uid || x.uidLocal || '') === String(otherId));
      const dt = new Date(l.created_at);
      const status = String(l.status || '').toLowerCase();
      const resultatSansReponse = ['missed','rejected','cancelled','canceled','no_answer','no-answer'].includes(status);
      const manque = entrant && resultatSansReponse;
      return {
        id: l.id,
        nom: u?.nom || 'Contact',
        uid: otherId,
        kind: l.call_type === 'video' ? 'video' : 'audio',
        direction: entrant ? 'entrant' : 'sortant',
        statut: status || (manque ? 'manque' : 'repondu'),
        type: manque ? 'Manqué' : (entrant ? 'Reçu' : 'Sortant'),
        duree: Math.max(0, Number(l.duration_seconds) || 0),
        dureeSeconds: Math.max(0, Number(l.duration_seconds) || 0),
        timestamp: Number.isNaN(dt.getTime()) ? Date.now() : dt.getTime(),
        heure: Number.isNaN(dt.getTime()) ? '' : dt.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })
      };
    });
    // Les lignes cloud remplacent les copies locales du même appel, sans perdre les appels locaux non synchronisés.
    const idsCloud = new Set(cloudHistory.map(a => String(a.id)));
    const locaux = (historiqueAppels || []).filter(a => !a.id || !idsCloud.has(String(a.id)));
    historiqueAppels = [...cloudHistory, ...locaux].sort((a,b)=>(Number(b.timestamp)||0)-(Number(a.timestamp)||0));
    window.historiqueAppels = historiqueAppels;
    try { if (typeof sauvegarderListeCompte === 'function') sauvegarderListeCompte('ivoirechat-historique-appels', historiqueAppels); } catch (_) {}
    if (typeof afficherHistoriqueAppels === 'function' && !options.silencieux) afficherHistoriqueAppels();
    return cloudHistory;
  };

  window.synchroniserNotesCloud = async function () {
    const uid = typeof uidCompteActif === 'function' ? uidCompteActif() : '';
    if (!uid || !window.ivoireDataSync?.listUserNotes) return;
    const remote = await window.ivoireDataSync.listUserNotes(uid);
    if (remote.length && typeof sauverValeurCompte === 'function' && typeof CLE_NOTES_PERSO !== 'undefined') {
      const mapped = remote.map(n => ({
        id: n.id, titre: n.title, contenu: n.content, favori: !!n.favori,
        supprime: !!n.supprime, deletedAt: n.deleted_at ? new Date(n.deleted_at).getTime() : null,
        date: new Date(n.updated_at).getTime()
      }));
      sauverValeurCompte(CLE_NOTES_PERSO, JSON.stringify(mapped));
      if (typeof afficherNotesPerso === 'function') afficherNotesPerso();
    }
  };

  // Hooks sur les actions notes personnelles pour sauvegarder en ligne
  ['sauvegarderNotePerso', 'basculerFavoriNote', 'restaurerNotePerso', 'supprimerNotePerso'].forEach(fnName => {
    const orig = window[fnName];
    if (typeof orig === 'function') {
      window[fnName] = function () {
        const res = orig.apply(this, arguments);
        const uid = typeof uidCompteActif === 'function' ? uidCompteActif() : '';
        if (uid && window.ivoireDataSync?.upsertUserNote && typeof lireNotesPerso === 'function') {
          lireNotesPerso().slice(0, 30).forEach(n => window.ivoireDataSync.upsertUserNote(uid, n).catch(() => {}));
        }
        return res;
      };
    }
  });

  // Hooks sur les stories (vues, reactions, sondages, commentaires)
  const origVoter = window.voterSondageStory;
  window.voterSondageStory = function (idx) {
    if (typeof origVoter === 'function') origVoter(idx);
    const x = typeof storyActive === 'function' ? storyActive() : null;
    const uid = typeof uidCompteActif === 'function' ? uidCompteActif() : '';
    if (x?.id && uid && window.ivoireDataSync?.voteStoryPoll) {
      window.ivoireDataSync.voteStoryPoll(x.id, uid, idx).catch(() => {});
    }
  };

  // Ecoute des frappe + live locations enrichi a l'ouverture d'une discussion
  const origOuvrirDisc = window.ouvrirDiscussion;
  window.ouvrirDiscussion = function (index) {
    if (typeof origOuvrirDisc === 'function') origOuvrirDisc(index);
    const c = mesChats[index];
    const uid = typeof uidCompteActif === 'function' ? uidCompteActif() : '';
    if (typingStopFn) { try { typingStopFn(); } catch (_) {} typingStopFn = null; }
    if (c?.id && uid && window.ivoireDataSync?.listenTyping) {
      typingStopFn = window.ivoireDataSync.listenTyping(c.id, uid, payload => {
        const st = document.getElementById('statutDisc');
        if (!st) return;
        clearTimeout(typingHideTimer);
        const sType = payload.state || (payload.isTyping ? 'typing' : '');
        if (sType) {
          if (sType === 'recording') {
            st.className = 'icone-micro-live';
            st.innerHTML = '<span class="material-icons">mic</span> ' + (c.estGroupe ? echapperHTML(payload.displayName || 'Un membre') + ' enregistre…' : 'enregistre un audio…');
          } else {
            st.textContent = (c.estGroupe ? (payload.displayName || 'Un membre') + ' est en train d’écrire…' : 'en train d’écrire…');
            st.className = 'statut-ecrit';
          }
          typingHideTimer = setTimeout(() => {
            st.textContent = libelleStatut(c.statut || 'horsligne');
            st.className = 'statut-' + (c.statut || 'horsligne');
          }, 3500);
        } else {
          st.textContent = libelleStatut(c.statut || 'horsligne');
          st.className = 'statut-' + (c.statut || 'horsligne');
        }
      });
    }
    if (c?.id && window.ivoireDataSync?.listenLiveLocations) {
      window.ivoireDataSync.listenLiveLocations(c.id, rows => {
        activeLiveRows = rows || [];
        const bandeau = document.getElementById('bandeauPositionTempsReel');
        if (!bandeau) return;
        if (!activeLiveRows.length) {
          bandeau.classList.add('cache');
          bandeau.innerHTML = '';
          return;
        }
        const target = activeLiveRows.find(r => r.user_id !== uid) || activeLiveRows[0];
        const restMin = Math.max(1, Math.ceil((new Date(target.expires_at).getTime() - Date.now()) / 60000));
        bandeau.innerHTML = '<span><span class="point-live-pulse"></span> Position en direct (' + restMin + ' min)</span>' +
          '<div class="actions-live-loc"><button type="button" style="background:#0b7a53" onclick="ouvrirCarteTempsReel()">Voir sur la carte</button>' +
          (activeLiveRows.some(r => r.user_id === uid) ? '<button type="button" onclick="arreterPartagePositionTempsReel()">Arrêter</button>' : '') +
          '</div>';
        bandeau.classList.remove('cache');
        if (!document.getElementById('popupCarteTempsReel')?.classList.contains('cache')) mettreAJourCarteTempsReelModal();
      });
    }
  };

  // Declencher la synchro notes & historique appels quand Supabase est pret
  document.addEventListener('ivoirechat-sync-ready', () => {
    setTimeout(() => {
      window.chargerHistoriqueAppelsCloud().catch(() => {});
      window.synchroniserNotesCloud().catch(() => {});
    }, 1500);
  });
})();

// ===== ICONES SVG PRO & RACCORDEMENT FINAL DES COMMANDES =====
(function finaliserSVGVoiciCommandes() {
  const SVG_PIN = '<svg viewBox="0 0 24 24" width="14" height="14" fill="currentColor" aria-hidden="true"><path d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7zm0 9.5a2.5 2.5 0 1 1 0-5 2.5 2.5 0 0 1 0 5z"/></svg>';
  const SVG_GPS = '<svg viewBox="0 0 24 24" width="15" height="15" fill="currentColor" aria-hidden="true"><path d="M12 8a4 4 0 1 0 4 4 4 4 0 0 0-4-4zm8.94 3A8.994 8.994 0 0 0 13 3.06V1h-2v2.06A8.994 8.994 0 0 0 3.06 11H1v2h2.06A8.994 8.994 0 0 0 11 20.94V23h2v-2.06A8.994 8.994 0 0 0 20.94 13H23v-2h-2.06zM12 19a7 7 0 1 1 7-7 7 7 0 0 1-7 7z"/></svg>';
  const SVG_MAP = '<svg viewBox="0 0 24 24" width="14" height="14" fill="currentColor" aria-hidden="true"><path d="M20.5 3l-.16.03L15 5.1 9 3 3.36 4.9c-.21.07-.36.25-.36.48V20.5c0 .28.22.5.5.5l.16-.03L9 18.9l6 2.1 5.64-1.9c.21-.07.36-.25.36-.48V3.5c0-.28-.22-.5-.5-.5zM15 19l-6-2.11V5l6 2.11V19z"/></svg>';
  const SVG_ROUTE = '<svg viewBox="0 0 24 24" width="14" height="14" fill="currentColor" aria-hidden="true"><path d="M21.71 11.29l-9-9a.996.996 0 0 0-1.41 0l-9 9a.996.996 0 0 0 0 1.41l9 9c.39.39 1.02.39 1.41 0l9-9a.996.996 0 0 0 0-1.41zM14 14.5V12h-4v3H8v-4c0-.55.45-1 1-1h5V7.5l3.5 3.5-3.5 3.5z"/></svg>';
  const SVG_CLOCK = '<svg viewBox="0 0 24 24" width="14" height="14" fill="currentColor" aria-hidden="true"><path d="M11.99 2C6.47 2 2 6.48 2 12s4.47 10 9.99 10C17.52 22 22 17.52 22 12S17.52 2 11.99 2zM12 20c-4.42 0-8-3.58-8-8s3.58-8 8-8 8 3.58 8 8-3.58 8-8 8zm.5-13H11v6l5.25 3.15.75-1.23-4.5-2.67z"/></svg>';

  // Surcharge SVG de afficherCarteMessageLocalisation
  window.afficherCarteMessageLocalisation = function (message) {
    const loc = message.location || {};
    const lat = Number(loc.latitude), lng = Number(loc.longitude);
    if (!Number.isFinite(lat) || !Number.isFinite(lng)) return null;
    const carte = document.createElement('div');
    carte.className = 'carte-position-message';

    const apercu = document.createElement('div');
    apercu.className = 'apercu-carte-position';
    const delta = 0.0055;
    const bbox = [lng - delta, lat - delta, lng + delta, lat + delta].map(v => v.toFixed(6)).join('%2C');
    const map = document.createElement('iframe');
    map.title = 'Carte OpenStreetMap';
    map.loading = 'lazy';
    map.referrerPolicy = 'no-referrer';
    map.src = 'https://www.openstreetmap.org/export/embed.html?bbox=' + bbox + '&layer=mapnik&marker=' + encodeURIComponent(lat + ',' + lng);
    map.style.cssText = 'display:block;width:100%;height:100%;border:0;';
    apercu.appendChild(map);

    const badge = document.createElement('span');
    badge.className = 'badge-carte-loc' + (loc.kind === 'live' ? ' live' : '');
    badge.innerHTML = loc.kind === 'live'
      ? '<span class="point-live-pulse"></span> En direct'
      : (loc.kind === 'place' ? SVG_PIN + ' Lieu partagé' : SVG_GPS + ' Position actuelle');
    apercu.appendChild(badge);
    carte.appendChild(apercu);

    const infos = document.createElement('div');
    infos.className = 'infos-carte-position';
    const titre = document.createElement('div');
    titre.className = 'titre-lieu-msg';
    titre.textContent = loc.placeName || (loc.kind === 'live' ? 'Position en temps réel' : 'Position GPS partagée');
    infos.appendChild(titre);

    const coords = document.createElement('div');
    coords.className = 'coords-lieu-msg';
    const acc = loc.accuracy ? ' · Précision ±' + Math.round(Number(loc.accuracy)) + ' m' : '';
    coords.textContent = lat.toFixed(5) + ', ' + lng.toFixed(5) + acc;
    infos.appendChild(coords);

    const actions = document.createElement('div');
    actions.className = 'actions-carte-position';
    const gmaps = document.createElement('a');
    gmaps.href = 'https://www.google.com/maps?q=' + encodeURIComponent(lat + ',' + lng);
    gmaps.target = '_blank'; gmaps.rel = 'noopener noreferrer';
    gmaps.innerHTML = SVG_MAP + ' Google Maps';
    const route = document.createElement('a');
    route.href = 'https://www.google.com/maps/dir/?api=1&destination=' + encodeURIComponent(lat + ',' + lng);
    route.target = '_blank'; route.rel = 'noopener noreferrer';
    route.innerHTML = SVG_ROUTE + ' Itinéraire';
    actions.appendChild(gmaps);
    actions.appendChild(route);
    infos.appendChild(actions);
    carte.appendChild(infos);
    return carte;
  };

  // Mettre a jour le statut GPS modal avec SVG (sans emoji)
  const origOuvrirLoc2 = window.ouvrirOptionsLocalisation;
  window.ouvrirOptionsLocalisation = function () {
    if (typeof origOuvrirLoc2 === 'function') origOuvrirLoc2();
    const st = document.getElementById('statutGpsModal');
    if (st && navigator.geolocation && window.isSecureContext) {
      navigator.geolocation.getCurrentPosition(pos => {
        st.innerHTML = SVG_GPS + ' <span>GPS actif : ' + pos.coords.latitude.toFixed(4) + ', ' + pos.coords.longitude.toFixed(4) + ' (±' + Math.round(pos.coords.accuracy || 15) + ' m)</span>';
      }, () => {
        st.innerHTML = SVG_GPS + ' <span>OpenStreetMap prêt (autorise le GPS pour ta position exacte)</span>';
      }, { enableHighAccuracy: true, timeout: 5000, maximumAge: 60000 });
    }
  };

  // Mettre a jour la recherche de lieux pour utiliser SVG_PIN au lieu de material-icons
  const origExecSearch2 = window.executerRechercheLieu;
  window.executerRechercheLieu = function (val) {
    if (typeof origExecSearch2 === 'function') origExecSearch2(val);
    setTimeout(() => {
      document.querySelectorAll('#resultatsRechercheLieu .icone-option-localisation.lieu').forEach(el => {
        if (el.querySelector('.material-icons')) el.innerHTML = SVG_PIN;
      });
    }, 450);
  };

  // Rendre les citations (reply_to) et reactions emoji dans chaque bulle de message
  const origAfficherMessages = window.afficherMessages;
  window.afficherMessages = function (filtre = '') {
    if (typeof origAfficherMessages === 'function') origAfficherMessages(filtre);
    const c = mesChats[discussionActive];
    const box = document.getElementById('messagesBox');
    if (!c || !box) return;
    const msgMap = new Map((c.messages || []).map(m => [m.id, m]));
    const myUid = typeof uidCompteActif === 'function' ? uidCompteActif() : '';
    box.querySelectorAll('.msg[data-message-id]').forEach(el => {
      const m = msgMap.get(el.dataset.messageId);
      if (!m) return;
      if (m.reactions && Object.keys(m.reactions).length && !el.querySelector('.barre-reactions-msg')) {
        const bar = document.createElement('div');
        bar.className = 'barre-reactions-msg';
        Object.entries(m.reactions).forEach(([emoji, users]) => {
          if (!Array.isArray(users) || !users.length) return;
          const btn = document.createElement('button');
          btn.type = 'button';
          btn.className = 'pill-reaction-msg' + (users.includes(myUid) ? ' moi' : '');
          btn.textContent = emoji + ' ' + users.length;
          btn.onclick = () => window.basculerReactionCloud(m.id, emoji);
          bar.appendChild(btn);
        });
        if (bar.children.length) el.appendChild(bar);
      }
    });
  };

  // Raccorder enregistrerNotePerso a Supabase user_notes
  const origEnregNote = window.enregistrerNotePerso;
  window.enregistrerNotePerso = function () {
    const res = typeof origEnregNote === 'function' ? origEnregNote.apply(this, arguments) : undefined;
    const uid = typeof uidCompteActif === 'function' ? uidCompteActif() : '';
    if (uid && window.ivoireDataSync?.upsertUserNote && typeof lireNotesPerso === 'function') {
      lireNotesPerso().slice(0, 20).forEach(n => window.ivoireDataSync.upsertUserNote(uid, n).catch(() => {}));
    }
    return res;
  };

  // Raccorder les signalements (report) a Supabase reports
  const origExecCtx = window.executerActionContextuelle;
  window.executerActionContextuelle = async function (action) {
    if (action === 'report') {
      const ctx = window.contexteActuel || (typeof contexteActuel !== 'undefined' ? contexteActuel : null);
      const c = ctx?.type === 'chat' ? mesChats[ctx.index] : mesChats[discussionActive];
      if (typeof fermerMenuContextuel === 'function') fermerMenuContextuel();
      ouvrirSaisieIvoire('Signaler cette discussion', 'Explique brièvement le motif du signalement.', 'Ex. spam, arnaque, abus…', '', 'Envoyer', (val) => {
        const motif = String(val || '').trim();
        if (!motif) { showSaisieErrIvoire('Entre un motif.'); return false; }
        if (c?.id && window.ivoireDataSync?.submitReport) {
          window.ivoireDataSync.submitReport(uidCompteActif(), c.id, c.uid || null, motif)
            .then(() => afficherToastIvoire('Signalement envoyé à la modération.', 'success'))
            .catch(() => afficherToastIvoire('Impossible d’envoyer le signalement.', 'error'));
        }
      });
      return;
    }
    if (typeof origExecCtx === 'function') return origExecCtx.apply(this, arguments);
  };
})();

// ===== QR CODE & LIENS D'INVITATION CONNECTES A SUPABASE =====
(function raccorderQRCodeEtInvitationsCloud() {
  const origTraitement = window.traiterCodeInvitationRecu;
  window.traiterCodeInvitationRecu = async function (raw) {
    const rawTrim = String(raw || '').trim();
    const isEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(rawTrim);
    const searchKey = isEmail ? rawTrim.toLowerCase() : (typeof extraireCodeInvitation === 'function' ? extraireCodeInvitation(rawTrim) : rawTrim.toUpperCase());
    if (!searchKey) {
      afficherToastDjeli('Code, e-mail ou lien d’invitation invalide.');
      return;
    }
    const myUid = typeof uidCompteActif === 'function' ? uidCompteActif() : '';
    const localMatch = isEmail
      ? (utilisateurs || []).find(u => String(u.email || '').trim().toLowerCase() === searchKey)
      : (typeof trouverCompteParCodeInvitation === 'function' ? trouverCompteParCodeInvitation(searchKey) : null);
    if (localMatch && localMatch.uid && localMatch.uid !== myUid) {
      if (typeof fermerScannerQR === 'function') fermerScannerQR();
      if (typeof fermerInvitationAmis === 'function') fermerInvitationAmis();
      await window.ouvrirDiscussionParNom(localMatch.nom || 'Utilisateur', true, localMatch);
      return;
    }
    if (window.ivoireDataSync?.enabled) {
      try {
        const found = await window.ivoireDataSync.searchProfiles(searchKey, 10);
        const list = Array.isArray(found) ? found : [];
        const target = isEmail
          ? list.find(p => String(p.email || '').trim().toLowerCase() === searchKey)
          : (list.find(p => p.uid !== myUid && (String(p.codeInvitation || p.inviteCode || '').toUpperCase() === searchKey || String(p.pseudo || '').toUpperCase() === searchKey)) || list.find(p => p.uid !== myUid));
        if (!target) {
          afficherToastDjeli(isEmail ? ('Aucun compte DjeliBox trouvé pour ' + searchKey + '.') : ('Aucun compte DjeliBox trouvé pour le code ' + searchKey + '.'));
          return;
        }
        if (target.uid === myUid) {
          afficherToastDjeli('C’est ton propre compte DjeliBox.');
          return;
        }
        const invCode = target.codeInvitation || target.inviteCode || (isEmail ? '' : searchKey);
        const mapped = {
          uid: target.uid, uidLocal: target.uid, nom: target.displayName || 'Utilisateur',
          pseudo: target.pseudo || '', email: target.email || '', photoURL: target.photoURL || '', bio: target.bio || '',
          inviteCode: invCode, codeInvitation: invCode
        };
        if (!utilisateurs.some(u => u.uid === mapped.uid)) utilisateurs.push(mapped);
        await window.ivoireDataSync.addContact(myUid, mapped.uid).catch(() => {});
        if (myUid && window.ivoireDataSync?.claimReferralBonus) {
          const bonusOk = await window.ivoireDataSync.claimReferralBonus(mapped.uid);
          if (bonusOk) {
            if (typeof window.ivoireDataSync.createNotification === 'function') {
              window.ivoireDataSync.createNotification(mapped.uid, 'referral', '🎁 Bonus parrainage', 'Tu as reçu +100 Djélis grâce à ton invitation !').catch(() => {});
            }
            afficherToastDjeli('🎁 Bienvenue ! +100 Djélis ajoutées à ton portefeuille et à celui de ton parrain.');
          }
        }
        if (typeof fermerScannerQR === 'function') fermerScannerQR();
        if (typeof fermerInvitationAmis === 'function') fermerInvitationAmis();
        await window.ouvrirDiscussionParNom(mapped.nom, true, mapped);
        return;
      } catch (e) {
        afficherToastDjeli('Impossible de vérifier ce code : ' + (e?.message || 'erreur réseau'));
        return;
      }
    }
    if (typeof origTraitement === 'function') return origTraitement.apply(this, arguments);
  };

  // Enregistrer le code d'invitation personnel dans Supabase et traiter ?invite= au demarrage
  document.addEventListener('ivoirechat-sync-ready', () => {
    setTimeout(async () => {
      const uid = typeof uidCompteActif === 'function' ? uidCompteActif() : '';
      if (!uid || !window.ivoireDataSync?.saveProfile) return;
      if (!window.__ivoireStoriesCleaned && window.ivoireDataSync?.cleanupExpiredStories) {
        window.__ivoireStoriesCleaned = true;
        window.ivoireDataSync.cleanupExpiredStories(uid).catch(() => {});
      }
      if (typeof codeInvitationPersonnel === 'function') {
        window.ivoireDataSync.saveProfile(uid, {
          displayName: (typeof monNom !== 'undefined' && monNom) ? monNom : 'Utilisateur',
          inviteCode: codeInvitationPersonnel()
        }).catch(() => {});
      }
      try {
        const params = new URLSearchParams(window.location.search);
        const pendingCode = params.get('invite') || params.get('code');
        if (pendingCode && !window.__ivoireInviteHandled) {
          window.__ivoireInviteHandled = true;
          await window.traiterCodeInvitationRecu(pendingCode);
          params.delete('invite'); params.delete('code');
          const cleanUrl = window.location.pathname + (params.toString() ? '?' + params.toString() : '') + window.location.hash;
          window.history.replaceState({}, '', cleanUrl);
        }
        const pendingBoutique = params.get('boutique');
        if (pendingBoutique && !window.__ivoireBoutiqueHandled && typeof window.ouvrirBoutiquePro === 'function') {
          window.__ivoireBoutiqueHandled = true;
          setTimeout(() => window.ouvrirBoutiquePro(pendingBoutique), 450);
          params.delete('boutique');
          const cleanUrl2 = window.location.pathname + (params.toString() ? '?' + params.toString() : '') + window.location.hash;
          window.history.replaceState({}, '', cleanUrl2);
        }
        const pendingCanal = params.get('canal');
        if (pendingCanal && !window.__ivoireCanalHandled && typeof window.ouvrirDetailCanal === 'function') {
          window.__ivoireCanalHandled = true;
          setTimeout(async () => {
            if (typeof basculerOngletChats === 'function') basculerOngletChats('vip');
            if (typeof chargerCanauxPublicsEtVip === 'function') await chargerCanauxPublicsEtVip();
            window.ouvrirDetailCanal(pendingCanal);
          }, 500);
          params.delete('canal');
          const cleanUrl3 = window.location.pathname + (params.toString() ? '?' + params.toString() : '') + window.location.hash;
          window.history.replaceState({}, '', cleanUrl3);
        }
      } catch (_) {}
    }, 1800);
  });
})();

// ===== ACCES CONTACTS TELEPHONE CONNECTE A SUPABASE =====
(function raccorderContactsTelephoneCloud() {
  async function trouverCompteCloudPourContactTel(c) {
    if (!c) return null;
    const tel = (c.tel || [])[0] || '';
    const email = (c.email || [])[0] || '';
    let local = tel && typeof trouverCompteParTelephone === 'function' ? trouverCompteParTelephone(tel) : null;
    if (!local && email) {
      local = (utilisateurs || []).find(u => String(u.email || '').toLowerCase() === String(email).toLowerCase()) || null;
    }
    if (local?.uid) return local;
    if (!window.ivoireDataSync?.enabled) return null;
    const myUid = typeof uidCompteActif === 'function' ? uidCompteActif() : '';
    const queries = [email, tel].map(x => String(x || '').trim()).filter(Boolean);
    for (const q of queries) {
      try {
        const found = await window.ivoireDataSync.searchProfiles(q, 5);
        const match = (found || []).find(p => p.uid !== myUid);
        if (match) {
          const mapped = {
            uid: match.uid, uidLocal: match.uid, nom: match.displayName || c.name || 'Utilisateur',
            email: match.email || '', pseudo: match.pseudo || '', photoURL: match.photoURL || '',
            bio: match.bio || '', tel: match.phone || tel, inviteCode: match.inviteCode || ''
          };
          if (!utilisateurs.some(u => u.uid === mapped.uid)) utilisateurs.push(mapped);
          return mapped;
        }
      } catch (_) {}
    }
    return null;
  }

  const origDemander = window.demanderContacts;
  window.demanderContacts = async function () {
    const statut = document.getElementById('statutContacts');
    if (!window.isSecureContext) {
      if (statut) statut.textContent = 'Pour protéger tes données, l’accès aux contacts demande HTTPS.';
      return;
    }
    if (!navigator.contacts?.select) {
      if (statut) statut.textContent = 'Ce navigateur ne propose pas l’accès au répertoire (disponible sur Chrome Android). Utilise Ajouter ou Inviter.';
      return;
    }
    try {
      chargerContactsTelephoneCompte();
      const props = ['name', 'tel', 'email'];
      let result;
      try { result = await navigator.contacts.select(props, { multiple: true }); }
      catch (_) { result = await navigator.contacts.select(['name', 'tel'], { multiple: true }); }
      fusionnerContactsTelephone((result || []).map(c => ({
        name: (c.name || [])[0] || 'Contact',
        tel: c.tel || [],
        email: c.email || []
      })));
      if (statut) statut.textContent = 'Vérification des comptes DjeliBox en cours…';
      for (const ct of contactsTelephone.slice(0, 25)) {
        await trouverCompteCloudPourContactTel(ct);
      }
      sauvegarderContactsTelephone();
      if (typeof afficherContacts === 'function') afficherContacts();
      if (statut) statut.textContent = contactsTelephone.length + ' contact(s) importé(s) et vérifié(s) sur DjeliBox.';
    } catch (_) {
      if (typeof origDemander === 'function') return origDemander.apply(this, arguments);
    }
  };

  window.agirContactTelephone = async function (i) {
    const c = (contactsTelephone || [])[i];
    if (!c) return;
    const compte = await trouverCompteCloudPourContactTel(c);
    if (compte) {
      const idx = utilisateurs.indexOf(compte);
      if (idx >= 0 && typeof ouvrirDiscussionDepuisContact === 'function') {
        await ouvrirDiscussionDepuisContact(idx);
        return;
      }
    }
    if (typeof ouvrirInvitationAmis === 'function') ouvrirInvitationAmis();
  };
})();

// ===== SYNCHRO FINALE : GROUPES, PHOTO PROFIL, NOTIFS & PREFS CHATS =====
(function finaliserToutesCommandesCloud() {
  // 1. Quitter / renommer un groupe en ligne
  window.gererGroupe = async function (i) {
    const g = (window.mesGroupes || [])[i];
    if (!g) return;
    const uid = typeof uidCompteActif === 'function' ? uidCompteActif() : '';
    ouvrirSaisieIvoire(
      'Gérer le groupe',
      'Modifie le nom du groupe ou choisis de le quitter.',
      'Nouveau nom du groupe',
      g.nom || '',
      'Renommer',
      async (val) => {
        const nouveauNom = String(val || '').trim();
        if (!nouveauNom) { showSaisieErrIvoire('Entre un nom de groupe valide.'); return false; }
        if (g.id && window.ivoireDataSync?.renameGroup) {
          await window.ivoireDataSync.renameGroup(g.id, nouveauNom).catch(() => {});
        }
        g.nom = nouveauNom;
        const chat = (mesChats || []).find(c => c.id === g.id);
        if (chat) chat.nom = nouveauNom;
        if (typeof afficherGroupes === 'function') afficherGroupes();
        if (typeof afficherChats === 'function') afficherChats();
        afficherToastIvoire('Groupe renommé.', 'success');
      },
      {
        label: 'Quitter le groupe',
        onClick: () => {
          ouvrirConfirmationIvoire('Quitter le groupe', 'Veux-tu vraiment quitter « ' + g.nom + ' » ?', 'Quitter', async () => {
            if (g.id && uid && window.ivoireDataSync?.leaveGroup) {
              await window.ivoireDataSync.leaveGroup(g.id, uid).catch(() => {});
            }
            mesGroupes.splice(i, 1);
            mesChats = (mesChats || []).filter(c => c.id !== g.id);
            if (typeof afficherGroupes === 'function') afficherGroupes();
            if (typeof afficherChats === 'function') afficherChats();
            afficherToastIvoire('Tu as quitté le groupe.', 'info');
          });
        }
      }
    );
    if (typeof afficherChats === 'function') afficherChats();
  };

  // 2. Supprimer la photo de profil aussi sur Supabase
  const origSupprPhoto = window.supprimerPhotoProfil;
  window.supprimerPhotoProfil = function () {
    if (typeof origSupprPhoto === 'function') origSupprPhoto.apply(this, arguments);
    const uid = typeof uidCompteActif === 'function' ? uidCompteActif() : '';
    if (uid && window.ivoireDataSync?.saveProfile) {
      window.ivoireDataSync.saveProfile(uid, { displayName: monNom || 'Utilisateur', photoURL: '' }).catch(() => {});
    }
  };

  // 3. Notifications en ligne (lecture, marquer comme lues, supprimer)
  const origToutMarquer = window.toutMarquerNotificationsLues;
  window.toutMarquerNotificationsLues = function () {
    return typeof origToutMarquer === 'function' ? origToutMarquer.apply(this, arguments) : undefined;
  };
  const origSupprNotifs = window.supprimerToutesNotifications;
  window.supprimerToutesNotifications = function () {
    if (typeof origSupprNotifs === 'function') origSupprNotifs.apply(this, arguments);
    const uid = typeof uidCompteActif === 'function' ? uidCompteActif() : '';
    if (uid && window.ivoireDataSync?.deleteNotifications) {
      window.ivoireDataSync.deleteNotifications(uid).catch(() => {});
    }
  };

  // 4. Sauvegarde des preferences de discussions (epingle, archive, silence, bloque) dans Supabase privacy_settings
  let chatPrefsTimer = null;
  const origSauverChats = window.sauvegarderChats;
  window.sauvegarderChats = function () {
    const res = typeof origSauverChats === 'function' ? origSauverChats.apply(this, arguments) : true;
    const uid = typeof uidCompteActif === 'function' ? uidCompteActif() : '';
    if (uid && window.ivoireDataSync?.updatePrivacySettings && typeof lirePreferences === 'function') {
      clearTimeout(chatPrefsTimer);
      chatPrefsTimer = setTimeout(() => {
        const chatPrefs = {};
        (mesChats || []).forEach(c => {
          if (!c?.id) return;
          if (c.epingle || c.archive || c.silence || c.bloque) {
            chatPrefs[c.id] = { epingle: !!c.epingle, archive: !!c.archive, silence: !!c.silence, bloque: !!c.bloque };
          }
        });
        const prefs = Object.assign({}, lirePreferences(), { chat_prefs: chatPrefs });
        window.ivoireDataSync.updatePrivacySettings(uid, prefs).catch(() => {});
      }, 600);
    }
    return res;
  };

  // Charger notifications & chat_prefs au demarrage
  document.addEventListener('ivoirechat-sync-ready', () => {
    setTimeout(async () => {
      const uid = typeof uidCompteActif === 'function' ? uidCompteActif() : '';
      if (!uid || !window.ivoireDataSync?.enabled) return;
      try {
        const remoteNotifs = await window.ivoireDataSync.listNotifications(uid);
        const localOnlyNotifs = (notificationsLocales || []).filter(n => !String(n.id || '').startsWith('cloud-') && !['message','groupe','appel'].includes(String(n.type||'')) && !/^(missed-log-|missed-sig-)/.test(String(n.id||'')));
        const cloudNotifs = remoteNotifs.filter(n => n.type !== 'message' && !(n.type === 'groupe' && !n.chat_id)).map(n => ({
          id: 'cloud-' + n.id, type: n.type || 'info', titre: n.title || '', texte: n.body || '', chatId: n.chat_id || '',
          date: new Date(n.created_at).getTime(), lue: !!n.read
        }));
        notificationsLocales = [...cloudNotifs, ...localOnlyNotifs].sort((a,b)=>(b.date||0)-(a.date||0)).slice(0,100);
        sauverNotifications();
        if (typeof mettreCompteurNotifications === 'function') mettreCompteurNotifications();
        const profs = await window.ivoireDataSync.getPublicProfiles([uid]);
        const remotePrefs = profs?.[0]?.privacySettings?.chat_prefs;
        if (remotePrefs && typeof remotePrefs === 'object') {
          (mesChats || []).forEach(c => {
            if (c?.id && remotePrefs[c.id]) Object.assign(c, remotePrefs[c.id]);
          });
          if (typeof afficherChats === 'function') afficherChats();
        }
      } catch (_) {}
    }, 2000);
  });
})();


// ===== TRADUCTION COMPLETE FR / EN / ES (FRANCAIS PAR DEFAUT) =====
(function initIvoireI18n(){
  const DICT = {
    // Splash & Auth
    "Rapproche les cœurs au-delà des frontières": { en: "Bringing hearts closer across borders", es: "Acercando corazones más allá de las fronteras" },
    "Bienvenue sur DjeliBox": { en: "Welcome to DjeliBox", es: "Bienvenido a DjeliBox" },
    "Se Connecter": { en: "Log in", es: "Iniciar sesión" },
    "S'inscrire": { en: "Sign up", es: "Registrarse" },
    "Par E-mail": { en: "By Email", es: "Por correo" },
    "Par SMS": { en: "By SMS", es: "Por SMS" },
    "Bientôt": { en: "Soon", es: "Pronto" },
    "Connecte-toi avec ton e-mail et ton mot de passe.": { en: "Sign in with your email and password.", es: "Inicia sesión con tu correo y contraseña." },
    "Crée ton compte avec ton e-mail et un mot de passe.": { en: "Create your account with your email and a password.", es: "Crea tu cuenta con tu correo y una contraseña." },
    "Connexion par SMS bientôt disponible": { en: "SMS login coming soon", es: "Inicio por SMS disponible pronto" },
    "Utilise ton adresse e-mail pour te connecter ou créer ton compte dès maintenant.": { en: "Use your email address to sign in or create your account right now.", es: "Usa tu correo electrónico para iniciar sesión o crear tu cuenta ahora." },
    "Mot de passe oublié ?": { en: "Forgot password?", es: "¿Olvidaste tu contraseña?" },
    "ou": { en: "or", es: "o" },
    "Continuer avec Google": { en: "Continue with Google", es: "Continuar con Google" },
    "S'inscrire avec Google": { en: "Sign up with Google", es: "Registrarse con Google" },
    "Pas encore de compte ?": { en: "Don't have an account?", es: "¿No tienes cuenta?" },
    "Inscris-toi": { en: "Sign up", es: "Regístrate" },
    "Déjà un compte ?": { en: "Already have an account?", es: "¿Ya tienes cuenta?" },
    "Connecte-toi": { en: "Log in", es: "Inicia sesión" },
    "Annuler": { en: "Cancel", es: "Cancelar" },
    "Envoyer le lien": { en: "Send link", es: "Enviar enlace" },
    "Choisis comment recevoir le lien de réinitialisation :": { en: "Choose how to receive the reset link:", es: "Elige cómo recibir el enlace de recuperación:" },

    // Navigation & Top Bar
    "Chats": { en: "Chats", es: "Chats" },
    "Contacts": { en: "Contacts", es: "Contactos" },
    "Appels": { en: "Calls", es: "Llamadas" },
    "Profil": { en: "Profile", es: "Perfil" },

    // Chats, Stories, Groups
    "Ma story": { en: "My story", es: "Mi historia" },
    "Aucune discussion pour le moment": { en: "No conversations yet", es: "No hay conversaciones aún" },
    "Tes conversations apparaîtront ici.": { en: "Your conversations will appear here.", es: "Tus conversaciones aparecerán aquí." },
    "Groupes": { en: "Groups", es: "Grupos" },
    "Créer un groupe": { en: "Create a group", es: "Crear un grupo" },
    "Aucun groupe pour le moment": { en: "No groups yet", es: "No hay grupos aún" },
    "Crée un groupe, pas de limite de membres": { en: "Create a group, no member limit", es: "Crea un grupo, sin límite de miembros" },
    "Nouvelle discussion": { en: "New chat", es: "Nuevo chat" },
    "Nouveau groupe": { en: "New group", es: "Nuevo grupo" },
    "Mes notes": { en: "My notes", es: "Mis notas" },
    "Mon espace personnel": { en: "My personal space", es: "Mi espacio personal" },
    "Discussions archivées": { en: "Archived chats", es: "Chats archivados" },
    "Messages favoris": { en: "Starred messages", es: "Mensajes destacados" },
    "Messages non lus": { en: "Unread messages", es: "Mensajes no leídos" },
    "Tout marquer comme lu": { en: "Mark all as read", es: "Marcar todo como leído" },

    // Contacts
    "Autoriser l'accès aux contacts": { en: "Allow access to contacts", es: "Permitir acceso a contactos" },
    "Sur DjeliBox": { en: "On DjeliBox", es: "En DjeliBox" },
    "Contacts du téléphone": { en: "Phone contacts", es: "Contactos del teléfono" },
    "Ajouter un contact": { en: "Add contact", es: "Añadir contacto" },
    "Inviter un ami": { en: "Invite a friend", es: "Invitar a un amigo" },
    "Scanner un QR code": { en: "Scan QR code", es: "Escanear código QR" },
    "Actualiser les contacts": { en: "Refresh contacts", es: "Actualizar contactos" },
    "Mon QR code": { en: "My QR code", es: "Mi código QR" },
    "Contacts bloqués": { en: "Blocked contacts", es: "Contactos bloqueados" },
    "Envoyer un message": { en: "Send message", es: "Enviar mensaje" },
    "Appeler": { en: "Call", es: "Llamar" },
    "Vidéo": { en: "Video", es: "Video" },

    // Appels
    "Historique des appels": { en: "Call history", es: "Historial de llamadas" },
    "Actualiser": { en: "Refresh", es: "Actualizar" },
    "Aucun appel enregistré pour le moment.": { en: "No calls recorded yet.", es: "No hay llamadas registradas aún." },
    "Appels manqués": { en: "Missed calls", es: "Llamadas perdidas" },
    "Confidentialité des appels": { en: "Call privacy", es: "Privacidad de llamadas" },
    "Effacer l’historique": { en: "Clear history", es: "Borrar historial" },
    "Passer un appel": { en: "Make a call", es: "Hacer una llamada" },

    // Profil & Réglages
    "Modifier": { en: "Edit", es: "Editar" },
    "En ligne": { en: "Online", es: "En línea" },
    "Occupé": { en: "Busy", es: "Ocupado" },
    "Absent": { en: "Away", es: "Ausente" },
    "Hors ligne": { en: "Offline", es: "Desconectado" },
    "Date de naissance": { en: "Date of birth", es: "Fecha de nacimiento" },
    "Téléphone": { en: "Phone", es: "Teléfono" },
    "Mon QR Code": { en: "My QR Code", es: "Mi código QR" },
    "Partager mon profil": { en: "Share my profile", es: "Compartir mi perfil" },
    "Compte": { en: "Account", es: "Cuenta" },
    "Confidentialité": { en: "Privacy", es: "Privacidad" },
    "Visibilité du profil, numéro et statut": { en: "Profile, phone and status visibility", es: "Visibilidad de perfil, número y estado" },
    "Sécurité du compte": { en: "Account security", es: "Seguridad de la cuenta" },
    "Mot de passe et vérifications": { en: "Password and verifications", es: "Contraseña y verificaciones" },
    "Appareils connectés": { en: "Linked devices", es: "Dispositivos vinculados" },
    "Sessions actives sur tes appareils": { en: "Active sessions on your devices", es: "Sesiones activas en tus dispositivos" },
    "Comptes bloqués": { en: "Blocked accounts", es: "Cuentas bloqueadas" },
    "Consulter et débloquer des contacts": { en: "View and unblock contacts", es: "Ver y desbloquear contactos" },
    "Préférences": { en: "Preferences", es: "Preferencias" },
    "Se déconnecter": { en: "Log out", es: "Cerrar sesión" },
    "Enregistrer": { en: "Save", es: "Guardar" },

    // Discussion & Djélis jointes
    "Aucun message pour le moment": { en: "No messages yet", es: "No hay mensajes aún" },
    "Dis bonjour": { en: "Say hello", es: "Di hola" },
    "En train d'écrire...": { en: "Typing...", es: "Escribiendo..." },
    "Appareil Photo": { en: "Camera", es: "Cámara" },
    "Galerie": { en: "Gallery", es: "Galería" },
    "Document": { en: "Document", es: "Documento" },
    "Fichier audio": { en: "Audio file", es: "Archivo de audio" },
    "Localisation": { en: "Location", es: "Ubicación" },
    "Partager un contact": { en: "Share contact", es: "Compartir contacto" },
    "Enregistrer un audio": { en: "Record audio", es: "Grabar audio" }
  };

  const PLACEHOLDERS = {
    "Nom complet": { en: "Full name", es: "Nombre completo" },
    "E-mail : vous@gmail.com": { en: "Email: you@gmail.com", es: "Correo: tu@gmail.com" },
    "Mot de passe (min. 6 caractères)": { en: "Password (min. 6 characters)", es: "Contraseña (mín. 6 caracteres)" },
    "Confirmer le mot de passe": { en: "Confirm password", es: "Confirmar contraseña" },
    "Rechercher dans Chats": { en: "Search in Chats", es: "Buscar en Chats" },
    "Rechercher par nom, e-mail ou numéro": { en: "Search by name, email or number", es: "Buscar por nombre, correo o número" },
    "Rechercher dans Appels": { en: "Search in Calls", es: "Buscar en Llamadas" },
    "Rechercher un contact...": { en: "Search a contact...", es: "Buscar un contacto..." },
    "Écrire...": { en: "Write a message...", es: "Escribe un mensaje..." },
    "Ton e-mail inscrit": { en: "Your registered email", es: "Tu correo registrado" }
  };

  function norm(s){ return String(s || "").replace(/\s+/g, " ").trim(); }

  function traduireNoeudsTexte(lang){
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT, null);
    let node;
    while ((node = walker.nextNode())) {
      const parent = node.parentElement;
      if (!parent || parent.closest("script,style,svg") || parent.classList.contains("material-icons")) continue;
      if (!node._frOrig) {
        const t = norm(node.nodeValue);
        if (DICT[t]) node._frOrig = node.nodeValue;
      }
      if (node._frOrig) {
        const key = norm(node._frOrig);
        if (lang === "fr") {
          node.nodeValue = node._frOrig;
        } else if (DICT[key]?.[lang]) {
          node.nodeValue = node._frOrig.replace(key, DICT[key][lang]);
        }
      }
    }
    document.querySelectorAll("input[placeholder], textarea[placeholder]").forEach(el => {
      if (!el.dataset.frPlaceholder) el.dataset.frPlaceholder = el.getAttribute("placeholder") || "";
      const key = norm(el.dataset.frPlaceholder);
      if (lang === "fr") el.setAttribute("placeholder", el.dataset.frPlaceholder);
      else if (PLACEHOLDERS[key]?.[lang]) el.setAttribute("placeholder", PLACEHOLDERS[key][lang]);
    });
  }

  const origChanger = window.changerLangue;
  window.changerLangue = function(l){
    langue = ["fr", "en", "es"].includes(l) ? l : "fr";
    localStorage.setItem("ivoirechat-lang", langue);
    document.documentElement.lang = langue;
    document.querySelectorAll(".lang-btn").forEach(b => {
      b.classList.toggle("actif", b.textContent.trim() === { fr: "Français", en: "English", es: "Español" }[langue]);
    });
    window.appliquerLangue();
  };

  window.appliquerLangue = function(){
    const l = ["fr", "en", "es"].includes(langue) ? langue : "fr";
    document.documentElement.lang = l;
    document.querySelectorAll(".lang-btn").forEach(b => {
      b.classList.toggle("actif", b.textContent.trim() === { fr: "Français", en: "English", es: "Español" }[l]);
    });
    traduireNoeudsTexte(l);
  };

  const origBasculerAuth = window.basculerAuth;
  window.basculerAuth = function(mode){
    if (typeof origBasculerAuth === "function") origBasculerAuth(mode);
    const tb = document.getElementById("texteBas");
    if (tb && langue !== "fr") {
      if (mode === "connexion") {
        tb.innerHTML = langue === "en"
          ? "Don't have an account? <b onclick=\"basculerAuth('inscription')\">Sign up</b>"
          : "¿No tienes cuenta? <b onclick=\"basculerAuth('inscription')\">Regístrate</b>";
      } else {
        tb.innerHTML = langue === "en"
          ? "Already have an account? <b onclick=\"basculerAuth('connexion')\">Log in</b>"
          : "¿Ya tienes cuenta? <b onclick=\"basculerAuth('connexion')\">Inicia sesión</b>";
      }
    }
    window.appliquerLangue();
  };

  const origBasculerMethode = window.basculerMethode;
  window.basculerMethode = function(m){
    if (typeof origBasculerMethode === "function") origBasculerMethode(m);
    window.appliquerLangue();
  };

  window.changerLangue(localStorage.getItem("ivoirechat-lang") || "fr");
})();


// ===== SERVICE WORKER & NOTIFICATIONS WEB PUSH (NAVIGATEUR FERMÉ) =====
function urlBase64EnUint8Array(base64String){
 const padding='='.repeat((4-base64String.length%4)%4);
 const base64=(base64String+padding).replace(/-/g,'+').replace(/_/g,'/');
 const rawData=atob(base64);
 const outputArray=new Uint8Array(rawData.length);
 for(let i=0;i<rawData.length;++i)outputArray[i]=rawData.charCodeAt(i);
 return outputArray;
}
let _ivoireSwRegPromise=null;
function obtenirServiceWorker(){
 if(!('serviceWorker' in navigator))return Promise.resolve(null);
 if(!_ivoireSwRegPromise){
  _ivoireSwRegPromise=navigator.serviceWorker.register('./sw.js').catch(e=>{console.warn('SW non enregistré',e);return null;});
 }
 return _ivoireSwRegPromise;
}
async function actualiserStatutPush(){
 const txt=document.getElementById('statutPushTxt');
 const btn=document.getElementById('btnActiverPush');
 if(!('serviceWorker' in navigator)||!('PushManager' in window)||!('Notification' in window)){
  if(txt)txt.textContent='Non pris en charge par ce navigateur.';
  if(btn){btn.disabled=true;btn.textContent='Indisponible';}
  return;
 }
 if(Notification.permission==='denied'){
  if(txt)txt.textContent='Bloqué dans les paramètres du navigateur.';
  if(btn)btn.textContent='Bloqué';
  return;
 }
 try{
  const reg=await obtenirServiceWorker();
  const sub=reg?await reg.pushManager.getSubscription():null;
  if(sub){
   if(txt)txt.textContent='Activé : tu recevras les alertes même navigateur fermé.';
   if(btn)btn.textContent='Désactiver';
  }else{
   if(txt)txt.textContent='Reçois tes messages et appels même quand le navigateur est fermé.';
   if(btn)btn.textContent='Activer';
  }
 }catch(_){}
}
async function synchroniserAbonnementPush(demanderPermission=false){
 if(!('serviceWorker' in navigator)||!('PushManager' in window)||!('Notification' in window))return false;
 const vapid=String(window.IVOIRECHAT_CONFIG?.VAPID_PUBLIC_KEY||'').trim();
 if(!vapid)return false;
 if(demanderPermission&&Notification.permission==='default'){
  const perm=await Notification.requestPermission();
  if(perm!=='granted')return false;
 }
 if(Notification.permission!=='granted')return false;
 const reg=await obtenirServiceWorker();
 if(!reg)return false;
 let sub=await reg.pushManager.getSubscription();
 if(!sub){
  sub=await reg.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:urlBase64EnUint8Array(vapid)});
 }
 const uid=window.ivoireSupabase?.auth?.currentUser?.uid||uidCompteActif();
 if(sub&&uid&&window.ivoireDataSync?.savePushSubscription){
  try{await window.ivoireDataSync.savePushSubscription(uid,sub);}catch(e){console.warn('Sauvegarde abonnement push impossible',e);}
 }
 return !!sub;
}
async function basculerNotificationsPush(){
 try{
  const reg=await obtenirServiceWorker();
  if(!reg){afficherToastDjeli('Service Worker indisponible sur ce navigateur.');return;}
  const sub=await reg.pushManager.getSubscription();
  if(sub){
   const endpoint=sub.endpoint;
   await sub.unsubscribe();
   const uid=window.ivoireSupabase?.auth?.currentUser?.uid||uidCompteActif();
   if(uid&&window.ivoireDataSync?.removePushSubscription)await window.ivoireDataSync.removePushSubscription(uid,endpoint);
   await actualiserStatutPush();
   return;
  }
  const ok=await synchroniserAbonnementPush(true);
  await actualiserStatutPush();
  if(!ok)afficherToastDjeli('Autorise les notifications dans ton navigateur pour recevoir les alertes quand il est fermé.');
 }catch(e){
  afficherToastDjeli('Activation Push impossible : '+(e?.message||'vérifie la configuration Supabase.'));
 }
}
if('serviceWorker' in navigator){
 obtenirServiceWorker().then(()=>{if(Notification?.permission==='granted')synchroniserAbonnementPush(false);});
}


// ===== CONDITIONS D'UTILISATION & POLITIQUE DE CONFIDENTIALITE =====
function ouvrirMentionsLegales(onglet='cgu'){
 document.getElementById('ivoireLegalModal')?.remove();
 const modal=document.createElement('div');modal.id='ivoireLegalModal';modal.className='fond-menu-contextuel ivoire-media-modal';
 const carte=document.createElement('section');carte.className='carte-menu-contextuel ivoire-media-carte';
 const head=document.createElement('div');head.className='entete-menu-contextuel';
 const title=document.createElement('b');title.textContent='Règles & Confidentialité';
 const close=document.createElement('button');close.type='button';close.textContent='×';close.onclick=()=>modal.remove();
 head.append(title,close);
 const tabs=document.createElement('div');tabs.className='ivoire-media-tabs';
 const body=document.createElement('div');body.className='ivoire-legal-body';
 let actif=onglet==='confidentialite'?'confidentialite':'cgu';
 const render=()=>{
  tabs.querySelectorAll('button').forEach(b=>b.classList.toggle('actif',b.dataset.tab===actif));
  if(actif==='cgu'){
   body.innerHTML=`
    <h5>Conditions d’utilisation d’DjeliBox</h5>
    <p>En créant un compte ou en utilisant DjeliBox, tu t’engages à respecter les règles suivantes :</p>
    <ul>
     <li><b>Usage respectueux :</b> il est interdit d’utiliser l’application pour du harcèlement, des menaces, des arnaques, du spam, de l’usurpation d’identité ou le partage de contenus illégaux.</li>
     <li><b>Responsabilité des contenus :</b> chaque utilisateur est seul responsable des messages, notes vocales, photos, vidéos, documents et stories qu’il publie ou partage.</li>
     <li><b>Modération &amp; suspension :</b> l’éditeur d’DjeliBox se réserve le droit de suspendre ou supprimer tout compte en cas d’abus, de fraude ou de signalements répétés, sans préavis si nécessaire.</li>
     <li><b>Disponibilité du service :</b> DjeliBox est fourni « en l’état ». L’éditeur ne peut être tenu responsable des interruptions réseau, pannes d’hébergement ou pertes de données liées à l’appareil de l’utilisateur.</li>
     <li><b>Âge minimum :</b> l’utilisation de la plateforme est réservée aux personnes âgées d’au moins 15 ans (ou selon l’autorisation parentale légale).</li>
    </ul>`;
  }else{
   body.innerHTML=`
    <h5>Politique de confidentialité</h5>
    <p>DjeliBox collecte uniquement les informations nécessaires au bon fonctionnement de la messagerie :</p>
    <ul>
     <li><b>Données de compte :</b> nom affiché, pseudo, e-mail, téléphone (facultatif), photo de profil et préférences de confidentialité.</li>
     <li><b>Échanges &amp; médias :</b> messages, vocaux, photos, vidéos, documents, stories et journaux d’appels stockés sur l’infrastructure sécurisée Supabase (avec règles d’accès RLS).</li>
     <li><b>Notifications &amp; localisation :</b> l’abonnement Web Push et le partage de position sont activés uniquement avec ton autorisation explicite et peuvent être coupés à tout moment.</li>
     <li><b>Tes droits :</b> tu peux modifier tes informations, bloquer des contacts ou demander la suppression de tes données depuis les réglages de ton compte.</li>
    </ul>`;
  }
 };
 [['cgu','Conditions d’utilisation'],['confidentialite','Confidentialité']].forEach(([k,lbl])=>{
  const b=document.createElement('button');b.type='button';b.dataset.tab=k;b.textContent=lbl;
  b.onclick=()=>{actif=k;render();};
  tabs.appendChild(b);
 });
 carte.append(head,tabs,body);
 render();
 modal.appendChild(carte);
 modal.addEventListener('click',e=>{if(e.target===modal)modal.remove();});
 document.body.appendChild(modal);
}
window.ouvrirMentionsLegales=ouvrirMentionsLegales;


// ===== ETAPE A : COMPTE PRO, BOUTIQUE, PANIER & COMMANDES =====
let ongletChatsActif = 'chats';

const DEVISES_BOUTIQUE_PRO = {
  XOF: { sym: 'FCFA', apres: true },
  XAF: { sym: 'FCFA', apres: true },
  EUR: { sym: '€', apres: true },
  USD: { sym: '$', apres: false },
  GBP: { sym: '£', apres: false },
  CAD: { sym: '$ CA', apres: true },
  CHF: { sym: 'CHF', apres: true },
  GNF: { sym: 'GNF ', apres: false },
  GHS: { sym: 'GH₵', apres: false },
  NGN: { sym: '₦', apres: false },
  MAD: { sym: 'DH', apres: true },
  CDF: { sym: 'FC', apres: true },
  HTG: { sym: 'HTG', apres: true }
};

function photoBoutiqueSeule(u) {
  return String(u?.proShopAvatar || '').trim();
}
function avatarBoutiqueHTML(u, nom, cls = 'avatar-boutique-liste') {
  const logo = photoBoutiqueSeule(u);
  const label = nom || nomBoutiqueAffiche(u) || 'Boutique';
  if (logo) {
    return `<img class="avatar ${cls}" src="${echapperHTML(logo)}" alt="${echapperHTML(label)}"/>`;
  }
  return `<div class="avatar ${cls}" style="background:${couleurPour(label)}">${echapperHTML(label.charAt(0).toUpperCase())}</div>`;
}
function nomBoutiqueAffiche(u) {
  return String(u?.proShopName || u?.nom || u?.displayName || 'Boutique Pro').trim();
}

function libelleDevisePro(code) {
  return (DEVISES_BOUTIQUE_PRO[String(code || 'XOF').toUpperCase()] || DEVISES_BOUTIQUE_PRO.XOF).sym;
}

function formaterPrixDevise(n, code = 'XOF') {
  const val = Math.max(0, Math.round(Number(n) || 0));
  const txt = val.toLocaleString('fr-FR');
  const d = DEVISES_BOUTIQUE_PRO[String(code || 'XOF').toUpperCase()] || DEVISES_BOUTIQUE_PRO.XOF;
  return d.apres ? `${txt} ${d.sym}` : `${d.sym}${txt}`;
}

function formaterPrixFCFA(n) {
  return formaterPrixDevise(n, 'XOF');
}

const DEVISE_AFFICHAGE_KEY = 'djelibox_display_currency';
const USD_RATE_KEY = 'djelibox_usd_rate';
function getTauxUsd() {
  try {
    const v = Number(localStorage.getItem(USD_RATE_KEY) || 600);
    if (Number.isFinite(v) && v >= 100 && v <= 2000) return v;
    const adm = JSON.parse(localStorage.getItem('djelibox_admin_settings') || 'null');
    if (adm && Number(adm.usdRate) >= 100) return Number(adm.usdRate);
  } catch (_) {}
  return 600;
}
function devisePourPaysDjeli(pays) {
  const raw = String(pays || '').trim();
  const p = raw.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  if (!p) return 'XOF';
  // Zone UEMOA (inclut Guinée-Bissau GW !) -> XOF (FCFA)
  if (/guinee.?equatoriale|papouasie|nigeria|somali/.test(p)) return 'USD';
  if (/(guinee.?bissau|\bgw\b|cote d.?ivoire|senegal|\bmali\b|burkina|\bniger\b|benin|togo|\bci\b|\bsn\b|\bml\b|\bbf\b|\bne\b|\bbj\b|\btg\b)/.test(p)) return 'XOF';
  // Guinée (Conakry) -> GNF
  if (p.includes('guinee') || p === 'gn') return 'GNF';
  // Tous les autres pays -> USD ($)
  return 'USD';
}
function getDeviseAffichage() {
  try {
    const d = String(localStorage.getItem(DEVISE_AFFICHAGE_KEY) || 'XOF').toUpperCase();
    return (d === 'USD' || d === 'GNF') ? d : 'XOF';
  } catch (_) { return 'XOF'; }
}
function formaterMontantDansDevise(fcfa, code = 'XOF', opts = {}) {
  const val = Number(fcfa) || 0;
  const nbsp = opts.nbsp ? '\u00A0' : ' ';
  const cur = String(code || 'XOF').toUpperCase();
  if (cur === 'USD') {
    const usd = val / getTauxUsd();
    const abs = Math.abs(usd);
    const dec = (opts.precis || (abs > 0 && abs < 0.1)) ? 4 : 2;
    return (usd < 0 ? '-$' : '$') + Math.abs(usd).toLocaleString('en-US', { minimumFractionDigits: dec, maximumFractionDigits: dec });
  }
  if (cur === 'GNF') {
    const rate = (typeof DJELI_RATES_TO_XOF !== 'undefined' && DJELI_RATES_TO_XOF.GNF) ? DJELI_RATES_TO_XOF.GNF : 0.0684;
    const gnf = Math.round(val / rate);
    return `GNF${nbsp}${gnf.toLocaleString('fr-FR')}`;
  }
  const rounded = Math.round(val).toLocaleString('fr-FR');
  return opts.court ? `${rounded}${nbsp}F` : `${rounded}${nbsp}FCFA`;
}
function formaterMontantCompte(fcfa, opts = {}) {
  return formaterMontantDansDevise(fcfa, getDeviseAffichage(), opts);
}
function formaterPrixDjeliUnitaire() {
  const dev = getDeviseAffichage();
  if (dev === 'USD') {
    const u = 5 / getTauxUsd();
    return `1 Djéli ≈ $${u.toFixed(4)}`;
  }
  if (dev === 'GNF') {
    const rate = (typeof DJELI_RATES_TO_XOF !== 'undefined' && DJELI_RATES_TO_XOF.GNF) ? DJELI_RATES_TO_XOF.GNF : 0.0684;
    return `1 Djéli ≈ GNF ${Math.round(5 / rate).toLocaleString('fr-FR')}`;
  }
  return '1 Djéli = 5\u00A0FCFA';
}

/* ===== RÈGLE CENTRALE DJELIBOX : 10 PAYS CINETPAY / USD / TAUX RÉEL / DRAPEAUX ===== */
const DJELI_CINETPAY_10 = {
  CI: { name: 'Côte d’Ivoire', currency: 'XOF', flag: '🇨🇮', label: 'FCFA (XOF)' },
  SN: { name: 'Sénégal', currency: 'XOF', flag: '🇸🇳', label: 'FCFA (XOF)' },
  ML: { name: 'Mali', currency: 'XOF', flag: '🇲🇱', label: 'FCFA (XOF)' },
  BF: { name: 'Burkina Faso', currency: 'XOF', flag: '🇧🇫', label: 'FCFA (XOF)' },
  NE: { name: 'Niger', currency: 'XOF', flag: '🇳🇪', label: 'FCFA (XOF)' },
  BJ: { name: 'Bénin', currency: 'XOF', flag: '🇧🇯', label: 'FCFA (XOF)' },
  TG: { name: 'Togo', currency: 'XOF', flag: '🇹🇬', label: 'FCFA (XOF)' },
  GW: { name: 'Guinée-Bissau', currency: 'XOF', flag: '🇬🇼', label: 'FCFA (XOF)' },
  CM: { name: 'Cameroun', currency: 'USD', flag: '🇨🇲', label: 'USD ($)' },
  GN: { name: 'Guinée', currency: 'GNF', flag: '🇬🇳', label: 'GNF' },
  CD: { name: 'RD Congo', currency: 'USD', flag: '🇨🇩', label: 'USD ($)' }
};
const DJELI_COUNTRY_FLAGS = {
  'côte d’ivoire': '🇨🇮', "cote d'ivoire": '🇨🇮', 'guinée': '🇬🇳', 'guinee': '🇬🇳',
  'sénégal': '🇸🇳', 'senegal': '🇸🇳', 'mali': '🇲🇱', 'burkina faso': '🇧🇫',
  'niger': '🇳🇪', 'bénin': '🇧🇯', 'benin': '🇧🇯', 'togo': '🇹🇬',
  'cameroun': '🇨🇲', 'rd congo': '🇨🇩', 'congo': '🇨🇬', 'gabon': '🇬🇦',
  'ghana': '🇬🇭', 'nigeria': '🇳🇬', 'maroc': '🇲🇦', 'algérie': '🇩🇿',
  'tunisie': '🇹🇳', 'égypte': '🇪🇬', 'afrique du sud': '🇿🇦', 'kenya': '🇰🇪',
  'rwanda': '🇷🇼', 'tchad': '🇹🇩', 'centrafrique': '🇨🇫', 'france': '🇫🇷',
  'belgique': '🇧🇪', 'suisse': '🇨🇭', 'allemagne': '🇩🇪', 'espagne': '🇪🇸',
  'italie': '🇮🇹', 'portugal': '🇵🇹', 'royaume-uni': '🇬🇧', 'pays-bas': '🇳🇱',
  'canada': '🇨🇦', 'états-unis': '🇺🇸', 'etats-unis': '🇺🇸', 'brésil': '🇧🇷',
  'mexique': '🇲🇽', 'haïti': '🇭🇹', 'chine': '🇨🇳', 'japon': '🇯🇵',
  'inde': '🇮🇳', 'émirats arabes unis': '🇦🇪', 'arabie saoudite': '🇸🇦',
  'turquie': '🇹🇷', 'australie': '🇦🇺', 'luxembourg': '🇱🇺'
};
const DJELI_RATES_TO_XOF = { XOF: 1, XAF: 1, USD: 614.91, EUR: 655.957, GNF: 0.0684, CDF: 0.22 };

function normaliserNomPays(p) {
  return String(p || '').trim().toLowerCase().replace(/’/g, "'");
}
function drapeauPourPays(pays) {
  const s = String(pays || '').trim();
  if (!s) return '';
  if (DJELI_CINETPAY_10[s.toUpperCase()]) return DJELI_CINETPAY_10[s.toUpperCase()].flag;
  const k = s.toLowerCase();
  return DJELI_COUNTRY_FLAGS[k] || DJELI_COUNTRY_FLAGS[normaliserNomPays(s)] || '🌍';
}
function reglePaysCinetPay(paysOuCode) {
  const raw = String(paysOuCode || '').trim();
  const up = raw.toUpperCase();
  if (DJELI_CINETPAY_10[up]) {
    return { inCinetPay: true, code: up, ...DJELI_CINETPAY_10[up] };
  }
  const norm = normaliserNomPays(raw);
  for (const [code, info] of Object.entries(DJELI_CINETPAY_10)) {
    if (normaliserNomPays(info.name) === norm) {
      return { inCinetPay: true, code, ...info };
    }
  }
  return { inCinetPay: false, code: 'INTL', name: raw || 'International', currency: 'USD', flag: drapeauPourPays(raw) || '🌍', label: 'USD ($)' };
}
const LIVE_FX_CACHE_KEY = 'djelibox_live_fx_v1';
const LIVE_FX_TTL_MS = 24 * 60 * 60 * 1000;
function appliquerTauxLiveCache(obj) {
  if (!obj || typeof obj !== 'object') return false;
  let ok = false;
  if (Number.isFinite(Number(obj.USD)) && Number(obj.USD) >= 100 && Number(obj.USD) <= 2000) {
    DJELI_RATES_TO_XOF.USD = Number(obj.USD);
    try { localStorage.setItem(USD_RATE_KEY, String(Math.round(DJELI_RATES_TO_XOF.USD * 100) / 100)); } catch (_) {}
    ok = true;
  }
  if (Number.isFinite(Number(obj.GNF)) && Number(obj.GNF) > 0 && Number(obj.GNF) < 10) {
    DJELI_RATES_TO_XOF.GNF = Number(obj.GNF);
    ok = true;
  }
  return ok;
}
async function chargerTauxChangeDjeli(force = false) {
  // 1. Lire le cache local 24h immédiatement (zéro latence)
  try {
    const raw = localStorage.getItem(LIVE_FX_CACHE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && parsed.rates) {
        appliquerTauxLiveCache(parsed.rates);
        if (!force && (Date.now() - Number(parsed.ts || 0) < LIVE_FX_TTL_MS)) {
          return DJELI_RATES_TO_XOF;
        }
      }
    }
  } catch (_) {}
  // 2. Mettre à jour depuis le marché (API publique gratuite, sans clé)
  try {
    const ctrl = typeof AbortController !== 'undefined' ? new AbortController() : null;
    const t = ctrl ? setTimeout(() => ctrl.abort(), 5000) : null;
    const resp = await fetch('https://open.er-api.com/v6/latest/USD', ctrl ? { signal: ctrl.signal } : undefined);
    if (t) clearTimeout(t);
    if (resp && resp.ok) {
      const json = await resp.json();
      const xofPerUsd = Number(json?.rates?.XOF || 0);
      const gnfPerUsd = Number(json?.rates?.GNF || 0);
      if (xofPerUsd >= 100 && xofPerUsd <= 2000 && gnfPerUsd > 100) {
        const rates = { USD: xofPerUsd, GNF: xofPerUsd / gnfPerUsd };
        appliquerTauxLiveCache(rates);
        try { localStorage.setItem(LIVE_FX_CACHE_KEY, JSON.stringify({ ts: Date.now(), rates })); } catch (_) {}
        try { if (typeof majPacksWalletUI === 'function') majPacksWalletUI(); } catch (_) {}
        try { if (typeof majApercuTarifVipCanal === 'function') majApercuTarifVipCanal(); } catch (_) {}
        return DJELI_RATES_TO_XOF;
      }
    }
  } catch (_) {}
  // 3. Repli propre sur la table Supabase exchange_rates (avec .supabase corrigé)
  try {
    const sb = window.ivoireSupabase?.supabase;
    if (sb && typeof sb.from === 'function') {
      const { data } = await sb.from('exchange_rates').select('currency_code,rate_to_xof');
      if (Array.isArray(data)) {
        data.forEach(r => {
          const c = String(r.currency_code || '').toUpperCase();
          const v = Number(r.rate_to_xof);
          if (c && Number.isFinite(v) && v > 0) DJELI_RATES_TO_XOF[c] = v;
        });
      }
    }
  } catch (_) {}
  return DJELI_RATES_TO_XOF;
}
try {
  setTimeout(() => { try { chargerTauxChangeDjeli(false); } catch (_) {} }, 1200);
} catch (_) {}
function convertirAvecTauxDjeli(montant, deviseSource, deviseCible) {
  const m = Number(montant || 0);
  const src = String(deviseSource || 'XOF').toUpperCase();
  const dst = String(deviseCible || 'XOF').toUpperCase();
  if (!Number.isFinite(m) || m <= 0 || src === dst) return { montant: m, taux: 1 };
  const rSrc = DJELI_RATES_TO_XOF[src] || 1;
  const rDst = DJELI_RATES_TO_XOF[dst] || 1;
  const xof = m * rSrc;
  const out = xof / rDst;
  return { montant: out, taux: rSrc / rDst };
}
function deviseCanalVipPourAffichage(ch) {
  if (!ch) return getDeviseAffichage();
  const srv = String(ch.vipCurrency || ch.vip_currency || '').toUpperCase();
  if (srv === 'XOF' || srv === 'GNF' || srv === 'USD') return srv;
  try {
    if (ch.id) {
      const saved = String(localStorage.getItem('djelibox_canal_currency:' + ch.id) || '').toUpperCase();
      if (saved === 'XOF' || saved === 'GNF' || saved === 'USD') return saved;
    }
  } catch (_) {}
  return getDeviseAffichage();
}
function deviseCanalVipActuelle() {
  const pays = document.getElementById('canalPaysInput')?.value || 'Côte d’Ivoire';
  const r = reglePaysCinetPay(pays);
  const target = devisePourPaysDjeli(pays);
  return { ...r, currency: target, label: target === 'GNF' ? 'GNF' : (target === 'USD' ? 'USD ($)' : 'FCFA (XOF)') };
}
function majDeviseCanalVip() {
  majApercuTarifVipCanal();
}
window.DJELI_CINETPAY_10 = DJELI_CINETPAY_10;
window.drapeauPourPays = drapeauPourPays;
window.reglePaysCinetPay = reglePaysCinetPay;
window.chargerTauxChangeDjeli = chargerTauxChangeDjeli;
window.convertirAvecTauxDjeli = convertirAvecTauxDjeli;
window.majDeviseCanalVip = majDeviseCanalVip;
setTimeout(() => { chargerTauxChangeDjeli(); }, 1500);

const DJELI_PAYS_PAIEMENTS = {
  CI: { dial: '+225', methods: [['wave', 'Wave'], ['orange_money', 'Orange Money'], ['mtn_momo', 'MTN MoMo'], ['moov_money', 'Moov Money']] },
  SN: { dial: '+221', methods: [['wave', 'Wave'], ['orange_money', 'Orange Money'], ['free_money', 'Mixx by Yas (Free Money)']] },
  ML: { dial: '+223', methods: [['orange_money', 'Orange Money'], ['moov_money', 'Moov Money'], ['wave', 'Wave']] },
  BF: { dial: '+226', methods: [['orange_money', 'Orange Money'], ['moov_money', 'Moov Money'], ['wave', 'Wave']] },
  NE: { dial: '+227', methods: [['airtel_money', 'Airtel Money'], ['moov_money', 'Moov Money'], ['orange_money', 'Orange Money']] },
  GN: { dial: '+224', methods: [['orange_money', 'Orange Money'], ['mtn_momo', 'MTN MoMo']] },
  BJ: { dial: '+229', methods: [['mtn_momo', 'MTN MoMo'], ['moov_money', 'Moov Money']] },
  TG: { dial: '+228', methods: [['tmoney', 'Mixx by Yas (T-Money)'], ['moov_money', 'Moov Money']] },
  GH: { dial: '+233', methods: [['mtn_momo', 'MTN MoMo'], ['telecel_cash', 'Telecel Cash'], ['airtel_money', 'AirtelTigo Money']] },
  NG: { dial: '+234', methods: [['bank_local', 'Transfert mobile / bancaire (NG)']] },
  CM: { dial: '+237', methods: [['mtn_momo', 'MTN MoMo'], ['orange_money', 'Orange Money']] },
  GA: { dial: '+241', methods: [['airtel_money', 'Airtel Money'], ['moov_money', 'Moov Money']] },
  CG: { dial: '+242', methods: [['mtn_momo', 'MTN MoMo'], ['airtel_money', 'Airtel Money']] },
  CD: { dial: '+243', methods: [['mpesa', 'M-Pesa'], ['airtel_money', 'Airtel Money'], ['orange_money', 'Orange Money']] },
  TD: { dial: '+235', methods: [['airtel_money', 'Airtel Money'], ['moov_money', 'Moov Money']] },
  CF: { dial: '+236', methods: [['orange_money', 'Orange Money'], ['telecel_cash', 'Telecel Cash']] },
  KE: { dial: '+254', methods: [['mpesa', 'M-Pesa'], ['airtel_money', 'Airtel Money']] },
  TZ: { dial: '+255', methods: [['mpesa', 'M-Pesa'], ['airtel_money', 'Airtel Money'], ['mixx_yas', 'Mixx by Yas (Tigo Pesa)']] },
  UG: { dial: '+256', methods: [['mtn_momo', 'MTN MoMo'], ['airtel_money', 'Airtel Money']] },
  RW: { dial: '+250', methods: [['mtn_momo', 'MTN MoMo'], ['airtel_money', 'Airtel Money']] },
  ZA: { dial: '+27', methods: [['instant_eft', 'Instant EFT / Ozow']] },
  MA: { dial: '+212', methods: [['inwi_orange', 'Cash Plus / Wafacash / Orange']] },
  TN: { dial: '+216', methods: [['flouci', 'D17 / Flouci']] },
  DZ: { dial: '+213', methods: [['baridimob', 'BaridiMob / CIB']] },
  EG: { dial: '+20', methods: [['vodafone_cash', 'Vodafone Cash'], ['orange_cash', 'Orange Cash']] },
  AF_OTHER: { dial: '+', methods: [['mobile_money_local', 'Mobile Money (réseau local)']] },
  INTL: { dial: '+', methods: [] }
};
function majPaysRechargeWallet() {
  const code = document.getElementById('walletRechargeCountry')?.value || 'CI';
  const sel = document.getElementById('walletRechargeMethod');
  const phone = document.getElementById('walletRechargePhone');
  const cfg = DJELI_PAYS_PAIEMENTS[code] || DJELI_PAYS_PAIEMENTS.AF_OTHER;
  if (sel) {
    const prev = sel.value;
    const infoLocal = DJELI_CINETPAY_10[code];
    const estLocal = !!infoLocal && (infoLocal.currency === 'XOF' || infoLocal.currency === 'GNF');
    const opts = estLocal
      ? [...cfg.methods, ['card', 'Carte bancaire (Visa / Mastercard)']]
      : [['card', 'Carte bancaire internationale — USD ($)']];
    const rp = document.getElementById('walletRechargeRatePreview');
    if (rp) {
      const rUsd = Number(DJELI_RATES_TO_XOF.USD || 614.91);
      rp.textContent = estLocal
        ? `Paiement local (${infoLocal.flag} ${infoLocal.label}) • Mobile Money et carte disponibles.`
        : `Hors zone UEMOA / Guinée : paiement en USD ($) par carte bancaire • Taux indicatif : 1 $ ≈ ${Math.round(rUsd)} FCFA.`;
      rp.classList.remove('cache');
    }
    sel.innerHTML = opts.map(([v, label]) => `<option value="${v}">${label}</option>`).join('');
    if (opts.some(([v]) => v === prev)) sel.value = prev;
  }
  if (phone) {
    phone.placeholder = cfg.dial === '+' ? 'Ex : +261 34 00 000 00' : `Ex : ${cfg.dial} 00 00 00 00`;
  }
  majChampsRechargeMethode();
}
window.majPaysRechargeWallet = majPaysRechargeWallet;
function majPaysRetraitWallet() {
  const code = document.getElementById('walletWithdrawCountry')?.value || 'CI';
  const sel = document.getElementById('walletWithdrawMethod');
  const phone = document.getElementById('walletWithdrawPhone');
  const cfg = DJELI_PAYS_PAIEMENTS[code] || DJELI_PAYS_PAIEMENTS.AF_OTHER;
  if (sel) {
    const prev = sel.value;
    const opts = [...cfg.methods, ['card', 'Carte bancaire (Visa / Mastercard)'], ['bank_transfer', 'Virement bancaire (IBAN / RIB)']];
    sel.innerHTML = opts.map(([v, label]) => `<option value="${v}">${label}</option>`).join('');
    if (opts.some(([v]) => v === prev)) sel.value = prev;
  }
  if (phone) {
    phone.placeholder = cfg.dial === '+' ? 'Ex : +261 34 00 000 00' : `Ex : ${cfg.dial} 00 00 00 00`;
  }
  majChampRetraitMethode();
}
window.majPaysRetraitWallet = majPaysRetraitWallet;
function majChampsRechargeMethode() {
  document.getElementById('walletRechargeMobileWrap')?.classList.add('cache');
  document.getElementById('walletRechargeCardWrap')?.classList.add('cache');
  document.getElementById('walletRechargeBankWrap')?.classList.add('cache');
}
function getMinRetraitFcfa(method) {
  return (method === 'bank_transfer' || method === 'bank_local') ? 20000 : 5000;
}
function majChampRetraitMethode() {
  const method = document.getElementById('walletWithdrawMethod')?.value || 'wave';
  document.getElementById('walletWithdrawMobileWrap')?.classList.toggle('cache', method === 'card' || method === 'bank_transfer');
  document.getElementById('walletWithdrawCardWrap')?.classList.toggle('cache', method !== 'card');
  document.getElementById('walletWithdrawBankWrap')?.classList.toggle('cache', method !== 'bank_transfer');
  const minFcfa = getMinRetraitFcfa(method);
  const wLbl = document.getElementById('walletWithdrawLabel');
  const wInp = document.getElementById('walletWithdrawAmount');
  const dev = getDeviseAffichage();
  if (wLbl) wLbl.textContent = `Montant à retirer (min. ${formaterMontantCompte(minFcfa)})`;
  if (wInp) {
    if (dev === 'USD') {
      wInp.min = (minFcfa / getTauxUsd()).toFixed(2);
      wInp.placeholder = minFcfa >= 20000 ? 'Ex : 35' : 'Ex : 10';
    } else {
      wInp.min = String(minFcfa);
      wInp.placeholder = `Ex : ${minFcfa}`;
    }
  }
}
window.majChampsRechargeMethode = majChampsRechargeMethode;
function majVisibiliteOptionsVipCanal() {
  const accessType = document.getElementById('canalTypeInput')?.value || 'public';
  const wrap = document.getElementById('canalVipOptionsWrap');
  if (wrap) wrap.classList.toggle('cache', accessType !== 'vip');
  majApercuTarifVipCanal();
}
function majApercuTarifVipCanal() {
  const r = deviseCanalVipActuelle();
  const lbl = document.getElementById('canalVipPriceLabel');
  const eq = document.getElementById('canalVipPriceEquiv');
  const inp = document.getElementById('canalVipPriceInput');
  const localVal = Math.max(0, Number(inp?.value || 0));
  const curCode = r.currency || 'XOF';
  const curLabel = r.label || 'FCFA';
  if (lbl) lbl.textContent = `Tarif d’accès VIP (${r.flag || ''} ${curLabel} · 0 = sur demande)`;
  if (inp) {
    inp.placeholder = curCode === 'GNF' ? 'Ex : 10000' : (curCode === 'USD' ? 'Ex : 10' : 'Ex : 5000');
  }
  if (eq) {
    if (!localVal) {
      eq.textContent = '0 = accès sur demande (validation admin)';
    } else if (curCode === 'XOF' || curCode === 'XAF') {
      const fcfa = Math.round(localVal);
      const djeli = Math.max(1, Math.ceil(fcfa / 5));
      eq.textContent = `${fcfa.toLocaleString('fr-FR')} FCFA · ${djeli.toLocaleString('fr-FR')} Djélis pour les abonnés`;
    } else {
      const conv = convertirAvecTauxDjeli(localVal, curCode, 'XOF');
      const fcfa = Math.max(1, Math.round(conv.montant));
      const djeli = Math.max(1, Math.ceil(fcfa / 5));
      const taux = DJELI_RATES_TO_XOF[curCode] || 1;
      eq.textContent = `${localVal.toLocaleString('fr-FR')} ${curCode} ≈ ${fcfa.toLocaleString('fr-FR')} FCFA · ${djeli.toLocaleString('fr-FR')} Djélis (1 ${curCode} ≈ ${taux >= 1 ? Math.round(taux) : taux.toFixed(4)} FCFA)`;
    }
  }
}
function majPacksWalletUI() {
  const packs = [
    { amount: 500, djeli: '100 Djélis', bonus: '' },
    { amount: 1000, djeli: '200 Djélis', bonus: '' },
    { amount: 2500, djeli: '505 Djélis', bonus: ' · +1 %' },
    { amount: 5000, djeli: '1 020 Djélis', bonus: ' · +2 %' },
    { amount: 10000, djeli: '2 060 Djélis', bonus: ' · +3 %' },
    { amount: 20000, djeli: '4 160 Djélis', bonus: ' · +4 %' }
  ];
  const dev = getDeviseAffichage();
  document.querySelectorAll('#walletPacksRow .wallet-pack-btn').forEach(btn => {
    const amt = Number(btn.dataset.amount || 0);
    const info = packs.find(x => x.amount === amt);
    if (!info) return;
    const fxTxt = dev === 'USD'
      ? `≈ ${amt.toLocaleString('fr-FR')} F · ${(amt / 655.957).toFixed(2).replace('.', ',')} €`
      : `≈ ${(amt / 655.957).toFixed(2).replace('.', ',')} € · ${(amt / getTauxUsd()).toFixed(2).replace('.', ',')} $`;
    btn.innerHTML = `<b>${info.djeli}</b><small>${formaterMontantCompte(amt, { court: true })}${info.bonus}</small>`;
  });
}
function rafraichirDevisePartout() {
  const dev = getDeviseAffichage();
  const s1 = document.getElementById('profilDeviseSelect'); if (s1) s1.value = dev;
  const s2 = document.getElementById('walletDeviseSelect'); if (s2) s2.value = dev;
  const unitEl = document.getElementById('cadeauxUnitPriceLbl');
  if (unitEl) unitEl.textContent = formaterPrixDjeliUnitaire();
  majPacksWalletUI();
  majChampRetraitMethode();
  const cd = document.getElementById('walletCoinsDisplay');
  const ce = document.getElementById('walletCoinsEquiv');
  const ed = document.getElementById('walletEarningsDisplay');
  const sed = document.getElementById('walletShopEarningsDisplay');
  const soldeFcfa = Number(monPortefeuilleCache?.coins_balance || 0);
  if (cd) cd.textContent = fcfaEnPiecesSolde(soldeFcfa).toLocaleString('fr-FR') + ' Djélis';
  if (ce) ce.textContent = `≈ ${formaterMontantCompte(soldeFcfa, { nbsp: true })} · ${formaterPrixDjeliUnitaire()}`;
  if (ed) ed.textContent = formaterMontantCompte(monPortefeuilleCache?.earnings_fcfa || 0, { court: true });
  if (sed) sed.textContent = formaterMontantCompte(monPortefeuilleCache?.shop_earnings_fcfa || 0, { court: true });
  if (typeof majSourceRetraitWallet === 'function') majSourceRetraitWallet();
  if (piecesPersoSelectionnees > 0) {
    saisirPiecesPersonnalisees(piecesPersoSelectionnees);
  } else {
    selectionnerPackPieces(packPiecesSelectionne || 500);
  }
  actualiserBadgeWalletProfil();
  majApercuTarifVipCanal();
  if (typeof majKpisBoutiquePro === 'function') { try { majKpisBoutiquePro(); } catch (_) {} }
  majChampsRechargeMethode();
  majChampRetraitMethode();
  const btnPay = document.getElementById('btnPayerAccesVip');
  if (btnPay && canalActifData && Number(canalActifData.vipPriceFcfa) > 0 && !btnPay.classList.contains('cache')) {
    const _cCur1 = deviseCanalVipPourAffichage(canalActifData);
    btnPay.textContent = `Débloquer l’accès VIP (${fcfaEnPieces(canalActifData.vipPriceFcfa).toLocaleString('fr-FR')} Djélis · ${formaterMontantDansDevise(canalActifData.vipPriceFcfa, _cCur1)})`;
  }
}
function changerDeviseAffichage(code) {
  const _rawDev = String(code || 'XOF').toUpperCase();
  const norm = (_rawDev === 'USD' || _rawDev === 'GNF') ? _rawDev : 'XOF';
  try { localStorage.setItem(DEVISE_AFFICHAGE_KEY, norm); } catch (_) {}
  rafraichirDevisePartout();
  const wSec = document.getElementById('reglage-wallet');
  if (wSec && !wSec.classList.contains('cache')) chargerPortefeuilleProfil();
}
window.getDeviseAffichage = getDeviseAffichage;
window.formaterMontantDansDevise = formaterMontantDansDevise;
window.devisePourPaysDjeli = devisePourPaysDjeli;
window.deviseCanalVipPourAffichage = deviseCanalVipPourAffichage;
window.getTauxUsd = getTauxUsd;
window.formaterMontantCompte = formaterMontantCompte;
window.formaterPrixDjeliUnitaire = formaterPrixDjeliUnitaire;
window.majChampRetraitMethode = majChampRetraitMethode;
window.majVisibiliteOptionsVipCanal = majVisibiliteOptionsVipCanal;
window.majApercuTarifVipCanal = majApercuTarifVipCanal;
window.rafraichirDevisePartout = rafraichirDevisePartout;
window.changerDeviseAffichage = changerDeviseAffichage;

function parserPrixSaisi(val) {
  let s = String(val || '').trim().replace(/[\s\u00A0]/g, '');
  if (!s) return 0;
  if (/^\d{1,3}([.,]\d{3})+$/.test(s)) {
    s = s.replace(/[.,]/g, '');
  } else {
    s = s.replace(',', '.').replace(/[^\d.]/g, '');
  }
  const n = Number(s);
  return Number.isFinite(n) && n >= 0 ? Math.round(n) : 0;
}

function iconePaiementSVG(nom) {
  const k = String(nom || '').toLowerCase();
  if (k.includes('wave')) {
    return '<span class="pay-ico pay-wave" aria-hidden="true"><svg viewBox="0 0 24 24"><rect width="24" height="24" rx="6" fill="#1DC4FF"/><path d="M4 13c2.2-3 4.5-3 6.5 0s4.3 3 6.5 0c1-1.3 2-1.8 3-1.6" fill="none" stroke="#fff" stroke-width="2.4" stroke-linecap="round"/></svg></span>';
  }
  if (k.includes('orange')) {
    return '<span class="pay-ico pay-om" aria-hidden="true"><svg viewBox="0 0 24 24"><rect width="24" height="24" rx="6" fill="#FF7900"/><text x="12" y="15.5" text-anchor="middle" font-size="9.5" font-weight="900" font-family="sans-serif" fill="#fff">OM</text></svg></span>';
  }
  if (k.includes('mtn')) {
    return '<span class="pay-ico pay-mtn" aria-hidden="true"><svg viewBox="0 0 24 24"><rect width="24" height="24" rx="6" fill="#FFCC00"/><text x="12" y="15" text-anchor="middle" font-size="8" font-weight="900" font-family="sans-serif" fill="#111">MTN</text></svg></span>';
  }
  if (k.includes('moov')) {
    return '<span class="pay-ico pay-moov" aria-hidden="true"><svg viewBox="0 0 24 24"><rect width="24" height="24" rx="6" fill="#0066CC"/><text x="12" y="15.5" text-anchor="middle" font-size="11" font-weight="900" font-family="sans-serif" fill="#FF7900">M</text></svg></span>';
  }
  if (k.includes('carte') || k.includes('visa') || k.includes('mastercard')) {
    return '<span class="pay-ico pay-card" aria-hidden="true"><svg viewBox="0 0 24 24"><rect width="24" height="24" rx="6" fill="#1E293B"/><circle cx="9.5" cy="12" r="5" fill="#EB001B"/><circle cx="14.5" cy="12" r="5" fill="#F79E1B" fill-opacity=".88"/></svg></span>';
  }
  if (k.includes('paypal')) {
    return '<span class="pay-ico pay-pp" aria-hidden="true"><svg viewBox="0 0 24 24"><rect width="24" height="24" rx="6" fill="#003087"/><text x="12" y="16" text-anchor="middle" font-size="13" font-weight="900" font-style="italic" font-family="sans-serif" fill="#009CDE">P</text></svg></span>';
  }
  if (k.includes('apple') || k.includes('google')) {
    return '<span class="pay-ico pay-wallet" aria-hidden="true"><svg viewBox="0 0 24 24"><rect width="24" height="24" rx="6" fill="#111827"/><path d="M7 9h10a2 2 0 0 1 2 2v4a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2v-4a2 2 0 0 1 2-2zm8 3.5a1 1 0 1 0 0 2 1 1 0 0 0 0-2z" fill="#fff"/></svg></span>';
  }
  if (k.includes('virement')) {
    return '<span class="pay-ico pay-bank" aria-hidden="true"><svg viewBox="0 0 24 24"><rect width="24" height="24" rx="6" fill="#334155"/><path d="M12 4 4 8v2h16V8l-8-4zm-6 8v5h2v-5H6zm5 0v5h2v-5h-2zm5 0v5h2v-5h-2zM4 19h16v2H4v-2z" fill="#fff"/></svg></span>';
  }
  return '<span class="pay-ico pay-cod" aria-hidden="true"><svg viewBox="0 0 24 24"><rect width="24" height="24" rx="6" fill="#16A34A"/><path d="M12 3 4 7.5v9L12 21l8-4.5v-9L12 3zm0 2.2 5.6 3.1L12 11.4 6.4 8.3 12 5.2zm-6 4.7 5 2.8v5.8l-5-2.8V9.9zm12 0v5.8l-5 2.8v-5.8l5-2.8z" fill="#fff"/></svg></span>';
}

function libelleCourtPaiement(nom) {
  const s = String(nom || '').trim();
  const k = s.toLowerCase();
  if (k.includes('carte')) return 'Carte bancaire';
  if (k.includes('livraison')) return 'À la livraison';
  if (k.includes('apple') || k.includes('google')) return 'Apple/Google Pay';
  return s;
}

function decorerChipsPaiementsPro() {
  document.querySelectorAll('#proPaiementsGrid .pro-paiement-chip').forEach(chip => {
    if (chip.querySelector('.pay-ico')) return;
    const val = chip.querySelector('input')?.value || '';
    const span = chip.querySelector('span');
    if (span) span.insertAdjacentHTML('beforebegin', iconePaiementSVG(val));
  });
}

function majLibelleDevisePro() {
  const code = document.getElementById('proDeviseInput')?.value || 'XOF';
  const lbl = document.getElementById('proProduitDeviseLbl');
  const s = window.djeliShopActif;
  if (lbl) lbl.textContent = s && s.currency !== 'XOF' && s.rate ? s.currency : 'FCFA';
}
window.majLibelleDevisePro = majLibelleDevisePro;

function lirePaiementsCochesPro() {
  return Array.from(document.querySelectorAll('#proPaiementsGrid input[type="checkbox"]:checked')).map(el => el.value);
}

function appliquerPaiementsCochesPro(liste) {
  const set = new Set(Array.isArray(liste) ? liste : []);
  document.querySelectorAll('#proPaiementsGrid input[type="checkbox"]').forEach(el => {
    el.checked = set.has(el.value);
  });
}

function deviseBoutiqueUtilisateur(u) {
  if (u?.proCurrency) return u.proCurrency;
  const loc = lireBoutiqueLocale(u?.uid || u?.uidLocal || uidCompteActif());
  return loc?.proCurrency || 'XOF';
}

function cleBoutiqueLocale(uid) {
  return 'ivoirechat-boutique-pro-v1:' + String(uid || uidCompteActif() || 'local');
}

function lireBoutiqueLocale(uid) {
  try {
    return JSON.parse(localStorage.getItem(cleBoutiqueLocale(uid)) || 'null') || null;
  } catch (_) {
    return null;
  }
}

function sauverBoutiqueLocale(uid, data) {
  try {
    localStorage.setItem(cleBoutiqueLocale(uid), JSON.stringify(data || {}));
  } catch (_) {}
}

function basculerRechercheTop(force) {
  const pageAct = document.querySelector('.page.actif')?.id || '';
  const mapPage = {
    'page-chats': { wrap: 'wrapRechercheChats', inp: 'rechChats', fn: () => rechercherChats('') },
    'page-contacts': { wrap: 'wrapRechercheContacts', inp: 'rechContacts', fn: () => rechercherContactsUI('') },
    'page-appels': { wrap: 'wrapRechercheAppels', inp: 'rechAppels', fn: () => rechercherAppels('') }
  };
  const cfg = mapPage[pageAct];
  if (!cfg) {
    focusRecherche();
    return;
  }
  const wrap = document.getElementById(cfg.wrap);
  const inp = document.getElementById(cfg.inp);
  if (!wrap) return;
  const ouvrir = typeof force === 'boolean' ? force : wrap.classList.contains('cache');
  wrap.classList.toggle('cache', !ouvrir);
  if (ouvrir) {
    setTimeout(() => inp?.focus(), 40);
  } else if (inp && inp.value) {
    inp.value = '';
  if (inp.id === 'boiteBoutiqueInput') autoAjusterChamp(inp, 130);
    cfg.fn();
  }
}
window.basculerRechercheTop = basculerRechercheTop;

function basculerOngletChats(onglet) {
  ongletChatsActif = (onglet === 'boutiques' || onglet === 'vip') ? onglet : 'chats';
  const btnChats = document.getElementById('tabSegmentChats');
  const btnVip = document.getElementById('tabSegmentVip');
  const btnBoutiques = document.getElementById('tabSegmentBoutiques');
  const vueChats = document.getElementById('vueChatsNormaux');
  const vueVip = document.getElementById('vueCanauxVipApercu');
  const vueBoutiques = document.getElementById('vueBoutiquesPro');
  if (btnChats) {
    btnChats.classList.toggle('actif', ongletChatsActif === 'chats');
    btnChats.setAttribute('aria-selected', ongletChatsActif === 'chats' ? 'true' : 'false');
  }
  if (btnVip) {
    btnVip.classList.toggle('actif', ongletChatsActif === 'vip');
    btnVip.setAttribute('aria-selected', ongletChatsActif === 'vip' ? 'true' : 'false');
  }
  if (btnBoutiques) {
    btnBoutiques.classList.toggle('actif', ongletChatsActif === 'boutiques');
    btnBoutiques.setAttribute('aria-selected', ongletChatsActif === 'boutiques' ? 'true' : 'false');
  }
  if (vueChats) vueChats.classList.toggle('cache', ongletChatsActif !== 'chats');
  if (vueVip) vueVip.classList.toggle('cache', ongletChatsActif !== 'vip');
  if (vueBoutiques) vueBoutiques.classList.toggle('cache', ongletChatsActif !== 'boutiques');
  const inp = document.getElementById('rechChats');
  if (inp) inp.placeholder = ongletChatsActif === 'boutiques' ? 'Rechercher une boutique, catégorie, ville...' : 'Rechercher dans Chats';
  const fabChats = document.querySelector('#page-chats .fab');
  if (fabChats) fabChats.classList.toggle('cache', ongletChatsActif !== 'chats');
  fermerMenuNouveauChat();
  fermerMenuPrincipal();
  if (ongletChatsActif === 'boutiques') chargerBoutiquesPro();
  if (ongletChatsActif === 'chats' && typeof afficherStories === 'function') afficherStories();
  if (ongletChatsActif === 'vip') { chargerCanauxPublicsEtVip().then(() => { if (typeof rafraichirApercusCanaux === 'function') rafraichirApercusCanaux(true).catch(() => {}); }).catch(() => {}); }
}
window.basculerOngletChats = basculerOngletChats;

const origRechercherChatsBoutique = rechercherChats;
rechercherChats = function (txt) {
  if (ongletChatsActif === 'boutiques') {
    afficherApercuArticlesRecents(txt);
    afficherListeBoutiquesPro(txt);
    return;
  }
  if (ongletChatsActif === 'vip') {
    afficherListeCanaux(txt);
    return;
  }
  return origRechercherChatsBoutique(txt);
};

function filtrerBoutiquesCategorie(cat) {
  categorieBoutiqueFiltre = String(cat || '');
  document.querySelectorAll('#boutiquesFiltresCat .cat-pill').forEach(b => {
    b.classList.toggle('actif', b.dataset.cat === categorieBoutiqueFiltre);
  });
  const q = document.getElementById('rechChats')?.value || '';
  afficherApercuArticlesRecents(q);
  afficherListeBoutiquesPro(q);
}
window.filtrerBoutiquesCategorie = filtrerBoutiquesCategorie;

async function chargerBoutiquesPro() {
  const box = document.getElementById('listeBoutiquesPro');
  if (box && !boutiquesProCache.length) {
    box.innerHTML = '<div class="boutiques-vide"><span class="material-icons">storefront</span><p>Chargement des Boutiques Pro…</p></div>';
  }
  const map = new Map();
  (utilisateurs || []).forEach(u => {
    if (u?.isPro) {
      const id = u.uid || u.uidLocal;
      if (id) map.set(id, u);
    }
  });
  if (window.ivoireDataSync?.enabled && typeof window.ivoireDataSync.listProShops === 'function') {
    try {
      const [shopsRes, prodsRes] = await Promise.allSettled([
        window.ivoireDataSync.listProShops(60),
        typeof window.ivoireDataSync.listRecentShopProducts === 'function' ? window.ivoireDataSync.listRecentShopProducts(24) : Promise.resolve([])
      ]);
      const remoteShops = shopsRes.status === 'fulfilled' && Array.isArray(shopsRes.value) ? shopsRes.value : [];
      remoteShops.forEach(p => {
        map.set(p.uid, {
          uid: p.uid,
          uidLocal: p.uid,
          nom: p.displayName || 'Boutique Pro',
          proShopId: p.proShopId || p.uid,
          proShopName: p.proShopName || '',
          proShopAvatar: p.proShopAvatar || '',
          proShopPhone: p.proShopPhone || '',
          pseudo: p.pseudo || '',
          photoURL: p.photoURL || '',
          bio: p.bio || '',
          tel: p.tel || '',
          email: p.email || '',
          isPro: true,
          proCategory: p.proCategory || '',
          proLocation: p.proLocation || '',
          proCountry: p.proCountry || '',
          proDeliveryScope: p.proDeliveryScope || 'local',
          proHours: p.proHours || '',
          proDescription: p.proDescription || '',
          proCurrency: p.proCurrency || 'XOF',
          proPaymentMethods: Array.isArray(p.proPaymentMethods) ? p.proPaymentMethods : [],
          proPaymentLink: p.proPaymentLink || '',
          proSalesTerms: p.proSalesTerms || ''
        });
      });
      let recentProds = prodsRes.status === 'fulfilled' && Array.isArray(prodsRes.value) ? prodsRes.value : [];
      if (!recentProds.length && map.size && typeof window.ivoireDataSync.listShopProducts === 'function') {
        const shopIds = Array.from(map.keys()).slice(0, 10);
        const perShop = await Promise.allSettled(shopIds.map(id => window.ivoireDataSync.listShopProducts(id)));
        recentProds = perShop
          .filter(r => r.status === 'fulfilled' && Array.isArray(r.value))
          .flatMap(r => r.value)
          .filter(p => p && p.inStock !== false);
      }
      articlesRecentsCache = recentProds;
    } catch (_) {}
  } else if (map.size) {
    const localProds = [];
    map.forEach((_, id) => {
      try {
        const arr = JSON.parse(localStorage.getItem('ivoirechat-mes-produits:' + id) || '[]') || [];
        arr.forEach(p => { if (p && p.inStock !== false) localProds.push(p); });
      } catch (_) {}
    });
    articlesRecentsCache = localProds;
  }
  boutiquesProCache = Array.from(map.values());
  const q = document.getElementById('rechChats')?.value || '';
  afficherApercuArticlesRecents(q);
  afficherListeBoutiquesPro(q);
}
window.chargerBoutiquesPro = chargerBoutiquesPro;

function afficherApercuArticlesRecents(filtre = '') {
  const wrap = document.getElementById('apercuArticlesRecents');
  const vue = document.getElementById('vueBoutiquesPro');
  if (!wrap) return;
  const q = String(filtre || '').trim().toLowerCase();
  const catF = String(categorieBoutiqueFiltre || '').toLowerCase();
  const shopMap = new Map(); (boutiquesProCache || []).forEach(b => { if (b?.proShopId) shopMap.set(b.proShopId, b); if (b?.uid && !shopMap.has(b.uid)) shopMap.set(b.uid, b); if (b?.uidLocal && !shopMap.has(b.uidLocal)) shopMap.set(b.uidLocal, b); });
  const items = (articlesRecentsCache || []).filter(p => {
    const sh = shopMap.get(p.shopId) || shopMap.get(p.ownerUid) || {};
    if (!sh) return false;
    if (p.isHidden === true) return false;
    if (filtrePromosBoutiquesActif) {
      const enPromo = typeof estPromoActiveProduit === 'function'
        ? estPromoActiveProduit(p)
        : (Number(p.promoPrice || 0) > 0 && Number(p.promoPrice) < Number(p.price || 0));
      if (!enPromo) return false;
    }
    if (catF && !String(sh.proCategory || '').toLowerCase().includes(catF)) return false;
    if (!q) return true;
    return [p.title, p.description, nomBoutiqueAffiche(sh), sh.proCategory]
      .some(v => String(v || '').toLowerCase().includes(q));
  }).slice(0, 16);
  if (!items.length) {
    wrap.classList.remove('cache');
    vue?.classList.remove('avec-produits');
    wrap.innerHTML = `<div class="ic-section-heading apercu-titre">
        <div><span class="ic-eyebrow">SÉLECTION DU MOMENT</span><h3>Articles à découvrir</h3></div>
        <span class="ic-section-caption">Touchez pour voir la boutique</span>
      </div>
      <div class="boutiques-vide" style="margin:0 13px 12px;padding:18px 14px;border-radius:16px;background:rgba(255,122,0,.06);border:1px dashed rgba(255,122,0,.28);">
        <span class="material-icons">shopping_bag</span>
        <b>${filtrePromosBoutiquesActif ? 'Aucune offre en réduction pour le moment' : (catF || q ? 'Aucun article trouvé pour ce filtre' : 'Aucun article en stock pour le moment')}</b>
        <small>${catF || q ? 'Essaie une autre catégorie ou recherche.' : 'Les vendeurs n’ont pas encore publié d’articles en stock. Tu peux explorer les boutiques ci-dessous.'}</small>
      </div>`;
    return;
  }
  wrap.classList.remove('cache');
  vue?.classList.add('avec-produits');
  wrap.innerHTML = `<div class="ic-section-heading apercu-titre">
      <div><span class="ic-eyebrow">SÉLECTION DU MOMENT</span><h3>Articles à découvrir</h3></div>
      <span class="ic-section-caption">Touchez pour voir la boutique</span>
    </div>
    <div class="apercu-grille-produits">${items.map(p => {
      const sh = shopMap.get(p.shopId) || shopMap.get(p.ownerUid) || {};
      const devise = sh.proCurrency || deviseBoutiqueUtilisateur(sh);
      const enPromo = typeof estPromoActiveProduit === 'function' ? estPromoActiveProduit(p) : (Number(p.promoPrice || 0) > 0 && Number(p.promoPrice) < Number(p.price || 0));
      const baseP = Number(p.price || 0);
      const oldP = enPromo ? baseP : Number(p.oldPrice || p.comparePrice || 0);
      const nowP = enPromo ? (typeof prixEffectifProduit === 'function' ? prixEffectifProduit(p) : Number(p.promoPrice || baseP)) : baseP;
      const pct = enPromo && typeof pourcentagePromoProduit === 'function' ? pourcentagePromoProduit(p) : (oldP > nowP && nowP > 0 ? Math.round((1 - nowP / oldP) * 100) : 0);
      const epuise = typeof estEpuiseProduit === 'function' ? estEpuiseProduit(p) : (p.inStock === false || (p.stockQty !== null && p.stockQty !== undefined && Number(p.stockQty) <= 0));
      const stockLow = !epuise && p.stockQty !== null && p.stockQty !== undefined && Number(p.stockQty) > 0 && Number(p.stockQty) <= Math.max(1, Number(p.lowStockAlert || 3));
      return `<article class="carte-article-vedette" onclick="ouvrirBoutiquePro('${echapperHTML(p.shopId || p.ownerUid)}')">
        <div class="vedette-img-wrap">
          ${pct > 0 ? `<span class="vedette-promo-badge">-${pct}%</span>` : ''}
          ${epuise ? `<span class="vedette-stock-badge is-out">Épuisé</span>` : (stockLow ? `<span class="vedette-stock-badge is-low">Plus que ${Number(p.stockQty)}</span>` : '')}
          ${sh.proCountry ? `<span class="vedette-flag-badge" title="${echapperHTML(sh.proCountry)}">${drapeauPourPays(sh.proCountry)}</span>` : ''}
          ${p.imageUrl ? `<img src="${echapperHTML(p.imageUrl)}" alt="${echapperHTML(p.title)}" loading="lazy"/>` : '<div class="vedette-img-vide"><span class="material-icons">shopping_bag</span></div>'}
        </div>
        <div class="vedette-infos">
          <b class="vedette-titre">${echapperHTML(p.title)}</b>
          <div class="vedette-prix-ligne">
            <span class="vedette-prix-now">${echapperHTML((window.djeliFormaterPrixEnDevise ? window.djeliFormaterPrixEnDevise(nowP, devise) : formaterPrixDevise(nowP, devise)))}</span>
            ${oldP > nowP ? `<span class="vedette-prix-ancien">${echapperHTML((window.djeliFormaterPrixEnDevise ? window.djeliFormaterPrixEnDevise(oldP, devise) : formaterPrixDevise(oldP, devise)))}</span>` : ''}
          </div>
          <div class="vedette-boutique"><span class="material-icons">verified</span><span>${echapperHTML(nomBoutiqueAffiche(sh))}</span></div>
        </div>
      </article>`;
    }).join('')}</div>
    <div class="ic-section-heading apercu-boutiques-titre">
      <div><span class="ic-eyebrow">VENDEURS PARTENAIRES</span><h3>Boutiques vérifiées</h3></div>
      <span class="ic-section-caption">${boutiquesProCache.length} boutique${boutiquesProCache.length > 1 ? 's' : ''}</span>
    </div>`;
}

function afficherListeBoutiquesPro(filtre = '') {
  const box = document.getElementById('listeBoutiquesPro');
  if (!box) return;
  const q = String(filtre || '').trim().toLowerCase();
  const catF = String(categorieBoutiqueFiltre || '').toLowerCase();
  const liste = (boutiquesProCache || []).filter(b => {
    if (catF && !String(b.proCategory || '').toLowerCase().includes(catF)) return false;
    if (!q) return true;
    return [nomBoutiqueAffiche(b), b.nom, b.proCategory, b.proCountry, b.proLocation, b.proDescription, b.pseudo, b.proCurrency]
      .some(v => String(v || '').toLowerCase().includes(q));
  });
  // Ne pas marquer les canaux comme lus depuis l'onglet Boutiques
  if (typeof actualiserTousLesBadges === 'function') actualiserTousLesBadges();
  if (!liste.length) {
    box.innerHTML = `<div class="boutiques-vide"><span class="material-icons">storefront</span><b>Aucune Boutique Pro disponible</b><small>${catF ? 'Aucun commerce dans cette catégorie pour le moment.' : 'Les Boutiques Pro vérifiées apparaîtront ici dès qu’elles seront publiées.'}</small></div>`;
    return;
  }
  box.innerHTML = liste.map(b => {
    const uid = b.uid || b.uidLocal || '';
    const nom = nomBoutiqueAffiche(b);
    const cat = b.proCategory || 'Commerce vérifié';
    const pays = String(b.proCountry || '').trim();
    const flag = pays ? drapeauPourPays(pays) + ' ' : '';
    const lieu = flag + ([b.proLocation, pays].filter(Boolean).join(', ') || 'International');
    const intl = '';
    const horaires = b.proHours || 'Ouvert';
    const devise = libelleDevisePro(b.proCurrency || 'XOF');
    return `<article class="carte-boutique-pro" onclick="ouvrirBoutiquePro('${echapperHTML(uid)}')">
      ${avatarBoutiqueHTML(b, nom, 'avatar-boutique-liste')}
      <div class="carte-boutique-infos">
        <div class="carte-boutique-titre"><b>${echapperHTML(nom)}</b>${badgeProHTML({ isPro: true })}</div>
        <span class="carte-boutique-cat">${echapperHTML(cat)} · ${echapperHTML(devise)}</span>
        <small>${echapperHTML(lieu)}${echapperHTML(intl)} • ${echapperHTML(horaires)}</small>
      </div>
      <span class="carte-boutique-cta">Voir</span>
    </article>`;
  }).join('');
}

function allerMaBoutiquePro() {
  aller('profil');
  ouvrirRubriqueProfil('boutique');
}
window.allerMaBoutiquePro = allerMaBoutiquePro;


function majKpisBoutiquePro() {
  const artEl = document.getElementById('proKpiArticles');
  const cmdEl = document.getElementById('proKpiCommandes');
  const venEl = document.getElementById('proKpiVentes');
  const stEl = document.getElementById('proKpiStatut');
  const sw = document.getElementById('proActifSwitch');
  if (artEl) artEl.textContent = String((mesProduitsProCache || []).length);
  const _cmdsActives = (commandesRecuesCache || []).filter(c => String(c?.status || '').toLowerCase() !== 'cancelled');
  if (cmdEl) cmdEl.textContent = String(_cmdsActives.length);
  if (venEl) {
    const total = _cmdsActives
      .filter(c => String(c?.status || '').toLowerCase() === 'delivered')
      .reduce((acc, c) => acc + (Number(c.totalAmount) || 0), 0);
    const moi = utilisateurs.find(u => estMonCompteUtilisateur(u)) || {};
    const dev = document.getElementById('proDeviseInput')?.value || deviseBoutiqueUtilisateur(moi);
    venEl.textContent = window.djeliMontantBoutique?.(total) || ((typeof getDeviseAffichage === 'function' && getDeviseAffichage() !== 'XOF' && dev === 'XOF') ? formaterMontantCompte(total) : (typeof formaterPrixDevise === 'function' ? formaterPrixDevise(total, dev) : (total + ' F')));
  }
  if (stEl && sw) stEl.textContent = sw.checked ? 'Vérifiée' : 'En pause';
}
window.majKpisBoutiquePro = majKpisBoutiquePro;

let filtreMesCanauxDashMode = 'tous';
function filtrerMesCanauxDash(mode, btn) {
  filtreMesCanauxDashMode = mode || 'tous';
  document.querySelectorAll('#canauxDashFiltres .ic-dash-pill').forEach(b => b.classList.toggle('actif', b === btn));
  if (typeof chargerMesCanauxProfil === 'function') chargerMesCanauxProfil(true);
}
window.filtrerMesCanauxDash = filtrerMesCanauxDash;

function basculerSousOngletPro(onglet) {
  if (onglet !== 'infos' && document.getElementById('reglage-boutique')?.classList.contains('vue-liste')) afficherVueBoutiquesDjeli(false);
  const mode = ['catalogue', 'commandes', 'messages'].includes(onglet) ? onglet : 'infos';
  document.getElementById('tabProInfos')?.classList.toggle('actif', mode === 'infos');
  document.getElementById('tabProCatalogue')?.classList.toggle('actif', mode === 'catalogue');
  document.getElementById('tabProCommandes')?.classList.toggle('actif', mode === 'commandes');
  document.getElementById('tabProMessages')?.classList.toggle('actif', mode === 'messages');
  document.getElementById('proPanneauInfos')?.classList.toggle('cache', mode !== 'infos');
  document.getElementById('proPanneauCatalogue')?.classList.toggle('cache', mode !== 'catalogue');
  document.getElementById('proPanneauCommandes')?.classList.toggle('cache', mode !== 'commandes');
  document.getElementById('proPanneauMessages')?.classList.toggle('cache', mode !== 'messages');
  if (mode === 'catalogue') chargerMesProduitsPro();
  if (mode === 'commandes') chargerCommandesRecuesPro();
  if (mode === 'messages') chargerMessagesClientsPro();
}
window.basculerSousOngletPro = basculerSousOngletPro;


function obtenirOuCreerShopIdPro() {
  const uid = uidCompteActif();
  const moi = utilisateurs.find(u => estMonCompteUtilisateur(u));
  const local = lireBoutiqueLocale(uid) || {};
  let sid = String(moi?.proShopId || local.proShopId || '').trim();
  if (!sid && uid) {
    sid = (typeof crypto !== 'undefined' && crypto.randomUUID) ? crypto.randomUUID() : ('shop-' + uid);
    if (moi) moi.proShopId = sid;
    sauverBoutiqueLocale(uid, { ...local, proShopId: sid });
  }
  return sid || uid;
}
function majLienBoutiqueProInput() {
  const inp = document.getElementById('proLienBoutiqueInput');
  const sid = obtenirOuCreerShopIdPro();
  if (inp && sid) {
    inp.value = `https://ismoss990-web.github.io/IvoireChat/?boutique=${encodeURIComponent(sid)}`;
  }
}
function copierLienBoutiquePro() {
  majLienBoutiqueProInput();
  const val = document.getElementById('proLienBoutiqueInput')?.value || '';
  if (!val) return;
  if (navigator.clipboard?.writeText) {
    navigator.clipboard.writeText(val).then(() => afficherToastIvoire('Lien de ta Boutique Pro copié !', 'success')).catch(() => afficherToastIvoire(val, 'info'));
  } else {
    afficherToastDjeli(val);
  }
}
window.copierLienBoutiquePro = copierLienBoutiquePro;

async function chargerRubriqueBoutiquePro() {
  majLienBoutiqueProInput();
  const uid = uidCompteActif();
  const moi = utilisateurs.find(u => estMonCompteUtilisateur(u)) || {};
  const local = lireBoutiqueLocale(uid) || {};
  const isPro = moi.isPro !== undefined ? !!moi.isPro : !!local.isPro;
  const sw = document.getElementById('proActifSwitch');
  if (sw) sw.checked = isPro;
  const setVal = (id, v) => { const el = document.getElementById(id); if (el) el.value = v || ''; };
  setVal('proNomBoutiqueInput', moi.proShopName || local.proShopName || '');
  setVal('proTelephoneInput', moi.proShopPhone || local.proShopPhone || '');
  proAvatarFileTemp = null;
  const avInpReset = document.getElementById('proAvatarInput');
  if (avInpReset) avInpReset.value = '';
  const avPreview = document.getElementById('proAvatarApercu');
  const avUrl = moi.proShopAvatar || local.proShopAvatar || '';
  if (avPreview) {
    if (avUrl) { avPreview.innerHTML = `<img src="${echapperHTML(avUrl)}" alt="Logo boutique"/><span>Logo actuel de la boutique</span>`; avPreview.classList.remove('cache'); }
    else { avPreview.classList.add('cache'); avPreview.innerHTML = ''; }
  }
  setVal('proCategorieInput', moi.proCategory || local.proCategory || '');
  setVal('proPaysInput', moi.proCountry || local.proCountry || '');
  setVal('proLivraisonInput', moi.proDeliveryScope || local.proDeliveryScope || 'local');
  setVal('proLocalisationInput', moi.proLocation || local.proLocation || '');
  setVal('proHorairesInput', moi.proHours || local.proHours || '');
  setVal('proDescriptionInput', moi.proDescription || local.proDescription || '');
  setVal('proConditionsVenteInput', moi.proSalesTerms || local.proSalesTerms || '');
  setVal('proDeviseInput', moi.proCurrency || local.proCurrency || 'XOF');
  setVal('proLienPaiementInput', moi.proPaymentLink || local.proPaymentLink || '');
  appliquerPaiementsCochesPro(
    Array.isArray(moi.proPaymentMethods) && moi.proPaymentMethods.length
      ? moi.proPaymentMethods
      : (local.proPaymentMethods || [])
  );
  majLibelleDevisePro();
  decorerChipsPaiementsPro();
  const etat = document.getElementById('etatBoutiquePro');
  if (etat) etat.textContent = '';
  const etatProd = document.getElementById('etatProduitPro');
  if (etatProd) etatProd.textContent = '';
  basculerSousOngletPro('infos');
  await Promise.allSettled([chargerMesProduitsPro(), chargerCommandesRecuesPro()]);
  chargerMessagesClientsPro();
  actualiserCompteurBoutiquePro();
}
window.chargerRubriqueBoutiquePro = chargerRubriqueBoutiquePro;

function basculerEtatBoutiquePro(checked) {
  sauverBoutiquePro(true);
}
window.basculerEtatBoutiquePro = basculerEtatBoutiquePro;

let proAvatarFileTemp = null;
function previsualiserAvatarBoutiquePro(e) {
  const file = e?.target?.files?.[0];
  const box = document.getElementById('proAvatarApercu');
  proAvatarFileTemp = file || null;
  if (!box) return;
  if (!file) { box.classList.add('cache'); box.innerHTML = ''; return; }
  const url = URL.createObjectURL(file);
  box.innerHTML = `<img src="${url}" alt="Logo boutique"/><span>${echapperHTML(file.name)}</span>`;
  box.classList.remove('cache');
}
window.previsualiserAvatarBoutiquePro = previsualiserAvatarBoutiquePro;
function majIndicatifBoutiquePro() {
  try {
    const pVal = document.getElementById('proPaysInput')?.value || '';
    const dSel = document.getElementById('proDeviseInput');
    if (pVal && dSel) {
      dSel.value = devisePourPaysDjeli(pVal);
      if (typeof majLibelleDevisePro === 'function') majLibelleDevisePro();
    }
  } catch (_) {}
  const sel = document.getElementById('proPaysInput');
  const tel = document.getElementById('proTelephoneInput');
  const dev = document.getElementById('proDeviseInput');
  if (!sel) return;
  const dial = sel.options[sel.selectedIndex]?.getAttribute('data-dial') || '';
  if (tel && dial) tel.placeholder = `Ex : ${dial} 00 00 00 00`;
  if (dev && sel.value) {
    const r = reglePaysCinetPay(sel.value);
    if (Array.from(dev.options).some(o => o.value === r.currency)) {
      dev.value = r.currency;
      if (typeof majLibelleDevisePro === 'function') majLibelleDevisePro();
    }
  }
}
window.majIndicatifBoutiquePro = majIndicatifBoutiquePro;


async function sauverBoutiquePro(silent = false) {
  try { const d = document.getElementById('proDetailsPrincipale'); if (d && !silent) d.open = false; } catch (_) {}
  if (!demanderVerrouPaysSiNecessaire('créer ou gérer une boutique', () => sauverBoutiquePro())) return;
  const uid = uidCompteActif();
  const isPro = !!document.getElementById('proActifSwitch')?.checked;
  const proShopName = String(document.getElementById('proNomBoutiqueInput')?.value || '').trim();
  const proShopPhone = String(document.getElementById('proTelephoneInput')?.value || '').trim();
  const proShopId = obtenirOuCreerShopIdPro();
  const proCategory = String(document.getElementById('proCategorieInput')?.value || '').trim();
  const proCountry = String(document.getElementById('proPaysInput')?.value || '').trim();
  const proDeliveryScope = document.getElementById('proLivraisonInput')?.value === 'international' ? 'international' : 'local';
  const proLocation = String(document.getElementById('proLocalisationInput')?.value || '').trim();
  const proHours = String(document.getElementById('proHorairesInput')?.value || '').trim();
  const proDescription = String(document.getElementById('proDescriptionInput')?.value || '').trim();
  const proSalesTerms = String(document.getElementById('proConditionsVenteInput')?.value || '').trim();
  const proCurrency = String(document.getElementById('proDeviseInput')?.value || 'XOF').trim() || 'XOF';
  const proPaymentMethods = lirePaiementsCochesPro();
  let proPaymentLink = String(document.getElementById('proLienPaiementInput')?.value || '').trim();
  const etat = document.getElementById('etatBoutiquePro');

  if (proPaymentLink && !/^https?:\/\//i.test(proPaymentLink)) {
    proPaymentLink = 'https://' + proPaymentLink;
  }

  const moi = utilisateurs.find(u => estMonCompteUtilisateur(u));
  let proShopAvatar = moi?.proShopAvatar || (lireBoutiqueLocale(uid) || {}).proShopAvatar || '';
  if (proAvatarFileTemp) {
    try {
      if (window.ivoireDataSync?.enabled && typeof window.ivoireDataSync.uploadMedia === 'function') {
        const up = await window.ivoireDataSync.uploadMedia(uid, proAvatarFileTemp, 'shops');
        if (up?.url) proShopAvatar = up.url;
      } else {
        proShopAvatar = await new Promise(res => { const rd = new FileReader(); rd.onload = () => res(rd.result || ''); rd.onerror = () => res(''); rd.readAsDataURL(proAvatarFileTemp); });
      }
      proAvatarFileTemp = null;
    } catch (_) {}
  }
  if (moi) {
    moi.isPro = isPro;
    moi.proShopId = proShopId;
    moi.proShopName = proShopName;
    moi.proShopPhone = proShopPhone;
    moi.proShopAvatar = proShopAvatar;
    moi.proCategory = proCategory;
    moi.proCountry = proCountry;
    moi.proDeliveryScope = proDeliveryScope;
    moi.proLocation = proLocation;
    moi.proHours = proHours;
    moi.proDescription = proDescription;
    moi.proSalesTerms = proSalesTerms;
    moi.proCurrency = proCurrency;
    moi.proPaymentMethods = proPaymentMethods;
    moi.proPaymentLink = proPaymentLink;
    localStorage.setItem('ivoirechat-users', JSON.stringify(utilisateurs));
  }
  const shopAvFinal = proShopAvatar;
  sauverBoutiqueLocale(uid, { isPro, proShopId, proShopName, proShopPhone, proShopAvatar: shopAvFinal, proCategory, proCountry, proDeliveryScope, proLocation, proHours, proDescription, proSalesTerms, proCurrency, proPaymentMethods, proPaymentLink });
  majLienBoutiqueProInput();
  majLibelleDevisePro();

  if (window.ivoireDataSync?.enabled && uid) {
    try {
      await window.ivoireDataSync.saveProfile(uid, {
        displayName: monNom || moi?.nom || 'Utilisateur',
        isPro,
        proShopId,
        proShopName,
        proShopPhone,
        proShopAvatar: shopAvFinal,
        proCategory,
        proCountry,
        proDeliveryScope,
        proLocation,
        proHours,
        proDescription,
        proSalesTerms,
        proCurrency,
        proPaymentMethods,
        proPaymentLink
      });
      if (etat) etat.textContent = isPro ? 'Boutique Pro enregistrée et visible !' : 'Compte Pro désactivé.';
    } catch (e) {
      if (etat) etat.textContent = 'Enregistré localement (cloud : ' + (e?.message || 'vérifie la migration SQL') + ').';
    }
  } else if (etat && !silent) {
    etat.textContent = 'Boutique enregistrée sur cet appareil.';
  }
  afficherChats();
  afficherContacts();
  await chargerMesProduitsPro();
  if (ongletChatsActif === 'boutiques') chargerBoutiquesPro();
}
window.sauverBoutiquePro = sauverBoutiquePro;

function previsualiserPhotoProduitPro(e) {
  const file = e?.target?.files?.[0];
  const box = document.getElementById('proProduitPhotoApercu');
  proProduitPhotoFile = file || null;
  if (!box) return;
  if (!file) {
    box.classList.add('cache');
    box.innerHTML = '';
    return;
  }
  const url = URL.createObjectURL(file);
  box.innerHTML = `<img src="${url}" alt="Aperçu produit"/><span>${echapperHTML(file.name)}</span>`;
  box.classList.remove('cache');
}
window.previsualiserPhotoProduitPro = previsualiserPhotoProduitPro;

var proFiltreStockActif = 'tous';

function estPromoActiveProduit(p) {
  if (!p) return false;
  const base = Number(p.price) || 0;
  const promo = Number(p.promoPrice) || 0;
  if (!(promo > 0 && base > 0 && promo < base)) return false;
  if (p.promoEndsAt) {
    const endMs = new Date(p.promoEndsAt).getTime();
    if (!Number.isNaN(endMs) && endMs < Date.now()) return false;
  }
  return true;
}
function pourcentagePromoProduit(p) {
  if (!estPromoActiveProduit(p)) return 0;
  return Math.max(1, Math.min(99, Math.round((1 - Number(p.promoPrice) / Number(p.price)) * 100)));
}
function prixEffectifProduit(p) {
  return estPromoActiveProduit(p) ? Number(p.promoPrice) : (Number(p?.price) || 0);
}
function estEpuiseProduit(p) {
  if (!p) return true;
  if (p.inStock === false) return true;
  if (p.stockQty !== null && p.stockQty !== undefined && p.stockQty !== '' && Number(p.stockQty) <= 0) return true;
  return false;
}
function estStockFaibleProduit(p) {
  if (!p || estEpuiseProduit(p)) return false;
  if (p.stockQty === null || p.stockQty === undefined || p.stockQty === '') return false;
  const seuil = (p.lowStockAlert !== null && p.lowStockAlert !== undefined) ? Math.max(0, Number(p.lowStockAlert)) : 3;
  return Number(p.stockQty) <= seuil;
}

function majApercuPromoFormPro() {
  const hint = document.getElementById('proProduitPromoApercu');
  if (!hint) return;
  const base = parserPrixSaisi(document.getElementById('proProduitPrix')?.value || 0);
  const promo = parserPrixSaisi(document.getElementById('proProduitPromoPrix')?.value || 0);
  if (promo > 0 && base > 0 && promo < base) {
    hint.textContent = `−${Math.round((1 - promo / base) * 100)}%`;
  } else if (promo > 0 && base > 0 && promo >= base) {
    hint.textContent = '(doit être < prix)';
  } else {
    hint.textContent = '';
  }
}
window.majApercuPromoFormPro = majApercuPromoFormPro;

function filtrerCataloguePro(filtre, btn) {
  proFiltreStockActif = filtre || 'tous';
  document.querySelectorAll('#proStockFiltres button').forEach(b => b.classList.toggle('actif', b === btn || b.dataset.filtre === proFiltreStockActif));
  renderMesProduitsPro();
}
window.filtrerCataloguePro = filtrerCataloguePro;

function renderStatsStockPro(items, devise) {
  const box = document.getElementById('proStockStatsBar');
  if (!box) return;
  const total = items.length;
  const enPromo = items.filter(estPromoActiveProduit).length;
  const epuises = items.filter(estEpuiseProduit).length;
  const faibles = items.filter(estStockFaibleProduit).length;
  const masques = items.filter(p => p.isHidden).length;
  const valeurStock = items.reduce((acc, p) => {
    const qty = (p.stockQty !== null && p.stockQty !== undefined && p.stockQty !== '') ? Math.max(0, Number(p.stockQty)) : 0;
    return acc + (qty * prixEffectifProduit(p));
  }, 0);
  box.innerHTML = `
    <div class="stat-stock-item"><b>${total}</b><small>Articles</small></div>
    <div class="stat-stock-item is-promo"><b>${enPromo}</b><small>En promo</small></div>
    <div class="stat-stock-item is-warn"><b>${faibles}</b><small>Stock faible</small></div>
    <div class="stat-stock-item is-danger"><b>${epuises}</b><small>Épuisés</small></div>
    <div class="stat-stock-item is-muted"><b>${masques}</b><small>Masqués</small></div>
    <div class="stat-stock-item is-val"><b>${echapperHTML((window.djeliFormaterPrixEnDevise ? window.djeliFormaterPrixEnDevise(valeurStock, devise) : formaterPrixDevise(valeurStock, devise)))}</b><small>Valeur stock</small></div>
  `;
}

function renderMesProduitsPro() {
  const box = document.getElementById('listeMesProduitsPro');
  if (!box) return;
  const moi = utilisateurs.find(u => estMonCompteUtilisateur(u)) || {};
  const devise = (window.djeliShopActif?.currency) || document.getElementById('proDeviseInput')?.value || deviseBoutiqueUtilisateur(moi);
  const all = Array.isArray(mesProduitsProCache) ? mesProduitsProCache : [];
  renderStatsStockPro(all, devise);

  const q = String(document.getElementById('proRechCatalogue')?.value || '').trim().toLowerCase();
  const items = all.filter(p => {
    if (q && ![p.title, p.description, p.variants].some(v => String(v || '').toLowerCase().includes(q))) return false;
    if (proFiltreStockActif === 'en_stock') return !estEpuiseProduit(p);
    if (proFiltreStockActif === 'faible') return estStockFaibleProduit(p);
    if (proFiltreStockActif === 'epuise') return estEpuiseProduit(p);
    if (proFiltreStockActif === 'promo') return estPromoActiveProduit(p);
    if (proFiltreStockActif === 'masque') return !!p.isHidden;
    return true;
  });

  if (!items.length) {
    box.innerHTML = `<p class="reglage-sous-texte">${all.length ? 'Aucun article ne correspond à ce filtre.' : 'Aucun article publié pour le moment. Ajoute ton premier produit ci-dessus.'}</p>`;
    return;
  }
  box.innerHTML = items.map(p => {
    const promoOn = estPromoActiveProduit(p);
    const pct = pourcentagePromoProduit(p);
    const epuise = estEpuiseProduit(p);
    const faible = estStockFaibleProduit(p);
    const hasQty = p.stockQty !== null && p.stockQty !== undefined && p.stockQty !== '';
    const prixHtml = promoOn
      ? `<span class="mes-produits-prix">${echapperHTML((window.djeliFormaterPrixEnDevise ? window.djeliFormaterPrixEnDevise(p.promoPrice, devise) : formaterPrixDevise(p.promoPrice, devise)))}</span> <s class="prix-barre">${echapperHTML((window.djeliFormaterPrixEnDevise ? window.djeliFormaterPrixEnDevise(p.price, devise) : formaterPrixDevise(p.price, devise)))}</s> <span class="badge-promo-mini">−${pct}%</span>`
      : `<span class="mes-produits-prix">${echapperHTML((window.djeliFormaterPrixEnDevise ? window.djeliFormaterPrixEnDevise(p.price, devise) : formaterPrixDevise(p.price, devise)))}</span>`;
    const stockBadge = epuise
      ? '<span class="stock-pill is-danger">Épuisé</span>'
      : (faible ? `<span class="stock-pill is-warn">Stock faible (${p.stockQty})</span>` : (hasQty ? `<span class="stock-pill is-ok">Stock : ${p.stockQty}</span>` : '<span class="stock-pill is-ok">En stock</span>'));
    const hiddenBadge = p.isHidden ? '<span class="stock-pill is-muted">Masqué</span>' : '';
    const stepperHtml = hasQty
      ? `<div class="pro-stock-stepper"><button type="button" onclick="ajusterStockProduitPro('${echapperHTML(p.id)}',-1)">−</button><span>${p.stockQty}</span><button type="button" onclick="ajusterStockProduitPro('${echapperHTML(p.id)}',1)">+</button></div>`
      : '';
    return `
    <div class="mes-produits-carte ${p.isHidden ? 'est-masque' : ''} ${epuise ? 'est-epuise' : ''}">
      <div class="mes-produits-top">
        ${p.imageUrl ? `<img src="${echapperHTML(p.imageUrl)}" alt="${echapperHTML(p.title)}"/>` : '<div class="produit-thumb-vide"><span class="material-icons">inventory_2</span></div>'}
        <div class="mes-produits-infos">
          <b>${echapperHTML(p.title)}</b>
          <div class="mes-produits-prix-ligne">${prixHtml}</div>
          <div class="mes-produits-badges">${stockBadge}${hiddenBadge}${stepperHtml}</div>
          <small>${p.variants ? '🏷️ ' + echapperHTML(p.variants) : ''}${p.variants && p.description ? ' · ' : ''}${p.description ? echapperHTML(p.description) : ''}</small>
        </div>
      </div>
      <div class="mes-produits-actions">
        <button type="button" class="btn-mini-action" onclick="editerProduitBoutiquePro('${echapperHTML(p.id)}')"><span class="material-icons">edit</span> Modifier</button>
        <button type="button" class="btn-mini-action is-promo" onclick="configurerPromoProduitPro('${echapperHTML(p.id)}')"><span class="material-icons">local_offer</span> Promo</button>
        <button type="button" class="btn-mini-action" onclick="dupliquerProduitBoutiquePro('${echapperHTML(p.id)}')"><span class="material-icons">content_copy</span> Dupliquer</button>
        <button type="button" class="btn-mini-action" onclick="basculerVisibiliteProduitPro('${echapperHTML(p.id)}', ${p.isHidden ? 'false' : 'true'})">${p.isHidden ? 'Afficher' : 'Masquer'}</button>
        <button type="button" class="btn-mini-action" onclick="basculerStockProduitPro('${echapperHTML(p.id)}', ${epuise ? 'true' : 'false'})">${epuise ? 'Remettre en stock' : 'Épuisé'}</button>
        <button type="button" class="btn-mini-action danger" onclick="supprimerProduitBoutiquePro('${echapperHTML(p.id)}')"><span class="material-icons">delete_outline</span> Supprimer</button>
      </div>
    </div>`;
  }).join('');
}
window.renderMesProduitsPro = renderMesProduitsPro;

async function chargerMesProduitsPro() {
  const uid = uidCompteActif();
  const box = document.getElementById('listeMesProduitsPro');
  if (!box) return;
  let items = [];
  if (window.ivoireDataSync?.enabled && uid && typeof window.ivoireDataSync.listShopProducts === 'function') {
    try {
      items = await window.ivoireDataSync.listShopProducts(uid);
      localStorage.setItem('ivoirechat-mes-produits:' + uid, JSON.stringify(items));
    } catch (_) {
      try { items = JSON.parse(localStorage.getItem('ivoirechat-mes-produits:' + uid) || '[]') || []; } catch (_) { items = []; }
    }
  } else {
    try { items = JSON.parse(localStorage.getItem('ivoirechat-mes-produits:' + uid) || '[]') || []; } catch (_) { items = []; }
  }
  mesProduitsProCache = items;
  majKpisBoutiquePro();
  renderMesProduitsPro();
}
window.chargerMesProduitsPro = chargerMesProduitsPro;

function editerProduitBoutiquePro(productId) {
  const p = (mesProduitsProCache || []).find(x => String(x.id) === String(productId));
  if (!p) return;
  document.getElementById('proProduitEditId').value = p.id;
  document.getElementById('proProduitTitre').value = p.title || '';
  document.getElementById('proProduitPrix').value = p.price || 0;
  const promoEl = document.getElementById('proProduitPromoPrix');
  if (promoEl) promoEl.value = (p.promoPrice && Number(p.promoPrice) > 0) ? p.promoPrice : '';
  const qtyEl = document.getElementById('proProduitStockQty');
  if (qtyEl) qtyEl.value = (p.stockQty !== null && p.stockQty !== undefined) ? p.stockQty : '';
  const seuilEl = document.getElementById('proProduitSeuilAlerte');
  if (seuilEl) seuilEl.value = (p.lowStockAlert !== null && p.lowStockAlert !== undefined) ? p.lowStockAlert : 3;
  const finEl = document.getElementById('proProduitPromoFin');
  if (finEl) finEl.value = p.promoEndsAt ? String(p.promoEndsAt).slice(0, 10) : '';
  document.getElementById('proProduitDesc').value = p.description || '';
  const varEl = document.getElementById('proProduitVariantes');
  if (varEl) varEl.value = p.variants || '';
  majApercuPromoFormPro();
  document.getElementById('lblBtnProduitPro').textContent = 'Enregistrer la modification';
  document.getElementById('btnAnnulerEditProduitPro')?.classList.remove('cache');
  document.getElementById('proProduitTitre')?.focus();
}
window.editerProduitBoutiquePro = editerProduitBoutiquePro;

function annulerEditionProduitPro() {
  ['proProduitEditId', 'proProduitTitre', 'proProduitPrix', 'proProduitPromoPrix', 'proProduitStockQty', 'proProduitPromoFin', 'proProduitDesc', 'proProduitVariantes', 'proProduitPhotoInput'].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.value = '';
  });
  const seuilEl = document.getElementById('proProduitSeuilAlerte');
  if (seuilEl) seuilEl.value = '3';
  const hint = document.getElementById('proProduitPromoApercu');
  if (hint) hint.textContent = '';
  proProduitPhotoFile = null;
  const ap = document.getElementById('proProduitPhotoApercu');
  if (ap) { ap.classList.add('cache'); ap.innerHTML = ''; }
  const lbl = document.getElementById('lblBtnProduitPro');
  if (lbl) lbl.textContent = 'Ajouter au catalogue';
  document.getElementById('btnAnnulerEditProduitPro')?.classList.add('cache');
}
window.annulerEditionProduitPro = annulerEditionProduitPro;

async function ajouterProduitBoutiquePro() {
  const uid = uidCompteActif();
  const editId = String(document.getElementById('proProduitEditId')?.value || '').trim();
  const title = String(document.getElementById('proProduitTitre')?.value || '').trim();
  const price = window.djeliPrixSaisi(document.getElementById('proProduitPrix')?.value || 0);
  const rawPromo = String(document.getElementById('proProduitPromoPrix')?.value || '').trim();
  const promoPriceVal = rawPromo ? window.djeliPrixSaisi(rawPromo) : null;
  const rawQty = String(document.getElementById('proProduitStockQty')?.value ?? '').trim();
  const stockQty = rawQty !== '' ? Math.max(0, Math.round(Number(rawQty))) : null;
  const lowStockAlert = Math.max(0, Math.round(Number(document.getElementById('proProduitSeuilAlerte')?.value ?? 3)));
  const rawEnd = String(document.getElementById('proProduitPromoFin')?.value || '').trim();
  const promoEndsAt = rawEnd ? (rawEnd + 'T23:59:59Z') : null;
  const description = String(document.getElementById('proProduitDesc')?.value || '').trim();
  const variants = String(document.getElementById('proProduitVariantes')?.value || '').trim();
  const etat = document.getElementById('etatProduitPro');
  const btn = document.getElementById('btnAjouterProduitPro');

  if (!title) {
    if (etat) etat.textContent = 'Entre le nom du produit ou service.';
    return;
  }
  if (promoPriceVal !== null && promoPriceVal > 0 && basePromoInvalide(price, promoPriceVal)) {
    if (etat) etat.textContent = 'Le prix promo doit être inférieur au prix normal.';
    return;
  }
  const promoPrice = (promoPriceVal && promoPriceVal > 0) ? promoPriceVal : null;
  const inStock = stockQty === null ? true : stockQty > 0;
  if (btn) btn.disabled = true;
  if (etat) etat.textContent = editId ? 'Modification en cours…' : 'Publication en cours…';
  try {
    let imageUrl = undefined;
    if (proProduitPhotoFile && window.ivoireDataSync?.enabled && typeof window.ivoireDataSync.uploadMedia === 'function') {
      const up = await window.ivoireDataSync.uploadMedia(uid, proProduitPhotoFile, 'shop');
      imageUrl = up?.url || '';
    }
    if (editId) {
      if (window.ivoireDataSync?.enabled && typeof window.ivoireDataSync.updateShopProduct === 'function') {
        const patch = { title, price, promoPrice, promoEndsAt, stockQty, lowStockAlert, inStock, description, variants };
        if (imageUrl !== undefined) patch.imageUrl = imageUrl;
        await window.ivoireDataSync.updateShopProduct(editId, uid, patch);
      } else {
        const list = JSON.parse(localStorage.getItem('ivoirechat-mes-produits:' + uid) || '[]') || [];
        const target = list.find(x => String(x.id) === editId);
        if (target) Object.assign(target, { title, price, promoPrice, promoEndsAt, stockQty, lowStockAlert, inStock, description, variants });
        localStorage.setItem('ivoirechat-mes-produits:' + uid, JSON.stringify(list));
      }
      annulerEditionProduitPro();
      if (etat) etat.textContent = 'Article modifié !';
    } else {
      if (window.ivoireDataSync?.enabled && typeof window.ivoireDataSync.createShopProduct === 'function') {
        await window.ivoireDataSync.createShopProduct(uid, { title, price, promoPrice, promoEndsAt, stockQty, lowStockAlert, description, variants, imageUrl: imageUrl || '', inStock });
      } else {
        const list = JSON.parse(localStorage.getItem('ivoirechat-mes-produits:' + uid) || '[]') || [];
        list.unshift({ id: 'prod-' + Date.now(), ownerUid: uid, title, price, promoPrice, promoEndsAt, stockQty, lowStockAlert, isHidden: false, description, variants, imageUrl: imageUrl || '', inStock });
        localStorage.setItem('ivoirechat-mes-produits:' + uid, JSON.stringify(list));
      }
      annulerEditionProduitPro();
      if (etat) etat.textContent = 'Article ajouté au catalogue !';
    }
    await chargerMesProduitsPro();
  } catch (e) {
    if (etat) etat.textContent = 'Erreur : ' + (e?.message || 'opération impossible.');
  } finally {
    if (btn) btn.disabled = false;
  }
}
function basePromoInvalide(base, promo) { return Number(promo) >= Number(base) || Number(base) <= 0; }
window.ajouterProduitBoutiquePro = ajouterProduitBoutiquePro;

function afficherToastIvoire(msg, type = 'info') {
  let box = document.getElementById('ivoireToast');
  if (!box) {
    box = document.createElement('div');
    box.id = 'ivoireToast';
    box.className = 'ivoire-toast cache';
    document.body.appendChild(box);
  }
  box.textContent = String(msg || '');
  box.className = 'ivoire-toast is-' + (type || 'info');
  clearTimeout(window._ivoireToastTimer);
  const duree = Math.min(5500, Math.max(2800, String(msg || '').length * 55));
  window._ivoireToastTimer = setTimeout(() => {
    box.classList.add('cache');
  }, duree);
}
window.afficherToastIvoire = afficherToastIvoire;

let _ivoireConfirmCb = null;
function ouvrirConfirmationIvoire(titre, message, labelOk, cb) {
  const modal = document.getElementById('popupConfirmationIvoire');
  if (!modal) { if (typeof cb === 'function') cb(); return; }
  document.getElementById('confirmIvoireTitre').textContent = titre || 'Confirmation';
  document.getElementById('confirmIvoireMsg').textContent = message || '';
  document.getElementById('confirmIvoireBtnOk').textContent = labelOk || 'Confirmer';
  _ivoireConfirmCb = cb;
  modal.classList.remove('cache');
}
function fermerConfirmationIvoire(valider = false) {
  document.getElementById('popupConfirmationIvoire')?.classList.add('cache');
  const cb = _ivoireConfirmCb;
  const cancelCb = window._confirmAsyncCancel;
  _ivoireConfirmCb = null;
  window._confirmAsyncCancel = null;
  if (valider && typeof cb === 'function') cb();
  else if (!valider && typeof cancelCb === 'function') cancelCb();
}
function confirmerIvoireAsync(titre, message, labelOk = 'Confirmer') {
  return new Promise((resolve) => {
    const modal = document.getElementById('popupConfirmationIvoire');
    if (!modal) { resolve(false); return; }
    document.getElementById('confirmIvoireTitre').textContent = titre || 'Confirmation';
    document.getElementById('confirmIvoireMsg').textContent = message || '';
    document.getElementById('confirmIvoireBtnOk').textContent = labelOk || 'Confirmer';
    _ivoireConfirmCb = () => resolve(true);
    const oldFermer = window._confirmAsyncCancel;
    window._confirmAsyncCancel = () => resolve(false);
    modal.classList.remove('cache');
  });
}
window.ouvrirConfirmationIvoire = ouvrirConfirmationIvoire;
window.confirmerIvoireAsync = confirmerIvoireAsync;
window.fermerConfirmationIvoire = fermerConfirmationIvoire;

let _ivoireSaisieCb = null;
function ouvrirSaisieIvoire(titre, message, placeholder, valeurInit, labelOk, onValider, extraBtn) {
  const modal = document.getElementById('popupSaisieIvoire');
  if (!modal) return;
  document.getElementById('saisieIvoireTitre').textContent = titre || 'Saisie';
  const msgEl = document.getElementById('saisieIvoireMsg');
  if (msgEl) { msgEl.textContent = message || ''; msgEl.classList.toggle('cache', !message); }
  const inp = document.getElementById('saisieIvoireInput');
  if (inp) {
    inp.placeholder = placeholder || '';
    inp.value = valeurInit || '';
  }
  const errEl = document.getElementById('saisieIvoireErr');
  if (errEl) { errEl.textContent = ''; errEl.classList.add('cache'); }
  const okBtn = document.getElementById('saisieIvoireBtnOk');
  if (okBtn) okBtn.textContent = labelOk || 'Valider';
  const exBtn = document.getElementById('saisieIvoireBtnExtra');
  if (exBtn) {
    if (extraBtn && extraBtn.label && typeof extraBtn.onClick === 'function') {
      exBtn.textContent = extraBtn.label;
      exBtn.classList.remove('cache');
      exBtn.onclick = () => { fermerSaisieIvoire(); extraBtn.onClick(); };
    } else {
      exBtn.classList.add('cache');
      exBtn.onclick = null;
    }
  }
  _ivoireSaisieCb = onValider;
  modal.classList.remove('cache');
  setTimeout(() => inp?.focus(), 80);
}
function fermerSaisieIvoire() {
  document.getElementById('popupSaisieIvoire')?.classList.add('cache');
  _ivoireSaisieCb = null;
}
function validerSaisieIvoire() {
  const inp = document.getElementById('saisieIvoireInput');
  const val = String(inp?.value || '');
  const cb = _ivoireSaisieCb;
  if (typeof cb === 'function') {
    const res = cb(val);
    if (res === false) return;
  }
  fermerSaisieIvoire();
}
function showSaisieErrIvoire(msg) {
  const errEl = document.getElementById('saisieIvoireErr');
  if (errEl) { errEl.textContent = String(msg || ''); errEl.classList.remove('cache'); }
}
window.ouvrirSaisieIvoire = ouvrirSaisieIvoire;
window.fermerSaisieIvoire = fermerSaisieIvoire;
window.validerSaisieIvoire = validerSaisieIvoire;
window.showSaisieErrIvoire = showSaisieErrIvoire;

// Remplace les afficherToastDjeli() natifs résiduels par le toast professionnel DjeliBox
function _classerTypeToastIvoire(msg) {
  const s = String(msg || '').toLowerCase();
  if (/(erreur|impossible|invalide|refus|introuvable|manquant|échec|echec|désactiv|indisponible|trop volumineux|limite|incorrect)/.test(s)) return 'error';
  if (/(copié|copie|envoyé|enregistré|supprimé|appliqué|ajouté|mis à jour|prêt|succès|réussi|nettoyé|créé|activé|bloqué|débloqué)/.test(s)) return 'success';
  return 'info';
}
try {
  window._nativeAlertFallback = window.alert;
  window.alert = function (msg) {
    if (typeof afficherToastIvoire === 'function') {
      afficherToastIvoire(String(msg == null ? '' : msg).replace(/\n+/g, ' • '), _classerTypeToastIvoire(msg));
    }
  };
} catch (_) {}

async function ajusterStockProduitPro(productId, delta) {
  const uid = uidCompteActif();
  const p = (mesProduitsProCache || []).find(x => String(x.id) === String(productId));
  if (!p) return;
  const cur = (p.stockQty !== null && p.stockQty !== undefined) ? Number(p.stockQty) : 0;
  const next = Math.max(0, cur + Number(delta || 0));
  try {
    if (window.ivoireDataSync?.enabled && typeof window.ivoireDataSync.updateShopProduct === 'function') {
      await window.ivoireDataSync.updateShopProduct(productId, uid, { stockQty: next, inStock: next > 0 });
    }
    await chargerMesProduitsPro();
    afficherToastIvoire(`Stock mis à jour : ${next}`, 'success');
  } catch (e) { afficherToastIvoire(e?.message || 'Impossible de mettre à jour le stock.', 'error'); }
}
window.ajusterStockProduitPro = ajusterStockProduitPro;

let _promoEditProductId = null;
function configurerPromoProduitPro(productId) {
  const p = (mesProduitsProCache || []).find(x => String(x.id) === String(productId));
  if (!p) return;
  _promoEditProductId = productId;
  const modal = document.getElementById('popupPromoProduitPro');
  if (!modal) return;
  document.getElementById('promoModalProduitNom').textContent = p.title || 'Article';
  const base = Number(p.price || 0);
  const moi = utilisateurs.find(u => estMonCompteUtilisateur(u)) || {};
  const dev = (window.djeliShopActif?.currency) || deviseBoutiqueUtilisateur(moi);
  document.getElementById('promoModalPrixNormal').textContent = (window.djeliFormaterPrixEnDevise ? window.djeliFormaterPrixEnDevise(base, dev) : formaterPrixDevise(base, dev));
  const inp = document.getElementById('promoModalSaisie');
  inp.value = estPromoActiveProduit(p) ? String(p.promoPrice) : '';
  const btnRetirer = document.getElementById('promoModalBtnRetirer');
  if (btnRetirer) btnRetirer.classList.toggle('cache', !estPromoActiveProduit(p));
  majApercuPromoModal();
  modal.classList.remove('cache');
  setTimeout(() => inp.focus(), 80);
}
function fermerPromoProduitModal() {
  document.getElementById('popupPromoProduitPro')?.classList.add('cache');
  _promoEditProductId = null;
}
function calculerPromoDepuisSaisie(basePrice, raw) {
  const clean = String(raw || '').trim();
  if (!clean) return { empty: true, price: null, pct: 0 };
  if (clean.endsWith('%')) {
    const pct = parseFloat(clean.slice(0, -1).replace(',', '.'));
    if (!(pct > 0 && pct < 100)) return { error: 'Pourcentage invalide (entre 1% et 99%).' };
    const price = Math.max(1, Math.round(basePrice * (1 - pct / 100)));
    return { price, pct: Math.round(pct) };
  }
  const val = parserPrixSaisi(clean);
  if (!(val > 0 && val < basePrice)) {
    return { error: 'Le prix promo doit être strictement inférieur au prix normal.' };
  }
  return { price: val, pct: Math.round((1 - val / basePrice) * 100) };
}
function majApercuPromoModal() {
  const p = (mesProduitsProCache || []).find(x => String(x.id) === String(_promoEditProductId));
  const out = document.getElementById('promoModalApercu');
  if (!p || !out) return;
  const raw = document.getElementById('promoModalSaisie')?.value || '';
  const base = Number(p.price || 0);
  const res = calculerPromoDepuisSaisie(base, raw);
  if (res.empty) {
    out.textContent = 'Entre un nouveau prix (ex. 12000) ou un pourcentage (ex. 20%).';
    out.className = 'promo-modal-apercu';
  } else if (res.error) {
    out.textContent = res.error;
    out.className = 'promo-modal-apercu is-err';
  } else {
    const moi = utilisateurs.find(u => estMonCompteUtilisateur(u)) || {};
    const dev = (window.djeliShopActif?.currency) || deviseBoutiqueUtilisateur(moi);
    out.textContent = `Nouveau prix : ${(window.djeliFormaterPrixEnDevise ? window.djeliFormaterPrixEnDevise(res.price, dev) : formaterPrixDevise(res.price, dev))} (−${res.pct}%)`;
    out.className = 'promo-modal-apercu is-ok';
  }
}
async function validerPromoProduitModal(retirer = false) {
  const uid = uidCompteActif();
  const productId = _promoEditProductId;
  const p = (mesProduitsProCache || []).find(x => String(x.id) === String(productId));
  if (!p || !uid) return;
  let promoPrice = null;
  if (!retirer) {
    const raw = document.getElementById('promoModalSaisie')?.value || '';
    const res = calculerPromoDepuisSaisie(Number(p.price || 0), raw);
    if (res.error) { afficherToastIvoire(res.error, 'error'); return; }
    if (res.empty) { promoPrice = null; } else { promoPrice = res.price; }
  }
  try {
    await window.ivoireDataSync.updateShopProduct(productId, uid, { promoPrice });
    fermerPromoProduitModal();
    await chargerMesProduitsPro();
    if (typeof chargerBoutiquesPro === 'function') chargerBoutiquesPro().catch(() => {});
    afficherToastIvoire(promoPrice ? 'Réduction appliquée !' : 'Réduction retirée.', 'success');
  } catch (e) { afficherToastIvoire(e?.message || 'Impossible de modifier la promo.', 'error'); }
}
window.configurerPromoProduitPro = configurerPromoProduitPro;
window.fermerPromoProduitModal = fermerPromoProduitModal;
window.majApercuPromoModal = majApercuPromoModal;
window.validerPromoProduitModal = validerPromoProduitModal;

async function appliquerPromoGlobalePro(pct) {
  const uid = uidCompteActif();
  const items = Array.isArray(mesProduitsProCache) ? mesProduitsProCache : [];
  if (!items.length) { afficherToastIvoire('Aucun article dans ton catalogue.', 'error'); return; }
  const titre = pct > 0 ? `Solde globale −${pct}%` : 'Retirer les réductions';
  const msg = pct > 0
    ? `Appliquer −${pct}% sur les ${items.length} article(s) de ta boutique ?`
    : `Retirer toutes les réductions sur les ${items.length} article(s) ?`;
  ouvrirConfirmationIvoire(titre, msg, pct > 0 ? `Appliquer −${pct}%` : 'Tout retirer', async () => {
    try {
      await Promise.allSettled(items.map(p => {
        const promoPrice = pct > 0 ? Math.max(1, Math.round((Number(p.price) || 0) * (1 - pct / 100))) : null;
        return window.ivoireDataSync.updateShopProduct(p.id, uid, { promoPrice, promoEndsAt: null });
      }));
      await chargerMesProduitsPro();
      if (typeof chargerBoutiquesPro === 'function') chargerBoutiquesPro().catch(() => {});
      afficherToastIvoire(pct > 0 ? `Solde −${pct}% appliquée !` : 'Toutes les promos ont été retirées.', 'success');
    } catch (e) { afficherToastIvoire(e?.message || 'Impossible d’appliquer la réduction.', 'error'); }
  });
}
window.appliquerPromoGlobalePro = appliquerPromoGlobalePro;

async function basculerVisibiliteProduitPro(productId, hide) {
  const uid = uidCompteActif();
  try {
    await window.ivoireDataSync.updateShopProduct(productId, uid, { isHidden: !!hide });
    await chargerMesProduitsPro();
    if (typeof chargerBoutiquesPro === 'function') chargerBoutiquesPro().catch(() => {});
    afficherToastIvoire(hide ? 'Article masqué de la vitrine.' : 'Article visible en vitrine.', 'success');
  } catch (e) { afficherToastIvoire(e?.message || 'Impossible de modifier la visibilité.', 'error'); }
}
window.basculerVisibiliteProduitPro = basculerVisibiliteProduitPro;

async function dupliquerProduitBoutiquePro(productId) {
  const uid = uidCompteActif();
  const p = (mesProduitsProCache || []).find(x => String(x.id) === String(productId));
  if (!p) return;
  try {
    await window.ivoireDataSync.createShopProduct(uid, {
      title: (p.title || 'Article') + ' (copie)',
      price: p.price || 0,
      promoPrice: p.promoPrice || null,
      stockQty: p.stockQty,
      lowStockAlert: p.lowStockAlert ?? 3,
      variants: p.variants || '',
      description: p.description || '',
      imageUrl: p.imageUrl || '',
      inStock: !estEpuiseProduit(p),
      isHidden: true
    });
    await chargerMesProduitsPro();
    afficherToastIvoire('Article dupliqué (masqué par défaut).', 'success');
  } catch (e) { afficherToastIvoire(e?.message || 'Impossible de dupliquer l’article.', 'error'); }
}
window.dupliquerProduitBoutiquePro = dupliquerProduitBoutiquePro;

async function basculerStockProduitPro(productId, inStock) {
  const uid = uidCompteActif();
  const p = (mesProduitsProCache || []).find(x => String(x.id) === String(productId));
  const patch = { inStock: !!inStock };
  if (inStock && p && p.stockQty !== null && p.stockQty !== undefined && Number(p.stockQty) <= 0) {
    patch.stockQty = 1;
  }
  try {
    if (window.ivoireDataSync?.enabled && typeof window.ivoireDataSync.updateShopProduct === 'function') {
      await window.ivoireDataSync.updateShopProduct(productId, uid, patch);
    }
    await chargerMesProduitsPro();
    afficherToastIvoire(inStock ? 'Article remis en stock.' : 'Article marqué épuisé.', 'info');
  } catch (_) {}
}
window.basculerStockProduitPro = basculerStockProduitPro;

async function supprimerProduitBoutiquePro(productId) {
  const uid = uidCompteActif();
  ouvrirConfirmationIvoire('Supprimer l’article', 'Supprimer définitivement cet article du catalogue ?', 'Supprimer', async () => {
    try {
      if (window.ivoireDataSync?.enabled && typeof window.ivoireDataSync.deleteShopProduct === 'function') {
        await window.ivoireDataSync.deleteShopProduct(productId, uid);
      }
      await chargerMesProduitsPro();
      if (typeof chargerBoutiquesPro === 'function') chargerBoutiquesPro().catch(() => {});
      afficherToastIvoire('Article supprimé.', 'success');
    } catch (e) { afficherToastIvoire(e?.message || 'Suppression impossible.', 'error'); }
  });
}
window.supprimerProduitBoutiquePro = supprimerProduitBoutiquePro;

function previsualiserMaBoutique() {
  const uid = uidCompteActif();
  if (uid) ouvrirBoutiquePro(uid);
}
window.previsualiserMaBoutique = previsualiserMaBoutique;

function basculerOngletClientBoutique(mode) {
  const isCat = mode !== 'infos';
  document.getElementById('tabClientBoutiqueCatalogue')?.classList.toggle('actif', isCat);
  document.getElementById('tabClientBoutiqueInfos')?.classList.toggle('actif', !isCat);
  document.getElementById('boutiqueClientPaneCatalogue')?.classList.toggle('cache', !isCat);
  document.getElementById('boutiqueClientPaneInfos')?.classList.toggle('cache', isCat);
}
window.basculerOngletClientBoutique = basculerOngletClientBoutique;

async function ouvrirBoutiquePro(shopIdOrUid) {
  const modal = document.getElementById('popupBoutiquePro');
  const clef = String(shopIdOrUid || '').trim();
  if (!modal || !clef) return;
  let shop = (boutiquesProCache || []).find(b => b.proShopId === clef || b.uid === clef || b.uidLocal === clef)
    || (utilisateurs || []).find(u => u.proShopId === clef || u.uid === clef || u.uidLocal === clef);

  if ((!shop || !shop.proCategory) && window.ivoireDataSync?.enabled) {
    try {
      const p = typeof window.ivoireDataSync.getProShopById === 'function'
        ? await window.ivoireDataSync.getProShopById(clef)
        : ((await window.ivoireDataSync.getPublicProfiles([clef]))?.[0] || null);
      if (p) {
        shop = {
          uid: p.uid,
          uidLocal: p.uid,
          proShopId: p.proShopId || p.uid,
          nom: p.displayName || 'Boutique Pro',
          proShopName: p.proShopName || '',
          proShopAvatar: p.proShopAvatar || '',
          proShopPhone: p.proShopPhone || '',
          photoURL: p.proShopAvatar || p.photoURL || '',
          tel: p.proShopPhone || p.tel || '',
          email: p.email || '',
          isPro: !!p.isPro,
          proCategory: p.proCategory || '',
          proLocation: p.proLocation || '',
          proHours: p.proHours || '',
          proDescription: p.proDescription || p.bio || '',
          proCurrency: p.proCurrency || 'XOF',
          proPaymentMethods: Array.isArray(p.proPaymentMethods) ? p.proPaymentMethods : [],
          proPaymentLink: p.proPaymentLink || '',
          proSalesTerms: p.proSalesTerms || ''
        };
      }
    } catch (_) {}
  }
  if (!shop) return false;
  const uid = shop.uid || shop.uidLocal;
  basculerOngletClientBoutique('catalogue');
  const devise = (window.djeliVitrine?.currency && window.djeliVitrine.owner === uid) ? window.djeliVitrine.currency : deviseBoutiqueUtilisateur(shop);
  shop.proCurrency = devise;
  boutiqueActiveData = shop;

  const nom = nomBoutiqueAffiche(shop);
  const av = document.getElementById('boutiqueProAvatar');
  if (av) appliquerAvatar(av, photoBoutiqueSeule(shop), nom, shop.couleur || couleurPour(nom));
  const condEl = document.getElementById('boutiqueProConditionsClient');
  if (condEl) {
    if (shop.proSalesTerms) { condEl.textContent = shop.proSalesTerms; condEl.classList.remove('cache'); }
    else { condEl.textContent = ''; condEl.classList.add('cache'); }
  }
  const nomEl = document.getElementById('boutiqueProNom');
  if (nomEl) nomEl.innerHTML = echapperHTML(nom) + badgeProHTML({ isPro: true });
  const catEl = document.getElementById('boutiqueProCat');
  if (catEl) catEl.textContent = (shop.proCategory || 'Boutique vérifiée') + ' · ' + libelleDevisePro(devise);
  const lieuEl = document.getElementById('boutiqueProLieu');
  if (lieuEl) {
    const _pays = String(shop.proCountry || '').trim();
    const _flag = _pays ? drapeauPourPays(_pays) + ' ' : '';
    const _txtLieu = [shop.proLocation, _pays].filter(Boolean).join(' • ') || 'International';
    lieuEl.innerHTML = '<span class="material-icons">location_on</span> ' + echapperHTML(_flag + _txtLieu);
  }
  const _livEl = document.getElementById('boutiqueProLivraison');
  if (_livEl) {
    const _intl = shop.proDeliveryScope === 'international';
    _livEl.textContent = _intl ? '🌍 Livraison internationale' : '📍 Livraison locale uniquement';
    _livEl.classList.toggle('is-intl', _intl);
    _livEl.classList.remove('cache');
  }
  const horEl = document.getElementById('boutiqueProHoraires');
  if (horEl) horEl.innerHTML = '<span class="material-icons">schedule</span> ' + echapperHTML(shop.proHours || 'Horaires non précisés');
  const descEl = document.getElementById('boutiqueProDesc');
  if (descEl) descEl.textContent = shop.proDescription || shop.bio || 'Bienvenue dans notre Boutique Pro sur DjeliBox.';

  const paiementsWrap = document.getElementById('boutiqueProPaiements');
  if (paiementsWrap) {
    const methods = Array.isArray(shop.proPaymentMethods) ? shop.proPaymentMethods : [];
    const hasLink = !!shop.proPaymentLink && /^https?:\/\//i.test(shop.proPaymentLink);
    if (methods.length || hasLink) {
      const pills = methods.map(m => `<span class="boutique-paiement-pill">${iconePaiementSVG(m)}<span>${echapperHTML(libelleCourtPaiement(m))}</span></span>`).join('');
      const linkBtn = hasLink ? `<a class="boutique-lien-paiement-btn" href="${echapperHTML(shop.proPaymentLink)}" target="_blank" rel="noopener noreferrer"><span class="material-icons">payments</span> Payer en ligne</a>` : '';
      paiementsWrap.innerHTML = `<div class="boutique-paiements-liste">${pills}${linkBtn}</div>`;
      paiementsWrap.classList.remove('cache');
    } else {
      paiementsWrap.innerHTML = '';
      paiementsWrap.classList.add('cache');
    }
  }

  const estMoi = uid === uidCompteActif();
  const btnDisc = document.getElementById('btnDiscuterBoutique');
  const btnApp = document.getElementById('btnAppelerBoutique');
  if (btnDisc) {
    btnDisc.disabled = estMoi;
    btnDisc.onclick = () => {
      if (uid !== uidCompteActif()) marquerAchatBoutiquePro(uid);
      ouvrirBoiteDiscussionBoutique({
        shopOwnerId: uid,
        shopId: shop.proShopId || uid,
        shopName: nom,
        shopAvatar: photoBoutiqueSeule(shop),
        buyerId: uidCompteActif(),
        buyerName: monNom || 'Client',
        role: 'buyer'
      });
    };
  }
  if (btnApp) {
    btnApp.disabled = estMoi;
    btnApp.onclick = () => {
      fermerBoutiquePro();
      ouvrirDiscussionParNom(shop.nom || nom, true, shop);
      setTimeout(() => { if (typeof lancerAppel === 'function') lancerAppel('vocal'); }, 220);
    };
  }

  const grille = document.getElementById('grilleProduitsBoutique');
  const compteur = document.getElementById('boutiqueProCompteur');
  if (grille) grille.innerHTML = '<p class="reglage-sous-texte">Chargement du catalogue…</p>';
  modal.classList.remove('cache');

  let produits = [];
  if (window.ivoireDataSync?.enabled && typeof window.ivoireDataSync.listShopProducts === 'function') {
    try { produits = await window.ivoireDataSync.listShopProducts(uid); } catch (_) {}
  } else {
    try { produits = JSON.parse(localStorage.getItem('ivoirechat-mes-produits:' + uid) || '[]') || []; } catch (_) {}
  }
  boutiqueActiveProduits = produits;
  if (compteur) compteur.textContent = String(produits.length);
  renderGrilleProduitsBoutique();
  majBarrePanierBoutique();
  chargerAvisBoutiquePro(uid);
}
window.ouvrirBoutiquePro = ouvrirBoutiquePro;

function renderGrilleProduitsBoutique() {
  const grille = document.getElementById('grilleProduitsBoutique');
  const shop = boutiqueActiveData;
  if (!grille || !shop) return;
  const uid = shop.uid || shop.uidLocal || '';
  const estMoi = uid === uidCompteActif();
  const devise = deviseBoutiqueUtilisateur(shop);
  const panier = panierBoutiqueMap[uid] || {};

  const visibles = (boutiqueActiveProduits || []).filter(p => estMoi || !p.isHidden);
  if (!visibles.length) {
    grille.innerHTML = '<div class="boutiques-vide"><span class="material-icons">inventory_2</span><b>Catalogue vide</b><small>Cette boutique n’a pas encore publié d’articles.</small></div>';
    return;
  }
  grille.innerHTML = visibles.map(p => {
    const qte = Number(panier[p.id]) || 0;
    const epuise = estEpuiseProduit(p);
    const faible = estStockFaibleProduit(p);
    const promoOn = estPromoActiveProduit(p);
    const pct = pourcentagePromoProduit(p);
    let actionHtml = '';
    if (estMoi) {
      actionHtml = `<button type="button" class="btn-commander-pro" disabled>${p.isHidden ? 'Masqué' : 'Mon article'}</button>`;
    } else if (epuise) {
      actionHtml = `<button type="button" class="btn-commander-pro" disabled>Épuisé</button>`;
    } else if (qte > 0) {
      actionHtml = `<div class="stepper-panier-pro">
        <button type="button" onclick="ajouterAuPanierBoutique('${echapperHTML(uid)}','${echapperHTML(p.id)}',-1)" aria-label="Retirer">−</button>
        <b>${qte}</b>
        <button type="button" onclick="ajouterAuPanierBoutique('${echapperHTML(uid)}','${echapperHTML(p.id)}',1)" aria-label="Ajouter">+</button>
      </div>`;
    } else {
      actionHtml = `<button type="button" class="btn-commander-pro" onclick="ajouterAuPanierBoutique('${echapperHTML(uid)}','${echapperHTML(p.id)}',1)"><span class="material-icons">add_shopping_cart</span> Ajouter</button>`;
    }
    const prixClientHtml = promoOn
      ? `<div class="produit-prix-wrap"><span class="produit-prix is-promo">${echapperHTML((window.djeliFormaterPrixEnDevise ? window.djeliFormaterPrixEnDevise(p.promoPrice, devise) : formaterPrixDevise(p.promoPrice, devise)))}</span><s class="prix-barre">${echapperHTML((window.djeliFormaterPrixEnDevise ? window.djeliFormaterPrixEnDevise(p.price, devise) : formaterPrixDevise(p.price, devise)))}</s></div>`
      : `<span class="produit-prix">${echapperHTML((window.djeliFormaterPrixEnDevise ? window.djeliFormaterPrixEnDevise(p.price, devise) : formaterPrixDevise(p.price, devise)))}</span>`;
    return `<article class="carte-produit-boutique">
      <div class="produit-media-wrap">
        ${p.imageUrl ? `<img src="${echapperHTML(p.imageUrl)}" alt="${echapperHTML(p.title)}" onclick="ouvrirApercuPhotoModal('${echapperHTML(p.imageUrl)}','${echapperHTML(p.title)}')"/>` : '<div class="produit-img-placeholder"><span class="material-icons">shopping_bag</span></div>'}
        ${promoOn && !epuise ? `<span class="badge-promo-produit">−${pct}%</span>` : ''}
        ${epuise ? '<span class="badge-epuise">Épuisé</span>' : (faible ? `<span class="badge-stock-faible">Plus que ${p.stockQty}</span>` : '')}
        ${estMoi && p.isHidden ? '<span class="badge-masque-produit">Masqué</span>' : ''}
      </div>
      <div class="produit-body">
        <b>${echapperHTML(p.title)}</b>
        ${prixClientHtml}
        ${p.variants ? `<div class="produit-variantes-tag">🏷️ ${echapperHTML(p.variants)}</div>` : ''}
        ${p.description ? `<small>${echapperHTML(p.description)}</small>` : ''}
        ${actionHtml}
      </div>
    </article>`;
  }).join('');
}

function ajouterAuPanierBoutique(shopUid, productId, delta) {
  if (!shopUid || !productId) return;
  if (!panierBoutiqueMap[shopUid]) panierBoutiqueMap[shopUid] = {};
  const prodObj = (boutiqueActiveProduits || []).find(x => String(x.id) === String(productId));
  let next = Math.max(0, (Number(panierBoutiqueMap[shopUid][productId]) || 0) + Number(delta || 0));
  if (prodObj && prodObj.stockQty !== null && prodObj.stockQty !== undefined && prodObj.stockQty !== '' && next > Number(prodObj.stockQty)) {
    next = Math.max(0, Number(prodObj.stockQty));
    afficherToastIvoire(`Stock limité : ${next} exemplaire(s) disponible(s).`, 'error');
  }
  if (next <= 0) delete panierBoutiqueMap[shopUid][productId];
  else panierBoutiqueMap[shopUid][productId] = next;
  renderGrilleProduitsBoutique();
  majBarrePanierBoutique();
  if (!document.getElementById('popupPanierBoutique')?.classList.contains('cache')) {
    renderModalPanierBoutique();
  }
}
window.ajouterAuPanierBoutique = ajouterAuPanierBoutique;

function calculerResumePanier(shopUid) {
  const panier = panierBoutiqueMap[shopUid] || {};
  const lignes = [];
  let total = 0;
  let count = 0;
  Object.entries(panier).forEach(([pid, qty]) => {
    const prod = (boutiqueActiveProduits || []).find(x => String(x.id) === String(pid));
    if (!prod || !(Number(qty) > 0)) return;
    const q = Number(qty);
    const unitPrice = prixEffectifProduit(prod);
    const subtotal = q * unitPrice;
    total += subtotal;
    count += q;
    lignes.push({ productId: prod.id, title: prod.title, price: unitPrice, qty: q, subtotal });
  });
  return { lignes, total, count };
}

function majBarrePanierBoutique() {
  const barre = document.getElementById('barrePanierBoutique');
  const shop = boutiqueActiveData;
  if (!barre || !shop) return;
  const uid = shop.uid || shop.uidLocal || '';
  const devise = deviseBoutiqueUtilisateur(shop);
  const { count, total } = calculerResumePanier(uid);
  if (count <= 0) {
    barre.classList.add('cache');
    return;
  }
  document.getElementById('panierNbArticles').textContent = count + ' article' + (count > 1 ? 's' : '');
  document.getElementById('panierTotalAffiche').textContent = 'Total : ' + (window.djeliFormaterPrixEnDevise ? window.djeliFormaterPrixEnDevise(total, devise) : formaterPrixDevise(total, devise));
  barre.classList.remove('cache');
}

function ouvrirPanierBoutique() {
  if (!boutiqueActiveData) return;
  renderModalPanierBoutique();
  document.getElementById('popupPanierBoutique')?.classList.remove('cache');
}
window.ouvrirPanierBoutique = ouvrirPanierBoutique;

function fermerPanierBoutique() {
  document.getElementById('popupPanierBoutique')?.classList.add('cache');
}
window.fermerPanierBoutique = fermerPanierBoutique;

function viderPanierBoutique() {
  const uid = boutiqueActiveData?.uid || boutiqueActiveData?.uidLocal || '';
  if (uid) delete panierBoutiqueMap[uid];
  renderGrilleProduitsBoutique();
  majBarrePanierBoutique();
  fermerPanierBoutique();
}
window.viderPanierBoutique = viderPanierBoutique;

function renderModalPanierBoutique() {
  const shop = boutiqueActiveData;
  if (!shop) return;
  const uid = shop.uid || shop.uidLocal || '';
  const devise = deviseBoutiqueUtilisateur(shop);
  const { lignes, total } = calculerResumePanier(uid);

  const sub = document.getElementById('panierBoutiqueNom');
  if (sub) sub.textContent = 'Boutique : ' + nomBoutiqueAffiche(shop);

  const box = document.getElementById('listeArticlesPanier');
  if (box) {
    if (!lignes.length) {
      box.innerHTML = '<p class="reglage-sous-texte">Ton panier est vide.</p>';
    } else {
      box.innerHTML = lignes.map(l => {
        const pObj = (boutiqueActiveProduits || []).find(x => String(x.id) === String(l.productId));
        const thumb = pObj?.imageUrl
          ? `<img class="panier-ligne-thumb" src="${echapperHTML(pObj.imageUrl)}" alt="${echapperHTML(l.title)}"/>`
          : `<div class="panier-ligne-thumb-vide"><span class="material-icons">shopping_bag</span></div>`;
        return `
        <div class="panier-ligne-item">
          ${thumb}
          <div class="panier-ligne-infos">
            <b>${echapperHTML(l.title)}</b>
            <small>${l.qty} × ${echapperHTML((window.djeliFormaterPrixEnDevise ? window.djeliFormaterPrixEnDevise(l.price, devise) : formaterPrixDevise(l.price, devise)))} = <b class="panier-sous-total">${echapperHTML((window.djeliFormaterPrixEnDevise ? window.djeliFormaterPrixEnDevise(l.subtotal, devise) : formaterPrixDevise(l.subtotal, devise)))}</b></small>
          </div>
          <div class="stepper-panier-mini">
            <button type="button" onclick="ajouterAuPanierBoutique('${echapperHTML(uid)}','${echapperHTML(l.productId)}',-1)">−</button>
            <span>${l.qty}</span>
            <button type="button" onclick="ajouterAuPanierBoutique('${echapperHTML(uid)}','${echapperHTML(l.productId)}',1)">+</button>
          </div>
        </div>
      `; }).join('');
    }
  }
  const totEl = document.getElementById('panierTotalModal');
  if (totEl) totEl.textContent = (window.djeliFormaterPrixEnDevise ? window.djeliFormaterPrixEnDevise(total, devise) : formaterPrixDevise(total, devise));

  const sel = document.getElementById('panierMethodePaiement');
  const blocPay = document.getElementById('blocPanierPaiement');
  const methods = Array.isArray(shop.proPaymentMethods) ? shop.proPaymentMethods : [];
  if (sel && blocPay) {
    if (methods.length) {
      sel.innerHTML = methods.map(m => `<option value="${echapperHTML(m)}">${echapperHTML(m)}</option>`).join('');
      blocPay.classList.remove('cache');
    } else {
      sel.innerHTML = '<option value="À convenir avec le vendeur">À convenir avec le vendeur</option>';
      blocPay.classList.remove('cache');
    }
  }
  const etat = document.getElementById('etatPanierBoutique');
  if (etat) etat.textContent = '';
}


async function validerCommandePanier() {
  const shop = boutiqueActiveData;
  if (!shop) return;
  const shopUid = shop.uid || shop.uidLocal || '';
  const buyerUid = uidCompteActif();
  const devise = deviseBoutiqueUtilisateur(shop);
  const { lignes, total, count } = calculerResumePanier(shopUid);
  const etat = document.getElementById('etatPanierBoutique');
  const btn = document.getElementById('btnValiderCommandePanier');

  if (!lignes.length) {
    if (etat) etat.textContent = 'Ajoute au moins un article au panier.';
    return;
  }
  if (shopUid && buyerUid && shopUid === buyerUid) {
    delete panierBoutiqueMap[shopUid];
    renderGrilleProduitsBoutique();
    majBarrePanierBoutique();
    renderModalPanierBoutique();
    if (etat) {
      etat.textContent = `Test panier validé (${count} article${count > 1 ? 's' : ''} • ${(window.djeliFormaterPrixEnDevise ? window.djeliFormaterPrixEnDevise(total, devise) : formaterPrixDevise(total, devise))}) — aucune commande réelle envoyée.`;
    }
    return;
  }
  const paymentMethod = String(document.getElementById('panierMethodePaiement')?.value || '').trim();
  let buyerNote = String(document.getElementById('panierNoteClient')?.value || '').trim();
  // Conversion automatique devise boutique (GNF / USD / etc.) -> FCFA (monnaie pivot interne & FedaPay)
  const _devUpper = String(devise || 'XOF').toUpperCase();
  // total est déjà exprimé en pivot XOF (FCFA) depuis shop_products
  const _totalFcfa = Math.max(0, Math.round(Number(total) || 0));
  if (_devUpper !== 'XOF' && _devUpper !== 'XAF') {
    const _tagDev = `[Prix boutique : ${(window.djeliFormaterPrixEnDevise ? window.djeliFormaterPrixEnDevise(total, _devUpper) : formaterPrixDevise(total, _devUpper))}]`;
    buyerNote = buyerNote ? `${buyerNote} · ${_tagDev}` : _tagDev;
  }

  if (btn) btn.disabled = true;
  if (etat) etat.textContent = 'Envoi de la commande…';
  try {
    let createdOrder = null;
    if (window.ivoireDataSync?.enabled && typeof window.ivoireDataSync.createShopOrder === 'function') {
      createdOrder = await window.ivoireDataSync.createShopOrder({
        shopOwnerId: shopUid,
        buyerId: buyerUid,
        buyerName: monNom || 'Client',
        items: lignes,
        totalAmount: _totalFcfa,
        currency: 'XOF',
        paymentMethod,
        buyerNote
      });
      if (typeof window.ivoireDataSync.createNotification === 'function') {
        try {
          const _notifMontant = (_devUpper !== 'XOF' && _devUpper !== 'XAF')
            ? `${(window.djeliFormaterPrixEnDevise ? window.djeliFormaterPrixEnDevise(total, _devUpper) : formaterPrixDevise(total, _devUpper))} ≈ ${_totalFcfa.toLocaleString('fr-FR')} FCFA`
            : formaterPrixDevise(_totalFcfa, 'XOF');
          await window.ivoireDataSync.createNotification(
            shopUid,
            'shop_order',
            '🕒 Commande en attente de paiement',
            `${monNom || 'Un client'} a initié une commande de ${count} article(s) (${_notifMontant}). Paiement non encore confirmé.`
          );
        } catch (_) {}
      }
      // Raccordement paiement boutique (purpose: 'shop_order') via config Supabase officielle
      const isCashOnDelivery = /livraison|cash|esp[eè]ce/i.test(paymentMethod);
      const isOnlineMethod = !isCashOnDelivery;
      const cfgShop = window.IVOIRECHAT_CONFIG || {};
      const baseUrlShop = String(cfgShop.SUPABASE_URL || '').replace(/\/+$/, '');
      const anonKeyShop = String(cfgShop.SUPABASE_ANON_KEY || '');
      if (isOnlineMethod && createdOrder?.id && baseUrlShop && anonKeyShop && window.ivoireSupabase?.getAccessToken) {
        try {
          const token = await window.ivoireSupabase.getAccessToken();
          if (!token) throw new Error('Reconnecte-toi avant de payer.');
          const pgProvider = document.getElementById('panierProvider')?.value || 'fedapay';
          const pgCountry = (shop.countryCode || document.getElementById('walletRechargeCountry')?.value || 'CI').toUpperCase();
          const pgEmail = String(localStorage.getItem('ivoirechat-email') || '').trim() || 'client@djelibox.app';
          const pgResp = await fetch(`${baseUrlShop}/functions/v1/payment-gateway`, {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              apikey: anonKeyShop,
              Authorization: `Bearer ${token}`
            },
            body: JSON.stringify({
              action: 'init_payment',
              purpose: 'shop_order',
              provider: pgProvider,
              order_id: createdOrder.id,
              user_id: buyerUid,
              amount_fcfa: _totalFcfa,
              method: 'checkout',
              country: pgCountry,
              email: pgEmail,
              name: monNom || 'Client DjeliBox',
              return_url: window.location.origin + window.location.pathname
            })
          });
          const pgJson = await pgResp.json().catch(() => ({}));
          if (pgJson?.ok && pgJson?.payment_url) {
            try {
              localStorage.setItem(DJELI_PENDING_PAYMENT_KEY, JSON.stringify({
                transaction_id: pgJson.transaction_id,
                reference: pgJson.reference,
                provider: pgJson.provider || pgProvider,
                purpose: 'shop_order',
                order_id: createdOrder.id,
                country: pgCountry,
                amount_fcfa: _totalFcfa,
                method: 'checkout',
                uid: buyerUid,
                mode: pgJson.mode || 'sandbox',
                created_at: Date.now(),
                order_msg: [
                  `🛒 Commande Boutique Pro (${count} article${count > 1 ? 's' : ''}) — PAYÉE`,
                  ...lignes.map(l => `• ${l.qty}× ${l.title} (${(window.djeliFormaterPrixEnDevise ? window.djeliFormaterPrixEnDevise(l.subtotal, devise) : formaterPrixDevise(l.subtotal, devise))})`),
                  `💰 Total : ${(window.djeliFormaterPrixEnDevise ? window.djeliFormaterPrixEnDevise(total, devise) : formaterPrixDevise(total, devise))}`,
                  paymentMethod ? `💳 Paiement : ${paymentMethod}` : '',
                  buyerNote ? `📝 Précision : ${buyerNote}` : '',
                  'Le paiement est sécurisé sous séquestre jusqu’à la remise du code PIN.'
                ].filter(Boolean).join('\n'),
                shop_owner_id: shopUid,
                shop_id: (window.djeliVitrine?.shop && window.djeliVitrine.owner === shopUid) ? window.djeliVitrine.shop : (shop.proShopId || shopUid),
                shop_name: nomBoutiqueAffiche(shop),
                buyer_id: buyerUid,
                buyer_name: monNom || 'Client'
              }));
            } catch (_) {}
            delete panierBoutiqueMap[shopUid];
            fermerPanierBoutique();
            window.location.href = pgJson.payment_url;
            return;
          }
          const errMsg = pgJson?.error || 'Impossible d’ouvrir la page de paiement.';
          if (etat) etat.textContent = 'Commande enregistrée, mais paiement non lancé : ' + errMsg;
          if (btn) btn.disabled = false;
          return;
        } catch (pgErr) {
          if (etat) etat.textContent = 'Commande enregistrée, mais erreur paiement : ' + (pgErr?.message || pgErr);
          if (btn) btn.disabled = false;
          return;
        }
      }
    }
    if (shopUid !== uidCompteActif()) marquerAchatBoutiquePro(shopUid);
    delete panierBoutiqueMap[shopUid];
    const noteEl = document.getElementById('panierNoteClient');
    if (noteEl) noteEl.value = '';
    fermerPanierBoutique();
    fermerBoutiquePro();

    const detailsLignes = lignes.map(l => `• ${l.qty}× ${l.title} (${(window.djeliFormaterPrixEnDevise ? window.djeliFormaterPrixEnDevise(l.subtotal, devise) : formaterPrixDevise(l.subtotal, devise))})`);
    const msgText = [
      `🛒 Commande Boutique Pro (${count} article${count > 1 ? 's' : ''})`,
      ...detailsLignes,
      `💰 Total : ${(window.djeliFormaterPrixEnDevise ? window.djeliFormaterPrixEnDevise(total, devise) : formaterPrixDevise(total, devise))}`,
      paymentMethod ? `💳 Paiement : ${paymentMethod}` : '',
      buyerNote ? `📝 Précision : ${buyerNote}` : '',
      (shop.proPaymentLink && /^https?:\/\//i.test(shop.proPaymentLink)) ? `🔗 Lien de paiement : ${shop.proPaymentLink}` : '',
      'Merci de me confirmer la disponibilité et les conditions de livraison.'
    ].filter(Boolean).join('\n');
    await envoyerMessageBoutiqueDirect({
      shopOwnerId: shopUid,
      shopId: (window.djeliVitrine?.shop && window.djeliVitrine.owner === shopUid) ? window.djeliVitrine.shop : (shop.proShopId || shopUid),
      shopName: nomBoutiqueAffiche(shop),
      buyerId: buyerUid,
      buyerName: monNom || 'Client',
      senderRole: 'buyer',
      text: msgText,
      isOrder: true
    });
    await ouvrirBoiteDiscussionBoutique({
      shopOwnerId: shopUid,
      shopId: (window.djeliVitrine?.shop && window.djeliVitrine.owner === shopUid) ? window.djeliVitrine.shop : (shop.proShopId || shopUid),
      shopName: nomBoutiqueAffiche(shop),
      shopAvatar: photoBoutiqueSeule(shop),
      buyerId: buyerUid,
      buyerName: monNom || 'Client',
      role: 'buyer'
    });
  } catch (e) {
    if (etat) etat.textContent = 'Erreur : ' + (e?.message || 'impossible d’envoyer la commande.');
  } finally {
    if (btn) btn.disabled = false;
  }
}
window.validerCommandePanier = validerCommandePanier;

function libelleStatutCommande(st) {
  const s = String(st || 'pending').toLowerCase();
  if (s === 'confirmed') return { txt: 'Confirmée', cls: 'st-confirmed' };
  if (s === 'delivered') return { txt: 'Livrée', cls: 'st-delivered' };
  if (s === 'cancelled') return { txt: 'Annulée', cls: 'st-cancelled' };
  return { txt: 'En attente', cls: 'st-pending' };
}

async function chargerCommandesRecuesPro() {
  const uid = uidCompteActif();
  const box = document.getElementById('listeCommandesRecuesPro');
  const badge = document.getElementById('badgeCommandesRecues');
  if (!uid) return;
  let orders = [];
  if (window.ivoireDataSync?.enabled && typeof window.ivoireDataSync.listShopOrdersForSeller === 'function') {
    try { orders = await window.ivoireDataSync.listShopOrdersForSeller(uid); } catch (_) {}
  }
  commandesRecuesCache = orders;
  const enAttente = orders.filter(o => ['pending', 'confirmed', 'shipped'].includes(String(o?.status || '').toLowerCase())).length;
  if (badge) {
    badge.textContent = String(enAttente);
    badge.classList.toggle('cache', enAttente <= 0);
  }
  actualiserCompteurBoutiquePro();
  if (!box) return;
  if (!orders.length) {
    box.innerHTML = '<p class="reglage-sous-texte">Aucune commande reçue pour le moment.</p>';
    return;
  }
  box.innerHTML = orders.map(o => {
    const st = libelleStatutCommande(o.status);
    const itemsHtml = (o.items || []).map(i => `<li>${i.qty}× ${echapperHTML(i.title)} — <b>${echapperHTML(formaterPrixDevise(i.subtotal, o.currency))}</b></li>`).join('');
    const dateTxt = o.createdAt ? new Date(o.createdAt).toLocaleString('fr-FR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }) : '';
    return `<article class="carte-commande-pro">
      <div class="cmd-entete">
        <div><b>${echapperHTML(o.buyerName || 'Client')}</b><small>${echapperHTML(dateTxt)}</small></div>
        <span class="cmd-badge ${st.cls}">${st.txt}</span>
      </div>
      <ul class="cmd-items-liste">${itemsHtml}</ul>
      <div class="cmd-meta">
        <span>Total : <b>${echapperHTML(formaterPrixDevise(o.totalAmount, o.currency))}</b></span>
        ${o.paymentMethod ? `<span>Paiement : ${echapperHTML(o.paymentMethod)}</span>` : ''}
      </div>
      <div style="display:flex;flex-wrap:wrap;gap:6px;align-items:center;margin:6px 0;font-size:11.5px;">
        ${o.txRef ? `<span style="opacity:.78;">Réf : <b>${echapperHTML(o.txRef)}</b></span>` : ''}
        <span style="padding:2px 8px;border-radius:999px;font-weight:700;background:${(o.status==='cancelled'||o.status==='expired')?'rgba(148,163,184,.2)':(o.escrowStatus==='released'?'rgba(34,197,94,.16)':(o.escrowStatus==='disputed'?'rgba(239,68,68,.18)':(o.escrowStatus==='refunded'?'rgba(148,163,184,.2)':(o.paymentStatus==='paid'?'rgba(20,184,166,.18)':'rgba(245,158,11,.18)'))))};color:${(o.status==='cancelled'||o.status==='expired')?'#94a3b8':(o.escrowStatus==='released'?'#22c55e':(o.escrowStatus==='disputed'?'#ef4444':(o.escrowStatus==='refunded'?'#94a3b8':(o.paymentStatus==='paid'?'#0d9488':'#f59e0b'))))};">${o.status==='cancelled'?(o.paymentStatus==='paid'?'Annulée (payée)':'Annulée (non payée)'):(o.status==='expired'?'Expirée (non payée)':(o.escrowStatus==='released'?'Fonds libérés':(o.escrowStatus==='disputed'?'Litige ouvert':(o.escrowStatus==='refunded'?'Remboursée':(o.paymentStatus==='paid'?'Sous séquestre (payé)':'En attente de paiement')))))}</span>
        ${o.escrowStatus==='released' && o.sellerNetFcfa > 0 ? `<span style="color:#22c55e;font-weight:700;">+${o.sellerNetFcfa.toLocaleString('fr-FR')} F (comm. ${o.commissionFcfa.toLocaleString('fr-FR')} F)</span>` : ''}
      </div>
      ${o.escrowStatus==='disputed' && o.disputeReason ? `<p class="cmd-note" style="color:#fca5a5;">Litige : ${echapperHTML(o.disputeReason)}</p>` : ''}
      ${o.escrowStatus==='held' && o.status!=='cancelled' ? `<div style="display:flex;flex-direction:column;gap:8px;margin:10px 0;">
        <div style="display:flex;gap:8px;align-items:stretch;">
          <input type="text" inputmode="numeric" maxlength="6" id="pinSeller_${echapperHTML(o.id)}" placeholder="000000" aria-label="Code PIN client (6 chiffres)" style="flex:1;min-width:0;padding:12px 10px;border-radius:12px;border:2px solid rgba(255,122,0,.55);background:rgba(255,122,0,.05);color:inherit;font-size:19px;font-weight:800;letter-spacing:5px;text-align:center;"/>
          <button type="button" class="btn-cmd-repondre" style="white-space:nowrap;padding:10px 14px;font-weight:700;" onclick="validerCodePinCommande('${echapperHTML(o.id)}','pinSeller_${echapperHTML(o.id)}').then(ok=>{if(ok)chargerCommandesRecuesPro();})">Valider PIN</button>
        </div>
        <div style="display:flex;gap:8px;flex-wrap:wrap;">
          <button type="button" class="btn-mini-action" onclick="signalerProblemeVendeur('${echapperHTML(o.id)}')">Signaler un problème</button>
          <button type="button" class="btn-mini-action" onclick="joindrePreuveLitige('${echapperHTML(o.id)}','seller')">Preuve photo</button>
        </div>
      </div>` : ''}
      ${o.buyerNote ? `<p class="cmd-note">Note client : ${echapperHTML(o.buyerNote)}</p>` : ''}
      <div class="cmd-actions">
        <button type="button" class="btn-mini-action" onclick="ouvrirRecuCommandeVendeur('${echapperHTML(o.id)}')"><span class="material-icons">receipt_long</span> Reçu</button>
        <button type="button" class="btn-cmd-repondre" onclick="repondreCommandeClient('${echapperHTML(o.id)}')"><span class="material-icons">reply</span> Répondre</button>
        ${o.status === 'pending' ? `<button type="button" class="btn-mini-action" onclick="changerStatutCommandePro('${echapperHTML(o.id)}','confirmed')">Confirmer</button>` : ''}
        ${o.status === 'confirmed' ? `<button type="button" class="btn-mini-action" onclick="changerStatutCommandePro('${echapperHTML(o.id)}','delivered')">Livrée</button>` : ''}
        ${['pending','confirmed'].includes(o.status) ? `<button type="button" class="btn-mini-action danger" onclick="changerStatutCommandePro('${echapperHTML(o.id)}','cancelled')">Annuler</button>` : ''}
      </div>
    </article>`;
  }).join('');
}
window.chargerCommandesRecuesPro = chargerCommandesRecuesPro;

async function changerStatutCommandePro(orderId, status) {
  try {
    const ord = (commandesRecuesCache || []).find(o => String(o.id) === String(orderId));
    if (window.ivoireDataSync?.enabled && typeof window.ivoireDataSync.updateShopOrderStatus === 'function') {
      await window.ivoireDataSync.updateShopOrderStatus(orderId, status);
      if (status === 'confirmed' && ord?.status === 'pending' && Array.isArray(ord.items) && ord.items.length && typeof window.ivoireDataSync.updateShopProduct === 'function') {
        const uid = uidCompteActif();
        const prods = Array.isArray(mesProduitsProCache) ? mesProduitsProCache : [];
        let stockTouched = false;
        await Promise.allSettled(ord.items.map(async (it) => {
          const pid = it?.productId || it?.id;
          const qte = Math.max(0, Number(it?.qty || it?.quantity || 0));
          if (!pid || qte <= 0) return;
          const p = prods.find(x => String(x.id) === String(pid));
          if (!p || p.stockQty === null || p.stockQty === undefined || p.stockQty === '') return;
          const nextQty = Math.max(0, Number(p.stockQty) - qte);
          stockTouched = true;
          await window.ivoireDataSync.updateShopProduct(p.id, uid, { stockQty: nextQty, inStock: nextQty > 0 });
        }));
        if (stockTouched && typeof chargerMesProduitsPro === 'function') {
          chargerMesProduitsPro().catch(() => {});
        }
      }
      if (ord?.buyerId && typeof window.ivoireDataSync.createNotification === 'function') {
        const moi = utilisateurs.find(u => estMonCompteUtilisateur(u)) || {};
        const shopNm = nomBoutiqueAffiche(moi);
        const msgMap = {
          confirmed: `Ta commande chez ${shopNm} a été confirmée ✅`,
          delivered: `Ta commande chez ${shopNm} est livrée 📦 Tu peux laisser un avis !`,
          cancelled: `Ta commande chez ${shopNm} a été annulée ❌`
        };
        try {
          await window.ivoireDataSync.createNotification(
            ord.buyerId,
            'shop_order_status',
            '📦 Mise à jour de commande',
            msgMap[status] || `Statut de commande mis à jour : ${status}`
          );
        } catch (_) {}
      }
    }
    await chargerCommandesRecuesPro();
  } catch (e) {
    if (typeof afficherToastDjeli === 'function') afficherToastDjeli('Impossible de mettre à jour la commande : ' + (e?.message || 'réessaie'));
  }
}
window.changerStatutCommandePro = changerStatutCommandePro;

async function repondreCommandeClient(orderId) {
  const ord = (commandesRecuesCache || []).find(o => String(o.id) === String(orderId));
  if (!ord) return;
  const moi = utilisateurs.find(u => estMonCompteUtilisateur(u)) || {};
  const terms = String(document.getElementById('proConditionsVenteInput')?.value || moi.proSalesTerms || '').trim();
  await ouvrirBoiteDiscussionBoutique({
    shopOwnerId: uidCompteActif(),
    shopId: window.djeliShopActif?.id || moi.proShopId || uidCompteActif(),
    shopName: nomBoutiqueAffiche(moi),
    shopAvatar: photoBoutiqueSeule(moi),
    buyerId: ord.buyerId,
    buyerName: ord.buyerName || 'Client',
    buyerAvatar: photoUtilisateur((utilisateurs || []).find(u => (u.uid || u.uidLocal) === ord.buyerId) || {}),
    role: 'shop'
  });
  const inp = document.getElementById('boiteBoutiqueInput');
  if (inp) {
    const base = `Bonjour ${ord.buyerName || ''}, concernant votre commande (${formaterPrixDevise(ord.totalAmount, ord.currency)}) : `;
    inp.value = terms ? `${base} ${terms}` : base;
    autoAjusterChamp(inp, 130);
    inp.focus();
  }
}
window.repondreCommandeClient = repondreCommandeClient;

async function ouvrirMesCommandesClient() {
  const modal = document.getElementById('popupMesCommandesClient');
  const box = document.getElementById('listeMesCommandesClient');
  const uid = uidCompteActif();
  if (!modal || !box) return;
  modal.classList.remove('cache');
  box.innerHTML = '<p class="reglage-sous-texte">Chargement de tes commandes…</p>';
  let orders = [];
  if (window.ivoireDataSync?.enabled && uid && typeof window.ivoireDataSync.listShopOrdersForBuyer === 'function') {
    try { orders = await window.ivoireDataSync.listShopOrdersForBuyer(uid); } catch (_) {}
  }
  window._mesCommandesClientCache = orders;
  if (!orders.length) {
    box.innerHTML = '<div class="boutiques-vide"><span class="material-icons">receipt_long</span><b>Aucune commande passée</b><small>Tes commandes validées dans les Boutiques Pro apparaîtront ici avec leur statut.</small></div>';
    return;
  }
  const shopMap = new Map(); (boutiquesProCache || []).forEach(b => { if (b?.proShopId) shopMap.set(b.proShopId, b); if (b?.uid && !shopMap.has(b.uid)) shopMap.set(b.uid, b); if (b?.uidLocal && !shopMap.has(b.uidLocal)) shopMap.set(b.uidLocal, b); });
  box.innerHTML = orders.map(o => {
    const st = libelleStatutCommande(o.status);
    const sh = shopMap.get(o.shopId) || shopMap.get(o.shopOwnerId);
    const shopName = sh ? nomBoutiqueAffiche(sh) : 'Boutique Pro';
    const itemsHtml = (o.items || []).map(i => `<li>${i.qty}× ${echapperHTML(i.title)} — <b>${echapperHTML(formaterPrixDevise(i.subtotal, o.currency))}</b></li>`).join('');
    return `<article class="carte-commande-pro">
      <div class="cmd-entete">
        <div><b>${echapperHTML(shopName)}</b><small>${o.createdAt ? new Date(o.createdAt).toLocaleDateString('fr-FR') : ''}</small></div>
        <span class="cmd-badge ${st.cls}">${st.txt}</span>
      </div>
      <ul class="cmd-items-liste">${itemsHtml}</ul>
      <div class="cmd-meta">
        <span>Total : <b>${echapperHTML(formaterPrixDevise(o.totalAmount, o.currency))}</b></span>
        ${o.paymentMethod ? `<span>Paiement : ${echapperHTML(o.paymentMethod)}</span>` : ''}
      </div>
      <div style="display:flex;flex-wrap:wrap;gap:6px;align-items:center;margin:6px 0;font-size:11.5px;">
        ${o.txRef ? `<span style="opacity:.78;">Réf : <b>${echapperHTML(o.txRef)}</b></span>` : ''}
        <span style="padding:2px 8px;border-radius:999px;font-weight:700;background:${(o.status==='cancelled'||o.status==='expired')?'rgba(148,163,184,.2)':(o.escrowStatus==='released'?'rgba(34,197,94,.16)':(o.escrowStatus==='disputed'?'rgba(239,68,68,.18)':(o.escrowStatus==='refunded'?'rgba(148,163,184,.2)':(o.paymentStatus==='paid'?'rgba(20,184,166,.18)':'rgba(245,158,11,.18)'))))};color:${(o.status==='cancelled'||o.status==='expired')?'#94a3b8':(o.escrowStatus==='released'?'#22c55e':(o.escrowStatus==='disputed'?'#ef4444':(o.escrowStatus==='refunded'?'#94a3b8':(o.paymentStatus==='paid'?'#0d9488':'#f59e0b'))))};">${o.status==='cancelled'?(o.paymentStatus==='paid'?'Annulée (payée)':'Annulée (non payée)'):(o.status==='expired'?'Expirée (non payée)':(o.escrowStatus==='released'?'Fonds libérés':(o.escrowStatus==='disputed'?'Litige ouvert':(o.escrowStatus==='refunded'?'Remboursée':(o.paymentStatus==='paid'?'Sous séquestre (payé)':'En attente de paiement')))))}</span>
      </div>
      ${o.escrowStatus==='held' && o.deliveryPin && o.status!=='cancelled' ? `<div style="margin:8px 0;padding:8px 10px;border-radius:10px;background:rgba(255,122,0,.1);border:1px dashed rgba(255,122,0,.45);font-size:12.5px;">
        <div style="opacity:.85;">Code PIN livraison (à donner seulement après avoir vérifié le colis) :</div>
        <b style="font-size:18px;letter-spacing:3px;color:#FF7A00;">${echapperHTML(o.deliveryPin)}</b>
      </div>` : ''}
      ${o.escrowStatus==='disputed' && o.disputeReason ? `<p class="cmd-note" style="color:#fca5a5;">Motif du litige : ${echapperHTML(o.disputeReason)}</p>` : ''}
      <div id="litigeBox_${echapperHTML(o.id)}" class="cache" style="margin:8px 0;display:flex;gap:6px;align-items:center;">
        <input type="text" id="litigeTxt_${echapperHTML(o.id)}" placeholder="Décris le problème (ex : colis non reçu)" style="flex:1;min-width:0;padding:8px 10px;border-radius:10px;border:1px solid rgba(239,68,68,.4);background:transparent;color:inherit;font-size:12.5px;"/>
        <button type="button" class="btn-mini-action danger" onclick="soumettreLitigeClient('${echapperHTML(o.id)}')">Envoyer</button>
      </div>
      <div class="cmd-actions">
        <button type="button" class="btn-mini-action" onclick="ouvrirRecuCommandeClient('${echapperHTML(o.id)}')"><span class="material-icons">receipt_long</span> Reçu</button>
        <button type="button" class="btn-cmd-repondre" onclick="fermerMesCommandesClient();ouvrirBoutiquePro('${echapperHTML(o.shopOwnerId)}')"><span class="material-icons">storefront</span> Voir la boutique</button>
        ${o.escrowStatus==='held' && o.status!=='cancelled' ? `<button type="button" class="btn-mini-action danger" onclick="document.getElementById('litigeBox_${echapperHTML(o.id)}')?.classList.toggle('cache')">Signaler un litige</button>` : ''}
        ${(o.escrowStatus==='held' || o.escrowStatus==='disputed') && o.status!=='cancelled' ? `<button type="button" class="btn-mini-action" onclick="joindrePreuveLitige('${echapperHTML(o.id)}','buyer')">Preuve photo</button>` : ''}
        ${o.status === 'delivered' ? `<button type="button" class="btn-mini-action" onclick="ouvrirNoterBoutique('${echapperHTML(o.id)}','${echapperHTML(o.shopOwnerId)}','${echapperHTML(shopName).replace(/'/g, "\\'")}')">⭐ Noter</button>` : ''}
      </div>
    </article>`;
  }).join('');
}
window.ouvrirMesCommandesClient = ouvrirMesCommandesClient;

function fermerMesCommandesClient() {
  document.getElementById('popupMesCommandesClient')?.classList.add('cache');
}
window.fermerMesCommandesClient = fermerMesCommandesClient;

// ===== AVIS BOUTIQUES VÉRIFIÉS & SIGNALEMENTS =====
var avisCibleData = null;
var noteBoutiqueChoisie = 5;
var signalementCibleData = null;

async function chargerAvisBoutiquePro(shopOwnerId) {
  const resumeEl = document.getElementById('boutiqueProNoteResume');
  const listeEl = document.getElementById('boutiqueProAvisListe');
  if (resumeEl) { resumeEl.classList.add('cache'); resumeEl.textContent = ''; }
  if (listeEl) listeEl.innerHTML = '<p class="reglage-sous-texte">Chargement des avis…</p>';
  if (!shopOwnerId || !window.ivoireDataSync?.enabled || typeof window.ivoireDataSync.listShopReviews !== 'function') {
    if (listeEl) listeEl.innerHTML = '<p class="reglage-sous-texte">Aucun avis client pour le moment.</p>';
    return;
  }
  try {
    const reviews = await window.ivoireDataSync.listShopReviews(shopOwnerId);
    if (!reviews.length) {
      if (listeEl) listeEl.innerHTML = '<p class="reglage-sous-texte">Aucun avis client pour le moment. Les avis sont publiés après livraison.</p>';
      return;
    }
    const avg = (reviews.reduce((s, r) => s + (Number(r.rating) || 0), 0) / reviews.length).toFixed(1);
    if (resumeEl) {
      resumeEl.innerHTML = `⭐ ${avg} <span>(${reviews.length} avis)</span>`;
      resumeEl.classList.remove('cache');
    }
    if (listeEl) {
      listeEl.innerHTML = reviews.map(r => {
        const n = Math.min(5, Math.max(1, Number(r.rating) || 5));
        const stars = '★'.repeat(n) + '☆'.repeat(5 - n);
        const dt = r.created_at ? new Date(r.created_at).toLocaleDateString('fr-FR') : '';
        return `<div class="boutique-avis-carte">
          <div class="boutique-avis-entete">
            <b>${echapperHTML(r.buyer_name || 'Client vérifié')}</b>
            <span class="boutique-avis-etoiles">${stars}</span>
          </div>
          ${r.comment ? `<p class="boutique-avis-comment">${echapperHTML(r.comment)}</p>` : ''}
          <span class="boutique-avis-date">Achat vérifié · ${echapperHTML(dt)}</span>
        </div>`;
      }).join('');
    }
  } catch (_) {
    if (listeEl) listeEl.innerHTML = '<p class="reglage-sous-texte">Impossible de charger les avis.</p>';
  }
}

function selectionnerNoteBoutique(stars) {
  noteBoutiqueChoisie = Math.min(5, Math.max(1, Number(stars) || 5));
  document.querySelectorAll('#noterEtoilesBar .noter-etoile-btn').forEach(btn => {
    btn.classList.toggle('actif', Number(btn.dataset.star) <= noteBoutiqueChoisie);
  });
}
window.selectionnerNoteBoutique = selectionnerNoteBoutique;

function ouvrirNoterBoutique(orderId, shopOwnerId, shopName) {
  avisCibleData = { orderId, shopOwnerId, shopName };
  selectionnerNoteBoutique(5);
  const sub = document.getElementById('noterBoutiqueSousTitre');
  if (sub) sub.textContent = `Ton avis pour ${shopName || 'cette boutique'} (achat livré).`;
  const com = document.getElementById('noterBoutiqueComment');
  if (com) com.value = '';
  const etat = document.getElementById('etatNoterBoutique');
  if (etat) etat.textContent = '';
  document.getElementById('popupNoterBoutique')?.classList.remove('cache');
}
window.ouvrirNoterBoutique = ouvrirNoterBoutique;

function fermerNoterBoutique() {
  document.getElementById('popupNoterBoutique')?.classList.add('cache');
}
window.fermerNoterBoutique = fermerNoterBoutique;

async function soumettreAvisBoutique() {
  if (!avisCibleData) return;
  const uid = uidCompteActif();
  const comment = String(document.getElementById('noterBoutiqueComment')?.value || '').trim();
  const etat = document.getElementById('etatNoterBoutique');
  const btn = document.getElementById('btnEnvoyerAvisBoutique');
  if (!window.ivoireDataSync?.enabled || typeof window.ivoireDataSync.createShopReview !== 'function') {
    if (etat) etat.textContent = 'Service indisponible hors ligne.';
    return;
  }
  if (btn) btn.disabled = true;
  if (etat) etat.textContent = 'Publication en cours…';
  try {
    await window.ivoireDataSync.createShopReview({
      shopOwnerId: avisCibleData.shopOwnerId,
      buyerId: uid,
      orderId: avisCibleData.orderId,
      buyerName: monNom || 'Client',
      rating: noteBoutiqueChoisie,
      comment
    });
    if (typeof window.ivoireDataSync.createNotification === 'function') {
      try {
        await window.ivoireDataSync.createNotification(
          avisCibleData.shopOwnerId,
          'shop_review',
          '⭐ Nouvel avis client',
          `${monNom || 'Un client'} a attribué ${noteBoutiqueChoisie}/5 à ta boutique.`
        );
      } catch (_) {}
    }
    if (etat) etat.textContent = 'Merci ! Ton avis vérifié a été publié.';
    setTimeout(() => { fermerNoterBoutique(); }, 900);
  } catch (e) {
    const msg = String(e?.message || '').toLowerCase();
    if (etat) {
      etat.textContent = (msg.includes('duplicate') || msg.includes('unique'))
        ? 'Tu as déjà noté cette commande.'
        : 'Impossible de publier cet avis.';
    }
  } finally {
    if (btn) btn.disabled = false;
  }
}
window.soumettreAvisBoutique = soumettreAvisBoutique;

function ouvrirSignalement(targetType, targetId, targetName) {
  if (!targetId) return;
  signalementCibleData = { targetType: targetType || 'shop', targetId: String(targetId), targetName: targetName || '' };
  const txt = document.getElementById('signalementCibleTxt');
  if (txt) txt.textContent = `Cible : ${targetName || targetId}`;
  const det = document.getElementById('signalementDetails');
  if (det) det.value = '';
  const etat = document.getElementById('etatSignalement');
  if (etat) etat.textContent = '';
  document.getElementById('popupSignalement')?.classList.remove('cache');
}
window.ouvrirSignalement = ouvrirSignalement;

function fermerSignalement() {
  document.getElementById('popupSignalement')?.classList.add('cache');
}
window.fermerSignalement = fermerSignalement;

function signalerBoutiqueActive() {
  if (!boutiqueActiveData) return;
  const uid = boutiqueActiveData.uid || boutiqueActiveData.uidLocal || '';
  ouvrirSignalement('shop', uid, nomBoutiqueAffiche(boutiqueActiveData));
}
window.signalerBoutiqueActive = signalerBoutiqueActive;

function signalerCanalActif() {
  document.getElementById('canalMenuAdminPopup')?.classList.add('cache');
  if (!canalActifData) return;
  ouvrirSignalement('channel', canalActifData.id, canalActifData.title || 'Canal');
}
window.signalerCanalActif = signalerCanalActif;

async function soumettreSignalement() {
  if (!signalementCibleData) return;
  const uid = uidCompteActif();
  const reason = String(document.getElementById('signalementMotif')?.value || '').trim();
  const details = String(document.getElementById('signalementDetails')?.value || '').trim();
  const etat = document.getElementById('etatSignalement');
  const btn = document.getElementById('btnEnvoyerSignalement');
  if (!uid || !window.ivoireDataSync?.enabled || typeof window.ivoireDataSync.createModerationReport !== 'function') {
    if (etat) etat.textContent = 'Connecte-toi pour envoyer un signalement.';
    return;
  }
  if (btn) btn.disabled = true;
  if (etat) etat.textContent = 'Envoi en cours…';
  try {
    await window.ivoireDataSync.createModerationReport({
      reporterId: uid,
      reporterName: monNom || 'Utilisateur',
      targetType: signalementCibleData.targetType,
      targetId: signalementCibleData.targetId,
      targetName: signalementCibleData.targetName,
      reason,
      details
    });
    if (etat) etat.textContent = 'Signalement envoyé à la modération. Merci !';
    setTimeout(() => { fermerSignalement(); }, 950);
  } catch (_) {
    if (etat) etat.textContent = 'Erreur lors de l’envoi du signalement.';
  } finally {
    if (btn) btn.disabled = false;
  }
}
window.soumettreSignalement = soumettreSignalement;

function fermerBoutiquePro() {
  document.getElementById('popupBoutiquePro')?.classList.add('cache');
}
window.fermerBoutiquePro = fermerBoutiquePro;

function ouvrirBoutiqueDepuisProfilContact() {
  const uid = document.getElementById('btnVoirBoutiqueProfilContact')?.dataset?.uid;
  if (!uid) return;
  fermerProfilContact();
  ouvrirBoutiquePro(uid);
}
window.ouvrirBoutiqueDepuisProfilContact = ouvrirBoutiqueDepuisProfilContact;

function partagerBoutiqueActive() {
  const shop = boutiqueActiveData;
  if (!shop) return;
  const nom = nomBoutiqueAffiche(shop);
  const lienBoutique = `https://ismoss990-web.github.io/IvoireChat/?boutique=${encodeURIComponent((window.djeliVitrine?.shop && window.djeliVitrine.owner === shop.uid) ? window.djeliVitrine.shop : (shop.proShopId || shop.uid))}`;
  const texte = `Découvre la Boutique Pro "${nom}" sur DjeliBox (${shop.proCategory || 'Commerce'} • ${shop.proLocation || 'International'}) : ${lienBoutique}`;
  if (navigator.share) {
    navigator.share({ title: nom, text: texte }).catch(() => {});
  } else if (navigator.clipboard?.writeText) {
    navigator.clipboard.writeText(lienBoutique).then(() => afficherToastIvoire('Lien de la boutique copié !', 'success')).catch(() => afficherToastIvoire(lienBoutique, 'info'));
  } else {
    afficherToastDjeli(texte);
  }
}
window.partagerBoutiqueActive = partagerBoutiqueActive;

function estMonCompteProActif() {
  const uid = uidCompteActif();
  const moi = (utilisateurs || []).find(u => estMonCompteUtilisateur(u)) || {};
  if (moi.isPro !== undefined) return !!moi.isPro;
  const local = lireBoutiqueLocale(uid) || {};
  return !!local.isPro;
}

function cleChatsBoutiquePro(uid) {
  return 'ivoirechat-boutique-chats-v1:' + String(uid || uidCompteActif() || 'local');
}

function cleAchatsBoutiquePro(uid) {
  return 'ivoirechat-boutique-achats-v1:' + String(uid || uidCompteActif() || 'local');
}

function lireIdsChatsBoutiquePro() {
  try {
    const arr = JSON.parse(localStorage.getItem(cleChatsBoutiquePro()) || '[]');
    return new Set(Array.isArray(arr) ? arr.map(String) : []);
  } catch (_) {
    return new Set();
  }
}

function lireIdsAchatsBoutiquePro() {
  try {
    const arr = JSON.parse(localStorage.getItem(cleAchatsBoutiquePro()) || '[]');
    return new Set(Array.isArray(arr) ? arr.map(String) : []);
  } catch (_) {
    return new Set();
  }
}

function marquerChatBoutiquePro(destUid) {
  const id = String(destUid || '').trim();
  if (!id || id === uidCompteActif()) return;
  const set = lireIdsChatsBoutiquePro();
  set.add(id);
  try {
    localStorage.setItem(cleChatsBoutiquePro(), JSON.stringify(Array.from(set)));
  } catch (_) {}
}
window.marquerChatBoutiquePro = marquerChatBoutiquePro;

function marquerAchatBoutiquePro(shopUid) {
  const id = String(shopUid || '').trim();
  if (!id || id === uidCompteActif()) return;
  const set = lireIdsAchatsBoutiquePro();
  set.add(id);
  try {
    localStorage.setItem(cleAchatsBoutiquePro(), JSON.stringify(Array.from(set)));
  } catch (_) {}
}
window.marquerAchatBoutiquePro = marquerAchatBoutiquePro;

function estChatBoutiquePro(chat, idsSet, achatsSet, buyersSet) {
  if (!chat || chat.estGroupe || chat.estDiscussionPersonnelle) return false;
  if (!estMonCompteProActif()) return false;
  const uids = [chat.uid, chat.uidLocal, typeof identiteChat === 'function' ? identiteChat(chat) : '']
    .map(v => String(v || '').trim())
    .filter(Boolean);
  const aCommandeRecue = Array.isArray(chat.messages) && chat.messages.some(m => {
    const t = String(m?.texte || '');
    return !m.moi && (t.includes('🛒 Commande Boutique Pro') || t.includes('Boutique Pro'));
  });
  if (aCommandeRecue) return true;
  if (uids.some(u => buyersSet.has(u))) return true;
  if (uids.some(u => achatsSet.has(u))) return false;
  if (uids.some(u => idsSet.has(u))) return true;
  return false;
}

function estChatClientBoutique(chat) {
  if (!chat || chat.estGroupe || chat.estDiscussionPersonnelle) return false;
  if (chat.isBoutiqueChat || chat.boutiqueRole === 'client' || chat.boutiqueShopId) return true;
  const achatsSet = lireIdsAchatsBoutiquePro();
  const uids = [chat.uid, chat.uidLocal, typeof identiteChat === 'function' ? identiteChat(chat) : ''].map(v => String(v || '').trim()).filter(Boolean);
  if (uids.some(u => achatsSet.has(u))) return true;
  return Array.isArray(chat.messages) && chat.messages.some(m => m?.moi && String(m?.texte || '').includes('🛒 Commande Boutique Pro'));
}
function estDiscussionBoutique(chat) {
  if (!chat || chat.estGroupe || chat.estDiscussionPersonnelle) return false;
  return !!chat.isBoutiqueChat;
}
window.estDiscussionBoutique = estDiscussionBoutique;

function listerChatsBoutiquesClient() {
  return (mesChats || [])
    .map((c, index) => ({ c, index }))
    .filter(({ c }) => estDiscussionBoutique(c))
    .sort((a, b) => (Number(b.c.updatedAt) || 0) - (Number(a.c.updatedAt) || 0));
}
var shopMessagesCache = [];
var boiteBoutiqueActive = null;
var shopMessagesUnsub = null;

function lireShopMessagesLocaux(uid) {
  try { return JSON.parse(localStorage.getItem('ivoirechat-shop-messages:' + (uid || 'guest')) || '[]') || []; } catch (_) { return []; }
}
function sauverShopMessagesLocaux(uid, list) {
  try { localStorage.setItem('ivoirechat-shop-messages:' + (uid || 'guest'), JSON.stringify((list || []).slice(-300))); } catch (_) {}
}
async function chargerMessagesBoutiquesCloud(force = false) {
  const uid = uidCompteActif();
  if (!uid) return [];
  if (!shopMessagesCache.length || force) {
    const loc = lireShopMessagesLocaux(uid);
    if (loc.length && !shopMessagesCache.length) shopMessagesCache = loc;
  }
  if (window.ivoireDataSync?.enabled && typeof window.ivoireDataSync.listMyShopMessages === 'function') {
    try {
      const rows = await window.ivoireDataSync.listMyShopMessages(uid);
      if (Array.isArray(rows)) {
        shopMessagesCache = rows;
        sauverShopMessagesLocaux(uid, rows);
      }
      if (!shopMessagesUnsub && typeof window.ivoireDataSync.subscribeShopMessages === 'function') {
        shopMessagesUnsub = window.ivoireDataSync.subscribeShopMessages(uid, (m) => {
          if (!shopMessagesCache.some(x => x.id === m.id)) {
            shopMessagesCache.push(m);
            sauverShopMessagesLocaux(uid, shopMessagesCache);
            if (boiteBoutiqueActive && boiteBoutiqueActive.shopOwnerId === m.shopOwnerId && boiteBoutiqueActive.buyerId === m.buyerId) {
              renderMessagesBoiteBoutique();
              if (window.ivoireDataSync.markShopThreadRead) {
                window.ivoireDataSync.markShopThreadRead(m.shopOwnerId, m.buyerId, boiteBoutiqueActive.role).catch(() => {});
              }
            }
            actualiserCompteurBoutiquePro();
            if (!document.getElementById('popupMessagesBoutiquesClient')?.classList.contains('cache')) renderListeMessagesBoutiquesClient();
            if (!document.getElementById('proPanneauMessages')?.classList.contains('cache')) chargerMessagesClientsPro();
          }
        });
      }
    } catch (_) {}
  }
  actualiserCompteurBoutiquePro();
  return shopMessagesCache;
}
window.chargerMessagesBoutiquesCloud = chargerMessagesBoutiquesCloud;

async function envoyerMessageBoutiqueDirect({ shopOwnerId, shopId, shopName, buyerId, buyerName, senderRole, text, mediaUrl = '', mediaType = '', isOrder = false }) {
  const uid = uidCompteActif();
  const cleanText = String(text || '').trim();
  const cleanMedia = String(mediaUrl || '').trim();
  if (!uid || !shopOwnerId || !buyerId || (!cleanText && !cleanMedia)) return null;
  let saved = null;
  if (window.ivoireDataSync?.enabled && typeof window.ivoireDataSync.sendShopMessage === 'function') {
    saved = await window.ivoireDataSync.sendShopMessage({
      shopOwnerId, shopId: shopId || shopOwnerId, buyerId, senderId: uid,
      senderRole, buyerName, shopName, text: cleanText, mediaUrl: cleanMedia, mediaType, isOrder
    });
  } else {
    saved = {
      id: 'sm-' + Date.now(),
      shopOwnerId, shopId: shopOwnerId, buyerId, senderId: uid,
      senderRole, buyerName, shopName, text: cleanText, mediaUrl: cleanMedia, mediaType, isOrder,
      readByBuyer: senderRole === 'buyer', readByShop: senderRole === 'shop',
      createdAt: new Date().toISOString()
    };
  }
  if (saved && !shopMessagesCache.some(x => x.id === saved.id)) {
    shopMessagesCache.push(saved);
    sauverShopMessagesLocaux(uid, shopMessagesCache);
  }
  actualiserCompteurBoutiquePro();
  return saved;
}

function listerFilsBoutiqueClient() {
  const uid = uidCompteActif();
  const map = new Map();
  (shopMessagesCache || []).forEach(m => {
    if (m.buyerId !== uid) return;
    const key = m.shopOwnerId;
    const cur = map.get(key) || { shopOwnerId: key, shopId: m.shopId || key, shopName: m.shopName || 'Boutique Pro', lastMsg: m, unread: 0 };
    if (new Date(m.createdAt) >= new Date(cur.lastMsg.createdAt)) cur.lastMsg = m;
    if (!m.readByBuyer && m.senderRole === 'shop') cur.unread++;
    if (m.shopName) cur.shopName = m.shopName;
    map.set(key, cur);
  });
  return Array.from(map.values()).map(f => {
    const sh = (boutiquesProCache || []).find(b => b.uid === f.shopOwnerId || b.proShopId === f.shopId) || (utilisateurs || []).find(u => u.uid === f.shopOwnerId);
    if (sh) {
      f.shopName = nomBoutiqueAffiche(sh);
      f.shopAvatar = photoBoutiqueSeule(sh);
      f.shopId = sh.proShopId || f.shopId;
    }
    return f;
  }).sort((a, b) => new Date(b.lastMsg.createdAt) - new Date(a.lastMsg.createdAt));
}

function listerFilsBoutiqueVendeur() {
  const uid = uidCompteActif();
  const map = new Map();
  (shopMessagesCache || []).forEach(m => {
    if (m.shopOwnerId !== uid) return;
    const key = m.buyerId;
    const cur = map.get(key) || { buyerId: key, buyerName: m.buyerName || 'Client', shopOwnerId: uid, shopId: m.shopId || uid, lastMsg: m, unread: 0 };
    if (new Date(m.createdAt) >= new Date(cur.lastMsg.createdAt)) cur.lastMsg = m;
    if (!m.readByShop && m.senderRole === 'buyer') cur.unread++;
    if (m.buyerName && m.buyerName !== 'Client') cur.buyerName = m.buyerName;
    map.set(key, cur);
  });
  return Array.from(map.values()).sort((a, b) => new Date(b.lastMsg.createdAt) - new Date(a.lastMsg.createdAt));
}

function actualiserBadgeMessagesBoutiquesClient() {
  const b = document.getElementById('badgeMessagesBoutiquesClient');
  if (!b) return;
  const unreadClient = listerFilsBoutiqueClient().reduce((acc, f) => acc + (Number(f.unread) || 0), 0);
  const unreadVendeur = (typeof listerFilsBoutiqueVendeur === 'function' ? listerFilsBoutiqueVendeur() : []).reduce((acc, f) => acc + (Number(f.unread) || 0), 0);
  const total = unreadClient + unreadVendeur;
  b.textContent = String(total);
  b.classList.toggle('cache', total <= 0);
}

function renderListeMessagesBoutiquesClient() {
  const box = document.getElementById('listeMessagesBoutiquesClient');
  if (!box) return;
  const fils = listerFilsBoutiqueClient();
  if (!fils.length) {
    box.innerHTML = '<div class="boutiques-vide"><span class="material-icons">storefront</span><b>Aucun message boutique</b><small>Tes échanges avec les boutiques apparaîtront ici, 100 % séparés de tes discussions privées.</small></div>';
    return;
  }
  box.innerHTML = fils.map(f => {
    const heure = new Date(f.lastMsg.createdAt).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });
    const av = f.shopAvatar
      ? `<img class="avatar avatar-msg-pro" src="${echapperHTML(f.shopAvatar)}" alt="${echapperHTML(f.shopName)}"/>`
      : `<div class="avatar avatar-msg-pro" style="background:${couleurPour(f.shopName)}">${echapperHTML(f.shopName.charAt(0).toUpperCase())}</div>`;
    return `<article class="carte-commande-pro carte-msg-pro ${f.unread > 0 ? 'non-lu' : ''}" onclick="ouvrirFilBoutiqueClient('${echapperHTML(f.shopOwnerId)}')">
      <div class="msg-pro-ligne">
        ${av}
        <div class="msg-pro-infos">
          <div class="msg-pro-entete"><b>${echapperHTML(f.shopName)} ${badgeProHTML({ isPro: true })}</b><small>${echapperHTML(heure)}</small></div>
          <p class="msg-pro-extrait">${echapperHTML(f.lastMsg.text || (f.lastMsg.mediaUrl ? '📷 Photo' : ''))}</p>
        </div>
        ${f.unread > 0 ? `<span class="badge-cmd-pro">${f.unread}</span>` : '<span class="material-icons msg-pro-chevron">chevron_right</span>'}
      </div>
    </article>`;
  }).join('');
}

async function ouvrirMessagesBoutiquesClient() {
  const modal = document.getElementById('popupMessagesBoutiquesClient');
  if (!modal) return;
  modal.classList.remove('cache');
  renderListeMessagesBoutiquesClient();
  await chargerMessagesBoutiquesCloud(true);
  renderListeMessagesBoutiquesClient();
  actualiserBadgeMessagesBoutiquesClient();
}
function fermerMessagesBoutiquesClient() {
  document.getElementById('popupMessagesBoutiquesClient')?.classList.add('cache');
}
function ouvrirFilBoutiqueClient(shopOwnerId) {
  const f = listerFilsBoutiqueClient().find(x => x.shopOwnerId === shopOwnerId);
  if (!f) return;
  ouvrirBoiteDiscussionBoutique({
    shopOwnerId: f.shopOwnerId,
    shopId: f.shopId,
    shopName: f.shopName,
    shopAvatar: f.shopAvatar || '',
    buyerId: uidCompteActif(),
    buyerName: monNom || 'Client',
    role: 'buyer'
  });
}
window.ouvrirMessagesBoutiquesClient = ouvrirMessagesBoutiquesClient;
window.fermerMessagesBoutiquesClient = fermerMessagesBoutiquesClient;
window.ouvrirFilBoutiqueClient = ouvrirFilBoutiqueClient;

function renderMessagesBoiteBoutique() {
  const box = document.getElementById('boiteBoutiqueMessages');
  if (!box || !boiteBoutiqueActive) return;
  const { shopOwnerId, buyerId, role } = boiteBoutiqueActive;
  const msgs = (shopMessagesCache || []).filter(m => m.shopOwnerId === shopOwnerId && m.buyerId === buyerId);
  if (!msgs.length) {
    box.innerHTML = '<div class="boutiques-vide"><span class="material-icons">chat_bubble_outline</span><b>Démarre la discussion</b><small>Cet échange reste uniquement dans l’espace Boutique, séparé de tes chats privés.</small></div>';
    return;
  }
  let _shopLastDay = '';
  box.innerHTML = msgs.map(m => {
    const ts = Number(new Date(m.createdAt).getTime()) || 0;
    let sepHtml = '';
    if (ts > 0 && typeof cleJourDate === 'function' && typeof libelleDateDiscussion === 'function') {
      const jour = cleJourDate(ts);
      if (jour && jour !== _shopLastDay) {
        _shopLastDay = jour;
        sepHtml = `<div class="separateur-date-msg"><span>${echapperHTML(libelleDateDiscussion(ts))}</span></div>`;
      }
    }
    const estMoi = (role === 'shop' && m.senderRole === 'shop') || (role === 'buyer' && m.senderRole === 'buyer');
    const h = new Date(m.createdAt).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });
    const imgHtml = m.mediaUrl ? `<img class="boite-msg-img" src="${echapperHTML(m.mediaUrl)}" alt="Photo" onclick="ouvrirApercuPhotoModal('${echapperHTML(m.mediaUrl)}','Photo boutique')"/>` : '';
    const locMatch = String(m.text || '').match(/https?:\/\/(?:www\.)?(?:maps\.google\.com\/?\?q=|google\.com\/maps\?q=)(-?\d+(?:\.\d+)?),\s*(-?\d+(?:\.\d+)?)/i);
    let txtHtml = '';
    if (locMatch) {
      const lat = Number(locMatch[1]);
      const lng = Number(locMatch[2]);
      const delta = 0.006;
      const bbox = [lng - delta, lat - delta, lng + delta, lat + delta].map(v => v.toFixed(6)).join('%2C');
      const titreLoc = /boutique/i.test(String(m.text || '')) ? 'Position de la boutique' : 'Position pour la livraison';
      const gmapsUrl = `https://www.google.com/maps?q=${encodeURIComponent(lat + ',' + lng)}`;
      // Vraie photo/nom de l'expéditeur du fil boutique (jamais celle du chat privé)
      let pinPhoto = '';
      let pinNom = '';
      if (estMoi) {
        pinPhoto = (role === 'shop' ? (boiteBoutiqueActive?.shopPhoto || '') : '')
          || (typeof lireValeurCompte === 'function' ? lireValeurCompte('ivoirechat-photo', '') : '')
          || (document.getElementById('photoProfil')?.getAttribute('src') || '');
        pinNom = role === 'shop' ? (boiteBoutiqueActive?.shopName || 'Boutique') : (monNom || 'Client');
      } else {
        const headerAv = document.querySelector('#boiteBoutiqueAvatar img');
        pinPhoto = (role === 'shop' ? (boiteBoutiqueActive?.buyerPhoto || '') : (boiteBoutiqueActive?.shopPhoto || ''))
          || (headerAv ? (headerAv.currentSrc || headerAv.src || '') : '');
        pinNom = role === 'shop' ? (boiteBoutiqueActive?.buyerName || 'Client') : (boiteBoutiqueActive?.shopName || 'Boutique');
      }
      txtHtml = `<div class="carte-position-message carte-boutique-propre" data-pin-photo="${echapperHTML(pinPhoto)}" data-pin-name="${echapperHTML(pinNom)}">` +
        `<div class="apercu-carte-position"><iframe title="Carte OpenStreetMap de la position" loading="lazy" referrerpolicy="no-referrer" src="https://www.openstreetmap.org/export/embed.html?bbox=${bbox}&amp;layer=mapnik&amp;marker=${encodeURIComponent(lat + ',' + lng)}" style="display:block;width:100%;height:100%;border:0;"></iframe></div>` +
        `<div class="infos-carte-position"><b>${echapperHTML(titreLoc)}</b>` +
        `<a href="${gmapsUrl}" target="_blank" rel="noopener noreferrer" class="btn-ouvrir-gmaps-boutique">Ouvrir dans Google Maps</a></div></div>`;
    } else if (m.text) {
      txtHtml = `<div>${echapperHTML(m.text)}</div>`;
    }
    return `${sepHtml}<div class="boite-msg-bulle ${estMoi ? 'moi' : 'autre'}${locMatch ? ' est-carte' : ''}">${imgHtml}${txtHtml}<small class="boite-msg-heure">${echapperHTML(h)}</small></div>`;
  }).join('');
  box.scrollTop = box.scrollHeight;
}

async function ouvrirBoiteDiscussionBoutique(ctx) {
  const modal = document.getElementById('popupBoiteDiscussionBoutique');
  if (!modal || !ctx?.shopOwnerId || !ctx?.buyerId) return;
  boiteBoutiqueActive = { ...ctx };
  const titreEl = document.getElementById('boiteBoutiqueTitre');
  const sousEl = document.getElementById('boiteBoutiqueSousTitre');
  const avEl = document.getElementById('boiteBoutiqueAvatar');
  const btnVit = document.getElementById('btnVoirVitrineDepuisBoite');
  const inp = document.getElementById('boiteBoutiqueInput');

  const isShopSide = ctx.role === 'shop';
  const nomAffiche = isShopSide ? (ctx.buyerName || 'Client') : (ctx.shopName || 'Boutique Pro');
  if (titreEl) titreEl.innerHTML = echapperHTML(nomAffiche) + (!isShopSide ? badgeProHTML({ isPro: true }) : '');
  if (sousEl) sousEl.textContent = isShopSide ? 'Client de ta boutique' : 'Boutique Pro · Espace séparé';
  if (avEl) appliquerAvatar(avEl, isShopSide ? (ctx.buyerAvatar || '') : (ctx.shopAvatar || ''), nomAffiche, couleurPour(nomAffiche));
  if (btnVit) btnVit.classList.toggle('cache', isShopSide);
  if (inp) inp.placeholder = isShopSide ? 'Répondre au client…' : 'Écrire à la boutique…';
  document.getElementById('boiteBoutiquePlusMenu')?.classList.add('cache');
  document.getElementById('boiteBoutiqueProduitsPicker')?.classList.add('cache');
  const moiPro = isShopSide ? (utilisateurs.find(u => estMonCompteUtilisateur(u)) || {}) : {};
  document.getElementById('btnBoiteBoutiquePartagerProduit')?.classList.toggle('cache', !isShopSide);
  document.getElementById('btnBoiteBoutiqueLienPaiement')?.classList.toggle('cache', !isShopSide || !(moiPro.proPaymentLink && /^https?:\/\//i.test(moiPro.proPaymentLink)));

  modal.classList.remove('cache');
  await chargerMessagesBoutiquesCloud(true);
  (shopMessagesCache || []).forEach(m => {
    if (m.shopOwnerId === ctx.shopOwnerId && m.buyerId === ctx.buyerId) {
      if (isShopSide) m.readByShop = true;
      else m.readByBuyer = true;
    }
  });
  sauverShopMessagesLocaux(uidCompteActif(), shopMessagesCache);
  renderMessagesBoiteBoutique();
  if (window.ivoireDataSync?.markShopThreadRead) {
    window.ivoireDataSync.markShopThreadRead(ctx.shopOwnerId, ctx.buyerId, ctx.role).catch(() => {});
  }
  actualiserCompteurBoutiquePro();
}
function fermerBoiteDiscussionBoutique() {
  document.getElementById('popupBoiteDiscussionBoutique')?.classList.add('cache');
  if (boiteBoutiqueActive?.role === 'buyer' && !document.getElementById('popupMessagesBoutiquesClient')?.classList.contains('cache')) {
    renderListeMessagesBoutiquesClient();
  }
  if (boiteBoutiqueActive?.role === 'shop' && !document.getElementById('proPanneauMessages')?.classList.contains('cache')) {
    chargerMessagesClientsPro();
  }
  boiteBoutiqueActive = null;
}
function ouvrirVitrineDepuisBoiteBoutique() {
  if (!boiteBoutiqueActive) return;
  const cible = boiteBoutiqueActive.shopId || boiteBoutiqueActive.shopOwnerId;
  fermerBoiteDiscussionBoutique();
  ouvrirBoutiquePro(cible);
}
async function envoyerMessageBoiteBoutique() {
  if (!boiteBoutiqueActive) return;
  const inp = document.getElementById('boiteBoutiqueInput');
  const txt = String(inp?.value || '').trim();
  if (!txt) return;
  inp.value = '';
  if (inp.id === 'boiteBoutiqueInput') autoAjusterChamp(inp, 130);
  try {
    await envoyerMessageBoutiqueDirect({
      shopOwnerId: boiteBoutiqueActive.shopOwnerId,
      shopId: boiteBoutiqueActive.shopId,
      shopName: boiteBoutiqueActive.shopName,
      buyerId: boiteBoutiqueActive.buyerId,
      buyerName: boiteBoutiqueActive.buyerName,
      senderRole: boiteBoutiqueActive.role,
      text: txt
    });
    renderMessagesBoiteBoutique();
  } catch (e) {
    afficherToastDjeli('Envoi impossible : ' + (e?.message || 'vérifie le script SQL boutique'));
  }
}
window.ouvrirBoiteDiscussionBoutique = ouvrirBoiteDiscussionBoutique;
window.fermerBoiteDiscussionBoutique = fermerBoiteDiscussionBoutique;

async function envoyerPositionBoiteBoutique() {
  if (!boiteBoutiqueActive) return;
  document.getElementById('boiteBoutiquePlusMenu')?.classList.add('cache');
  if (!navigator.geolocation) {
    afficherToastDjeli('La géolocalisation n’est pas disponible sur cet appareil.');
    return;
  }
  afficherToastDjeli('Récupération de ta position pour la livraison…');
  navigator.geolocation.getCurrentPosition(
    async (pos) => {
      try {
        const lat = Number(pos.coords.latitude).toFixed(6);
        const lng = Number(pos.coords.longitude).toFixed(6);
        const lien = `https://maps.google.com/?q=${lat},${lng}`;
        const label = boiteBoutiqueActive?.role === 'shop'
          ? `📍 Position de la boutique : ${lien}`
          : `📍 Ma position pour la livraison : ${lien}`;
        await envoyerMessageBoutiqueDirect({
          shopOwnerId: boiteBoutiqueActive.shopOwnerId,
          shopId: boiteBoutiqueActive.shopId,
          shopName: boiteBoutiqueActive.shopName,
          buyerId: boiteBoutiqueActive.buyerId,
          buyerName: boiteBoutiqueActive.buyerName,
          senderRole: boiteBoutiqueActive.role,
          text: label
        });
        renderMessagesBoiteBoutique();
        afficherToastDjeli('Position envoyée dans la discussion !');
      } catch (e) {
        afficherToastDjeli('Envoi impossible : ' + (e?.message || 'réessaie'));
      }
    },
    (err) => {
      const msg = err?.code === 1
        ? 'Autorise la localisation pour envoyer ta position.'
        : 'Impossible de récupérer ta position actuellement.';
      afficherToastDjeli(msg);
    },
    { enableHighAccuracy: true, timeout: 12000, maximumAge: 15000 }
  );
}
window.envoyerPositionBoiteBoutique = envoyerPositionBoiteBoutique;

window.ouvrirVitrineDepuisBoiteBoutique = ouvrirVitrineDepuisBoiteBoutique;
window.envoyerMessageBoiteBoutique = envoyerMessageBoiteBoutique;

function basculerMenuPlusBoiteBoutique() {
  document.getElementById('boiteBoutiqueProduitsPicker')?.classList.add('cache');
  document.getElementById('boiteBoutiquePlusMenu')?.classList.toggle('cache');
}
window.basculerMenuPlusBoiteBoutique = basculerMenuPlusBoiteBoutique;

function ouvrirPhotoBoiteBoutique(mode) {
  document.getElementById('boiteBoutiquePlusMenu')?.classList.add('cache');
  const id = mode === 'camera' ? 'boiteBoutiqueCamInput' : 'boiteBoutiqueImageInput';
  const el = document.getElementById(id);
  if (el) { el.value = ''; el.click(); }
}
window.ouvrirPhotoBoiteBoutique = ouvrirPhotoBoiteBoutique;

async function envoyerImageBoiteBoutique(event) {
  const rawFiles = Array.from(event?.target?.files || []);
  if (!rawFiles.length || !boiteBoutiqueActive) return;
  const files = await preparerEtValiderMedias(rawFiles, 'image', 4);
  if (!files.length) { if (event?.target) event.target.value = ''; return; }
  const uid = uidCompteActif();
  const inp = document.getElementById('boiteBoutiqueInput');
  const caption = String(inp?.value || '').trim();
  if (inp) {
    inp.value = '';
    if (inp.id === 'boiteBoutiqueInput') autoAjusterChamp(inp, 130);
  }
  try {
    for (let i = 0; i < files.length; i++) {
      const file = files[i];
      let mediaUrl = '';
      if (window.ivoireDataSync?.enabled && typeof window.ivoireDataSync.uploadMedia === 'function') {
        const up = await window.ivoireDataSync.uploadMedia(uid, file, 'shop-chat');
        mediaUrl = up?.url || '';
      } else {
        mediaUrl = await new Promise((res, rej) => {
          const r = new FileReader();
          r.onload = () => res(String(r.result || ''));
          r.onerror = rej;
          r.readAsDataURL(file);
        });
      }
      if (!mediaUrl) continue;
      await envoyerMessageBoutiqueDirect({
        shopOwnerId: boiteBoutiqueActive.shopOwnerId,
        shopId: boiteBoutiqueActive.shopId,
        shopName: boiteBoutiqueActive.shopName,
        buyerId: boiteBoutiqueActive.buyerId,
        buyerName: boiteBoutiqueActive.buyerName,
        senderRole: boiteBoutiqueActive.role,
        text: i === 0 ? caption : '',
        mediaUrl,
        mediaType: 'image'
      });
    }
    renderMessagesBoiteBoutique();
  } catch (e) {
    if (typeof afficherToastIvoire === 'function') {
      afficherToastIvoire('Envoi de la photo impossible : ' + (e?.message || 'erreur réseau'), 'error');
    }
  } finally {
    if (event?.target) event.target.value = '';
  }
}
window.envoyerImageBoiteBoutique = envoyerImageBoiteBoutique;

async function ouvrirSelecteurProduitBoiteBoutique() {
  document.getElementById('boiteBoutiquePlusMenu')?.classList.add('cache');
  const box = document.getElementById('boiteBoutiqueProduitsPicker');
  if (!box || !boiteBoutiqueActive) return;
  box.classList.remove('cache');
  if (!mesProduitsProCache?.length && window.ivoireDataSync?.listShopProducts) {
    try { mesProduitsProCache = await window.ivoireDataSync.listShopProducts(uidCompteActif()); } catch (_) {}
  }
  const items = mesProduitsProCache || [];
  if (!items.length) {
    box.innerHTML = '<small class="reglage-sous-texte">Aucun article dans ton catalogue.</small>';
    return;
  }
  const moi = utilisateurs.find(u => estMonCompteUtilisateur(u)) || {};
  const dev = (window.djeliShopActif?.currency) || deviseBoutiqueUtilisateur(moi);
  box.innerHTML = items.map(p => `<button type="button" class="boite-picker-item" onclick="envoyerProduitDansBoiteBoutique('${echapperHTML(p.id)}')">
    <div><b>${echapperHTML(p.title)}</b><small>${echapperHTML((window.djeliFormaterPrixEnDevise ? window.djeliFormaterPrixEnDevise(p.price, dev) : formaterPrixDevise(p.price, dev)))}${p.variants ? ' · ' + echapperHTML(p.variants) : ''}</small></div>
    <span class="material-icons">send</span>
  </button>`).join('');
}
window.ouvrirSelecteurProduitBoiteBoutique = ouvrirSelecteurProduitBoiteBoutique;

async function envoyerProduitDansBoiteBoutique(productId) {
  document.getElementById('boiteBoutiqueProduitsPicker')?.classList.add('cache');
  if (!boiteBoutiqueActive) return;
  const p = (mesProduitsProCache || []).find(x => String(x.id) === String(productId));
  if (!p) return;
  const moi = utilisateurs.find(u => estMonCompteUtilisateur(u)) || {};
  const dev = (window.djeliShopActif?.currency) || deviseBoutiqueUtilisateur(moi);
  const txt = `🛍️ ${p.title}
💰 ${(window.djeliFormaterPrixEnDevise ? window.djeliFormaterPrixEnDevise(p.price, dev) : formaterPrixDevise(p.price, dev))}${p.variants ? `
🏷️ ${p.variants}` : ''}${p.description ? `
${p.description}` : ''}`;
  await envoyerMessageBoutiqueDirect({
    shopOwnerId: boiteBoutiqueActive.shopOwnerId,
    shopId: boiteBoutiqueActive.shopId,
    shopName: boiteBoutiqueActive.shopName,
    buyerId: boiteBoutiqueActive.buyerId,
    buyerName: boiteBoutiqueActive.buyerName,
    senderRole: boiteBoutiqueActive.role,
    text: txt,
    mediaUrl: p.imageUrl || '',
    mediaType: p.imageUrl ? 'image' : ''
  });
  renderMessagesBoiteBoutique();
}
window.envoyerProduitDansBoiteBoutique = envoyerProduitDansBoiteBoutique;

async function envoyerLienPaiementBoiteBoutique() {
  document.getElementById('boiteBoutiquePlusMenu')?.classList.add('cache');
  if (!boiteBoutiqueActive) return;
  const moi = utilisateurs.find(u => estMonCompteUtilisateur(u)) || {};
  const link = String(moi.proPaymentLink || '').trim();
  if (!link) return;
  await envoyerMessageBoutiqueDirect({
    shopOwnerId: boiteBoutiqueActive.shopOwnerId,
    shopId: boiteBoutiqueActive.shopId,
    shopName: boiteBoutiqueActive.shopName,
    buyerId: boiteBoutiqueActive.buyerId,
    buyerName: boiteBoutiqueActive.buyerName,
    senderRole: boiteBoutiqueActive.role,
    text: `💳 Lien de paiement de la boutique :
${link}`
  });
  renderMessagesBoiteBoutique();
}
window.envoyerLienPaiementBoiteBoutique = envoyerLienPaiementBoiteBoutique;

function actualiserCompteurBoutiquePro() {
  const pendingOrders = (typeof commandesRecuesCache !== 'undefined' && Array.isArray(commandesRecuesCache) ? commandesRecuesCache : []).filter(o => ['pending', 'confirmed', 'shipped'].includes(String(o?.status || '').toLowerCase())).length;
  const unreadMsgs = listerFilsBoutiqueVendeur().reduce((acc, f) => acc + (Number(f.unread) || 0), 0);
  const total = pendingOrders + unreadMsgs;

  const badgeMsgs = document.getElementById('badgeMessagesPro');
  if (badgeMsgs) {
    badgeMsgs.textContent = String(unreadMsgs);
    badgeMsgs.classList.toggle('cache', unreadMsgs <= 0);
  }
  actualiserBadgeMessagesBoutiquesClient();
  const badgeTotal = document.getElementById('badgeProfilBoutiqueTotal');
  if (badgeTotal) {
    badgeTotal.textContent = String(total);
    badgeTotal.classList.toggle('cache', total <= 0);
  }
}
window.actualiserCompteurBoutiquePro = actualiserCompteurBoutiquePro;

async function chargerMessagesClientsPro() {
  const box = document.getElementById('listeMessagesClientsPro');
  actualiserCompteurBoutiquePro();
  if (!box) return;
  if (!estMonCompteProActif()) {
    box.innerHTML = '<p class="reglage-sous-texte">Active ton Compte Pro dans l’onglet <b>⚙️ Boutique</b> pour recevoir ici les messages de tes clients.</p>';
    return;
  }
  await chargerMessagesBoutiquesCloud(true);
  const boutiqueId = window.djeliShopActif?.id || uidCompteActif();
  const items = listerFilsBoutiqueVendeur().filter(f => (shopMessagesCache || []).some(m => m.buyerId === f.buyerId && m.shopOwnerId === uidCompteActif() && m.shopId === boutiqueId));
  if (!items.length) {
    box.innerHTML = '<p class="reglage-sous-texte">Aucun message client reçu pour ta boutique pour le moment.</p>';
    return;
  }
  const missingIds = items.map(f => f.buyerId).filter(id => id && !(utilisateurs || []).some(u => (u.uid || u.uidLocal) === id && u.photoURL));
  if (missingIds.length && window.ivoireDataSync?.getPublicProfiles) {
    try {
      const profs = await window.ivoireDataSync.getPublicProfiles(missingIds);
      (profs || []).forEach(p => {
        const ex = (utilisateurs || []).find(u => (u.uid || u.uidLocal) === p.uid);
        if (ex) { if (p.photoURL) ex.photoURL = p.photoURL; if (p.displayName) ex.nom = p.displayName; }
        else utilisateurs.push({ uid: p.uid, uidLocal: p.uid, nom: p.displayName || 'Client', photoURL: p.photoURL || '' });
      });
    } catch (_) {}
  }
  box.innerHTML = items.map(f => {
    const uCli = (utilisateurs || []).find(u => (u.uid || u.uidLocal) === f.buyerId) || {};
    const nom = f.buyerName || uCli.nom || 'Client';
    const avCli = photoUtilisateur(uCli)
      ? `<img class="avatar avatar-msg-pro" src="${echapperHTML(photoUtilisateur(uCli))}" alt="${echapperHTML(nom)}"/>`
      : `<div class="avatar avatar-msg-pro" style="background:${couleurPour(nom)}">${echapperHTML(nom.charAt(0).toUpperCase())}</div>`;
    const heure = new Date(f.lastMsg.createdAt).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });
    return `<article class="carte-commande-pro carte-msg-pro ${f.unread > 0 ? 'non-lu' : ''}" onclick="ouvrirFilBoutiqueVendeur('${echapperHTML(f.buyerId)}')">
      <div class="msg-pro-ligne">
        ${avCli}
        <div class="msg-pro-infos">
          <div class="msg-pro-entete">
            <b>${echapperHTML(nom)}</b>
            <small>${echapperHTML(heure)}</small>
          </div>
          <p class="msg-pro-extrait">${echapperHTML(f.lastMsg.text || '')}</p>
        </div>
        ${f.unread > 0 ? `<span class="badge-cmd-pro">${f.unread}</span>` : '<span class="material-icons msg-pro-chevron">chevron_right</span>'}
      </div>
    </article>`;
  }).join('');
}
function ouvrirFilBoutiqueVendeur(buyerId) {
  const f = listerFilsBoutiqueVendeur().find(x => x.buyerId === buyerId);
  if (!f) return;
  const moi = utilisateurs.find(u => estMonCompteUtilisateur(u)) || {};
  const uCli = (utilisateurs || []).find(u => (u.uid || u.uidLocal) === f.buyerId) || {};
  ouvrirBoiteDiscussionBoutique({
    shopOwnerId: uidCompteActif(),
    shopId: window.djeliShopActif?.id || moi.proShopId || uidCompteActif(),
    shopName: nomBoutiqueAffiche(moi),
    shopAvatar: photoBoutiqueSeule(moi),
    buyerId: f.buyerId,
    buyerName: f.buyerName || uCli.nom || 'Client',
    buyerAvatar: photoUtilisateur(uCli),
    role: 'shop'
  });
}
window.ouvrirFilBoutiqueVendeur = ouvrirFilBoutiqueVendeur;
window.chargerMessagesClientsPro = chargerMessagesClientsPro;

function ouvrirChatClientDepuisPro(chatIndex) {
  if (typeof chatIndex !== 'number' || chatIndex < 0 || !mesChats[chatIndex]) return;
  ouvrirDiscussion(chatIndex);
}
window.ouvrirChatClientDepuisPro = ouvrirChatClientDepuisPro;


// ===== MODULE CANAUX PUBLICS & VIP + PUBLICITÉS SPONSORISÉES + LIVE =====
function badgeCanalHTML(accessType) {
  if (accessType === 'vip') {
    return '<span class="badge-canal-vip" title="Canal VIP"><span class="material-icons">workspace_premium</span></span>';
  }
  return '<span class="badge-canal-public">Public</span>';
}

function filtrerCanauxListe(filtre) {
  filtreCanauxActif = String(filtre || 'tous');
  document.querySelectorAll('#canauxFiltresBar .cat-pill').forEach(b => {
    b.classList.toggle('actif', b.dataset.filtre === filtreCanauxActif);
  });
  afficherListeCanaux(document.getElementById('rechCanaux')?.value || document.getElementById('rechChats')?.value || '');
  if (typeof rafraichirApercusCanaux === 'function') rafraichirApercusCanaux(true).catch(() => {});
  if (typeof actualiserTousLesBadges === 'function') actualiserTousLesBadges();
}
window.filtrerCanauxListe = filtrerCanauxListe;

async function chargerCanauxPublicsEtVip() {
  const box = document.getElementById('listeCanauxVip');
  const uid = uidCompteActif();
  if (box && !canauxListeCache.length) {
    box.innerHTML = '<div class="boutiques-vide"><span class="material-icons">campaign</span><p>Chargement des canaux…</p></div>';
  }
  if (window.ivoireDataSync?.enabled && typeof window.ivoireDataSync.listChannels === 'function') {
    try {
      const [chs, mems, ads] = await Promise.all([
        window.ivoireDataSync.listChannels(60),
        uid ? window.ivoireDataSync.listMyChannelMemberships(uid) : Promise.resolve([]),
        typeof window.ivoireDataSync.listSponsoredAds === 'function' ? window.ivoireDataSync.listSponsoredAds('both') : Promise.resolve([])
      ]);
      canauxListeCache = Array.isArray(chs) ? chs : [];
      mesAdhesionsCanauxMap = {};
      (mems || []).forEach(m => {
        if (m?.channel_id) mesAdhesionsCanauxMap[m.channel_id] = m;
      });
      pubsSponsoriseesCache = Array.isArray(ads) ? ads : [];
    } catch (_) {}
  }
  afficherListeCanaux(document.getElementById('rechChats')?.value || '');
}
window.chargerCanauxPublicsEtVip = chargerCanauxPublicsEtVip;

function cartePubSponsoriseeHTML(ad, mode = 'list') {
  if (!ad) return '';
  if (!canalAdViewsTracked.has(ad.id)) {
    canalAdViewsTracked.add(ad.id);
    if (window.ivoireDataSync?.trackAdView) window.ivoireDataSync.trackAdView(ad.id);
  }
  const _estVidPub = ad.imageUrl && /\.(mp4|webm|mov|m4v)(\?|$)/i.test(String(ad.imageUrl));
  const img = ad.imageUrl
    ? (_estVidPub
        ? `<video class="pub-sponso-img pub-sponso-video" src="${echapperHTML(ad.imageUrl)}" autoplay muted loop playsinline preload="metadata"></video>`
        : `<img class="pub-sponso-img" src="${echapperHTML(ad.imageUrl)}" alt="${echapperHTML(ad.title)}"/>`)
    : `<div class="pub-sponso-ico"><span class="material-icons">campaign</span></div>`;
  return `<article class="carte-pub-sponsorisee ${mode === 'feed' ? 'in-feed' : ''}" onclick="ouvrirActionPubSponsorisee('${echapperHTML(ad.id)}')">
    <span class="pub-badge-sponso">Sponsorisé</span>
    <div class="pub-sponso-corps">
      ${img}
      <div class="pub-sponso-infos">
        <b>${echapperHTML(ad.title)}</b>
        ${ad.subtitle ? `<small>${echapperHTML(ad.subtitle)}</small>` : ''}
      </div>
      <span class="pub-cta-btn">${echapperHTML(ad.ctaLabel || 'Voir')}</span>
    </div>
  </article>`;
}

function afficherListeCanaux(filtreTxt = '') {
  const box = document.getElementById('listeCanauxVip');
  if (!box) return;
  const q = String(filtreTxt || '').trim().toLowerCase();
  const liste = (canauxListeCache || []).filter(ch => {
    if (filtreCanauxActif === 'public' && ch.accessType !== 'public') return false;
    if (filtreCanauxActif === 'vip' && ch.accessType !== 'vip') return false;
    if (filtreCanauxActif === 'live' && !ch.isLive) return false;
    if (filtreCanauxActif.startsWith('cat:')) {
      const cat = filtreCanauxActif.slice(4).toLowerCase();
      if (!String(ch.category || '').toLowerCase().includes(cat)) return false;
    }
    if (!q) return true;
    return [ch.title, ch.description, ch.category].some(v => String(v || '').toLowerCase().includes(q));
  });

  const adsListe = (pubsSponsoriseesCache || []).filter(a => a.active && (a.placement === 'channels_list' || a.placement === 'both'));

  if (!liste.length) {
    const adHtml = adsListe[0] ? cartePubSponsoriseeHTML(adsListe[0], 'list') : '';
    box.innerHTML = `${adHtml}<div class="boutiques-vide"><span class="material-icons">campaign</span><b>Aucun canal pour le moment</b><small>Appuie sur <b>+ Créer</b> pour lancer le premier canal Public ou VIP.</small></div>`;
    return;
  }

  const uid = uidCompteActif();
  liste.sort((a, b) => Number(!!b.isLive) - Number(!!a.isLive));
  const rows = [];
  liste.forEach((ch, idx) => {
    const mem = mesAdhesionsCanauxMap[ch.id];
    const estProprio = ch.ownerId === uid;
    const estAbonne = estProprio || mem?.status === 'active';
    const estEnAttente = mem?.status === 'pending';
    const avInner = ch.avatarUrl
      ? `<img class="avatar-canal-row" src="${echapperHTML(ch.avatarUrl)}" alt="${echapperHTML(ch.title)}"/>`
      : `<div class="avatar avatar-canal-row" style="background:${couleurPour(ch.title)}">${echapperHTML((ch.title || 'C').charAt(0).toUpperCase())}</div>`;
    const avHtml = ch.isLive ? `<div class="avatar-canal-live-ring">${avInner}</div>` : avInner;
    const statutPill = ch.isLive
      ? '<span class="canal-row-live-badge">🔴 EN DIRECT</span>'
      : (estProprio ? '<span class="canal-row-tag">Admin</span>' : (estAbonne ? '<span class="canal-row-tag ok">Abonné ✓</span>' : (estEnAttente ? '<span class="canal-row-tag wait">En attente</span>' : '')));
    const _apInfo = (typeof canauxApercusMap !== 'undefined' ? canauxApercusMap[String(ch.id)] : null);
    const _seenMs = Number((typeof lireCanauxVus === 'function' ? lireCanauxVus()[String(ch.id)] : 0) || 0);
    const _chUpMs = ch.updatedAt ? new Date(ch.updatedAt).getTime() : (Number(ch.updatedAtMillis) || 0);
    const _nbNonLusCanal = _apInfo && Array.isArray(_apInfo.times)
      ? _apInfo.times.filter(t => t > _seenMs).length
      : (!estProprio && _chUpMs > _seenMs ? 1 : 0);
    const _rawExtrait = (_apInfo && _apInfo.preview) ? _apInfo.preview : (ch.description || ch.pinnedMessage || (ch.accessType === 'vip' ? 'Canal VIP privé • Contacter l’admin' : 'Canal public gratuit'));
    const _extRaw = typeof extraireCtaEtTexteCanal === 'function' ? (extraireCtaEtTexteCanal(_rawExtrait).text || _rawExtrait) : _rawExtrait;
    const extrait = String(_extRaw || '').replace(/\((\d[\d\s]*)\s*F\)/gi, (_, n) => {
      const f = Number(String(n).replace(/\s+/g, '')) || 0;
      return f > 0 && typeof fcfaEnPieces === 'function' ? `(${fcfaEnPieces(f).toLocaleString('fr-FR')} Djélis)` : `(${n} F)`;
    });
    const badgeNonLuHtml = _nbNonLusCanal > 0 ? `<span class="badge-nb canal-badge-nonlu">${_nbNonLusCanal > 99 ? '99+' : _nbNonLusCanal}</span>` : '';
    const liveBtn = ch.isLive
      ? `<button type="button" class="btn-rejoindre-live" onclick="event.stopPropagation();ouvrirDetailCanal('${echapperHTML(ch.id)}')"><span class="material-icons">play_circle</span>Rejoindre le live</button>`
      : `<span class="canal-row-cat">${echapperHTML(ch.category || 'Général')}</span>`;
    rows.push(`<article class="canal-row-item ${ch.isLive ? 'is-live' : ''}" onclick="ouvrirDetailCanal('${echapperHTML(ch.id)}')">
      ${avHtml}
      <div class="canal-row-infos">
        <div class="canal-row-titre"><b>${echapperHTML(ch.title)}</b>${badgeCanalHTML(ch.accessType)}${statutPill}</div>
        <small class="canal-row-extrait">${echapperHTML(extrait)}</small>
      </div>
      <div class="canal-row-droite">
        <small>${ch.membersCount || 1} ab.</small>
        <div class="canal-droite-bas">${badgeNonLuHtml}${liveBtn}</div>
      </div>
    </article>`);
    if (idx === 1 && adsListe[0]) {
      rows.push(cartePubSponsoriseeHTML(adsListe[0], 'list'));
    }
  });
  if (liste.length === 1 && adsListe[0]) rows.push(cartePubSponsoriseeHTML(adsListe[0], 'list'));
  box.innerHTML = rows.join('');
}

function previsualiserPhotoCanal(e) {
  const file = e?.target?.files?.[0];
  const box = document.getElementById('canalPhotoApercu');
  canalPhotoFile = file || null;
  if (!box) return;
  if (!file) { box.classList.add('cache'); box.innerHTML = ''; return; }
  const url = URL.createObjectURL(file);
  box.innerHTML = `<img src="${url}" alt="Logo canal"/><span>${echapperHTML(file.name)}</span>`;
  box.classList.remove('cache');
}
window.previsualiserPhotoCanal = previsualiserPhotoCanal;

function ouvrirCreationCanal(canal = null) {
  const modal = document.getElementById('popupCreationCanal');
  if (!modal) return;
  canalPhotoFile = null;
  const ap = document.getElementById('canalPhotoApercu');
  if (ap) { ap.classList.add('cache'); ap.innerHTML = ''; }
  document.getElementById('canalEditId').value = canal?.id || '';
  const cPaysEl = document.getElementById('canalPaysInput');
  if (cPaysEl) {
    if (canal?.country) cPaysEl.value = canal.country;
    else if (!canal) cPaysEl.value = '';
    cPaysEl.disabled = !!canal?.country;
    cPaysEl.title = (canal && canal.id) ? 'La devise de ce canal est figée. Crée un nouveau canal pour utiliser une autre devise.' : 'Choisis le pays/devise pour ce nouveau canal';
  }
  document.getElementById('canalNomInput').value = canal?.title || '';
  document.getElementById('canalTypeInput').value = canal?.accessType || 'public';
  document.getElementById('canalCategorieInput').value = canal?.category || 'Business';
  document.getElementById('canalDescInput').value = canal?.description || '';
  document.getElementById('canalPinnedInput').value = canal?.pinnedMessage || '';
  document.getElementById('canalAllowCommentsInput').checked = !!canal?.allowComments;
  const vp = document.getElementById('canalVipPriceInput');
  if (vp) {
    const rEd = deviseCanalVipActuelle();
    const fcfaEd = Number(canal?.vipPriceFcfa || 0);
    if (!fcfaEd) vp.value = 0;
    else if (rEd.currency === 'XOF' || rEd.currency === 'XAF') vp.value = Math.round(fcfaEd);
    else {
      const cEd = convertirAvecTauxDjeli(fcfaEd, 'XOF', rEd.currency);
      vp.value = rEd.currency === 'USD' ? Number(cEd.montant.toFixed(2)) : Math.round(cEd.montant);
    }
  }
  const vd = document.getElementById('canalVipDurationInput'); if (vd) vd.value = String(canal?.vipDurationDays || 30);
  const ac = document.getElementById('canalAntiCopyInput'); if (ac) ac.checked = canal ? canal.antiCopy !== false : true;
  document.getElementById('titreModalCreationCanal').textContent = canal ? 'Modifier le canal' : 'Créer un canal';
  document.getElementById('lblBtnSauverCanal').textContent = canal ? 'Enregistrer' : 'Publier le canal';
  document.getElementById('etatCreationCanal').textContent = '';
  majVisibiliteOptionsVipCanal();
  modal.classList.remove('cache');
}
window.ouvrirCreationCanal = ouvrirCreationCanal;

function fermerCreationCanal() {
  document.getElementById('popupCreationCanal')?.classList.add('cache');
}
window.fermerCreationCanal = fermerCreationCanal;
var _djeliConfirmCanalCb = null;
function ouvrirConfirmationPaysCanal(pays, devise, onOk) {
  _djeliConfirmCanalCb = typeof onOk === 'function' ? onOk : null;
  const txt = document.getElementById('texteConfirmerPaysCanal');
  if (txt) {
    txt.innerHTML = 'Tu vas publier ce canal pour <b>' + echapperHTML(pays) + '</b> (devise : <b>' + echapperHTML(devise) + '</b>).';
  }
  document.getElementById('modalConfirmerPaysCanal')?.classList.remove('cache');
}
function fermerConfirmationPaysCanal() {
  _djeliConfirmCanalCb = null;
  document.getElementById('modalConfirmerPaysCanal')?.classList.add('cache');
}
function validerConfirmationPaysCanal() {
  const cb = _djeliConfirmCanalCb;
  fermerConfirmationPaysCanal();
  if (cb) cb();
}
window.ouvrirConfirmationPaysCanal = ouvrirConfirmationPaysCanal;
window.fermerConfirmationPaysCanal = fermerConfirmationPaysCanal;
window.validerConfirmationPaysCanal = validerConfirmationPaysCanal;


async function enregistrerCanal() {
  // Chaque canal possède sa propre devise figée à la création (indépendante de la boutique).
  const uid = uidCompteActif();
  const editId = String(document.getElementById('canalEditId')?.value || '').trim();
  const title = String(document.getElementById('canalNomInput')?.value || '').trim();
  const accessType = document.getElementById('canalTypeInput')?.value || 'public';
  const category = document.getElementById('canalCategorieInput')?.value || 'Général';
  const description = String(document.getElementById('canalDescInput')?.value || '').trim();
  const pinnedMessage = String(document.getElementById('canalPinnedInput')?.value || '').trim();
  const allowComments = !!document.getElementById('canalAllowCommentsInput')?.checked;
  const _rVip = deviseCanalVipActuelle();
  const _vipLocalVal = Math.max(0, Number(document.getElementById('canalVipPriceInput')?.value || 0));
  const vipPriceFcfa = !_vipLocalVal
    ? 0
    : ((_rVip.currency === 'XOF' || _rVip.currency === 'XAF')
        ? Math.round(_vipLocalVal)
        : Math.max(5, Math.round(convertirAvecTauxDjeli(_vipLocalVal, _rVip.currency, 'XOF').montant))); // Conversion devise locale -> FCFA
  const vipDurationDays = Math.max(1, Number(document.getElementById('canalVipDurationInput')?.value || 30));
  const antiCopy = !!document.getElementById('canalAntiCopyInput')?.checked;
  const etat = document.getElementById('etatCreationCanal');
  const btn = document.getElementById('btnSauverCanal');

  if (!title) { if (etat) etat.textContent = 'Entre un nom pour ton canal.'; return; }
  const paysCanal = document.getElementById('canalPaysInput')?.value || '';
  if (!editId && !paysCanal) { if (etat) etat.textContent = 'Choisis le pays du canal.'; return; }
  if (!editId && !window._djeliCanalPaysConfirme) {
    ouvrirConfirmationPaysCanal(paysCanal, (_rVip.currency || 'XOF'), () => {
      window._djeliCanalPaysConfirme = true;
      enregistrerCanal();
    });
    return;
  }
  window._djeliCanalPaysConfirme = false;
  if (btn) btn.disabled = true;
  if (etat) etat.textContent = 'Enregistrement en cours…';

  try {
    let avatarUrl = undefined;
    if (canalPhotoFile && window.ivoireDataSync?.enabled && typeof window.ivoireDataSync.uploadMedia === 'function') {
      const up = await window.ivoireDataSync.uploadMedia(uid, canalPhotoFile, 'channels');
      avatarUrl = up?.url || '';
    }
    let nouveauCanal = null;
    if (window.ivoireDataSync?.enabled && typeof window.ivoireDataSync.createChannel === 'function') {
      if (editId) {
        const vipCurrency = _rVip.currency || 'XOF';
        try { localStorage.setItem('djelibox_canal_currency:' + editId, vipCurrency); } catch (_) {}
        const patch = { title, accessType, category, description, pinnedMessage, allowComments, vipPriceFcfa, vipCurrency, vipDurationDays, antiCopy };
        if (avatarUrl !== undefined) patch.avatarUrl = avatarUrl;
        if (paysCanal) patch.country = paysCanal;
        await window.ivoireDataSync.updateChannel(editId, uid, patch);
      } else {
        nouveauCanal = await window.ivoireDataSync.createChannel(uid, {
          country: paysCanal, title, accessType, category, description, pinnedMessage, allowComments, vipPriceFcfa, vipCurrency: (_rVip.currency || 'XOF'), vipDurationDays, antiCopy,
          avatarUrl: avatarUrl || '', ownerName: monNom || 'Admin'
        });
      }
    }
    fermerCreationCanal();
    await chargerCanauxPublicsEtVip();
    if (canalActifData?.id && editId === canalActifData.id) {
      await ouvrirDetailCanal(editId);
    }
    if (nouveauCanal?.id) await ouvrirDetailCanal(nouveauCanal.id);
    if (document.getElementById('reglage-canaux') && !document.getElementById('reglage-canaux').classList.contains('cache')) {
      chargerMesCanauxProfil();
    }
  } catch (e) {
    // Le serveur exige le pays : ouvrir le choix au lieu d'afficher seulement l'erreur
    if (/verrouiller.*pays/i.test(e?.message || '') && !estPaysVerrouilleDjeli()) {
      if (etat) etat.textContent = '';
      ouvrirModalVerrouPaysDjeli('publier le canal', () => enregistrerCanal());
    } else if (etat) etat.textContent = 'Erreur : ' + (e?.message || 'exécute le script SQL des canaux.');
  } finally {
    if (btn) btn.disabled = false;
  }
}
window.enregistrerCanal = enregistrerCanal;

async function ouvrirDetailCanal(channelId) {
  const modal = document.getElementById('popupCanalDetail');
  if (!modal || !channelId) return;
  let ch = (canauxListeCache || []).find(c => String(c.id) === String(channelId));
  if (!ch && window.ivoireDataSync?.listChannels) {
    await chargerCanauxPublicsEtVip();
    ch = (canauxListeCache || []).find(c => String(c.id) === String(channelId));
  }
  if (!ch) return;
  canalActifData = ch;
  if (typeof marquerCanalVu === 'function') marquerCanalVu(ch.id);
  if (typeof afficherListeCanaux === 'function' && !document.getElementById('vueCanauxVipApercu')?.classList.contains('cache')) afficherListeCanaux(document.getElementById('rechCanaux')?.value || '');
  if (typeof actualiserTousLesBadges === 'function') actualiserTousLesBadges();
  const uid = uidCompteActif();
  const estProprio = ch.ownerId === uid;
  const mem = mesAdhesionsCanauxMap[ch.id];
  const aAcces = ch.accessType === 'public' || estProprio || mem?.status === 'active';

  const av = document.getElementById('canalDetailAvatar');
  if (av) appliquerAvatar(av, ch.avatarUrl || '', ch.title, couleurPour(ch.title));
  document.getElementById('canalDetailTitre').textContent = ch.title;
  document.getElementById('canalDetailBadge').innerHTML = badgeCanalHTML(ch.accessType);
  document.getElementById('canalLivePill')?.classList.toggle('cache', !ch.isLive);
  document.getElementById('canalDetailSousTitre').textContent = `${ch.membersCount || 1} abonné${(ch.membersCount || 1) > 1 ? 's' : ''} • ${ch.category || 'Général'}`;
  document.getElementById('canalPinnedTexte').textContent = ch.pinnedMessage || ch.description || 'Bienvenue dans ce canal.';

  // Admin menu items visibility
  ['btnCanalDashboardAdmin', 'btnCanalGererAcces', 'btnCanalEditerInfos', 'btnCanalToggleLive', 'btnCanalToggleComments'].forEach(id => {
    document.getElementById(id)?.classList.toggle('cache', !estProprio);
  });
  const lblLive = document.getElementById('lblCanalToggleLive');
  if (lblLive) lblLive.textContent = ch.isLive ? 'Arrêter le Direct (Live)' : 'Démarrer un Direct (Live)';
  const lblCom = document.getElementById('lblCanalToggleComments');
  if (lblCom) lblCom.textContent = ch.allowComments ? 'Fermer les commentaires' : 'Ouvrir les commentaires';
  document.getElementById('canalMenuAdminPopup')?.classList.add('cache');

  // Mute button state
  const isMuted = !!mem?.muted;
  const lblMute = document.getElementById('lblCanalMute');
  if (lblMute) lblMute.textContent = isMuted ? 'Activer le son' : 'Désactiver le son';

  // Live Zone
  const liveZone = document.getElementById('canalLiveZone');
  if (liveZone) liveZone.classList.toggle('cache', !ch.isLive || !aAcces);
  document.getElementById('btnArreterLiveCanal')?.classList.toggle('cache', !estProprio);
  if (ch.isLive && aAcces && !estProprio) {
    rejoindreLiveCanal(ch.id);
  }

  // Paywall vs Feed
  const paywall = document.getElementById('canalVipPaywall');
  const feed = document.getElementById('canalPostsListe');
  const composer = document.getElementById('canalComposerBar');
  const footerSub = document.getElementById('canalFooterAbonne');
  const giftInComp = document.getElementById('btnCanalGiftInComposer');

  canalOngletVipActif = 'feed';
  const vipTabsBar = document.getElementById('canalVipOngletsBar');
  const expBadge = document.getElementById('canalVipExpirationBadge');
  if (vipTabsBar) {
    vipTabsBar.classList.add('cache'); const _vipMenuBtn = document.getElementById('btnCanalRessourcesVipMenu'); if (_vipMenuBtn) _vipMenuBtn.classList.toggle('cache', !(ch.accessType === 'vip'));
    vipTabsBar.querySelectorAll('.canal-vip-tab').forEach(b => b.classList.toggle('actif', b.dataset.tab === 'feed'));
  }
  const renBanner = document.getElementById('canalVipRenewalBanner');
  const renText = document.getElementById('canalVipRenewalText');
  if (expBadge) {
    if (ch.accessType === 'vip' && mem?.expires_at && !estProprio) {
      const daysLeft = Math.max(0, Math.ceil((new Date(mem.expires_at).getTime() - Date.now()) / 86400000));
      expBadge.textContent = daysLeft > 0 ? `VIP : ${daysLeft} j` : 'VIP expiré';
      expBadge.classList.remove('cache');
      if (renBanner && renText) {
        if (daysLeft <= 3 && Number(ch.vipPriceFcfa) > 0) {
          const prixTxt = typeof formaterMontantCompte === 'function' ? formaterMontantCompte(ch.vipPriceFcfa) : (ch.vipPriceFcfa + ' FCFA');
          renText.textContent = daysLeft > 0
            ? `Ton accès VIP expire dans ${daysLeft} jour(s) · Renouveler (${prixTxt})`
            : `Ton accès VIP est expiré · Renouveler (${prixTxt})`;
          renBanner.classList.remove('cache');
        } else {
          renBanner.classList.add('cache');
        }
      }
    } else {
      expBadge.classList.add('cache');
      renBanner?.classList.add('cache');
    }
  } else {
    renBanner?.classList.add('cache');
  }
  feed?.classList.toggle('canal-vip-protege', ch.accessType === 'vip' && ch.antiCopy !== false && !estProprio);
  document.getElementById('btnCanalAjoutRessource')?.classList.toggle('cache', !(estProprio && ch.accessType === 'vip'));

  if (!aAcces) {
    paywall?.classList.remove('cache');
    feed?.classList.add('cache');
    composer?.classList.add('cache');
    footerSub?.classList.add('cache');
    document.getElementById('canalPaywallDesc').textContent = ch.description || 'Ce canal VIP est privé. Contacte l’administrateur pour connaître ses conditions et obtenir ton accès.';
    const stBox = document.getElementById('canalPaywallStatut');
    const btnReq = document.getElementById('btnDemanderAccesVip');
    const btnPay = document.getElementById('btnPayerAccesVip');
    const notePay = document.getElementById('canalPaywallModeNote');
    if (btnPay) {
      if (Number(ch.vipPriceFcfa) > 0) {
        const _cCur2 = deviseCanalVipPourAffichage(ch);
        btnPay.textContent = `Débloquer l’accès VIP (${fcfaEnPieces(ch.vipPriceFcfa).toLocaleString('fr-FR')} Djélis · ${formaterMontantDansDevise(ch.vipPriceFcfa, _cCur2)})`;
        btnPay.classList.remove('cache');
        notePay?.classList.remove('cache');
      } else {
        btnPay.classList.add('cache');
        notePay?.classList.add('cache');
      }
    }
    if (mem?.status === 'pending') {
      if (stBox) { stBox.textContent = 'Demande envoyée — en attente de validation par l’admin.'; stBox.classList.remove('cache'); }
      if (btnReq) { btnReq.disabled = true; btnReq.textContent = 'Demande envoyée'; }
    } else {
      stBox?.classList.add('cache');
      if (btnReq) { btnReq.disabled = false; btnReq.textContent = 'Demander l’accès'; }
    }
    modal.classList.remove('cache');
    return;
  }

  paywall?.classList.add('cache');
  feed?.classList.remove('cache');
  const peutEcrire = estProprio || !!ch.allowComments;
  composer?.classList.toggle('cache', !peutEcrire);
  footerSub?.classList.toggle('cache', peutEcrire);
  if (giftInComp) giftInComp.classList.toggle('cache', estProprio);
  const _cpInp = document.getElementById('canalPostInput'); if (_cpInp) _cpInp.placeholder = estProprio ? 'Publier dans le canal...' : 'Ajouter un commentaire...'; if (typeof surSaisiePostCanal === 'function') surSaisiePostCanal();

  // Auto-join public channel silently if not yet member
  if (ch.accessType === 'public' && !estProprio && !mem && window.ivoireDataSync?.joinOrRequestChannel) {
    window.ivoireDataSync.joinOrRequestChannel(ch.id, uid, monNom || 'Membre', 'public').then(m => {
      if (m) mesAdhesionsCanauxMap[ch.id] = m;
    }).catch(() => {});
  }

  modal.classList.remove('cache');
  if (feed) feed.innerHTML = '<p class="reglage-sous-texte">Chargement des publications…</p>';

  if (canalPostsUnsub) { try { canalPostsUnsub(); } catch (_) {} canalPostsUnsub = null; }
  if (window.ivoireDataSync?.listChannelPosts) {
    try {
      const _nextPosts = await window.ivoireDataSync.listChannelPosts(ch.id, 80); canalPostsCache = Array.isArray(_nextPosts) ? _nextPosts : [];
      renderPostsCanal();
    } catch (_) {
      if (feed) feed.innerHTML = '<p class="reglage-sous-texte">Aucune publication pour le moment.</p>';
    }
    if (window.ivoireDataSync.listenToChannelPosts) {
      canalPostsUnsub = window.ivoireDataSync.listenToChannelPosts(ch.id, posts => {
        if (canalActifData?.id === ch.id) {
          canalPostsCache = Array.isArray(posts) ? posts : [];
          renderPostsCanal(document.getElementById('canalSearchInput')?.value || '');
        }
      });
    }
  }
}
window.ouvrirDetailCanal = ouvrirDetailCanal;

function fermerDetailCanal() {
  document.getElementById('popupCanalDetail')?.classList.add('cache');
  document.getElementById('canalCadeauxPicker')?.classList.add('cache');
  if (canalPostsUnsub) { try { canalPostsUnsub(); } catch (_) {} canalPostsUnsub = null; }
  arreterLiveWebRTCCanal();
  canalActifData = null;
}
window.fermerDetailCanal = fermerDetailCanal;

var canalPostMediaFiles = [];
var canalNouveauxNonLusEnBas = 0;

function linkerUrlsCanalHTML(txt) {
  const esc = echapperHTML(txt || '');
  return esc.replace(/(https?:\/\/[^\s<]+)/gi, (u) => `<a class="canal-lien-auto" href="${u}" target="_blank" rel="noopener noreferrer">${u}</a>`);
}

function extraireCtaEtTexteCanal(rawText) {
  const ctas = [];
  const products = [];
  const clean = String(rawText || '')
    .replace(/\[\[BTN:([^|\]]+)\|(https?:\/\/[^\]]+)\]\]/gi, (_, lbl, url) => {
      ctas.push({ label: String(lbl).trim(), url: String(url).trim() });
      return '';
    })
    .replace(/\[\[PROD:([^|\]]*)\|([^|\]]*)\|([^|\]]*)\|([^|\]]*)\|([^\]]*)\]\]/gi, (_, ownerUid, productId, title, price, imgUrl) => {
      products.push({
        ownerUid: String(ownerUid).trim(),
        productId: String(productId).trim(),
        title: String(title).trim(),
        price: Number(price) || 0,
        imageUrl: String(imgUrl).trim()
      });
      return '';
    })
    .trim();
  return { text: clean, ctas, products };
}

function ajouterBoutonCtaCanal() {
  basculerMenuPlusCanal(false);
  const modal = document.getElementById('popupCtaCanal');
  if (!modal) return;
  document.getElementById('ctaCanalLabelInput').value = '';
  document.getElementById('ctaCanalUrlInput').value = 'https://';
  document.getElementById('ctaCanalErreur')?.classList.add('cache');
  modal.classList.remove('cache');
  setTimeout(() => document.getElementById('ctaCanalLabelInput')?.focus(), 80);
}
function fermerPopupCtaCanal() {
  document.getElementById('popupCtaCanal')?.classList.add('cache');
}
function validerPopupCtaCanal() {
  const label = String(document.getElementById('ctaCanalLabelInput')?.value || '').trim();
  const url = String(document.getElementById('ctaCanalUrlInput')?.value || '').trim();
  const errEl = document.getElementById('ctaCanalErreur');
  if (!label) {
    if (errEl) { errEl.textContent = 'Entre le texte du bouton.'; errEl.classList.remove('cache'); }
    return;
  }
  if (!/^https?:\/\//i.test(url)) {
    if (errEl) { errEl.textContent = 'Entre un lien valide commençant par https://'; errEl.classList.remove('cache'); }
    return;
  }
  const inp = document.getElementById('canalPostInput');
  if (inp) {
    const token = `[[BTN:${label.slice(0, 40)}|${url}]]`;
    inp.value = (inp.value ? inp.value.trimEnd() + '\n' : '') + token;
    if (typeof surSaisiePostCanal === 'function') surSaisiePostCanal();
  }
  fermerPopupCtaCanal();
  afficherToastIvoire('Bouton ajouté à ta publication.', 'success');
}
window.ajouterBoutonCtaCanal = ajouterBoutonCtaCanal;
window.fermerPopupCtaCanal = fermerPopupCtaCanal;
window.validerPopupCtaCanal = validerPopupCtaCanal;

function partagerPostCanal(postId) {
  const p = (canalPostsCache || []).find(x => String(x.id) === String(postId));
  const chTitle = canalActifData?.title || 'DjeliBox';
  const parsed = extraireCtaEtTexteCanal(p?.text || '');
  const canalLink = canalActifData?.id ? `https://ismoss990-web.github.io/IvoireChat/?canal=${encodeURIComponent(canalActifData.id)}` : '';
  const shareText = `${chTitle}\n${parsed.text || ''}${parsed.ctas[0] ? '\n' + parsed.ctas[0].url : ''}${canalLink ? '\n' + canalLink : ''}`.trim();
  if (navigator.share) {
    navigator.share({ title: chTitle, text: shareText }).catch(() => {});
  } else if (navigator.clipboard?.writeText) {
    navigator.clipboard.writeText(shareText).then(() => afficherToastIvoire('Publication copiée !', 'success')).catch(() => {});
  } else {
    afficherToastIvoire('Partage non disponible sur ce navigateur.', 'error');
  }
}
window.partagerPostCanal = partagerPostCanal;

function descendreBasCanal() {
  const feed = document.getElementById('canalPostsListe');
  if (!feed) return;
  const limite = feed.scrollTop + feed.clientHeight + 16;
  const sep = feed.querySelector('#sepNonLusCanal');
  const rows = Array.from(feed.querySelectorAll('.canal-post-row, .canal-tg-gift-wrap'));
  const cible = rows.find(el => (!sep || el.offsetTop >= sep.offsetTop) && el.offsetTop > limite);
  if (cible) cible.scrollIntoView({ behavior: 'smooth', block: 'start' });
  else feed.scrollTo({ top: feed.scrollHeight, behavior: 'smooth' });
  setTimeout(() => {
    const bdg = document.getElementById('badgeNouveauxPostsCanal');
    const btn = document.getElementById('btnDescendreCanal');
    const viewBottom = feed.scrollTop + feed.clientHeight + 20;
    const sepTop = sep ? sep.offsetTop : Infinity;
    const restants = rows.filter(el => el.offsetTop >= sepTop && el.offsetTop > viewBottom).length;
    if (bdg) { bdg.textContent = String(restants); bdg.classList.toggle('cache', restants === 0); }
    if (btn) btn.classList.toggle('cache', feed.scrollHeight - feed.scrollTop - feed.clientHeight < 140);
  }, 350);
}
window.descendreBasCanal = descendreBasCanal;

function hookScrollBoutonCanal() {
  const feed = document.getElementById('canalPostsListe');
  const btn = document.getElementById('btnDescendreCanal');
  if (!feed || !btn || feed.__icCanalScrollHook) return;
  feed.__icCanalScrollHook = true;
  const majBoutonCanal = () => {
    const dist = feed.scrollHeight - feed.scrollTop - feed.clientHeight;
    const bdg = document.getElementById('badgeNouveauxPostsCanal');
    if (dist < 160) {
      btn.classList.add('cache');
      canalNouveauxNonLusEnBas = 0;
      if (bdg) bdg.classList.add('cache');
      return;
    }
    btn.classList.remove('cache');
    if (bdg) {
      const viewBottom = feed.scrollTop + feed.clientHeight + 20;
      const rows = Array.from(feed.querySelectorAll('.canal-post-row, .canal-tg-gift-wrap'));
      const sep = feed.querySelector('#sepNonLusCanal');
      const restants = sep
        ? rows.filter(el => el.offsetTop >= sep.offsetTop && el.offsetTop > viewBottom).length
        : rows.filter(el => el.offsetTop > viewBottom).length;
      const aff = restants > 0 ? restants : (canalNouveauxNonLusEnBas > 0 ? canalNouveauxNonLusEnBas : 0);
      bdg.textContent = String(aff);
      bdg.classList.toggle('cache', aff === 0);
    }
  };
  feed.addEventListener('scroll', majBoutonCanal, { passive: true });
  majBoutonCanal();
}

function renderMediaPostCanalHTML(p, ch) {
  const rawUrl = String(p?.mediaUrl || '').trim();
  if (!rawUrl) return '';
  const mt = String(p?.mediaType || '').toLowerCase();
  if (mt === 'album' || rawUrl.startsWith('[{')) {
    try {
      const items = JSON.parse(rawUrl);
      if (Array.isArray(items) && items.length) {
        const cls = items.length === 2 ? 'grid-2' : (items.length === 3 ? 'grid-3' : 'grid-4');
        const cells = items.slice(0, 4).map((it, i) => {
          const t = String(it?.type || '').toLowerCase();
          const u = String(it?.url || '');
          if (!u) return '';
          if (t.startsWith('video')) {
            return `<div class="canal-album-cell ic-canal-media-slot" data-kind="video" data-url="${echapperHTML(u)}" data-id="${echapperHTML((p.id || '') + '-' + i)}"></div>`;
          }
          return `<div class="canal-album-cell ic-media-loading-wrap is-loading"><img src="${echapperHTML(u)}" alt="Média canal" loading="lazy" onload="this.parentElement.classList.remove('is-loading')" onerror="this.parentElement.classList.remove('is-loading')" onclick="ouvrirApercuPhotoModal('${echapperHTML(u)}','${echapperHTML(ch.title)}')"/><span class="ic-media-spinner" aria-hidden="true"></span></div>`;
        }).join('');
        return `<div class="canal-album-grid ${cls}">${cells}</div>`;
      }
    } catch (_) {}
  }
  if (mt.startsWith('video')) {
    return `<div class="ic-canal-media-slot" data-kind="video" data-url="${echapperHTML(rawUrl)}" data-id="${echapperHTML(p.id || '')}"></div>`;
  }
  if (mt.startsWith('audio')) {
    return `<div class="ic-canal-media-slot" data-kind="audio" data-url="${echapperHTML(rawUrl)}" data-id="${echapperHTML(p.id || '')}"></div>`;
  }
  if (mt.startsWith('image') || /\.(png|jpe?g|webp|gif)(\?|$)/i.test(rawUrl)) {
    return `<div class="ic-media-loading-wrap is-loading"><img class="canal-post-media" src="${echapperHTML(rawUrl)}" alt="Média canal" loading="lazy" onload="this.parentElement.classList.remove('is-loading')" onerror="this.parentElement.classList.remove('is-loading')" onclick="ouvrirApercuPhotoModal('${echapperHTML(rawUrl)}','${echapperHTML(ch.title)}')"/><span class="ic-media-spinner" aria-hidden="true"></span></div>`;
  }
  return `<a class="canal-post-doc" href="${echapperHTML(rawUrl)}" target="_blank" rel="noopener noreferrer"><span class="material-icons">description</span><span>Ouvrir le document</span></a>`;
}

function renderPostsCanal(filtre = '') {
  const feed = document.getElementById('canalPostsListe');
  const ch = canalActifData;
  if (!feed || !ch) return;
  const q = String(filtre || '').trim().toLowerCase();
  const uid = uidCompteActif();
  const isVipResTab = ch.accessType === 'vip' && canalOngletVipActif === 'resources';
  const posts = (canalPostsCache || []).filter(p => {
    if (isVipResTab && p.postType !== 'resource') return false;
    if (!isVipResTab && p.postType === 'resource' && ch.accessType === 'vip') return false;
    return !q || String(p.text || '').toLowerCase().includes(q) || String(p.authorName || '').toLowerCase().includes(q);
  });
  const adsFeed = ch.accessType === 'vip'
    ? []
    : (pubsSponsoriseesCache || []).filter(a => a.active && (a.placement === 'channel_feed' || a.placement === 'channels_list' || a.placement === 'both' || a.placement === 'all_placements'));

  if (!posts.length) {
    const adHtml = adsFeed[0] ? cartePubSponsoriseeHTML(adsFeed[0], 'feed') : '';
    feed.innerHTML = `<div class="boutiques-vide"><span class="material-icons">${isVipResTab ? 'library_books' : 'campaign'}</span><b>${isVipResTab ? 'Aucune ressource VIP' : 'Aucune publication'}</b><small>${ch.ownerId === uid ? (isVipResTab ? 'Clique sur l’icône bibliothèque en bas pour ajouter un PDF, cours ou lien VIP.' : 'Publie ton premier message ci-dessous.') : 'Les contenus apparaîtront ici.'}</small></div>${adHtml}`;
    return;
  }

  const emojisBase = ['🔥', '👍', '❤️'];
  function _canalAvatarHtml(url, name, isComment) {
    const ini = echapperHTML(String(name || '?').trim().charAt(0).toUpperCase() || '?');
    const cls = 'canal-mini-avatar' + (isComment ? ' is-comment' : '');
    if (url) {
      return `<span class="${cls}"><img src="${echapperHTML(url)}" alt="${echapperHTML(name || '')}" loading="lazy" onerror="this.remove();this.parentNode.textContent='${ini}'"/></span>`;
    }
    return `<span class="${cls}">${ini}</span>`;
  }

  const _canalSeenKey = 'ivoirechat-canal-seen:' + (uid || 'local') + ':' + ch.id;
  const _canalPrevSeenTs = Number(localStorage.getItem(_canalSeenKey) || 0) || 0;
  const _canalUnreadPosts = (_canalPrevSeenTs > 0 && !q)
    ? posts.filter(px => (Number(new Date(px.createdAt || 0).getTime()) || 0) > _canalPrevSeenTs)
    : [];
  const _canalUnreadCount = _canalUnreadPosts.length;
  let _canalUnreadInserted = false;
  let _canalLastDay = '';
  const itemsHtml = [];
  posts.forEach((p, idx) => {
    const _pTs = p.createdAt ? (Number(new Date(p.createdAt).getTime()) || 0) : 0;
    if (_pTs > 0 && typeof cleJourDate === 'function' && typeof libelleDateDiscussion === 'function') {
      const jour = cleJourDate(_pTs);
      if (jour && jour !== _canalLastDay) {
        _canalLastDay = jour;
        itemsHtml.push(`<div class="separateur-date-msg"><span>${echapperHTML(libelleDateDiscussion(_pTs))}</span></div>`);
      }
    }
    const _isUnreadPost = _canalUnreadCount > 0 && _pTs > _canalPrevSeenTs;
    if (!_canalUnreadInserted && _isUnreadPost) {
      _canalUnreadInserted = true;
      itemsHtml.push(`<div class="separateur-non-lus" id="sepNonLusCanal"><span>${_canalUnreadCount} message${_canalUnreadCount > 1 ? 's' : ''} non lu${_canalUnreadCount > 1 ? 's' : ''}</span></div>`);
    }
    const heure = p.createdAt ? new Date(p.createdAt).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' }) : '';
    if (p.postType === 'gift') {
      const gMeta = trouverCadeauCatalogue(p.giftType);
      const rawLabel = String(p.giftType || 'Cadeau').replace(/\s*\([^)]*\)\s*/g, '').trim();
      const giftName = gMeta ? gMeta.label : (rawLabel || 'Cadeau');
      const giftPriceNum = gMeta && Number(gMeta.price) ? Number(gMeta.price) : (function () {
        const m = String(p.giftType || '').match(/(\d[\d\s]*)\s*F/i);
        return m ? Number(m[1].replace(/\s+/g, '')) : 0;
      })();
      const priceBadge = giftPriceNum > 0 ? `<span class="canal-tg-gift-price">${fcfaEnPieces(giftPriceNum).toLocaleString('fr-FR')} Djélis</span>` : '';
      const icoHtml = gMeta ? `<span class="canal-tg-gift-art" data-gift-id="${echapperHTML(gMeta.id)}">${cadeauSvgMarkup(gMeta)}</span>` : `<span class="canal-tg-gift-art is-emoji">🎁</span>`;
      if (gMeta && !(window.CADEAUX_IMAGES_IVOIRECHAT && window.CADEAUX_IMAGES_IVOIRECHAT[gMeta.id]) && typeof window.chargerCadeauxImages === 'function') {
        window.chargerCadeauxImages().then(() => {
          document.querySelectorAll('.canal-tg-gift-art[data-gift-id]').forEach(el => {
            const gid = el.getAttribute('data-gift-id');
            const gm = typeof trouverCadeauCatalogue === 'function' ? trouverCadeauCatalogue(gid) : null;
            if (gm && window.CADEAUX_IMAGES_IVOIRECHAT && window.CADEAUX_IMAGES_IVOIRECHAT[gm.id]) {
              el.innerHTML = cadeauSvgMarkup(gm);
            }
          });
        }).catch(() => {});
      }
      const vipBadge = ch.accessType === 'vip' ? ' <span class="canal-vip-mini-badge">VIP</span>' : '';
      const isLuxe = gMeta && gMeta.pack === 'luxe';
      itemsHtml.push(`<div class="canal-tg-gift-wrap">
        <article class="canal-tg-gift-card ${isLuxe ? 'is-luxe' : ''}">
          ${icoHtml}
          <div class="canal-tg-gift-sender">${_canalAvatarHtml(p.authorAvatar || p.avatarUrl || '', p.authorName || 'Un abonné', true)}<span><b>${echapperHTML(p.authorName || 'Un abonné')}</b>${vipBadge} a envoyé</span></div>
          <div class="canal-tg-gift-title">${echapperHTML(giftName)}</div>
          <div class="canal-tg-gift-meta">${priceBadge}<small>${echapperHTML(heure)}</small></div>
        </article>
      </div>`);
    } else {
      const rx = p.reactions || {};
      const rxButtons = emojisBase.map(em => {
        const arr = Array.isArray(rx[em]) ? rx[em] : [];
        const actif = arr.includes(uid);
        return `<button type="button" class="canal-rx-pill ${actif ? 'actif' : ''}" onclick="reagirPostCanal('${echapperHTML(p.id)}','${em}')">${em}${arr.length ? ` <span>${arr.length}</span>` : ''}</button>`;
      }).join('');
      const mediaHtml = renderMediaPostCanalHTML(p, ch);
      const hasVisualMedia = !!mediaHtml && !String(p.mediaType || '').toLowerCase().startsWith('audio');
      const parsedPost = extraireCtaEtTexteCanal(p.text || '');
      const ctaHtml = parsedPost.ctas.length
        ? `<div class="canal-cta-stack">${parsedPost.ctas.map(cta => {
            const isIntShop = /ismoss990-web\.github\.io\/DjeliBox/i.test(cta.url) && /[?&]boutique=/i.test(cta.url);
            const isIntCanal = /ismoss990-web\.github\.io\/DjeliBox/i.test(cta.url) && /[?&]canal=/i.test(cta.url);
            if (isIntShop || isIntCanal) {
              const ctaIco = isIntShop ? 'storefront' : 'campaign';
              return `<button type="button" class="canal-post-cta-btn" onclick="ouvrirLienInterneIvoire('${echapperHTML(cta.url).replace(/'/g, "\\'")}')"><span>${echapperHTML(cta.label)}</span><span class="material-icons">${ctaIco}</span></button>`;
            }
            return `<a class="canal-post-cta-btn" href="${echapperHTML(cta.url)}" target="_blank" rel="noopener noreferrer"><span>${echapperHTML(cta.label)}</span><span class="material-icons">north_east</span></a>`;
          }).join('')}</div>`
        : '';
      const prodTagHtml = (parsedPost.products && parsedPost.products.length)
        ? parsedPost.products.map(pr => `<div class="canal-post-product-card" onclick="event.stopPropagation();ouvrirBoutiqueDepuisCanal('${echapperHTML(pr.ownerUid)}')">
            ${pr.imageUrl ? `<img src="${echapperHTML(pr.imageUrl)}" alt="${echapperHTML(pr.title)}" loading="lazy"/>` : `<div class="canal-prod-ico"><span class="material-icons">shopping_bag</span></div>`}
            <div class="canal-prod-infos"><b>${echapperHTML(pr.title || 'Article')}</b><small>${Number(pr.price || 0).toLocaleString('fr-FR')} FCFA</small></div>
            <span class="canal-prod-cta">Commander</span>
          </div>`).join('')
        : '';
      const estCom = p.postType === 'comment';
      const estRes = p.postType === 'resource';
      const vipTag = (ch.accessType === 'vip' && estCom) ? ' <span class="canal-vip-mini-badge">VIP</span>' : (estRes ? ' <span class="canal-vip-mini-badge">Ressource VIP</span>' : '');
      const isOwnerPost = (ch.ownerId === uid);
      const pidEsc = echapperHTML(p.id);
      const authorLabel = estCom ? (p.authorName || 'Abonné') : ch.title;
      const avatarSrc = estCom ? (p.authorAvatar || p.avatarUrl || '') : (ch.avatarUrl || ch.photoUrl || '');
      const avatarHtml = _canalAvatarHtml(avatarSrc, authorLabel, estCom);

      const menuPostHtml = isOwnerPost ? `<div class="canal-post-menu-wrap">
        <button type="button" class="canal-post-menu-btn" onclick="basculerMenuPostCanal(this, event)" title="Options" aria-label="Options"><span class="material-icons">more_vert</span></button>
        <div class="canal-post-menu-pop cache">
          ${!estCom ? `<button type="button" onclick="fermerMenusPostsCanal(); epinglerPostCanal('${pidEsc}')"><span class="material-icons">push_pin</span><span>Épingler</span></button>` : ''}
          ${!estCom ? `<button type="button" onclick="fermerMenusPostsCanal(); modifierPostCanal('${pidEsc}')"><span class="material-icons">edit</span><span>Modifier</span></button>` : ''}
          <button type="button" class="is-danger" onclick="fermerMenusPostsCanal(); supprimerPostCanal('${pidEsc}')"><span class="material-icons">delete_outline</span><span>Supprimer</span></button>
        </div>
      </div>` : '';

      const shareSideBtn = `<button type="button" class="canal-side-share-btn" onclick="partagerPostCanal('${pidEsc}')" title="Partager" aria-label="Partager">
        <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 5l5 5-5 5"/><path d="M20 10H9a5 5 0 0 0-5 5v4"/></svg>
      </button>`;

      itemsHtml.push(`<div class="canal-post-row ${estCom ? 'is-comment' : ''}">
        <article class="canal-post-card ${estCom ? 'is-comment' : ''} ${estRes ? 'is-resource' : ''} ${hasVisualMedia ? 'has-media' : ''}">
          <div class="canal-post-head">
            <div class="canal-post-head-left">
              ${avatarHtml}
              <div class="canal-post-head-main"><b>${echapperHTML(authorLabel)}${vipTag}</b><small>${estCom ? 'Commentaire • ' : estRes ? 'Ressource • ' : ''}${echapperHTML(heure)}</small></div>
            </div>
            ${menuPostHtml}
          </div>
          ${mediaHtml}
          ${parsedPost.text ? `<p class="canal-post-texte">${linkerUrlsCanalHTML(parsedPost.text)}</p>` : ''}
          ${prodTagHtml}
          ${ctaHtml}
          <div class="canal-post-foot">
            <div class="canal-rx-row">${rxButtons}</div>
            <span class="canal-post-vues"><span class="material-icons">visibility</span> ${p.viewsCount || 1}</span>
          </div>
        </article>
        ${shareSideBtn}
      </div>`);
    }
  });
  if (adsFeed[0]) itemsHtml.push(cartePubSponsoriseeHTML(adsFeed[0], 'feed'));
  feed.innerHTML = itemsHtml.join('');
  feed.querySelectorAll('.ic-canal-media-slot').forEach((slot) => {
    const kind = slot.getAttribute('data-kind');
    const url = slot.getAttribute('data-url') || '';
    const pid = slot.getAttribute('data-id') || '';
    if (!url) return;
    if (kind === 'video') slot.replaceWith(creerLecteurVideoIvoire({ url, isCanal: true }));
    else if (kind === 'audio') slot.replaceWith(creerLecteurVocalIvoire({ url, id: pid, isCanal: true, isSent: false, avatarUrl: ch.avatarUrl || ch.photoUrl || '', authorName: ch.title || 'Canal' }));
  });
  const _latestPostTs = posts.reduce((mx, px) => Math.max(mx, Number(new Date(px.createdAt || 0).getTime()) || 0), 0);
  const _majBadgeCanalBas = () => {
    const btn = document.getElementById('btnDescendreCanal');
    const bdg = document.getElementById('badgeNouveauxPostsCanal');
    if (!btn) return;
    const dist = feed.scrollHeight - feed.scrollTop - feed.clientHeight;
    if (dist < 140) {
      btn.classList.add('cache');
      if (bdg) bdg.classList.add('cache');
      if (_latestPostTs > 0) localStorage.setItem(_canalSeenKey, String(_latestPostTs));
    } else {
      btn.classList.remove('cache');
      const sepEl = feed.querySelector('#sepNonLusCanal');
      let rem = 0;
      if (sepEl) {
        const viewBottom = feed.scrollTop + feed.clientHeight + 20;
        const allItems = Array.from(feed.querySelectorAll('.canal-post-row, .canal-tg-gift-wrap'));
        const sepTop = sepEl.offsetTop;
        allItems.forEach(el => { if (el.offsetTop >= sepTop && el.offsetTop > viewBottom) rem++; });
      }
      if (bdg) {
        if (rem > 0) { bdg.textContent = String(rem); bdg.classList.remove('cache'); }
        else bdg.classList.add('cache');
      }
    }
  };
  hookScrollBoutonCanal();
  if (!feed.__icCanalUnreadHook) {
    feed.__icCanalUnreadHook = true;
    feed.addEventListener('scroll', () => {
      if (typeof feed.__icMajBadgeCanal === 'function') feed.__icMajBadgeCanal();
    }, { passive: true });
  }
  feed.__icMajBadgeCanal = _majBadgeCanalBas;
  const _sepUnreadCanal = feed.querySelector('#sepNonLusCanal');
  if (_sepUnreadCanal && _canalUnreadCount > 0) {
    feed.scrollTop = Math.max(0, _sepUnreadCanal.offsetTop - 52);
  } else {
    feed.scrollTop = feed.scrollHeight;
    if (_latestPostTs > 0 && !q) localStorage.setItem(_canalSeenKey, String(_latestPostTs));
  }
  setTimeout(_majBadgeCanalBas, 50);
}

function filtrerPostsCanal(val) {
  renderPostsCanal(val);
}
window.filtrerPostsCanal = filtrerPostsCanal;

function basculerRechercheCanal(force) {
  const bar = document.getElementById('canalSearchBar');
  const inp = document.getElementById('canalSearchInput');
  if (!bar) return;
  const open = typeof force === 'boolean' ? force : bar.classList.contains('cache');
  bar.classList.toggle('cache', !open);
  if (open) setTimeout(() => inp?.focus(), 40);
  else if (inp) { inp.value = ''; renderPostsCanal(''); }
}
window.basculerRechercheCanal = basculerRechercheCanal;

function surSaisiePostCanal() {
  const inp = document.getElementById('canalPostInput');
  const hasContent = Boolean((inp?.value || '').trim() || canalPostMediaFile);
  document.getElementById('btnCanalMic')?.classList.toggle('cache', hasContent);
  document.getElementById('btnCanalSend')?.classList.toggle('cache', !hasContent);
  autoAjusterChamp(inp, 140);
}
window.surSaisiePostCanal = surSaisiePostCanal;

function basculerMenuPlusCanal(force) {
  const m = document.getElementById('menuPlusCanal');
  if (!m) return;
  const open = typeof force === 'boolean' ? force : m.classList.contains('cache');
  m.classList.toggle('cache', !open);
}
window.basculerMenuPlusCanal = basculerMenuPlusCanal;

function choisirMediaCanal(kind) {
  basculerMenuPlusCanal(false);
  const map = {
    media: 'canalPostMediaInput',
    camera: 'canalPostCameraInput',
    doc: 'canalPostDocInput',
    audio: 'canalPostAudioInput'
  };
  document.getElementById(map[kind] || 'canalPostMediaInput')?.click();
}
window.choisirMediaCanal = choisirMediaCanal;

var _canalComposerUrls = [];
function _libererComposerUrlsCanal() {
  _canalComposerUrls.forEach(u => { try { URL.revokeObjectURL(u); } catch (_) {} });
  _canalComposerUrls = [];
}
function afficherApercuComposerMediaCanal() {
  const grid = document.getElementById('composerMediaPreviewGrid');
  if (!grid) return;
  _libererComposerUrlsCanal();
  const files = Array.isArray(canalPostMediaFiles) ? canalPostMediaFiles : [];
  if (!files.length) {
    fermerComposerMediaCanal();
    return;
  }
  grid.className = 'composer-media-grid grid-' + Math.min(files.length, 4);
  grid.innerHTML = files.map((f, idx) => {
    const url = URL.createObjectURL(f);
    _canalComposerUrls.push(url);
    const isVid = String(f.type || '').startsWith('video/');
    const isImg = String(f.type || '').startsWith('image/');
    const body = isImg
      ? `<img src="${url}" alt="Aperçu"/>`
      : (isVid
        ? `<video src="${url}" muted playsinline></video>`
        : `<div class="composer-doc-tile"><span class="material-icons">insert_drive_file</span><small>${echapperHTML(f.name || 'Fichier')}</small></div>`);
    return `<div class="composer-media-item">${body}<button type="button" class="composer-media-rm" onclick="retirerMediaComposerCanal(${idx})" aria-label="Retirer">×</button></div>`;
  }).join('');
}
function retirerMediaComposerCanal(idx) {
  canalPostMediaFiles = (canalPostMediaFiles || []).filter((_, i) => i !== idx);
  canalPostMediaFile = canalPostMediaFiles[0] || null;
  afficherApercuComposerMediaCanal();
}
function fermerComposerMediaCanal() {
  document.getElementById('popupComposerMediaCanal')?.classList.add('cache');
  _libererComposerUrlsCanal();
  canalPostMediaFiles = [];
  canalPostMediaFile = null;
  ['canalPostMediaInput', 'canalPostCameraInput', 'canalPostDocInput', 'canalPostAudioInput'].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.value = '';
  });
  const btn = document.getElementById('btnComposerMediaPublier');
  if (btn) { btn.disabled = false; btn.textContent = 'Publier'; }
}
async function publierDepuisComposerMediaCanal() {
  const caption = String(document.getElementById('composerMediaCaption')?.value || '').trim();
  const ctaLbl = String(document.getElementById('composerMediaCtaLabel')?.value || '').trim();
  const ctaUrl = String(document.getElementById('composerMediaCtaUrl')?.value || '').trim();
  if (ctaLbl && !/^https?:\/\//i.test(ctaUrl)) {
    afficherToastIvoire('Entre un lien valide commençant par https:// pour le bouton.', 'error');
    return;
  }
  const btn = document.getElementById('btnComposerMediaPublier');
  if (btn) { btn.disabled = true; btn.textContent = 'Envoi…'; }
  const prodToken = String(document.getElementById('composerMediaProduitSelect')?.value || '').trim();
  const textFinal = (caption + (ctaLbl && ctaUrl ? `\n[[BTN:${ctaLbl.slice(0, 40)}|${ctaUrl}]]` : '') + (prodToken ? `\n${prodToken}` : '')).trim();
  const inp = document.getElementById('canalPostInput');
  const oldVal = inp ? inp.value : '';
  if (inp) inp.value = textFinal;
  try {
    await publierDansCanal();
    fermerComposerMediaCanal();
    afficherToastIvoire('Publication envoyée !', 'success');
  } catch (e) {
    if (inp) inp.value = oldVal;
    if (btn) { btn.disabled = false; btn.textContent = 'Publier'; }
    afficherToastIvoire(e?.message || 'Publication impossible.', 'error');
  }
}
async function selectionnerMediaPostCanal(e) {
  const rawFiles = Array.from(e?.target?.files || []);
  if (!rawFiles.length) return;
  const files = await preparerEtValiderMedias(rawFiles, '', 4);
  if (!files.length) {
    if (e?.target) e.target.value = '';
    return;
  }
  canalPostMediaFiles = files;
  canalPostMediaFile = files[0] || null;
  const modal = document.getElementById('popupComposerMediaCanal');
  if (modal) {
    const cap = document.getElementById('composerMediaCaption');
    const mainInp = document.getElementById('canalPostInput');
    if (cap) cap.value = (mainInp && mainInp.value.trim()) ? mainInp.value.trim() : '';
    const cl = document.getElementById('composerMediaCtaLabel');
    const cu = document.getElementById('composerMediaCtaUrl');
    if (cl) cl.value = '';
    if (cu) cu.value = '';
    afficherApercuComposerMediaCanal();
    chargerSelectProduitsComposerCanal();
    modal.classList.remove('cache');
    setTimeout(() => cap?.focus(), 80);
  }
  surSaisiePostCanal();
}
window.selectionnerMediaPostCanal = selectionnerMediaPostCanal;
window.retirerMediaComposerCanal = retirerMediaComposerCanal;
window.fermerComposerMediaCanal = fermerComposerMediaCanal;
window.publierDepuisComposerMediaCanal = publierDepuisComposerMediaCanal;

let canalVoiceRecorder = null;
let canalVoiceStream = null;
let canalVoiceChunks = [];
let canalVoiceTimer = null;
let canalVoiceSeconds = 0;
let canalVoiceCancel = false;
let canalVoicePaused = false;

function majInterfaceVocalCanal(active) {
  const barre = document.getElementById('barreEnregistrementVocalCanal');
  const comp = document.getElementById('canalComposerBar') || document.getElementById('canalComposer');
  const btn = document.getElementById('btnCanalMic');
  barre?.classList.toggle('cache', !active);
  comp?.classList.toggle('cache', !!active);
  if (!active) {
    barre?.classList.remove('en-pause');
    btn?.classList.remove('recording');
    clearInterval(canalVoiceTimer);
    canalVoiceTimer = null;
    canalVoiceSeconds = 0;
    canalVoicePaused = false;
    const dEl = document.getElementById('dureeEnregCanalLive');
    if (dEl) dEl.textContent = '0:00';
    const pBtn = document.getElementById('btnVocalCanalPause');
    if (pBtn) pBtn.innerHTML = '<span class="material-icons">pause</span>';
    if (typeof surSaisiePostCanal === 'function') surSaisiePostCanal();
  } else {
    btn?.classList.add('recording');
  }
}
function demarrerChronoVocalCanal() {
  clearInterval(canalVoiceTimer);
  canalVoiceTimer = setInterval(() => {
    if (canalVoicePaused) return;
    canalVoiceSeconds += 1;
    const dEl = document.getElementById('dureeEnregCanalLive');
    if (dEl) dEl.textContent = Math.floor(canalVoiceSeconds / 60) + ':' + String(canalVoiceSeconds % 60).padStart(2, '0');
  }, 1000);
}
function basculerPauseVocalCanal() {
  if (!canalVoiceRecorder) return;
  const barre = document.getElementById('barreEnregistrementVocalCanal');
  const pBtn = document.getElementById('btnVocalCanalPause');
  try {
    if (canalVoiceRecorder.state === 'recording') {
      canalVoiceRecorder.pause();
      canalVoicePaused = true;
      barre?.classList.add('en-pause');
      if (pBtn) pBtn.innerHTML = '<span class="material-icons">play_arrow</span>';
    } else if (canalVoiceRecorder.state === 'paused') {
      canalVoiceRecorder.resume();
      canalVoicePaused = false;
      barre?.classList.remove('en-pause');
      if (pBtn) pBtn.innerHTML = '<span class="material-icons">pause</span>';
    }
  } catch (_) {}
}
function annulerEnregistrementVocalCanal() {
  canalVoiceCancel = true;
  try { if (canalVoiceRecorder && canalVoiceRecorder.state !== 'inactive') canalVoiceRecorder.stop(); } catch (_) {}
  try { canalVoiceStream?.getTracks?.().forEach(t => t.stop()); } catch (_) {}
  canalVoiceStream = null;
  canalVoiceRecorder = null;
  canalVoiceChunks = [];
  majInterfaceVocalCanal(false);
}
function envoyerEnregistrementVocalCanal() {
  canalVoiceCancel = false;
  if (canalVoiceRecorder && canalVoiceRecorder.state !== 'inactive') {
    try { canalVoiceRecorder.stop(); } catch (_) {}
  } else {
    majInterfaceVocalCanal(false);
  }
}
async function enregistrerVocalCanal() {
  const ch = canalActifData;
  const uid = uidCompteActif();
  if (!ch || !uid) return;
  if (canalVoiceRecorder && canalVoiceRecorder.state !== 'inactive') {
    envoyerEnregistrementVocalCanal();
    return;
  }
  if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === 'undefined') {
    afficherToastDjeli('Enregistrement vocal non supporté sur ce navigateur.');
    return;
  }
  try {
    const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    canalVoiceStream = stream;
    canalVoiceChunks = [];
    canalVoiceCancel = false;
    canalVoicePaused = false;
    canalVoiceSeconds = 0;
    const preferredMime = ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4'].find(t => MediaRecorder.isTypeSupported?.(t));
    let rec;
    try { rec = new MediaRecorder(stream, preferredMime ? { mimeType: preferredMime, audioBitsPerSecond: 24000 } : undefined); }
    catch (_) { rec = new MediaRecorder(stream, preferredMime ? { mimeType: preferredMime } : undefined); }
    canalVoiceRecorder = rec;
    rec.ondataavailable = (ev) => { if (ev.data?.size) canalVoiceChunks.push(ev.data); };
    rec.onstop = async () => {
      try { stream.getTracks().forEach(t => t.stop()); } catch (_) {}
      const shouldSend = !canalVoiceCancel && canalVoiceChunks.length > 0;
      const chunksCopy = canalVoiceChunks.slice();
      const recMime = rec.mimeType || preferredMime || 'audio/webm';
      canalVoiceRecorder = null;
      canalVoiceStream = null;
      canalVoiceChunks = [];
      majInterfaceVocalCanal(false);
      if (!shouldSend) return;
      const outMime = recMime.toLowerCase();
      const ext = outMime.includes('mp4') ? 'mp4' : (outMime.includes('ogg') ? 'ogg' : 'webm');
      const blob = new Blob(chunksCopy, { type: recMime });
      const file = new File([blob], 'vocal-canal-' + Date.now() + '.' + ext, { type: blob.type || outMime });
      if (window.ivoireDataSync?.uploadMedia && window.ivoireDataSync?.createChannelPost) {
        try {
          const up = await window.ivoireDataSync.uploadMedia(uid, file, 'channel-posts');
          await window.ivoireDataSync.createChannelPost(ch.id, uid, {
            authorName: monNom || 'Créateur',
            postType: 'post',
            text: '🎙️ Note vocale',
            mediaUrl: up?.url || '',
            mediaType: file.type || 'audio/webm'
          });
          canalPostsCache = await window.ivoireDataSync.listChannelPosts(ch.id, 80);
          renderPostsCanal();
        } catch (err) {
          afficherToastDjeli('Envoi vocal impossible : ' + (err?.message || 'erreur'));
        }
      }
    };
    rec.start(250);
    majInterfaceVocalCanal(true);
    demarrerChronoVocalCanal();
  } catch (err) {
    majInterfaceVocalCanal(false);
    afficherToastDjeli('Accès au micro refusé ou indisponible.');
  }
}
window.enregistrerVocalCanal = enregistrerVocalCanal;
window.basculerPauseVocalCanal = basculerPauseVocalCanal;
window.annulerEnregistrementVocalCanal = annulerEnregistrementVocalCanal;
window.envoyerEnregistrementVocalCanal = envoyerEnregistrementVocalCanal;


function creerLecteurVocalIvoire({ url, id = '', durationSeconds = 0, isCanal = false, isSent = false, avatarUrl = '', authorName = '' } = {}) {
  const bloc = document.createElement('div');
  bloc.className = 'wa-vocal-player wa-v2 ' + (isSent ? 'is-sent' : 'is-recv') + (isCanal ? ' canal-vocal-player' : '');
  const aud = document.createElement('audio');
  aud.preload = 'none';
  aud.setAttribute('data-src', url || '');
  let startedLoad = false;

  // Avatar + badge micro (se transforme en pilule 1x/1.5x/2x pendant la lecture)
  const avSlot = document.createElement('div');
  avSlot.className = 'wa-av-slot';
  const avWrap = document.createElement('div');
  avWrap.className = 'wa-av-wrap';
  const initials = String(authorName || (isSent ? (monNom || 'M') : 'C')).trim().slice(0, 2).toUpperCase() || 'IC';
  if (avatarUrl) {
    const img = document.createElement('img');
    img.className = 'wa-av-img';
    img.src = avatarUrl;
    img.alt = '';
    img.onerror = () => { img.remove(); avWrap.insertBefore(document.createTextNode(initials), micBadge); };
    avWrap.appendChild(img);
  } else {
    avWrap.textContent = initials;
  }
  const micBadge = document.createElement('span');
  micBadge.className = 'wa-mic-badge';
  micBadge.innerHTML = '<span class="material-icons">mic</span>';
  avWrap.appendChild(micBadge);

  const speedBtn = document.createElement('button');
  speedBtn.type = 'button';
  speedBtn.className = 'wa-speed-pill';
  speedBtn.textContent = '1x';
  const speeds = [1, 1.5, 2];
  let spIdx = 0;
  speedBtn.onclick = (ev) => {
    ev.stopPropagation();
    spIdx = (spIdx + 1) % speeds.length;
    aud.playbackRate = speeds[spIdx];
    speedBtn.textContent = speeds[spIdx] + 'x';
  };
  avSlot.append(avWrap, speedBtn);

  // Bouton Play/Pause épuré + anneau SVG net et parfaitement centré
  const btn = document.createElement('button');
  btn.type = 'button';
  btn.className = 'wa-vocal-btn';
  btn.setAttribute('aria-label', 'Lire le message vocal');
  const ringSvg = '<svg class="wa-spin-ring" viewBox="0 0 40 40" aria-hidden="true"><circle class="wa-spin-track" cx="20" cy="20" r="17"></circle><circle class="wa-spin-arc" cx="20" cy="20" r="17"></circle></svg>';
  const setPlayIcon = (name) => {
    btn.innerHTML = ringSvg + `<span class="material-icons">${name}</span>`;
  };
  setPlayIcon('play_arrow');

  const setLoading = (loading) => {
    btn.classList.toggle('is-loading', !!loading);
  };
  const appliquerOndesReelles = async () => {
    if (!url || !window.AudioContext && !window.webkitAudioContext) return;
    window._icWavePeaksCache = window._icWavePeaksCache || {};
    const applyPeaks = (peaks) => {
      if (!Array.isArray(peaks) || !peaks.length) return;
      bars.forEach((rect, bi) => {
        const pct = peaks[bi] || 18;
        const bh = Math.max(3, Math.round((pct / 100) * 24));
        const by = Math.round((30 - bh) / 2);
        rect.setAttribute('y', String(by));
        rect.setAttribute('height', String(bh));
      });
    };
    if (window._icWavePeaksCache[url]) { applyPeaks(window._icWavePeaksCache[url]); return; }
    try {
      const resp = await fetch(window.djeliResolveMediaUrl ? await window.djeliResolveMediaUrl(url) : url);
      if (!resp.ok) return;
      const arrBuf = await resp.arrayBuffer();
      const AC = window.AudioContext || window.webkitAudioContext;
      const ac = new AC();
      const audioBuf = await ac.decodeAudioData(arrBuf);
      const data = audioBuf.getChannelData(0);
      const block = Math.max(1, Math.floor(data.length / bars.length));
      const raw = [];
      let maxAmp = 0.001;
      for (let i = 0; i < bars.length; i++) {
        let sum = 0;
        const start = i * block;
        for (let j = 0; j < block; j += Math.max(1, Math.floor(block / 64))) {
          sum += Math.abs(data[start + j] || 0);
        }
        const avg = sum / Math.min(block, 64);
        raw.push(avg);
        if (avg > maxAmp) maxAmp = avg;
      }
      const peaks = raw.map(v => Math.max(14, Math.min(100, Math.round((v / maxAmp) * 100))));
      window._icWavePeaksCache[url] = peaks;
      applyPeaks(peaks);
      try { ac.close(); } catch (_) {}
    } catch (_) {}
  };
  const assurerChargement = () => {
    if (startedLoad || !url) return;
    startedLoad = true;
    setLoading(true);
    aud.src = url;
    aud.preload = 'auto';
    try { aud.load(); } catch (_) {}
    appliquerOndesReelles();
  };

  // Onde + point curseur rond déplaçable
  const centre = document.createElement('div');
  centre.className = 'wa-vocal-centre';
  const waveWrap = document.createElement('div');
  waveWrap.className = 'wa-wave-wrap';
  const svgNS = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(svgNS, 'svg');
  svg.setAttribute('class', 'wa-waveform-svg');
  svg.setAttribute('viewBox', '0 0 224 30');
  svg.setAttribute('preserveAspectRatio', 'none');
  const heights = [26,52,82,42,68,94,58,34,74,88,48,30,66,92,70,42,84,56,36,76,90,46,64,82,38,58,72,34,78,46,62,36];
  const seed = (String(id || url || '').split('').reduce((a, ch) => a + ch.charCodeAt(0), 0)) % heights.length;
  const bars = [];
  svg.setAttribute('viewBox', '0 0 216 30');
  for (let bi = 0; bi < 48; bi++) {
    const pct = heights[(bi + seed) % heights.length];
    const bh = Math.max(3, Math.round((pct / 100) * 22));
    const by = Math.round((30 - bh) / 2);
    const rect = document.createElementNS(svgNS, 'rect');
    rect.setAttribute('x', (bi * 4.5 + 1).toFixed(1));
    rect.setAttribute('y', String(by));
    rect.setAttribute('width', '2.1');
    rect.setAttribute('height', String(bh));
    rect.setAttribute('rx', '1.05');
    rect.setAttribute('class', 'wa-svg-bar');
    svg.appendChild(rect);
    bars.push(rect);
  }
  const dot = document.createElement('span');
  dot.className = 'wa-scrub-dot';
  waveWrap.append(svg, dot);

  const footer = document.createElement('div');
  footer.className = 'wa-vocal-footer';
  const duree = document.createElement('small');
  duree.className = 'wa-vocal-duree';
  let totalSec = Number(durationSeconds) || 0;
  duree.textContent = formaterDureeAudio(totalSec);
  footer.appendChild(duree);

  let rafId = null;
  const obtenirDureeFiable = () => {
    const metaDur = (Number.isFinite(aud.duration) && aud.duration > 0) ? aud.duration : 0;
    const savedDur = (Number.isFinite(totalSec) && totalSec > 0) ? totalSec : 0;
    const best = Math.max(metaDur, savedDur);
    if (best > 0) totalSec = best;
    return best;
  };
  const majProgress = (ratio) => {
    const clamped = Math.max(0, Math.min(1, Number.isFinite(ratio) ? ratio : 0));
    const lim = Math.round(clamped * bars.length);
    bars.forEach((b, idx) => b.classList.toggle('played', idx < lim));
    dot.style.left = (clamped * 100) + '%';
  };
  const actualiserLecture = () => {
    const d = obtenirDureeFiable();
    if (d > 0) {
      majProgress(aud.currentTime / d);
    } else {
      majProgress(0);
    }
    duree.textContent = formaterDureeAudio(aud.currentTime || 0);
  };
  const stopRaf = () => {
    if (rafId !== null) { cancelAnimationFrame(rafId); rafId = null; }
  };
  const startRaf = () => {
    stopRaf();
    const tick = () => {
      if (aud.paused || aud.ended) { rafId = null; return; }
      actualiserLecture();
      rafId = requestAnimationFrame(tick);
    };
    rafId = requestAnimationFrame(tick);
  };
  const majMetaDuree = () => {
    if (Number.isFinite(aud.duration) && aud.duration > 0) {
      if (aud.duration > totalSec || !totalSec) totalSec = aud.duration;
      if (aud.paused) duree.textContent = formaterDureeAudio(totalSec);
    }
  };

  let wantsPlay = false;
  aud.addEventListener('waiting', () => { if (wantsPlay && !aud.paused && !aud.ended) setLoading(true); });
  aud.addEventListener('stalled', () => { if (wantsPlay && !aud.paused && !aud.ended) setLoading(true); });
  aud.addEventListener('canplay', () => { setLoading(false); majMetaDuree(); });
  aud.addEventListener('canplaythrough', () => { setLoading(false); majMetaDuree(); });
  aud.addEventListener('loadeddata', () => { setLoading(false); majMetaDuree(); });
  aud.addEventListener('playing', () => {
    wantsPlay = true;
    setLoading(false);
    bloc.classList.add('is-playing');
    setPlayIcon('pause');
    startRaf();
  });
  aud.addEventListener('error', () => { wantsPlay = false; stopRaf(); setLoading(false); });
  aud.addEventListener('loadedmetadata', majMetaDuree);
  aud.addEventListener('durationchange', majMetaDuree);
  aud.addEventListener('timeupdate', () => {
    if (aud.currentTime > totalSec && Number.isFinite(aud.duration) && aud.duration > totalSec) {
      totalSec = aud.duration;
    }
    if (aud.paused) actualiserLecture();
  });
  aud.addEventListener('ended', () => {
    wantsPlay = false;
    stopRaf();
    setLoading(false);
    bloc.classList.remove('is-playing');
    setPlayIcon('play_arrow');
    majProgress(0);
    duree.textContent = formaterDureeAudio(totalSec);
  });
  aud.addEventListener('pause', () => {
    wantsPlay = false;
    stopRaf();
    setLoading(false);
    bloc.classList.remove('is-playing');
    setPlayIcon('play_arrow');
  });

  const seekFromEvent = (ev) => {
    const rect = waveWrap.getBoundingClientRect();
    const clientX = ev.touches ? ev.touches[0].clientX : ev.clientX;
    const ratio = Math.max(0, Math.min(1, (clientX - rect.left) / Math.max(1, rect.width)));
    const d = obtenirDureeFiable();
    if (d > 0) {
      aud.currentTime = ratio * d;
      majProgress(ratio);
      duree.textContent = formaterDureeAudio(aud.currentTime);
    }
  };
  let _wStartX = 0, _wStartY = 0, _wScrubbing = false, _wIsScroll = false;
  waveWrap.addEventListener('click', (ev) => { ev.stopPropagation(); assurerChargement(); seekFromEvent(ev); });
  waveWrap.addEventListener('touchstart', (ev) => {
    const t = ev.touches?.[0];
    if (!t) return;
    _wStartX = t.clientX; _wStartY = t.clientY;
    _wScrubbing = false; _wIsScroll = false;
  }, { passive: true });
  waveWrap.addEventListener('touchmove', (ev) => {
    const t = ev.touches?.[0];
    if (!t || _wIsScroll) return;
    const dx = Math.abs(t.clientX - _wStartX);
    const dy = Math.abs(t.clientY - _wStartY);
    if (!_wScrubbing) {
      if (dy > 8 && dy >= dx) { _wIsScroll = true; return; }
      if (dx > 10 && dx > dy * 1.4) { _wScrubbing = true; assurerChargement(); }
      else return;
    }
    ev.stopPropagation();
    seekFromEvent(ev);
  }, { passive: true });
  waveWrap.addEventListener('touchend', () => { _wScrubbing = false; _wIsScroll = false; }, { passive: true });

  btn.onclick = (ev) => {
    ev.stopPropagation();
    assurerChargement();
    if (aud.paused) {
      wantsPlay = true;
      document.querySelectorAll('audio').forEach((a) => { if (a !== aud && !a.paused) a.pause(); });
      if (aud.readyState < 3) setLoading(true);
      aud.play().catch(() => { wantsPlay = false; setLoading(false); });
    } else {
      wantsPlay = false;
      aud.pause();
    }
  };

  centre.append(waveWrap, footer);
  bloc.append(avSlot, btn, centre, aud);

  // Chargement différé : évite de saturer le réseau et de faire tourner toutes les boucles à l'ouverture

  return bloc;
}
window.creerLecteurVocalIvoire = creerLecteurVocalIvoire;
function creerLecteurVideoIvoire(opts) {
  const url = String((opts && opts.url) || '').trim();
  const isCanal = !!(opts && opts.isCanal);
  const wrap = document.createElement('div');
  wrap.className = (isCanal ? 'ic-video-wrap canal-video-wrap' : 'ic-video-wrap') + ' ic-media-loading-wrap is-loading';
  wrap.style.cssText = 'position:relative;width:100%;max-width:100%;border-radius:12px;overflow:hidden;background:#111827;';
  const v = document.createElement('video');
  v.controls = true;
  v.playsInline = true;
  v.preload = 'metadata';
  if (url) v.src = url;
  v.style.cssText = 'display:block;width:100%;height:' + (isCanal ? '260px' : '240px') + ';object-fit:cover;background:#111827;';
  const loaderBox = document.createElement('div');
  loaderBox.className = 'ic-video-loader';
  loaderBox.setAttribute('aria-hidden', 'true');
  loaderBox.innerHTML = '<span class="ic-media-spinner"></span><small>Chargement…</small>';
  const badge = document.createElement('button');
  badge.type = 'button';
  badge.className = 'ic-vid-badge';
  badge.setAttribute('aria-label', 'Couper ou activer le son');
  const majBadge = () => {
    const durTxt = (Number.isFinite(v.duration) && v.duration > 0) ? formaterDureeAudio(v.duration) : 'Vidéo';
    const ico = v.muted ? 'volume_off' : 'volume_up';
    badge.innerHTML = '<span>' + durTxt + '</span><span class="material-icons">' + ico + '</span>';
  };
  badge.onclick = (ev) => {
    ev.stopPropagation();
    v.muted = !v.muted;
    majBadge();
  };
  majBadge();
  const startLoading = () => wrap.classList.add('is-loading');
  const doneLoading = () => wrap.classList.remove('is-loading');
  v.addEventListener('loadstart', startLoading);
  v.addEventListener('waiting', startLoading);
  v.addEventListener('stalled', startLoading);
  v.addEventListener('seeking', startLoading);
  v.addEventListener('loadedmetadata', () => { majBadge(); doneLoading(); });
  v.addEventListener('durationchange', majBadge);
  v.addEventListener('loadeddata', doneLoading);
  v.addEventListener('canplay', doneLoading);
  v.addEventListener('seeked', doneLoading);
  v.addEventListener('playing', () => { doneLoading(); wrap.classList.add('is-playing'); });
  v.addEventListener('pause', () => wrap.classList.remove('is-playing'));
  v.addEventListener('ended', () => wrap.classList.remove('is-playing'));
  v.addEventListener('error', doneLoading);
  v.addEventListener('volumechange', majBadge);
  wrap.append(v, badge, loaderBox);
  return wrap;
}
window.creerLecteurVideoIvoire = creerLecteurVideoIvoire;

function publierSondageCanalPrompt() {
  basculerMenuPlusCanal(false);
  const modal = document.getElementById('popupSondageCanal');
  if (!modal) return;
  const qEl = document.getElementById('sondageCanalQuestion');
  const o1 = document.getElementById('sondageCanalOpt1');
  const o2 = document.getElementById('sondageCanalOpt2');
  const o3 = document.getElementById('sondageCanalOpt3');
  const o4 = document.getElementById('sondageCanalOpt4');
  const err = document.getElementById('sondageCanalErreur');
  if (qEl) qEl.value = '';
  if (o1) o1.value = '';
  if (o2) o2.value = '';
  if (o3) o3.value = '';
  if (o4) o4.value = '';
  if (err) { err.textContent = ''; err.classList.add('cache'); }
  modal.classList.remove('cache');
  setTimeout(() => qEl?.focus(), 60);
}
window.publierSondageCanalPrompt = publierSondageCanalPrompt;

function fermerSondageCanal() {
  document.getElementById('popupSondageCanal')?.classList.add('cache');
}
window.fermerSondageCanal = fermerSondageCanal;

async function validerSondageCanal() {
  const ch = canalActifData;
  const uid = uidCompteActif();
  const err = document.getElementById('sondageCanalErreur');
  const showErr = (msg) => {
    if (err) { err.textContent = msg; err.classList.remove('cache'); }
  };
  if (!ch || !uid || !window.ivoireDataSync?.createChannelPost) {
    showErr('Impossible de publier ce sondage pour le moment.');
    return;
  }
  const question = (document.getElementById('sondageCanalQuestion')?.value || '').trim();
  if (!question) {
    showErr('Merci de saisir la question du sondage.');
    return;
  }
  const opts = ['sondageCanalOpt1','sondageCanalOpt2','sondageCanalOpt3','sondageCanalOpt4']
    .map(id => (document.getElementById(id)?.value || '').trim())
    .filter(Boolean);
  const finalOpts = opts.length >= 2 ? opts : (opts.length === 1 ? [opts[0], 'Non'] : ['Oui', 'Non']);
  const text = `📊 Sondage : ${question}\n` + finalOpts.map(o => `• ${o}`).join('\n') + `\n(Réagis avec un emoji ci-dessous !)`;
  try {
    await window.ivoireDataSync.createChannelPost(ch.id, uid, {
      authorName: monNom || 'Créateur',
      postType: 'post',
      text
    });
    fermerSondageCanal();
    const _nextPosts = await window.ivoireDataSync.listChannelPosts(ch.id, 80);
    canalPostsCache = Array.isArray(_nextPosts) ? _nextPosts : [];
    if (typeof marquerCanalVu === 'function') marquerCanalVu(ch.id);
    renderPostsCanal(document.getElementById('canalSearchInput')?.value || '');
    if (typeof rafraichirApercusCanaux === 'function') rafraichirApercusCanaux(true).catch(() => {});
  } catch (e) {
    showErr('Publication impossible : ' + (e?.message || 'erreur'));
  }
}
window.validerSondageCanal = validerSondageCanal;

async function publierDansCanal() {
  const ch = canalActifData;
  const uid = uidCompteActif();
  const inp = document.getElementById('canalPostInput');
  const text = String(inp?.value || '').trim();
  if (!ch || !uid || (!text && !canalPostMediaFile)) return;
  const estProprio = ch.ownerId === uid;
  try {
    let mediaUrl = '';
    let mediaType = '';
    if (Array.isArray(canalPostMediaFiles) && canalPostMediaFiles.length > 1 && window.ivoireDataSync?.uploadMedia) {
      const uploaded = await Promise.all(canalPostMediaFiles.slice(0, 4).map(async (f) => {
        const up = await window.ivoireDataSync.uploadMedia(uid, f, 'channel-posts');
        return up?.url ? { url: up.url, type: f.type || 'image/jpeg' } : null;
      }));
      const clean = uploaded.filter(Boolean);
      if (clean.length > 1) {
        mediaUrl = JSON.stringify(clean);
        mediaType = 'album';
      } else if (clean.length === 1) {
        mediaUrl = clean[0].url;
        mediaType = clean[0].type;
      }
    } else if (canalPostMediaFile && window.ivoireDataSync?.uploadMedia) {
      const up = await window.ivoireDataSync.uploadMedia(uid, canalPostMediaFile, 'channel-posts');
      mediaUrl = up?.url || '';
      mediaType = canalPostMediaFile.type || 'image/jpeg';
    }
    await window.ivoireDataSync.createChannelPost(ch.id, uid, {
      authorName: monNom || 'Membre',
      postType: estProprio ? 'post' : 'comment',
      text,
      mediaUrl,
      mediaType
    });
    if (inp) { inp.value = ''; inp.placeholder = estProprio ? 'Publier dans le canal...' : 'Ajouter un commentaire...'; }
    if (typeof surSaisiePostCanal === 'function') surSaisiePostCanal();
    canalPostMediaFile = null;
    canalPostMediaFiles = [];
    const fileInp = document.getElementById('canalPostMediaInput');
    if (fileInp) fileInp.value = '';
    canalPostsCache = await window.ivoireDataSync.listChannelPosts(ch.id, 80);
    renderPostsCanal();
    if (typeof rafraichirApercusCanaux === 'function') rafraichirApercusCanaux(true).catch(() => {});
  } catch (e) {
    afficherToastIvoire('Impossible de publier : ' + (e?.message || 'erreur'), 'error');
    throw e;
  }
}
window.publierDansCanal = publierDansCanal;

async function reagirPostCanal(postId, emoji) {
  const uid = uidCompteActif();
  if (!uid || !window.ivoireDataSync?.toggleChannelPostReaction) return;
  try {
    const rx = await window.ivoireDataSync.toggleChannelPostReaction(postId, emoji, uid);
    const target = (canalPostsCache || []).find(p => String(p.id) === String(postId));
    if (target && rx) target.reactions = rx;
    const _feedEl = document.getElementById('canalPostsListe');
    const _prevScroll = _feedEl ? _feedEl.scrollTop : null;
    renderPostsCanal(document.getElementById('canalSearchInput')?.value || '');
    if (_feedEl && _prevScroll !== null) {
      _feedEl.scrollTop = _prevScroll;
      requestAnimationFrame(() => { try { _feedEl.scrollTop = _prevScroll; } catch (_) {} });
    }
  } catch (_) {}
}
window.reagirPostCanal = reagirPostCanal;

var CATALOGUE_CADEAUX_IVOIRECHAT = [
  // 100 FCFA
  { id: 'rose', label: 'Rose', price: 100, c1: '#E11D48', c2: '#9F1239', shape: 'rose' },
  { id: 'coeur', label: 'Cœur', price: 100, c1: '#FF758F', c2: '#E63946', shape: 'heart' },
  { id: 'bravo', label: 'Bravo', price: 100, c1: '#FFB703', c2: '#FB8500', shape: 'star' },
  { id: 'cafe', label: 'Café', price: 100, c1: '#B08968', c2: '#7F5539', shape: 'cup' },
  { id: 'pouce', label: 'Pouce', price: 100, c1: '#F59E0B', c2: '#D97706', shape: 'badge' },
  { id: 'bonbon', label: 'Bonbon', price: 100, c1: '#EC4899', c2: '#DB2777', shape: 'gem' },
  { id: 'etincelle', label: 'Étincelle', price: 100, c1: '#FBBF24', c2: '#F59E0B', shape: 'spark' },
  // 200 FCFA
  { id: 'flamme', label: 'Flamme', price: 250, c1: '#FF7A00', c2: '#EA580C', shape: 'flame' },
  { id: 'etoile', label: 'Étoile', price: 250, c1: '#FACC15', c2: '#EAB308', shape: 'star' },
  { id: 'confettis', label: 'Confettis', price: 250, c1: '#8B5CF6', c2: '#EC4899', shape: 'spark' },
  { id: 'eclair', label: 'Éclair', price: 250, c1: '#38BDF8', c2: '#0284C7', shape: 'bolt' },
  { id: 'cible', label: 'Cible', price: 250, c1: '#EF4444', c2: '#B91C1C', shape: 'target' },
  { id: 'trefle', label: 'Trèfle', price: 250, c1: '#22C55E', c2: '#15803D', shape: 'badge' },
  { id: 'jus', label: 'Jus Frais', price: 250, c1: '#FB923C', c2: '#EA580C', shape: 'cup' },
  // 300 FCFA
  { id: 'cadeau', label: 'Cadeau', price: 250, c1: '#F43F5E', c2: '#BE123C', shape: 'gift' },
  { id: 'medaille', label: 'Médaille', price: 250, c1: '#FBBF24', c2: '#B45309', shape: 'trophy' },
  { id: 'vibe', label: 'Vibe', price: 250, c1: '#A855F7', c2: '#7E22CE', shape: 'music' },
  { id: 'ballon', label: 'Ballon', price: 250, c1: '#3B82F6', c2: '#1D4ED8', shape: 'badge' },
  { id: 'partvip', label: 'Billet Fun', price: 250, c1: '#F97316', c2: '#C2410C', shape: 'gift' },
  { id: 'casque', label: 'Casque', price: 250, c1: '#06B6D4', c2: '#0E7490', shape: 'music' },
  { id: 'fleur', label: 'Fleur', price: 250, c1: '#F472B6', c2: '#DB2777', shape: 'spark' },
  // 500 FCFA
  { id: 'bouquet', label: 'Bouquet', price: 500, c1: '#FB7185', c2: '#E11D48', shape: 'heart' },
  { id: 'tchin', label: 'Tchin', price: 500, c1: '#FBBF24', c2: '#D97706', shape: 'cup' },
  { id: 'bourse', label: 'Bourse', price: 500, c1: '#10B981', c2: '#047857', shape: 'gift' },
  { id: 'gateau', label: 'Gâteau', price: 500, c1: '#F472B6', c2: '#BE185D', shape: 'gift' },
  { id: 'lunettes', label: 'Star', price: 500, c1: '#6366F1', c2: '#4338CA', shape: 'star' },
  { id: 'guitare', label: 'Guitare', price: 500, c1: '#FF7A00', c2: '#C2410C', shape: 'music' },
  { id: 'trophee', label: 'Trophée', price: 500, c1: '#F59E0B', c2: '#B45309', shape: 'trophy' },
  // 1000 FCFA
  { id: 'diamant', label: 'Diamant', price: 1000, c1: '#38BDF8', c2: '#2563EB', shape: 'gem' },
  { id: 'fusee', label: 'Fusée', price: 1000, c1: '#FF7A00', c2: '#7B2FF7', shape: 'rocket' },
  { id: 'lion', label: 'Lion Or', price: 1000, c1: '#FBBF24', c2: '#B45309', shape: 'crown' },
  { id: 'bague', label: 'Bague', price: 1000, c1: '#A78BFA', c2: '#6D28D9', shape: 'gem' },
  { id: 'aigle', label: 'Aigle', price: 1000, c1: '#F59E0B', c2: '#7C2D12', shape: 'bolt' },
  { id: 'feu_artifice', label: 'Feu d’artifice', price: 1000, c1: '#EC4899', c2: '#7B2FF7', shape: 'spark' },
  // 2000 FCFA
  { id: 'couronne', label: 'Couronne', price: 2000, c1: '#FACC15', c2: '#CA8A04', shape: 'crown' },
  { id: 'bolide', label: 'Bolide VIP', price: 2000, c1: '#EF4444', c2: '#7B2FF7', shape: 'rocket' },
  { id: 'chateau', label: 'Château', price: 2000, c1: '#8B5CF6', c2: '#4C1D95', shape: 'crown' },
  { id: 'yacht', label: 'Yacht', price: 2000, c1: '#0EA5E9', c2: '#0369A1', shape: 'gem' },
  { id: 'dragon', label: 'Dragon Or', price: 2000, c1: '#F97316', c2: '#B91C1C', shape: 'flame' },
  { id: 'statuette', label: 'Statuette Or', price: 2000, c1: '#FBBF24', c2: '#92400E', shape: 'trophy' },
  // Collection Premium Afrique — cadeaux 3D haute valeur
  { id: 'couronne_africaine', label: 'Couronne Africaine', price: 3000, c1: '#FACC15', c2: '#CA8A04', shape: 'gift', hasImg: true, pack: 'luxe' },
  { id: 'djembe_royal_3d', label: 'Djembé Royal 3D', price: 2000, c1: '#D97706', c2: '#78350F', shape: 'gift', hasImg: true, pack: 'luxe' },
  { id: 'coeur_afrique', label: 'Cœur d’Afrique', price: 2000, c1: '#F59E0B', c2: '#15803D', shape: 'gift', hasImg: true, pack: 'luxe' },
  { id: 'bouquet_africain', label: 'Bouquet Royal', price: 2000, c1: '#F472B6', c2: '#BE123C', shape: 'gift', hasImg: true, pack: 'luxe' },
  { id: 'coffret_kente', label: 'Coffret Kente', price: 5000, c1: '#FACC15', c2: '#92400E', shape: 'gift', hasImg: true, pack: 'luxe' },
  { id: 'elephant_royal', label: 'Éléphant Royal', price: 5000, c1: '#FBBF24', c2: '#92400E', shape: 'gift', hasImg: true, pack: 'luxe' },
  { id: 'trophee_afrique', label: 'Trophée Afrique', price: 5000, c1: '#FACC15', c2: '#B45309', shape: 'gift', hasImg: true, pack: 'luxe' },
  { id: 'pouce_or_3d', label: 'Pouce d’Or', price: 5000, c1: '#FBBF24', c2: '#B45309', shape: 'gift', hasImg: true, pack: 'luxe' },
  { id: 'casque_afrique', label: 'Casque Afrique', price: 10000, c1: '#FACC15', c2: '#1F2937', shape: 'gift', hasImg: true, pack: 'luxe' },
  { id: 'montre_afrique', label: 'Montre Afrique', price: 10000, c1: '#FACC15', c2: '#111827', shape: 'gift', hasImg: true, pack: 'luxe' },
  { id: 'voiture_prestige', label: 'Voiture Prestige', price: 10000, c1: '#F59E0B', c2: '#B91C1C', shape: 'gift', hasImg: true, pack: 'luxe' },
  { id: 'telephone_djelibox', label: 'Téléphone DjeliBox', price: 10000, c1: '#FACC15', c2: '#1D4ED8', shape: 'gift', hasImg: true, pack: 'luxe' },
  { id: 'lion_royal', label: 'Lion Royal', price: 15000, c1: '#FBBF24', c2: '#92400E', shape: 'gift', hasImg: true, pack: 'luxe' },
  { id: 'bateau_afrique', label: 'Bateau Afrique', price: 15000, c1: '#FACC15', c2: '#0369A1', shape: 'gift', hasImg: true, pack: 'luxe' },
  { id: 'globe_afrique', label: 'Globe Afrique', price: 15000, c1: '#FACC15', c2: '#92400E', shape: 'gift', hasImg: true, pack: 'luxe' },
  { id: 'moto_doree', label: 'Moto Dorée', price: 15000, c1: '#FACC15', c2: '#92400E', shape: 'gift', hasImg: true, pack: 'luxe' },
  { id: 'trone_royal', label: 'Trône Royal', price: 20000, c1: '#FACC15', c2: '#991B1B', shape: 'gift', hasImg: true, pack: 'luxe' },
  { id: 'coffre_tresor', label: 'Coffre au Trésor', price: 20000, c1: '#FACC15', c2: '#92400E', shape: 'gift', hasImg: true, pack: 'luxe' },
  { id: 'clap_cinema', label: 'Clap Cinéma', price: 20000, c1: '#FACC15', c2: '#111827', shape: 'gift', hasImg: true, pack: 'luxe' },
  { id: 'diamant_royal', label: 'Diamant Royal', price: 20000, c1: '#FDE68A', c2: '#CA8A04', shape: 'gift', hasImg: true, pack: 'luxe' },
  // Collection Culture & Côte d'Ivoire (images 3D)
  { id: 'noix_coco', label: 'Noix de Coco', price: 500, c1: '#22C55E', c2: '#15803D', shape: 'cup', hasImg: true, pack: 'culture' },
  { id: 'djembe_royal', label: 'Djembé Royal', price: 1000, c1: '#D97706', c2: '#78350F', shape: 'trophy', hasImg: true, pack: 'culture' },
  { id: 'attieke_vip', label: 'Attiéké VIP', price: 1000, c1: '#F59E0B', c2: '#B45309', shape: 'gift', hasImg: true, pack: 'culture' },
  { id: 'tissu_kita', label: 'Tissu Kita', price: 500, c1: '#FF7A00', c2: '#15803D', shape: 'badge', hasImg: true, pack: 'culture' },
  { id: 'elephant_ivoire', label: 'Éléphant Ivoire', price: 2000, c1: '#FBBF24', c2: '#92400E', shape: 'crown', hasImg: true, pack: 'culture' },
  { id: 'masque_or', label: 'Masque d’Or', price: 2000, c1: '#FACC15', c2: '#7B2FF7', shape: 'crown', hasImg: true, pack: 'culture' },
  { id: 'basilique', label: 'Basilique', price: 3000, c1: '#F59E0B', c2: '#92400E', shape: 'crown', hasImg: true, pack: 'culture' },
  { id: 'soleil_abidjan', label: 'Soleil d’Abidjan', price: 3000, c1: '#FBBF24', c2: '#EA580C', shape: 'star', hasImg: true, pack: 'culture' },
  // Collection VIP Luxe (images 3D)
  { id: 'the_royal', label: 'Thé Royal', price: 1000, c1: '#F59E0B', c2: '#92400E', shape: 'cup', hasImg: true, pack: 'culture' },
  { id: 'cle_vip', label: 'Clé VIP', price: 1000, c1: '#FBBF24', c2: '#B45309', shape: 'gem', hasImg: true, pack: 'culture' },
  { id: 'parfum_luxe', label: 'Parfum Luxe', price: 1000, c1: '#F59E0B', c2: '#C2410C', shape: 'gem', hasImg: true, pack: 'luxe' },
  { id: 'montre_or', label: 'Montre Or', price: 2000, c1: '#FACC15', c2: '#7B2FF7', shape: 'badge', hasImg: true, pack: 'luxe' },
  { id: 'lingot_or', label: 'Lingot d’Or', price: 2000, c1: '#FACC15', c2: '#92400E', shape: 'trophy', hasImg: true, pack: 'luxe' },
  { id: 'phenix', label: 'Phénix', price: 3000, c1: '#FF7A00', c2: '#7B2FF7', shape: 'flame', hasImg: true, pack: 'luxe' },
  { id: 'jet_prive', label: 'Jet Privé', price: 5000, c1: '#E2E8F0', c2: '#CA8A04', shape: 'rocket', hasImg: true, pack: 'luxe' },
  { id: 'sceptre_royal', label: 'Sceptre Royal', price: 10000, c1: '#FACC15', c2: '#7B2FF7', shape: 'crown', hasImg: true, pack: 'luxe' }
];

function cadeauSvgMarkup(g) {
  const imgData = (g && g.id && window.CADEAUX_IMAGES_IVOIRECHAT && window.CADEAUX_IMAGES_IVOIRECHAT[g.id]) || '';
  if (imgData) {
    return `<img src="${imgData}" alt="${echapperHTML(g.label || 'Cadeau')}" class="cadeau-img-3d" loading="lazy" decoding="async" style="width:62px;height:62px;border-radius:10px;object-fit:contain;display:block;background:transparent;" onerror="this.outerHTML='🎁'"/>`;
  }
  const c1 = g?.c1 || '#FF7A00', c2 = g?.c2 || '#7B2FF7';
  const shapes = {
    heart: `<path d="M16 27s-9.5-5.8-11.5-11.4C3 11.4 5.5 7 9.8 7c2.4 0 4.5 1.3 6.2 3.3C17.7 8.3 19.8 7 22.2 7 26.5 7 29 11.4 27.5 15.6 25.5 21.2 16 27 16 27z" fill="${c1}" stroke="${c2}" stroke-width="1.5"/>`,
    rose: `<path d="M16 17v11" stroke="#16A34A" stroke-width="2.4" stroke-linecap="round"/><path d="M16 22c-3.5-2.2-6-.8-6.5 1 2.2 1.8 4.8 1.2 6.5-1z" fill="#22C55E" stroke="#15803D" stroke-width="1"/><path d="M16 20c3.5-2.2 6-.8 6.5 1-2.2 1.8-4.8 1.2-6.5-1z" fill="#16A34A" stroke="#15803D" stroke-width="1"/><path d="M16 17.5c-4.8 0-7.5-3.2-7-7.2 1.8 1.1 3 .6 3.5-1.6 1.5-2.8 5.5-2.8 7 0 .5 2.2 1.7 2.7 3.5 1.6.5 4-2.2 7.2-7 7.2z" fill="${c1}" stroke="${c2}" stroke-width="1.4"/><path d="M13.2 10.5c1.5-1.8 4.1-1.8 5.6 0-1.2 1.9-4.4 1.9-5.6 0z" fill="rgba(255,255,255,.32)"/>`,
    star: `<path d="M16 4l3.6 7.4 8.1 1.2-5.9 5.7 1.4 8.1L16 22.6 8.8 26.4l1.4-8.1-5.9-5.7 8.1-1.2z" fill="${c1}" stroke="${c2}" stroke-width="1.5" stroke-linejoin="round"/>`,
    gem: `<path d="M9 6h14l5 7-12 14L4 13z" fill="${c1}" stroke="${c2}" stroke-width="1.5" stroke-linejoin="round"/><path d="M4 13h24M16 27l-4-14 4-7 4 7z" fill="rgba(255,255,255,.32)"/>`,
    crown: `<path d="M4 23l2-12 6 5 4-8 4 8 6-5 2 12z" fill="${c1}" stroke="${c2}" stroke-width="1.5" stroke-linejoin="round"/><rect x="5" y="24" width="22" height="3.2" rx="1.5" fill="${c2}"/>`,
    gift: `<rect x="5" y="13" width="22" height="14" rx="3" fill="${c1}" stroke="${c2}" stroke-width="1.5"/><rect x="4" y="9" width="24" height="5" rx="2" fill="${c2}"/><rect x="14" y="9" width="4" height="18" fill="rgba(255,255,255,.55)"/>`,
    flame: `<path d="M17 4c2 4.5 7 7.5 7 13.5A8 8 0 1 1 8 17.5c0-3.3 1.7-6.2 4-8.5.5 2.5 2 3.8 3.2 4.2C14.5 9.8 15.5 6.8 17 4z" fill="${c1}" stroke="${c2}" stroke-width="1.5"/>`,
    trophy: `<path d="M9 6h14v7a7 7 0 0 1-14 0z" fill="${c1}" stroke="${c2}" stroke-width="1.5"/><path d="M9 8H5.5a2.5 2.5 0 0 0 0 5H9M23 8h3.5a2.5 2.5 0 0 1 0 5H23M16 20v5M11 26h10" stroke="${c2}" stroke-width="2" stroke-linecap="round" fill="none"/>`,
    rocket: `<path d="M16 4c5 3.5 7 9.5 6 16l-6 4-6-4c-1-6.5 1-12.5 6-16z" fill="${c1}" stroke="${c2}" stroke-width="1.5"/><circle cx="16" cy="13" r="3" fill="#fff"/><path d="M10 18l-4 3 4 2M22 18l4 3-4 2" fill="${c2}"/>`,
    bolt: `<path d="M18 4L7 18h8l-2 10 12-14h-8z" fill="${c1}" stroke="${c2}" stroke-width="1.5" stroke-linejoin="round"/>`,
    cup: `<path d="M7 11h15v8a7 7 0 0 1-14 0z" fill="${c1}" stroke="${c2}" stroke-width="1.5"/><path d="M22 13h2.5a2.5 2.5 0 0 1 0 5H22" stroke="${c2}" stroke-width="2" fill="none"/><rect x="8" y="25" width="13" height="2.5" rx="1.2" fill="${c2}"/>`,
    music: `<path d="M12 22V8l13-3v14" stroke="${c2}" stroke-width="2.2" fill="none" stroke-linecap="round"/><circle cx="9.5" cy="22.5" r="3.5" fill="${c1}"/><circle cx="22.5" cy="19.5" r="3.5" fill="${c1}"/>`,
    target: `<circle cx="16" cy="16" r="11" fill="${c1}" stroke="${c2}" stroke-width="1.5"/><circle cx="16" cy="16" r="6.5" fill="#fff"/><circle cx="16" cy="16" r="3" fill="${c2}"/>`,
    spark: `<path d="M16 3l2.6 8.4L27 14l-8.4 2.6L16 25l-2.6-8.4L5 14l8.4-2.6z" fill="${c1}" stroke="${c2}" stroke-width="1.4" stroke-linejoin="round"/>`,
    badge: `<circle cx="16" cy="16" r="11" fill="${c1}" stroke="${c2}" stroke-width="1.5"/><path d="M11.5 16.5l3 3 6-6.5" stroke="#fff" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" fill="none"/>`
  };
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32" width="34" height="34" preserveAspectRatio="xMidYMid meet" style="width:34px;height:34px;display:block;flex-shrink:0;overflow:visible;" aria-hidden="true">${shapes[g?.shape] || shapes.gift}<circle cx="11" cy="9" r="1.4" fill="rgba(255,255,255,.65)"/></svg>`;
}

window.CATALOGUE_CADEAUX_IVOIRECHAT = CATALOGUE_CADEAUX_IVOIRECHAT;
function trouverCadeauCatalogue(labelOrId) {
  const norm = (s) => String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/\([^)]*\)/g, ' ').replace(/[^\p{L}\p{N}\s_-]/gu, ' ').replace(/\s+/g, ' ').trim();
  const raw = String(labelOrId || '').toLowerCase().trim();
  const v = norm(raw);
  if (!v) return null;
  const cat = Array.isArray(CATALOGUE_CADEAUX_IVOIRECHAT) ? CATALOGUE_CADEAUX_IVOIRECHAT : [];
  let hit = cat.find(g => String(g.id || '').toLowerCase() === raw || norm(g.label) === v);
  if (hit) return hit;
  hit = cat.find(g => v.includes(norm(g.label)) || norm(g.label).includes(v));
  return hit || null;
}

function fcfaEnPieces(fcfa) { return Math.max(1, Math.round((Number(fcfa) || 0) / 5)); }
function fcfaEnPiecesSolde(fcfa) { return Math.max(0, Math.floor((Number(fcfa) || 0) / 5)); }
function calculerPiecesPackRecharge(fcfa) {
  const n = Number(fcfa) || 0;
  const base = Math.floor(n / 5);
  if (n >= 10000) return Math.round(base * 1.10);
  if (n >= 5000) return Math.round(base * 1.08);
  if (n >= 2500) return Math.round(base * 1.05);
  return base;
}
function formaterEquivFx() { return ''; }
window.formaterEquivFx = formaterEquivFx;
window.fcfaEnPieces = fcfaEnPieces;
window.fcfaEnPiecesSolde = fcfaEnPiecesSolde;
window.calculerPiecesPackRecharge = calculerPiecesPackRecharge;
function renderGrilleCadeaux() {
  const grid = document.getElementById('canalCadeauxGrid');
  if (!grid) return;
  try {
    const soldeEl = document.getElementById('cadeauxSoldePieces');
    if (soldeEl) soldeEl.textContent = Math.floor((Number(monPortefeuilleCache?.coins_balance || 0)) / 5).toLocaleString('fr-FR');
    const palierRaw = String(palierCadeauActif || '3d').toLowerCase();
    document.querySelectorAll('#cadeauxPaliersTabs .palier-tab').forEach(b => {
      b.classList.toggle('actif', String(b.dataset.palier || '').toLowerCase() === palierRaw);
    });
    const cat = Array.isArray(window.CATALOGUE_CADEAUX_IVOIRECHAT) && window.CATALOGUE_CADEAUX_IVOIRECHAT.length
      ? window.CATALOGUE_CADEAUX_IVOIRECHAT
      : (typeof CATALOGUE_CADEAUX_IVOIRECHAT !== 'undefined' && Array.isArray(CATALOGUE_CADEAUX_IVOIRECHAT) ? CATALOGUE_CADEAUX_IVOIRECHAT : []);
    const trieCadeaux = (a, b) => {
      const ia = a && a.hasImg ? 0 : 1;
      const ib = b && b.hasImg ? 0 : 1;
      if (ia !== ib) return ia - ib;
      return (Number(a.price) || 0) - (Number(b.price) || 0);
    };
    const items = cat.filter(g => {
      const p = Number(g.price) || 0;
      if (palierRaw === '3d') return !!g.hasImg;
      if (palierRaw === 'all') return true;
      if (palierRaw === 'petits') return p <= 500;
      if (palierRaw === 'vip') return p >= 1000 && p <= 3000;
      if (palierRaw === 'luxe') return p >= 5000;
      return p === Number(palierRaw);
    }).slice().sort(trieCadeaux);
    grid.style.cssText = 'display:grid !important;grid-template-columns:repeat(3,minmax(0,1fr)) !important;gap:8px !important;width:100% !important;min-height:220px !important;height:auto !important;max-height:42vh !important;overflow-y:auto !important;padding:6px 2px 12px !important;box-sizing:border-box !important;visibility:visible !important;opacity:1 !important;background:transparent !important;';
    grid.setAttribute('data-gifts-count', String(items.length));
    grid.setAttribute('data-gifts-v', '20261218j');
    if (!items.length) {
      grid.innerHTML = `<div style="grid-column:1/-1;text-align:center;font-size:13px;color:#374151;padding:24px 12px;">Aucun cadeau dans cette catégorie (catalogue: ${cat.length}).</div>`;
      return;
    }
    const tierClass = 'tier-base';
    const esc = (v) => (typeof echapperHTML === 'function' ? echapperHTML(v) : String(v || ''));
    const mk = (g) => {
      const isLuxe = g.pack === 'luxe';
      const bg = isLuxe ? '#1a1c24' : (g.pack === 'culture' ? '#fffdf9' : '#f3f4f6');
      const col = isLuxe ? '#f8fafc' : '#111827';
      const pcol = isLuxe ? '#facc15' : '#ea580c';
      const icoHtml = (typeof cadeauSvgMarkup === 'function') ? cadeauSvgMarkup(g) : '🎁';
      return `<button type="button" class="cadeau-svg-card ${Number(g.price) >= 1000 ? 'tier-prestige' : (Number(g.price) >= 500 ? 'tier-or' : 'tier-base')} ${g.hasImg ? 'has-img-3d' : ''} ${g.pack === 'luxe' ? 'pack-luxe' : (g.pack === 'culture' ? 'pack-culture' : '')}" onclick="envoyerCadeauCanal('${g.id}')" style="display:flex !important;flex-direction:column !important;align-items:center !important;justify-content:center !important;gap:5px !important;min-height:98px !important;padding:8px 4px !important;border-radius:14px !important;border:1px solid ${isLuxe ? 'rgba(250,204,21,.5)' : 'rgba(0,0,0,.12)'} !important;background:${bg} !important;color:${col} !important;cursor:pointer;box-sizing:border-box !important;width:100% !important;visibility:visible !important;opacity:1 !important;">
        <span class="cadeau-svg-ico" style="display:flex !important;align-items:center !important;justify-content:center !important;width:${g.hasImg ? 62 : 42}px !important;height:${g.hasImg ? 62 : 42}px !important;flex-shrink:0 !important;visibility:visible !important;opacity:1 !important;">${icoHtml}</span>
        <b style="font-size:11.5px;line-height:1.15;text-align:center;color:${col} !important;display:block !important;visibility:visible !important;opacity:1 !important;">${esc(g.label)}</b>
        <small style="font-size:10.5px;font-weight:800;color:${pcol} !important;display:block !important;visibility:visible !important;opacity:1 !important;">${fcfaEnPieces(g.price).toLocaleString('fr-FR')} Djélis</small>
      </button>`;
    };
    grid.innerHTML = items.map(mk).join('');
  } catch (err) {
    grid.innerHTML = `<div style="grid-column:1/-1;padding:16px;border:1px solid #ef4444;border-radius:12px;background:#fef2f2;color:#991b1b;font-size:12px;word-break:break-word;"><b>Erreur affichage cadeaux :</b> ${String(err && err.message ? err.message : err)}</div>`;
  }
}
window.renderGrilleCadeaux = renderGrilleCadeaux;

function filtrerCadeauxParPalier(palier) {
  palierCadeauActif = palier === undefined || palier === null || palier === '' ? '3d' : palier;
  renderGrilleCadeaux();
}
window.filtrerCadeauxParPalier = filtrerCadeauxParPalier;


var cadeauContexteActif = 'canal';
var discGiftTierFiltre = '3d';
function filtrerCadeauxDiscussion(palier, btn) {
  discGiftTierFiltre = String(palier || '3d').toLowerCase();
  document.querySelectorAll('#discCadeauxPaliers .palier-tab').forEach(b => b.classList.toggle('actif', b === btn));
  renderGrilleCadeauxDiscussion();
}
window.filtrerCadeauxDiscussion = filtrerCadeauxDiscussion;

function renderGrilleCadeauxDiscussion() {
  const grid = document.getElementById('discCadeauxGrid');
  const cat = (Array.isArray(window.CATALOGUE_CADEAUX_IVOIRECHAT) && window.CATALOGUE_CADEAUX_IVOIRECHAT.length) ? window.CATALOGUE_CADEAUX_IVOIRECHAT : (typeof CATALOGUE_CADEAUX_IVOIRECHAT !== 'undefined' && Array.isArray(CATALOGUE_CADEAUX_IVOIRECHAT) ? CATALOGUE_CADEAUX_IVOIRECHAT : []);
  if (!grid || !cat.length) return;
  const palierRaw = String(discGiftTierFiltre || '3d').toLowerCase();
  const items = cat.filter(g => {
    const p = Number(g.price) || 0;
    if (palierRaw === '3d') return !!g.hasImg;
    if (palierRaw === 'all') return true;
    if (palierRaw === 'petits') return p <= 500;
    if (palierRaw === 'vip') return p >= 1000 && p <= 3000;
    if (palierRaw === 'luxe') return p >= 5000;
    return p === Number(palierRaw);
  }).slice().sort((a, b) => {
    const ia = a && a.hasImg ? 0 : 1;
    const ib = b && b.hasImg ? 0 : 1;
    if (ia !== ib) return ia - ib;
    return (Number(a.price) || 0) - (Number(b.price) || 0);
  });
  grid.innerHTML = items.length ? items.map(g => {
    const tierClass = g.price >= 1500 ? 'tier-luxe' : (g.price >= 500 ? 'tier-or' : '');
    const isLuxe = g.pack === 'luxe';
    const bg = isLuxe ? '#1a1c24' : (g.pack === 'culture' ? '#fffdf9' : '#f8fafc');
    const col = isLuxe ? '#f8fafc' : '#111827';
    const pcol = isLuxe ? '#facc15' : '#ea580c';
    return `<button type="button" class="cadeau-svg-card ${tierClass} ${g.hasImg ? 'has-img-3d' : ''} ${g.pack === 'luxe' ? 'pack-luxe' : (g.pack === 'culture' ? 'pack-culture' : '')}" onclick="envoyerCadeauDiscussion('${g.id}')" style="display:flex;flex-direction:column;align-items:center;justify-content:center;gap:5px;min-height:98px;padding:8px 4px;border-radius:14px;border:1px solid ${isLuxe ? 'rgba(250,204,21,.45)' : 'rgba(0,0,0,.1)'};background:${bg};color:${col};cursor:pointer;box-sizing:border-box;width:100%;">
      <span class="cadeau-svg-ico" style="display:flex;align-items:center;justify-content:center;width:${g.hasImg ? 62 : 42}px;height:${g.hasImg ? 62 : 42}px;flex-shrink:0;">${cadeauSvgMarkup(g)}</span>
      <b style="font-size:11.5px;line-height:1.15;text-align:center;color:${col};display:block;">${echapperHTML(g.label)}</b>
      <small style="font-size:10.5px;font-weight:800;color:${pcol};display:block;">${fcfaEnPieces(g.price).toLocaleString('fr-FR')} Djélis</small>
    </button>`;
  }).join('') : '<p style="grid-column:1/-1;text-align:center;font-size:12.5px;opacity:.75;padding:16px;">Aucun cadeau pour ce palier.</p>';
}
window.renderGrilleCadeauxDiscussion = renderGrilleCadeauxDiscussion;

// ===== CHARGEMENT PARESSEUX DE cadeaux-images.js (-46 % poids au démarrage) =====
window._djeliCadeauxPromise = null;
window.chargerCadeauxImages = function () {
  if (window.CADEAUX_IMAGES_IVOIRECHAT) return Promise.resolve(true);
  if (window._djeliCadeauxPromise) return window._djeliCadeauxPromise;
  window._djeliCadeauxPromise = new Promise((resolve) => {
    const s = document.createElement('script');
    s.src = 'cadeaux-images.js?v=20261226b';
    s.async = true;
    s.onload = () => resolve(true);
    s.onerror = () => { window._djeliCadeauxPromise = null; resolve(false); };
    document.head.appendChild(s);
  });
  return window._djeliCadeauxPromise;
};

async function ouvrirCadeauDiscussionNormale() {
  try { await window.chargerCadeauxImages(); } catch (_) {}
  document.getElementById('menuPlus')?.classList.add('cache');
  const c = mesChats[discussionActive];
  if (!c) return;
  cadeauContexteActif = 'discussion';
  discGiftTierFiltre = '3d';
  let picker = document.getElementById('discussionCadeauxModal');
  if (!picker) {
    picker = document.createElement('div');
    picker.id = 'discussionCadeauxModal';
    picker.className = 'popup';
    picker.style.zIndex = '10040';
    picker.onclick = (e) => { if (e.target === picker) picker.classList.add('cache'); };
    picker.innerHTML = `<div class="popup-carte" style="width:100%;max-width:520px;box-sizing:border-box;padding:14px 12px;overflow:hidden;">
      <div class="cadeaux-picker-head" style="flex-shrink:0;">
        <div><b>🎁 Envoyer un cadeau</b><small id="discCadeauxSoldeLbl">Solde : 0 Djélis · 1 Djéli = 5 FCFA</small></div>
        <div style="display:flex;align-items:center;gap:6px;">
          <button type="button" class="btn-recharger-mini" onclick="document.getElementById('discussionCadeauxModal').classList.add('cache');document.body.classList.remove('en-discussion');aller('profil');ouvrirRubriqueProfil('wallet');">+ Recharger</button>
          <button type="button" class="btn-fermer-cadeaux" onclick="document.getElementById('discussionCadeauxModal').classList.add('cache')">×</button>
        </div>
      </div>
      <div id="discCadeauxPaliers" class="cadeaux-paliers-tabs" style="flex-shrink:0;">
        <button type="button" class="palier-tab actif" data-palier="3d" onclick="filtrerCadeauxDiscussion('3d', this)">3D Afrique</button>
        <button type="button" class="palier-tab" data-palier="all" onclick="filtrerCadeauxDiscussion('all', this)">Tous</button>
        <button type="button" class="palier-tab" data-palier="petits" onclick="filtrerCadeauxDiscussion('petits', this)">Classiques</button>
        <button type="button" class="palier-tab" data-palier="vip" onclick="filtrerCadeauxDiscussion('vip', this)">VIP</button>
        <button type="button" class="palier-tab" data-palier="luxe" onclick="filtrerCadeauxDiscussion('luxe', this)">Luxe</button>
      </div>
      <div id="discCadeauxScroll" style="height:56vh;max-height:440px;min-height:240px;overflow-y:auto;-webkit-overflow-scrolling:touch;padding:6px 2px 14px;box-sizing:border-box;">
        <div id="discCadeauxGrid" class="cadeaux-svg-grid" style="display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px;width:100%;"></div>
      </div>
    </div>`;
    (document.getElementById('app') || document.body).appendChild(picker);
  }
  picker.classList.remove('cache');
  document.querySelectorAll('#discCadeauxPaliers .palier-tab').forEach(b => b.classList.toggle('actif', b.dataset.palier === '3d'));
  const soldeEl = document.getElementById('discCadeauxSoldeLbl');
  if (soldeEl) soldeEl.textContent = `Solde : ${fcfaEnPiecesSolde(monPortefeuilleCache?.coins_balance || 0).toLocaleString('fr-FR')} Djélis · ${formaterPrixDjeliUnitaire()} · 70\u00A0% pour ${c.nom || 'le contact'}`;
  renderGrilleCadeauxDiscussion();
  const uid = uidCompteActif();
  if (uid && window.ivoireDataSync?.getMyWallet) {
    try {
      monPortefeuilleCache = await Promise.race([
        window.ivoireDataSync.getMyWallet(uid),
        new Promise((_, rej) => setTimeout(() => rej(new Error('timeout')), 4000))
      ]);
      if (soldeEl) soldeEl.textContent = `Solde : ${fcfaEnPiecesSolde(monPortefeuilleCache?.coins_balance || 0).toLocaleString('fr-FR')} Djélis · ${formaterPrixDjeliUnitaire()} · 70\u00A0% pour ${c.nom || 'le contact'}`;
    } catch (_) {}
  }
}
window.ouvrirCadeauDiscussionNormale = ouvrirCadeauDiscussionNormale;

async function envoyerCadeauDiscussion(giftId) {
  const c = mesChats[discussionActive];
  const uid = uidCompteActif();
  const g = trouverCadeauCatalogue(giftId) || CATALOGUE_CADEAUX_IVOIRECHAT[0];
  document.getElementById('discussionCadeauxModal')?.classList.add('cache');
  if (!c || !uid) return;
  const destUid = c.destinataireUid || c.uid || '';
  if (window.ivoireDataSync?.spendCoinsAndCreditCreator && destUid) {
    try {
      const res = await window.ivoireDataSync.spendCoinsAndCreditCreator(uid, destUid, g.price, 'gift_received', g.label);
      monPortefeuilleCache.coins_balance = res.coins_balance;
      actualiserBadgeWalletProfil();
    } catch (e) {
      if (e?.code === 'SOLDE_INSUFFISANT') {
        ouvrirConfirmationIvoire(
          'Solde insuffisant',
          `Ton solde actuel est de ${fcfaEnPiecesSolde(monPortefeuilleCache?.coins_balance || 0).toLocaleString('fr-FR')} Djélis (≈ ${Number(monPortefeuilleCache?.coins_balance || 0).toLocaleString('fr-FR')} F). Veux-tu recharger tes Djélis ?`,
          'Recharger',
          () => { document.getElementById('discussionCadeauxModal')?.classList.add('cache'); document.body.classList.remove('en-discussion'); aller('profil'); ouvrirRubriqueProfil('wallet'); }
        );
        return;
      }
      afficherToastIvoire('Envoi du cadeau impossible : ' + (e?.message || 'réessaie'), 'error');
      return;
    }
  }
  const inp = document.getElementById('inputMsg');
  if (inp) {
    inp.value = `🎁 Cadeau envoyé : ${g.label} (${fcfaEnPieces(g.price).toLocaleString('fr-FR')} Djélis)`;
    if (typeof envoyerMsg === 'function') envoyerMsg();
  }
  animerCadeauRecu(g);
}
window.envoyerCadeauDiscussion = envoyerCadeauDiscussion;

async function ouvrirMenuCadeauCanal() {
  try { await window.chargerCadeauxImages(); } catch (_) {}
  const picker = document.getElementById('canalCadeauxPicker');
  if (!picker) return;
  const willOpen = picker.classList.contains('cache');
  picker.classList.toggle('cache');
  if (willOpen) {
    picker.style.flexShrink = '0';
    picker.style.position = 'relative';
    picker.style.zIndex = '40';
    picker.style.display = 'block';
    picker.style.visibility = 'visible';
    picker.style.opacity = '1';
    renderGrilleCadeaux();
    setTimeout(() => {
      try {
        const g = document.getElementById('canalCadeauxGrid');
        if (g && !g.children.length) renderGrilleCadeaux();
        picker.scrollIntoView({ behavior: 'smooth', block: 'end' });
      } catch (_) {}
    }, 80);
    const uid = uidCompteActif();
    if (uid && window.ivoireDataSync?.getMyWallet) {
      try {
        monPortefeuilleCache = await Promise.race([
          window.ivoireDataSync.getMyWallet(uid),
          new Promise((_, rej) => setTimeout(() => rej(new Error('timeout')), 4000))
        ]);
        const soldeEl = document.getElementById('cadeauxSoldePieces');
        if (soldeEl) soldeEl.textContent = fcfaEnPiecesSolde(monPortefeuilleCache?.coins_balance || 0).toLocaleString('fr-FR');
      } catch (_) {}
    }
  }
}
window.ouvrirMenuCadeauCanal = ouvrirMenuCadeauCanal;

function ouvrirRechargeDepuisCadeau() {
  document.getElementById('canalCadeauxPicker')?.classList.add('cache');
  fermerDetailCanal();
  aller('profil');
  ouvrirRubriqueProfil('wallet');
}
window.ouvrirRechargeDepuisCadeau = ouvrirRechargeDepuisCadeau;

function animerCadeauRecu(g) {
  const host = document.getElementById('popupCanalDetail') || document.body;
  const fx = document.createElement('div');
  fx.className = 'cadeau-envoi-anim';
  fx.innerHTML = `<div class="cadeau-envoi-bulle">${cadeauSvgMarkup(g)}<b>${echapperHTML(g.label)}</b><span>${fcfaEnPieces(g.price).toLocaleString('fr-FR')} Djélis</span></div>`;
  host.appendChild(fx);
  setTimeout(() => fx.remove(), 1900);
}

async function envoyerCadeauCanal(giftIdOrLabel) {
  const ch = canalActifData;
  const uid = uidCompteActif();
  const g = trouverCadeauCatalogue(giftIdOrLabel) || CATALOGUE_CADEAUX_IVOIRECHAT[0];
  document.getElementById('canalCadeauxPicker')?.classList.add('cache');
  if (!ch || !uid || !window.ivoireDataSync?.createChannelPost) return;
  try {
    if (window.ivoireDataSync.spendCoinsAndCreditCreator) {
      try {
        const res = await window.ivoireDataSync.spendCoinsAndCreditCreator(uid, ch.ownerId, g.price, 'gift_received', g.label, '', ch.id);
        monPortefeuilleCache.coins_balance = res.coins_balance;
        actualiserBadgeWalletProfil();
      } catch (e) {
        if (e?.code === 'SOLDE_INSUFFISANT') {
          ouvrirConfirmationIvoire(
            'Solde insuffisant',
            `Solde actuel : ${fcfaEnPiecesSolde(monPortefeuilleCache?.coins_balance || 0).toLocaleString('fr-FR')} Djélis (≈ ${Number(monPortefeuilleCache?.coins_balance || 0).toLocaleString('fr-FR')} F). Recharger pour envoyer « ${g.label} » (${fcfaEnPieces(g.price).toLocaleString('fr-FR')} Djélis) ?`,
            'Recharger',
            () => ouvrirRechargeDepuisCadeau()
          );
          return;
        }
        afficherToastIvoire('Envoi du cadeau impossible : ' + (e?.message || 'réessaie'), 'error');
        return;
      }
    }
    await window.ivoireDataSync.createChannelPost(ch.id, uid, {
      authorName: monNom || 'Abonné',
      postType: 'gift',
      giftType: `${g.label} (${g.price} F)`,
      text: `${g.label} (${g.price} F)`
    });
    animerCadeauRecu(g);
    afficherFlottantLive(`🎁 ${g.label}`);
    canalPostsCache = await window.ivoireDataSync.listChannelPosts(ch.id, 80);
    renderPostsCanal();
  } catch (_) {}
}
window.envoyerCadeauCanal = envoyerCadeauCanal;

function basculerOngletCanalVip(tab) {
  canalOngletVipActif = tab === 'resources' ? 'resources' : 'feed';
  const bar = document.getElementById('canalVipOngletsBar');
  if (bar) bar.classList.toggle('cache', canalOngletVipActif !== 'resources');
  document.querySelectorAll('#canalVipOngletsBar .canal-vip-tab').forEach(b => {
    b.classList.toggle('actif', b.dataset.tab === canalOngletVipActif);
  });
  renderPostsCanal(document.getElementById('canalSearchInput')?.value || '');
}
window.basculerOngletCanalVip = basculerOngletCanalVip;

async function publierRessourceVipPrompt() {
  const ch = canalActifData;
  const uid = uidCompteActif();
  if (!ch || !uid || ch.ownerId !== uid) return;
  ouvrirSaisieIvoire('Nouvelle ressource VIP', 'Ajoute un cours, un signal, un lien ou une note réservée aux membres VIP.', 'Titre ou contenu de la ressource…', '', 'Publier', async (val) => {
    const titre = String(val || '').trim();
    if (!titre) { showSaisieErrIvoire('Entre un titre ou du contenu.'); return false; }
    try {
      await window.ivoireDataSync.createChannelPost(ch.id, uid, {
        authorName: monNom || 'Admin',
        postType: 'resource',
        text: titre
      });
      canalPostsCache = await window.ivoireDataSync.listChannelPosts(ch.id, 80);
      basculerOngletCanalVip('resources');
      afficherToastIvoire('Ressource VIP publiée !', 'success');
    } catch (e) {
      afficherToastIvoire('Erreur : ' + (e?.message || 'impossible d’ajouter la ressource'), 'error');
    }
  });
}
window.publierRessourceVipPrompt = publierRessourceVipPrompt;

async function payerAccesCanalVip() {
  const ch = canalActifData;
  const uid = uidCompteActif();
  const prix = Number(ch?.vipPriceFcfa || 0);
  if (!ch || !uid || prix <= 0) return;
  ouvrirConfirmationIvoire(
    'Accès VIP',
    `Activer l’accès à « ${ch.title} » pour ${fcfaEnPieces(prix).toLocaleString('fr-FR')} Djélis (${prix.toLocaleString('fr-FR')} FCFA · ${ch.vipDurationDays || 30} jours) avec ton solde de Djélis ?`,
    'Activer',
    async () => {
      try {
        const res = window.ivoireDataSync.purchaseVipChannelAccess
          ? await window.ivoireDataSync.purchaseVipChannelAccess(ch.id)
          : await window.ivoireDataSync.spendCoinsAndCreditCreator(uid, ch.ownerId, prix, 'vip_earning', ch.title);
        monPortefeuilleCache.coins_balance = res.coins_balance;
        actualiserBadgeWalletProfil();
        const expiresAt = res.expires_at || new Date(Date.now() + (ch.vipDurationDays || 30) * 86400000).toISOString();
        mesAdhesionsCanauxMap[ch.id] = { ...(mesAdhesionsCanauxMap[ch.id] || {}), channel_id: ch.id, user_id: uid, status: 'active', role: 'subscriber', expires_at: expiresAt };
        await ouvrirDetailCanal(ch.id);
        afficherToastIvoire('Accès VIP activé !', 'success');
      } catch (e) {
        if (e?.code === 'SOLDE_INSUFFISANT') {
          ouvrirConfirmationIvoire(
            'Solde insuffisant',
            `Solde actuel : ${Number(monPortefeuilleCache?.coins_balance || 0).toLocaleString('fr-FR')} F. Recharger pour débloquer ce canal VIP ?`,
            'Recharger',
            () => ouvrirRechargeDepuisCadeau()
          );
          return;
        }
        afficherToastIvoire('Erreur : ' + (e?.message || 'paiement impossible'), 'error');
      }
    }
  );
}
window.payerAccesCanalVip = payerAccesCanalVip;

async function demanderAccesCanalVip() {
  const ch = canalActifData;
  const uid = uidCompteActif();
  if (!ch || !uid || !window.ivoireDataSync?.joinOrRequestChannel) return;
  const btn = document.getElementById('btnDemanderAccesVip');
  if (btn) btn.disabled = true;
  try {
    const m = await window.ivoireDataSync.joinOrRequestChannel(ch.id, uid, monNom || 'Utilisateur', 'vip');
    mesAdhesionsCanauxMap[ch.id] = m;
    const stBox = document.getElementById('canalPaywallStatut');
    if (stBox) { stBox.textContent = 'Demande envoyée ! Contacte l’admin pour finaliser ton accès.'; stBox.classList.remove('cache'); }
    if (btn) btn.textContent = 'Demande envoyée';
    chargerCanauxPublicsEtVip();
  } catch (e) {
    if (btn) btn.disabled = false;
    afficherToastDjeli('Erreur : ' + (e?.message || 'demande impossible'));
  }
}
window.demanderAccesCanalVip = demanderAccesCanalVip;

async function contacterAdminCanalActif() {
  const ch = canalActifData;
  if (!ch || !ch.ownerId) return;
  if (ch.ownerId === uidCompteActif()) {
    if (typeof ouvrirGestionCanal === 'function') ouvrirGestionCanal();
    return;
  }
  let admin = (utilisateurs || []).find(u => (u.uid || u.uidLocal) === ch.ownerId);
  if (!admin && window.ivoireDataSync?.getPublicProfiles) {
    try {
      const profs = await window.ivoireDataSync.getPublicProfiles([ch.ownerId]);
      if (profs?.[0]) admin = { uid: profs[0].uid, uidLocal: profs[0].uid, nom: profs[0].displayName, photoURL: profs[0].photoURL };
    } catch (_) {}
  }
  fermerDetailCanal();
  await ouvrirDiscussionParNom(admin?.nom || 'Admin Canal', true, admin || { uid: ch.ownerId, nom: 'Admin Canal' });
  const inp = document.getElementById('inputMsg');
  if (inp && !inp.value.trim()) {
    inp.value = `Bonjour, je vous contacte au sujet du canal "${ch.title}".`;
    inp.focus();
  }
}
window.contacterAdminCanalActif = contacterAdminCanalActif;

function basculerMenuAdminCanal() {
  document.getElementById('canalMenuAdminPopup')?.classList.toggle('cache');
}
window.basculerMenuAdminCanal = basculerMenuAdminCanal;

function editerCanalActif() {
  document.getElementById('canalMenuAdminPopup')?.classList.add('cache');
  if (canalActifData) ouvrirCreationCanal(canalActifData);
}
window.editerCanalActif = editerCanalActif;

async function basculerCommentairesCanalActif() {
  const ch = canalActifData;
  const uid = uidCompteActif();
  document.getElementById('canalMenuAdminPopup')?.classList.add('cache');
  if (!ch || ch.ownerId !== uid) return;
  const next = !ch.allowComments;
  await window.ivoireDataSync.updateChannel(ch.id, uid, { allowComments: next });
  ch.allowComments = next;
  await ouvrirDetailCanal(ch.id);
}
window.basculerCommentairesCanalActif = basculerCommentairesCanalActif;

async function basculerMuteCanalActif() {
  const ch = canalActifData;
  const uid = uidCompteActif();
  if (!ch || !uid || !window.ivoireDataSync?.toggleChannelMute) return;
  const mem = mesAdhesionsCanauxMap[ch.id] || {};
  const next = !mem.muted;
  await window.ivoireDataSync.toggleChannelMute(ch.id, uid, next);
  mem.muted = next;
  mesAdhesionsCanauxMap[ch.id] = mem;
  const lbl = document.getElementById('lblCanalMute');
  if (lbl) lbl.textContent = next ? 'Activer le son' : 'Désactiver le son';
}
window.basculerMuteCanalActif = basculerMuteCanalActif;

function copierLienCanalActif() {
  document.getElementById('canalMenuAdminPopup')?.classList.add('cache');
  const ch = canalActifData;
  if (!ch || !ch.id) return;
  const lienCanal = `https://ismoss990-web.github.io/IvoireChat/?canal=${encodeURIComponent(ch.id)}`;
  if (navigator.clipboard?.writeText) {
    navigator.clipboard.writeText(lienCanal)
      .then(() => afficherToastIvoire('Lien du canal copié !', 'success'))
      .catch(() => afficherToastIvoire(lienCanal, 'info'));
  } else {
    afficherToastIvoire(lienCanal, 'info');
  }
}
window.copierLienCanalActif = copierLienCanalActif;

function partagerCanalActif() {
  document.getElementById('canalMenuAdminPopup')?.classList.add('cache');
  const ch = canalActifData;
  if (!ch) return;
  const lienCanal = `https://ismoss990-web.github.io/IvoireChat/?canal=${encodeURIComponent(ch.id)}`;
  const txt = `Rejoins le canal "${ch.title}" sur DjeliBox : ${lienCanal}`;
  if (navigator.share) navigator.share({ title: ch.title, text: txt }).catch(() => {});
  else if (navigator.clipboard?.writeText) navigator.clipboard.writeText(txt).then(() => afficherToastDjeli('Lien du canal copié !')).catch(() => {});
}
window.partagerCanalActif = partagerCanalActif;

async function ouvrirGestionCanalActif() {
  const ch = canalActifData;
  const modal = document.getElementById('popupGestionCanal');
  const box = document.getElementById('listeMembresGestionCanal');
  document.getElementById('canalMenuAdminPopup')?.classList.add('cache');
  if (!ch || !modal || !box) return;
  modal.classList.remove('cache');
  box.innerHTML = '<p class="reglage-sous-texte">Chargement des membres…</p>';
  try {
    const members = await window.ivoireDataSync.listChannelMembers(ch.id);
    if (!members.length) {
      box.innerHTML = '<p class="reglage-sous-texte">Aucun abonné ou demande pour le moment.</p>';
      return;
    }
    box.innerHTML = members.map(m => {
      const stTxt = m.status === 'pending' ? 'En attente' : (m.status === 'active' ? 'Membre actif' : 'Refusé');
      return `<article class="carte-commande-pro">
        <div class="cmd-entete">
          <div><b>${echapperHTML(m.user_name || 'Membre')}</b><small>${echapperHTML(m.role === 'owner' ? 'Créateur' : stTxt)}</small></div>
          <span class="cmd-badge ${m.status === 'active' ? 'st-delivered' : (m.status === 'pending' ? 'st-pending' : 'st-cancelled')}">${stTxt}</span>
        </div>
        ${m.role !== 'owner' ? `<div class="cmd-actions">
          ${m.status !== 'active' ? `<button type="button" class="btn-cmd-repondre" onclick="validerMembreCanalVip('${echapperHTML(ch.id)}','${echapperHTML(m.user_id)}','active')">Valider l’accès</button>` : ''}
          ${m.status !== 'rejected' ? `<button type="button" class="btn-mini-action danger" onclick="validerMembreCanalVip('${echapperHTML(ch.id)}','${echapperHTML(m.user_id)}','rejected')">Retirer</button>` : ''}
        </div>` : ''}
      </article>`;
    }).join('');
  } catch (_) {
    box.innerHTML = '<p class="reglage-sous-texte">Impossible de charger les membres.</p>';
  }
}
window.ouvrirGestionCanalActif = ouvrirGestionCanalActif;

function fermerGestionCanal() {
  document.getElementById('popupGestionCanal')?.classList.add('cache');
}
window.fermerGestionCanal = fermerGestionCanal;

async function validerMembreCanalVip(channelId, userId, status) {
  try {
    await window.ivoireDataSync.updateChannelMemberStatus(channelId, userId, status);
    await ouvrirGestionCanalActif();
  } catch (_) {}
}
window.validerMembreCanalVip = validerMembreCanalVip;

// ===== LIVE VIDEO EN DIRECT (WebRTC + Metered TURN + Cadeaux/Réactions) =====
function afficherFlottantLive(sym) {
  const box = document.getElementById('canalLiveFlottants');
  if (!box) return;
  const el = document.createElement('span');
  el.className = 'live-flottant-item';
  el.textContent = sym;
  el.style.left = (15 + Math.random() * 65) + '%';
  box.appendChild(el);
  setTimeout(() => el.remove(), 2200);
}

function envoyerReactionLive(emoji) {
  afficherFlottantLive(emoji);
  if (canalLiveRoom) canalLiveRoom.send({ type: 'reaction', emoji });
}
window.envoyerReactionLive = envoyerReactionLive;

function arreterLiveWebRTCCanal() {
  if (canalLiveStream) {
    try { canalLiveStream.getTracks().forEach(t => t.stop()); } catch (_) {}
    canalLiveStream = null;
  }
  Object.values(canalLivePeers || {}).forEach(pc => { try { pc.close(); } catch (_) {} });
  canalLivePeers = {};
  if (canalLiveRoom) { try { canalLiveRoom.stop(); } catch (_) {} canalLiveRoom = null; }
  const vid = document.getElementById('canalLiveVideo');
  if (vid) vid.srcObject = null;
}

async function basculerLiveCanalActif() {
  const ch = canalActifData;
  const uid = uidCompteActif();
  document.getElementById('canalMenuAdminPopup')?.classList.add('cache');
  if (!ch || ch.ownerId !== uid) return;
  const next = !ch.isLive;
  await window.ivoireDataSync.updateChannel(ch.id, uid, { isLive: next });
  ch.isLive = next;
  document.getElementById('canalLivePill')?.classList.toggle('cache', !next);
  document.getElementById('canalLiveZone')?.classList.toggle('cache', !next);
  document.getElementById('btnArreterLiveCanal')?.classList.toggle('cache', !next);
  const lbl = document.getElementById('lblCanalToggleLive');
  if (lbl) lbl.textContent = next ? 'Arrêter le Direct (Live)' : 'Démarrer un Direct (Live)';
  if (next) {
    await demarrerDiffusionLiveCanal(ch.id);
    if (window.ivoireDataSync?.listChannelMembers && window.ivoireDataSync?.createNotification) {
      window.ivoireDataSync.listChannelMembers(ch.id).then(members => {
        const subs = (members || []).filter(m => m.userId && m.userId !== uid);
        if (!subs.length) return;
        Promise.allSettled(subs.map(m =>
          window.ivoireDataSync.createNotification(
            m.userId,
            'channel_live',
            '🔴 Direct démarré !',
            `${ch.title || 'Un canal'} est actuellement en direct.`
          )
        ));
      }).catch(() => {});
    }
  }
  else arreterLiveWebRTCCanal();
}
window.basculerLiveCanalActif = basculerLiveCanalActif;

async function obtenirIceServersLive() {
  if (window.ivoireWebRTC?.getIceServers) {
    try { return await window.ivoireWebRTC.getIceServers(); } catch (_) {}
  }
  return [{ urls: 'stun:stun.l.google.com:19302' }];
}

async function demarrerDiffusionLiveCanal(channelId) {
  arreterLiveWebRTCCanal();
  const uid = uidCompteActif();
  try {
    canalLiveStream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user' }, audio: true });
    const vid = document.getElementById('canalLiveVideo');
    if (vid) { vid.srcObject = canalLiveStream; vid.muted = true; }
  } catch (e) {
    afficherToastDjeli('Caméra/micro indisponible pour le direct.');
    return;
  }
  const iceServers = await obtenirIceServersLive();
  canalLiveRoom = window.ivoireDataSync.connectChannelLiveRoom(channelId, async sig => {
    if (sig.type === 'reaction' && sig.emoji) { afficherFlottantLive(sig.emoji); return; }
    if (sig.type === 'viewer_join' && sig.viewerId) {
      const pc = new RTCPeerConnection({ iceServers });
      canalLivePeers[sig.viewerId] = pc;
      canalLiveStream.getTracks().forEach(t => pc.addTrack(t, canalLiveStream));
      pc.onicecandidate = ev => {
        if (ev.candidate) canalLiveRoom.send({ type: 'ice', to: sig.viewerId, from: uid, candidate: ev.candidate });
      };
      const offer = await pc.createOffer();
      await pc.setLocalDescription(offer);
      canalLiveRoom.send({ type: 'offer', to: sig.viewerId, from: uid, sdp: offer });
      document.getElementById('canalLiveViewers').textContent = (Object.keys(canalLivePeers).length + 1) + ' spectateurs';
    } else if (sig.type === 'answer' && sig.from && canalLivePeers[sig.from]) {
      await canalLivePeers[sig.from].setRemoteDescription(new RTCSessionDescription(sig.sdp));
    } else if (sig.type === 'ice' && sig.to === uid && sig.from && canalLivePeers[sig.from] && sig.candidate) {
      try { await canalLivePeers[sig.from].addIceCandidate(new RTCIceCandidate(sig.candidate)); } catch (_) {}
    }
  });
}

async function rejoindreLiveCanal(channelId) {
  arreterLiveWebRTCCanal();
  const uid = uidCompteActif();
  const iceServers = await obtenirIceServersLive();
  let pc = null;
  canalLiveRoom = window.ivoireDataSync.connectChannelLiveRoom(channelId, async sig => {
    if (sig.type === 'reaction' && sig.emoji) { afficherFlottantLive(sig.emoji); return; }
    if (sig.type === 'offer' && sig.to === uid && sig.sdp) {
      pc = new RTCPeerConnection({ iceServers });
      canalLivePeers[sig.from || 'host'] = pc;
      pc.ontrack = ev => {
        const vid = document.getElementById('canalLiveVideo');
        if (vid && ev.streams?.[0]) { vid.srcObject = ev.streams[0]; vid.muted = false; }
      };
      pc.onicecandidate = ev => {
        if (ev.candidate) canalLiveRoom.send({ type: 'ice', to: sig.from, from: uid, candidate: ev.candidate });
      };
      await pc.setRemoteDescription(new RTCSessionDescription(sig.sdp));
      const ans = await pc.createAnswer();
      await pc.setLocalDescription(ans);
      canalLiveRoom.send({ type: 'answer', to: sig.from, from: uid, sdp: ans });
    } else if (sig.type === 'ice' && sig.to === uid && pc && sig.candidate) {
      try { await pc.addIceCandidate(new RTCIceCandidate(sig.candidate)); } catch (_) {}
    }
  });
  setTimeout(() => { if (canalLiveRoom) canalLiveRoom.send({ type: 'viewer_join', viewerId: uid }); }, 400);
}

// ===== GESTION PROFIL : MES CANAUX & PUBLICITÉS SPONSORISÉES =====
async function chargerMesCanauxProfil(skipFetch = false) {
  const box = document.getElementById('listeMesCanauxProfil');
  const uid = uidCompteActif();
  if (!box) return;
  if (!skipFetch) await chargerCanauxPublicsEtVip();
  const tousMiens = (canauxListeCache || []).filter(c => c.ownerId === uid);
  const kpiTotal = document.getElementById('canauxKpiTotal');
  const kpiAbonnes = document.getElementById('canauxKpiAbonnes');
  const kpiPublics = document.getElementById('canauxKpiPublics');
  const kpiVip = document.getElementById('canauxKpiVip');
  if (kpiTotal) kpiTotal.textContent = String(tousMiens.length);
  if (kpiAbonnes) kpiAbonnes.textContent = String(tousMiens.reduce((s, c) => s + (Number(c.membersCount) || 1), 0));
  if (kpiPublics) kpiPublics.textContent = String(tousMiens.filter(c => c.accessType !== 'vip').length);
  if (kpiVip) kpiVip.textContent = String(tousMiens.filter(c => c.accessType === 'vip').length);

  const miens = tousMiens.filter(c => {
    if (filtreMesCanauxDashMode === 'public') return c.accessType !== 'vip';
    if (filtreMesCanauxDashMode === 'vip') return c.accessType === 'vip';
    return true;
  });
  if (!miens.length) {
    box.innerHTML = `<p class="reglage-sous-texte">${tousMiens.length ? 'Aucun canal dans cette catégorie.' : 'Tu n’as pas encore créé de canal. Clique sur « Créer un canal » ci-dessus.'}</p>`;
    return;
  }
  box.innerHTML = miens.map(c => {
    const _devC = c.vipCurrency || (function(){ try { return localStorage.getItem('djelibox_canal_currency:' + c.id) || ''; } catch(_) { return ''; } })() || 'XOF';
    const _linkC = 'https://ismoss990-web.github.io/IvoireChat/?canal=' + encodeURIComponent(c.id);
    return `<article class="carte-commande-pro">
    <div class="cmd-entete">
      <div><b>${echapperHTML(c.title)}</b><small>${c.accessType === 'vip' ? 'VIP Privé' : 'Public Gratuit'} • ${c.membersCount || 1} abonné(s) • ${echapperHTML(_devC)}</small></div>
      ${badgeCanalHTML(c.accessType)}
    </div>
    <div class="cmd-actions" style="flex-wrap:wrap;gap:6px;">
      <button type="button" class="btn-cmd-repondre" onclick="ouvrirDashboardCanalDjeli('${echapperHTML(c.id)}')">Tableau de bord</button>
      <button type="button" class="btn-mini-action" onclick="ouvrirDetailCanal('${echapperHTML(c.id)}')">Ouvrir</button>
      <button type="button" class="btn-mini-action" onclick="canalActifData=(canauxListeCache||[]).find(x=>String(x.id)==='${echapperHTML(c.id)}');ouvrirGestionCanalActif()">Gérer accès</button>
      <button type="button" class="btn-mini-action" onclick="ouvrirCreationCanal((canauxListeCache||[]).find(x=>String(x.id)==='${echapperHTML(c.id)}'))">Paramètres</button>
      <button type="button" class="btn-mini-action" onclick="navigator.clipboard?.writeText('${_linkC}').then(()=>{if(typeof afficherToastDjeli==='function')afficherToastDjeli('Lien du canal copié !');}).catch(()=>prompt('Lien du canal :','${_linkC}'))">Copier lien</button>
    </div>
  </article>`;
  }).join('');
}
window.chargerMesCanauxProfil = chargerMesCanauxProfil;

function actualiserBadgeWalletProfil() {
  const b = document.getElementById('badgeProfilWalletCoins');
  if (b) b.textContent = fcfaEnPiecesSolde(monPortefeuilleCache?.coins_balance || 0).toLocaleString('fr-FR') + ' Djélis';
}

var piecesPersoSelectionnees = 0;
function selectionnerPackPieces(amount) {
  piecesPersoSelectionnees = 0;
  packPiecesSelectionne = Number(amount) || 500;
  const inp = document.getElementById('walletCustomPieces');
  if (inp) inp.value = '';
  const eq = document.getElementById('walletCustomEquiv');
  if (eq) eq.textContent = `${formaterPrixDjeliUnitaire()}`;
  document.querySelectorAll('#walletPacksRow .wallet-pack-btn').forEach(btn => {
    btn.classList.toggle('actif', Number(btn.dataset.amount) === packPiecesSelectionne);
  });
  const btn = document.getElementById('btnRechargerWallet');
  if (btn) btn.textContent = `Recharger ${calculerPiecesPackRecharge(packPiecesSelectionne).toLocaleString('fr-FR')} Djélis (${formaterMontantCompte(packPiecesSelectionne)})`;
}
function saisirPiecesPersonnalisees(val) {
  const raw = Math.floor(Number(val) || 0);
  const eq = document.getElementById('walletCustomEquiv');
  const btn = document.getElementById('btnRechargerWallet');
  if (!val || raw <= 0) {
    piecesPersoSelectionnees = 0;
    selectionnerPackPieces(packPiecesSelectionne || 500);
    return;
  }
  document.querySelectorAll('#walletPacksRow .wallet-pack-btn').forEach(b => b.classList.remove('actif'));
  piecesPersoSelectionnees = raw;
  const fcfa = raw * 5;
  if (raw < 100) {
    if (eq) eq.textContent = `Minimum 100 Djélis (${formaterMontantCompte(500)}) · ${formaterMontantCompte(fcfa)}`;
    if (btn) btn.textContent = `Minimum 100 Djélis (${formaterMontantCompte(500)})`;
    return;
  }
  if (eq) eq.textContent = `${raw.toLocaleString('fr-FR')} Djélis = ${formaterMontantCompte(fcfa)}`;
  if (btn) btn.textContent = `Recharger ${raw.toLocaleString('fr-FR')} Djélis (${formaterMontantCompte(fcfa)})`;
}
window.selectionnerPackPieces = selectionnerPackPieces;
window.saisirPiecesPersonnalisees = saisirPiecesPersonnalisees;

async function chargerPortefeuilleProfil() {
  const uid = uidCompteActif();
  if (!uid || !window.ivoireDataSync?.getMyWallet) return;
  try {
    monPortefeuilleCache = await window.ivoireDataSync.getMyWallet(uid);
    const cd = document.getElementById('walletCoinsDisplay');
    const ed = document.getElementById('walletEarningsDisplay');
    const sed = document.getElementById('walletShopEarningsDisplay');
    const soldeFcfa = Number(monPortefeuilleCache.coins_balance || 0);
    const soldePieces = fcfaEnPiecesSolde(soldeFcfa);
    if (cd) cd.textContent = soldePieces.toLocaleString('fr-FR') + ' Djélis';
    const ce = document.getElementById('walletCoinsEquiv');
    if (ce) ce.textContent = `≈ ${formaterMontantCompte(soldeFcfa, { nbsp: true })} · ${formaterPrixDjeliUnitaire()}`;
    if (ed) ed.textContent = formaterMontantCompte(monPortefeuilleCache.earnings_fcfa || 0, { court: true });
    if (sed) sed.textContent = formaterMontantCompte(monPortefeuilleCache.shop_earnings_fcfa || 0, { court: true });
    if (typeof majSourceRetraitWallet === 'function') majSourceRetraitWallet();
    rafraichirDevisePartout();
    const box = document.getElementById('listeWalletTransactions');
    if (box && window.ivoireDataSync.listMyWalletTransactions) {
      const allTxs = await window.ivoireDataSync.listMyWalletTransactions(uid, 50);
      const txs = (allTxs || []).filter(t => {
        const m = t.meta || {};
        if (m.channel_id) return false;
        if (t.tx_type === 'shop_sale' && String(t.provider || '').toLowerCase() === 'escrow_pin') return false;
        return true;
      });
      if (!txs.length) {
        box.innerHTML = '<p class="reglage-sous-texte">Aucune transaction pour le moment.</p>';
      } else {
        const labels = { recharge: 'Recharge Djélis', gift_sent: 'Cadeau envoyé', gift_received: 'Gain Cadeau (70 %)', vip_pass: 'Accès VIP', vip_earning: 'Gain VIP (70 %)', shop_sale: 'Vente Boutique (94 %)', ad_payment: 'Publicité', payout: 'Retrait' };
        const statusInfo = (st) => {
          const s = String(st || '').toLowerCase();
          if (s === 'completed' || s === 'approved' || s === 'paid') return ['Réussi', '#15803d', 'rgba(34,197,94,.16)'];
          if (s === 'pending') return ['En attente', '#b45309', 'rgba(245,158,11,.18)'];
          if (s === 'failed' || s === 'declined' || s === 'refused') return ['Échoué', '#b91c1c', 'rgba(239,68,68,.16)'];
          if (s === 'cancelled' || s === 'canceled') return ['Annulé', '#475569', 'rgba(148,163,184,.22)'];
          if (s === 'expired') return ['Expiré', '#475569', 'rgba(148,163,184,.22)'];
          return [s || '—', '#475569', 'rgba(148,163,184,.2)'];
        };
        box.innerHTML = txs.map(t => {
          const [stLabel, stColor, stBg] = statusInfo(t.status);
          const meta = t.meta || {};
          const prov = t.provider ? String(t.provider).toLowerCase() : '';
          const provLabel = prov === 'fedapay' ? 'FedaPay' : (prov === 'cinetpay' ? 'Paiement en ligne' : '');
          const usedMethod = meta.gateway_method && meta.gateway_method !== 'checkout' ? String(meta.gateway_method) : '';
          const extId = meta.gateway_transaction_id ? String(meta.gateway_transaction_id) : '';
          const refText = t.reference ? String(t.reference) : '';
          const details = [provLabel, usedMethod, refText ? ('Réf : ' + refText) : '', (extId && extId !== refText) ? ('ID : ' + extId) : ''].filter(Boolean).join(' · ');
          return `<article class="carte-commande-pro"><div class="cmd-entete"><div><b>${(t.tx_type === 'shop_sale' && prov !== 'escrow_pin') ? 'Achat Boutique' : (labels[t.tx_type] || t.tx_type)}</b><small>${new Date(t.created_at).toLocaleString('fr-FR')}</small>${details ? `<small style="display:block;opacity:.75;font-size:11px;margin-top:2px;word-break:break-all">${details}</small>` : ''}</div><div style="display:flex;flex-direction:column;align-items:flex-end;gap:4px"><span class="cmd-badge st-confirmed">${formaterMontantCompte(t.net_fcfa || t.amount_fcfa || 0, { court: true })}</span><span style="padding:2px 8px;border-radius:999px;font-size:10px;font-weight:700;background:${stBg};color:${stColor}">${stLabel}</span></div></div></article>`;
        }).join('');
      }
    }
  } catch (_) {}
}
window.chargerPortefeuilleProfil = chargerPortefeuilleProfil;

const DJELI_PENDING_PAYMENT_KEY = 'djelibox-pending-gateway';

async function lancerRechargePieces() {
  const uid = uidCompteActif();
  const method = document.getElementById('walletRechargeMethod')?.value || 'checkout';
  const country = document.getElementById('walletRechargeCountry')?.value || 'CI';
  const phone = String(document.getElementById('walletRechargePhone')?.value || '').trim();
  const etat = document.getElementById('etatWalletRecharge');
  const btn = document.getElementById('btnRechargerWallet');
  if (!uid) return;
  const estPerso = piecesPersoSelectionnees > 0;
  if (estPerso && piecesPersoSelectionnees < 100) {
    if (etat) etat.textContent = 'Le montant personnalisé minimum est de 100 Djélis (500 FCFA).';
    return;
  }
  const montantFcfa = estPerso ? piecesPersoSelectionnees * 5 : packPiecesSelectionne;
  const cfg = window.IVOIRECHAT_CONFIG || {};
  const baseUrl = String(cfg.SUPABASE_URL || '').replace(/\/+$/, '');
  const anonKey = String(cfg.SUPABASE_ANON_KEY || '');
  if (!baseUrl || !anonKey || !window.ivoireSupabase?.getAccessToken) {
    if (etat) etat.textContent = 'Configuration Supabase manquante.';
    return;
  }
  const accessToken = await window.ivoireSupabase.getAccessToken();
  if (!accessToken) { if (etat) etat.textContent = 'Reconnecte-toi à ton compte avant de recharger.'; return; }
  if (btn) btn.disabled = true;
  if (etat) etat.textContent = 'Vérification du prestataire compatible et ouverture du paiement Sandbox…';
  try {
    const returnUrl = window.location.origin + window.location.pathname;
    const email = String(localStorage.getItem('ivoirechat-email') || '').trim() || 'client@djelibox.app';
    const nom = String(localStorage.getItem('ivoirechat-nom') || '').trim() || 'Utilisateur DjeliBox';
    const resp = await fetch(`${baseUrl}/functions/v1/payment-gateway`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        apikey: anonKey,
        Authorization: `Bearer ${accessToken}`
      },
      body: JSON.stringify({
        action: 'init_payment',
        user_id: uid,
        amount_fcfa: montantFcfa,
        purpose: 'recharge',
        provider: document.getElementById('walletRechargeProvider')?.value || 'fedapay',
        method,
        country,
        phone,
        email,
        name: nom,
        return_url: returnUrl,
        meta: { is_custom: estPerso }
      })
    });
    const data = await resp.json().catch(() => ({}));
    if (data?.ok && data?.payment_url) {
      try {
        localStorage.setItem(DJELI_PENDING_PAYMENT_KEY, JSON.stringify({
          transaction_id: data.transaction_id,
          reference: data.reference,
          provider: data.provider || 'fedapay',
          country,
          amount_fcfa: montantFcfa,
          method,
          is_custom: estPerso,
          uid,
          mode: data.mode || 'sandbox',
          created_at: Date.now()
        }));
      } catch (_) {}
      window.location.href = data.payment_url;
      return;
    }
    if (etat) etat.textContent = 'Paiement indisponible : ' + (data?.error || 'réessaie dans un instant.');
  } catch (e) {
    if (etat) etat.textContent = 'Erreur de connexion au paiement : ' + (e?.message || 'vérifie ta connexion.');
  } finally {
    if (btn) btn.disabled = false;
  }
}
window.lancerRechargePieces = lancerRechargePieces;

async function verifierRetourPaiementFedaPay() {
  let pending = null;
  try {
    const raw = localStorage.getItem(DJELI_PENDING_PAYMENT_KEY);
    if (raw) pending = JSON.parse(raw);
  } catch (_) {}
  if (!pending || !pending.transaction_id) return;
  const uid = uidCompteActif();
  if (!uid || (pending.uid && pending.uid !== uid)) return;
  const cfg = window.IVOIRECHAT_CONFIG || {};
  const baseUrl = String(cfg.SUPABASE_URL || '').replace(/\/+$/, '');
  const anonKey = String(cfg.SUPABASE_ANON_KEY || '');
  if (!baseUrl || !anonKey || !window.ivoireSupabase?.getAccessToken) return;
  const accessToken = await window.ivoireSupabase.getAccessToken();
  if (!accessToken) return;

  const params = new URLSearchParams(window.location.search || '');
  const hasReturnHint = params.has('id') || params.has('status') || (Date.now() - Number(pending.created_at || 0) < 30 * 60 * 1000);
  if (!hasReturnHint) return;

  try {
    const resp = await fetch(`${baseUrl}/functions/v1/payment-gateway`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        apikey: anonKey,
        Authorization: `Bearer ${accessToken}`
      },
      body: JSON.stringify({
        action: 'verify_payment',
        transaction_id: pending.transaction_id,
        reference: pending.reference,
        provider: pending.provider || 'fedapay'
      })
    });
    const data = await resp.json().catch(() => ({}));
    const status = String(data?.status || '').toLowerCase();
    const etat = document.getElementById('etatWalletRecharge');

    if (data?.approved) {
      localStorage.removeItem(DJELI_PENDING_PAYMENT_KEY);
      if (params.has('id') || params.has('status')) {
        params.delete('id'); params.delete('status');
        const cleanUrl = window.location.pathname + (params.toString() ? '?' + params.toString() : '') + (window.location.hash || '');
        window.history.replaceState({}, '', cleanUrl);
      }
      let msg = 'Paiement Sandbox validé et recharge finalisée côté serveur.';
      if (data?.purpose === 'shop_order' || pending?.purpose === 'shop_order') {
        msg = 'Paiement de commande confirmé ! Fonds placés sous séquestre jusqu’à la remise du code PIN.';
        if (pending?.order_msg && pending?.shop_owner_id && pending?.buyer_id && typeof envoyerMessageBoutiqueDirect === 'function') {
          try {
            await envoyerMessageBoutiqueDirect({
              shopOwnerId: pending.shop_owner_id,
              shopId: pending.shop_id || pending.shop_owner_id,
              shopName: pending.shop_name || 'Boutique',
              buyerId: pending.buyer_id,
              buyerName: pending.buyer_name || 'Client',
              senderRole: 'buyer',
              text: pending.order_msg,
              isOrder: true
            });
          } catch (_) {}
        }
        try { await chargerPortefeuilleProfil(); } catch (_) {}
      } else {
        try {
          const result = data.result || {};
          const credFcfa = Number(result.credited_fcfa || 0);
          const credDjeli = Number(result.credited_djeli || 0);
          const pieces = credDjeli > 0 ? credDjeli : (credFcfa > 0 ? fcfaEnPiecesSolde(credFcfa) : 0);
          if (pieces > 0) {
            msg = `Paiement validé ! +${pieces.toLocaleString('fr-FR')} Djélis créditées.`;
          }
          await chargerPortefeuilleProfil();
        } catch (_) {
          msg = 'Paiement validé. Actualise ton portefeuille pour afficher le nouveau solde.';
        }
      }
      if (etat) etat.textContent = msg;
      if (typeof afficherToastDjeli === 'function') afficherToastDjeli(msg);
    } else if (status === 'canceled' || status === 'declined' || status === 'failed') {
      localStorage.removeItem(DJELI_PENDING_PAYMENT_KEY);
      if (params.has('id') || params.has('status')) {
        params.delete('id'); params.delete('status');
        const cleanUrl = window.location.pathname + (params.toString() ? '?' + params.toString() : '') + (window.location.hash || '');
        window.history.replaceState({}, '', cleanUrl);
      }
      const msg = 'Paiement Sandbox annulé ou refusé.';
      if (etat) etat.textContent = msg;
      if (typeof afficherToastDjeli === 'function') afficherToastDjeli(msg);
    }
  } catch (_) {}
}
window.verifierRetourPaiementFedaPay = verifierRetourPaiementFedaPay;
setTimeout(() => { verifierRetourPaiementFedaPay().catch(() => {}); }, 2200);

function majSourceRetraitWallet() {
  const src = String(document.getElementById('walletWithdrawSource')?.value || 'creator').toLowerCase() === 'shop' ? 'shop' : 'creator';
  const el = document.getElementById('walletWithdrawSourceDispo');
  if (!el) return;
  const dispo = src === 'shop'
    ? Number(monPortefeuilleCache?.shop_earnings_fcfa || 0)
    : Number(monPortefeuilleCache?.earnings_fcfa || 0);
  el.textContent = `Disponible (${src === 'shop' ? 'Boutique 94 %' : 'Créateur 70 %'}) : ${formaterMontantCompte(dispo, { court: true })}`;
}
window.majSourceRetraitWallet = majSourceRetraitWallet;

async function demanderRetraitCreateur() {
  if (!demanderVerrouPaysSiNecessaire('retirer mes gains', () => demanderRetraitCreateur())) return;
  const uid = uidCompteActif();
  const source = String(document.getElementById('walletWithdrawSource')?.value || 'creator').toLowerCase() === 'shop' ? 'shop' : 'creator';
  const rawAmount = Number(document.getElementById('walletWithdrawAmount')?.value || 0);
  const _wDev = getDeviseAffichage();
  const amount = _wDev === 'USD' ? Math.round(rawAmount * getTauxUsd()) : (_wDev === 'GNF' ? Math.round(rawAmount * ((typeof DJELI_RATES_TO_XOF !== 'undefined' && DJELI_RATES_TO_XOF.GNF) ? DJELI_RATES_TO_XOF.GNF : 0.0684)) : Math.round(rawAmount));
  const method = document.getElementById('walletWithdrawMethod')?.value || 'wave';
  const etat = document.getElementById('etatWalletWithdraw');
  const btn = document.getElementById('btnDemanderRetrait');
  if (!uid || !window.ivoireDataSync?.requestCreatorPayout) return;
  const minRetrait = getMinRetraitFcfa(method);
  if (amount < minRetrait) { if (etat) etat.textContent = `Montant minimum pour ce moyen : ${formaterMontantCompte(minRetrait)}.`; return; }
  const dispo = source === 'shop'
    ? Number(monPortefeuilleCache?.shop_earnings_fcfa || 0)
    : Number(monPortefeuilleCache?.earnings_fcfa || 0);
  if (amount > dispo) {
    if (etat) etat.textContent = `Solde ${source === 'shop' ? 'boutique' : 'créateur'} insuffisant (${formaterMontantCompte(dispo, { court: true })} disponible).`;
    return;
  }
  let phone = '';
  if (method === 'bank_transfer') {
    const bank = String(document.getElementById('walletWithdrawBankName')?.value || '').trim();
    const holder = String(document.getElementById('walletWithdrawBankHolder')?.value || '').trim();
    const iban = String(document.getElementById('walletWithdrawBankIban')?.value || '').trim();
    const swift = String(document.getElementById('walletWithdrawBankSwift')?.value || '').trim();
    if (!bank || !holder || !iban) {
      if (etat) etat.textContent = 'Complète le nom de la banque, le titulaire et l’IBAN / RIB.';
      return;
    }
    phone = `${bank} · ${holder} · ${iban}${swift ? ' · SWIFT: ' + swift : ''}`;
  } else if (method === 'card') {
    const holder = String(document.getElementById('walletWithdrawCardHolder')?.value || '').trim();
    const info = String(document.getElementById('walletWithdrawCardInfo')?.value || '').trim();
    const bank = String(document.getElementById('walletWithdrawCardBank')?.value || '').trim();
    if (!holder || !info) {
      if (etat) etat.textContent = 'Complète le nom du titulaire et les infos de la carte.';
      return;
    }
    phone = `${holder} · ${info}${bank ? ' · ' + bank : ''}`;
  } else {
    const num = String(document.getElementById('walletWithdrawPhone')?.value || '').trim();
    const holder = String(document.getElementById('walletWithdrawMobileName')?.value || '').trim();
    if (!num) {
      if (etat) etat.textContent = 'Entre ton numéro Mobile Money.';
      return;
    }
    phone = holder ? `${num} (${holder})` : num;
  }
  if (btn) btn.disabled = true;
  try {
    await window.ivoireDataSync.requestCreatorPayout(uid, monNom || 'Créateur', amount, method, phone, source);
    if (etat) etat.textContent = 'Demande de retrait envoyée ! Elle sera validée depuis l’espace propriétaire.';
    document.getElementById('walletWithdrawAmount').value = '';
    await chargerPortefeuilleProfil();
  } catch (e) {
    if (etat) etat.textContent = 'Erreur : ' + (e?.message || 'retrait impossible');
  } finally {
    if (btn) btn.disabled = false;
  }
}
window.demanderRetraitCreateur = demanderRetraitCreateur;

function extraireClefBoutiquePub(ad) {
  if (!ad) return '';
  if (ad.shopOwnerId) return String(ad.shopOwnerId).trim();
  const urlStr = String(ad.targetUrl || '').trim();
  if (urlStr) {
    try {
      const parsed = new URL(urlStr, window.location.origin);
      const bq = parsed.searchParams.get('boutique');
      if (bq) return String(bq).trim();
    } catch (_) {}
  }
  return String(ad.ownerId || '').trim();
}
function trouverBoutiquePourPub(ad) {
  const clef = extraireClefBoutiquePub(ad);
  if (!clef) return null;
  return (boutiquesProCache || []).find(b => b.proShopId === clef || b.uid === clef || b.uidLocal === clef)
    || (utilisateurs || []).find(u => u.isPro && (u.proShopId === clef || u.uid === clef || u.uidLocal === clef))
    || null;
}

async function executerDestinationPub(ad) {
  if (!ad) return;
  if (ad.shopOwnerId) {
    const ok = await ouvrirBoutiquePro(ad.shopOwnerId);
    if (ok !== false) return;
  }
  const urlStr = String(ad.targetUrl || '').trim();
  if (urlStr) {
    try {
      const parsed = new URL(urlStr, window.location.origin);
      const bq = parsed.searchParams.get('boutique');
      if (bq) {
        const okBq = await ouvrirBoutiquePro(bq);
        if (okBq !== false) return;
      }
      const cn = parsed.searchParams.get('canal');
      if (cn && typeof ouvrirDetailCanal === 'function') {
        if (typeof basculerOngletChats === 'function') basculerOngletChats('vip');
        ouvrirDetailCanal(cn);
        return;
      }
    } catch (_) {}
    if (/^https?:\/\//i.test(urlStr)) {
      window.open(urlStr, '_blank', 'noopener,noreferrer');
      return;
    }
  }
  if (ad.ownerId) {
    const okOwn = await ouvrirBoutiquePro(ad.ownerId);
    if (okOwn !== false) return;
  }
  afficherToastDjeli((ad.title || 'Offre sponsorisée') + (ad.subtitle ? '\n' + ad.subtitle : ''));
}

function partagerPubDepuisStory(adId) {
  const ad = (storiesAdsCache || []).find(a => String(a.id) === String(adId)) || (pubsSponsoriseesCache || []).find(a => String(a.id) === String(adId));
  if (!ad) return;
  const matchedShop = ad.shopOwnerId
    ? (boutiquesProCache || []).find(b => b.uid === ad.shopOwnerId || b.uidLocal === ad.shopOwnerId)
    : null;
  const shopRef = matchedShop?.proShopId || ad.shopOwnerId;
  const lien = ad.targetUrl
    ? ad.targetUrl
    : (shopRef ? `https://ismoss990-web.github.io/IvoireChat/?boutique=${encodeURIComponent(shopRef)}` : 'https://ismoss990-web.github.io/IvoireChat/');
  const txt = `${ad.title || 'Offre DjeliBox'}${ad.subtitle ? ' — ' + ad.subtitle : ''} : ${lien}`;
  if (navigator.share) navigator.share({ title: ad.title || 'DjeliBox', text: txt, url: lien }).catch(() => {});
  else if (navigator.clipboard?.writeText) navigator.clipboard.writeText(txt).then(() => afficherToastDjeli('Lien de l’offre copié !')).catch(() => {});
}
window.partagerPubDepuisStory = partagerPubDepuisStory;

function trouverPubParIdPartout(adId) {
  const id = String(adId || '');
  let ad = (storiesAdsCache || []).find(a => String(a.id) === id)
    || (pubsSponsoriseesCache || []).find(a => String(a.id) === id);
  if (!ad) {
    try {
      const loc = JSON.parse(localStorage.getItem('ivoirechat-stories-ads-cache') || '[]');
      if (Array.isArray(loc)) ad = loc.find(a => String(a.id) === id);
    } catch (_) {}
  }
  return ad || null;
}

function ouvrirPubDepuisStory(adId) {
  const ad = trouverPubParIdPartout(adId);
  if (!ad) return;
  if (window.ivoireDataSync?.trackAdClick) window.ivoireDataSync.trackAdClick(ad.id);
  fermerStoryViewer();
  executerDestinationPub(ad);
}
window.ouvrirPubDepuisStory = ouvrirPubDepuisStory;

function ouvrirActionPubSponsorisee(adId) {
  const ad = trouverPubParIdPartout(adId);
  if (!ad) return;
  if (window.ivoireDataSync?.trackAdClick) window.ivoireDataSync.trackAdClick(ad.id);
  executerDestinationPub(ad);
}
window.ouvrirActionPubSponsorisee = ouvrirActionPubSponsorisee;


// Auto-disparition (4 s) de tous les messages de statut / succès / erreur (.etat-formulaire)
(function(){
  const timers = new WeakMap();
  const planClear = (el) => {
    if (!el || !el.classList || !el.classList.contains('etat-formulaire')) return;
    const txt = (el.textContent || '').trim();
    if (!txt) return;
    clearTimeout(timers.get(el));
    el.classList.remove('etat-fade-out');
    const t = setTimeout(() => {
      el.classList.add('etat-fade-out');
      setTimeout(() => {
        if ((el.textContent || '').trim() === txt) {
          el.textContent = '';
          el.classList.remove('etat-fade-out');
        }
      }, 320);
    }, 4000);
    timers.set(el, t);
  };
  const initObserver = () => {
    const obs = new MutationObserver((mutations) => {
      for (const m of mutations) {
        const target = m.target.nodeType === 3 ? m.target.parentElement : m.target;
        const etat = target?.closest?.('.etat-formulaire');
        if (etat) planClear(etat);
      }
    });
    obs.observe(document.body, { childList: true, characterData: true, subtree: true });
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', initObserver);
  else initObserver();
})();

// Rafraîchissement instantané des messages et compteurs non lus au retour d'arrière-plan
(function(){
  let lastRefreshMs = 0;
  async function rafraichirChatsEtDiscussionActive() {
    const now = Date.now();
    if (now - lastRefreshMs < 1200) return;
    lastRefreshMs = now;
    const sync = window.ivoireDataSync;
    const uid = typeof uidCompteActif === 'function' ? uidCompteActif() : '';
    if (!sync || !uid) return;
    const withTimeout = (p, ms = 6000) => Promise.race([p, new Promise((_, rej) => setTimeout(() => rej(new Error('timeout')), ms))]);
    try {
      const openChat = document.getElementById('page-discussion')?.classList.contains('actif') ? mesChats[discussionActive] : null;
      const openId = openChat?.id || '';
      if (typeof sync.getUnreadCounts === 'function' && mesChats.length) {
        const ids = mesChats.map(x => x?.id).filter(Boolean);
        if (ids.length) {
          const counts = await sync.getUnreadCounts(uid, ids);
          let changed = false;
          mesChats.forEach(c => {
            if (!c?.id) return;
            const nextVal = c.id === openId ? 0 : (counts[c.id] || 0);
            if (Number(c.nonLus || 0) !== nextVal) {
              c.nonLus = nextVal;
              changed = true;
            }
          });
          if (changed && typeof afficherChats === 'function') afficherChats();
        }
      }
      if (openChat?.id && !openChat.bloque && typeof sync.loadMessages === 'function' && typeof mapperMessagesCloud === 'function') {
        const docs = await withTimeout(sync.loadMessages(openChat.id), 6000);
        if (Array.isArray(docs) && docs.length >= (openChat.messages?.length || 0)) {
          openChat.messages = window.mapperMessagesCloud(openChat, docs);
          openChat._loadingMessages = false;
          openChat._messagesLoaded = true;
          if (typeof afficherMessages === 'function') afficherMessages();
          const unread = docs.filter(d => d.author_id !== uid && !(Array.isArray(d.read_by) && d.read_by.includes(uid))).map(d => d.id);
          if (unread.length && typeof sync.markMessagesRead === 'function') {
            sync.markMessagesRead(openChat.id, unread, uid).catch(() => {});
          }
        }
      }
    } catch (_) {}
  }
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') rafraichirChatsEtDiscussionActive();
  });
  window.addEventListener('focus', () => rafraichirChatsEtDiscussionActive());
})();


// Synchronisation temps réel permanente (toutes les 2 s, anti-blocage réseau 4G)
(function(){
  let busySince = 0;
  const withTimeout = (p, ms = 6000) => Promise.race([
    p,
    new Promise((_, rej) => setTimeout(() => rej(new Error('timeout')), ms))
  ]);
  let _globalRtUid = '';
  let _globalRtUnsub = null;
  const ensureGlobalRealtime = (sync, uid) => {
    if (!sync || !uid || typeof sync.subscribeGlobalRealtime !== 'function') return;
    if (_globalRtUid === uid && _globalRtUnsub) return;
    if (_globalRtUnsub) { try { _globalRtUnsub(); } catch (_) {} _globalRtUnsub = null; }
    _globalRtUid = uid;
    _globalRtUnsub = sync.subscribeGlobalRealtime(uid, (kind) => {
      if (kind === 'channel' && typeof rafraichirApercusCanaux === 'function') {
        rafraichirApercusCanaux(true).catch(() => {});
      }
      runSyncTick(true);
    });
  };
  const runSyncTick = async (force = false) => {
    if (document.visibilityState !== 'visible') return;
    const sync = window.ivoireDataSync;
    const uid = typeof uidCompteActif === 'function' ? uidCompteActif() : '';
    if (!sync || !uid) return;
    ensureGlobalRealtime(sync, uid);
    if (!force && busySince && (Date.now() - busySince) < 5000) return;
    busySince = Date.now();
    try {
      const openChat = document.getElementById('page-discussion')?.classList.contains('actif') ? mesChats[discussionActive] : null;
      const openId = openChat?.id || '';

      const tOpenChat = (async () => {
        if (!(openChat?.id && !openChat.bloque && /^[0-9a-f-]{36}$/i.test(openChat.id) && typeof sync.loadMessages === 'function' && typeof window.mapperMessagesCloud === 'function')) return;
        const docs = await withTimeout(sync.loadMessages(openChat.id), 5000);
        if (!Array.isArray(docs)) return;
        const prevLast = openChat.messages?.[openChat.messages.length - 1]?.id || '';
        const newLast = docs[docs.length - 1]?.id || '';
        const prevReadSig = (openChat.messages || []).slice(-15).map(m => (m?.lu ? '1' : '0')).join('');
        const newMappedPreview = mapperMessagesCloud(openChat, docs);
        const newReadSig = (newMappedPreview || []).slice(-15).map(m => (m?.lu ? '1' : '0')).join('');
        if (docs.length !== (openChat.messages?.length || 0) || prevLast !== newLast || prevReadSig !== newReadSig) {
          const mb = document.getElementById('messagesBox');
          const nearBottom = !mb || (mb.scrollHeight - mb.scrollTop - mb.clientHeight < 140) || prevLast !== newLast;
          const prevTop = mb ? mb.scrollTop : 0;
          openChat.messages = newMappedPreview;
          openChat._loadingMessages = false;
          openChat._messagesLoaded = true;
          if (typeof afficherMessages === 'function') {
            afficherMessages();
            if (mb && !nearBottom) mb.scrollTop = prevTop;
          }
          const unread = docs.filter(d => d.author_id !== uid && !(Array.isArray(d.read_by) && d.read_by.includes(uid))).map(d => d.id);
          if (unread.length && typeof sync.markMessagesRead === 'function') {
            sync.markMessagesRead(openChat.id, unread, uid).catch(() => {});
          }
        }
      })();

      const tChats = (async () => {
        if (typeof sync.listMyChats !== 'function') return;
        const ids = mesChats.map(x => x?.id).filter(id => id && /^[0-9a-f-]{36}$/i.test(id));
        const [rowsRes, countsRes] = await Promise.allSettled([
          withTimeout(sync.listMyChats(uid), 5000),
          (typeof sync.getUnreadCounts === 'function' && ids.length) ? withTimeout(sync.getUnreadCounts(uid, ids), 15000) : Promise.resolve(null)
        ]);
        let listChanged = false;
        if (rowsRes.status === 'fulfilled' && Array.isArray(rowsRes.value)) {
          rowsRes.value.forEach(raw => {
            const c = mesChats.find(x => x && x.id === raw.id);
            if (!c) return;
            const lm = raw.lastMessage || '';
            const lmt = raw.lastMessageType || 'text';
            const up = Number(raw.updatedAtMillis) || 0;
            if ((lm && lm !== c.dernier) || (up > (Number(c.updatedAt) || 0))) {
              if (lm) c.dernier = lm;
              c.dernierType = lmt;
              if (up) {
                c.updatedAt = up;
                try {
                  const dt = new Date(up);
                  c.heure = String(dt.getHours()).padStart(2, '0') + ':' + String(dt.getMinutes()).padStart(2, '0');
                } catch (_) {}
              }
              listChanged = true;
            }
          });
        }
        if (countsRes.status === 'fulfilled' && countsRes.value) {
          const counts = countsRes.value;
          mesChats.forEach(c => {
            if (!c?.id) return;
            const nextVal = c.id === openId ? 0 : (counts[c.id] || 0);
            if (Number(c.nonLus || 0) !== nextVal) {
              c.nonLus = nextVal;
              listChanged = true;
            }
          });
        }
        if (listChanged && typeof afficherChats === 'function') afficherChats();
      })();

      const tOpenCanal = (async () => {
        const _canalModal = document.getElementById('popupCanalDetail');
        if (!(typeof canalActifData !== 'undefined' && canalActifData?.id && _canalModal && !_canalModal.classList.contains('cache') && typeof sync.listChannelPosts === 'function' && typeof renderPostsCanal === 'function')) return;
        const posts = await withTimeout(sync.listChannelPosts(canalActifData.id, 80), 5000);
        if (!Array.isArray(posts)) return;
        const prevArr = Array.isArray(canalPostsCache) ? canalPostsCache : [];
        const prevLastId = prevArr.length ? prevArr[prevArr.length - 1]?.id : '';
        const newLastId = posts.length ? posts[posts.length - 1]?.id : '';
        if (posts.length !== prevArr.length || prevLastId !== newLastId) {
          const _feed = document.getElementById('canalPostsListe');
          const _distBottom = _feed ? (_feed.scrollHeight - _feed.scrollTop - _feed.clientHeight) : 0;
          const _isScrolledUp = _feed && prevArr.length > 0 && _distBottom >= 160;
          const _prevTop = _feed ? _feed.scrollTop : 0;
          const _added = Math.max(0, posts.length - prevArr.length);
          canalPostsCache = posts;
          renderPostsCanal(document.getElementById('canalSearchInput')?.value || '');
          if (_isScrolledUp) {
            _feed.scrollTop = _prevTop;
            if (_added > 0 || (prevLastId && newLastId && prevLastId !== newLastId)) {
              canalNouveauxNonLusEnBas = (Number(canalNouveauxNonLusEnBas) || 0) + (_added > 0 ? _added : 1);
              document.getElementById('btnDescendreCanal')?.classList.remove('cache');
              const _bNv = document.getElementById('badgeNouveauxPostsCanal');
              if (_bNv) {
                _bNv.textContent = canalNouveauxNonLusEnBas > 99 ? '99+' : String(canalNouveauxNonLusEnBas);
                _bNv.classList.remove('cache');
              }
            }
          }
          if (!_isScrolledUp && typeof marquerCanalVu === 'function') marquerCanalVu(canalActifData.id);
        }
      })();

      const tShop = (async () => {
        if (!(typeof sync.listMyShopMessages === 'function' && typeof shopMessagesCache !== 'undefined')) return;
        const sMsgs = await withTimeout(sync.listMyShopMessages(uid), 5000);
        if (!Array.isArray(sMsgs)) return;
        const prevUnread = (shopMessagesCache || []).filter(m => (!m.readByShop && m.senderRole === 'buyer' && m.shopOwnerId === uid) || (!m.readByBuyer && m.senderRole === 'shop' && m.buyerId === uid)).length;
        const nextUnread = sMsgs.filter(m => (!m.readByShop && m.senderRole === 'buyer' && m.shopOwnerId === uid) || (!m.readByBuyer && m.senderRole === 'shop' && m.buyerId === uid)).length;
        if (sMsgs.length !== (shopMessagesCache || []).length || prevUnread !== nextUnread) {
          shopMessagesCache = sMsgs;
          if (typeof actualiserCompteurBoutiquePro === 'function') actualiserCompteurBoutiquePro();
          if (typeof actualiserBadgeMessagesBoutiquesClient === 'function') actualiserBadgeMessagesBoutiquesClient();
        }
      })();

      const tCanalPreviews = (typeof rafraichirApercusCanaux === 'function') ? rafraichirApercusCanaux(!!force) : Promise.resolve();

      await Promise.allSettled([tOpenChat, tChats, tOpenCanal, tShop, tCanalPreviews]);
      if (typeof actualiserTousLesBadges === 'function') actualiserTousLesBadges();
    } catch (_) {}
    finally { busySince = 0; }
  };
  setInterval(() => runSyncTick(false), 2500);
  setTimeout(() => runSyncTick(true), 500);
  window.addEventListener('online', () => setTimeout(runSyncTick, 300));
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') setTimeout(runSyncTick, 150);
  });
})();


// Bouton flottant ⌵ pour revenir aux derniers messages
function descendreBasMessages() {
  const mb = document.getElementById('messagesBox');
  if (!mb) return;
  const limite = mb.scrollTop + mb.clientHeight + 12;
  const suivants = Array.from(mb.querySelectorAll('.msg[data-ic-unread="1"]'))
    .filter(el => el.offsetTop > limite);
  if (suivants.length) suivants[0].scrollIntoView({ behavior: 'smooth', block: 'start' });
  else mb.scrollTo({ top: mb.scrollHeight, behavior: 'smooth' });
  setTimeout(() => {
    const bdg = document.getElementById('badgeDescendreMessages');
    const btn = document.getElementById('btnDescendreMessages');
    const viewBottom = mb.scrollTop + mb.clientHeight + 16;
    const restants = Array.from(mb.querySelectorAll('.msg[data-ic-unread="1"]')).filter(el => el.offsetTop > viewBottom).length;
    if (bdg) { bdg.textContent = String(restants); bdg.classList.toggle('cache', restants === 0); }
    if (btn) btn.classList.toggle('cache', mb.scrollHeight - mb.scrollTop - mb.clientHeight < 90);
  }, 350);
}
window.descendreBasMessages = descendreBasMessages;



// Actions directes depuis les notifications push (Décrocher / Raccrocher / Ouvrir discussion)
if ('serviceWorker' in navigator) {
  navigator.serviceWorker.addEventListener('message', (ev) => {
    const d = ev?.data || {};
    if (d.type === 'ivoirechat_call_reject' && d.callId && window.ivoireCalls?.hangUp) {
      window.ivoireCalls.hangUp().catch(() => {});
    } else if (d.type === 'ivoirechat_call_accept' && d.callId && window.ivoireCalls?.acceptCall) {
      window.ivoireCalls.acceptCall().catch(() => {});
    }
  });
}


// === COMPTEURS TEMPS REEL UNIFIES (Chats, Canaux VIP, Boutiques, Profil) ===
function cleCanauxVus() {
  return 'ivoirechat-canal-seen:' + String((typeof uidCompteActif === 'function' ? uidCompteActif() : '') || 'local');
}
function lireCanauxVus() {
  try { return JSON.parse(localStorage.getItem(cleCanauxVus()) || '{}') || {}; } catch (_) { return {}; }
}
function marquerCanalVu(channelId) {
  if (!channelId) return;
  try {
    const map = lireCanauxVus();
    map[String(channelId)] = Date.now();
    localStorage.setItem(cleCanauxVus(), JSON.stringify(map));
  } catch (_) {}
}
function compterCanauxNonLus() {
  const seen = lireCanauxVus();
  const uid = typeof uidCompteActif === 'function' ? uidCompteActif() : '';
  let total = 0;
  (typeof canauxListeCache !== 'undefined' && Array.isArray(canauxListeCache) ? canauxListeCache : []).forEach(ch => {
    if (!ch || !ch.id) return;
    const seenMs = Number(seen[String(ch.id)] || 0);
    const ap = typeof canauxApercusMap !== 'undefined' ? canauxApercusMap[String(ch.id)] : null;
    if (ap && Array.isArray(ap.times)) {
      total += ap.times.filter(t => t > seenMs).length;
    } else if (ch.ownerId !== uid) {
      const upMs = ch.updatedAt ? new Date(ch.updatedAt).getTime() : (Number(ch.updatedAtMillis) || 0);
      if (upMs > seenMs) total += 1;
    }
  });
  return total;
}
function actualiserTousLesBadges() {
  try {
    const setBadge = (id, val) => {
      const el = document.getElementById(id);
      if (!el) return;
      const n = Math.max(0, Number(val) || 0);
      el.textContent = n > 99 ? '99+' : String(n);
      el.classList.toggle('cache', n <= 0);
    };
    const chatsUnread = (typeof mesChats !== 'undefined' && Array.isArray(mesChats) ? mesChats : [])
      .filter(c => c && !c.archive && !(typeof estDiscussionBoutique === 'function' && estDiscussionBoutique(c)))
      .reduce((acc, c) => acc + (Number(c.nonLus) || 0), 0);
    setBadge('badgeTabChats', chatsUnread);

    const shopClientUnread = (typeof listerFilsBoutiqueClient === 'function' ? listerFilsBoutiqueClient() : [])
      .reduce((acc, f) => acc + (Number(f.unread) || 0), 0);
    const shopVendorUnread = (typeof listerFilsBoutiqueVendeur === 'function' ? listerFilsBoutiqueVendeur() : [])
      .reduce((acc, f) => acc + (Number(f.unread) || 0), 0);
    const shopPendingOrders = (typeof commandesRecuesCache !== 'undefined' && Array.isArray(commandesRecuesCache) ? commandesRecuesCache : [])
      .filter(o => o && o.status === 'pending').length;
    setBadge('badgeTabBoutiques', shopClientUnread);
    setBadge('badgeMessagesBoutiquesClient', shopClientUnread);
    setBadge('badgeProfilBoutiqueTotal', shopVendorUnread + shopPendingOrders);

    const vipUnread = compterCanauxNonLus();
    setBadge('badgeTabVip', vipUnread);
  } catch (_) {}
}
window.actualiserTousLesBadges = actualiserTousLesBadges;


var canauxApercusMap = (function(){ try { return JSON.parse(localStorage.getItem('ivoirechat-canal-previews') || '{}') || {}; } catch (_) { return {}; } })();
var _lastCanalPreviewFetch = 0;
var _lastCanalListBootstrap = 0;
async function rafraichirApercusCanaux(force = false) {
  const now = Date.now();
  if (!force && (now - _lastCanalPreviewFetch < 2500)) return;
  const sync = window.ivoireDataSync;
  const uid = typeof uidCompteActif === 'function' ? uidCompteActif() : '';
  if (!sync || !uid || typeof sync.listChannelPosts !== 'function') return;
  let list = (typeof canauxListeCache !== 'undefined' && Array.isArray(canauxListeCache) ? canauxListeCache : []).slice(0, 12);
  if (!list.length && typeof chargerCanauxPublicsEtVip === 'function' && (force || now - _lastCanalListBootstrap > 15000)) {
    _lastCanalListBootstrap = now;
    try { await chargerCanauxPublicsEtVip(); } catch (_) {}
    list = (typeof canauxListeCache !== 'undefined' && Array.isArray(canauxListeCache) ? canauxListeCache : []).slice(0, 12);
  }
  if (!list.length) return;
  _lastCanalPreviewFetch = now;
  const seen = typeof lireCanauxVus === 'function' ? lireCanauxVus() : {};
  let changed = false;
  await Promise.allSettled(list.map(async (ch) => {
    if (!ch?.id) return;
    try {
      const posts = await sync.listChannelPosts(ch.id, 20);
      if (!Array.isArray(posts) || !posts.length) return;
      const last = posts[posts.length - 1];
      const cleanTxt = (typeof extraireCtaEtTexteCanal === 'function' ? extraireCtaEtTexteCanal(last.text || '').text : String(last.text || '')).trim();
      const preview = cleanTxt
        ? cleanTxt.slice(0, 64)
        : (last.postType === 'gift' ? ('🎁 ' + (last.giftType || 'Cadeau envoyé')) : (last.mediaType === 'album' ? '📷 Album photo' : (String(last.mediaType || '').startsWith('audio') ? '🎙️ Note vocale' : (String(last.mediaType || '').startsWith('video') ? '🎬 Vidéo' : (last.mediaUrl ? '📷 Photo' : 'Nouvelle publication')))));
      const times = posts
        .filter(p => p.authorId !== uid)
        .map(p => p.createdAt ? new Date(p.createdAt).getTime() : 0)
        .filter(t => t > 0);
      const prev = canauxApercusMap[String(ch.id)];
      const prevCount = prev ? prev.times.filter(t => t > Number(seen[String(ch.id)] || 0)).length : -1;
      const nextCount = times.filter(t => t > Number(seen[String(ch.id)] || 0)).length;
      if (!prev || prev.preview !== preview || prevCount !== nextCount) {
        canauxApercusMap[String(ch.id)] = { preview, times };
        changed = true;
      }
    } catch (_) {}
  }));
  if (changed) {
    try { localStorage.setItem('ivoirechat-canal-previews', JSON.stringify(canauxApercusMap)); } catch (_) {}
  }
  const vueVip = document.getElementById('vueCanauxVipApercu');
  if (vueVip && !vueVip.classList.contains('cache') && typeof afficherListeCanaux === 'function') {
    afficherListeCanaux(document.getElementById('rechChats')?.value || document.getElementById('rechCanaux')?.value || '');
  }
  if (typeof actualiserTousLesBadges === 'function') actualiserTousLesBadges();
}
window.rafraichirApercusCanaux = rafraichirApercusCanaux;


/* ===== 5 NOUVELLES FONCTIONNALITÉS PRO (?v=20261218c) ===== */

// 1. Tag produit en 1 clic dans le composeur média des Canaux VIP
async function chargerSelectProduitsComposerCanal() {
  const sel = document.getElementById('composerMediaProduitSelect');
  if (!sel) return;
  sel.innerHTML = '<option value="">Aucun article associé</option>';
  const uid = typeof uidCompteActif === 'function' ? uidCompteActif() : '';
  if (!uid) return;
  let prods = (typeof mesProduitsProCache !== 'undefined' && Array.isArray(mesProduitsProCache)) ? mesProduitsProCache : [];
  if (!prods.length && window.ivoireDataSync?.listShopProducts) {
    try {
      prods = await window.ivoireDataSync.listShopProducts(uid);
      if (typeof mesProduitsProCache !== 'undefined') mesProduitsProCache = prods;
    } catch (_) {}
  }
  const visibles = (prods || []).filter(p => p && p.isHidden !== true).slice(0, 30);
  if (!visibles.length) return;
  visibles.forEach(p => {
    const px = (typeof prixEffectifProduit === 'function' ? prixEffectifProduit(p) : Number(p.price || 0)) || 0;
    const cleanTitle = String(p.title || 'Article').replace(/[|\[\]]/g, ' ').slice(0, 48);
    const cleanImg = String(p.imageUrl || '').replace(/[|\[\]]/g, '');
    const token = `[[PROD:${uid}|${p.id}|${cleanTitle}|${px}|${cleanImg}]]`;
    const opt = document.createElement('option');
    opt.value = token;
    opt.textContent = `${cleanTitle} — ${px.toLocaleString('fr-FR')} FCFA`;
    sel.appendChild(opt);
  });
}
window.chargerSelectProduitsComposerCanal = chargerSelectProduitsComposerCanal;

// 3. Bouton discret « Lire en texte » sous les notes vocales (transcription honnête)
function transcrireNoteVocaleIvoire(btn) {
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!SR) {
    afficherToastIvoire('Transcription vocale non prise en charge sur ce navigateur.', 'info');
    return;
  }
  afficherToastIvoire('Fonction disponible en dictée directe : appuie sur le micro du clavier ou Chrome.', 'info');
}
window.transcrireNoteVocaleIvoire = transcrireNoteVocaleIvoire;

// 4. Mode « Connexion légère (2G/3G) »
function estModeConnexionLegere() {
  try { return localStorage.getItem('ivoirechat-data-saver') === '1'; } catch (_) { return false; }
}
function basculerModeConnexionLegere(actif) {
  try { localStorage.setItem('ivoirechat-data-saver', actif ? '1' : '0'); } catch (_) {}
  document.body.classList.toggle('mode-eco-data', !!actif);
  if (actif) {
    document.querySelectorAll('video').forEach(v => { v.preload = 'none'; try { v.autoplay = false; } catch (_) {} });
  }
  afficherToastIvoire(actif ? 'Mode connexion légère activé.' : 'Mode normal rétabli.', 'success');
}
function compresserImageEcoData(file, maxDim = 1080, quality = 0.68) {
  return new Promise((resolve) => {
    try {
      const img = new Image();
      const url = URL.createObjectURL(file);
      img.onload = () => {
        URL.revokeObjectURL(url);
        let w = img.naturalWidth || img.width;
        let h = img.naturalHeight || img.height;
        if (w > maxDim || h > maxDim) {
          if (w >= h) { h = Math.round(h * maxDim / w); w = maxDim; }
          else { w = Math.round(w * maxDim / h); h = maxDim; }
        }
        const c = document.createElement('canvas');
        c.width = w; c.height = h;
        const ctx = c.getContext('2d');
        ctx.drawImage(img, 0, 0, w, h);
        c.toBlob((blob) => {
          if (!blob || blob.size >= file.size) { resolve(file); return; }
          resolve(new File([blob], (file.name || 'photo.jpg').replace(/\.[^.]+$/, '.jpg'), { type: 'image/jpeg' }));
        }, 'image/jpeg', quality);
      };
      img.onerror = () => { URL.revokeObjectURL(url); resolve(file); };
      img.src = url;
    } catch (_) { resolve(file); }
  });
}
window.estModeConnexionLegere = estModeConnexionLegere;
window.basculerModeConnexionLegere = basculerModeConnexionLegere;
window.compresserImageEcoData = compresserImageEcoData;

// Synchronise l'état au démarrage
document.addEventListener('DOMContentLoaded', () => {
  const on = estModeConnexionLegere();
  document.body.classList.toggle('mode-eco-data', on);
  const chk = document.getElementById('economieDonnees');
  if (chk && on) chk.checked = true;
});

// 5. Carte de reçu officiel PNG partageable & téléchargeable
var _dernierRecuRef = 'REC';
function afficherRecuIvoire(data) {
  const modal = document.getElementById('popupRecuIvoire');
  const canvas = document.getElementById('recuIvoireCanvas');
  if (!modal || !canvas) return;
  const ctx = canvas.getContext('2d');
  const W = canvas.width, H = canvas.height;
  _dernierRecuRef = String(data.reference || ('IC-' + Date.now().toString(36).toUpperCase()));
  document.getElementById('recuIvoireRef').textContent = _dernierRecuRef;

  // Fond blanc propre
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, W, H);

  // En-tête dégradé DjeliBox
  const grad = ctx.createLinearGradient(0, 0, W, 180);
  grad.addColorStop(0, '#FF7A00');
  grad.addColorStop(1, '#7B2FF7');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, 190);

  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 42px system-ui, -apple-system, sans-serif';
  ctx.fillText('DjeliBox', 48, 86);
  ctx.font = '600 22px system-ui, -apple-system, sans-serif';
  ctx.fillStyle = 'rgba(255,255,255,0.92)';
  ctx.fillText(data.titre || 'Reçu de commande', 48, 128);
  ctx.font = 'bold 20px system-ui, -apple-system, sans-serif';
  ctx.fillText('Réf : ' + _dernierRecuRef, 48, 162);

  // Badge statut
  ctx.fillStyle = '#dcfce7';
  ctx.beginPath();
  ctx.roundRect(W - 220, 62, 172, 48, 24);
  ctx.fill();
  ctx.fillStyle = '#15803d';
  ctx.font = 'bold 20px system-ui, -apple-system, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(String(data.statut || 'Confirmé').toUpperCase(), W - 134, 94);
  ctx.textAlign = 'left';

  // Infos boutique / client
  let y = 250;
  ctx.fillStyle = '#64748b';
  ctx.font = '600 18px system-ui, -apple-system, sans-serif';
  ctx.fillText('BOUTIQUE', 48, y);
  ctx.fillText('DATE', 420, y);
  y += 32;
  ctx.fillStyle = '#0f172a';
  ctx.font = 'bold 24px system-ui, -apple-system, sans-serif';
  ctx.fillText(String(data.boutique || 'Boutique Pro').slice(0, 26), 48, y);
  ctx.fillText(String(data.date || new Date().toLocaleDateString('fr-FR')), 420, y);

  if (data.client) {
    y += 52;
    ctx.fillStyle = '#64748b';
    ctx.font = '600 18px system-ui, -apple-system, sans-serif';
    ctx.fillText('CLIENT', 48, y);
    y += 30;
    ctx.fillStyle = '#0f172a';
    ctx.font = 'bold 22px system-ui, -apple-system, sans-serif';
    ctx.fillText(String(data.client).slice(0, 38), 48, y);
  }

  // Ligne de séparation
  y += 38;
  ctx.strokeStyle = '#e2e8f0';
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(48, y); ctx.lineTo(W - 48, y); ctx.stroke();

  // Articles
  y += 42;
  ctx.fillStyle = '#64748b';
  ctx.font = 'bold 18px system-ui, -apple-system, sans-serif';
  ctx.fillText('DÉTAIL DES ARTICLES', 48, y);
  y += 36;
  ctx.fillStyle = '#1e293b';
  ctx.font = '22px system-ui, -apple-system, sans-serif';
  const items = Array.isArray(data.articles) ? data.articles.slice(0, 8) : [];
  items.forEach(it => {
    const label = `${it.qty || 1}× ${String(it.title || 'Article').slice(0, 30)}`;
    const price = String(it.priceText || '');
    ctx.fillText(label, 48, y);
    ctx.textAlign = 'right';
    ctx.font = 'bold 22px system-ui, -apple-system, sans-serif';
    ctx.fillText(price, W - 48, y);
    ctx.textAlign = 'left';
    ctx.font = '22px system-ui, -apple-system, sans-serif';
    y += 40;
  });

  // Total box
  y = Math.max(y + 24, 650);
  ctx.fillStyle = '#f8fafc';
  ctx.beginPath();
  ctx.roundRect(48, y, W - 96, 130, 20);
  ctx.fill();
  ctx.strokeStyle = '#e2e8f0';
  ctx.stroke();
  ctx.fillStyle = '#475569';
  ctx.font = 'bold 22px system-ui, -apple-system, sans-serif';
  ctx.fillText('TOTAL', 78, y + 54);
  ctx.fillStyle = '#ea580c';
  ctx.font = 'bold 38px system-ui, -apple-system, sans-serif';
  ctx.textAlign = 'right';
  ctx.fillText(String(data.total || '0 FCFA'), W - 78, y + 60);
  ctx.textAlign = 'left';
  if (data.notePaiement) {
    ctx.fillStyle = '#475569';
    ctx.font = '600 18px system-ui, -apple-system, sans-serif';
    ctx.fillText(String(data.notePaiement).slice(0, 56), 78, y + 102);
  }

  // Pied de page
  ctx.fillStyle = '#94a3b8';
  ctx.font = '18px system-ui, -apple-system, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('Généré automatiquement par DjeliBox • Preuve de commande', W / 2, H - 44);
  ctx.textAlign = 'left';

  modal.classList.remove('cache');
}
function fermerRecuIvoire() {
  document.getElementById('popupRecuIvoire')?.classList.add('cache');
}
function telechargerRecuIvoire() {
  const canvas = document.getElementById('recuIvoireCanvas');
  if (!canvas) return;
  const a = document.createElement('a');
  a.download = `recu-${_dernierRecuRef}.png`;
  a.href = canvas.toDataURL('image/png');
  a.click();
  afficherToastIvoire('Reçu téléchargé !', 'success');
}
function partagerRecuIvoire() {
  const canvas = document.getElementById('recuIvoireCanvas');
  if (!canvas) return;
  canvas.toBlob(async (blob) => {
    if (!blob) return;
    const file = new File([blob], `recu-${_dernierRecuRef}.png`, { type: 'image/png' });
    if (navigator.canShare && navigator.canShare({ files: [file] })) {
      try { await navigator.share({ title: 'Reçu DjeliBox ' + _dernierRecuRef, files: [file] }); return; } catch (_) {}
    }
    telechargerRecuIvoire();
  }, 'image/png');
}
function _buildRecuFromOrder(o, shopName) {
  const st = typeof libelleStatutCommande === 'function' ? libelleStatutCommande(o.status) : { txt: o.status || 'En cours' };
  return {
    reference: 'IC-' + String(o.id || '').slice(0, 8).toUpperCase(),
    titre: 'Reçu Boutique Pro',
    boutique: shopName || 'Boutique Pro',
    client: o.buyerName || '',
    statut: st.txt || 'En cours',
    date: o.createdAt ? new Date(o.createdAt).toLocaleDateString('fr-FR') : new Date().toLocaleDateString('fr-FR'),
    articles: (o.items || []).map(i => ({ qty: i.qty, title: i.title, priceText: formaterPrixDevise(i.subtotal, o.currency) })),
    total: formaterPrixDevise(o.totalAmount, o.currency),
    notePaiement: o.paymentMethod ? ('Paiement : ' + o.paymentMethod) : ''
  };
}
function ouvrirRecuCommandeVendeur(orderId) {
  const o = (commandesRecuesCache || []).find(x => String(x.id) === String(orderId));
  if (!o) return;
  const moi = (utilisateurs || []).find(u => estMonCompteUtilisateur(u)) || {};
  afficherRecuIvoire(_buildRecuFromOrder(o, nomBoutiqueAffiche(moi)));
}
function ouvrirRecuCommandeClient(orderId) {
  const o = (window._mesCommandesClientCache || []).find(x => String(x.id) === String(orderId));
  if (!o) return;
  const shopMap = new Map(); (boutiquesProCache || []).forEach(b => { if (b?.proShopId) shopMap.set(b.proShopId, b); if (b?.uid && !shopMap.has(b.uid)) shopMap.set(b.uid, b); if (b?.uidLocal && !shopMap.has(b.uidLocal)) shopMap.set(b.uidLocal, b); });
  const sh = shopMap.get(o.shopId) || shopMap.get(o.shopOwnerId);
  afficherRecuIvoire(_buildRecuFromOrder(o, sh ? nomBoutiqueAffiche(sh) : 'Boutique Pro'));
}
window.afficherRecuIvoire = afficherRecuIvoire;
window.fermerRecuIvoire = fermerRecuIvoire;
window.telechargerRecuIvoire = telechargerRecuIvoire;
window.partagerRecuIvoire = partagerRecuIvoire;
window.ouvrirRecuCommandeVendeur = ouvrirRecuCommandeVendeur;
window.ouvrirRecuCommandeClient = ouvrirRecuCommandeClient;


/* ===== NAVIGATION INTERNE DES LIENS BOUTIQUE & CANAL (?v=20261218e) ===== */
document.addEventListener('click', (ev) => {
  const a = ev.target && ev.target.closest ? ev.target.closest('a.canal-post-cta-btn, a.canal-lien-auto') : null;
  if (!a) return;
  const rawHref = a.getAttribute('href') || '';
  if (!rawHref) return;
  try {
    const u = new URL(rawHref, window.location.href);
    const isIvoire = /ismoss990-web\.github\.io/i.test(u.hostname) || u.origin === window.location.origin;
    if (!isIvoire) return;
    const shopId = u.searchParams.get('boutique');
    const canalId = u.searchParams.get('canal');
    if (shopId && typeof window.ouvrirBoutiquePro === 'function') {
      ev.preventDefault();
      if (typeof fermerDetailCanal === 'function') fermerDetailCanal();
      window.ouvrirBoutiquePro(shopId);
    } else if (canalId && typeof window.ouvrirDetailCanal === 'function') {
      ev.preventDefault();
      window.ouvrirDetailCanal(canalId);
    }
  } catch (_) {}
});


async function ouvrirBoutiqueDepuisCanal(shopIdOrUid) {
  if (!shopIdOrUid) {
    if (typeof afficherToastIvoire === 'function') afficherToastIvoire('Boutique introuvable.', 'error');
    return;
  }
  const ok = await window.ouvrirBoutiquePro(shopIdOrUid);
  if (ok === false && typeof afficherToastIvoire === 'function') {
    afficherToastIvoire('Impossible d’ouvrir cette boutique pour le moment.', 'error');
  }
}
function ouvrirLienInterneIvoire(rawUrl) {
  try {
    const u = new URL(rawUrl, window.location.href);
    const shopId = u.searchParams.get('boutique');
    const canalId = u.searchParams.get('canal');
    if (shopId) {
      ouvrirBoutiqueDepuisCanal(shopId);
      return;
    }
    if (canalId && typeof window.ouvrirDetailCanal === 'function') {
      if (typeof chargerCanauxPublicsEtVip === 'function' && !(canauxListeCache || []).some(c => String(c.id) === String(canalId))) {
        chargerCanauxPublicsEtVip().then(() => window.ouvrirDetailCanal(canalId)).catch(() => window.ouvrirDetailCanal(canalId));
      } else {
        window.ouvrirDetailCanal(canalId);
      }
      return;
    }
  } catch (_) {}
  window.open(rawUrl, '_blank', 'noopener,noreferrer');
}
window.ouvrirBoutiqueDepuisCanal = ouvrirBoutiqueDepuisCanal;
window.ouvrirLienInterneIvoire = ouvrirLienInterneIvoire;


/* === IVOIRECHAT v20261218m ENHANCEMENTS === */
(function () {
  // 1) Universal Fullscreen Photo Lightbox (avatars, boutique/product photos, standalone photos)
  function ouvrirPhotoPleinEcran(src, alt) {
    if (!src) return;
    let lb = document.getElementById('ivoireMediaLightbox');
    if (!lb) {
      lb = document.createElement('div');
      lb.id = 'ivoireMediaLightbox';
      lb.className = 'ivoire-media-lightbox';
      lb.style.cssText = 'position:fixed;inset:0;z-index:99998;background:rgba(0,0,0,0.92);display:flex;align-items:center;justify-content:center;padding:18px;box-sizing:border-box;';
      const img = document.createElement('img');
      img.style.cssText = 'max-width:100%;max-height:88vh;border-radius:14px;object-fit:contain;box-shadow:0 12px 40px rgba(0,0,0,0.5);';
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'ivoire-media-lightbox-close';
      btn.textContent = '×';
      btn.setAttribute('aria-label', 'Fermer');
      btn.style.cssText = 'position:fixed;top:calc(14px + env(safe-area-inset-top,0px));right:14px;width:42px;height:42px;border-radius:50%;border:1px solid rgba(255,255,255,0.28);background:rgba(20,20,20,0.75);color:#fff;font-size:26px;line-height:1;cursor:pointer;display:grid;place-items:center;z-index:99999;';
      btn.onclick = () => lb.classList.add('cache');
      lb.onclick = (e) => { if (e.target === lb) lb.classList.add('cache'); };
      lb.append(img, btn);
      document.body.appendChild(lb);
    }
    const imgEl = lb.querySelector('img');
    if (imgEl) {
      imgEl.src = src;
      imgEl.alt = alt || 'Photo';
    }
    lb.classList.remove('cache');
    lb.style.display = 'flex';
  }
  window.ouvrirPhotoPleinEcran = ouvrirPhotoPleinEcran;

  document.addEventListener('click', (e) => {
    const img = e.target && e.target.closest ? e.target.closest('img') : null;
    if (!img || !img.src) return;
    // Skip icons, gifts, lightbox itself, and avatars inside clickable chat/channel list rows
    if (img.classList.contains('cadeau-img-3d') || img.closest('#ivoireMediaLightbox') || img.closest('.liste-chats') || img.closest('.canal-row-item') || img.closest('.cadeau-svg-card')) return;
    const isZoomable = img.id === 'photoProfil'
      || img.closest('#avatarDisc')
      || img.closest('#canalDetailAvatar')
      || img.closest('.profil-contact-avatar')
      || img.closest('.produit-media-wrap')
      || img.closest('.mes-produits-top')
      || img.closest('.boite-msg-media')
      || img.classList.contains('apercu-media-message')
      || img.classList.contains('canal-post-media');
    if (!isZoomable) return;
    // Keep normal navigation on boutique card links if button was clicked
    if (e.target.closest('button:not(.produit-media-wrap)')) return;
    e.preventDefault();
    e.stopPropagation();
    ouvrirPhotoPleinEcran(img.currentSrc || img.src, img.alt || 'Photo');
  }, true);

  // 2) Live Voice-Reactive Waveform (AudioContext + AnalyserNode) matching sent voice bubble style
  let _icWaveRaf = 0;
  let _icWaveCtx = null;
  let _icWaveSrc = null;

  function _icStopLiveWave() {
    if (_icWaveRaf) { try { cancelAnimationFrame(_icWaveRaf); } catch (_) {} _icWaveRaf = 0; }
    try { if (_icWaveSrc) _icWaveSrc.disconnect(); } catch (_) {}
    _icWaveSrc = null;
    try { if (_icWaveCtx && _icWaveCtx.state !== 'closed') _icWaveCtx.close(); } catch (_) {}
    _icWaveCtx = null;
  }

  function _icMountLiveBars(container) {
    if (!container) return [];
    let wrap = container.querySelector('.ic-live-wave-bars');
    if (!wrap) {
      wrap = document.createElement('div');
      wrap.className = 'ic-live-wave-bars';
      for (let i = 0; i < 28; i++) {
        const b = document.createElement('span');
        b.className = 'ic-live-wave-bar';
        wrap.appendChild(b);
      }
      container.appendChild(wrap);
    }
    container.classList.add('has-live-bars');
    return Array.from(wrap.querySelectorAll('.ic-live-wave-bar'));
  }

  function _icStartLiveWave(stream) {
    _icStopLiveWave();
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC || !stream) return;
    try {
      const ctx = new AC();
      const src = ctx.createMediaStreamSource(stream);
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 64;
      analyser.smoothingTimeConstant = 0.65;
      src.connect(analyser);
      _icWaveCtx = ctx;
      _icWaveSrc = src;
      const data = new Uint8Array(analyser.frequencyBinCount);
      const barsList = [
        _icMountLiveBars(document.querySelector('#barreEnregistrementVocal .ondes-enreg-live')),
        _icMountLiveBars(document.querySelector('#barreEnregistrementVocalCanal .ondes-enreg-live'))
      ];
      const tick = () => {
        if (!_icWaveCtx) return;
        analyser.getByteFrequencyData(data);
        for (const bars of barsList) {
          for (let i = 0; i < bars.length; i++) {
            const v = data[i % data.length] || 0;
            const h = Math.max(4, Math.min(24, Math.round(4 + (v / 255) * 20)));
            bars[i].style.height = h + 'px';
          }
        }
        _icWaveRaf = requestAnimationFrame(tick);
      };
      tick();
    } catch (_) {
      _icStopLiveWave();
    }
  }

  // Hook getUserMedia transparently so audio recordings get real voice-reactive bars
  if (navigator.mediaDevices && typeof navigator.mediaDevices.getUserMedia === 'function') {
    const _origGUM = navigator.mediaDevices.getUserMedia.bind(navigator.mediaDevices);
    navigator.mediaDevices.getUserMedia = async function (constraints) {
      const stream = await _origGUM(constraints);
      try {
        if (constraints && constraints.audio && !constraints.video && stream.getAudioTracks().length) {
          _icStartLiveWave(stream);
          stream.getAudioTracks()[0].addEventListener('ended', _icStopLiveWave, { once: true });
        }
      } catch (_) {}
      return stream;
    };
  }
})();


/* === IVOIRECHAT v20261218o LOCATION CLEANUP === */
(function () {
  function nettoyerCartesLocalisation() {
    document.querySelectorAll('.carte-position-message').forEach(carte => {
      // 1) Add compact © OpenStreetMap badge once inside .apercu-carte-position
      const apercu = carte.querySelector('.apercu-carte-position');
      if (apercu && !apercu.querySelector('.ic-osm-mini')) {
        const b = document.createElement('span');
        b.className = 'ic-osm-mini';
        b.textContent = (localStorage.getItem('ivoirechat-map-layer') === 'satellite' || localStorage.getItem('ivoirechat-map-layer') === 'hybrid') ? '© Esri' : '© OpenStreetMap';
        apercu.appendChild(b);
      }
      // 2) Hide redundant top line (address/title repeated above the map inside .msg)
      const msg = carte.closest('.msg');
      if (msg) {
        Array.from(msg.childNodes).forEach(n => {
          if (n.nodeType === 3 && n.textContent.trim().length > 0) {
            n.textContent = '';
          }
        });
        msg.querySelectorAll(':scope > p, :scope > .texte-msg, :scope > .msg-texte, :scope > div:not(.carte-position-message):not(.meta-msg):not(.actions-msg):not(.reactions-msg):not(.message-reponse-citee)').forEach(el => {
          const t = (el.textContent || '').trim();
          if (t && !el.querySelector('time, .heure, .coche, .badge-lu, svg.coche-svg')) {
            el.style.display = 'none';
          }
        });
      }
    });
  }
  const obs = new MutationObserver(() => {
    try { nettoyerCartesLocalisation(); } catch (_) {}
  });
  if (document.body) obs.observe(document.body, { childList: true, subtree: true });
  setTimeout(nettoyerCartesLocalisation, 300);
})();


/* === IVOIRECHAT v20261218p AVATAR PIN ON POSITION ACTUELLE / EN DIRECT === */
(function () {
  function photoExpediteurPourMsg(msgEl) {
    const isMoi = !!(msgEl && msgEl.classList.contains('moi'));
    if (isMoi) {
      try {
        const ph = (typeof lireValeurCompte === 'function' ? lireValeurCompte('ivoirechat-photo', '') : '')
          || (document.getElementById('photoProfil')?.getAttribute('src') || '');
        const nom = (typeof monNom !== 'undefined' && monNom) || localStorage.getItem('ivoirechat-nom') || 'M';
        return { photo: ph, nom };
      } catch (_) {
        return { photo: '', nom: 'M' };
      }
    }
    try {
      const avImg = document.querySelector('#avatarDisc img');
      const ph = avImg ? (avImg.currentSrc || avImg.src || '') : '';
      const nom = (document.getElementById('nomDisc')?.textContent || '').trim() || 'C';
      return { photo: ph, nom };
    } catch (_) {
      return { photo: '', nom: 'C' };
    }
  }

  function appliquerPinsAvatarCartes() {
    document.querySelectorAll('.carte-position-message').forEach(carte => {
      const apercu = carte.querySelector('.apercu-carte-position');
      if (!apercu || apercu.dataset.icPinDone === '1') return;
      const badgeTxt = (apercu.textContent || '').toLowerCase();
      // Option 1: ONLY on "Position actuelle" and "En direct" (keep normal pin on "Lieu partagé")
      if (badgeTxt.includes('lieu partagé')) {
        apercu.dataset.icPinDone = '1';
        return;
      }
      const isLive = badgeTxt.includes('en direct');
      const iframe = apercu.querySelector('iframe');
      if (iframe && iframe.src && iframe.src.includes('openstreetmap.org/export/embed.html') && iframe.src.includes('&marker=')) {
        // Strip default green pin so only the sender avatar pin shows at the exact center
        iframe.src = iframe.src.replace(/&marker=[^&]*/g, '');
      }
      const msgEl = carte.closest('.msg');
      const pinInfo = carte.hasAttribute('data-pin-name')
        ? { photo: carte.getAttribute('data-pin-photo') || '', nom: carte.getAttribute('data-pin-name') || 'B' }
        : photoExpediteurPourMsg(msgEl);
      const { photo, nom } = pinInfo;
      const pin = document.createElement('div');
      pin.className = 'ic-map-avatar-pin' + (isLive ? ' is-live' : '');
      const inner = document.createElement('div');
      inner.className = 'ic-map-avatar-circle';
      if (photo) {
        const img = document.createElement('img');
        img.src = photo;
        img.alt = nom;
        img.onerror = () => {
          inner.textContent = (nom || '?').trim().charAt(0).toUpperCase();
        };
        inner.appendChild(img);
      } else {
        inner.textContent = (nom || '?').trim().charAt(0).toUpperCase();
      }
      pin.appendChild(inner);
      apercu.appendChild(pin);
      apercu.dataset.icPinDone = '1';
    });
  }

  const obs = new MutationObserver(() => {
    try { appliquerPinsAvatarCartes(); } catch (_) {}
  });
  if (document.body) obs.observe(document.body, { childList: true, subtree: true });
  setTimeout(appliquerPinsAvatarCartes, 400);
})();


/* === MODÉRATION CRÉATEUR CANAL (?v=20261219a) === */
function supprimerPostCanal(postId) {
  const ch = canalActifData;
  const uid = uidCompteActif();
  if (!ch || !uid || ch.ownerId !== uid) return;
  const post = (canalPostsCache || []).find(p => String(p.id) === String(postId));
  if (!post) return;
  const isCom = post.postType === 'comment';
  ouvrirConfirmationIvoire(
    isCom ? 'Supprimer ce commentaire ?' : 'Supprimer cette publication ?',
    isCom ? 'Le commentaire de cet abonné sera retiré du canal pour tout le monde.' : 'Cette publication sera supprimée définitivement pour tous les abonnés.',
    'Supprimer',
    async () => {
      try {
        if (window.ivoireDataSync?.deleteChannelPost) {
          await window.ivoireDataSync.deleteChannelPost(postId);
        }
        const _feedEl = document.getElementById('canalPostsListe');
        const _prevScroll = _feedEl ? _feedEl.scrollTop : null;
        canalPostsCache = (canalPostsCache || []).filter(p => String(p.id) !== String(postId));
        renderPostsCanal(document.getElementById('canalSearchInput')?.value || '');
        if (_feedEl && _prevScroll !== null) _feedEl.scrollTop = _prevScroll;
        afficherToastIvoire(isCom ? 'Commentaire supprimé' : 'Publication supprimée');
      } catch (e) {
        afficherToastIvoire('Suppression impossible : ' + (e?.message || 'vérifie les règles Supabase'), 'error');
      }
    }
  );
}
window.supprimerPostCanal = supprimerPostCanal;

function modifierPostCanal(postId) {
  const ch = canalActifData;
  const uid = uidCompteActif();
  if (!ch || !uid || ch.ownerId !== uid) return;
  const post = (canalPostsCache || []).find(p => String(p.id) === String(postId));
  if (!post) return;
  ouvrirSaisieIvoire(
    'Modifier la publication',
    'Mets à jour le texte de cette publication.',
    'Nouveau texte…',
    post.text || '',
    'Enregistrer',
    async (val) => {
      const txt = String(val || '').trim();
      if (!txt) { showSaisieErrIvoire('Le texte ne peut pas être vide.'); return false; }
      try {
        if (window.ivoireDataSync?.updateChannelPost) {
          await window.ivoireDataSync.updateChannelPost(postId, txt);
        }
        const _feedEl = document.getElementById('canalPostsListe');
        const _prevScroll = _feedEl ? _feedEl.scrollTop : null;
        post.text = txt;
        renderPostsCanal(document.getElementById('canalSearchInput')?.value || '');
        if (_feedEl && _prevScroll !== null) _feedEl.scrollTop = _prevScroll;
        afficherToastIvoire('Publication modifiée');
        return true;
      } catch (e) {
        showSaisieErrIvoire(e?.message || 'Modification impossible');
        return false;
      }
    }
  );
}
window.modifierPostCanal = modifierPostCanal;

async function epinglerPostCanal(postId) {
  const ch = canalActifData;
  const uid = uidCompteActif();
  if (!ch || !uid || ch.ownerId !== uid) return;
  const post = (canalPostsCache || []).find(p => String(p.id) === String(postId));
  if (!post) return;
  const raw = typeof extraireCtaEtTexteCanal === 'function' ? (extraireCtaEtTexteCanal(post.text || '').text || post.text || '') : (post.text || '');
  const txt = String(raw).trim().slice(0, 240);
  if (!txt) { afficherToastIvoire('Aucun texte à épingler', 'error'); return; }
  try {
    if (window.ivoireDataSync?.updateChannelPinnedMessage) {
      await window.ivoireDataSync.updateChannelPinnedMessage(ch.id, txt);
    }
    ch.pinnedMessage = txt;
    const pinnedEl = document.getElementById('canalPinnedText');
    if (pinnedEl) pinnedEl.textContent = txt;
    document.getElementById('canalPinnedBanner')?.classList.remove('cache');
    afficherToastIvoire('Publication épinglée');
  } catch (e) {
    afficherToastIvoire('Impossible d’épingler : ' + (e?.message || 'réessaie'), 'error');
  }
}
window.epinglerPostCanal = epinglerPostCanal;


function basculerCommentairesPostCanal(postId) {
  const key = String(postId || '');
  if (!key) return;
  if (!window._canalCommentairesOuverts) window._canalCommentairesOuverts = {};
  const next = !window._canalCommentairesOuverts[key];
  window._canalCommentairesOuverts[key] = next;
  const drawer = document.getElementById('canalComDrawer_' + key);
  if (drawer) {
    drawer.classList.toggle('cache', !next);
    const btn = drawer.previousElementSibling;
    if (btn && btn.classList.contains('canal-comments-toggle')) {
      btn.classList.toggle('is-open', next);
      const ico = btn.querySelector('.material-icons');
      if (ico) ico.textContent = next ? 'expand_more' : 'chevron_right';
    }
  }
}
window.basculerCommentairesPostCanal = basculerCommentairesPostCanal;


/* === IVOIRECHAT v20261219c INTERACTIVE LEAFLET MAPS === */
(function initIvoireLeafletMaps() {
  const LAYER_STORAGE_KEY = 'ivoirechat-map-layer';
  const TILE_OSM = 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png';
  const TILE_ESRI_SAT = 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}';
  const TILE_ESRI_LABELS = 'https://services.arcgisonline.com/ArcGIS/rest/services/Reference/World_Boundaries_and_Places/MapServer/tile/{z}/{y}/{x}';

  const SVG_PIN = '<svg viewBox="0 0 24 24" width="14" height="14" fill="currentColor" aria-hidden="true"><path d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7zm0 9.5a2.5 2.5 0 1 1 0-5 2.5 2.5 0 0 1 0 5z"/></svg>';
  const SVG_GPS = '<svg viewBox="0 0 24 24" width="15" height="15" fill="currentColor" aria-hidden="true"><path d="M12 8a4 4 0 1 0 4 4 4 4 0 0 0-4-4zm8.94 3A8.994 8.994 0 0 0 13 3.06V1h-2v2.06A8.994 8.994 0 0 0 3.06 11H1v2h2.06A8.994 8.994 0 0 0 11 20.94V23h2v-2.06A8.994 8.994 0 0 0 20.94 13H23v-2h-2.06zM12 19a7 7 0 1 1 7-7 7 7 0 0 1-7 7z"/></svg>';
  const SVG_MAP = '<svg viewBox="0 0 24 24" width="14" height="14" fill="currentColor" aria-hidden="true"><path d="M20.5 3l-.16.03L15 5.1 9 3 3.36 4.9c-.21.07-.36.25-.36.48V20.5c0 .28.22.5.5.5l.16-.03L9 18.9l6 2.1 5.64-1.9c.21-.07.36-.25.36-.48V3.5c0-.28-.22-.5-.5-.5zM15 19l-6-2.11V5l6 2.11V19z"/></svg>';
  const SVG_ROUTE = '<svg viewBox="0 0 24 24" width="14" height="14" fill="currentColor" aria-hidden="true"><path d="M21.71 11.29l-9-9a.996.996 0 0 0-1.41 0l-9 9a.996.996 0 0 0 0 1.41l9 9c.39.39 1.02.39 1.41 0l9-9a.996.996 0 0 0 0-1.41zM14 14.5V12h-4v3H8v-4c0-.55.45-1 1-1h5V7.5l3.5 3.5-3.5 3.5z"/></svg>';
  const SVG_LAYERS = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polygon points="12 2 2 7 12 12 22 7 12 2"/><polyline points="2 17 12 22 22 17"/><polyline points="2 12 12 17 22 12"/></svg>';
  const SVG_BACK = '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="15 18 9 12 15 6"/></svg>';
  const SVG_CHECK = '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="20 6 9 17 4 12"/></svg>';

  function getLayerMode() {
    try {
      const v = localStorage.getItem(LAYER_STORAGE_KEY);
      if (v === 'satellite' || v === 'hybrid' || v === 'plan') return v;
    } catch (_) {}
    return 'plan';
  }

  function setLayerMode(mode) {
    const clean = (mode === 'satellite' || mode === 'hybrid') ? mode : 'plan';
    try { localStorage.setItem(LAYER_STORAGE_KEY, clean); } catch (_) {}
    return clean;
  }

  function escapeAttr(str) {
    return String(str || '').replace(/[&<>"']/g, s => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[s]));
  }

  function buildTileLayers(mode) {
    const L = window.L;
    if (!L) return [];
    if (mode === 'satellite') {
      return [L.tileLayer(TILE_ESRI_SAT, { maxZoom: 19, attribution: '© Esri' })];
    }
    if (mode === 'hybrid') {
      return [
        L.tileLayer(TILE_ESRI_SAT, { maxZoom: 19, attribution: '© Esri' }),
        L.tileLayer(TILE_ESRI_LABELS, { maxZoom: 19, opacity: 0.92 })
      ];
    }
    return [L.tileLayer(TILE_OSM, { maxZoom: 19, attribution: '© OpenStreetMap' })];
  }

  function getSenderAvatar(isMoi) {
    if (isMoi) {
      try {
        const ph = (typeof lireValeurCompte === 'function' ? lireValeurCompte('ivoirechat-photo', '') : '')
          || (document.getElementById('photoProfil')?.getAttribute('src') || '');
        const nom = (typeof monNom !== 'undefined' && monNom) || localStorage.getItem('ivoirechat-nom') || 'M';
        return { photo: ph, nom };
      } catch (_) {
        return { photo: '', nom: 'M' };
      }
    }
    try {
      const avImg = document.querySelector('#avatarDisc img');
      const ph = avImg ? (avImg.currentSrc || avImg.src || '') : '';
      const nom = (document.getElementById('nomDisc')?.textContent || '').trim() || 'C';
      return { photo: ph, nom };
    } catch (_) {
      return { photo: '', nom: 'C' };
    }
  }

  function makeAvatarDivIcon(photo, nom, isLive, isMini) {
    const L = window.L;
    const initial = escapeAttr((nom || '?').trim().charAt(0).toUpperCase());
    const avatarInner = photo
      ? '<img src="' + escapeAttr(photo) + '" alt="' + escapeAttr(nom) + '" onerror="this.style.display=\'none\';this.parentNode.textContent=\'' + initial + '\';"/>'
      : initial;
    const sz = isMini ? 32 : 42;
    return L.divIcon({
      className: 'ic-lf-avatar-wrapper' + (isMini ? ' is-mini' : ''),
      html: '<div class="ic-lf-avatar-pin' + (isLive ? ' is-live' : '') + (isMini ? ' is-mini' : '') + '"><div class="ic-lf-avatar-circle">' + avatarInner + '</div></div><div class="ic-lf-blue-dot' + (isMini ? ' is-mini' : '') + '"></div>',
      iconSize: [sz + 8, sz + 22],
      iconAnchor: [(sz + 8) / 2, sz + 18]
    });
  }

  function makePlaceDivIcon(isMini) {
    const L = window.L;
    const sz = isMini ? 26 : 34;
    return L.divIcon({
      className: 'ic-lf-place-wrapper' + (isMini ? ' is-mini' : ''),
      html: '<div class="ic-lf-place-pin' + (isMini ? ' is-mini' : '') + '">' + SVG_PIN + '</div>',
      iconSize: [sz, sz + 8],
      iconAnchor: [sz / 2, sz + 4]
    });
  }

  // ---- Mini-maps inside chat bubbles ----
  const miniMaps = [];
  function cleanupMiniMaps() {
    for (let i = miniMaps.length - 1; i >= 0; i--) {
      const item = miniMaps[i];
      if (!document.body.contains(item.el)) {
        try { item.map.remove(); } catch (_) {}
        miniMaps.splice(i, 1);
      }
    }
  }

  function refreshAllMiniMapLayers(mode) {
    cleanupMiniMaps();
    miniMaps.forEach(item => {
      try {
        (item.layers || []).forEach(l => item.map.removeLayer(l));
        item.layers = buildTileLayers(mode);
        item.layers.forEach(l => l.addTo(item.map));
      } catch (_) {}
    });
  }

  function mountMiniLeaflet(apercu, opts) {
    if (!window.L || apercu.dataset.icLfMounted === '1') return false;
    apercu.dataset.icLfMounted = '1';
    apercu.dataset.icPinDone = '1';
    const mapDiv = document.createElement('div');
    mapDiv.className = 'ic-lf-mini-canvas';
    apercu.insertBefore(mapDiv, apercu.firstChild);

    try {
      const map = window.L.map(mapDiv, {
        center: [opts.lat, opts.lng],
        zoom: opts.kind === 'place' ? 15 : 15,
        zoomControl: false,
        attributionControl: false,
        dragging: false,
        touchZoom: false,
        scrollWheelZoom: false,
        doubleClickZoom: false,
        boxZoom: false,
        keyboard: false,
        tap: false
      });
      const layers = buildTileLayers(getLayerMode());
      layers.forEach(l => l.addTo(map));

      if (opts.kind === 'place') {
        window.L.marker([opts.lat, opts.lng], { icon: makePlaceDivIcon(true), interactive: false }).addTo(map);
      } else {
        const radius = Math.min(220, Math.max(18, Number(opts.accuracy) || 35));
        window.L.circle([opts.lat, opts.lng], {
          radius,
          color: '#2563eb',
          weight: 1.5,
          opacity: 0.45,
          fillColor: '#3b82f6',
          fillOpacity: 0.16,
          interactive: false
        }).addTo(map);
        const av = getSenderAvatar(opts.isMoi);
        window.L.marker([opts.lat, opts.lng], {
          icon: makeAvatarDivIcon(av.photo, av.nom, opts.kind === 'live', true),
          interactive: false
        }).addTo(map);
      }
      miniMaps.push({ el: mapDiv, map, layers });
      setTimeout(() => { try { map.invalidateSize(false); } catch (_) {} }, 120);
      return true;
    } catch (_) {
      mapDiv.remove();
      apercu.dataset.icLfMounted = '';
      return false;
    }
  }

  // ---- Override afficherCarteMessageLocalisation with rich interactive cards ----
  window.afficherCarteMessageLocalisation = function (message) {
    const loc = message.location || {};
    const lat = Number(loc.latitude), lng = Number(loc.longitude);
    if (!Number.isFinite(lat) || !Number.isFinite(lng)) return null;
    const kind = loc.kind === 'live' ? 'live' : (loc.kind === 'place' ? 'place' : 'current');
    const title = loc.placeName || (kind === 'live' ? 'Position en temps réel' : (kind === 'place' ? 'Lieu partagé' : 'Position actuelle'));
    const accuracy = Number.isFinite(Number(loc.accuracy)) ? Math.round(Number(loc.accuracy)) : null;
    const isMoi = !!message.moi;

    const carte = document.createElement('div');
    carte.className = 'carte-position-message';
    carte.dataset.icLat = String(lat);
    carte.dataset.icLng = String(lng);
    carte.dataset.icKind = kind;
    carte.dataset.icAccuracy = accuracy ? String(accuracy) : '';
    carte.dataset.icTitle = title;
    carte.dataset.icMoi = isMoi ? '1' : '0';

    const apercu = document.createElement('div');
    apercu.className = 'apercu-carte-position ic-clickable-map';
    apercu.setAttribute('role', 'button');
    apercu.setAttribute('tabindex', '0');
    apercu.setAttribute('aria-label', 'Agrandir la carte : ' + title);

    const openHandler = (e) => {
      e.stopPropagation();
      const av = getSenderAvatar(isMoi);
      window.ouvrirCarteInteractive({
        lat,
        lng,
        kind,
        accuracy,
        title,
        photo: av.photo,
        nom: av.nom
      });
    };
    apercu.addEventListener('click', openHandler);
    apercu.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') openHandler(e); });

    if (window.L) {
      setTimeout(() => mountMiniLeaflet(apercu, { lat, lng, kind, accuracy, isMoi }), 0);
    } else {
      const delta = 0.0055;
      const bbox = [lng - delta, lat - delta, lng + delta, lat + delta].map(v => v.toFixed(6)).join('%2C');
      const map = document.createElement('iframe');
      map.title = 'Carte OpenStreetMap';
      map.loading = 'lazy';
      map.referrerPolicy = 'no-referrer';
      map.src = 'https://www.openstreetmap.org/export/embed.html?bbox=' + bbox + '&layer=mapnik' + (kind === 'place' ? '&marker=' + encodeURIComponent(lat + ',' + lng) : '');
      map.style.cssText = 'display:block;width:100%;height:100%;border:0;pointer-events:none;';
      apercu.appendChild(map);
    }

    const badge = document.createElement('span');
    badge.className = 'badge-carte-loc' + (kind === 'live' ? ' live' : '');
    badge.innerHTML = kind === 'live'
      ? '<span class="point-live-pulse"></span> En direct'
      : (kind === 'place' ? SVG_PIN + ' Lieu partagé' : SVG_GPS + ' Position actuelle');
    apercu.appendChild(badge);

    /* tap map to open fullscreen viewer (no clutter badge) */

    carte.appendChild(apercu);

    const infos = document.createElement('div');
    infos.className = 'infos-carte-position';
    const titreEl = document.createElement('div');
    titreEl.className = 'titre-lieu-msg';
    titreEl.textContent = title;
    infos.appendChild(titreEl);

    const coords = document.createElement('div');
    coords.className = 'coords-lieu-msg';
    const acc = accuracy ? ' · Précision ±' + accuracy + ' m' : '';
    coords.textContent = lat.toFixed(5) + ', ' + lng.toFixed(5) + acc;
    infos.appendChild(coords);

    const actions = document.createElement('div');
    actions.className = 'actions-carte-position';
    const gmaps = document.createElement('a');
    gmaps.href = 'https://www.google.com/maps?q=' + encodeURIComponent(lat + ',' + lng);
    gmaps.target = '_blank'; gmaps.rel = 'noopener noreferrer';
    gmaps.innerHTML = SVG_MAP + ' Google Maps';
    const route = document.createElement('a');
    route.href = 'https://www.google.com/maps/dir/?api=1&destination=' + encodeURIComponent(lat + ',' + lng);
    route.target = '_blank'; route.rel = 'noopener noreferrer';
    route.innerHTML = SVG_ROUTE + ' Itinéraire';
    actions.appendChild(gmaps);
    actions.appendChild(route);
    infos.appendChild(actions);
    carte.appendChild(infos);
    return carte;
  };

  // ---- Fullscreen interactive Leaflet viewer ----
  let fsModal = null;
  let fsMap = null;
  let fsLayers = [];
  let fsMarker = null;
  let fsCircle = null;
  let fsCurrentOpts = null;

  function ensureFullscreenModal() {
    if (fsModal) return fsModal;
    const modal = document.createElement('div');
    modal.id = 'icFullscreenMapModal';
    modal.className = 'ic-fs-map-modal cache';
    modal.setAttribute('role', 'dialog');
    modal.setAttribute('aria-modal', 'true');
    modal.innerHTML =
      '<div id="icFsMapCanvas" class="ic-fs-map-canvas"></div>' +
      '<div class="ic-fs-map-topbar">' +
        '<button type="button" class="ic-fs-glass-btn" id="icFsMapBack" aria-label="Fermer">' + SVG_BACK + '</button>' +
        '<div class="ic-fs-title-pill" id="icFsMapTitle">Position</div>' +
        '<button type="button" class="ic-fs-glass-btn" id="icFsMapLayersBtn" aria-label="Style de carte">' + SVG_LAYERS + '</button>' +
      '</div>' +
      '<div class="ic-fs-layers-menu cache" id="icFsLayersMenu">' +
        '<button type="button" data-layer="plan"><span class="ic-layer-label">Plan</span><span class="ic-layer-check">' + SVG_CHECK + '</span></button>' +
        '<button type="button" data-layer="satellite"><span class="ic-layer-label">Satellite</span><span class="ic-layer-check">' + SVG_CHECK + '</span></button>' +
        '<button type="button" data-layer="hybrid"><span class="ic-layer-label">Hybride</span><span class="ic-layer-check">' + SVG_CHECK + '</span></button>' +
      '</div>' +
      '<button type="button" class="ic-fs-recenter-btn" id="icFsMapRecenter" aria-label="Recentrer">' + SVG_GPS + '</button>' +
      '<div class="ic-fs-bottom-sheet" id="icFsBottomSheet">' +
        '<div class="ic-fs-sheet-head">' +
          '<div class="ic-fs-sheet-dot" id="icFsSheetDot"></div>' +
          '<div class="ic-fs-sheet-meta">' +
            '<b id="icFsSheetTitle">Position</b>' +
            '<small id="icFsSheetSub">—</small>' +
          '</div>' +
        '</div>' +
        '<div class="ic-fs-sheet-actions" id="icFsSheetActions"></div>' +
      '</div>';

    document.body.appendChild(modal);
    fsModal = modal;

    const menu = modal.querySelector('#icFsLayersMenu');
    modal.querySelector('#icFsMapBack').addEventListener('click', () => window.fermerCarteInteractive());
    modal.querySelector('#icFsMapLayersBtn').addEventListener('click', (e) => {
      e.stopPropagation();
      menu.classList.toggle('cache');
    });
    modal.querySelector('#icFsMapRecenter').addEventListener('click', () => {
      if (fsMap && fsCurrentOpts) {
        fsMap.flyTo([fsCurrentOpts.lat, fsCurrentOpts.lng], 17, { duration: 0.5 });
      }
    });
    menu.querySelectorAll('button[data-layer]').forEach(btn => {
      btn.addEventListener('click', () => {
        const mode = setLayerMode(btn.dataset.layer);
        applyFullscreenLayer(mode);
        refreshAllMiniMapLayers(mode); document.querySelectorAll('.ic-osm-mini').forEach(b=>{ b.textContent = (mode === 'satellite' || mode === 'hybrid') ? '© Esri' : '© OpenStreetMap'; });
        syncLayerMenuUI(mode);
        menu.classList.add('cache');
      });
    });
    modal.querySelector('#icFsMapCanvas').addEventListener('click', () => menu.classList.add('cache'));
    return modal;
  }

  function syncLayerMenuUI(mode) {
    if (!fsModal) return;
    fsModal.querySelectorAll('#icFsLayersMenu button[data-layer]').forEach(b => {
      b.classList.toggle('active', b.dataset.layer === mode);
    });
  }

  function applyFullscreenLayer(mode) {
    if (!fsMap || !window.L) return;
    fsLayers.forEach(l => fsMap.removeLayer(l));
    fsLayers = buildTileLayers(mode);
    fsLayers.forEach(l => l.addTo(fsMap));
  }

  function updateFullscreenContent(opts) {
    fsCurrentOpts = opts;
    const modal = ensureFullscreenModal();
    const isLive = opts.kind === 'live';
    const isPlace = opts.kind === 'place';

    modal.querySelector('#icFsMapTitle').textContent = isLive ? 'Position en temps réel' : (isPlace ? (opts.title || 'Lieu partagé') : 'Position actuelle');
    modal.querySelector('#icFsSheetTitle').textContent = isLive
      ? (opts.statusText || 'Partage de la position…')
      : (isPlace ? (opts.title || 'Lieu partagé') : 'Position GPS partagée');
    const accTxt = opts.accuracy ? '±' + Math.round(Number(opts.accuracy)) + ' m · ' : '';
    modal.querySelector('#icFsSheetSub').textContent = opts.subText || (accTxt + Number(opts.lat).toFixed(5) + ', ' + Number(opts.lng).toFixed(5));
    const dot = modal.querySelector('#icFsSheetDot');
    dot.className = 'ic-fs-sheet-dot' + (isLive ? ' live' : (isPlace ? ' place' : ''));

    const actions = modal.querySelector('#icFsSheetActions');
    actions.innerHTML = '';
    const gmaps = document.createElement('a');
    gmaps.href = 'https://www.google.com/maps?q=' + encodeURIComponent(opts.lat + ',' + opts.lng);
    gmaps.target = '_blank'; gmaps.rel = 'noopener noreferrer';
    gmaps.className = 'ic-fs-action-btn';
    gmaps.innerHTML = SVG_MAP + ' Google Maps';
    actions.appendChild(gmaps);

    const route = document.createElement('a');
    route.href = 'https://www.google.com/maps/dir/?api=1&destination=' + encodeURIComponent(opts.lat + ',' + opts.lng);
    route.target = '_blank'; route.rel = 'noopener noreferrer';
    route.className = 'ic-fs-action-btn primary';
    route.innerHTML = SVG_ROUTE + ' Itinéraire';
    actions.appendChild(route);

    if (opts.canStopLive) {
      const stopBtn = document.createElement('button');
      stopBtn.type = 'button';
      stopBtn.className = 'ic-fs-action-btn danger';
      stopBtn.textContent = 'Arrêter';
      stopBtn.addEventListener('click', () => {
        if (typeof window.arreterPartagePositionTempsReel === 'function') window.arreterPartagePositionTempsReel();
        window.fermerCarteInteractive();
      });
      actions.appendChild(stopBtn);
    }

    if (!window.L) {
      const canvas = modal.querySelector('#icFsMapCanvas');
      const delta = 0.005;
      const bbox = [opts.lng - delta, opts.lat - delta, opts.lng + delta, opts.lat + delta].map(v => v.toFixed(6)).join('%2C');
      canvas.innerHTML = '<iframe title="Carte" style="width:100%;height:100%;border:0" src="https://www.openstreetmap.org/export/embed.html?bbox=' + bbox + '&layer=mapnik&marker=' + encodeURIComponent(opts.lat + ',' + opts.lng) + '"></iframe>';
      return;
    }

    const canvas = modal.querySelector('#icFsMapCanvas');
    const mode = getLayerMode();
    syncLayerMenuUI(mode);

    if (!fsMap) {
      canvas.innerHTML = '';
      fsMap = window.L.map(canvas, {
        center: [opts.lat, opts.lng],
        zoom: 17,
        zoomControl: false,
        attributionControl: true
      });
      applyFullscreenLayer(mode);
    } else {
      fsMap.setView([opts.lat, opts.lng], Math.max(fsMap.getZoom(), 16), { animate: true });
    }

    if (fsMarker) { try { fsMap.removeLayer(fsMarker); } catch (_) {} fsMarker = null; }
    if (fsCircle) { try { fsMap.removeLayer(fsCircle); } catch (_) {} fsCircle = null; }

    if (isPlace) {
      fsMarker = window.L.marker([opts.lat, opts.lng], { icon: makePlaceDivIcon() }).addTo(fsMap);
    } else {
      const radius = Math.min(350, Math.max(18, Number(opts.accuracy) || 35));
      fsCircle = window.L.circle([opts.lat, opts.lng], {
        radius,
        color: '#2563eb',
        weight: 2,
        opacity: 0.55,
        fillColor: '#3b82f6',
        fillOpacity: 0.18
      }).addTo(fsMap);
      fsMarker = window.L.marker([opts.lat, opts.lng], {
        icon: makeAvatarDivIcon(opts.photo || '', opts.nom || 'C', isLive)
      }).addTo(fsMap);
    }

    setTimeout(() => { try { fsMap.invalidateSize(false); } catch (_) {} }, 120);
  }

  window.ouvrirCarteInteractive = function (opts) {
    if (!opts || !Number.isFinite(Number(opts.lat)) || !Number.isFinite(Number(opts.lng))) return;
    const modal = ensureFullscreenModal();
    modal.classList.remove('cache');
    updateFullscreenContent({
      ...opts,
      lat: Number(opts.lat),
      lng: Number(opts.lng)
    });
  };

  window.fermerCarteInteractive = function () {
    if (fsModal) {
      fsModal.classList.add('cache');
      fsModal.querySelector('#icFsLayersMenu')?.classList.add('cache');
    }
    fsCurrentOpts = null;
  };

  // Override live location modal to use the fullscreen Leaflet viewer
  const origOuvrirLive = window.ouvrirCarteTempsReel;
  window.ouvrirCarteTempsReel = function () {
    try {
      const rows = (typeof activeLiveRows !== 'undefined' && Array.isArray(activeLiveRows)) ? activeLiveRows : [];
      if (!rows.length) {
        if (typeof origOuvrirLive === 'function') origOuvrirLive();
        return;
      }
      const uid = typeof uidCompteActif === 'function' ? uidCompteActif() : '';
      const target = rows.find(r => r.user_id !== uid) || rows[0];
      const isMine = target.user_id === uid;
      const restMs = Math.max(0, new Date(target.expires_at).getTime() - Date.now());
      const restMin = Math.max(1, Math.ceil(restMs / 60000));
      const av = getSenderAvatar(isMine);
      window.ouvrirCarteInteractive({
        lat: Number(target.latitude),
        lng: Number(target.longitude),
        accuracy: Math.round(Number(target.accuracy || 15)),
        kind: 'live',
        title: 'Position en temps réel',
        statusText: isMine ? 'Partage de votre position…' : ('Position en direct · ' + (av.nom || 'Contact')),
        subText: restMin + ' min restantes · ±' + Math.round(Number(target.accuracy || 15)) + ' m',
        photo: av.photo,
        nom: av.nom,
        canStopLive: rows.some(r => r.user_id === uid)
      });
    } catch (_) {
      if (typeof origOuvrirLive === 'function') origOuvrirLive();
    }
  };

  window.fermerCarteTempsReel = function () {
    window.fermerCarteInteractive();
    document.getElementById('popupCarteTempsReel')?.classList.add('cache');
  };

  // Upgrade any existing mini-cards when Leaflet finishes loading
  function scanAndUpgradeCards() {
    if (!window.L) return;
    document.querySelectorAll('.carte-position-message').forEach(carte => {
      const apercu = carte.querySelector('.apercu-carte-position');
      if (!apercu || apercu.dataset.icLfMounted === '1') return;
      const lat = Number(carte.dataset.icLat);
      const lng = Number(carte.dataset.icLng);
      if (!Number.isFinite(lat) || !Number.isFinite(lng)) return;
      const kind = carte.dataset.icKind || 'current';
      const accuracy = Number(carte.dataset.icAccuracy) || null;
      const isMoi = carte.dataset.icMoi === '1';
      mountMiniLeaflet(apercu, { lat, lng, kind, accuracy, isMoi });
    });
  }
  setTimeout(scanAndUpgradeCards, 700);
  setTimeout(scanAndUpgradeCards, 2000);
})();


/* === MENU ⋮ DES PUBLICATIONS DE CANAL (?v=20261219d) === */
window.fermerMenusPostsCanal = function () {
  document.querySelectorAll('.canal-post-menu-pop').forEach(m => m.classList.add('cache'));
};
window.basculerMenuPostCanal = function (btn, ev) {
  if (ev) { ev.stopPropagation(); ev.preventDefault(); }
  const wrap = btn && btn.closest('.canal-post-menu-wrap');
  const pop = wrap && wrap.querySelector('.canal-post-menu-pop');
  if (!pop) return;
  const wasHidden = pop.classList.contains('cache');
  window.fermerMenusPostsCanal();
  if (wasHidden) pop.classList.remove('cache');
};
document.addEventListener('click', (e) => {
  if (!e.target.closest('.canal-post-menu-wrap')) window.fermerMenusPostsCanal();
});

// Suivi automatique de la taille des vidéos lues (Canaux & Discussions)
(function(){
  if (window.__dbVideoDataHook) return;
  window.__dbVideoDataHook = true;
  document.addEventListener('loadedmetadata', function(ev) {
    const v = ev && ev.target;
    if (!v || v.tagName !== 'VIDEO') return;
    const src = v.currentSrc || v.src || '';
    if (!src || src.startsWith('blob:') || src.startsWith('data:')) return;
    try {
      const cache = typeof lireCacheTaillesMedias === 'function' ? lireCacheTaillesMedias() : {};
      if (cache[src] > 0) return;
      fetch(src, { method: 'HEAD' }).then(r => {
        const len = Number(r.headers.get('content-length') || 0);
        if (len > 0 && typeof sauverTailleMediaCache === 'function') sauverTailleMediaCache(src, len);
      }).catch(() => {});
    } catch (_) {}
  }, true);
})();

/* === DJELIBOX : SÉQUESTRE, CODE PIN 6 CHIFFRES & LITIGES COMMANDES === */
window.formaterTxRefCommande = function(order) {
  if (order && order.tx_ref) return String(order.tx_ref);
  const raw = String(order?.id || '').replace(/-/g, '').toUpperCase().slice(0, 10);
  return 'DJB-' + (raw || '000000');
};
window.libelleStatutSequestre = function(status) {
  const s = String(status || 'held').toLowerCase();
  if (s === 'released') return 'Fonds libérés';
  if (s === 'disputed') return 'En litige (gelé)';
  if (s === 'refunded') return 'Remboursée';
  return 'Payée (argent bloqué)';
};
window.validerCodePinCommande = async function(orderId, pinInputId) {
  const inp = pinInputId ? document.getElementById(pinInputId) : null;
  const pin = String(inp?.value || '').trim();
  if (!/^\d{6}$/.test(pin)) {
    if (typeof afficherToastDjeli === 'function') afficherToastDjeli('Saisis le code PIN à 6 chiffres du client.');
    return false;
  }
  try {
    const res = await window.ivoireDataSync?.verifyShopOrderPin?.(orderId, pin);
    if (res && res.ok) {
      if (typeof afficherToastDjeli === 'function') afficherToastDjeli('Livraison confirmée ! Fonds débloqués sur ton solde.');
      if (typeof chargerPortefeuilleProfil === 'function') { try { chargerPortefeuilleProfil(); } catch (_) {} }
      return true;
    }
    if (typeof afficherToastDjeli === 'function') afficherToastDjeli(res?.error || 'Code PIN incorrect.');
    return false;
  } catch (e) {
    const msgErr = (e && (e.message || e.error_description || e.details)) ? String(e.message || e.error_description || e.details) : 'Vérification serveur indisponible.';
    if (typeof afficherToastDjeli === 'function') afficherToastDjeli('Erreur serveur PIN : ' + msgErr);
    return false;
  }
};
window.soumettreLitigeClient = async function(orderId) {
  const inp = document.getElementById('litigeTxt_' + orderId);
  const reason = String(inp?.value || '').trim();
  if (!reason) {
    if (typeof afficherToastDjeli === 'function') afficherToastDjeli('Décris brièvement le problème avant d’envoyer.');
    return;
  }
  const ok = await window.ouvrirLitigeCommande(orderId, reason);
  if (ok && typeof ouvrirMesCommandesClient === 'function') ouvrirMesCommandesClient();
};
window.ouvrirLitigeCommande = async function(orderId, reason) {
  try {
    const res = await window.ivoireDataSync?.openShopOrderDispute?.(orderId, reason || 'Colis non conforme ou non reçu');
    if (res && res.ok) {
      if (typeof afficherToastDjeli === 'function') afficherToastDjeli('Litige ouvert : paiement gelé jusqu’à décision admin.');
      return true;
    }
    if (typeof afficherToastDjeli === 'function') afficherToastDjeli(res?.error || 'Impossible d’ouvrir le litige.');
    return false;
  } catch (e) {
    const msgErr = (e && (e.message || e.error_description || e.details)) ? String(e.message || e.error_description || e.details) : 'Litige indisponible.';
    if (typeof afficherToastDjeli === 'function') afficherToastDjeli('Erreur serveur litige : ' + msgErr);
    return false;
  }
};

setTimeout(() => { try { rafraichirDevisePartout(); } catch (_) {} }, 250);

async function renouvelerAccesVipCanal() {
  if (!canalActifData) return;
  if (typeof payerAccesCanalVip === 'function') {
    await payerAccesCanalVip();
  } else {
    const btn = document.getElementById('btnPayerAccesVip');
    if (btn) btn.click();
    else afficherToastDjeli('Ouvre la fiche VIP du canal pour renouveler ton accès.');
  }
}
window.renouvelerAccesVipCanal = renouvelerAccesVipCanal;

async function demanderSuppressionCompte() {
  const ok = window.confirm(
    'Veux-tu vraiment supprimer ton compte DjeliBox ?\n\n' +
    'Une demande de suppression définitive sera enregistrée et tu seras déconnecté immédiatement.'
  );
  if (!ok) return;
  const etat = document.getElementById('etatSuppressionCompte');
  const uid = typeof uidCompteActif === 'function' ? uidCompteActif() : '';
  const email = document.getElementById('inputEmail')?.value || '';
  try {
    if (window.ivoireSupabase?.from && uid) {
      await window.ivoireSupabase.from('support_tickets').insert({
        user_id: uid,
        subject: 'Demande de suppression de compte',
        message: `L’utilisateur ${email || uid} a demandé la suppression définitive de son compte DjeliBox depuis Profil → Sécurité du compte.`,
        status: 'open'
      });
    }
  } catch (_) {}
  if (etat) etat.textContent = 'Demande enregistrée. Déconnexion en cours…';
  try { localStorage.clear(); } catch (_) {}
  setTimeout(() => {
    try { if (typeof deconnexion === 'function') deconnexion(); else location.reload(); }
    catch (_) { location.reload(); }
  }, 700);
}
window.demanderSuppressionCompte = demanderSuppressionCompte;

async function envoyerTicketSupportAide() {
  const sujetEl = document.getElementById('supportAideSujet');
  const msgEl = document.getElementById('supportAideMessage');
  const btn = document.getElementById('btnEnvoyerSupportAide');
  const etat = document.getElementById('etatSupportAide');
  const subject = (sujetEl?.value || 'Assistance générale').trim();
  const message = (msgEl?.value || '').trim();
  if (!message || message.length < 5) {
    if (etat) etat.textContent = 'Décris ton souci en quelques mots avant d’envoyer.';
    return;
  }
  const uid = typeof uidCompteActif === 'function' ? uidCompteActif() : '';
  if (!window.ivoireSupabase?.from || !uid) {
    if (etat) etat.textContent = 'Connecte-toi pour envoyer un message au support.';
    return;
  }
  if (btn) btn.disabled = true;
  if (etat) etat.textContent = 'Envoi en cours…';
  try {
    const { error } = await window.ivoireSupabase.from('support_tickets').insert({
      user_id: uid,
      subject,
      message,
      status: 'open'
    });
    if (error) throw error;
    if (msgEl) msgEl.value = '';
    if (etat) etat.textContent = 'Message envoyé au support. Nous te répondrons dès que possible.';
  } catch (e) {
    if (etat) etat.textContent = 'Envoi impossible pour le moment : ' + (e?.message || 'réessaie plus tard.');
  } finally {
    if (btn) btn.disabled = false;
  }
}
window.envoyerTicketSupportAide = envoyerTicketSupportAide;

// ===== BULLE D'APPEL AUTOMATIQUE DANS LA DISCUSSION NORMALE =====
window.ajouterBulleAppelDiscussion = function (info) {
  try {
    if (!info || !info.callId) return;
    if (!Array.isArray(mesChats)) return;
    const callKey = 'call-' + String(info.callId);
    const otherUid = String(info.otherUid || '');
    const chatId = String(info.chatId || '');
    let idx = -1;
    if (chatId) {
      idx = mesChats.findIndex(c => c && String(c.id || c.chatId || '') === chatId);
    }
    if (idx < 0 && otherUid) {
      idx = mesChats.findIndex(c => c && !c.estGroupe && !c.estNotePerso && (String(c.uid || '') === otherUid || String(c.contactUid || '') === otherUid || String(c.peerUid || '') === otherUid));
    }
    if (idx < 0 && typeof discussionActive === 'number' && discussionActive >= 0 && mesChats[discussionActive] && !mesChats[discussionActive].estGroupe) {
      idx = discussionActive;
    }
    if (idx < 0) return;
    const chat = mesChats[idx];
    if (!Array.isArray(chat.messages)) chat.messages = [];
    if (chat.messages.some(m => m && m.callKey === callKey)) return;

    const isVid = String(info.callType || '').toLowerCase() === 'video';
    const dur = Math.max(0, Number(info.durationSeconds) || 0);
    const st = String(info.status || '').toLowerCase();
    const isOut = info.direction === 'sortant';
    const ico = isVid ? '🎥' : '📞';
    let label = ico + ' Appel ' + (isVid ? 'vidéo' : 'vocal');
    if (st === 'rejected') {
      label += isOut ? ' — Refusé' : ' manqué';
    } else if (st === 'missed' || dur === 0) {
      label += isOut ? ' — Sans réponse' : ' manqué';
    } else {
      const m = Math.floor(dur / 60), s = dur % 60;
      label += ' — ' + String(m).padStart(2, '0') + ':' + String(s).padStart(2, '0');
    }

    const msgObj = {
      id: callKey,
      callKey,
      texte: label,
      type: 'text',
      moi: isOut,
      auteur: isOut ? 'moi' : 'autre',
      lu: isOut,
      heure: typeof heureMaintenant === 'function' ? heureMaintenant() : new Date().toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' }),
      timestamp: Date.now(),
      statut: isOut ? 'envoye' : 'recu'
    };
    chat.messages.push(msgObj);
    chat.dernier = label;
    chat.dernierMessage = label;
    chat.heure = msgObj.heure;
    chat.lastTimestamp = msgObj.timestamp;
    chat.updatedAt = msgObj.timestamp;
    if (typeof sauvegarderChats === 'function') sauvegarderChats();
    if (typeof afficherChats === 'function') afficherChats();
    if (typeof discussionActive === 'number' && discussionActive === idx && typeof afficherMessages === 'function') {
      afficherMessages();
      const mb = document.getElementById('messagesBox');
      if (mb) mb.scrollTop = mb.scrollHeight;
    }
    if (isOut && window.ivoireDataSync?.enabled && typeof window.ivoireDataSync.sendMessage === 'function') {
      const targetChatId = String(chat.id || chat.chatId || chatId || '');
      const myUid = typeof uidCompteActif === 'function' ? uidCompteActif() : '';
      if (targetChatId && myUid && /^[0-9a-f-]{20,}$/i.test(targetChatId)) {
        window.ivoireDataSync.sendMessage(targetChatId, {
          authorUid: myUid,
          type: 'text',
          text: label,
          durationSeconds: dur
        }).catch(() => {});
      }
    }
  } catch (_) {}
};

// ===== RÉPONSE RAPIDE DEPUIS LA NOTIFICATION ANDROID =====
if (navigator.serviceWorker && typeof navigator.serviceWorker.addEventListener === 'function') {
  navigator.serviceWorker.addEventListener('message', async (ev) => {
    const data = ev?.data || {};
    if (data.type !== 'ivoirechat_quick_reply' || !data.chatId || !String(data.text || '').trim()) return;
    try {
      const uid = typeof uidCompteActif === 'function' ? uidCompteActif() : '';
      if (!uid || !window.ivoireDataSync?.sendMessage) return;
      await window.ivoireDataSync.sendMessage(String(data.chatId), {
        authorUid: uid,
        type: 'text',
        text: String(data.text).trim()
      });
      if (typeof chargerDonneesCloud === 'function') chargerDonneesCloud(uid).catch(() => {});
    } catch (_) {}
  });
}


// ===== DjeliBox68 : Verrouillage définitif pays & devise (Boutique / Canal / Retrait) =====
const DJELI_LOCK_COUNTRY_KEY = 'djelibox_locked_country';
const DJELI_LOCK_CURRENCY_KEY = 'djelibox_locked_currency';
function djeliLockCountryKey() {
  const u = typeof uidCompteActif === 'function' ? String(uidCompteActif() || '').trim() : '';
  return u ? (DJELI_LOCK_COUNTRY_KEY + ':' + u) : DJELI_LOCK_COUNTRY_KEY;
}
function djeliLockCurrencyKey() {
  const u = typeof uidCompteActif === 'function' ? String(uidCompteActif() || '').trim() : '';
  return u ? (DJELI_LOCK_CURRENCY_KEY + ':' + u) : DJELI_LOCK_CURRENCY_KEY;
}
const DJELI_LOCK_COUNTRY_LABELS = {
  CI: 'Côte d’Ivoire', SN: 'Sénégal', ML: 'Mali', BF: 'Burkina Faso',
  NE: 'Niger', BJ: 'Bénin', TG: 'Togo', GW: 'Guinée-Bissau',
  GN: 'Guinée', CM: 'Cameroun', CD: 'RD Congo', GA: 'Gabon',
  CG: 'Congo', GH: 'Ghana', NG: 'Nigeria', MA: 'Maroc',
  FR: 'France', INTL: 'International / Diaspora'
};
const DJELI_LOCK_COUNTRY_FLAGS = {
  CI: '🇨🇮', SN: '🇸🇳', ML: '🇲🇱', BF: '🇧🇫',
  NE: '🇳🇪', BJ: '🇧🇯', TG: '🇹🇬', GW: '🇬🇼',
  GN: '🇬🇳', CM: '🇨🇲', CD: '🇨🇩', GA: '🇬🇦',
  CG: '🇨🇬', GH: '🇬🇭', NG: '🇳🇬', MA: '🇲🇦',
  FR: '🇫🇷', INTL: '🌍'
};
let _djeliPendingLockCallback = null;

function getPaysVerrouilleDjeli() {
  try {
    const prof = (window.ivoireSupabase && window.ivoireSupabase.currentProfile) || null;
    const ck = djeliLockCountryKey();
    const curk = djeliLockCurrencyKey();
    if (prof) {
      if (prof.country && String(prof.country).trim()) {
        const c = String(prof.country).trim().toUpperCase();
        localStorage.setItem(ck, c);
        const cur = prof.account_currency ? String(prof.account_currency).toUpperCase() : devisePourPaysDjeli(c);
        localStorage.setItem(curk, cur);
        return c;
      }
      // Nouveau compte sans pays verrouillé côté serveur : ne jamais hériter d'un autre compte
      localStorage.removeItem(ck);
      localStorage.removeItem(curk);
      return '';
    }
    return String(localStorage.getItem(ck) || '').trim().toUpperCase();
  } catch (_) { return ''; }
}
function getDeviseVerrouilleeDjeli() {
  const c = getPaysVerrouilleDjeli();
  if (!c) return '';
  try {
    const cur = String(localStorage.getItem(djeliLockCurrencyKey()) || '').toUpperCase();
    if (cur === 'XOF' || cur === 'GNF' || cur === 'USD') return cur;
  } catch (_) {}
  return devisePourPaysDjeli(c);
}
function estPaysVerrouilleDjeli() {
  return !!getPaysVerrouilleDjeli();
}
function libelleDeviseDjeli(code) {
  if (code === 'GNF') return 'GNF (Franc guinéen)';
  if (code === 'USD') return 'USD ($ — Dollar américain)';
  return 'FCFA (XOF — Zone UEMOA)';
}
function majApercuVerrouPaysDjeli() {
  const sel = document.getElementById('lockCountrySelect');
  const box = document.getElementById('lockCurrencyPreview');
  if (!sel || !box) return;
  const code = sel.value;
  if (!code) {
    box.innerHTML = 'Devise attribuée automatiquement : <b>—</b>';
    return;
  }
  const cur = devisePourPaysDjeli(code);
  const flag = DJELI_LOCK_COUNTRY_FLAGS[code] || '🌍';
  const nom = DJELI_LOCK_COUNTRY_LABELS[code] || code;
  box.innerHTML = flag + ' <b>' + nom + '</b> &rarr; devise définitive : <b>' + libelleDeviseDjeli(cur) + '</b>';
}
function ouvrirModalVerrouPaysDjeli(actionLabel, onSuccess) {
  _djeliPendingLockCallback = (typeof onSuccess === 'function') ? onSuccess : null;
  const modal = document.getElementById('modalVerrouPaysDjeli');
  if (!modal) return;
  const hint = document.getElementById('lockCountryActionHint');
  if (hint) hint.textContent = 'Requis avant : ' + (actionLabel || 'cette action');
  const sel = document.getElementById('lockCountrySelect');
  if (sel) sel.value = '';
  const chk = document.getElementById('lockCountryConfirmCheck');
  if (chk) chk.checked = false;
  const err = document.getElementById('lockCountryError');
  if (err) { err.style.display = 'none'; err.textContent = ''; }
  majApercuVerrouPaysDjeli();
  modal.classList.remove('cache');
}
function fermerModalVerrouPaysDjeli() {
  const modal = document.getElementById('modalVerrouPaysDjeli');
  if (modal) modal.classList.add('cache');
  _djeliPendingLockCallback = null;
}
async function confirmerVerrouPaysDjeli() {
  const sel = document.getElementById('lockCountrySelect');
  const chk = document.getElementById('lockCountryConfirmCheck');
  const err = document.getElementById('lockCountryError');
  const btn = document.getElementById('btnConfirmerVerrouPays');
  const code = sel ? sel.value.trim().toUpperCase() : '';
  const showErr = (m) => { if (err) { err.textContent = m; err.style.display = 'block'; } };
  if (!code) return showErr('Choisis ton pays pour continuer.');
  if (!chk || !chk.checked) return showErr('Coche la case pour confirmer que ce choix est définitif.');
  if (err) { err.style.display = 'none'; err.textContent = ''; }
  if (btn) { btn.disabled = true; btn.textContent = 'Verrouillage...'; }
  try {
    let res = { country: code, account_currency: devisePourPaysDjeli(code) };
    if (typeof window.djeliLockMyCountry === 'function') {
      res = await window.djeliLockMyCountry(code);
    }
    const lockedCode = String(res.country || code).toUpperCase();
    const lockedCur = String(res.account_currency || devisePourPaysDjeli(lockedCode)).toUpperCase();
    localStorage.setItem(djeliLockCountryKey(), lockedCode);
    localStorage.setItem(djeliLockCurrencyKey(), lockedCur);
    localStorage.setItem(typeof DEVISE_AFFICHAGE_KEY !== 'undefined' ? DEVISE_AFFICHAGE_KEY : 'djelibox_display_currency', lockedCur);
    if (window.ivoireSupabase && window.ivoireSupabase.currentProfile) {
      window.ivoireSupabase.currentProfile.country = lockedCode;
      window.ivoireSupabase.currentProfile.account_currency = lockedCur;
    }
    appliquerVerrouPaysPartout();
    const cb = _djeliPendingLockCallback;
    fermerModalVerrouPaysDjeli();
    if (typeof afficherToast === 'function') {
      afficherToast((DJELI_LOCK_COUNTRY_FLAGS[lockedCode] || '') + ' Pays verrouillé : ' + (DJELI_LOCK_COUNTRY_LABELS[lockedCode] || lockedCode) + ' (' + lockedCur + ')');
    }
    if (typeof cb === 'function') cb();
  } catch (e) {
    showErr((e && e.message) ? e.message : 'Impossible de verrouiller le pays.');
  } finally {
    if (btn) { btn.disabled = false; btn.textContent = 'Confirmer et verrouiller'; }
  }
}
function demanderVerrouPaysSiNecessaire(actionLabel, onSuccess) {
  if (estPaysVerrouilleDjeli()) {
    appliquerVerrouPaysPartout();
    return true;
  }
  ouvrirModalVerrouPaysDjeli(actionLabel, onSuccess);
  return false;
}
function appliquerVerrouPaysPartout() {
  const code = getPaysVerrouilleDjeli();
  if (!code) {
    ['profilDeviseSelect', 'walletDeviseSelect', 'proDeviseInput', 'walletWithdrawCountry', 'proPaysInput'].forEach(id => {
      const el = document.getElementById(id);
      if (el) { el.disabled = false; el.title = ''; }
    });
    return;
  }
  const cur = getDeviseVerrouilleeDjeli();
  const label = DJELI_LOCK_COUNTRY_LABELS[code] || code;
  // La devise d'affichage reste libre ; seul l'argent réel est verrouillé
  ['proDeviseInput'].forEach(id => {
    const el = document.getElementById(id);
    if (!el) return;
    el.value = cur;
    el.disabled = true;
    el.title = 'Devise verrouillée définitivement sur votre compte (' + label + ')';
  });
  // Verrouiller le sélecteur de pays des retraits
  const wCountry = document.getElementById('walletWithdrawCountry');
  if (wCountry) {
    wCountry.value = code;
    wCountry.disabled = true;
    wCountry.title = 'Pays verrouillé définitivement pour les retraits';
  }
  // Verrouiller le pays de la boutique pro (drapeau produit garanti identique)
  const pPays = document.getElementById('proPaysInput');
  if (pPays) {
    for (let i = 0; i < pPays.options.length; i++) {
      const opt = pPays.options[i];
      if (opt.value && devisePourPaysDjeli(opt.value) === cur && opt.value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().includes(label.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().split(' ')[0])) {
        pPays.value = opt.value;
        break;
      }
    }
    pPays.disabled = true;
    pPays.title = 'Pays verrouillé définitivement sur votre compte';
  }
  // Verrouiller le sélecteur de région du canal
  const cPays = null; // le pays d'un canal est indépendant du compte
  if (cPays) {
    for (let i = 0; i < cPays.options.length; i++) {
      const opt = cPays.options[i];
      if (opt.value && devisePourPaysDjeli(opt.value) === cur) {
        if (opt.value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().includes(label.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().split(' ')[0])) {
          cPays.value = opt.value;
          break;
        }
      }
    }
    cPays.disabled = true;
    cPays.title = 'Pays verrouillé définitivement sur votre compte';
  }
}
window.getPaysVerrouilleDjeli = getPaysVerrouilleDjeli;
window.getDeviseVerrouilleeDjeli = getDeviseVerrouilleeDjeli;
window.estPaysVerrouilleDjeli = estPaysVerrouilleDjeli;
window.majApercuVerrouPaysDjeli = majApercuVerrouPaysDjeli;
window.ouvrirModalVerrouPaysDjeli = ouvrirModalVerrouPaysDjeli;
window.fermerModalVerrouPaysDjeli = fermerModalVerrouPaysDjeli;
window.confirmerVerrouPaysDjeli = confirmerVerrouPaysDjeli;
window.demanderVerrouPaysSiNecessaire = demanderVerrouPaysSiNecessaire;
window.appliquerVerrouPaysPartout = appliquerVerrouPaysPartout;
document.addEventListener('DOMContentLoaded', () => {
  setTimeout(appliquerVerrouPaysPartout, 800);
});

// ===== Vue "Mes boutiques" puis tableau de bord =====
function afficherVueBoutiquesDjeli(liste) {
  const sec = document.getElementById('reglage-boutique');
  if (!sec) return;
  if (liste && typeof basculerSousOngletPro === 'function') basculerSousOngletPro('infos');
  sec.classList.toggle('vue-liste', !!liste);
  const titre = sec.querySelector('.reglage-header h4');
  if (titre) titre.textContent = liste ? 'Mes boutiques' : 'Tableau de bord • Boutique principale';
  const det = document.getElementById('proDetailsPrincipale');
  if (det) det.open = !liste;
}
function retourBoutiquesDjeli() {
  const sec = document.getElementById('reglage-boutique');
  if (sec && !sec.classList.contains('vue-liste')) afficherVueBoutiquesDjeli(true);
  else fermerRubriqueProfil();
}
window.afficherVueBoutiquesDjeli = afficherVueBoutiquesDjeli;
window.retourBoutiquesDjeli = retourBoutiquesDjeli;

// ===== MULTI-BOUTIQUES (public.shops) — DjeliBox75 =====
var mesBoutiquesMultiCache = [];
async function chargerMesBoutiquesMulti() {
  const box = document.getElementById('listeMesBoutiquesMulti');
  if (!box) return;
  const uid = typeof uidCompteActif === 'function' ? uidCompteActif() : '';
  if (!uid || !window.ivoireDataSync?.listMyShops) {
    box.innerHTML = '<small class="reglage-sous-texte">Connecte-toi pour gérer tes boutiques.</small>';
    return;
  }
  try {
    const list = await window.ivoireDataSync.listMyShops(uid);
    mesBoutiquesMultiCache = Array.isArray(list) ? list : [];
    if (!mesBoutiquesMultiCache.length) {
      box.innerHTML = '<small class="reglage-sous-texte">Aucune boutique créée pour le moment. Clique sur <b>+ Créer une boutique</b> ci-dessus.</small>';
      return;
    }
    box.innerHTML = mesBoutiquesMultiCache.map(sh => {
      const flag = (typeof DJELI_LOCK_COUNTRY_FLAGS !== 'undefined' && DJELI_LOCK_COUNTRY_FLAGS[sh.country]) || '🌍';
      const linkS = 'https://ismoss990-web.github.io/IvoireChat/?boutique=' + encodeURIComponent(sh.id);
      return `<article class="carte-commande-pro" style="margin-bottom:8px">
        <div class="cmd-entete">
          <div><b>${flag} ${echapperHTML(sh.name || 'Boutique')}</b><small>${echapperHTML(sh.category || '')} • ${echapperHTML(sh.currency || 'XOF')}${sh.location ? ' • ' + echapperHTML(sh.location) : ''}</small></div>
        </div>
        <div class="cmd-actions" style="flex-wrap:wrap;gap:6px">
          <button type="button" class="btn-mini-action" onclick="ouvrirModalNouvelleBoutique((mesBoutiquesMultiCache||[]).find(x=>String(x.id)==='${echapperHTML(sh.id)}'))">Paramètres</button>
          <button type="button" class="btn-mini-action" onclick="navigator.clipboard?.writeText('${linkS}').then(()=>{if(typeof afficherToastDjeli==='function')afficherToastDjeli('Lien de la boutique copié !');}).catch(()=>prompt('Lien boutique :','${linkS}'))">Copier lien</button>
        </div>
      </article>`;
    }).join('');
  } catch (e) {
    box.innerHTML = '<small style="color:#b45309">Exécute <code>20270101_dj75_multi_boutiques_shops.sql</code> dans Supabase pour activer le multi-boutiques.</small>';
  }
}
window.chargerMesBoutiquesMulti = chargerMesBoutiquesMulti;

function ouvrirModalNouvelleBoutique(shop = null) {
  const m = document.getElementById('popupCreationBoutique');
  if (!m) return;
  document.getElementById('titreModalNouvelleBoutique').textContent = shop ? 'Paramètres de la boutique' : 'Créer une boutique';
  document.getElementById('shopEditId').value = shop?.id || '';
  document.getElementById('shopNameInput').value = shop?.name || '';
  document.getElementById('shopCatInput').value = shop?.category || 'Mode & Beauté';
  document.getElementById('shopPhoneInput').value = shop?.phone || '';
  const cSel = document.getElementById('shopCountryInput');
  if (cSel) {
    cSel.value = shop?.country || (typeof getPaysVerrouilleDjeli === 'function' && getPaysVerrouilleDjeli()) || 'CI';
    cSel.disabled = !!(shop && shop.id);
    cSel.title = (shop && shop.id) ? 'La devise de cette boutique est figée.' : '';
  }
  document.getElementById('shopLocationInput').value = shop?.location || '';
  document.getElementById('shopHoursInput').value = shop?.hours || '';
  document.getElementById('shopDescInput').value = shop?.description || '';
  const etat = document.getElementById('etatNouvelleBoutique');
  if (etat) etat.textContent = '';
  m.classList.remove('cache');
}
window.ouvrirModalNouvelleBoutique = ouvrirModalNouvelleBoutique;

function fermerModalNouvelleBoutique() {
  const m = document.getElementById('popupCreationBoutique');
  if (m) m.classList.add('cache');
}
window.fermerModalNouvelleBoutique = fermerModalNouvelleBoutique;

async function enregistrerNouvelleBoutique() {
  const uid = typeof uidCompteActif === 'function' ? uidCompteActif() : '';
  const editId = String(document.getElementById('shopEditId')?.value || '').trim();
  const name = String(document.getElementById('shopNameInput')?.value || '').trim();
  const category = document.getElementById('shopCatInput')?.value || 'Autre commerce';
  const phone = String(document.getElementById('shopPhoneInput')?.value || '').trim();
  const country = String(document.getElementById('shopCountryInput')?.value || 'CI').trim().toUpperCase();
  const location = String(document.getElementById('shopLocationInput')?.value || '').trim();
  const hours = String(document.getElementById('shopHoursInput')?.value || '').trim();
  const description = String(document.getElementById('shopDescInput')?.value || '').trim();
  const etat = document.getElementById('etatNouvelleBoutique');
  const btn = document.getElementById('btnSauverNouvelleBoutique');
  if (!name) { if (etat) etat.textContent = 'Entre un nom pour ta boutique.'; return; }
  if (!uid || !window.ivoireDataSync?.createShop) { if (etat) etat.textContent = 'Connexion serveur indisponible.'; return; }
  if (btn) btn.disabled = true;
  if (etat) etat.textContent = '';
  try {
    if (editId) {
      await window.ivoireDataSync.updateShop(editId, { name, category, phone, location, hours, description });
      if (typeof afficherToastDjeli === 'function') afficherToastDjeli('Boutique mise à jour !');
    } else {
      await window.ivoireDataSync.createShop(uid, { name, category, phone, country, location, hours, description });
      if (typeof afficherToastDjeli === 'function') afficherToastDjeli('Nouvelle boutique créée !');
    }
    fermerModalNouvelleBoutique();
    await chargerMesBoutiquesMulti();
  } catch (e) {
    if (etat) etat.textContent = 'Erreur : ' + (e?.message || 'impossible d’enregistrer la boutique.');
  } finally {
    if (btn) btn.disabled = false;
  }
}
window.enregistrerNouvelleBoutique = enregistrerNouvelleBoutique;
setTimeout(() => { try { chargerMesBoutiquesMulti(); } catch (_) {} }, 3500);
