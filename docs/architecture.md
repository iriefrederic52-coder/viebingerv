# Architecture et décisions techniques

Document destiné aux mainteneurs et à la CRA. Il décrit les choix structurants, les flux
métier et les points d’extension.

---

## 1. Vue d’ensemble

```
Navigateur (PWA)
   │  HTML / Server Actions
   ▼
Next.js 16 — App Router (Vercel)
   ├── Site public            app/(site)
   ├── Espaces authentifiés   app/(espace), app/arbitre, app/candidat
   ├── Administration         app/admin
   ├── Server Actions         app/actions/*
   └── API                    app/api/documents/[id], app/api/tasks/reminders
   │
   ├── pg (pooler 6543) ───── PostgreSQL Supabase
   └── REST Storage ───────── bucket privé « documents » (public/ et private/)
```

L’application n’a besoin que d’un projet Supabase (base + stockage) et d’un hébergeur Node
compatible avec Next.js (Vercel par défaut).

### Pourquoi Next.js + PostgreSQL Supabase

- Un seul déploiement Node pour le rendu, les actions serveur et l’API.
- PostgreSQL gère plusieurs instances applicatives sans disque partagé, ce que Vercel exige.
- Le schéma est lisible et versionnable dans `db/schema.sql`.
- Supabase Storage remplace le système de fichiers, non persistant sur Vercel.
- La couche `lib/db.js` conserve volontairement la forme `db.prepare(...).get/all/run`
  (désormais asynchrone) pour limiter les changements dans le code métier.
- `SUPABASE_SERVICE_ROLE_KEY` reste strictement côté serveur ; le navigateur n’y accède
  jamais. Les policies RLS de Supabase sont refusées par défaut : l’application contrôle
  elle-même chaque accès.

---

## 2. Modèle de rôles

### Rôles de compte (`users.role`)

- `candidate` : consulte son dossier, écrit à la CRA.
- `referee` : accède aux désignations après validation.
- `admin` : accède à l’administration selon `admin_role`.

### Rôles administratifs (`users.admin_role`)

- `super_admin` : permission `*`.
- `designations` : rencontres, désignations, remplacements, scores, conversations arbitres.
- `communication` : publications, contact, annonces, conversations générales.
- `members` : comptes, candidatures, fonctions, grades, conversations candidats/arbitres.

La matrice fait foi dans `lib/permissions.js`. Les pages appellent `requireAdmin(permission)`
et les actions refont le contrôle avec `can()`. Un rôle inconnu est refusé.

### Fonction ≠ rôle

`central` et `assistant` sont des **fonctions d’arbitrage** (`users.referee_function` et
`designations.referee_role`). Elles ne donnent aucun droit supplémentaire. Elles sont
attribuées par la CRA, jamais par l’inscription ni par l’arbitre.

### Grades

- `regional` : seuil 14,5/20.
- `ligue` : seuil 15,5/20.
- `federal` : examen FIF sur deux ans, **aucun seuil numérique inventé**.

Les seuils sont affichés à titre informatif ; l’attribution reste une décision de la CRA.

---

## 3. Authentification et sessions

- Mot de passe : `scrypt` avec sel aléatoire (`lib/password.js`).
- Session : jeton aléatoire de 32 octets, seul son SHA-256 est stocké.
- Cookie : `cra_session`, `HttpOnly`, `SameSite=Lax`, `Secure` en production.
- Jeton CSRF par session, transmis dans les formulaires authentifiés (`_csrf`).
- `runAction()` vérifie le CSRF avant d’exécuter l’action et redirige avec un message.
- Les formulaires publics (inscription, contact) reposent sur la protection d’origine des
  Server Actions de Next.js.
- Limitation : 8 échecs de connexion par adresse sur 15 minutes (`login_attempts`).

---

## 4. Candidatures et validation des arbitres

1. Inscription : choix `candidate` ou `referee`.
2. Un compte `referee` est créé avec `membership_status = 'pending'`, sans fonction ni grade.
3. Le candidat dépose un dossier (motivation ≥ 50 caractères, expérience, pièce jointe).
4. Un responsable des membres instruit : `pending`, `accepted` ou `rejected` (+ motif).
5. L’acceptation d’une candidature **ne change pas** le rôle ni le grade.
6. La validation d’un compte arbitre se fait séparément dans « Membres » :
   `membership_status = 'active'` exige une fonction et un grade.
7. Chaque décision crée une notification interne.

Un candidat ne peut jamais s’attribuer une fonction, un grade ou un accès administratif.

---

## 5. Désignations et délais

Flux nominal :

1. La FIF transmet une désignation à la CRA (hors plateforme).
2. Un responsable crée la rencontre, ajoute les arbitres, puis publie.
3. La publication notifie chaque arbitre (`notifications`, lien vers le détail).
4. L’arbitre confirme ou signale une indisponibilité.
5. Un rappel interne est créé à J-3 pour les désignations sans réponse.

Règles codées dans `lib/dates.js` :

| Événement | Règle |
| --- | --- |
| Disponibilités déclaratives | modifiables jusqu’à **J-7** |
| Indisponibilité ordinaire | possible **≥ 48 h** avant le coup d’envoi |
| Urgence | possible **< 48 h** avant le coup d’envoi |
| Réponse après le coup d’envoi | refusée |

Statuts d’une désignation : `pending`, `confirmed`, `unavailable`, `replaced`.
Le remplacement crée une nouvelle désignation liée par `replacement_for_id` ; l’ancienne
passe à `replaced`. Le remplaçant suit exactement les mêmes règles et reçoit une notification.
Les motifs d’indisponibilité tardive/urgente ne sont visibles que par les administrateurs
des désignations et le super-administrateur, via leurs notifications et la fiche de rencontre.

