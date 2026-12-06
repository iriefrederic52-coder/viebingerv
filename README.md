# CRA Bingerville — Plateforme officielle

Application web progressive (PWA) de la **Commission Régionale des Arbitres de Bingerville**.
Elle réunit un site public, un espace candidat, un espace arbitre et une administration
protégée par des rôles et des permissions vérifiés côté serveur.

> Slogan : « À Nous l’Excellence »

---

## 1. Ce qui fonctionne réellement

### Site public

- Accueil avec présentation, mot du président, actualités et accès rapides.
- Présentation de la CRA, activités et services, grades et seuils connus.
- Actualités publiées (liste + article), événements à venir, galerie, partenaires.
- Résultats publics : **uniquement les scores approuvés par la CRA**.
- Formulaire de contact enregistré en base et traité dans l’administration.
- Inscription candidat / arbitre, connexion, mentions de confidentialité.
- Page hors ligne, manifeste PWA, icônes dérivées du logo, invitation à installer.

### Espace candidat

- Tableau de bord et dossier de candidature (motivation, expérience, pièce jointe PDF/JPEG/PNG).
- Statut du dossier : en attente, acceptée, refusée, avec note d’instruction.
- Notifications internes, annonces internes, messagerie avec la CRA.

### Espace arbitre

- Désignations publiées par la CRA, détail d’une rencontre, consignes.
- Confirmation de participation.
- Indisponibilité ordinaire **jusqu’à 48 h avant** la rencontre.
- Signalement d’urgence **dans les 48 h** précédant la rencontre.
- Disponibilités déclaratives, fermées à **J-7**.
- Emploi du temps, historique, profil (la fonction et le grade ne sont pas modifiables par l’arbitre).
- Saisie du score par l’**arbitre central** après la rencontre, puis validation administrative.
- Notifications, annonces, messagerie, paramètres et changement de mot de passe.

### Administration

| Rôle | Domaines |
| --- | --- |
| Super-administrateur | Tous les domaines, attribution des rôles, journal |
| Responsable des désignations | Rencontres, désignations, remplacements, scores, conversations arbitres |
| Responsable de la communication | Actualités, événements, galerie, partenaires, annonces, contact, conversations générales |
| Responsable des membres | Comptes, candidatures, fonctions, grades, conversations candidats/arbitres |

- Création de rencontres, ajout d’arbitres, publication et notification.
- Remplacement d’un arbitre indisponible, avec nouvelle désignation et notification.
- Contrôle des scores : approbation ou refus motivé avant toute publication.
- Instruction des candidatures (accepter / refuser / remettre en attente).
- Validation des comptes arbitres avec **fonction** et **grade** attribués par la CRA.
- Gestion des contenus publics et des annonces internes, diffusion dans les espaces.
- Journal administratif : auteur, action, date, objet, détails.

---

## 2. Pile technique

- **Next.js 16** (App Router, Server Actions) et **React 19**.
- **Node.js ≥ 22.5** (testé avec Node 24).
- **PostgreSQL** hébergé sur **Supabase**, accédé avec `pg` (pooler port 6543).
- **Supabase Storage** pour les pièces jointes privées et les images publiques.
- **ESLint 9** avec `eslint-config-next` (core-web-vitals).
- **Vercel** pour l’hébergement (ou tout hôte Node compatible).
- PWA native (manifeste + service worker), sans framework supplémentaire.

Décisions d’architecture détaillées : [`docs/architecture.md`](docs/architecture.md).

---

## 3. Installation

### 3.1 Préparer Supabase

1. Créer un projet sur <https://supabase.com>.
2. Dans **Storage**, créer un bucket **privé** nommé `documents`.
3. Dans **Project Settings > Database**, copier la chaîne du pooler
   **Transaction** (port `6543`) et l’ajouter à `SUPABASE_DB_URL`.
4. Dans **Project Settings > API**, copier l’URL du projet et la clé
   `service_role` (serveur uniquement, ne jamais exposer au navigateur).

### 3.2 Lancer l’application

```bash
# 1. Dépendances
npm install

# 2. Configuration locale
copy .env.example .env.local      # Windows
# cp .env.example .env.local      # macOS / Linux

# 3. Créer les 19 tables PostgreSQL (opération idempotente)
npm run db:migrate

# 4. Créer le premier super-administrateur (aucun compte par défaut)
npm run admin:create

# 5. Développement
npm run dev
```

Ouvrir <http://localhost:3000>.

En développement, si `NEXT_PUBLIC_SUPABASE_URL` et `SUPABASE_SERVICE_ROLE_KEY`
ne sont pas définis, les fichiers sont écrits dans `data/uploads/` (stockage local
de secours). En production, Supabase Storage est requis : le disque de Vercel
n’est pas persistant.

### Tester sur un téléphone (réseau local)

`next dev` affiche l’adresse réseau au démarrage (par exemple
`http://192.168.1.71:3000`). Le téléphone doit être sur le même Wi-Fi.

