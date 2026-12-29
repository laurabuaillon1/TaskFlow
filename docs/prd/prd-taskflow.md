---
title: "PRD — TaskFlow, application mobile de gestion de projet"
template: custom (structure demandée par l'autrice, dérivée du modèle BMad « prd »)
status: final
created: 2026-12-14
updated: 2026-12-29
validated: "2026-12-14 (1re validation BMad : 5 contradictions et 10 oublis corrigés ; 2e validation BMad, alignée sur le cahier des charges : 7 contradictions et 10 oublis corrigés, H-44 à H-48 ajoutées ; H-30 à H-43 tranchées, dont H-30, H-31, H-32, H-36 et H-38 retirées)"
sources:
  - docs/cahier-des-charges.md
  - package.json (Expo SDK 58, expo-router, @supabase/supabase-js déjà présents)
---

# PRD — TaskFlow, application mobile de gestion de projet

## Table des matières

- [0. Objet du document](#0-objet-du-document)
- [1. Vision](#1-vision)
- [2. Utilisateurs cibles](#2-utilisateurs-cibles) : besoins, non-utilisateurs, parcours UJ-n
- [3. Glossaire](#3-glossaire)
- [4. Fonctionnalités](#4-fonctionnalités) : exigences FR-1 à FR-43
- [5. Hors périmètre explicite](#5-hors-périmètre-explicite)
- [6. Périmètre du MVP](#6-périmètre-du-mvp) : dans le MVP, reporté, priorités
- [7. Exigences non fonctionnelles](#7-exigences-non-fonctionnelles) : NFR-1 à NFR-9
- [8. Critères de réussite](#8-critères-de-réussite) : SM-1 à SM-6
- [9. Questions ouvertes et risques](#9-questions-ouvertes-et-risques)
- [10. Index des hypothèses](#10-index-des-hypothèses) : H-1 à H-51
- [Annexe A — Carte des lots](#annexe-a--carte-des-lots)
- [Annexe B — Traçabilité du cahier des charges](#annexe-b--traçabilité-du-cahier-des-charges)
- [Annexe C — Correspondance des anciens identifiants](#annexe-c--correspondance-des-anciens-identifiants)

## 0. Objet du document

**À quoi il sert.** Ce PRD (_Product Requirements Document_) dit **quoi** construire, pour qui, et comment juger la réussite de TaskFlow. Il ne dit pas comment coder. C'est la référence unique du projet : tout y est, y compris les diagrammes et les choix techniques déjà connus (notamment au [§4.7](#47-backend-et-sécurité)).

**Pour qui.** Toi (développeuse, en solo), l'assistant IA de vibe coding qui génère le code, et l'évaluateur du projet.

**Source.** Le [cahier des charges](../cahier-des-charges.md), recopié tel quel dans le dépôt.

**Légende des étiquettes**

| Étiquette | Signification                                                                                                                                                                                                                                                    |
| --------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **[CDC]** | Exigé par le cahier des charges. Non négociable.                                                                                                                                                                                                                 |
| **[H-n]** | Hypothèse numérotée : un choix qui ne vient pas du cahier des charges. Son statut, **confirmée** (validée par toi) ou **retirée** (abandonnée pour coller au cahier des charges ; son numéro n'est pas réutilisé), est donné au [§10](#10-index-des-hypothèses). |

**Identifiants utilisés :** FR = exigence fonctionnelle, NFR = exigence non fonctionnelle, SM = critère de réussite, UJ = parcours utilisateur, OQ = question ouverte, E = lot de développement, H = hypothèse. Les numéros ne sont jamais réutilisés. Les anciens identifiants (INV, OKR) sont convertis à l'[annexe C](#annexe-c--correspondance-des-anciens-identifiants).

## 1. Vision

Les équipes de la startup TaskFlow ont besoin de suivre leurs projets et leurs tâches depuis leur smartphone, avec des droits clairs : qui voit quoi, qui peut modifier ou supprimer quoi. TaskFlow est une application mobile (Expo / React Native) branchée sur un vrai backend Supabase. Elle permet de gérer des projets, leurs membres et leurs tâches, et de suivre l'avancement dans un tableau de bord. [CDC] Cette livraison est un projet de formation : elle est démontrée sur simulateur avec quatre comptes de démo et développée en solo, en vibe coding, sur 4 à 6 semaines. [H-1]

TaskFlow embarque aussi un **assistant IA** qui permet de retrouver vite l'information d'un projet sans tout relire. L'utilisateur pose une question en langage courant. L'assistant cherche les morceaux les plus pertinents dans la base de connaissances des seuls projets dont l'utilisateur est membre, puis rédige une réponse fondée sur ces morceaux et en affiche les sources. Quand rien d'assez pertinent n'existe, il le dit au lieu d'inventer. Les appels à l'IA passent par le serveur : aucune clé secrète n'est jamais présente dans l'application. [CDC]

## 2. Utilisateurs cibles

Le rôle se définit **projet par projet** : une même personne peut être propriétaire d'un projet et membre d'un autre. [H-2] Tout utilisateur connecté peut créer un projet, dont il devient le propriétaire. [H-4]

### 2.1 Besoins (format JTBD)

> JTBD (_Jobs To Be Done_) : on décrit le besoin du point de vue de la personne, sous la forme « Je veux… pour… ».

| Utilisateur      | Besoins                                                                                                                                                                                                                                                                                                                                                                                                                                              | Origine       |
| ---------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------- |
| **Visiteur**     | Je veux créer un compte et me connecter avec mon email et un mot de passe, pour accéder à mes projets. Je veux retrouver ma session à chaque ouverture, pour ne pas ressaisir mon mot de passe.                                                                                                                                                                                                                                                      | [CDC]         |
| **Propriétaire** | Je veux créer et cadrer un projet (dates, statut), pour organiser le travail de l'équipe. Je veux composer l'équipe, pour que seules les bonnes personnes voient le projet. Je veux garder la main sur les actions sensibles (suppression, clôture, réouverture), pour éviter les erreurs irréversibles. Je veux voir l'avancement, pour savoir où en est le projet. Je veux alimenter la base de connaissances, pour que l'assistant réponde juste. | [CDC] + [H-3] |
| **Membre**       | Je veux voir les projets dont je fais partie, pour savoir où je travaille. Je veux créer des tâches et les faire avancer, pour suivre mon travail. Je veux savoir ce qui m'est assigné et ce qui est en retard, pour prioriser. Je veux poser une question à l'assistant, pour retrouver une information sans tout relire.                                                                                                                           | [CDC] + [H-3] |
| **Évaluateur**   | Je veux vérifier que l'app tourne vraiment, que les données viennent de Supabase, que les droits tiennent et que l'IA cite ses sources sans fuite entre projets, pour valider le projet.                                                                                                                                                                                                                                                             | [CDC]         |

### 2.2 Non-utilisateurs

Le cahier des charges n'en définit pas : seuls les utilisateurs du §2.1 sont visés.

### 2.3 Parcours clés

> Comptes de démo, tels qu'ils existent dans la base [H-40] :
>
> - **Marie** : propriétaire de « Lancement site vitrine » et de « Refonte appli mobile », membre de « Lancement site e-commerce ». Persona propriétaire des parcours.
> - **Paul** : membre de « Lancement site vitrine », propriétaire de « Lancement site e-commerce », non-membre de « Refonte appli mobile ». Persona membre des parcours.
> - **Tom** : membre de « Lancement site vitrine » et de « Refonte appli mobile ». Utilisé par les tests des droits du membre.
> - **Léa** : ne partage aucun projet avec les autres. Utilisée par les tests de visibilité des profils (FR-35).
>
> Le projet partagé est « Lancement site vitrine ». Le projet privé de Marie, sans Paul, est « Refonte appli mobile ».

|              | **UJ-1 — Marie lance un projet et compose son équipe**                                                                                                                                                                                                                                                          |
| ------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Persona      | Marie, propriétaire |
| Précondition | Marie et Paul ont déjà un compte. |
| Entrée       | Écran de connexion |
| Étapes       | 1. Se connecte (FR-2). 2. Complète son profil et ajoute un avatar (FR-5). 3. Crée le projet « Lancement newsletter » avec ses dates (FR-7). 4. Ajoute Paul par son email (FR-12). 5. Crée trois tâches avec priorité, échéance et tags (FR-14, FR-18). 6. Assigne une tâche à Paul (FR-16). |
| Résultat     | Le projet est prêt, visible par Marie et Paul seulement.                                                                                                                                                                                                                                                       |

|              | **UJ-2 — Paul fait avancer son travail**                                                                                                                                                                                                    |
| ------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Persona      | Paul, membre                                                                                                                                                                                                                                |
| Précondition | UJ-1 est fait. Marie a l'app ouverte sur un autre simulateur.                                                                                                                                                                                |
| Entrée       | Écran de connexion                                                                                                                                                                                                                           |
| Étapes       | 1. Se connecte (FR-2). 2. Voit seulement ses projets (FR-6). 3. Filtre « mes tâches » (FR-19). 4. Passe une tâche En cours, puis Terminée (FR-17). 5. Marie voit le changement sans recharger (FR-20), et l'avancement monte (FR-21, FR-22). |
| Résultat     | Toute l'équipe voit un suivi à jour.                                                                                                                                                                                                         |

|              | **UJ-3 — Marie interroge l'assistant**                                                                                                                                                                                                                                                                                         |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Persona      | Marie, propriétaire                                                                                                                                                                                                                                                                                                            |
| Précondition | Le projet contient des tâches.                                                                                                                                                                                                                                                                                                 |
| Entrée       | Écran Détail du projet                                                                                                                                                                                                                                                                                                          |
| Étapes       | 1. Appuie sur « Mettre à jour les connaissances » (FR-25). 2. Pose la question « Quelles tâches bloquent la mise en ligne ? » (FR-28). 3. Reçoit une réponse avec ses sources : type, titre et extrait (FR-29, FR-30). 4. Pose une question hors sujet : « aucune information pertinente » (FR-31). |
| Résultat     | Une réponse fiable et vérifiable.                                                                                                                                                                                                                                                                                              |

|              | **UJ-4 — Contrôle d'isolation (démo évaluateur)**                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Persona      | Paul, non-membre du projet privé de Marie                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| Précondition | Marie a un second projet privé, sans Paul, déjà indexé.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| Entrée       | Liste des projets de Paul                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| Étapes       | 1. Le projet privé n'est pas dans sa liste (FR-6). 2. Un accès direct forcé est refusé, avec un message clair (FR-8, FR-34). 3. Le projet privé n'est pas proposé dans l'assistant (FR-28). 4. Depuis son propre projet, une question dont la réponse n'existe que dans le projet privé donne « aucune information pertinente », sans aucune source de ce projet (FR-29, FR-31). 5. Un appel direct à la fonction serveur avec l'identifiant du projet privé est refusé (FR-29). 6. Quand Marie modifie une tâche du projet privé, Paul ne reçoit aucune mise à jour (FR-20). |
| Résultat     | L'évaluateur constate que les droits tiennent.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 |

|              | **UJ-5 — La session expire**                                                                                                                                                   |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Persona      | Paul                                                                                                                                                                          |
| Précondition | Paul s'est connecté il y a longtemps.                                                                                                                                         |
| Entrée       | Ouverture de l'app                                                                                                                                                             |
| Étapes       | 1. Si la session est renouvelable, il arrive directement sur le tableau de bord. 2. Sinon, il arrive sur l'écran de connexion avec un message explicite, sans plantage (FR-3). |
| Résultat     | Aucun écran blanc, et Paul sait quoi faire.                                                                                                                                   |

|              | **UJ-6 — Un nouvel utilisateur crée son compte** |
| ------------ | --- |
| Persona      | Nouvel utilisateur, sans compte |
| Précondition | L'email utilisé n'a pas encore de compte. |
| Entrée       | Écran d'inscription |
| Étapes       | 1. S'inscrit avec son email et un mot de passe d'au moins 8 caractères (FR-1). 2. Son profil est créé (FR-4). 3. Saisit son prénom et son nom (FR-5). 4. Arrive sur un tableau de bord vide, sans aucun projet (FR-6). 5. Ferme l'app, la rouvre et est toujours connecté (FR-3). |
| Résultat     | Le compte existe, et la personne ne voit aucun projet tant qu'on ne l'y a pas ajoutée. |

```mermaid
flowchart TD
    A[Ouverture de l'app] --> B{Session valide ?}
    B -- oui --> D[Tableau de bord]
    B -- "expirée, renouvelable" --> D
    B -- "non / expirée" --> C[Connexion avec message] --> D
    D --> E[Liste des projets] --> F[Détail du projet]
    F --> G[Tâches : créer, assigner, changer d'état]
    F --> H[Membres : réservé au propriétaire]
    F --> N[Mise à jour des connaissances]
    F --> I[Assistant IA : question → réponse + sources]
```

_Navigation principale, de l'ouverture de l'app jusqu'aux écrans de travail._

## 3. Glossaire

Chaque terme est défini une seule fois ici et utilisé tel quel dans tout le document.

**Termes métier**

| Terme                 | Définition                                                                                                                                                                                         |
| --------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Utilisateur           | Personne qui a un compte TaskFlow.                                                                                                                                                                 |
| Visiteur              | Personne sans compte ou déconnectée.                                                                                                                                                               |
| Profil                | Fiche d'un utilisateur : prénom, nom, avatar facultatif.                                                                                                                                           |
| Projet                | Conteneur de travail : nom, date de début, date de fin, statut.                                                                                                                       |
| Statut du projet      | **Actif** (on y travaille) ou **clôturé** (lecture seule).                                                                                                                                         |
| Rôle                  | Place d'un utilisateur dans un projet : propriétaire ou membre.                                                                                                                                    |
| Propriétaire          | Utilisateur qui a créé le projet. Il est aussi membre du projet, et il est seul à faire les actions sensibles. Il y en a un seul par projet.                                                       |
| Membre                | Utilisateur qui appartient à un projet. Au sens large, le propriétaire est aussi membre. Dans la matrice des droits, « membre » désigne un membre qui n'est pas propriétaire.                      |
| Non-membre            | Utilisateur qui n'appartient pas au projet. Il n'en voit rien.                                                                                                                                     |
| Ancien membre         | Libellé affiché sur une tâche terminée dont l'assigné a été retiré du projet.                                                                                                                      |
| Tâche                 | Travail à faire dans un projet : titre, assigné, état, priorité, échéance, tags.                                                                                                      |
| Assigné               | Le membre responsable d'une tâche. Une tâche peut n'avoir aucun assigné.                                                                                                                           |
| État                  | Avancement d'une tâche : **à faire**, **en cours** ou **terminée**.                                                                                                                                |
| Tâche verrouillée     | Tâche terminée. Personne ne peut la modifier ni la supprimer directement.                                                                                                                          |
| Réouverture           | Action du propriétaire qui repasse une tâche verrouillée à l'état en cours.                                                                                                                        |
| Priorité              | Importance d'une tâche : basse, moyenne ou haute.                                                                                                                                                  |
| Échéance              | Date à laquelle une tâche doit être terminée.                                                                                                                                                      |
| Tâche en retard       | Tâche dont l'échéance est antérieure à la date du jour (sur le téléphone) et qui n'est pas terminée. C'est une valeur **calculée**, pas un état : un sous-ensemble des tâches à faire et en cours. |
| Tag                   | Étiquette libre, propre à un projet, posée sur des tâches pour les classer.                                                                                                                        |
| Document de démonstration | Texte fourni avec les données de démo, rattaché à un projet, qui alimente la base de connaissances.                                                                                                      |
| Avancement            | Pourcentage de tâches terminées dans un projet.                                                                                                                                                    |
| Indicateurs           | Les compteurs de tâches et l'avancement d'un projet, affichés dans son détail. Le tableau de bord montre les mêmes compteurs, additionnés sur tous les projets de l'utilisateur.                   |
| Synthèse              | Résumé chiffré des tâches, par projet ou par membre.                                                                                                                                               |
| Base de connaissances | Ensemble des morceaux d'un projet dans lesquels l'assistant IA cherche.                                                                                                                            |
| Morceau (chunk)       | Extrait de texte découpé dans une tâche ou un document de démonstration, enregistré avec son embedding, ses métadonnées et son projet.                                                      |
| Indexation            | Opération qui découpe les contenus d'un projet en morceaux et calcule leurs embeddings.                                                                                                            |
| Source                | Morceau cité dans une réponse de l'assistant, affiché avec son type, son titre et un extrait. Il ne s'ouvre pas (FR-30, H-38).                                                                                                               |
| Seuil de pertinence   | Similarité minimale pour qu'un morceau soit jugé assez proche de la question.                                                                                                                      |
| Assistant IA          | Écran où l'on pose une question sur un projet et où l'on reçoit une réponse avec ses sources.                                                                                                      |
| Comptes de démo       | Les quatre utilisateurs du seed (Marie, Paul, Tom et Léa, voir §2.3), qui servent à vérifier les rôles et les droits.                                                                                                    |
| Matrice des droits    | Tableau qui croise chaque table, chaque action et chaque rôle (voir FR-34).                                                                                                                        |

**Termes techniques et de méthode**

| Terme              | Définition                                                                                                                                                                                           |
| ------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| PRD                | _Product Requirements Document_ : ce document.                                                                                                                                                       |
| MVP                | _Minimum Viable Product_ : la plus petite version complète et utilisable du produit.                                                                                                                 |
| Supabase           | Service en ligne qui fournit la base PostgreSQL, les comptes (Auth), le stockage de fichiers (Storage), le temps réel (Realtime) et des fonctions serveur (Edge Functions).                          |
| RLS                | _Row Level Security_ : règles écrites dans la base, qui filtrent ligne par ligne ce que chaque utilisateur peut lire ou modifier. C'est la vraie barrière de sécurité, même si l'app est contournée. |
| Politique (policy) | Une règle RLS.                                                                                                                                                                                       |
| Edge Function      | Petit programme qui tourne sur les serveurs Supabase et peut garder des clés secrètes.                                                                                                               |
| Embedding          | Liste de nombres (un vecteur) qui représente le sens d'un texte. Deux textes de sens proche ont des vecteurs proches.                                                                                |
| pgvector           | Extension PostgreSQL qui stocke les embeddings et retrouve les plus proches.                                                                                                                         |
| RAG                | _Retrieval-Augmented Generation_ : on cherche d'abord les morceaux pertinents, puis l'IA répond uniquement à partir d'eux, en les citant.                                                            |
| Realtime           | Fonction Supabase qui prévient l'app quand une donnée change, sans recharger l'écran.                                                                                                                |
| Migration SQL      | Fichier qui crée ou modifie la structure de la base, et qu'on peut rejouer.                                                                                                                          |
| Seed               | Jeu de données de démonstration chargé dans la base.                                                                                                                                                 |
| Lot (epic)         | Gros morceau de fonctionnalité qu'on peut voir fonctionner seul (voir l'[annexe A](#annexe-a--carte-des-lots)).                                                                                      |
| Vibe coding        | Développement par itérations courtes avec un assistant IA génératif. Le code produit est relu, testé, corrigé et versionné.                                                                          |

## 4. Fonctionnalités

> Les règles de droits et de verrouillage sont appliquées **dans la base de données** (RLS, contraintes, triggers), et pas seulement dans les écrans, car un écran peut être contourné. Chaque critère « refusé par la base » se vérifie par une requête directe faite avec le compte concerné.

### 4.1 Authentification et profil

**FR-1 — Inscription.** Un visiteur crée un compte avec un email et un mot de passe, via Supabase Auth. Le mot de passe compte au moins 8 caractères (réglage à modifier dans Supabase Auth, dont la valeur par défaut est 6). La confirmation de l'email est désactivée pour la démo. [CDC] [H-14] [H-33]
Réalise UJ-6.
Critères :

- Un mot de passe de 7 caractères est refusé, avec un message sous le champ ; il est aussi refusé par Supabase Auth si l'app est contournée.
- Avec un email déjà utilisé, l'inscription affiche « Cet email est déjà utilisé », et aucun second compte n'est créé.

**FR-2 — Connexion et déconnexion.** Connexion par email et mot de passe. Déconnexion depuis l'écran Profil. [CDC]
Réalise UJ-1, UJ-2, UJ-5.
Critères :

- Après la déconnexion, l'écran de connexion s'affiche.

**FR-3 — Persistance et expiration de session.** La session est conservée et renouvelée automatiquement. Une session expirée qui ne peut pas être renouvelée renvoie vers la connexion, avec un message. [CDC]
Réalise UJ-5, UJ-6.
Critères :

- Après fermeture complète puis réouverture de l'app, l'utilisateur arrive sur le tableau de bord sans ressaisir son mot de passe.
- Si la session est révoquée côté Supabase, l'app affiche l'écran de connexion avec un message, sans écran blanc ni plantage.

**FR-4 — Profil créé à l'inscription.** Chaque compte Supabase Auth reçoit automatiquement un profil (prénom, nom, avatar facultatif). [CDC]
Réalise UJ-6.
Critères :

- Juste après l'inscription, une ligne existe dans `profiles` pour ce compte, visible dans le tableau Supabase.

**FR-5 — Consulter et modifier son profil.** Le prénom et le nom sont obligatoires. L'avatar est facultatif, stocké dans Supabase Storage, en JPEG ou PNG de 2 Mo maximum. Tout est modifiable à tout moment depuis l'écran Profil, et seulement par son titulaire. [CDC] [H-13]
Réalise UJ-1, UJ-6.
Critères :

- Un avatar choisi s'affiche sur le profil, et le fichier se trouve dans le bucket Storage, dans le dossier de cet utilisateur. Un autre utilisateur ne peut pas remplacer cet avatar.
- Une image de plus de 2 Mo, ou dans un autre format, est refusée avec un message clair.
- Un prénom modifié apparaît au prochain affichage de la liste des membres des projets partagés.

### 4.2 Projets et membres

**FR-6 — Liste de mes projets.** L'utilisateur voit les projets dont il est membre, et seulement ceux-là, avec leur statut et son rôle. [CDC]
Réalise UJ-2, UJ-4, UJ-6.
Critères :

- Connecté en Paul, la liste affiche exactement les projets où Paul figure dans `project_members`. Le projet privé de Marie n'y est pas.

**FR-7 — Créer un projet.** Tout utilisateur connecté crée un projet (nom, date de début, date de fin), dont il devient propriétaire. La date de fin doit être postérieure ou égale à la date de début. [CDC] [H-4] [H-34] [H-39]
Réalise UJ-1.
Critères :

- Une date de fin antérieure à la date de début bloque l'enregistrement, avec un message sous le champ.

**FR-8 — Détail d'un projet.** L'écran de détail montre les membres, les tâches, les tags et les indicateurs du projet (les compteurs de FR-21 et l'avancement de FR-22, pour ce projet seul). [CDC] [H-45]
Réalise UJ-1, UJ-2, UJ-4.
Critères :

- Un non-membre qui force l'accès direct à un projet reçoit un refus et un message clair. Méthode : connecté en Paul, ouvrir le lien direct de l'écran projet (Expo Router rend chaque écran accessible par un lien) avec l'identifiant du projet privé de Marie.
- Les indicateurs du détail d'un projet sont égaux aux valeurs attendues pour ce projet dans le seed.

**FR-9 — Modifier un projet.** Seul le propriétaire modifie le projet. [CDC] [H-3]
Réalise UJ-1.
Critères :

- Connecté en Paul, les boutons Modifier, Supprimer et Gérer les membres sont absents. Une requête directe de Paul pour modifier le projet est refusée par la base (testé par script).
- Une nouvelle date de fin antérieure à l'échéance d'une tâche du projet bloque l'enregistrement, avec un message sous le champ, et elle est refusée par la base. [H-51]

**FR-10 — Statut actif / clôturé.** Seul le propriétaire clôture ou réactive un projet. Un projet clôturé est en lecture seule : aucune tâche ni aucun tag ne peut y être créé, modifié ou supprimé directement. Lire restant permis, l'assistant IA reste utilisable sur un projet clôturé ; en revanche, l'indexation (une écriture) y est bloquée. Une date de fin dépassée ne clôture pas le projet automatiquement. [CDC] [H-7] [H-35]
Réalise —.
Critères :

- Dans un projet clôturé, les formulaires sont en lecture seule, et la création forcée d'une tâche est refusée par la base.
- Dans un projet clôturé, une question à l'assistant obtient une réponse, et le bouton « Mettre à jour les connaissances » est absent.

**FR-11 — Supprimer un projet.** Seul le propriétaire supprime un projet, après une confirmation explicite, et seulement si le projet est clôturé. La suppression emporte tout son contenu : tâches (y compris les tâches verrouillées), tags, membres et morceaux. C'est la **seule exception** aux verrous de FR-10 et FR-17, et la base doit l'autoriser explicitement. [CDC] [H-8] [H-9]
Réalise —.
Critères :

- La suppression d'un projet actif est refusée avec un message (« Clôturez le projet avant de le supprimer »).
- Après clôture et confirmation, le projet disparaît pour tous ses membres, même s'il contient des tâches verrouillées, et il ne reste aucune ligne liée (tâches, morceaux) dans la base.

**FR-12 — Ajouter un membre.** Le propriétaire ajoute un membre en saisissant l'email **exact** d'un compte existant. Une fonction côté serveur renvoie uniquement cette personne. Comme l'ajout de membres est réservé au propriétaire, seul le propriétaire du projet concerné peut appeler cette fonction : personne d'autre ne peut s'en servir pour savoir si un email a un compte. Aucun écran ni aucune requête ne liste tous les utilisateurs, et aucun email d'invitation n'est envoyé. [CDC] [H-11]
Réalise UJ-1.
Critères :

- Un email inconnu affiche « Aucun compte avec cet email ».
- Le même email ajouté deux fois est refusé.
- La fonction de recherche ne renvoie rien pour un email partiel (par exemple « bru »), ni aucune liste de comptes.
- Connecté en Paul (membre, pas propriétaire), un appel direct à la fonction de recherche est refusé.

**FR-13 — Retirer un membre.** Seul le propriétaire retire un membre. Chaque projet a exactement un propriétaire, qui est toujours membre et ne peut pas se retirer lui-même. Les tâches non terminées du membre retiré perdent leur assigné. Ses tâches verrouillées gardent leur assigné, affiché « ancien membre ». [CDC] [H-5] [H-10]
Réalise —.
Critères :

- Après le retrait de Paul, ses tâches en cours n'ont plus d'assigné, et ses tâches verrouillées affichent « ancien membre ».
- Le propriétaire n'a aucune option pour se retirer lui-même, et une tentative forcée est refusée par la base.

**FR-43 — Quitter un projet.** Un membre qui n'est pas propriétaire quitte lui-même un projet actif, après une confirmation explicite. Les effets sont ceux d'un retrait (FR-13) : ses tâches non terminées perdent leur assigné, et ses tâches verrouillées gardent leur assigné, affiché « ancien membre ». Le projet disparaît de sa liste, et seul le propriétaire peut l'y ajouter de nouveau. Le propriétaire ne peut pas quitter son projet (FR-13). Un projet clôturé est en lecture seule : on ne peut pas le quitter (FR-10). [H-50]
Réalise —.
Critères :

- Connecté en Paul, « Quitter le projet » retire Paul de « Lancement site vitrine » après confirmation. Le projet n'est plus dans sa liste, et ses tâches en cours n'ont plus d'assigné.
- Connectée en Marie (propriétaire), l'option est absente, et une tentative forcée est refusée par la base.
- Dans un projet clôturé, l'option est absente, et une tentative forcée est refusée par la base.
- Un membre ne peut retirer que lui-même : le retrait d'un autre membre reste refusé (FR-13).

### 4.3 Tâches

**FR-14 — Créer, consulter et modifier une tâche.** Dans un projet actif, un membre ou le propriétaire crée, consulte et modifie une tâche : titre (obligatoire), priorité (basse, moyenne, haute) et échéance (obligatoire, au plus tard à la date de fin du projet). Une tâche verrouillée ne se modifie pas (FR-17). [CDC] [H-3] [H-15] [H-39] [H-49]
Réalise UJ-1.
Critères :

- Un titre vide bloque l'enregistrement, avec un message sous le champ.
- Une échéance vide bloque l'enregistrement, avec un message sous le champ. Une tâche sans échéance est aussi refusée par la base.
- Une échéance postérieure à la date de fin du projet bloque l'enregistrement, avec un message sous le champ. Elle est aussi refusée par la base.

**FR-15 — Supprimer une tâche.** Seul le propriétaire supprime une tâche, après une confirmation explicite. Une tâche verrouillée ne peut jamais être supprimée directement. [CDC] [H-8]
Réalise —.
Critères :

- Connecté en Paul, le bouton Supprimer est absent, et une suppression forcée est refusée par la base.
- La suppression forcée d'une tâche verrouillée est refusée par la base, même pour le propriétaire.

**FR-16 — Assigner une tâche.** Au moment de l'assignation, une tâche ne peut être assignée qu'à un membre du projet, ou à personne. [CDC]
Réalise UJ-1.
Critères :

- Le choix d'assignation ne propose que les membres du projet. Une tentative d'assigner un non-membre par requête directe est refusée par la base.

**FR-17 — États et tâche verrouillée.** Une tâche passe par trois états : à faire, en cours, terminée. Une tâche terminée est verrouillée : personne ne la modifie ni ne la supprime directement. Seul le propriétaire peut la rouvrir, et elle repasse alors en cours. [CDC] [H-6]
Réalise UJ-2.
Critères :

- Sur une tâche verrouillée, le formulaire passe en lecture seule. Une modification forcée par requête directe est refusée par la base, y compris pour le propriétaire tant qu'il n'a pas rouvert la tâche.

```mermaid
stateDiagram-v2
    [*] --> AFaire : création
    AFaire --> EnCours : membre ou propriétaire
    EnCours --> AFaire : membre ou propriétaire
    EnCours --> Terminee : membre ou propriétaire
    AFaire --> Terminee : membre ou propriétaire
    Terminee --> EnCours : réouverture, propriétaire seulement
    note right of Terminee : tâche verrouillée, ni modification ni suppression
```

_Cycle de vie d'une tâche. Dans un projet clôturé, aucune transition n'est possible (FR-10)._

**FR-18 — Tags.** Les tags sont propres à chaque projet. Dans un projet actif, les membres créent des tags et les posent sur les tâches (ou les retirent), ce qui revient à modifier la tâche. Seul le propriétaire supprime un tag. Un tag posé sur au moins une tâche verrouillée ne peut pas être supprimé, car cela modifierait une tâche terminée : la suppression est refusée avec le message « Ce tag est utilisé sur une tâche terminée ». [CDC] [H-16] [H-44]
Réalise UJ-1.
Critères :

- Connecté en Paul, créer et poser un tag fonctionne. Supprimer un tag est absent de l'écran et refusé par la base.
- Connectée en Marie, la suppression d'un tag posé sur une tâche verrouillée affiche le message prévu, et une suppression forcée est refusée par la base.

**FR-19 — Filtrer et trier.** Les tâches se filtrent par état, priorité, membre, tag et échéance, et se trient selon ces mêmes critères : état, priorité, membre, tag ou échéance. [CDC]
Réalise UJ-2.
Critères :

- Un filtre combiné (par exemple « haute priorité + assignée à Paul ») n'affiche que les tâches qui respectent les deux critères. Le nombre affiché correspond à une requête SQL de contrôle.
- Pour chacun des 5 critères de tri, l'ordre affiché correspond à celui d'une requête SQL de contrôle.

**FR-20 — Mises à jour sans recharger.** Les changements des autres membres s'affichent sans recharger toute l'app, à l'aide de Supabase Realtime ou d'un rafraîchissement maîtrisé (choix à faire dans OQ-2). Les notifications de changement obéissent aux mêmes droits que la lecture : un utilisateur ne reçoit aucun événement d'un projet dont il n'est pas membre. [CDC] [H-24]
Réalise UJ-2, UJ-4.
Critères :

- Avec deux simulateurs ouverts, un changement d'état fait par Paul apparaît chez Marie dans le délai fixé par SM-6.
- Quand Marie modifie une tâche de son projet privé, l'écran de Paul ne change pas, et son app ne reçoit aucun événement.

### 4.4 Tableau de bord

**FR-21 — Compteurs de tâches.** Le tableau de bord affiche le nombre de tâches à faire, en cours et terminées, additionné sur **tous les projets dont l'utilisateur est membre**. Le détail d'un projet affiche les mêmes compteurs pour ce projet seul (FR-8). Le nombre de tâches en retard est affiché à part : c'est un sous-ensemble des deux premiers compteurs, donc les compteurs ne s'additionnent pas. Une tâche est en retard quand son échéance est antérieure à la date du jour sur le téléphone. [CDC] [H-17] [H-45]
Réalise UJ-2.
Critères :

- Avec le jeu de démo, les compteurs affichés sont égaux aux valeurs attendues notées dans le seed, sur le tableau de bord (tous projets) comme dans le détail de chaque projet.
- Une tâche dont l'échéance était hier et qui n'est pas terminée est comptée en retard, **et** reste comptée dans « à faire » ou « en cours ». Une fois terminée, elle n'est plus en retard.

**FR-22 — Avancement.** Avancement d'un projet = tâches terminées ÷ total des tâches. Un projet sans tâche affiche 0 %. [CDC] [H-18]
Réalise UJ-2.
Critères :

- Le pourcentage affiché est égal au résultat d'une requête de contrôle sur les données de démo.

**FR-23 — Synthèse.** Une synthèse par projet (obligatoire), et par membre si le temps le permet, est calculée par des vues ou des requêtes Supabase. Elle ne compte que les projets dont l'utilisateur est membre. [CDC] [H-19]
Réalise UJ-2, UJ-4.
Critères :

- Connecté en Paul, les chiffres n'incluent jamais les tâches du projet privé de Marie.

### 4.5 Base de connaissances

**FR-24 — Notes de projet (retirée).** Retirée pour s'en tenir au cahier des charges, qui laisse le choix des sources de la base de connaissances (« descriptions, notes, tâches ou documents de démonstration »). La base de connaissances s'appuie sur les tâches et des documents de démonstration (FR-25). [CDC] [H-22]

**FR-25 — Indexation.** Le propriétaire lance l'indexation avec le bouton « Mettre à jour les connaissances », sur l'écran Détail du projet. Les sources indexées sont les tâches du projet (titre) et les documents de démonstration rattachés au projet. Pas de PDF ni d'images. Le découpage en morceaux et le calcul des embeddings se font dans une Edge Function. Une nouvelle indexation remplace les anciens morceaux du projet, sans doublon. L'écran affiche le nombre de morceaux indexés et la date de la dernière mise à jour. [CDC] [H-20] [H-21] [H-37]
Réalise UJ-3.
Critères :

- Après l'indexation, le nombre de morceaux affiché est égal au nombre de lignes de ce projet dans la table de connaissances.
- Deux indexations successives donnent le même nombre de morceaux.

**FR-26 — Suppression synchronisée.** Supprimer une tâche ou un projet supprime aussitôt ses morceaux, sans attendre la prochaine indexation. L'assistant ne peut jamais citer un élément supprimé. [H-23]
Réalise —.
Critères :

- Après la suppression d'une tâche indexée, la table de connaissances ne contient plus aucun morceau de cette tâche, et l'assistant ne la cite plus.

**FR-27 — Table de connaissances.** L'extension pgvector est activée. La table de connaissances contient au minimum le texte, l'embedding, les métadonnées (type de source, identifiant, titre) et l'identifiant du projet. Un index vectoriel est adapté au volume de démo (son type sera choisi à l'architecture). Seuls les membres du projet peuvent lire ses morceaux. [CDC]
Réalise UJ-4.
Critères :

- Connecté en Paul, une lecture directe de la table de connaissances ne renvoie que les morceaux de ses projets.

### 4.6 Assistant IA

**FR-28 — Poser une question.** Sur l'écran Assistant IA, l'utilisateur choisit un projet (seuls ceux dont il est membre lui sont proposés) et saisit une question en langage courant. [CDC]
Réalise UJ-3, UJ-4.
Critères :

- Connecté en Paul, le projet privé de Marie n'apparaît pas dans le choix de projet.

**FR-29 — Recherche par similarité.** Une fonction de recherche, exécutée côté serveur, retrouve les morceaux les plus proches de la question. Elle filtre selon le projet choisi **et** selon l'appartenance de l'utilisateur. [CDC]
Réalise UJ-3, UJ-4.
Critères :

- Un appel direct à l'Edge Function avec l'identifiant d'un projet dont l'utilisateur n'est pas membre est refusé.
- Depuis son propre projet, une question de Paul dont la réponse n'existe que dans le projet privé de Marie ne renvoie aucune source de ce projet.

**FR-30 — Réponse avec sources.** La réponse est rédigée uniquement à partir des morceaux retrouvés. Chaque source affiche son type (tâche ou document de démonstration), son titre et un extrait. [CDC]
Réalise UJ-3.
Critères :

- Sur les 8 questions du jeu de test qui portent sur le sujet, au moins 7 réponses sont jugées justes (niveau Bon de SM-3 ; 6 au minimum, niveau Passable), et chacune affiche au moins une source issue du bon projet.

**FR-31 — Aucune information pertinente.** Si aucun morceau n'atteint le seuil de pertinence (OQ-3), l'app affiche l'état « Aucune information suffisamment pertinente dans ce projet », sans demander au modèle de produire une réponse. [CDC]
Réalise UJ-3, UJ-4.
Critères :

- Les 2 questions hors sujet du jeu de test affichent cet état.

**FR-32 — États de l'écran Assistant IA.** L'écran gère trois états : chargement, erreur réseau (avec un bouton Réessayer) et aucun résultat. Le chargement ne dure jamais indéfiniment : au bout de 20 secondes sans réponse, l'écran passe à l'état d'erreur, avec le bouton Réessayer. [CDC] [H-47]
Réalise —.
Critères :

- En mode avion, l'envoi d'une question affiche un message d'erreur réseau compréhensible et le bouton Réessayer.
- Si la fonction serveur ne répond pas (simulée par une pause volontaire de plus de 20 s), l'état d'erreur s'affiche au bout de 20 s.

### 4.7 Backend et sécurité

**FR-33 — Modèle de données.** La base contient les 6 tables du cahier des charges (`profiles`, `projects`, `project_members`, `tasks`, `tags`, `task_tags`), plus un ajout justifié : la table de connaissances `project_documents`. Elle définit les clés primaires et étrangères, les contraintes, les valeurs par défaut et les index utiles. Les profils sont reliés à Supabase Auth. Chaque saisie est validée deux fois : dans l'app, avec un message clair, puis par les contraintes de la base. [CDC] [H-41]
Réalise —.
Critères :

- Une saisie invalide envoyée directement à la base, sans passer par l'app (par exemple un titre vide ou une date de fin antérieure à la date de début), est rejetée par une contrainte.

```mermaid
erDiagram
    PROFILES ||--o{ PROJECT_MEMBERS : "est membre via"
    PROJECTS ||--o{ PROJECT_MEMBERS : "a pour membres"
    PROJECTS ||--o{ TASKS : contient
    PROJECTS ||--o{ TAGS : définit
    PROJECTS ||--o{ PROJECT_DOCUMENTS : "a pour connaissances"
    TASKS ||--o{ TASK_TAGS : porte
    TAGS ||--o{ TASK_TAGS : "est posé sur"
    PROFILES |o--o{ TASKS : "est assigné à"
```

_Modèle de données : les 6 tables du cahier des charges, plus la table de connaissances `project_documents`._

**FR-34 — Matrice des droits.** Les droits sont appliqués par RLS, selon la matrice ci-dessous. Sauf mention contraire, les colonnes Propriétaire et Membre s'entendent pour un projet **actif**. Dans un projet clôturé, tout est en lecture seule, sauf la réactivation et la suppression par le propriétaire (FR-10, FR-11). [CDC] [H-3] [H-12]
Réalise UJ-4.

| Table ou ressource     | Action                                                    | Propriétaire                                                                                   | Membre                     | Non-membre |
| ---------------------- | --------------------------------------------------------- | ---------------------------------------------------------------------------------------------- | -------------------------- | ---------- |
| `projects`             | lire                                                      | ✔                                                                                              | ✔                          | ✘          |
|                        | créer                                                     | tout utilisateur connecté (il devient propriétaire)                                            |                            |            |
|                        | modifier, clôturer, réactiver                             | ✔                                                                                              | ✘                          | ✘          |
|                        | supprimer                                                 | ✔ si clôturé                                                                                   | ✘                          | ✘          |
| `project_members`      | lire                                                      | ✔                                                                                              | ✔                          | ✘          |
|                        | ajouter (y compris appeler la recherche par email, FR-12) | ✔                                                                                              | ✘                          | ✘          |
|                        | retirer                                                   | ✔ sauf lui-même                                                                                | ✘                          | ✘          |
|                        | quitter (se retirer soi-même, FR-43)                      | ✘                                                                                              | ✔                          | ✘          |
| `tasks`                | lire                                                      | ✔                                                                                              | ✔                          | ✘          |
|                        | créer                                                     | ✔                                                                                              | ✔                          | ✘          |
|                        | modifier, assigner, changer l'état                        | ✔ si non verrouillée                                                                           | ✔ si non verrouillée       | ✘          |
|                        | rouvrir une tâche verrouillée                             | ✔                                                                                              | ✘                          | ✘          |
|                        | supprimer                                                 | ✔ si non verrouillée                                                                           | ✘                          | ✘          |
| `tags`                 | lire, créer                                               | ✔                                                                                              | ✔                          | ✘          |
|                        | supprimer                                                 | ✔ si posé sur aucune tâche verrouillée                                                         | ✘                          | ✘          |
| `task_tags`            | lire                                                      | ✔                                                                                              | ✔                          | ✘          |
|                        | poser, retirer                                            | ✔ si tâche non verrouillée                                                                     | ✔ si tâche non verrouillée | ✘          |
| `project_documents`    | lire                                                      | ✔                                                                                              | ✔                          | ✘          |
|                        | lancer l'indexation                                       | ✔                                                                                              | ✘                          | ✘          |
|                        | écrire, supprimer                                         | uniquement par l'Edge Function d'indexation (FR-25) et par la suppression synchronisée (FR-26) |                            |            |
| `profiles`             | lire                                                      | le sien, et ceux des personnes avec qui il partage un projet                                   |                            |            |
|                        | modifier                                                  | le sien uniquement                                                                             |                            |            |
| Storage (avatars)      | écrire                                                    | dans son propre dossier uniquement                                                             |                            |            |
|                        | lire                                                      | le sien, et ceux des personnes avec qui il partage un projet                                   |                            |            |

Critères :

- Chaque case de la matrice correspond à au moins un cas de test (FR-38), exécuté avec le compte concerné, et le résultat obtenu correspond au résultat attendu.

**FR-35 — Visibilité des profils.** Un utilisateur ne voit le profil (nom, avatar) d'une autre personne que s'ils partagent au moins un projet. [H-12]
Réalise UJ-4.
Critères :

- Un utilisateur qui ne partage aucun projet avec une autre personne ne peut pas lire son profil ni son avatar, même par requête directe. Méthode : connectée en Marie, la lecture du profil et de l'avatar de Léa, qui ne partage aucun projet avec elle, est refusée. [H-46]

**FR-36 — Migrations, seed et variables d'environnement.** Les migrations SQL sont versionnées. Le seed contient les comptes de démo, le projet partagé, le projet privé de Marie, des documents de démonstration et les valeurs attendues des compteurs. Un fichier `.env.example` documente chaque variable. [CDC] [H-40]
Réalise —.
Critères :

- Les migrations rejouées sur un projet Supabase vide, suivies du seed, recréent l'environnement de démo complet.
- Chaque variable utilisée par l'app ou par les Edge Functions figure dans `.env.example`, avec une explication.

**FR-37 — Edge Functions.** L'indexation (FR-25) et la réponse aux questions (FR-29 à FR-31) passent par des Edge Functions. L'app les appelle avec le jeton de l'utilisateur connecté. Les clés secrètes restent dans ces fonctions (NFR-2). Le fournisseur d'IA reste à choisir (OQ-1). [CDC] [H-28]
Réalise UJ-3.
Critères :

- Une recherche dans le code de l'app (le dossier `src/` et le paquet généré) ne trouve ni la clé du fournisseur d'IA ni la clé de service Supabase.

```mermaid
flowchart LR
    App["App mobile Expo<br/>(clé publique anon seulement)"]
    Auth["Supabase Auth"]
    DB["PostgreSQL + RLS<br/>+ pgvector"]
    Storage["Supabase Storage<br/>(avatars)"]
    RT["Supabase Realtime"]
    EF["Edge Functions<br/>(clés secrètes)"]
    IA["Fournisseur d'IA externe<br/>(embeddings + réponses) — OQ-1"]

    App -- "email / mot de passe, session" --> Auth
    App -- "lectures / écritures filtrées par RLS" --> DB
    App -- "envoi / lecture d'avatar" --> Storage
    RT -- "changements de tâches" --> App
    App -- "question + jeton utilisateur" --> EF
    EF -- "recherche par similarité, filtrée par appartenance" --> DB
    EF -- "texte à vectoriser, contexte + question" --> IA
    IA -- "vecteurs, réponse" --> EF
    EF -- "réponse + sources" --> App
```

_Frontières entre l'app, Supabase et le fournisseur d'IA._

| Frontière                       | Ce qui passe                                                                                                                    | Qui la gère                                |
| ------------------------------- | ------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------ |
| Supabase Auth                   | Inscription, connexion, renouvellement et expiration de session                                                                 | Supabase (configuré par toi)               |
| Supabase Storage                | Images d'avatar (JPEG ou PNG, 2 Mo max.), une par utilisateur, lisibles par les personnes qui partagent un projet [H-12] [H-13] | Toi (bucket et politiques)                 |
| Fonction de recherche par email | Un email exact en entrée ; en sortie, un profil unique ou « aucun compte » (FR-12)                                              | Toi                                        |
| Supabase Realtime               | Notifications de changement sur les tâches (activées sur les tables concernées)                                                 | Toi                                        |
| Edge Functions                  | Indexation de la base de connaissances, réponse aux questions                                                                   | Toi                                        |
| Fournisseur d'IA                | Textes envoyés pour calculer les embeddings et pour générer les réponses                                                        | Externe, à choisir à l'architecture (OQ-1) |

**FR-38 — Tests des droits.** Une matrice de tests RLS, versionnée dans le dépôt, couvre chaque case de FR-34 avec plusieurs profils (propriétaire, membre, non-membre). Elle est écrite **avant** les politiques. [CDC]
Réalise UJ-4.
Critères :

- Le niveau Bon de SM-2 est atteint (Passable au minimum).

**FR-39 — Tests des parcours mobiles.** Des tests automatisés côté mobile couvrent les parcours principaux. [CDC]
Réalise UJ-1, UJ-2.
Critères :

- Les niveaux de SM-1 sont atteints (au moins 1 parcours automatisé au niveau Passable, 3 au niveau Bon).

**FR-40 — Journal de vibe coding.** Un journal versionné dans le dépôt retrace les itérations : prompt décisif, ce qui a été généré, erreur corrigée, test effectué. Chaque lot se termine par sa propre entrée. [CDC]
Réalise —.
Critères :

- Le niveau Bon de SM-5 est atteint (Passable au minimum).

### 4.8 Interfaces

**FR-41 — Écrans attendus.** L'app propose les 9 écrans suivants : les interfaces du cahier des charges, en comptant séparément les formulaires de projet et de tâche (9 écrans). [CDC]
Réalise UJ-1 à UJ-6.

| Écran                                                                             | FR concernées             |
| --------------------------------------------------------------------------------- | ------------------------- |
| Inscription, connexion, récupération ou renouvellement de session                 | FR-1, FR-2, FR-3          |
| Tableau de bord et liste des projets                                              | FR-6, FR-21, FR-22, FR-23 |
| Détail d'un projet (membres, tâches, tags, indicateurs)                           | FR-8, FR-12, FR-13, FR-25 |
| Formulaires de création et de modification d'un projet                            | FR-7, FR-9, FR-10, FR-11  |
| Formulaires de création et de modification d'une tâche                            | FR-14, FR-15, FR-18       |
| Détail d'une tâche, avec assignation et changement d'état                         | FR-16, FR-17              |
| Filtres et tris des tâches                                                        | FR-19                     |
| Profil utilisateur et déconnexion                                                 | FR-2, FR-5                |
| Assistant IA (question, réponse, sources, état « aucune information pertinente ») | FR-28 à FR-32             |

Critères :

- Chaque écran est accessible depuis la navigation et affiche des données réelles de Supabase (NFR-3).

**FR-42 — Règles communes des formulaires.** Chaque champ a un libellé visible. Chaque erreur s'affiche sous le champ concerné. Toute suppression demande une confirmation explicite. [CDC] [H-8]
Réalise —.
Critères :

- Sur chaque formulaire, soumettre des champs vides affiche un message sous chaque champ obligatoire, sans envoi à la base.

## 5. Hors périmètre explicite

Le cahier des charges ne fixe pas de hors périmètre : ce qui n'est pas exigé dans ce PRD n'est pas à faire. Seule règle explicite : l'assistant IA ne modifie jamais les données. Il recherche et répond, il n'agit pas (NFR-7). [CDC]

## 6. Périmètre du MVP

### 6.1 Dans le MVP

- Toutes les exigences de FR-1 à FR-43, et donc tout ce que le cahier des charges exige : comptes et profil, projets et membres, tâches et tags, filtres et tris, mises à jour sans recharger, tableau de bord, base de connaissances, assistant IA, backend Supabase complet. [CDC]
- Deux rôles par projet, propriétaire et membre (FR-34). [H-2]
- Ajout d'un membre par l'email d'un compte existant (FR-12). [H-11]
- Base de connaissances alimentée par les tâches et des documents de démonstration, mise à jour par un bouton (FR-25). [H-20] [H-21]
- Thème clair et sombre selon le réglage du téléphone, libellés accessibles, texte qui s'adapte à la taille choisie (NFR-6). [CDC]

### 6.2 Hors MVP (reportés)

| Fonctionnalité                                                            | Ce qui la ferait entrer                 |        |
| ------------------------------------------------------------------------- | --------------------------------------- | ------ |
| Invitation par email d'une personne non inscrite                          | De vrais utilisateurs hors démo         | [H-11] |
| Mise à jour automatique de la base de connaissances à chaque modification | Si l'indexation par bouton gêne en démo | [H-21] |
| Import de PDF ou d'images dans la base de connaissances                   | Un besoin réel de documents longs       | [H-20] |
| Corbeille ou restauration après suppression                               | Des retours d'utilisateurs réels        | [H-8]  |

### 6.3 Priorités si le temps manque

Six lots en 4 à 6 semaines pour une seule personne, c'est **ambitieux**, surtout pour les lots IA, qui viennent en dernier.

| Priorité         | FR                                                                                                                                                                                 | Règle                                                                                                                                                                                                                                                                                                                                                              |
| ---------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| **Cœur de démo** | FR-1 à FR-4, FR-6 à FR-11 (FR-10 en fait partie, car on ne peut supprimer qu'un projet clôturé), FR-12, FR-14 à FR-17, FR-21, FR-22, FR-25, FR-27 à FR-31, FR-33 à FR-38, et NFR-2 | Ne s'allège jamais : la sécurité (RLS, clés côté serveur) et l'isolation de l'IA sont des critères éliminatoires du cahier des charges. [H-43]                                                                                                                                                                                                                     |
| **Important**    | FR-5, FR-13, FR-43, FR-18, FR-19, FR-26, FR-32, FR-40, FR-41, FR-42                                                                                                                | À livrer en entier, mais on peut les finir après le cœur de démo. [H-43]                                                                                                                                                                                                                                                                                           |
| **Dégradable**   | FR-20, FR-23, FR-39                                                                                                                                                                | Allègements prévus, du plus facile au plus coûteux à retirer : 1. FR-20 au niveau Passable de SM-6, avec un rafraîchissement maîtrisé au lieu du temps réel (le cahier des charges l'autorise). 2. FR-23 limitée à la synthèse par projet (le cahier des charges dit « par membre **ou** par projet »). 3. FR-39 limitée aux 3 parcours les plus critiques. [H-29] |

## 7. Exigences non fonctionnelles

**NFR-1 — Erreurs expliquées.** Quatre situations affichent un message clair, sans plantage : réseau coupé, droits insuffisants, formulaire invalide, session expirée. Le message clair est le minimum exigé (niveau Passable de SM-4). La cible (niveau Bon) ajoute une action proposée : réessayer, corriger le champ, se reconnecter. La session expirée ne figure pas dans la liste du cahier des charges : elle a été ajoutée. [CDC] [H-27]
Mesure : SM-4.

**NFR-2 — Sécurité.**

- L'app ne contient que l'URL Supabase et la clé publique (anon). La clé de service et les clés du fournisseur d'IA restent côté serveur, dans des variables d'environnement documentées. [CDC]
- Les règles de droits et de verrouillage sont appliquées dans la base (RLS, contraintes, triggers), pas seulement dans les écrans (FR-34). [CDC]
- Les saisies sont validées deux fois, dans l'app puis dans la base (FR-33). [CDC]
- Le fichier `.env` est exclu du dépôt, et on vérifie l'absence de clé dans le code avant chaque commit. [CDC]

**NFR-3 — Données réelles.** Tout ce qui est affiché ou modifié vient de Supabase. Aucune donnée fictive en dur dans l'app. [CDC]

**NFR-4 — Performance.**

- Mises à jour visibles chez un autre utilisateur en 10 s (Passable), 3 s (Bon), 1 s (Excellent) (SM-6). [H-26]
- Rafraîchissement maîtrisé : jamais de rechargement de l'écran en boucle. [CDC]
- Réponse de l'assistant affichée en moins de 5 s au niveau Excellent de SM-3. [H-25]

**NFR-5 — Ergonomie mobile.** Écrans adaptatifs [CDC], en orientation portrait seulement, comme le règle déjà `app.json` [H-48]. Confirmation explicite avant toute suppression (FR-42). [CDC] Interface en français. [H-42]
Critères :

- Sur le plus petit et le plus grand simulateur de téléphone disponibles, en portrait, aucun texte n'est coupé, aucun élément ne se superpose et rien ne défile horizontalement.

**NFR-6 — Accessibilité.** Critères vérifiés sur chaque écran à la fin de son lot. [CDC] [H-27]

- Chaque bouton qui ne contient qu'une icône est lu avec un libellé compréhensible par VoiceOver (iOS) et TalkBack (Android).
- Avec la plus grande taille de texte du téléphone, les écrans principaux (connexion, liste des projets, détail d'un projet, détail d'une tâche, assistant IA) restent lisibles : aucun texte coupé ni superposé.
- En thème clair comme en thème sombre, le texte reste lisible sur son fond, et aucun élément ne devient invisible. Le thème suit le réglage du téléphone (`userInterfaceStyle: automatic` dans `app.json`).
- Les champs de formulaire ont un libellé visible, et chaque erreur s'affiche sous le champ concerné.

**NFR-7 — Assistant IA : limites et quota.**

- L'assistant ne modifie jamais les données : il recherche et répond, comme le décrit le cahier des charges. [CDC]
- Il ne répond qu'à partir de sources, et affiche un état explicite sinon (FR-30, FR-31). [CDC]
- Pour limiter le coût et le quota : indexation par bouton et non automatique, petit volume de démo, budget fixé avec le choix du fournisseur (OQ-1), pas de PDF ni d'images. [H-20] [H-21]

**NFR-8 — Plateformes.** iOS et Android, démontrés sur simulateurs, avec Expo SDK 58. Toujours vérifier la documentation de la version utilisée, comme le demande `AGENTS.md`. [CDC] [H-1]

**NFR-9 — Architecture.** Organisation modulaire, couche d'accès aux données identifiable, gestion d'état cohérente. Le choix précis des outils (gestion d'état, formulaires et validation, tests mobiles et tests RLS) se fait à l'architecture, avant E01 (OQ-4). [CDC]
Critères :

- La couche d'accès aux données est identifiable : aucun écran de `src/app/` n'appelle Supabase directement. Tous les appels passent par un dossier dédié, ce qu'une simple recherche dans le code permet de vérifier.

## 8. Critères de réussite

> Les **3 niveaux** : _Passable_ = le minimum pour présenter le projet ; _Bon_ = la cible de cette livraison ; _Excellent_ = ce qu'on vise à long terme, pour savoir où laisser de la place dans la conception. Les niveaux ont été validés. [H-25] [H-26] [H-27]

**Critères principaux** (tous exigés par le cahier des charges)

| SM                                  | Mesure                                                                                                                                                           | Passable                                                                                                                                                 | Bon (cible)                                                                                           | Excellent                                                                   | Comment on mesure                                                                                                                 | Valide                                                    | Lots     |
| ----------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------- | -------- |
| **SM-1 — Parcours de bout en bout** | Nombre de parcours principaux réussis sur simulateur avec des données réelles Supabase : authentification, projet, membre, tâche, assignation, changement d'état | 6/6 en démo manuelle **et** au moins 1 parcours couvert par un test automatisé côté mobile                                                               | 6/6 en manuel **et** au moins 3 parcours couverts par des tests automatisés                           | 6/6 automatisés, rejoués à chaque modification                              | Script de démo déroulé avant la soutenance, puis vérification dans le tableau Supabase que les données ont bien changé            | FR-1, FR-2, FR-3, FR-7, FR-12, FR-14, FR-16, FR-17, FR-39 | E01–E04  |
| **SM-2 — Droits vérifiés**          | Part des cas de la matrice des droits (FR-34) testés et conformes                                                                                                | 100 % des cas, sur toutes les tables (dont la table de connaissances) et sur le stockage des avatars, testés avec les comptes de démo, résultats notés | Les mêmes cas, joués par un script de test rejouable                                                  | Script lancé automatiquement à chaque migration                             | Matrice de tests RLS versionnée dans le dépôt, avec le résultat de chaque exécution                                               | FR-27, FR-34, FR-35, FR-38                                | E01–E06  |
| **SM-3 — Assistant IA fiable**      | Résultat sur un jeu de 10 questions de test (8 sur le sujet, 2 hors sujet)                                                                                       | 6/8 réponses justes avec leurs sources ; 2/2 hors sujet → « aucune information pertinente » ; **0 source d'un autre projet**                             | 7/8 réponses justes avec leurs sources ; 2/2 hors sujet → état explicite ; 0 source d'un autre projet | 8/8 et 0 fuite, avec une réponse affichée en moins de 5 s                   | Fichier de questions et de réponses attendues versionné dans le dépôt. Chaque exécution est notée dans le journal de vibe coding. | FR-25, FR-28, FR-29, FR-30, FR-31                         | E05, E06 |
| **SM-4 — Erreurs compréhensibles**  | Nombre de situations d'erreur de NFR-1 qui affichent un message clair en français, sans plantage                                                                 | 4/4                                                                                                                                                      | 4/4, avec une action proposée (réessayer, se reconnecter, corriger le champ)                          | 4/4, plus la lecture hors ligne des dernières données chargées              | Test manuel scénarisé : mode avion, compte non-membre, champs vides, session forcée à expirer                                     | FR-3, FR-32, FR-42 (et NFR-1)                             | E01–E06  |
| **SM-5 — Journal de vibe coding**   | Part des itérations documentées (prompt décisif, ce qui a été généré, erreur corrigée, test effectué)                                                            | Au moins 1 entrée complète par lot                                                                                                                       | 1 entrée par itération significative, reliée à un commit                                              | En plus, un bilan par lot (ce qui a marché, ce qui a été réécrit à la main) | Relecture du journal versionné dans le dépôt                                                                                      | FR-40                                                     | Tous     |

**Critère secondaire** (seuils choisis par nous, pas par le cahier des charges)

| SM                               | Mesure                                                                                                                  | Passable                                                  | Bon (cible)        | Excellent                                   | Comment on mesure                                                  | Valide                     | Lots     |
| -------------------------------- | ----------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------- | ------------------ | ------------------------------------------- | ------------------------------------------------------------------ | -------------------------- | -------- |
| **SM-6 — Mises à jour visibles** | Délai entre la modification d'une tâche par l'utilisateur A et son affichage chez l'utilisateur B, sans recharger l'app | ≤ 10 s, ou affichage au premier rafraîchissement maîtrisé | ≤ 3 s, automatique | ≤ 1 s, sur les tâches et le tableau de bord | Deux simulateurs côte à côte (un par compte de démo), chronométrés | FR-20, FR-21, FR-22, FR-23 | E03, E04 |

**Contre-indicateurs** (pour éviter de « tricher » sur un critère)

- SM-1 ne compte que si les données viennent réellement de Supabase : aucune donnée simulée en dur ne doit rester dans l'app (NFR-3).
- SM-3 n'est valable que si SM-2 l'est aussi. Une bonne réponse obtenue en lisant un autre projet est un échec.
- SM-6 ne doit pas être atteint en rechargeant tout l'écran en boucle : le rafraîchissement doit rester maîtrisé (NFR-4).

## 9. Questions ouvertes et risques

### 9.1 Questions ouvertes

| Id                                            | Question                                                                                                                                                                                                                               | Qui tranche            | Quand                           |
| --------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------- | ------------------------------- |
| **OQ-1 — Fournisseur d'IA**                   | Quel service et quels modèles pour les embeddings et pour les réponses ? Quelle limite de coût ?                                                                                                                                       | Toi, avec l'architecte | Avant E05 [H-28]                |
| **OQ-2 — Temps réel ou rafraîchissement**     | Supabase Realtime sur les tâches, ou rafraîchissement maîtrisé ? Le cahier des charges accepte les deux. Si c'est le rafraîchissement, il faut aussi choisir comment il se déclenche, sans jamais recharger l'écran en boucle (NFR-4). | Toi, pendant E03       | Début d'E03                     |
| **OQ-3 — Seuil de pertinence**                | À partir de quelle similarité un morceau est-il assez pertinent ? Le seuil sera calibré avec le jeu de 10 questions.                                                                                                                   | Toi, en fin d'E05      | Fin d'E05, avant de coder FR-31 |
| **OQ-4 — Outils techniques**                  | Gestion d'état, bibliothèque de formulaires et de validation, outils de tests mobiles et de tests RLS (NFR-9)                                                                                                                          | Architecture           | Avant E01                       |

_Questions tranchées le 2026-12-14 :_ OQ-5 (portée des tags) → propres à chaque projet [H-16] ; OQ-6 (confirmation d'email) → désactivée pour la démo [H-14]. Leurs numéros ne sont pas réutilisés.

_Questions tranchées le 2026-12-29 :_ OQ-7 (départ volontaire) → un membre peut quitter un projet [H-50, FR-43] ; OQ-8 (échéances hors des dates du projet) → l'échéance est obligatoire et ne dépasse jamais la date de fin du projet [H-49]. Leurs numéros ne sont pas réutilisés.

### 9.2 Risques

| Risque                                                                                      | Ce qu'on fait                                                                                                                                                                                                                    |
| ------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Délai serré (6 lots en 4 à 6 semaines, en solo)                                             | Ordre strict des lots et priorités prêtes ([§6.3](#63-priorités-si-le-temps-manque)). E05 et E06 démarrent au plus tard à mi-parcours. E05 ne dépend que d'E03 : si E04 prend du retard, on peut démarrer E05 avant de le finir. |
| Politiques RLS fausses ou trop permissives, une erreur fréquente avec du code généré par IA | Matrice de tests RLS écrite **avant** les politiques et rejouée à chaque migration (FR-38, SM-2)                                                                                                                                 |
| Fuite d'une clé secrète dans l'app                                                          | NFR-2 : recherche systématique dans le code avant chaque commit, et `.env` exclu du dépôt                                                                                                                                        |
| Réponses de l'IA inventées ou hors sujet                                                    | Seuil de pertinence (OQ-3), consigne au modèle de ne répondre qu'à partir des sources, jeu de 10 questions écrit **avant** de coder E05                                                                                          |
| Coût ou quota du fournisseur d'IA                                                           | NFR-7 : indexation par bouton, petit volume de démo, budget fixé dans OQ-1                                                                                                                                                       |
| APIs Expo ou Supabase différentes de ce que connaît l'assistant de code                     | NFR-8 : toujours vérifier la documentation de la version utilisée (Expo SDK 58)                                                                                                                                                  |

## 10. Index des hypothèses

| H    | Décision                                                                                                                                                                                                           | Statut                                                                           |
| ---- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | -------------------------------------------------------------------------------- |
| H-1  | Projet de formation, démontré sur simulateur avec 4 comptes de démo, développé en solo sur 4 à 6 semaines                                                                                                          | confirmée                                                                        |
| H-2  | Deux rôles, propriétaire et membre, définis projet par projet                                                                                                                                                      | confirmée                                                                        |
| H-3  | Le membre gère les tâches (créer, modifier, assigner, changer l'état), crée et pose des tags. Le projet et les actions sensibles sont réservés au propriétaire.                        | confirmée                                                                        |
| H-4  | Tout utilisateur connecté peut créer un projet et en devient propriétaire                                                                                                                                          | confirmée                                                                        |
| H-5  | Un seul propriétaire par projet, toujours membre, qui ne peut pas se retirer                                                                                                                                       | confirmée                                                                        |
| H-6  | Trois états. Une tâche terminée est verrouillée. Seul le propriétaire la rouvre, et elle repasse en cours.                                                                                                         | confirmée                                                                        |
| H-7  | Un projet clôturé est en lecture seule. Le propriétaire peut le réactiver.                                                                                                                                         | confirmée                                                                        |
| H-8  | Suppression réservée au propriétaire, avec confirmation. Un projet n'est supprimable que s'il est clôturé. Une tâche verrouillée ne se supprime jamais directement. Pas de corbeille dans le MVP.                  | confirmée                                                                        |
| H-9  | La suppression d'un projet emporte tout son contenu. C'est la seule exception aux verrous.                                                                                                                         | confirmée                                                                        |
| H-10 | Membre retiré : ses tâches non terminées perdent leur assigné, ses tâches verrouillées affichent « ancien membre »                                                                                                 | confirmée                                                                        |
| H-11 | Ajout d'un membre par l'email exact d'un compte existant. Pas d'invitation par email dans le MVP, pas d'annuaire des utilisateurs.                                                                                 | confirmée                                                                        |
| H-12 | Profils et avatars visibles seulement entre personnes qui partagent un projet                                                                                                                                      | confirmée                                                                        |
| H-13 | Avatar en JPEG ou PNG, 2 Mo maximum ; profil modifiable à tout moment                                                                                                                                              | confirmée                                                                        |
| H-14 | Confirmation de l'email désactivée pour la démo (ancienne OQ-6)                                                                                                                                                    | confirmée                                                                        |
| H-15 | Priorité sur trois niveaux : basse, moyenne, haute                                                                                                                                                                 | confirmée                                                                        |
| H-16 | Tags propres à chaque projet. Les membres les créent, le propriétaire les supprime (ancienne OQ-5).                                                                                                                | confirmée                                                                        |
| H-17 | « En retard » est calculé et forme un sous-ensemble des tâches à faire et en cours                                                                                                                                 | confirmée                                                                        |
| H-18 | Avancement = terminées ÷ total ; 0 % si le projet n'a aucune tâche                                                                                                                                                 | confirmée                                                                        |
| H-19 | Synthèse par projet obligatoire, par membre optionnelle                                                                                                                                                            | confirmée                                                                        |
| H-20 | Base de connaissances alimentée par les tâches et des documents de démonstration. Pas de PDF ni d'images dans le MVP.                                                                                         | confirmée                                                                        |
| H-21 | Indexation par bouton, réservée au propriétaire. Pas de mise à jour automatique dans le MVP.                                                                                                                       | confirmée                                                                        |
| H-22 | Écran Notes et table `project_notes` retirés : on s'en tient au cahier des charges                                                                                                                               | confirmée                                                                        |
| H-23 | Les morceaux d'un élément sont supprimés en même temps que lui                                                                                                                                                     | confirmée                                                                        |
| H-24 | Le temps réel obéit aux mêmes droits que la lecture                                                                                                                                                                | confirmée                                                                        |
| H-25 | Jeu de 10 questions de test (8 sur le sujet, 2 hors sujet) et niveaux de SM-3                                                                                                                                      | confirmée                                                                        |
| H-26 | Niveaux de SM-6 (10 s, 3 s, 1 s)                                                                                                                                                                                   | confirmée                                                                        |
| H-27 | Niveaux de SM-1, SM-2, SM-4 et SM-5 ; ajout de la session expirée aux erreurs de NFR-1 ; critères d'accessibilité de NFR-6                                                                                         | confirmée                                                                        |
| H-28 | Choix du fournisseur d'IA reporté à l'architecture (OQ-1)                                                                                                                                                          | confirmée                                                                        |
| H-29 | Ordre des lots E01 → E06, premier lot E01 ; liste des allègements si le temps manque                                                                                                                               | confirmée                                                                        |
| H-30 | Non-utilisateurs : administrateur global, clients externes, utilisateurs sur ordinateur                                                                                                                            | retirée (le cahier des charges n'en parle pas)                                   |
| H-31 | Reportés : mot de passe oublié, mode hors ligne, notifications push, historique des questions                                                                                                                      | retirée (le cahier des charges n'en parle pas)                                   |
| H-32 | Liste « jamais » du §5                                                                                                                                                                                             | retirée, sauf « l'IA ne modifie jamais les données », rattachée au [CDC] (NFR-7) |
| H-33 | Mot de passe de 8 caractères minimum (réglage Supabase Auth modifié)                                                                                                                                               | confirmée                                                                        |
| H-34 | Champs d'un projet : nom, date de début, date de fin                                                                                                                                                  | confirmée                                                                        |
| H-35 | Une date de fin dépassée ne clôture pas le projet automatiquement                                                                                                                                                  | confirmée                                                                        |
| H-36 | Tris par échéance, priorité, date de création                                                                                                                                                                      | retirée : on trie selon les 5 critères du cahier des charges (FR-19)             |
| H-37 | Une nouvelle indexation remplace les anciens morceaux du projet                                                                                                                                                    | confirmée                                                                        |
| H-38 | Toucher une source ouvre l'élément d'origine                                                                                                                                                                       | retirée : les sources sont affichées, pas cliquables (FR-30)                     |
| H-39 | Validations : titre et échéance obligatoires, date de fin ≥ date de début, échéance ≤ date de fin du projet                                                                                                                                                       | confirmée                                                                        |
| H-40 | Comptes de démo de la base : Marie (propriétaire), Paul et Tom (membres), Léa (aucun projet commun)                                                                                                                                                                              | confirmée                                                                        |
| H-41 | Nom de la table de connaissances : `project_documents`                                                                                                                                                              | confirmée                                                                        |
| H-42 | Interface en français uniquement                                                                                                                                                                                   | confirmée                                                                        |
| H-43 | Classement « cœur de démo » / « important » du §6.3, avec FR-10 dans le cœur de démo                                                                                                                               | confirmée                                                                        |
| H-44 | Un tag posé sur une tâche verrouillée ne peut pas être supprimé                                                                                                                                                    | confirmée                                                                        |
| H-45 | Le tableau de bord additionne tous les projets de l'utilisateur ; le détail d'un projet affiche les mêmes indicateurs pour ce projet seul ; « en retard » = échéance antérieure à la date du jour sur le téléphone | confirmée                                                                        |
| H-46 | La visibilité des profils se teste avec Léa, compte de démo qui ne partage aucun projet avec les autres                                                                                            | confirmée                                                                        |
| H-47 | L'assistant passe à l'état d'erreur après 20 s sans réponse                                                                                                                                                        | confirmée                                                                        |
| H-48 | Orientation portrait seulement (réglage actuel de `app.json`)                                                                                                                                                      | confirmée                                                                        |
| H-49 | Échéance obligatoire pour toute tâche, au plus tard à la date de fin du projet (ancienne OQ-8) | confirmée |
| H-50 | Un membre peut quitter un projet, avec les mêmes effets qu'un retrait ; le propriétaire ne le peut pas (ancienne OQ-7) | confirmée (y compris : impossible dans un projet clôturé) |
| H-51 | La date de fin d'un projet ne peut pas être avancée avant l'échéance d'une de ses tâches | confirmée |

## Annexe A — Carte des lots

> Ordre conseillé : **E01 → E02 → E03 → E04 → E05 → E06**. [H-29] Chaque lot se termine par sa propre entrée dans le journal (FR-40) et ses propres tests RLS (FR-38).
> **Premier lot : E01.** Tous les autres en dépendent.

| Lot                               | Ce qu'il livre                                                                                                              | Résultat vérifiable                                                                                                                                          | FR                                                                                                                                           | Fait avancer     | Dépend de |
| --------------------------------- | --------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------- | ---------------- | --------- |
| **E01 — Comptes et profil**       | Inscription, session, profil. Pose aussi le socle Supabase : projet, premières migrations, `.env.example`, comptes de démo. | Un nouvel utilisateur s'inscrit, ferme l'app, la rouvre et est toujours connecté, avec son prénom et son avatar affichés.                                                   | FR-1 à FR-5 ; socle de FR-33, FR-34, FR-36                                                                                                   | SM-1, SM-2, SM-4 | —         |
| **E02 — Projets et membres**      | Création et gestion d'un projet, de ses dates, de son statut et de son équipe                                               | Paul ne voit que ses projets, et ne peut ni modifier ni supprimer le projet de Marie.                                                                        | FR-6 à FR-13, FR-43, FR-35 (la visibilité des profils et des avatars dépend des projets partagés) ; droits `projects` et `project_members` de FR-34 | SM-1, SM-2       | E01       |
| **E03 — Tâches et collaboration** | Tâches, assignation, états, tags, filtres et tris, mises à jour sans recharger                                              | Paul passe une tâche à Terminée, Marie voit la mise à jour, et plus personne ne peut modifier cette tâche.                                                  | FR-14 à FR-20 ; droits `tasks`, `tags`, `task_tags` de FR-34                                                                                 | SM-1, SM-2, SM-6 | E02       |
| **E04 — Tableau de bord**         | Vue chiffrée de l'avancement, calculée par Supabase                                                                         | Les compteurs et l'avancement d'un projet correspondent exactement à une requête de contrôle sur les données de démo.                                        | FR-21 à FR-23                                                                                                                                | SM-1, SM-6       | E03       |
| **E05 — Base de connaissances**   | Indexation, table de connaissances                                                                             | Après « Mettre à jour les connaissances », l'écran indique combien de morceaux ont été indexés, et chacun existe dans la table avec son projet et sa source. | FR-25 à FR-27 ; Edge Function d'indexation (FR-37) ; droits `project_documents` de FR-34                                        | SM-2, SM-3       | E03, OQ-1 |
| **E06 — Assistant IA**            | Question en langage courant, réponse fondée, sources                                                                        | Le jeu de 10 questions atteint le niveau Bon de SM-3.                                                                                                        | FR-28 à FR-32 ; Edge Function de question (FR-37)                                                                                            | SM-3, SM-2, SM-4 | E05       |
| **Transverse**                    | Exigences réparties dans tous les lots                                                                                      | —                                                                                                                                                            | FR-34, FR-36, FR-38, FR-39, FR-40, FR-41, FR-42 ; NFR-1 à NFR-9                                                                              | SM-2, SM-4, SM-5 | —         |

**Le lot le plus incertain :** E06. La qualité des réponses dépend du fournisseur d'IA, du découpage des textes et du seuil de pertinence, trois choix qui ne sont pas encore faits. C'est pour cela que le jeu de 10 questions doit être écrit **avant** de coder E05.

## Annexe B — Traçabilité du cahier des charges

| Critère de réussite du cahier des charges                                             | Couvert par                      |
| ------------------------------------------------------------------------------------- | -------------------------------- |
| Exécutable sur simulateur ou appareil, pas une maquette                               | SM-1, NFR-3, NFR-8               |
| Données réellement issues de Supabase                                                 | NFR-3, contre-indicateur de SM-1 |
| Deux utilisateurs de démo pour vérifier les rôles et la RLS                           | FR-36 (seed), UJ-4, SM-2         |
| Parcours de bout en bout : authentification, projet, membre, tâche, assignation, état | SM-1, UJ-1, UJ-2, UJ-6                 |
| Erreurs réseau, droits et formulaires compréhensibles                                 | NFR-1, SM-4, FR-42               |
| Question de démo → vraie recherche vectorielle, réponse avec sources                  | SM-3, FR-25 à FR-31              |
| Recherche IA respectant les droits d'accès                                            | FR-29, FR-27, UJ-4, SM-2         |
| Journal de vibe coding                                                                | FR-40, SM-5                      |

| Interface attendue par le cahier des charges                       | FR                  | Lot                             |
| ------------------------------------------------------------------ | ------------------- | ------------------------------- |
| Inscription, connexion, récupération ou renouvellement de session  | FR-1, FR-2, FR-3    | E01                             |
| Tableau de bord et liste des projets                               | FR-6, FR-21 à FR-23 | E02, E04                        |
| Détail d'un projet avec membres, tâches, tags et indicateurs       | FR-8                | E02 (assemblé avec E03 et E04)  |
| Formulaires de création et de modification d'un projet             | FR-7, FR-9          | E02                             |
| Formulaires de création et de modification d'une tâche             | FR-14               | E03                             |
| Détail d'une tâche avec assignation et changement d'état           | FR-16, FR-17        | E03                             |
| Filtres et tris des tâches                                         | FR-19               | E03                             |
| Profil utilisateur et déconnexion                                  | FR-2, FR-5          | E01                             |
| Assistant IA : question, réponse, sources, état « aucun résultat » | FR-28 à FR-32       | E06 (indexation : E05) |

| Exigence technique du cahier des charges                                                  | Où elle est traitée  |
| ----------------------------------------------------------------------------------------- | -------------------- |
| Aucune clé de service dans l'app                                                          | NFR-2, FR-37         |
| Validation des entrées                                                                    | NFR-2, FR-33, FR-42  |
| Politiques RLS testées avec plusieurs profils                                             | FR-34, FR-38, SM-2   |
| Gestion explicite des erreurs                                                             | NFR-1, SM-4          |
| Organisation modulaire, couche d'accès aux données identifiable, gestion d'état cohérente | NFR-9, OQ-4          |
| Accessibilité, thème clair et sombre                                                      | NFR-6                |
| Tests des parcours mobiles                                                                | FR-39, SM-1          |
| RAG : pgvector, appel côté serveur, sources, aucune fuite entre projets                   | FR-25 à FR-31, FR-37 |
| Vibe coding : code relu, testé, corrigé, versionné                                        | FR-40, SM-5          |

## Annexe C — Correspondance des anciens identifiants

| Ancien                                    | Nouveau                                                |
| ----------------------------------------- | ------------------------------------------------------ |
| INV-1 Visibilité par appartenance         | FR-6, FR-8, FR-34, FR-35                               |
| INV-2 Actions réservées au propriétaire   | FR-9 à FR-13, FR-15, FR-17, FR-18, FR-24, FR-25, FR-34 |
| INV-3 Droits du membre                    | FR-14, FR-18, FR-24, FR-34                             |
| INV-4 Tâche terminée = verrouillée        | FR-17                                                  |
| INV-5 Projet clôturé = lecture seule      | FR-10                                                  |
| INV-6 Suppressions protégées              | FR-11, FR-15, FR-42                                    |
| INV-7 Un seul propriétaire                | FR-13                                                  |
| INV-8 Assignation interne                 | FR-13, FR-16                                           |
| INV-9 Données réelles                     | NFR-3                                                  |
| INV-10 Aucune clé secrète dans l'app      | NFR-2, FR-37                                           |
| INV-11 Entrées validées deux fois         | FR-33, NFR-2                                           |
| INV-12 Isolation de l'IA                  | FR-29                                                  |
| INV-13 L'IA ne répond qu'avec des sources | FR-30, FR-31                                           |
| INV-14 Profil créé à l'inscription        | FR-4                                                   |
| INV-15 Pas de source fantôme              | FR-26                                                  |
| INV-16 Pas d'annuaire des utilisateurs    | FR-12                                                  |
| INV-17 Temps réel sous les mêmes droits   | FR-20                                                  |
| OKR-1 / 2 / 3 / 4 / 5 / 6                 | SM-1 / SM-2 / SM-3 / SM-4 / SM-6 / SM-5                |
