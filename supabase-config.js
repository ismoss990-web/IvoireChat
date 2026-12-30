// ===== CONFIGURATION SUPABASE & QUOTAS DJELIBOX =====
// Remplis SUPABASE_URL et SUPABASE_ANON_KEY depuis ton tableau de bord Supabase :
// Paramètres du projet (Settings) -> API -> Project URL et Project API keys (anon public)

window.IVOIRECHAT_CONFIG = {
  SUPABASE_URL: "https://ytygsafphvowblfdghch.supabase.co",
  SUPABASE_ANON_KEY: "sb_publishable_fPBOXd7FzyxkoYFa9CT1IQ_X8P9sY3F",

  // Domaines autorisés à se connecter à ton projet Supabase
  ALLOWED_HOSTS: ["ismoss990-web.github.io", "localhost", "127.0.0.1"],

  // Limite d'utilisateurs au démarrage pour protéger les quotas gratuits
  VAPID_PUBLIC_KEY: "BO55KgTtg3bfJagTGK7wiHOPyl5m1HPC--lTzhKsOnKIbAdm6Q7chLDpeD0rDdAT1G02nr-DoNpX32mpBTRJIn0",

  MAX_USERS: 5000,

  // Garde-fous pour rester sous le quota gratuit Supabase (500 Mo BDD, 1 Go Storage, 5 Go bande passante/mois)
  QUOTAS: {
    MAX_MESSAGES_PAR_CHARGEMENT: 60,
    MAX_LONGUEUR_MESSAGE: 4000,
    MAX_PHOTO_MO: 5,
    MAX_AUDIO_MO: 5,
    MAX_VIDEO_MO: 20,
    MAX_DOC_MO: 10,
    INTERVALLE_POSITION_TEMPS_REEL_MS: 10000,
    DUREE_POSITION_TEMPS_REEL_MINUTES: 30
  },

  // Serveurs STUN (gratuits) (les identifiants TURN viennent de la fonction turn-credentials)
  ICE_SERVERS: [
    {
      urls: [
        "stun:stun.relay.metered.ca:80",
        "stun:stun.cloudflare.com:3478",
        "stun:stun.l.google.com:19302",
        "stun:stun1.l.google.com:19302"
      ]
    }
  ]
};