- Ajoutez l’adresse IP du téléphone dans `allowedDevOrigins` (`next.config.mjs`)
  puis redémarrez `npm run dev` si le rechargement à chaud est bloqué.
- Ne lancez **jamais** `npm run build` pendant que `npm run dev` tourne : les
  deux écrivent dans `.next` et le serveur de développement peut renvoyer une
  page d’erreur.
- Pour une démonstration stable à plusieurs, utilisez plutôt
  `npm run build` puis `npm start`.

### Créer un administrateur sans interaction

```bash
node scripts/create-admin.js \
  --email=admin@cra-bingerville.ci \
  --password="MotDePasseSolide123" \
  --first-name="Prénom" \
  --last-name="Nom" \
  --role=super_admin
```

Rôles acceptés : `super_admin`, `designations`, `communication`, `members`.
L’option `--force` réinitialise le mot de passe et le rôle d’un compte existant.

> Aucun compte administrateur, aucun mot de passe et aucune donnée de démonstration
> ne sont créés automatiquement par l’application.

### Déploiement sur Vercel

1. Importer le dépôt dans Vercel (framework détecté : Next.js, Node.js `24.x`).
2. Choisir la région des fonctions **Dublin (`dub1`)**, la plus proche de la base
   Supabase (`eu-west-1`). La région se règle dans `vercel.json` (`regions`) ou
   dans **Settings > Functions**.
3. Ajouter dans **Settings > Environment Variables** (Production **et** Preview) :
   `SUPABASE_DB_URL`, `NEXT_PUBLIC_SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`,
   `SUPABASE_STORAGE_BUCKET` et `CRON_SECRET`. Ces variables sont nécessaires à
   l’exécution ; le build, lui, ne dépend pas de la base.
4. Déployer, puis exécuter **une seule fois** `npm run db:migrate` et
   `npm run admin:create` depuis un poste local avec les variables Supabase
   (ou via un job ponctuel).
5. Vérifier que le cron quotidien `/api/tasks/reminders` renvoie 200 dans
   **Observability > Schedules** ; sans `CRON_SECRET`, la route répond 503.
   Sur l’offre Hobby, le cron peut être déclenché à tout moment dans l’heure
   indiquée et ne s’exécute que sur le déploiement de production.
6. Facultatif : `PG_POOL_MAX=2` limite les connexions par instance de fonction.

Le service worker ne met jamais en cache les réponses `/api/` ni les pages
authentifiées. Le stockage des fichiers passe par Supabase Storage.

---

## 4. Configuration

| Variable | Rôle | Défaut |
| --- | --- | --- |
| `SUPABASE_DB_URL` | Chaîne PostgreSQL du pooler Supabase (port 6543) | obligatoire |
| `NEXT_PUBLIC_SUPABASE_URL` | URL du projet Supabase | obligatoire en production |
| `SUPABASE_SERVICE_ROLE_KEY` | Clé serveur pour Storage (jamais publique) | obligatoire en production |
| `SUPABASE_STORAGE_BUCKET` | Bucket privé de stockage | `documents` |
| `PG_POOL_MAX` | Connexions PostgreSQL par instance | `3` |
| `CRON_SECRET` | Secret du point d’entrée des rappels | non défini |
| `CRA_UPLOAD_DIR` | Stockage local de secours (développement) | `./data/uploads` |
| `EMAIL_PROVIDER_API_KEY` | Réservé à une future intégration e-mail | non utilisé |
| `SMS_PROVIDER_API_KEY` | Réservé à une future intégration SMS | non utilisé |

`DATABASE_URL` et `CRA_DATABASE_URL` sont acceptés comme alias de `SUPABASE_DB_URL`.
Le fichier `.env.example` sert de modèle. Les secrets ne doivent jamais être commités.

---

## 5. Base de données et migrations

- Le schéma PostgreSQL complet se trouve dans `db/schema.sql` (19 tables, index et
  contraintes).
- `npm run db:migrate` applique le schéma de façon **idempotente** (`IF NOT EXISTS`) et
  affiche les tables présentes.
- Une fois le schéma appliqué, les évolutions structurelles doivent être ajoutées au fichier
  avec une stratégie de reprise pour les bases existantes.
- Sauvegarde : utiliser les sauvegardes Supabase (base + bucket `documents`).

Tables principales : `users`, `sessions`, `login_attempts`, `documents`, `applications`,
`referee_availability`, `matches`, `designations`, `scores`, `notifications`,
`conversations`, `messages`, `contact_messages`, `news`, `events`, `gallery_items`,
`partners`, `announcements`, `audit_logs`.

---

## 6. Rappels et tâches planifiées

Les rappels à **J-3** sont des notifications **internes**. Deux moyens équivalents :

```bash
npm run reminders
```

ou, si `CRON_SECRET` est défini :

```bash
curl -X POST http://localhost:3000/api/tasks/reminders \
  -H "Authorization: Bearer $CRON_SECRET"
```

