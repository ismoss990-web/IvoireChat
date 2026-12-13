# IvoireChat V3 — correctifs notifications et appels

## Modifications intégrées

- Les messages reçus ne créent plus de notification dans la cloche.
- Les compteurs de messages non lus restent gérés dans la liste des Discussions et se basent sur les messages non lus dans Supabase.
- L'ajout d'un membre à un groupe génère une notification persistante avec le nom du groupe, créée côté base de données pour fonctionner même si le membre est hors ligne.
- Les appels terminés ou refusés sont enregistrés une seule fois dans `call_logs` par un déclencheur SQL.
- Un appel entrant non répondu génère une notification persistante pour le destinataire ; un appel refusé reste dans l'historique sans générer une notification de cloche.
- Les notifications distantes conservent leur identifiant Supabase, leur état lu/non lu et leur destination de groupe.
- Les anciennes notifications locales de messages et d'appels transitoires sont écartées lors du chargement pour éviter les doublons avec les événements persistants.
- La table `notifications` est ajoutée à la publication Realtime pour actualiser la cloche sans rechargement.

## Fichiers concernés

- `app-nouveau.js`
- `appels-webrtc.js`
- `supabase-setup.sql`
- `supabase-migration-notifications-appels.sql` (nouveau)
- `README-CONFIGURATION.md`

Les autres fichiers de la V3 sont conservés.

## Mise en service Supabase

Pour un projet déjà existant, exécuter uniquement `supabase-migration-notifications-appels.sql` dans Supabase SQL Editor. Ne pas relancer le script complet d'installation pour cette seule mise à jour.

## Vérifications effectuées

- Vérification syntaxique JavaScript avec `node --check` sur les trois fichiers JavaScript.
- Vérification de l'intégrité de l'archive ZIP.
- Les appels audio/vidéo réels, les événements Realtime et la migration SQL doivent encore être testés dans le projet Supabase avec deux comptes.


## Correctif complémentaire — notifications d'appels entrants
- Un appel entrant refusé (`rejected`) crée maintenant une notification persistante pour le destinataire.
- Un appel entrant terminé sans réponse, sans durée et sans réponse WebRTC (`ended`) continue de créer une notification.
- Les appels sortants refusés/annulés ne créent pas de notification chez l'appelant.
- L'enregistrement dans `call_logs` reste effectué une seule fois par le déclencheur SQL ; aucun second mécanisme JavaScript n'a été ajouté.
- Les notifications de messages ordinaires restent distinctes des notifications de cloche.
