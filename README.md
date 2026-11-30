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
- **Node.js ≥ 22.5** (testé avec Node 24) et `node:sqlite` (`DatabaseSync`).
- **ESLint 9** avec `eslint-config-next` (core-web-vitals).
- Aucun service externe obligatoire : la base et les fichiers restent sur le serveur.
- PWA native (manifeste + service worker), sans framework supplémentaire.

Décisions d’architecture détaillées : [`docs/architecture.md`](docs/architecture.md).

---

## 3. Installation

```bash
# 1. Dépendances
npm install

# 2. (facultatif) configuration locale
copy .env.example .env.local      # Windows
# cp .env.example .env.local      # macOS / Linux

# 3. Initialiser la base et vérifier le schéma
npm run db:migrate

# 4. Créer le premier super-administrateur (aucun compte par défaut)
npm run admin:create

# 5. Développement
npm run dev
```

Ouvrir <http://localhost:3000>.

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

---

## 4. Configuration

| Variable | Rôle | Défaut |
| --- | --- | --- |
| `CRA_DB_PATH` | Chemin du fichier SQLite | `./data/cra.sqlite` |
| `CRA_UPLOAD_DIR` | Répertoire des fichiers téléversés | `./data/uploads` |
| `CRON_SECRET` | Secret du point d’entrée des rappels | non défini |
| `EMAIL_PROVIDER_API_KEY` | Réservé à une future intégration e-mail | non utilisé |
| `SMS_PROVIDER_API_KEY` | Réservé à une future intégration SMS | non utilisé |

Le fichier `.env.example` sert de modèle. Les secrets ne doivent jamais être commités.

---

## 5. Base de données et migrations

- Le schéma est créé de façon **idempotente** au premier accès (`CREATE TABLE IF NOT EXISTS`).
- `npm run db:migrate` initialise la base et affiche les tables présentes.
- Il n’existe pas encore de migrations versionnées : toute évolution structurelle doit être
  ajoutée au schéma de `lib/db.js` avec une stratégie de reprise pour les bases existantes.
- Sauvegarde : copier le fichier SQLite **et** le répertoire des téléversements.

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

Planification possible : cron système, Planificateur de tâches Windows, service
d’hébergement, etc. Aucun planificateur n’est inclus dans l’application.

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
- Téléversements : taille maximale 5 Mo, type vérifié par signature binaire (PDF/JPEG/PNG),
  stockage privé hors du dossier public.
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

Le lint, les tests et le build ont été exécutés avec succès. Node émet un avertissement
expérimental pour `node:sqlite` : il est attendu et sans impact fonctionnel.

---

## 10. Limites connues

- Aucun envoi réel d’e-mail ou de SMS (interface et documentation fournies).
- Pas de réinitialisation de mot de passe par e-mail : un administrateur doit intervenir.
- SQLite convient à un déploiement unique ; pour plusieurs instances, prévoir une base
  partagée et un stockage de fichiers commun.
- Pas d’antivirus sur les fichiers téléversés ; validation de type et de taille seulement.
- Les fichiers supprimés (actualité, galerie, partenaire) peuvent rester sur disque.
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