> Le rappel J-3 est calculé dans une fenêtre de 72 h par `createReminders()`. Il est déclenché
> par une tâche externe (`npm run reminders` ou `/api/tasks/reminders` protégé par secret).

---

## 6. Scores

1. Seul l’**arbitre central** désigné, ayant confirmé, peut saisir le score après la rencontre.
2. Le score est enregistré avec `status = 'pending'`.
3. Un administrateur habilité (`scores:review`) approuve ou refuse avec motif.
4. Seuls les scores `approved` liés à une rencontre `published` alimentent `/resultats`.
5. L’historique de l’arbitre n’affiche la valeur du score qu’après approbation ; un score en
   attente est signalé « En validation ».
6. Un score refusé reste privé ; l’arbitre peut le corriger et le soumettre à nouveau.

---

## 7. Messagerie et notifications

- Une conversation appartient à un utilisateur et porte une catégorie :
  `candidate`, `referee` ou `general`.
- L’accès administratif suit `canAccessConversation()` :
  - candidats → `members` / `super_admin` ;
  - arbitres → `members`, `designations` / `super_admin` ;
  - général → `communication` / `super_admin`.
- Les réponses créent une notification pour l’autre partie.
- Les notifications sont internes, avec `channel = 'in_app'` et
  `external_status = 'not_configured'`.
- `dedupe_key` empêche les doublons (publication, rappel, diffusion d’annonce).

### Brancher un canal externe plus tard

Point d’entrée unique : `notifyUser()` dans `lib/notifications.js`.

Contrat recommandé :

```js
// Ne jamais bloquer l’action métier si l’envoi échoue.
const delivery = await deliverExternal({ notification, user });
// delivery = { status: "sent" | "failed" | "not_configured", providerId?: string }
// Mettre à jour notifications.external_status et journaliser le résultat.
```

Exigences :

- consentement et base légale ;
- idempotence via `dedupe_key` ;
- journalisation du prestataire et du résultat ;
- aucune donnée sensible dans le corps du message ;
- possibilité de désactiver le canal sans redéploiement.

Tant que ces adaptateurs n’existent pas, **aucun envoi externe n’est simulé**.

---

## 8. Fichiers et documents

- `lib/uploads.js` vérifie la signature binaire (PDF, JPEG, PNG) et la taille (**4 Mo**,
  pour rester sous la limite de corps de requête de Vercel de 4,5 Mo).
- En production, les objets sont écrits dans le bucket privé Supabase `documents`, sous
  `private/` ou `public/` ; en développement sans Supabase, un stockage local de secours
  (`data/uploads/`) est utilisé.
- Les pièces de candidature et de messagerie sont **privées**.
- Les images de publication sont **publiques** au sens métier (visibles par tous) mais
  restent servies par `/api/documents/[id]`, jamais par un bucket public.
- L’API applique :
  - document public → accessible à tous ;
  - document privé → propriétaire, ou administrateur avec la permission du domaine ;
  - en-têtes `X-Content-Type-Options: nosniff` et `Cache-Control` adaptés.
- Les URLs ne sont pas devinables (UUID), mais l’autorisation reste vérifiée à chaque requête.

Limites : pas d’analyse antivirus, pas de miniatures, suppression des lignes sans nettoyage
systématique des fichiers.

---

## 9. PWA

- `app/manifest.webmanifest` est exposé via `public/manifest.webmanifest`.
- Icônes générées à partir du logo fourni (`public/icons/`).
- `public/sw.js` :
  - précache la page hors ligne et les ressources de marque ;
  - navigation : réseau d’abord, page hors ligne en secours ;
  - ressources statiques : cache d’abord avec mise à jour en arrière-plan ;
  - **aucune** mise en cache de `/api/`, des réponses `_rsc` ou des pages authentifiées.
- `ServiceWorkerRegister` enregistre le service worker après le chargement.
- `InstallPrompt` propose l’installation (invite native ou instruction iOS).

---

## 10. Journalisation et audit

`logAudit()` enregistre : acteur, action, type d’objet, identifiant, détails JSON, date.
Sont journalisés notamment : création/publication de rencontre, ajout/retrait/remplacement,
confirmation et indisponibilité, soumission et décision de score, décisions de candidature,
mise à jour de compte, attribution de rôle, publications, contact, messagerie, connexion.

Le journal est consultable dans `/admin/journal` (permission `audit:read`, super-admin).

---

## 11. Arborescence utile

```
app/
  (site)/            site public
  (espace)/          pages partagées (messages, annonces, notifications, paramètres)
  arbitre/           espace arbitre
  candidat/          espace candidat
  admin/             administration
  actions/           Server Actions
  api/documents/     service de fichiers protégé
  api/tasks/         tâche de rappels protégée par secret
components/          interface réutilisable
lib/                 accès données, permissions, validation, dates, notifications
db/schema.sql        schéma PostgreSQL idempotent
scripts/             migration, création d’admin, rappels
tests/               tests unitaires Node
eslint.config.mjs    configuration ESLint
vercel.json          planification du cron de rappels
data/uploads/        stockage local de secours (développement, non versionné)
public/              logo, icônes, manifeste, service worker
```

---

## 12. Points d’extension recommandés

1. Migrations versionnées (table `schema_migrations`).
2. Réinitialisation de mot de passe par jeton à usage unique.
3. Double authentification pour les rôles administratifs.
4. Adaptateur e-mail/SMS avec file d’attente et journal de livraison.
5. Stockage objet et antivirus pour les pièces jointes.
6. Pagination et recherche avancée au-delà des limites actuelles (200–400 lignes).
7. Sauvegarde automatisée et test de restauration.
8. Observabilité (logs structurés, métriques, alerte sur erreurs serveur).
