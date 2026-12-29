---
title: "Architecture — TaskFlow"
template: arch-spine (version allégée pour une application seule)
status: final
created: 2026-12-29
updated: 2026-12-29
validated: "2026-12-29 (choix du fast path, hypothèses A-1 à A-9, puis contrôle de couverture du PRD et de l'UX : 3 risques et 5 manques corrigés, AD-15 et AD-16 ajoutées)"
sources:
  - docs/cahier-des-charges.md
  - docs/prd/prd-taskflow.md
  - docs/ux/EXPERIENCE.md
  - docs/ux/DESIGN.md
  - package.json, app.json, .env.example, .gitignore
  - src/lib/supabase.ts
  - supabase/config.jsonc, supabase/functions/index-project/index.ts, supabase/functions/ask-assistant/index.ts
  - scripts/test-rls.mjs, scripts/test-edge-functions.mjs
---

# Architecture — TaskFlow

> **À quoi sert ce document.** Le [PRD](../prd/prd-taskflow.md) dit **quoi** construire. Ce document dit **avec quoi** et **comment les morceaux s'emboîtent**, pour que chaque lot (E01 à E06) soit construit de la même façon, par toi ou par l'assistant de vibe coding.
>
> **Comment le lire.** Chaque décision est numérotée **AD-n** (_Architecture Decision_). Les choix que j'ai faits sans te les demander sont numérotés **A-n** et regroupés au [§10 Hypothèses](#10-hypothèses-validées). Les termes techniques sont expliqués à leur première apparition, et au [glossaire du PRD](../prd/prd-taskflow.md#3-glossaire).

## Table des matières

