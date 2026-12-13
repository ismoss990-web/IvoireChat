# Guide de mise en route rapide — IvoireChat (Supabase)

## 1. Créer le projet Supabase (Gratuit, sans carte bancaire)
1. Va sur [https://supabase.com](https://supabase.com) et crée un compte gratuit.
2. Clique sur **New Project**, donne un nom (`IvoireChat`) et choisis une région proche (ex. Europe / West EU).
3. Une fois le projet prêt, ouvre **SQL Editor** dans le menu de gauche, clique sur **New Query**, colle tout le contenu du fichier `supabase-setup.sql` et clique sur **Run**.

## 2. Configurer l'application web
1. Dans Supabase, va dans **Project Settings → API**.
2. Copie **Project URL** et **anon public key**.
3. Ouvre `supabase-config.js` et remplace `SUPABASE_URL` et `SUPABASE_ANON_KEY`.

## 3. Activer la connexion Google (Gmail)
1. Dans Supabase, va dans **Authentication → Providers → Google** et active-le avec tes identifiants OAuth Google Cloud.
2. Dans **Authentication → URL Configuration**, ajoute l'URL de ton site (ex. `https://ton-site.vercel.app` ou `http://localhost:5500`) dans **Site URL** et **Redirect URLs**.

## 4. Appels vidéo (STUN / TURN)
- Par défaut, **STUN** est déjà configuré gratuitement (`stun.cloudflare.com` et `stun.l.google.com`).
- Si certains utilisateurs sont derrière un réseau mobile ou d'entreprise très strict, ajoute un serveur **TURN gratuit** (Cloudflare Realtime 1 To/mois gratuit ou Metered Open Relay 20 Go/mois gratuit) dans `ICE_SERVERS` dans `supabase-config.js`.

## 5. Limite de 600 utilisateurs et quotas gratuits
- La limite est verrouillée à **600 utilisateurs** côté serveur dans PostgreSQL (`app_settings` + trigger `trg_enforce_max_users`). Quand tu voudras passer à plus de 600 utilisateurs, il suffira de modifier la valeur `max_users` dans la table `app_settings` sur Supabase.
- Les messages chargés sont limités aux 40 derniers par discussion, les photos sont compressées automatiquement avant envoi, et les fichiers sont plafonnés (2 Mo photo, 3 Mo audio, 5 Mo doc, 10 Mo vidéo) pour rester sous les quotas gratuits.


## 6. Menus de discussion et de messages
La version mise à jour relie les actions des menus à Supabase : modification et suppression globale des messages, masquage personnel synchronisé, favoris, réponses liées, épinglage, archivage, notifications silencieuses, blocage et signalement. Les médias/liens/documents sont affichés depuis la discussion ouverte.

**Important :** après remplacement des fichiers, ouvre Supabase → SQL Editor et exécute le fichier `supabase-setup.sql` mis à jour. Il ajoute les colonnes `reactions` et `reply_to`, ainsi que les tables personnelles de masquage et de blocage et leurs règles RLS. Le script est prévu pour être relancé sans recréer les tables déjà présentes. Ne supprime pas les tables existantes.

Les actions qui touchent le serveur nécessitent une session connectée et les nouvelles tables SQL. Si une politique RLS bloque une action, l'application affiche désormais l'erreur au lieu de faire croire que l'action a réussi.

## 7. Correctifs de l’historique des appels et des notifications
Cette version corrige le classement des appels selon leur sens et leur résultat : un appel sortant reste dans **Sortants**, même sans réponse ou s'il est refusé ; un appel entrant refusé ou sans réponse apparaît dans **Manqués**. Les appels terminés avec réponse restent dans **Entrants** ou **Sortants** selon leur sens.

La lecture individuelle et « Tout lire » des notifications est maintenant confirmée par Supabase avant de mettre à jour l'état local. Les identifiants des notifications distantes utilisent le même format dans le chargement initial et l'écoute en temps réel, afin que l'état « lu » reste cohérent après actualisation ou reconnexion.

**Aucune modification de structure SQL n'est nécessaire pour ces correctifs.** Le fichier `supabase-setup.sql` est conservé à l'identique par rapport au ZIP précédent. Si tu l'as déjà exécuté dans ton projet Supabase, ne le réexécute pas pour cette mise à jour.


## 6. Mise à jour V3 — notifications et historique des appels

Pour un projet Supabase déjà créé et utilisé, **ne relance pas tout `supabase-setup.sql` uniquement pour cette mise à jour**.

1. Ouvre `supabase-migration-notifications-appels.sql`.
2. Dans Supabase, ouvre **SQL Editor → New query**.
3. Colle le contenu complet de ce fichier et exécute-le une seule fois.
4. Cette migration ajoute les notifications d'ajout à un groupe, l'enregistrement serveur des appels terminés et les notifications d'appels entrants manqués. Elle active aussi le temps réel sur la table `notifications`.
5. Elle est additive : elle ne supprime ni les conversations, ni les messages, ni les profils, ni les notifications existantes.

La table `notifications` existait déjà dans le schéma V3 ; cette mise à jour ajoute les déclencheurs nécessaires. Les messages reçus restent uniquement dans **Discussions** et leurs compteurs de non-lus. Ils ne créent plus d'entrée dans la cloche.

Pour une nouvelle installation, le fichier complet `supabase-setup.sql` contient également ces ajouts.