La route accepte aussi `GET` (pratique pour un planificateur) et l’en-tête
`x-cron-secret`. Sans `CRON_SECRET`, elle répond `503` et ne fait rien.

Planification possible : **Vercel Cron** (voir `vercel.json`), cron système,
Planificateur de tâches Windows, service d’hébergement, etc. Exemple de cron Vercel :

```json
{
  "crons": [
    { "path": "/api/tasks/reminders", "schedule": "0 6 * * *" }
  ]
}
```

La route lit aussi l’en-tête `Authorization: Bearer $CRON_SECRET` envoyé par Vercel Cron.

---

## 7. Notifications externes (e-mail / SMS)

**Le système n’envoie aucun e-mail ni SMS.** Les notifications visibles dans l’application
sont réelles et persistées. Chaque ligne de `notifications` porte :

- `channel = 'in_app'` ;
- `external_status = 'not_configured'`.

Aucun envoi n’est simulé. Pour ajouter un canal externe, conserver la logique métier et
brancher un adaptateur sur `notifyUser()` / `notifyAdmins()` dans `lib/notifications.js`
(voir la section correspondante de `docs/architecture.md`). Il faudra alors :

1. respecter le consentement et les obligations de confidentialité ;
2. rendre l’envoi idempotent grâce à `dedupe_key` ;
3. tracer le résultat (`sent`, `failed`, `not_configured`) sans bloquer l’action métier ;
4. documenter le prestataire, les coûts et la procédure de désactivation.

---

## 8. Sécurité

- Sessions serveur opaques, cookie `cra_session` `HttpOnly` + `SameSite=Lax`.
- Mots de passe hachés avec **scrypt** et sel aléatoire ; jamais affichés.
- Jeton CSRF exigé pour toute action authentifiée (`_csrf`).
- Rôle et permissions **jamais lus depuis le navigateur** : chaque page et action appelle
  `requireUser`, `requireReferee`, `requireCandidate`, `requireAdmin(permission)` ou `can()`.
- Un utilisateur n’accède qu’à ses propres données ; les documents privés passent par
  `/api/documents/[id]` avec contrôle du propriétaire ou de la permission administrative.
- Téléversements : taille maximale 4 Mo, type vérifié par signature binaire (PDF/JPEG/PNG),
  stockage privé Supabase (bucket `documents`) hors du dossier public.
- Les scores ne sont publics qu’après approbation ; les brouillons et documents privés ne
  sont jamais mis en cache par le service worker.
- Limitation des tentatives de connexion (8 échecs / 15 minutes par adresse).
- Journal d’audit pour les actions administratives sensibles.

---

## 9. Vérifications

```bash
npm run lint    # ESLint (configuration Next.js core-web-vitals)
npm test        # tests unitaires (permissions, dates, validation, mots de passe, constantes)
npm run build   # build de production Next.js + vérification des types
npm start       # serveur de production après le build
```

Le lint, les tests et le build ont été exécutés avec succès. Un parcours complet
(inscription, validation arbitre, désignation, confirmation, score, approbation, publication,
candidature, messagerie, contact) a été vérifié de bout en bout sur PostgreSQL.

---

## 10. Limites connues

- Aucun envoi réel d’e-mail ou de SMS (interface et documentation fournies).
- Pas de réinitialisation de mot de passe par e-mail : un administrateur doit intervenir.
- Vercel ne conservant pas les fichiers, Supabase Storage est obligatoire en production
  (stockage local uniquement en développement).
- Pas d’antivirus sur les fichiers téléversés ; validation de type et de taille seulement.
- La suppression d’une image de contenu ne supprime pas toujours l’objet du bucket.
- Pas de génération de miniatures ni d’optimisation d’images.
- Pas de migrations versionnées ni de restauration automatisée.
- Les textes institutionnels, contacts, membres, compétitions et calendrier doivent être
  fournis et validés par la CRA.
- Le cahier des charges PDF annoncé n’était pas disponible lors du développement ; les
  règles appliquées sont celles du brief détaillé.
- Le logo utilisé provient d’une image fournie dans un projet voisin ; sa provenance
  officielle doit être confirmée par la CRA.

---

## 11. Éléments à fournir par la CRA

1. Logo officiel en haute définition (PNG transparent ou vectoriel) et autorisation d’usage.
2. Textes officiels : présentation, missions, historique, mot du président.
3. Coordonnées et adresse exacte du siège, horaires, carte de localisation.
4. Liste des membres, fonctions et grades à publier.
5. Critères et pièces exigés pour une candidature.
6. Compétitions, calendrier et règlements de désignation.
7. Règlement intérieur et procédure de remplacement.
8. Politique de confidentialité et durées de conservation validées.
9. Comptes administrateurs réels et répartition des rôles.
10. Prestataire e-mail/SMS, expéditeurs et modèles de messages, si un envoi externe est souhaité.
11. Procédure de sauvegarde, d’exploitation et de restauration.
12. Validation finale des seuils et des règles de grade (14,5/20, 15,5/20, examen FIF).