- [1. Contexte et contraintes](#1-contexte-et-contraintes) : budget, volume, ce qui existe déjà
- [2. Stack retenue](#2-stack-retenue) : chaque outil et pourquoi
- [3. Découpage en briques](#3-découpage-en-briques) : app, base, fonctions serveur, IA
- [4. Données principales et leurs liens](#4-données-principales-et-leurs-liens) : tables, fichiers, schéma
- [5. Règles communes](#5-règles-communes) : comptes, droits d'accès, erreurs, conventions
- [6. Assistant IA : ce qui est fixé](#6-assistant-ia--ce-qui-est-fixé)
- [7. Décisions d'architecture](#7-décisions-darchitecture-ad-n) : AD-1 à AD-16
- [8. Hébergement et coûts](#8-hébergement-et-coûts) : 0 €, limites à surveiller
- [9. Lots et briques concernées](#9-lots-et-briques-concernées)
- [10. Hypothèses validées](#10-hypothèses-validées) : A-1 à A-10
- [11. Décisions reportées et questions ouvertes](#11-décisions-reportées-et-questions-ouvertes)
- [12. Couverture du PRD et de l'UX](#12-couverture-du-prd-et-de-lux) : chaque fonctionnalité et chaque écran, avec sa brique

## 1. Contexte et contraintes

| Contrainte | Valeur | Source |
| --- | --- | --- |
| Budget de départ | Proche de zéro | Toi |
| Utilisateurs | Les 4 comptes de démo pendant la formation, environ 50 utilisateurs en 2027 | Toi, H-40 |
| Données en 2027 | Fictives (démo) seulement, pas de vraies données d'entreprise | Toi |
| Diffusion | **Pas de publication sur les stores** : c'est un projet d'école, et la publication est facultative. L'architecture reste prête à publier (EAS) si TaskFlow l'est un jour. | Toi |
| Développement | Une seule personne, sous Windows, en vibe coding, en 4 à 6 semaines | H-1 |
| Backend | Supabase imposé : PostgreSQL, Auth, RLS, Storage, Realtime, Edge Functions | [CDC] |
| Barrières éliminatoires | Droits appliqués dans la base, aucune clé secrète dans l'app, aucune fuite entre projets dans l'IA | [CDC], [§6.3 du PRD](../prd/prd-taskflow.md#63-priorités-si-le-temps-manque) |

**Conséquence pour l'architecture.** 50 utilisateurs, c'est un très petit volume : un seul service hébergé suffit largement, sans serveur à soi ni montée en charge à prévoir. Chaque outil ajouté doit donc gagner sa place en **simplicité** ou en **sécurité**, et jamais en « performance au cas où ».

**Ce qui existe déjà dans le dépôt** (lu le 2026-12-29) :

- L'app Expo SDK 58 avec Expo Router, et le client Supabase dans [src/lib/supabase.ts](../../src/lib/supabase.ts) : la session est conservée et renouvelée automatiquement quand l'app est au premier plan.
- Les deux Edge Functions [index-project](../../supabase/functions/index-project/index.ts) et [ask-assistant](../../supabase/functions/ask-assistant/index.ts), qui utilisent gte-small et Gemini.
- Le script [test-rls.mjs](../../scripts/test-rls.mjs), avec ses 118 cas de la matrice des droits, et [test-edge-functions.mjs](../../scripts/test-edge-functions.mjs).
- La base Supabase en ligne, avec les tables, les politiques RLS, et les fonctions `find_profile_by_email` et `match_project_documents`.
- **Ce qui manque : le dossier `supabase/migrations/`.** La structure de la base n'existe que sur Supabase, et nulle part dans le dépôt. FR-36 l'exige, et c'est un risque : la base ne pourrait pas être recréée si on la perdait. Voir [AD-4](#ad-4--la-structure-de-la-base-vit-dans-des-migrations-versionnées).

## 2. Stack retenue

La **stack**, c'est la liste des outils avec lesquels l'app est construite. Pour chaque outil : ce qu'il fait, et pourquoi on le prend.

**Déjà installés** (versions lues dans [package.json](../../package.json)) :

| Outil | Version | Ce qu'il fait | Pourquoi lui |
| --- | --- | --- | --- |
| **Expo** (SDK 58) | ~58.1.1 | Boîte à outils pour créer une app iOS et Android avec un seul code | Une seule base de code pour les deux téléphones, sans installer Xcode ni Android Studio pour compiler. |
| **React Native** | 0.88.1 | Affiche de vrais composants natifs à partir de code JavaScript | C'est le moteur sur lequel repose Expo, et le cahier des charges l'autorise. |
| **TypeScript** | ~6.0.3 | JavaScript avec des types : l'éditeur signale les erreurs avant l'exécution | Il attrape une grande partie des erreurs du code généré par l'IA avant même de lancer l'app. |
| **Expo Router** | ~58.0.34 | Navigation : chaque fichier de `src/app/` devient un écran | C'est la navigation imposée par [AGENTS.md](../../AGENTS.md), et chaque écran a son propre lien (utile pour le test d'accès forcé de FR-8). |
| **supabase-js** | ^2.120.0 | Bibliothèque qui parle à Supabase depuis l'app et depuis les scripts | C'est le client officiel : connexion, requêtes, fichiers et temps réel passent tous par lui. |
| **AsyncStorage** | 2.2.0 | Petite mémoire permanente du téléphone | Elle garde la session entre deux ouvertures de l'app (FR-3). |

**À ajouter au début d'E01**, avec `npx expo install`, qui choisit la version compatible avec le SDK 58 (choix validés à la question 5, ce qui règle OQ-4 du PRD) :

| Outil | Ce qu'il fait | Pourquoi lui |
| --- | --- | --- |
| **TanStack Query** | Charge les données, les garde en mémoire et sait quand les recharger | Il gère tout seul le chargement, les erreurs, le « tirer pour rafraîchir » et l'affichage des dernières données quand le réseau est coupé : autant de code en moins à écrire. |
| **React Hook Form** | Gère l'état d'un formulaire : valeurs, erreurs, envoi | Il évite de réécrire la même logique dans chacun des 4 formulaires. |
| **Zod** | Décrit les règles d'une saisie (« titre obligatoire », « fin ≥ début ») | Une règle écrite une seule fois sert à la fois au message sous le champ et au typage TypeScript. |
| **Jest + React Native Testing Library** | Tests automatiques d'écrans et de fonctions, sans téléphone | C'est l'outil de test standard d'Expo, rapide à lancer à chaque modification. |
| **Maestro** | Rejoue un parcours complet sur l'émulateur, comme un vrai doigt | Il prouve que les parcours de SM-1 marchent avec la vraie base. Il s'installe sous Windows (PowerShell ou WSL) et pilote l'émulateur Android ([AD-14](#ad-14--tests--quatre-niveaux-chacun-avec-son-rôle)). |
| **expo-image-picker** | Ouvre la galerie de photos du téléphone | C'est le module Expo standard pour choisir l'avatar (FR-5), et il est inclus dans Expo Go. |
| **@react-native-community/datetimepicker** | Affiche le calendrier natif du téléphone | L'UX demande « le sélecteur de date du téléphone » pour les dates de projet et l'échéance, et ce module est inclus dans Expo Go. |
| **@react-native-community/netinfo** | Indique si le téléphone a du réseau | Il sert au bandeau « Hors connexion » de l'UX, et TanStack Query s'en sert pour réessayer au retour du réseau. Il est inclus dans Expo Go. |

**Sur ton PC, à installer une seule fois** : **Docker Desktop**, gratuit pour un usage scolaire. Ce logiciel fait tourner des mini-serveurs sur ton ordinateur. La Supabase CLI en a besoin sous Windows pour récupérer la structure de la base ([AD-4](#ad-4--la-structure-de-la-base-vit-dans-des-migrations-versionnées)). Il faut aussi **Android Studio** pour l'émulateur Android, gratuit lui aussi.

**Côté serveur et services** :

| Outil | Ce qu'il fait | Pourquoi lui |
| --- | --- | --- |
| **Supabase** (offre gratuite) | Base PostgreSQL, comptes, fichiers, temps réel et fonctions serveur, au même endroit | Imposé par le cahier des charges, et gratuit à ce volume. |
| **pgvector** | Extension de PostgreSQL qui stocke les embeddings et retrouve les plus proches | Exigé par le cahier des charges, et inclus dans Supabase. |
| **gte-small** | Modèle qui transforme un texte en embedding (384 nombres) | Il tourne **à l'intérieur** des Edge Functions de Supabase : gratuit, sans clé, sans envoi de texte à un tiers. |
| **Gemini Flash** (Google, offre gratuite) | Modèle d'IA qui rédige la réponse à partir des morceaux retrouvés | Il est gratuit et déjà branché. Comme les données restent fictives, l'usage de ces textes par Google ne pose pas de problème ([AD-6](#ad-6--fournisseur-dia--gte-small-et-gemini-gratuit-adopted)). |
| **EAS** (Expo Application Services, offre gratuite) | Compile l'app dans le cloud et peut l'envoyer aux stores | Il n'est pas nécessaire pour la démo, mais c'est la seule façon de produire l'app iPhone depuis un PC Windows si TaskFlow est publiée un jour. |
| **Supabase CLI** | Outil en ligne de commande pour les migrations et le déploiement des fonctions | Il rend la base reproductible ([AD-4](#ad-4--la-structure-de-la-base-vit-dans-des-migrations-versionnées)). |

**Écartés volontairement** : un serveur maison (Node, Express), parce que Supabase fait déjà tout ce qu'il ferait ; Redux ou Zustand, parce que TanStack Query plus la session de Supabase couvrent tout l'état utile [A-1] ; une base vectorielle séparée (Pinecone…), parce que pgvector est exigé et suffit.

## 3. Découpage en briques

Une **brique**, c'est une partie du système avec un rôle précis, qu'on peut construire et tester à part. La règle d'or : **les flèches vont toujours dans le même sens**. Un écran ne parle jamais directement à Supabase. Il passe par la couche d'accès aux données (NFR-9).

```mermaid
flowchart TD
    subgraph APP["App mobile Expo (clé publique seulement)"]
        E["Écrans<br/>src/app/"]
        C["Composants d'affichage<br/>src/components/"]
        H["Hooks de données (TanStack Query)<br/>src/hooks/"]
        D["Couche d'accès aux données<br/>src/data/"]
        V["Règles de saisie (Zod)<br/>src/schemas/"]
        ER["Traduction des erreurs<br/>src/lib/errors.ts"]
        SB["Client Supabase<br/>src/lib/supabase.ts"]
        E --> C
        E --> H
        E --> V
        H --> D
        D --> SB
        D --> ER
    end

    subgraph SUPA["Supabase (hébergé)"]
        AUTH["Auth<br/>comptes et sessions"]
        DB["PostgreSQL<br/>tables + RLS + contraintes + triggers<br/>vues, fonctions, pgvector"]
        ST["Storage<br/>avatars, demo-documents"]
        RT["Realtime<br/>changements de tâches"]
        EF["Edge Functions<br/>index-project, ask-assistant<br/>(clés secrètes)"]
    end

    G["Gemini (Google)<br/>rédaction des réponses"]

    SB --> AUTH
    SB --> DB
    SB --> ST
    RT --> SB
    SB --> EF
    EF --> DB
    EF --> ST
    EF --> G
```

_Les briques et le sens des dépendances. Seule la couche `src/data/` importe le client Supabase._

| Brique | Ce qu'elle fait | Ce qu'elle n'a pas le droit de faire |
| --- | --- | --- |
| **Écrans** (`src/app/`) | Un fichier par écran (les 9 de FR-41) et un `_layout.tsx` par navigateur (onglets, pile, modales). Ils assemblent les composants et appellent les hooks. | Importer `supabase`, ou contenir une règle de droits ou de calcul. |
| **Composants** (`src/components/`) | Les briques visuelles de [DESIGN.md](../ux/DESIGN.md) : boutons, lignes de tâche, barre d'avancement, états vides, squelettes de chargement. | Charger des données eux-mêmes. |
| **Hooks de données** (`src/hooks/`) | Un hook par besoin (`useProjects`, `useProjectTasks`, `useAskAssistant`…). Ils emballent la couche de données dans TanStack Query : chargement, erreur, cache, rafraîchissement. Ils écoutent aussi le temps réel. | Construire une requête Supabase. |
| **Couche d'accès aux données** (`src/data/`) | Un fichier par domaine : `auth.ts`, `profiles.ts`, `projects.ts`, `members.ts`, `tasks.ts`, `tags.ts`, `dashboard.ts`, `knowledge.ts`, `assistant.ts`. C'est le **seul** endroit qui appelle Supabase. Chaque erreur repart traduite (§5.3). | Afficher quoi que ce soit. |
| **Règles de saisie** (`src/schemas/`) | Un schéma Zod par formulaire : inscription, profil, projet, tâche. Mêmes règles que les contraintes de la base. | Remplacer les contraintes de la base. |
| **Base PostgreSQL** | Les données, et **toutes** les règles qui comptent : RLS (qui voit et modifie quoi), contraintes (dates, champs obligatoires), triggers (tâche verrouillée, projet clôturé, retrait d'un membre). Elle porte aussi la fonction de compteurs (AD-9) et les fonctions `find_profile_by_email` et `match_project_documents`. | Faire confiance à l'app. |
| **Filtres et tris** (`src/lib/task-filters.ts`) | Une seule fonction filtre et trie les tâches déjà chargées d'un projet, selon les ordres exacts de l'UX (AD-16). | Interroger la base. |
| **Auth** | Inscription, connexion, jetons de session et leur renouvellement. Crée la ligne `profiles` à l'inscription (trigger, FR-4). | — |
| **Storage** | Deux espaces de fichiers (les « buckets ») : `avatars` (un dossier par utilisateur) et `demo-documents` (un dossier par projet, privé). | — |
| **Realtime** | Prévient l'app quand une tâche est **créée ou modifiée**, en respectant la RLS (FR-20, H-24). On n'écoute pas les suppressions (AD-7). | Envoyer un événement d'un projet dont on n'est pas membre. |
| **Edge Functions** | `index-project` découpe les contenus, calcule les embeddings et remplace les morceaux. `ask-assistant` vérifie l'appartenance, cherche, puis fait rédiger la réponse. Elles seules connaissent les clés secrètes. | Modifier une tâche, un projet ou un membre (l'assistant ne fait que lire, NFR-7). |
| **Tests** | `scripts/test-rls.mjs` (droits), `scripts/test-edge-functions.mjs` (IA), `__tests__/` (Jest), `.maestro/` (parcours). | — |

**Arborescence cible** (ce qui n'existe pas encore est créé au lot qui en a besoin) :

```text
src/
  app/                    écrans (Expo Router)
    (auth)/               connexion, inscription
    (tabs)/               onglets Accueil, Assistant, Profil
  components/             composants d'affichage
  hooks/                  hooks TanStack Query + temps réel
  data/                   couche d'accès aux données (seul import de supabase)
  schemas/                règles Zod des formulaires
  lib/                    supabase.ts, errors.ts, query-client.ts, dates.ts, task-filters.ts
  constants/              thème (DESIGN.md)
supabase/
  migrations/             structure de la base, versionnée (AD-4)
  seed.sql                comptes et données de démo (FR-36)
  functions/              index-project, ask-assistant
scripts/                  test-rls.mjs, test-edge-functions.mjs
__tests__/                tests Jest
.maestro/                 parcours Maestro
docs/                     cahier des charges, PRD, UX, architecture, journal de vibe coding
.githooks/                pre-commit : contrôle des clés secrètes (A-3)
```

**Chaque écran de l'UX et son fichier.** C'est la liste que l'assistant de code doit suivre. Les noms exacts des fichiers pourront être ajustés en E01, mais pas la répartition entre onglets et modales.

| Écran ([EXPERIENCE.md](../ux/EXPERIENCE.md#contenu-des-écrans)) | Fichier Expo Router | Présentation |
| --- | --- | --- |
| 1. Connexion et inscription | `src/app/(auth)/sign-in.tsx`, `src/app/(auth)/sign-up.tsx` | Hors onglets |
| Complément du profil après l'inscription (U-2) | `src/app/(auth)/complete-profile.tsx` | Hors onglets |
| 2. Tableau de bord et liste des projets | `src/app/(tabs)/(home)/index.tsx` | Onglet Accueil |
| 3. Détail d'un projet (sections Tâches, Membres, Ressources) | `src/app/(tabs)/(home)/projects/[projectId]/index.tsx` | Onglet Accueil, en pile |
| 4. Formulaire de projet (création et modification) | `src/app/(tabs)/(home)/projects/form.tsx` | Modale |
| 5. Formulaire de tâche | `src/app/(tabs)/(home)/projects/[projectId]/task-form.tsx` | Modale |
| 6. Détail d'une tâche | `src/app/(tabs)/(home)/projects/[projectId]/tasks/[taskId].tsx` | Onglet Accueil, en pile |
| 7. Filtres et tris | `src/app/(tabs)/(home)/projects/[projectId]/filters.tsx` | Modale |
| « Gérer les tags » (section Ressources) | `src/app/(tabs)/(home)/projects/[projectId]/tags.tsx` | Modale |
| 8. Profil | `src/app/(tabs)/profile.tsx` | Onglet Profil |
| 9. Assistant IA | `src/app/(tabs)/assistant.tsx` (avec `?projectId=` quand on vient d'un projet, U-15) | Onglet Assistant |

Les fichiers d'exemple du modèle Expo (`src/app/explore.tsx` et une partie de `src/components/`) seront supprimés en E01.

## 4. Données principales et leurs liens

Les 7 tables du PRD (FR-33) : les 6 du cahier des charges, plus `project_documents` pour l'IA. Seuls les noms et les liens sont fixés ici. Le détail des colonnes vit dans les migrations ([AD-4](#ad-4--la-structure-de-la-base-vit-dans-des-migrations-versionnées)).

```mermaid
erDiagram
    AUTH_USERS ||--|| PROFILES : "crée à l'inscription"
    PROFILES ||--o{ PROJECT_MEMBERS : "est membre via"
    PROJECTS ||--o{ PROJECT_MEMBERS : "a pour membres"
    PROJECTS ||--o{ TASKS : contient
    PROJECTS ||--o{ TAGS : définit
    PROJECTS ||--o{ PROJECT_DOCUMENTS : "a pour morceaux"
    TASKS ||--o{ TASK_TAGS : porte
    TAGS ||--o{ TASK_TAGS : "est posé sur"
    PROFILES |o--o{ TASKS : "est assigné à"
    TASKS |o--o{ PROJECT_DOCUMENTS : "est la source de"
```

_Les tables et leurs liens. `||--o{` se lit « un … plusieurs ». `|o--o{` signifie que le lien est facultatif (une tâche peut n'avoir aucun assigné)._

| Donnée | Ce qu'elle contient | Liens et règles clés |
| --- | --- | --- |
| `profiles` | Prénom, nom, chemin de l'avatar | Même identifiant que le compte Supabase Auth. Visible seulement par soi et par les personnes avec qui on partage un projet (FR-35). |
| `projects` | Nom, date de début, date de fin, statut (`active` / `closed`) | Fin ≥ début. Fin jamais avant l'échéance d'une de ses tâches (H-51). |
| `project_members` | Qui est dans quel projet, avec son rôle (`owner` / `member`) | Un seul `owner` par projet, toujours membre (FR-13). C'est **la** table sur laquelle s'appuient toutes les règles de droits. |
| `tasks` | Titre, état, priorité, échéance, assigné | Échéance obligatoire et ≤ fin du projet. L'assigné doit être membre au moment de l'assignation (FR-16). Une tâche terminée est verrouillée (FR-17). |
| `tags` | Nom d'un tag, propre à un projet | Supprimable seulement s'il n'est posé sur aucune tâche verrouillée (FR-18). |
| `task_tags` | Quel tag est posé sur quelle tâche | Table de liaison : une tâche a plusieurs tags, un tag sert à plusieurs tâches. |
| `project_documents` | Les morceaux : texte, embedding `vector(384)`, métadonnées (type, titre, fichier), projet, et `task_id` pour un morceau issu d'une tâche | Écrite **uniquement** par `index-project`. Reliée à sa tâche et à son projet par de vrais liens avec suppression automatique (`ON DELETE CASCADE`) : supprimer l'une ou l'autre efface aussitôt ses morceaux (FR-26, AD-15). Lisible par les membres seulement. |
| Bucket `avatars` | Une image par utilisateur, dans `avatars/<id utilisateur>/` | Écriture dans son propre dossier seulement (FR-5). |
| Bucket `demo-documents` | Fichiers `.txt` de démonstration, dans `demo-documents/<id projet>/` | Privé. Lu seulement par `index-project`. |

**Valeurs calculées, jamais stockées** : « en retard », les compteurs, l'avancement et la synthèse. On les calcule toujours à partir des tâches, pour qu'ils ne puissent jamais être faux ([AD-9](#ad-9--les-compteurs-sont-calculés-par-la-base-sous-rls)).

## 5. Règles communes

### 5.1 Comptes et session

| Règle | Comment |
| --- | --- |
| Inscription et connexion | Email et mot de passe avec Supabase Auth. Mot de passe de 8 caractères minimum, réglé dans Supabase **et** vérifié par Zod. Confirmation de l'email désactivée (H-14). |
| Création du profil | Un trigger, c'est-à-dire une action automatique de la base, crée la ligne `profiles` dès qu'un compte est créé (FR-4). Le prénom et le nom sont complétés juste après (U-2). |
| Session conservée | Déjà en place dans [src/lib/supabase.ts](../../src/lib/supabase.ts) : la session est gardée dans AsyncStorage et renouvelée seule quand l'app est au premier plan. |
| Garde des écrans | Le `_layout.tsx` racine écoute l'état de la session. Sans session, il envoie vers `(auth)` ; avec une session, vers `(tabs)`. Aucun écran ne vérifie la session lui-même. |
| Session expirée | Si le renouvellement échoue, ou si la base répond « jeton invalide », l'app se déconnecte localement, vide le cache de TanStack Query et affiche « Votre session a expiré. Reconnectez-vous. » (FR-3, UJ-5). |
| Déconnexion | `signOut`, puis le cache est vidé, pour que l'utilisateur suivant ne voie rien du précédent. |

### 5.2 Droits d'accès : trois couches, une seule qui fait foi

```mermaid
flowchart LR
    U["Action de l'utilisateur"] --> A["1. L'écran<br/>cache les boutons interdits<br/>(confort)"]
    A --> B["2. Zod<br/>bloque les saisies invalides<br/>(confort)"]
    B --> C["3. La base : RLS + contraintes + triggers<br/>(la vraie barrière)"]
    C -- accepté --> OK["Donnée enregistrée"]
    C -- refusé --> KO["Erreur traduite :<br/>« Vous n'avez pas le droit… »"]
```

_Seule la couche 3 protège vraiment : l'app peut être contournée, la base non._

- **La référence, c'est la [matrice des droits FR-34](../prd/prd-taskflow.md#47-backend-et-sécurité)** : elle n'est pas recopiée ici. Toute nouvelle règle y entre d'abord, puis dans `test-rls.mjs`, et ensuite seulement dans une politique (FR-38 : le test avant la politique).
- **Une seule question pour toutes les politiques : « suis-je membre (ou propriétaire) de ce projet ? »** Elle est écrite une fois dans deux fonctions SQL, `is_project_member(project_id)` et `is_project_owner(project_id)`, que toutes les politiques réutilisent [A-2]. C'est ce qui évite que deux tables se contredisent.
- **Les verrous** (tâche terminée, projet clôturé, tag posé sur une tâche verrouillée, propriétaire qui ne peut pas partir) sont des **triggers**, car la RLS seule ne sait pas comparer l'ancienne et la nouvelle valeur d'une ligne. La suppression d'un projet clôturé est la seule exception explicite (FR-11).
- **La clé de service** (qui passe outre la RLS) n'est utilisée **que** dans `index-project`, pour écrire les morceaux et lire le bucket privé. Partout ailleurs, on travaille avec le jeton de l'utilisateur.
- **Contrôle automatique avant chaque commit** : aucune clé secrète dans `src/` (NFR-2). Un hook de commit (`.githooks/pre-commit`, activé une fois avec `git config core.hooksPath .githooks`) cherche `service_role`, `GEMINI_API_KEY` et les clés `sb_secret_` dans les fichiers ajoutés au commit, et bloque le commit s'il en trouve [A-3]. Un hook de commit est un petit script que Git lance de lui-même à chaque commit.

### 5.3 Gestion des erreurs

Toutes les erreurs passent par **une seule fonction**, `toAppError()` dans `src/lib/errors.ts`, appelée par la couche de données. Elle range chaque erreur dans l'une des 6 catégories ci-dessous. Les écrans n'affichent que les messages de [l'UX](../ux/EXPERIENCE.md#états-communs), jamais un message technique.

| Catégorie | Reconnue à… | Message (UX) | Action proposée |
| --- | --- | --- | --- |
| `network` | Requête impossible ou délai dépassé, ou NetInfo qui signale l'absence de réseau | « Impossible de charger… Vérifiez votre connexion internet, puis réessayez. » Si des données sont déjà affichées : bandeau « Hors connexion. Les informations peuvent dater. », affiché tant que NetInfo signale l'absence de réseau. | Réessayer (TanStack Query réessaie aussi de lui-même au retour du réseau) |
| `forbidden` | Refus de la RLS ou d'un trigger de droits, HTTP 403 | « Vous n'avez pas le droit de faire cette action. » | L'écran recharge ses données pour n'afficher que les actions permises. |
| `validation` | Contrainte de la base violée (date, champ obligatoire, doublon) | Message sous le champ concerné, avec les phrases exactes du PRD (« Cet email est déjà utilisé »…) | Corriger le champ |
| `session` | Jeton expiré ou révoqué, HTTP 401 | « Votre session a expiré. Reconnectez-vous. » | Retour à la connexion |
| `not_found` | Ligne absente (projet privé ou supprimé) | Un seul message pour les deux cas (U-16), pour ne pas révéler qu'un projet privé existe | Retour à la liste |
| `unknown` | Tout le reste | « Une erreur est survenue. Réessayez. » | Réessayer, avec l'erreur notée dans la console |

- **Les triggers renvoient un code d'erreur stable** (par exemple `TASK_LOCKED`, `PROJECT_CLOSED`, `TAG_USED_ON_LOCKED_TASK`), et non une phrase. `toAppError()` traduit ce code en message français [A-4]. On peut ainsi changer un texte sans toucher à la base.
- **Les Edge Functions répondent toujours au même format** (déjà en place) : en cas de succès, les données ; sinon `{ "error": "<message>" }` avec le bon code HTTP (400 saisie, 401 non connecté, 403 refusé, 500 erreur serveur).
- **Assistant IA** : l'app abandonne l'appel au bout de 20 s et passe à l'état d'erreur avec « Réessayer » (FR-32, H-47).
- **Envoi** : le bouton est bloqué pendant l'envoi (pas de doublon), et la saisie est conservée en cas d'échec (UX).

### 5.4 Conventions de code et de données

| Sujet | Convention |
| --- | --- |
| Langue | Code, tables et colonnes en anglais. Textes affichés, commentaires et documents en français (H-42). |
| Tables et colonnes | `snake_case` au pluriel pour les tables (`tasks`). Les noms existants sont gardés tels quels, même s'ils ne suivent pas tous la même forme (`projects_id` et `profiles_id` dans `project_members`, `project_id` ailleurs). Toute nouvelle colonne de lien suit la forme au singulier : `<table au singulier>_id`. (Décision du 2026-12-29, ancienne question Q-1.) |
| Fichiers | `kebab-case.ts` (`project-card.tsx`), comme le code Expo existant |
| Identifiants | UUID générés par la base |
| Dates | Les dates sans heure (début, fin, échéance) sont de type SQL `date`, échangées au format `AAAA-MM-JJ`. Les dates avec heure sont en `timestamptz`. L'affichage « 24 déc. » est fait par une seule fonction, dans `src/lib/dates.ts`. |
| Valeurs fixes | États `todo` / `in_progress` / `done`, priorités `low` / `medium` / `high`, statuts `active` / `closed`, rôles `owner` / `member`, sous forme d'enums SQL. Ils sont traduits en français à l'affichage seulement [A-5]. |
| Clés de cache TanStack Query | `['projects']`, `['project', id]`, `['tasks', projectId]`, `['dashboard']`, `['profile', id]` : une liste unique, dans `src/lib/query-client.ts` |
| Variables d'environnement | Dans l'app, seulement `EXPO_PUBLIC_SUPABASE_URL` et `EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY`. Les secrets se règlent par `supabase secrets set`. Tout est documenté dans [.env.example](../../.env.example). |
| Journal | `docs/journal-vibe-coding.md`, avec une entrée par itération importante, reliée à un commit (FR-40, SM-5) [A-6] |

## 6. Assistant IA : ce qui est fixé

L'IA est la seule partie **non déterministe** du système : la même question peut donner deux réponses un peu différentes. On l'enferme donc dans un cadre où tout ce qui compte (droits, données, décision de répondre ou non) est décidé par du code classique.

```mermaid
sequenceDiagram
    participant App
    participant EF as ask-assistant
    participant DB as PostgreSQL (RLS)
    participant G as Gemini
    App->>EF: question + projet + jeton utilisateur
    EF->>DB: ce projet est-il visible pour ce jeton ?
    DB-->>EF: non → 403 (fin)
    EF->>EF: embedding de la question (gte-small)
    EF->>DB: match_project_documents(projet, seuil) avec le jeton
    DB-->>EF: morceaux du projet ≥ seuil (RLS appliquée)
    alt aucun morceau
        EF-->>App: no_result (Gemini n'est pas appelé)
    else morceaux trouvés
        EF->>G: consigne + morceaux + question
        G-->>EF: réponse
        EF-->>App: réponse + sources (type, titre, extrait)
    end
```

_Le parcours d'une question (UJ-3, et le contrôle d'isolation de UJ-4). L'isolation entre projets se fait avant l'IA, jamais par la consigne donnée au modèle._

| Règle | Détail |
| --- | --- |
| Isolation | La vérification d'appartenance et la recherche utilisent le **jeton de l'utilisateur**, donc la RLS. Le filtre par projet est écrit dans `match_project_documents`, pas dans la consigne. |
| Pas de source, pas de réponse | Sous le seuil de pertinence, Gemini n'est **pas** appelé (FR-31). Le seuil est réglé par le secret `MIN_SIMILARITY` (0,78 par défaut), calibré en fin d'E05 avec le jeu de 10 questions (OQ-3). |
| Lecture seule | Les deux fonctions n'écrivent que dans `project_documents`. Gemini ne reçoit aucun outil et ne peut rien déclencher (NFR-7). |
| Modèles configurables | `GEMINI_MODEL` est un secret, et rien n'est écrit en dur. Changer de modèle ne demande aucun redéploiement de l'app. |
| Garde-fous de coût et de quota | Indexation par bouton seulement (H-21). Au plus 5 morceaux envoyés par question. Une question par appui, sans historique (U-9). |
| Index vectoriel | Un index **HNSW** en distance cosinus sur `embedding` [A-7]. C'est un index qui trouve vite les vecteurs proches, fonctionne même sur une table vide et ne demande aucun réglage. |
| Contrôle qualité | `test-edge-functions.mjs` et le jeu de 10 questions sont rejoués après chaque changement de seuil, de découpage ou de modèle (SM-3 : Bon = 7/8 et 0 fuite). |
| Si Gemini ne répond pas | L'Edge Function renvoie 500 ou 503, et l'app affiche l'état d'erreur avec « Réessayer ». La recherche seule n'est pas proposée comme réponse de secours [A-8]. |

## 7. Décisions d'architecture (AD-n)

`[ADOPTED]` = déjà en place dans le dépôt, ratifié ici. **Lie** = les lots concernés.

### AD-1 — Supabase est le seul backend [ADOPTED]

- **Lie :** tous les lots
- **Empêche :** un serveur maison à héberger, à payer et à sécuriser
- **Règle :** toute logique serveur est en SQL (contraintes, triggers, RLS, vues, fonctions) ou dans une Edge Function. Pas d'autre serveur.
- **Pourquoi :** c'est imposé, c'est gratuit, et ça suffit largement pour 50 personnes.

### AD-2 — Les droits sont appliqués dans la base, l'app ne fait que masquer [ADOPTED]

- **Lie :** tous les lots
- **Empêche :** un droit qui ne tiendrait que parce qu'un bouton est caché
- **Règle :** chaque règle de FR-34 est une politique RLS ou un trigger, testée par `test-rls.mjs` **avant** d'être écrite. L'app cache les actions interdites pour le confort seulement.
- **Pourquoi :** c'est la barrière éliminatoire du cahier des charges, et la seule qui résiste à une requête directe.

### AD-3 — Une seule porte vers Supabase : `src/data/`

- **Lie :** E01 à E06
- **Empêche :** des appels à Supabase dispersés dans les écrans, impossibles à tester et à corriger d'un coup
- **Règle :** seuls les fichiers de `src/data/` importent `src/lib/supabase.ts`. Les écrans passent par les hooks de `src/hooks/`. Vérification (NFR-9) : `git grep "lib/supabase" -- src/app src/components` ne renvoie rien.
- **Pourquoi :** c'est exigé par NFR-9, et l'assistant de code sait où mettre chaque chose.

### AD-4 — La structure de la base vit dans des migrations versionnées

- **Lie :** E01 (à faire en premier), puis tous les lots
- **Empêche :** une base impossible à recréer, ou modifiée à la main sans trace
- **Règle :** avant tout nouveau code, installer Docker Desktop (gratuit, nécessaire sous Windows), puis récupérer la structure actuelle avec `supabase db pull` dans `supabase/migrations/`, et écrire le seed dans `supabase/seed.sql`. La structure récupérée répond aussi aux questions Q-2 (règles de dates) et A-2 (fonctions de droits). Ensuite, **plus aucune modification par le tableau de bord Supabase** : chaque changement est une nouvelle migration, suivie de `test-rls.mjs`.
- **Pourquoi :** FR-36 l'exige, et c'est aujourd'hui le seul trou entre le dépôt et la base en ligne.

### AD-5 — TanStack Query gère les données serveur ; React garde seulement l'état d'écran

- **Lie :** E01 à E06
- **Empêche :** des données en double, désynchronisées entre deux écrans
- **Règle :** toute donnée qui vient de Supabase passe par un hook TanStack Query. Seuls les filtres choisis, la section ouverte et les champs en cours de saisie restent en `useState`. Pas de Redux ni de Zustand.
- **Pourquoi :** une seule source de vérité pour les données, avec les chargements, les erreurs et le mode hors ligne déjà gérés.

### AD-6 — Fournisseur d'IA : gte-small et Gemini gratuit [ADOPTED]

- **Lie :** E05, E06
- **Empêche :** une dépense ou une clé de plus, pour des données qui restent fictives
- **Règle :** embeddings par gte-small dans l'Edge Function (`vector(384)`), réponses par Gemini Flash sur l'offre gratuite, avec la clé `GEMINI_API_KEY` en secret serveur. **Si de vraies données arrivent un jour**, on passe Gemini sur l'offre payante avant de les accepter.
- **Pourquoi :** c'est gratuit, déjà codé, et tu as confirmé que les données resteront fictives. Ça règle OQ-1.

### AD-7 — Mises à jour en temps réel par Supabase Realtime

- **Lie :** E03, E04
- **Empêche :** un rechargement en boucle, ou des événements reçus d'un autre projet
- **Règle :** l'écran d'un projet s'abonne aux événements **`INSERT` et `UPDATE` seulement** de `tasks` et `task_tags` (`postgres_changes`), filtrés sur ce projet. **On ne s'abonne jamais à `DELETE`** : Supabase n'applique pas la RLS aux suppressions, et un non-membre recevrait l'identifiant de la tâche supprimée. À chaque événement, l'app **invalide** le cache de TanStack Query de ce projet et du tableau de bord : elle les recharge, sans corriger les données à la main. Une suppression faite par quelqu'un d'autre apparaît au prochain rafraîchissement : retour sur l'écran, ou liste tirée vers le bas. L'abonnement est fermé quand on quitte l'écran. Le script de droits vérifie qu'aucun événement d'un projet privé n'arrive chez un non-membre (UJ-4, étape 6).
- **Pourquoi :** tu as choisi Realtime (OQ-2) et d'ignorer les suppressions. C'est gratuit, ça respecte la RLS (H-24) et ça vise 3 s (SM-6, niveau Bon), qui mesure les modifications.

### AD-8 — Formulaires : React Hook Form et Zod, la base reste juge

- **Lie :** E01, E02, E03
- **Empêche :** des messages d'erreur différents d'un formulaire à l'autre, et des règles qui ne seraient vérifiées que dans l'app
- **Règle :** un schéma Zod par formulaire, dans `src/schemas/`, reprend chaque contrainte de la base (FR-33). Si la base refuse quand même, l'erreur `validation` s'affiche sous le bon champ.
- **Pourquoi :** une règle écrite une fois sert au message et au typage, et la base protège contre le reste.

### AD-9 — Les compteurs sont calculés par la base, sous RLS

- **Lie :** E04
- **Empêche :** des compteurs calculés dans l'app qui diffèrent de la requête de contrôle, ou qui incluent un projet privé
- **Règle :** les compteurs, l'avancement et la synthèse viennent d'**une fonction SQL** appelée par l'app (par exemple `task_stats(p_today date)`), écrite en `SECURITY INVOKER` pour que la RLS de l'utilisateur s'y applique. Elle reçoit **la date du jour du téléphone en paramètre**, au lieu de la date du serveur (H-45). On ne prend pas une vue, car une vue ne peut pas recevoir de paramètre. Elle renvoie une ligne par projet : le tableau de bord additionne les lignes, et le détail d'un projet lit la sienne.
- **Pourquoi :** FR-23 demande des « vues ou requêtes Supabase », et un seul calcul garantit l'égalité avec la requête de contrôle (FR-21, FR-22).

### AD-10 — Erreurs : une fonction de traduction et des codes stables

- **Lie :** tous les lots
- **Empêche :** un « Erreur 500 » affiché, ou un même problème décrit de trois façons
- **Règle :** voir [§5.3](#53-gestion-des-erreurs). Les triggers lèvent des codes stables, `toAppError()` les classe en 6 catégories, et les écrans affichent les messages de l'UX.
- **Pourquoi :** c'est le niveau Bon de SM-4 (4/4 avec une action proposée), obtenu à un seul endroit.

### AD-11 — Session : supabase-js, AsyncStorage et une garde à la racine [ADOPTED en partie]

- **Lie :** E01
- **Empêche :** un écran blanc à l'expiration, ou un écran accessible sans être connecté
- **Règle :** voir [§5.1](#51-comptes-et-session). La configuration du client est déjà en place. Reste à écrire la garde du `_layout.tsx` racine et le vidage du cache à la déconnexion.
- **Pourquoi :** c'est la configuration recommandée par Supabase pour Expo, et elle couvre FR-3 et UJ-5.

### AD-12 — Deux bases : démo maintenant, utilisateurs plus tard

- **Lie :** une éventuelle ouverture à de vrais utilisateurs (2027)
- **Empêche :** des comptes de démo mélangés aux comptes des 50 utilisateurs, ou un test de droits lancé contre la vraie base
- **Règle :** aujourd'hui, une seule base Supabase (démo, avec le seed). Si TaskFlow s'ouvre à de vrais utilisateurs, une seconde base (« prod ») est créée avec **les mêmes migrations, sans le seed**. Les deux versions de l'app ne diffèrent que par leurs deux variables `EXPO_PUBLIC_*`. Les scripts de test ne visent jamais la base prod.
- **Pourquoi :** c'est ton choix à la question 3. L'offre gratuite autorise 2 bases actives, et les migrations (AD-4) rendent la seconde facile à créer.

### AD-13 — Diffusion : pas de publication, démo sur émulateur Android et sur un vrai iPhone

- **Lie :** la démo, et une éventuelle publication future
- **Empêche :** une dépense sans utilité pour un projet d'école, et une architecture qu'il faudrait refaire pour publier
- **Règle :** pas de compte développeur Apple ni Google. La démo tourne sur l'**émulateur Android** et, pour iOS, sur un **vrai iPhone dans Expo Go** [A-9]. Aucun module natif hors d'Expo Go n'est ajouté sans vérifier qu'il y fonctionne, sinon la démo iPhone demanderait un compte Apple (Q-3). Si TaskFlow est publiée un jour, `eas build` et `eas submit` suffiront, sans rien changer à l'architecture.
- **Pourquoi :** c'est ta décision du 2026-12-29 : la publication est facultative pour ce projet d'école et coûterait environ 120 € la première année, sans rien apporter à l'évaluation.

### AD-14 — Tests : quatre niveaux, chacun avec son rôle

- **Lie :** tous les lots
- **Empêche :** un critère de réussite sans preuve, ou des tests qui se recouvrent
- **Règle :**
  - `test-rls.mjs` couvre les droits (SM-2) et est relancé après chaque migration.
  - `test-edge-functions.mjs` et le jeu de 10 questions couvrent l'IA (SM-3).
  - Jest et React Native Testing Library couvrent `toAppError()`, les schémas Zod, les calculs de dates et les composants clés.
  - Jest teste aussi `task-filters.ts` : pour chaque critère de tri, l'ordre doit être celui de la requête SQL de contrôle (FR-19).
  - Maestro couvre au moins 3 parcours de bout en bout (SM-1, niveau Bon) : UJ-1, UJ-2 et UJ-6. On l'essaie **d'abord dans Expo Go** sur l'émulateur Android. Si ça ne marche pas, EAS fabrique **gratuitement** une version de test Android (un « build de développement », sous forme d'APK), installée sur l'émulateur, et Maestro s'y rejoue (Q-4). La démo iPhone reste dans Expo Go.
- **Pourquoi :** chaque critère de réussite du PRD a ainsi son outil de preuve, et tous sont gratuits (question 5).

### AD-15 — Les morceaux de l'IA sont reliés à leur tâche par un vrai lien

- **Lie :** E05 (et E03 pour la suppression des tâches)
- **Empêche :** que l'assistant cite une tâche supprimée (FR-26)
- **Règle :** `project_documents` a une colonne `task_id`, vide pour un morceau de document, reliée à `tasks` avec `ON DELETE CASCADE`. Son lien vers `projects` est lui aussi en `ON DELETE CASCADE`. `index-project` remplit `task_id` pour chaque morceau issu d'une tâche. Aujourd'hui, l'identifiant de la tâche n'est écrit que dans les métadonnées. Un test vérifie qu'après la suppression d'une tâche indexée, il ne reste aucun de ses morceaux.
- **Pourquoi :** c'est ton choix. Avec un vrai lien, c'est la base elle-même qui fait le ménage, sans code à oublier.

### AD-16 — Filtres et tris dans l'app, par une seule fonction testée

- **Lie :** E03
- **Empêche :** deux écrans qui trieraient différemment, ou un ordre qui ne correspondrait pas à la requête de contrôle
- **Règle :** l'app charge toutes les tâches du projet ouvert, avec leurs tags et leur assigné. Les filtres et les tris de FR-19 sont appliqués par une seule fonction, `src/lib/task-filters.ts`, qui suit les ordres de l'UX (U-13, U-14) : à égalité, ordre par titre ; sans assigné ou sans tag, en dernier. Les filtres choisis restent dans l'écran (`useState`, AD-5).
- **Pourquoi :** c'est ton choix. Avec quelques dizaines de tâches par projet, c'est instantané, ça marche hors connexion, et une fonction pure se teste facilement avec Jest.

## 8. Hébergement et coûts

**Où tourne quoi.**

| Élément | Hébergé par | Offre |
| --- | --- | --- |
| Base, comptes, fichiers, temps réel, Edge Functions | Supabase (cloud) | Gratuite |
| Embeddings (gte-small) | À l'intérieur des Edge Functions de Supabase | Inclus |
| Rédaction des réponses | Google (API Gemini) | Gratuite |
| App installée pour la démo | Émulateur Android sur ton PC, et Expo Go sur un vrai iPhone | Gratuite |
| Code source | Ton dépôt Git | Gratuite |

**Ce que ça coûte : 0 €, au démarrage comme en 2027.** Les chiffres ci-dessous ont été vérifiés le 2026-12-29 sur les pages de prix officielles ([Supabase](https://supabase.com/pricing), [Gemini](https://ai.google.dev/gemini-api/docs/rate-limits), [Expo](https://expo.dev/pricing)). Ils peuvent changer : revérifie-les si TaskFlow s'ouvre à de vrais utilisateurs.

| Poste | Pendant la formation | 2027, environ 50 utilisateurs |
| --- | --- | --- |
| Supabase, offre gratuite (jusqu'à 2 bases actives) | 0 € | 0 € |
| Gemini, offre gratuite | 0 € | 0 € |
| EAS, offre gratuite (seulement si on compile un jour) | 0 € | 0 € |
| Comptes développeur Apple et Google | Pas nécessaires (pas de publication, AD-13) | Pas nécessaires |
| **Total** | **0 €** | **0 €** |

**Pourquoi l'offre gratuite de Supabase tient pour 50 personnes** :

| Limite de l'offre gratuite | Valeur | Besoin de TaskFlow |
| --- | --- | --- |
| Utilisateurs actifs par mois (Auth) | 50 000 | 50 |
| Taille de la base | 500 Mo | Quelques Mo |
| Appels d'Edge Functions | 500 000 par mois | Quelques centaines (indexations et questions) |
| Temps réel | 200 connexions simultanées, 2 millions de messages par mois | 50 connexions au maximum |
| Données sortantes (base et fichiers) | 5 Go par mois | Largement en dessous : avatars de 2 Mo maximum, en petit nombre |

Selon la documentation de facturation de Supabase, ces quotas peuvent s'appliquer à **l'organisation entière**, et pas à chaque base. Deux bases les partagent donc peut-être, ce qui reste largement suffisant à ce volume.

**Les trois limites à surveiller** :

1. **Mise en pause après 1 semaine sans activité.** Pour la démo, connecte-toi au moins une fois par semaine, et vérifie que la base est active la veille de la soutenance. La relance se fait depuis le tableau de bord de Supabase.
2. **Pas de sauvegarde automatique utilisable sur l'offre gratuite.** Fais une sauvegarde manuelle gratuite avec `supabase db dump` avant chaque lot important, et range-la hors du dépôt. Les migrations (AD-4) permettent de toute façon de recréer la structure.
3. **Le quota gratuit de Gemini est petit et change souvent.** Il est compté par minute et par jour, et il est remis à zéro à minuit, heure du Pacifique. Selon le modèle et l'époque, les sources donnent de 20 à 1 500 questions par jour. Avant la soutenance, regarde la limite du modèle choisi dans `GEMINI_MODEL`, dans Google AI Studio, et évite de rejouer le jeu de 10 questions trop souvent le jour même. Si le quota est atteint, l'app affiche l'erreur avec « Réessayer » (A-8).

**Ce qui ferait payer**, et quand :

| Déclencheur | Changement | Coût (pages de prix, 2026-12-29) |
| --- | --- | --- |
| Arrivée de vraies données d'entreprise | Gemini sur l'offre payante : avec l'offre gratuite, Google peut se servir des textes envoyés pour améliorer ses produits (AD-6) | Paiement à l'usage, quelques euros par mois à ce volume (estimation) |
| Publication sur les stores | Compte Apple (99 $/an) et compte Google Play (25 $, une seule fois) | Environ 120 € la 1re année, puis environ 95 €/an |
| L'app ne tourne pas dans Expo Go sur iPhone (Q-3) : la démo iOS demanderait un build de développement iOS | Compte Apple | 99 $/an |
| Besoin de sauvegardes automatiques, ou d'aucune mise en pause | Supabase Pro | 25 $/mois |
| Plus de 15 builds Android ou 15 builds iOS par mois | EAS Starter | 19 $/mois |

## 9. Lots et briques concernées

| Lot | Briques principales | Décisions qui s'appliquent |
| --- | --- | --- |
| **E01 — Comptes et profil** | Installation de Docker Desktop, récupération du schéma existant en migration (à faire en premier), seed, hook de commit, Auth, trigger de profil, bucket `avatars` et expo-image-picker, NetInfo, `src/data/auth.ts` et `profiles.ts`, garde de session, `toAppError()`, premiers tests Jest et Maestro (essai dans Expo Go) | AD-3, AD-4, AD-8, AD-10, AD-11, AD-14 |
| **E02 — Projets et membres** | Tables `projects` et `project_members`, `find_profile_by_email`, triggers de retrait et de départ, calendrier natif (dates du projet), `src/data/projects.ts` et `members.ts` | AD-2, AD-3, AD-5, AD-8 |
| **E03 — Tâches et collaboration** | Tables `tasks`, `tags` et `task_tags`, triggers de verrou, calendrier natif (échéance), Realtime sans les suppressions, `src/lib/task-filters.ts` | AD-2, AD-5, AD-7, AD-8, AD-16 |
| **E04 — Tableau de bord** | Fonction SQL de compteurs et de synthèse en `SECURITY INVOKER`, avec la date du téléphone, `src/data/dashboard.ts` | AD-7, AD-9 |
| **E05 — Base de connaissances** | `project_documents` avec la colonne `task_id`, index HNSW, `index-project` (qui remplit `task_id`), bucket `demo-documents`, suppression synchronisée | AD-6, AD-15, §6 |
| **E06 — Assistant IA** | `ask-assistant`, `match_project_documents`, écran Assistant, délai de 20 s | AD-6, AD-10, §6 |
| **Plus tard, si ouverture** | Seconde base, passage de Gemini sur l'offre payante, publication éventuelle | AD-6, AD-12, AD-13 |

## 10. Hypothèses validées

Ces choix n'étaient tranchés ni par le PRD ni par l'UX. **Tous ont été validés le 2026-12-29.**

| N° | Choix validé | Pourquoi | Ce qui le remettrait en cause |
| --- | --- | --- | --- |
| **A-1** | Pas de bibliothèque d'état global (Redux, Zustand) | TanStack Query et la session de Supabase couvrent tout l'état utile | Un besoin de partager beaucoup d'état d'écran entre onglets |
| **A-2** | Deux fonctions SQL, `is_project_member` et `is_project_owner`, **si besoin** : si le schéma récupéré (AD-4) utilise déjà une autre méthode qui passe les 118 tests, on la garde. Sinon, les nouvelles règles utilisent ces fonctions. | Une seule définition de « membre », sans réécrire ce qui marche | Des règles de droits qui se contredisent entre deux tables |
| **A-3** | Contrôle **automatique** des clés par un hook de commit (`.githooks/pre-commit`), qui bloque le commit si une clé secrète est trouvée | Plus sûr qu'une commande qu'on peut oublier ; aucun outil à installer | — |
| **A-4** | Les triggers lèvent des codes d'erreur stables (`TASK_LOCKED`…), traduits dans l'app | Un texte affiché se change sans migration | — |
| **A-5** | Valeurs fixes en anglais dans la base (`todo`, `done`, `active`, `closed`…), traduites à l'affichage | C'est déjà le cas dans le code existant | — |
| **A-6** | Journal de vibe coding dans un seul fichier, `docs/journal-vibe-coding.md` | Facile à relire d'un bout à l'autre | Une autre forme imposée par l'évaluateur |
| **A-7** | Index vectoriel HNSW, en distance cosinus | Il marche même sur une table vide, sans réglage, et c'est l'index conseillé par Supabase | Aucune, au volume de la démo |
| **A-8** | Si Gemini échoue (panne ou quota atteint), l'assistant affiche l'erreur avec « Réessayer » | Le plus simple, et conforme à FR-32 | Si l'évaluateur demande un mode dégradé |
| **A-9** | Démo iOS sur un vrai iPhone, dans Expo Go | Pas de simulateur iPhone sous Windows, et aucun coût | Un module qui ne marche pas dans Expo Go (Q-3) |
| **A-10** | ~~Diffusion par TestFlight et test interne du Play Store~~ | **Retirée** : pas de publication (AD-13). Le numéro n'est pas réutilisé. | — |

## 11. Décisions reportées et questions ouvertes

**Reportées volontairement** (à trancher dans le lot indiqué) :

| Décision | Lot | Quand y revenir |
| --- | --- | --- |
| Colonnes exactes de chaque table | E01 à E05 | Elles sont lues dans le schéma récupéré (AD-4), puis modifiées par migration. |
| Valeur du seuil de pertinence | E05 | En fin d'E05, avec le jeu de 10 questions (OQ-3) |
| Taille des morceaux (600 caractères aujourd'hui) | E05 | Si SM-3 n'atteint pas 7/8 |
| Synthèse par membre | E04 | Seulement si le temps le permet (H-19) |
| Passage de Gemini sur l'offre payante | Ouverture éventuelle | Dès qu'une vraie donnée d'entreprise doit entrer (AD-6) |
| Publication sur les stores | Hors projet d'école | Si TaskFlow doit être installée par de vrais utilisateurs (AD-13) |

**Questions ouvertes** (ancienne Q-1 tranchée le 2026-12-29 : on garde les noms de colonnes, voir §5.4) :

| N° | Question | Qui répond | Pour quel lot |
| --- | --- | --- | --- |
| **Q-2** | Les nouvelles règles de dates (FR-14, FR-9, H-51) et la règle « quitter un projet » (FR-43) existent-elles déjà dans la base ? | La récupération du schéma (AD-4) | E01 à E03 |
| **Q-3** | L'app tourne-t-elle dans Expo Go sur iPhone avec les modules actuels (`@expo/ui`, `expo-glass-effect`) ? Sinon, la démo iPhone demanderait un build de développement, et donc un compte Apple. | Premier essai sur iPhone | E01 |
| **Q-4** | Maestro rejoue-t-il les parcours directement dans Expo Go sur l'émulateur Android ? Sinon, on fabrique gratuitement un build de développement Android avec EAS (AD-14). | Premier test Maestro | E01 |
| **Q-5** | Quelle est la limite réelle du quota gratuit de Gemini pour le modèle choisi ? Les sources donnent de 20 à 1 500 questions par jour. | Google AI Studio, avant la soutenance | E06 |
| **Q-6** | Les quotas gratuits de Supabase sont-ils comptés par base ou pour l'organisation entière ? Sans effet à ce volume, mais à savoir avant de créer la seconde base. | Page de facturation de Supabase | Ouverture éventuelle |

## 12. Couverture du PRD et de l'UX

Ce contrôle a été fait le 2026-12-29 : chaque fonctionnalité du [PRD](../prd/prd-taskflow.md#4-fonctionnalités) et chaque écran de [l'UX](../ux/EXPERIENCE.md#contenu-des-écrans) a sa brique. ✔ = couvert dès la première version de ce document ; ✚ = manque comblé lors du contrôle.

**Fonctionnalités** (FR-24 est retirée du PRD) :

| FR | Fonctionnalité | Briques | Décisions | |
| --- | --- | --- | --- | --- |
| FR-1, FR-2 | Inscription, connexion, déconnexion | Auth, `src/data/auth.ts`, schéma Zod d'inscription | AD-8, AD-11 | ✔ |
| FR-3 | Session conservée et expirée | `src/lib/supabase.ts`, garde du `_layout.tsx` racine | AD-11 | ✔ |
| FR-4 | Profil créé à l'inscription | Trigger de la base | AD-2 | ✔ |
| FR-5 | Profil et avatar | `src/data/profiles.ts`, bucket `avatars`, **expo-image-picker** | AD-3 | ✚ |
| FR-6, FR-8 | Mes projets, détail d'un projet | RLS de `projects`, `src/data/projects.ts`, erreur `not_found` | AD-2, AD-10 | ✔ |
| FR-7, FR-9 | Créer et modifier un projet | Schéma Zod de projet, contraintes de dates, **calendrier natif** | AD-8 | ✚ |
| FR-10, FR-11 | Clôturer, réactiver, supprimer un projet | Triggers de lecture seule, suppression en cascade | AD-2 | ✔ |
| FR-12 | Ajouter un membre par email | Fonction `find_profile_by_email`, réservée au propriétaire | AD-2 | ✔ |
| FR-13, FR-43 | Retirer un membre, quitter un projet | RLS et triggers de `project_members` | AD-2 | ✔ |
| FR-14 à FR-17 | Tâches, suppression, assignation, verrou | Schéma Zod de tâche, triggers de verrou, **calendrier natif** | AD-2, AD-8 | ✚ |
| FR-18 | Tags | RLS de `tags` et `task_tags`, trigger « tag posé sur une tâche verrouillée » | AD-2 | ✔ |
| FR-19 | Filtres et tris | **`src/lib/task-filters.ts`**, testé par Jest | AD-16 | ✚ |
| FR-20 | Mises à jour sans recharger | Realtime en `INSERT` et `UPDATE` seulement, **sans les suppressions** | AD-7 | ✚ |
| FR-21, FR-22, FR-23 | Compteurs, avancement, synthèse | **Fonction SQL** `SECURITY INVOKER` avec la date du téléphone | AD-9 | ✚ |
| FR-25, FR-27 | Indexation, table de connaissances | `index-project`, `project_documents`, index HNSW | AD-6 | ✔ |
| FR-26 | Suppression synchronisée des morceaux | **Colonne `task_id` en cascade** | AD-15 | ✚ |
| FR-28 à FR-31 | Question, recherche, réponse, aucun résultat | `ask-assistant`, `match_project_documents`, seuil | AD-6, §6 | ✔ |
| FR-32 | États de l'assistant (délai de 20 s) | `src/data/assistant.ts`, erreur `network` | AD-10 | ✔ |
| FR-33, FR-36 | Modèle de données, migrations, seed | `supabase/migrations/`, `seed.sql`, **Docker Desktop** | AD-4 | ✚ |
| FR-34, FR-35, FR-38 | Matrice des droits, profils, tests | RLS, `test-rls.mjs` | AD-2, AD-14 | ✔ |
| FR-37 | Edge Functions, clés côté serveur | `supabase/functions/`, secrets, hook de commit | AD-1 | ✔ |
| FR-39 | Tests des parcours mobiles | Maestro, d'abord dans Expo Go, sinon un **build de développement Android gratuit** | AD-14 | ✚ |
| FR-40 | Journal de vibe coding | `docs/journal-vibe-coding.md` | A-6 | ✔ |
| FR-41 | Les 9 écrans | **Table des écrans et de leurs fichiers** (§3) | AD-3 | ✚ |
| FR-42 | Règles communes des formulaires | React Hook Form et Zod, confirmations natives | AD-8 | ✔ |

**Exigences non fonctionnelles** :

| NFR | Briques | |
| --- | --- | --- |
| NFR-1 Erreurs expliquées | `toAppError()` et ses 6 catégories, **NetInfo** pour le bandeau « Hors connexion » | ✚ |
| NFR-2 Sécurité | RLS, clé de service seulement dans `index-project`, hook de commit | ✔ |
| NFR-3 Données réelles | Tout passe par `src/data/` et Supabase | ✔ |
| NFR-4 Performance | Realtime et invalidation du cache, jamais de rechargement en boucle | ✔ |
| NFR-5, NFR-6 Ergonomie et accessibilité | Composants de [DESIGN.md](../ux/DESIGN.md), portrait, thème automatique | ✔ |
| NFR-7 Limites de l'IA | Lecture seule, au plus 5 morceaux, indexation par bouton | ✔ |
| NFR-8 Plateformes | Émulateur Android, vrai iPhone dans Expo Go | ✔ |
| NFR-9 Architecture | Couche `src/data/`, TanStack Query | ✔ |

**Écrans de l'UX** : les 9 écrans, plus le complément du profil (U-2) et la modale « Gérer les tags », ont chacun leur fichier dans la [table du §3](#3-découpage-en-briques).
