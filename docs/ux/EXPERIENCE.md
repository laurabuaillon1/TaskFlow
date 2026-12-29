---
name: TaskFlow
status: final
updated: 2026-12-29
sources: [../prd/prd-taskflow.md, ../cahier-des-charges.md, ../../supabase/functions/ask-assistant/index.ts, ../../supabase/functions/index-project/index.ts]
---

# TaskFlow : l'expérience

> **À quoi sert ce document ?** Il dit comment on utilise l'app : les écrans, leur contenu, les parcours, et ce qui s'affiche quand tout va bien ou quand ça se passe mal. L'apparence est décrite dans [DESIGN.md](DESIGN.md).
>
> **FR-n** et **UJ-n** renvoient au [PRD](../prd/prd-taskflow.md), qui fait référence (exigences et parcours). **PC-n** désigne un parcours complémentaire, ajouté ici pour les fonctionnalités que le PRD ne rattache à aucun parcours. **[U-n]** signale un choix d'UX que le PRD ne tranche pas : ces choix sont tous validés (voir [Hypothèses](#hypothèses)).

## Sommaire

- [Fondations](#fondations)
- [Navigation](#navigation)
- [Couverture du PRD](#couverture-du-prd)
- [Parcours du PRD](#parcours-du-prd)
- [Parcours complémentaires](#parcours-complémentaires)
- [Contenu des écrans](#contenu-des-écrans)
- [États communs](#états-communs)
- [Comportement des composants](#comportement-des-composants)
- [Ton et messages](#ton-et-messages)
- [Accessibilité](#accessibilité)
- [Maquettes](#maquettes)
- [Hypothèses](#hypothèses)
- [Points à régler hors UX](#points-à-régler-hors-ux)

## Fondations

- App mobile iOS et Android, en portrait, en français (NFR-5, NFR-8). Thème clair ou sombre selon le réglage du téléphone (NFR-6).
- Choix validés le 2026-12-29 : bleu net, 3 onglets, vouvoiement simple, maquettes Accueil, Projet et Assistant IA.
- **Comptes de démo** ([§2.3 du PRD](../prd/prd-taskflow.md#23-parcours-clés), H-40), les mêmes que dans la base :
  - **Marie**, propriétaire de « Lancement site vitrine » (projet partagé) et de « Refonte appli mobile » (projet privé, sans Paul) ;
  - **Paul**, membre de « Lancement site vitrine », propriétaire de « Lancement site e-commerce » ;
  - **Tom**, membre de « Lancement site vitrine » et de « Refonte appli mobile » ;
  - **Léa**, qui ne partage aucun projet avec les autres.
- **Une action interdite n'est pas affichée.** Paul ne voit ni Modifier, ni Supprimer, ni les boutons de gestion des membres (FR-9). La base refuse de toute façon (FR-34).
- **Les mots affichés sont ceux du [glossaire du PRD](../prd/prd-taskflow.md#3-glossaire) :** projet actif ou clôturé, tâche à faire, en cours ou terminée, tâche verrouillée, ancien membre, base de connaissances, morceau, source, avancement.

## Navigation

```mermaid
flowchart TD
    O[Ouverture] --> S{Session valide ?}
    S -- non --> C[1. Connexion / Inscription]
    S -- oui --> A
    C --> A[2. Tableau de bord et liste des projets]
    A --> P[3. Détail d'un projet]
    A --> FP[4. Formulaire projet]
    P --> FP
    P --> T[6. Détail d'une tâche]
    P --> FT[5. Formulaire tâche]
    T --> FT
    P --> FI[7. Filtres et tris]
    P -. projet déjà choisi .-> IA[9. Assistant IA]
    PR[8. Profil] -- déconnexion --> C
```

_Les 9 écrans de FR-41._

| Onglet | Écrans du PRD (FR-41) |
| --- | --- |
| **Accueil** | Tableau de bord et liste des projets, puis détail d'un projet, d'une tâche, formulaires, filtres et tris |
| **Assistant** | Assistant IA |
| **Profil** | Profil utilisateur et déconnexion |

- Les onglets restent visibles dans un projet et dans une tâche. Ils sont absents de la connexion.
- Les formulaires, les filtres et « Gérer les tags » s'ouvrent en **fenêtre modale** : une page qui monte par-dessus l'écran et qu'on ferme par « Annuler » ou en validant. Seule une confirmation peut s'ouvrir par-dessus une modale.
- Fermer un formulaire modifié demande : « Abandonner vos modifications ? » [U-1]

## Couverture du PRD

Chaque exigence du PRD, avec l'écran qui la porte et le parcours qui la montre.

| Exigence | Écran | Parcours |
| --- | --- | --- |
| FR-1 Inscription | 1 | UJ-6 |
| FR-2 Connexion et déconnexion | 1, 8 | UJ-1, UJ-2, UJ-5, PC-4 |
| FR-3 Persistance et expiration de session | 1 | UJ-5, UJ-6 |
| FR-4 Profil créé à l'inscription | 1, puis 8 | UJ-6 |
| FR-5 Consulter et modifier son profil | 8 | UJ-1, UJ-6 |
| FR-6 Liste de mes projets | 2 | UJ-2, UJ-4, UJ-6 |
| FR-7 Créer un projet | 4 | UJ-1 |
| FR-8 Détail d'un projet | 3 | UJ-1, UJ-2, UJ-4 |
| FR-9 Modifier un projet | 4 | PC-1 |
| FR-10 Statut actif / clôturé | 3, 4, 5, 6, 9 | PC-1 |
| FR-11 Supprimer un projet | 4 | PC-1 |
| FR-12 Ajouter un membre | 3 › Membres | UJ-1 |
| FR-13 Retirer un membre | 3 › Membres | PC-2 |
| FR-43 Quitter un projet | 3 › Membres | PC-5 |
| FR-14 Créer, consulter et modifier une tâche (échéance obligatoire) | 5, 6 | UJ-1 |
| FR-15 Supprimer une tâche | 5 | PC-3 |
| FR-16 Assigner une tâche | 6 | UJ-1 |
| FR-17 États et tâche verrouillée | 6 | UJ-2, PC-3 |
| FR-18 Tags | 5, 3 › Ressources | UJ-1, PC-3 |
| FR-19 Filtrer et trier | 3 › Tâches, 7 | UJ-2, PC-4 |
| FR-20 Mises à jour sans recharger | [États communs](#états-communs) | UJ-2, UJ-4 |
| FR-21 Compteurs de tâches | 2, 3 | UJ-2 |
| FR-22 Avancement | 2, 3 | UJ-2 |
| FR-23 Synthèse | 2 (par projet), 3 › Membres (par membre) | UJ-2, UJ-4 |
| FR-24 Notes de projet | Retirée par le PRD | — |
| FR-25 Indexation | 3 › Ressources | UJ-3 |
| FR-26 Suppression synchronisée | Pas d'écran (serveur) | PC-3 |
| FR-27 Table de connaissances | Pas d'écran (serveur) | UJ-4 |
| FR-28 Poser une question | 9 | UJ-3, UJ-4 |
| FR-29 Recherche par similarité | 9 | UJ-3, UJ-4 |
| FR-30 Réponse avec sources | 9 | UJ-3 |
| FR-31 Aucune information pertinente | 9 | UJ-3, UJ-4 |
| FR-32 États de l'écran Assistant IA | 9 | UJ-3 |
| FR-33 Modèle de données | Tous les formulaires (contrôle des saisies) | — |
| FR-34 Matrice des droits | Règle « action interdite non affichée » | UJ-4, PC-1 à PC-3 |
| FR-35 Visibilité des profils | 3 › Membres, 6 (« ancien membre ») | PC-2 |
| FR-36 à FR-40 Migrations, Edge Functions, tests, journal | Pas d'écran | — |
| FR-41 Écrans attendus | Les 9 écrans | — |
| FR-42 Règles communes des formulaires | 1, 4, 5, 8, 9 et [confirmations](#comportement-des-composants) | — |
| NFR-1 Erreurs expliquées | [États communs](#états-communs) | UJ-3, UJ-5 |
| NFR-5 et NFR-6 Ergonomie et accessibilité | [Accessibilité](#accessibilité) | — |
| NFR-7 L'assistant ne modifie rien | 9 | UJ-3 |

## Parcours du PRD

Les titres et les étapes reprennent le PRD. Les précisions d'UX sont ajoutées à l'intérieur des étapes.

### UJ-1 — Marie lance un projet et compose son équipe

_Précondition : Marie et Paul ont déjà un compte. Entrée : écran de connexion._

1. Marie se connecte (FR-2).
2. Dans l'onglet Profil, elle complète son profil et ajoute un avatar (FR-5).
3. Sur le tableau de bord, elle appuie sur « + Projet » et crée « Lancement newsletter » avec ses dates (FR-7). Le détail du projet s'ouvre.
4. Dans **Membres**, elle ajoute Paul avec son email exact (FR-12).
5. Dans **Tâches**, elle crée trois tâches avec priorité, échéance et tags (FR-14, FR-18). Chaque échéance est obligatoire et ne dépasse pas la date de fin du projet.
6. Elle ouvre une tâche et l'assigne à Paul (FR-16).
7. **Résultat :** le projet est prêt, visible par Marie et Paul seulement.

**Si ça échoue :** email inconnu, « Aucun compte avec cet email ». Email déjà ajouté, « Cette personne est déjà membre du projet ». Date de fin trop tôt, « La date de fin doit être égale ou postérieure à la date de début ». Échéance oubliée, « Choisissez une échéance. »

### UJ-2 — Paul fait avancer son travail

_Précondition : UJ-1 est fait. Marie a l'app ouverte sur un autre simulateur. Entrée : écran de connexion._

1. Paul se connecte (FR-2).
2. Il ne voit que ses projets (FR-6).
3. Dans « Lancement newsletter », le projet de UJ-1, il appuie sur le filtre « Mes tâches » (FR-19).
4. Il ouvre une tâche et la passe En cours, puis Terminée (FR-17). Avant « Terminée », une fenêtre le prévient que la tâche sera verrouillée. [U-3]
5. Marie voit le changement sans recharger (FR-20), et l'avancement monte (FR-21, FR-22).
6. **Résultat :** toute l'équipe voit un suivi à jour.

**Si ça échoue :** sans réseau, l'état revient à sa valeur précédente avec « Modification non enregistrée. Réessayez. »

### UJ-3 — Marie interroge l'assistant

_Précondition : le projet contient des tâches. Entrée : écran Détail du projet._

1. Dans **Ressources**, Marie appuie sur « Mettre à jour les connaissances » (FR-25). L'écran affiche le nombre de morceaux indexés et la date.
2. Elle appuie sur « Interroger l'assistant sur ce projet ». L'écran Assistant IA s'ouvre, projet déjà choisi. Elle pose la question « Quelles tâches bloquent la mise en ligne ? » (FR-28).
3. Elle reçoit une réponse avec ses sources : type, titre et extrait (FR-29, FR-30).
4. Elle pose une question hors sujet et obtient « Aucune information suffisamment pertinente dans ce projet » (FR-31).
5. **Résultat :** une réponse fiable et vérifiable.

**Si ça échoue :** après 20 secondes ou sans réseau, « L'assistant ne répond pas » et « Réessayer ». La question reste dans le champ (FR-32).

### UJ-4 — Contrôle d'isolation (démo évaluateur)

_Précondition : Marie a un second projet privé, « Refonte appli mobile », sans Paul, déjà indexé. Entrée : liste des projets de Paul._

1. Le projet privé n'est pas dans la liste de Paul (FR-6).
2. Un accès direct forcé à « Refonte appli mobile », par le lien de l'écran projet, affiche « Ce projet n'existe pas ou vous n'y avez pas accès » et « Retour à l'accueil » (FR-8, FR-34). [U-16]
3. Le projet privé n'est pas proposé dans le choix de projet de l'assistant (FR-28).
4. Depuis son propre projet, une question dont la réponse n'existe que dans le projet privé donne « Aucune information suffisamment pertinente dans ce projet », sans aucune source (FR-29, FR-31).
5. Un appel direct à la fonction serveur avec l'identifiant du projet privé est refusé (FR-29). Ce test se fait par script : il n'a pas d'écran.
6. Quand Marie modifie une tâche du projet privé, l'écran de Paul ne change pas (FR-20).
7. **Résultat :** l'évaluateur constate que les droits tiennent. Rien n'indique à Paul le nom ni le contenu du projet privé.

### UJ-5 — La session expire

_Précondition : Paul s'est connecté il y a longtemps. Entrée : ouverture de l'app._

1. L'écran de démarrage reste affiché pendant la vérification. Si la session est renouvelable, Paul arrive directement sur le tableau de bord.
2. Sinon, il arrive sur l'écran de connexion avec « Votre session a expiré. Reconnectez-vous. », sans plantage (FR-3).
3. **Résultat :** aucun écran blanc, et Paul sait quoi faire.

### UJ-6 — Un nouvel utilisateur crée son compte

_Précondition : l'email utilisé n'a pas encore de compte. Entrée : écran d'inscription._

1. La personne s'inscrit avec son email et un mot de passe d'au moins 8 caractères (FR-1).
2. Son profil est créé (FR-4), et l'écran « Complétez votre profil » s'ouvre.
3. Elle saisit son prénom et son nom (FR-5). [U-2]
4. Elle arrive sur un tableau de bord vide : « Aucun projet pour le moment » (FR-6).
5. Elle ferme l'app, la rouvre, et elle est toujours connectée (FR-3).
6. **Résultat :** le compte existe, et la personne ne voit aucun projet tant qu'on ne l'y a pas ajoutée.

**Si ça échoue :** « Cet email est déjà utilisé », « Le mot de passe doit contenir au moins 8 caractères. », ou sans réseau « Pas de connexion internet. Vérifiez votre connexion, puis réessayez. »

## Parcours complémentaires

Le PRD ne rattache ces fonctionnalités à aucun parcours (il note « Réalise — »). Ces parcours montrent comment les utiliser.

### PC-1 — Marie modifie, clôture, réactive puis supprime un projet

_FR-9, FR-10, FR-11. Entrée : détail de « Lancement site vitrine »._

1. Marie appuie sur « Modifier », change la date de fin et appuie sur « Enregistrer » (FR-9).
2. Elle appuie sur « Supprimer le projet ». Le projet est actif : « Clôturez le projet avant de le supprimer » (FR-11).
3. Elle appuie sur « Clôturer le projet » et confirme (FR-10). [U-11]
4. Le détail affiche « Projet en lecture seule ». « + Tâche », « + Membre » et « Mettre à jour les connaissances » disparaissent. L'assistant répond toujours.
5. Elle appuie sur « Réactiver le projet » : le projet redevient actif.
6. Plus tard, elle le clôture de nouveau, appuie sur « Supprimer le projet » et confirme.
7. **Moment clé :** elle revient au tableau de bord, et le projet a disparu pour elle comme pour Paul, tâches verrouillées comprises.

**Si ça échoue :** sans réseau, rien ne change et « Modification non enregistrée. Réessayez. » s'affiche. Si Paul consultait le projet, il lit « Ce projet n'existe pas ou vous n'y avez pas accès ».

### PC-2 — Marie retire Paul du projet

_FR-13, FR-35. Entrée : détail de « Lancement site vitrine », section Membres._

1. Marie appuie sur « Retirer » sur la ligne de Paul. Sa propre ligne n'a pas ce bouton.
2. Elle confirme : « Retirer Paul Durand du projet ? Ses tâches non terminées n'auront plus d'assigné. »
3. Paul disparaît de la liste. Ses tâches à faire et en cours affichent « Personne ». Ses tâches verrouillées affichent « ancien membre ».
4. Côté Paul, le projet disparaît de sa liste. S'il était dessus, il lit « Ce projet n'existe pas ou vous n'y avez pas accès ».
5. **Moment clé :** les tâches verrouillées de Paul gardent leur assigné, affiché « ancien membre » (FR-13). Ce libellé ne dépend pas du profil : Marie voit encore celui de Paul, car ils partagent « Lancement site e-commerce », mais elle ne le verrait plus s'ils ne partageaient plus aucun projet (FR-35).

**Si ça échoue :** sans réseau, Paul reste dans la liste avec « Modification non enregistrée. Réessayez. »

### PC-3 — Marie gère les tâches verrouillées et fait du rangement

_FR-15, FR-17, FR-18, FR-26. Entrée : détail de « Lancement site vitrine »._

1. Marie ouvre « Choisir l'hébergeur », qui est terminée. Elle lit « Tâche verrouillée », sans « Modifier » ni « Supprimer ».
2. Elle appuie sur « Rouvrir la tâche ». La tâche repasse en cours et redevient modifiable (FR-17).
3. Elle ouvre une autre tâche non terminée, appuie sur « Modifier », puis « Supprimer la tâche », et confirme (FR-15). Elle revient au projet, compteurs à jour. L'assistant ne cite plus cette tâche (FR-26).
4. Dans **Ressources**, elle ouvre « Gérer les tags » et supprime « technique ». Ce tag est posé sur une tâche terminée : « Ce tag est utilisé sur une tâche terminée » (FR-18).
5. Elle supprime « bloquant », qui n'est sur aucune tâche terminée, et confirme. Le tag disparaît de toutes les tâches.
6. **Moment clé :** aucune tâche terminée n'a changé sans que la propriétaire l'ait rouverte.

Paul ne voit ni « Rouvrir la tâche », ni « Supprimer la tâche », ni « Gérer les tags ».

### PC-4 — Paul combine filtres et tri, puis se déconnecte

_FR-19, FR-2. Entrée : section Tâches de « Lancement site vitrine »._

1. Paul appuie sur « Filtrer et trier ».
2. Il choisit les priorités Haute et Moyenne, et le membre Paul. Le bouton indique « Voir 3 tâches ».
3. Il choisit « Trier par échéance » et valide.
4. La liste affiche ses 3 tâches de priorité haute ou moyenne, de l'échéance la plus proche à la plus lointaine. Le bouton devient « Filtrer et trier (2) ».
5. Il ajoute l'échéance « Cette semaine » : aucune tâche ne correspond. Il lit « Aucune tâche ne correspond à vos filtres » et appuie sur « Effacer les filtres ».
6. Dans l'onglet Profil, il appuie sur « Se déconnecter » et arrive sur l'écran de connexion (FR-2).
7. **Moment clé :** le nombre affiché correspond exactement aux tâches visibles.

### PC-5 — Paul quitte un projet

_FR-43. Entrée : détail de « Lancement site vitrine », section Membres._

1. Sous la liste des membres, Paul appuie sur « Quitter le projet ».
2. Il confirme : « Quitter « Lancement site vitrine » ? Vos tâches non terminées n'auront plus d'assigné. Seul le propriétaire pourra vous ajouter de nouveau. »
3. Il revient au tableau de bord. Le projet n'est plus dans sa liste, et les compteurs sont recalculés.
4. Côté Marie, Paul disparaît des membres. Ses tâches à faire et en cours affichent « Personne », ses tâches verrouillées « ancien membre ».
5. **Moment clé :** Paul a quitté le projet seul, sans rien changer à ce qu'il avait terminé.

Marie, propriétaire, n'a pas ce bouton. Dans un projet clôturé, personne ne l'a (H-50).

**Si ça échoue :** sans réseau, Paul reste membre, avec « Modification non enregistrée. Réessayez. »

## Contenu des écrans

Pour chaque écran : son contenu, puis ses états. **Complet** = il y a des données ; **vide** = il n'y en a pas encore. Le [traitement commun](#états-communs) s'applique partout.

### 1. Connexion et inscription

_FR-1 à FR-4._

- Nom de l'app, champs Email et Mot de passe, bouton « Se connecter », lien « Créer un compte ».
- L'inscription a la même forme, avec « 8 caractères minimum » sous le mot de passe et le bouton « Créer mon compte ».
- Une icône permet d'afficher ou de masquer le mot de passe.

| État | Ce qu'on voit |
| --- | --- |
| Vide | Champs vides. C'est l'état normal à l'arrivée. |
| Complet | Champs remplis, bouton actif |
| Chargement | « Connexion… » ou « Création du compte… », champs bloqués |
| Erreur de saisie | « Saisissez votre email. », « Saisissez une adresse email valide. », « Saisissez votre mot de passe. », « Le mot de passe doit contenir au moins 8 caractères. » |
| Refus | « Email ou mot de passe incorrect. », « Cet email est déjà utilisé » |
| Pas de réseau | « Pas de connexion internet. Vérifiez votre connexion, puis réessayez. » La saisie est conservée. |
| Session expirée | Bandeau « Votre session a expiré. Reconnectez-vous. » |

### 2. Tableau de bord et liste des projets

_Onglet Accueil. FR-6, FR-21 à FR-23._ → [Maquette](mockups/1-accueil.html)

1. « Bonjour » suivi du prénom.
2. Carte **Tableau de bord** : barre, puis les compteurs terminées, en cours et à faire, additionnés sur **tous les projets dont l'utilisateur est membre, clôturés compris** (FR-21). Les tâches en retard sont affichées à part, avec « Déjà comptées dans « à faire » et « en cours » ».
3. « Mes projets » et le bouton « + Projet ».
4. Une ligne par projet, qui sert de **synthèse par projet** (FR-23) : nom, statut, rôle, barre, terminées sur total, retards, avancement. Les projets actifs viennent d'abord, les clôturés ensuite, avec un cadenas. [U-4]

| État | Ce qu'on voit |
| --- | --- |
| Complet | Tout ce qui précède |
| Vide | « Aucun projet pour le moment » et « Créer un projet ». La carte du tableau de bord est masquée. |
| Chargement | Formes grises à la place de la carte et des lignes |
| Erreur | « Impossible de charger vos projets » et « Réessayer » |

### 3. Détail d'un projet

_FR-8, FR-12, FR-13, FR-18, FR-23, FR-25._ → [Maquette](mockups/2-detail-projet.html)

En haut : retour, « Modifier » (propriétaire), nom, statut, rôle, dates, carte Avancement (compteurs et retards de ce projet seul), puis « Interroger l'assistant sur ce projet ». Ensuite, un sélecteur ouvre l'une des trois sections [U-5] :

| Section | Contenu | Réservé au propriétaire, sur un projet actif |
| --- | --- | --- |
| **Tâches** | « Mes tâches », « Filtrer et trier », nombre de tâches et tri en cours, « + Tâche », liste | Rien : tout membre crée des tâches |
| **Membres** | Pour chacun : avatar, prénom et nom, rôle, et sa **synthèse par membre** (« 1 à faire · 1 en cours · 1 terminée », FR-23) | « + Membre » et « Retirer », sauf sur sa propre ligne |
| **Ressources** | **Base de connaissances** : nombre de morceaux indexés, date de la dernière mise à jour. **Tags** du projet. | « Mettre à jour les connaissances » et « Gérer les tags » |

- **+ Membre** ouvre une modale avec un seul champ, « Email du compte », et le bouton « Ajouter ». Aucune liste ni suggestion (FR-12).
- **Retirer** demande confirmation (voir [PC-2](#pc-2--marie-retire-paul-du-projet)).
- **Quitter le projet** : sous la liste des membres, en bouton texte rouge, pour un membre qui n'est pas propriétaire, dans un projet actif (FR-43). Voir [PC-5](#pc-5--paul-quitte-un-projet).
- **Gérer les tags** ouvre une modale : la liste des tags du projet, chacun avec « Supprimer ». Un tag posé sur une tâche terminée affiche « Ce tag est utilisé sur une tâche terminée » (FR-18).
- La synthèse par membre est **dégradable** : si le temps manque, la ligne n'affiche que le rôle (§6.3 du PRD).

| État | Ce qu'on voit |
| --- | --- |
| Complet | Tout ce qui précède |
| Vide | 0 %, « Aucune tâche dans ce projet » et « Créer une tâche ». Base de connaissances : « Aucune connaissance pour le moment ». Tags : « Aucun tag. Vous pouvez en créer depuis une tâche. » |
| Chargement | Formes grises, le retour reste utilisable |
| Erreur | « Impossible de charger ce projet » et « Réessayer » |
| Clôturé | Bandeau « Projet en lecture seule ». « + Tâche », « + Membre », « Retirer », « Quitter le projet », « Mettre à jour les connaissances » et « Gérer les tags » disparaissent. L'assistant reste accessible (FR-10). |
| Accès refusé | « Ce projet n'existe pas ou vous n'y avez pas accès », « Vérifiez le lien, ou demandez au propriétaire du projet de vous ajouter » et « Retour à l'accueil » [U-16] |
| Supprimé, accès retiré ou projet quitté pendant la consultation | Le même message que l'accès refusé, et le projet sort de la liste |
| Ajout d'un membre | En cours : « Ajout… ». Erreurs sous le champ : « Saisissez l'email du compte. », « Saisissez une adresse email valide. », « Aucun compte avec cet email », « Cette personne est déjà membre du projet ». |
| Mise à jour des connaissances | Bouton « Mise à jour en cours… », puis nouveau nombre de morceaux et nouvelle date. En cas d'échec : « La mise à jour a échoué. Les connaissances précédentes sont conservées. » |

### 4. Formulaire de projet

_FR-7, FR-9 à FR-11._ Le même écran sert à créer et à modifier.

- Champs Nom, Date de début, Date de fin. Bouton « Créer le projet » ou « Enregistrer ». Un nouveau projet est actif.
- En modification, une zone séparée en bas contient « Clôturer le projet » ou « Réactiver le projet », et « Supprimer le projet ».
- « Supprimer le projet » reste visible sur un projet actif. Son appui affiche « Clôturez le projet avant de le supprimer », le message exact de FR-11. [U-12]
- Après une suppression, l'app revient au tableau de bord.

| État | Ce qu'on voit |
| --- | --- |
| Vide | Création : champs vides |
| Complet | Modification : champs déjà remplis |
| Chargement | « Enregistrement… », champs bloqués |
| Erreur | Sous le champ : « Donnez un nom au projet. », « Choisissez une date. », « La date de fin doit être égale ou postérieure à la date de début. », « Des tâches ont une échéance après cette date. Modifiez d'abord leur échéance. » (H-51) |
| Projet clôturé | Champs en lecture seule. Seuls « Réactiver le projet » et « Supprimer le projet » restent possibles (FR-10, FR-34). |

### 5. Formulaire de tâche

_FR-14, FR-15, FR-18._ Le même écran sert à créer et à modifier.

- Champs Titre (obligatoire), Priorité (Basse, Moyenne, Haute) et Échéance (obligatoire). Priorité « Moyenne » par défaut. [U-6]
- L'échéance est vide au départ. Le sélecteur de date ne propose aucune date après la fin du projet (FR-14, H-49).
- **Tags :** on coche ceux du projet, ou on en saisit un nouveau avec « Ajouter le tag ». Si ce nom existe déjà, le tag existant est coché. Décocher retire le tag de la tâche.
- L'assignation et l'état se règlent dans le détail de la tâche (FR-41).
- En modification, le propriétaire voit « Supprimer la tâche » en bas.
- Ce formulaire n'est jamais accessible pour une tâche verrouillée ou dans un projet clôturé.

| État | Ce qu'on voit |
| --- | --- |
| Vide | Création : titre vide, état « à faire » d'office |
| Complet | Modification : champs déjà remplis |
| Chargement | « Enregistrement… », champs bloqués |
| Erreur | « Donnez un titre à la tâche. », « Choisissez une échéance. », « L'échéance doit être au plus tard le `{date de fin}`, date de fin du projet. », « Donnez un nom au tag. » |
| Verrouillée entre-temps | Quelqu'un vient de la terminer : « Cette tâche est terminée. Elle ne peut plus être modifiée. » Le formulaire se ferme sur le détail. |

### 6. Détail d'une tâche

_FR-16, FR-17._

- Titre et « Modifier ».
- **État** : trois choix visibles, À faire, En cours, Terminée.
- **Assignée à** : ouvre la liste des membres du projet, et « Personne » (FR-16).
- Priorité, échéance (avec « En retard » si besoin) et tags.

| État | Ce qu'on voit |
| --- | --- |
| Complet | Tout ce qui précède |
| Vide | Pour chaque information absente : « Personne », « Aucun tag ». L'échéance est toujours renseignée (H-49). |
| Chargement | Formes grises |
| Erreur | « Impossible de charger cette tâche » et « Réessayer » |
| Verrouillée | Bandeau « Tâche verrouillée : terminée, elle ne peut plus être modifiée. » « Modifier », le choix de l'état, « Assignée à » et « Supprimer » disparaissent. Le propriétaire voit « Rouvrir la tâche », qui la repasse en cours. Un assigné retiré du projet s'affiche « ancien membre ». |
| Projet clôturé | Bandeau « Projet en lecture seule ». Tout est en lecture seule, sans « Rouvrir la tâche » : aucun changement d'état n'est possible (FR-10). |
| Supprimée entre-temps | « Cette tâche n'existe plus » et « Retour au projet » |

### 7. Filtres et tris

_FR-19._ Fenêtre modale ouverte depuis la section Tâches.

- **Filtrer par** : état, priorité, membre (avec « Personne »), tag, échéance (en retard, cette semaine : d'aujourd'hui à dimanche). [U-7]
- Plusieurs choix dans un même critère s'additionnent (haute **ou** moyenne). Deux critères différents se combinent (haute **et** assignée à Paul). [U-13]
- **Trier par** : état, priorité, membre, tag ou échéance, un seul à la fois. [U-13] L'ordre de chaque tri est défini dans [Comportement des composants](#comportement-des-composants). [U-14]
- Tri de départ : par état, puis par échéance. [U-8]
- En bas : « Voir 3 tâches », avec le nombre à jour, et « Tout effacer ».
- Au retour, le bouton indique le nombre de filtres actifs : « Filtrer et trier (2) ».

| État | Ce qu'on voit |
| --- | --- |
| Complet | Filtres et nombre de résultats |
| Vide | Bouton « Aucune tâche ». Dans la liste : « Aucune tâche ne correspond à vos filtres » et « Effacer les filtres ». |
| Chargement | Aucun : les filtres portent sur les tâches déjà chargées |
| Erreur | Aucune propre à cet écran. Celle de la liste s'applique. |

### 8. Profil

_FR-2, FR-5._

- Avatar avec « Changer la photo » et, s'il y en a une, « Retirer la photo ».
- Prénom, Nom, email en lecture seule, bouton « Enregistrer », puis « Se déconnecter », qui mène à l'écran de connexion (FR-2).

| État | Ce qu'on voit |
| --- | --- |
| Complet | Informations remplies |
| Vide | Première visite : titre « Complétez votre profil », champs vides, initiale à la place de la photo |
| Chargement | Formes grises. Pendant l'envoi d'une photo : « Envoi de la photo… » |
| Erreur de saisie | « Saisissez votre prénom. », « Saisissez votre nom. », « Choisissez une image JPEG ou PNG de 2 Mo maximum. » |
| Erreur réseau | « Impossible de charger votre profil » et « Réessayer ». Photo non envoyée : « La photo n'a pas pu être envoyée. Réessayez. » L'ancienne photo est conservée. |

### 9. Assistant IA

_FR-28 à FR-32._ → [Maquette](mockups/3-assistant-ia.html)

- Titre « Assistant IA ». Choix du **Projet**, parmi les seuls projets dont l'utilisateur est membre, clôturés compris (FR-10, FR-28).
- **Projet choisi d'office :** celui d'où l'on vient. Sinon, le dernier utilisé, ou à défaut le premier de la liste. [U-15]
- Champ « Votre question » et bouton « Envoyer la question ».
- Dessous : la question posée, la réponse, puis « Sources utilisées » avec type (tâche ou document de démonstration), titre et extrait (FR-30). Les sources ne s'ouvrent pas (H-38).
- Une seule question à la fois : la nouvelle réponse remplace la précédente, sans historique (H-31 retirée). [U-9]
- Changer de projet efface la réponse affichée, pour ne jamais mélanger deux projets. [U-15]
- L'app affiche toujours ses propres messages, ceux du tableau ci-dessous, jamais le texte d'erreur renvoyé par le serveur. Ainsi, le ton reste le même partout.

| État | Ce qu'on voit |
| --- | --- |
| Vide | « Posez une question sur ce projet » et « L'assistant cherche dans les tâches et les documents du projet, puis cite ses sources. Il ne modifie rien. » (NFR-7) |
| Question vide | Sous le champ : « Écrivez une question avant de l'envoyer. » Rien n'est envoyé. |
| Chargement | « Recherche dans le projet… », bouton bloqué, 20 secondes au maximum (FR-32) |
| Complet | Réponse et sources |
| Aucune information | « Aucune information suffisamment pertinente dans ce projet » et « Reformulez votre question, ou vérifiez que vous avez choisi le bon projet. » (FR-31) |
| Erreur réseau | « L'assistant ne répond pas », « Vérifiez votre connexion internet, puis réessayez. Votre question est conservée. » et « Réessayer » (FR-32) |
| Limite atteinte | « L'assistant est très demandé. Réessayez dans une minute. » et « Réessayer » |
| Sans connaissances | « L'assistant n'a encore rien à lire ». Le propriétaire voit « Ouvrir le projet ». Un membre lit « Demandez au propriétaire de mettre à jour les connaissances. » [U-10] |
| Accès perdu | « Ce projet n'existe pas ou vous n'y avez pas accès ». La liste des projets se met à jour et le choix revient à « Choisir un projet ». |
| Aucun projet | « Rejoignez ou créez un projet pour utiliser l'assistant » et « Aller à l'accueil » |

## États communs

Ces règles couvrent les quatre situations de NFR-1, chacune avec une action proposée (niveau Bon de SM-4).

| Situation | Ce que fait l'app |
| --- | --- |
| **Premier chargement** | Formes grises qui imitent le contenu. Pas de roue au centre de l'écran. |
| **Données déjà affichées, réseau coupé** | Elles restent visibles, avec le bandeau « Hors connexion. Les informations peuvent dater. » |
| **Échec d'un enregistrement** | La saisie est conservée : « Modification non enregistrée. Réessayez. » et « Réessayer » |
| **Droits insuffisants** | « Vous n'avez pas le droit de faire cette action. » L'écran se remet à jour pour n'afficher que les actions permises, car le rôle ou le statut a pu changer. |
| **Formulaire invalide** | Un message sous chaque champ concerné, sans envoi à la base (FR-42). L'écran défile jusqu'au premier. |
| **Session expirée** | Retour à la connexion avec « Votre session a expiré. Reconnectez-vous. » |
| **Changement fait par quelqu'un d'autre** | La ligne se met à jour sur place, sans déplacer la page ni afficher d'alerte (FR-20). Tirer la liste vers le bas la rafraîchit aussi, sans jamais recharger en boucle (NFR-4). |
| **Réussite** | Le résultat est visible à l'écran. Pas de message « Succès ». [U-17] |

## Comportement des composants

L'apparence est dans [DESIGN.md](DESIGN.md#components).

| Composant | Règle |
| --- | --- |
| Ligne de projet ou de tâche | Toute la ligne se touche et ouvre le détail. Pas de geste caché : pas de glissement, pas d'appui long. |
| Sélecteur de sections | S'ouvre sur Tâches. Garde la section choisie quand on revient d'une tâche. |
| Champ de choix (projet, assigné, date) | Ouvre la liste ou le sélecteur de date du téléphone |
| « Mes tâches » | Un appui active, un second désactive. Se combine avec les autres filtres. |
| Choix de l'état | Enregistré dès l'appui, sans bouton « Enregistrer » |
| Bouton d'envoi | Bloqué pendant l'envoi, pour éviter les doublons |
| Date | Affichage « 24 déc. », avec l'année dans les dates du projet |
| Avancement | Arrondi à l'entier. 0 % pour un projet sans tâche (FR-22). |

**Ordre de chaque tri** [U-14] :

| Tri | Ordre |
| --- | --- |
| État | À faire, en cours, terminée |
| Priorité | Haute, moyenne, basse |
| Échéance | La plus proche d'abord |
| Membre | Prénom de l'assigné, par ordre alphabétique. Sans assigné : à la fin. |
| Tag | Premier tag de la tâche dans l'ordre alphabétique, puis ordre alphabétique. Sans tag : à la fin. |

À égalité, les tâches sont rangées par titre.

**Confirmations** (FR-42, NFR-5). Le bouton nomme l'action, jamais « OK » ou « Oui ».

| Action | Message | Boutons |
| --- | --- | --- |
| Supprimer un projet | « Supprimer « Lancement site vitrine » ? Ses tâches, ses tags, ses membres et sa base de connaissances seront supprimés. C'est définitif. » | Annuler / Supprimer le projet |
| Supprimer une tâche | « Supprimer cette tâche ? C'est définitif. » | Annuler / Supprimer la tâche |
| Supprimer un tag | « Supprimer le tag « bloquant » ? Il sera retiré de toutes les tâches. » | Annuler / Supprimer le tag |
| Retirer un membre | « Retirer Paul Durand du projet ? Ses tâches non terminées n'auront plus d'assigné. » | Annuler / Retirer |
| Quitter un projet (FR-43) | « Quitter « Lancement site vitrine » ? Vos tâches non terminées n'auront plus d'assigné. Seul le propriétaire pourra vous ajouter de nouveau. » | Annuler / Quitter le projet |
| Clôturer un projet [U-11] | « Clôturer le projet ? Il passera en lecture seule. Vous pourrez le réactiver. » | Annuler / Clôturer |
| Terminer une tâche (membre) [U-3] | « Terminer cette tâche ? Elle sera verrouillée. Seul le propriétaire pourra la rouvrir. » | Annuler / Terminer la tâche |

## Ton et messages

On vouvoie, avec des phrases courtes. Un message d'erreur dit ce qui s'est passé, puis quoi faire. Les messages exacts du PRD sont repris mot pour mot.

| Écrire | Éviter |
| --- | --- |
| « Impossible de charger vos projets. Vérifiez votre connexion internet, puis réessayez. » | « Erreur 500 » |
| « Aucun compte avec cet email » (FR-12) | « Oups ! Utilisateur introuvable » |
| « Mettre à jour les connaissances » (FR-25) | « Lancer l'indexation » |
| « 14 morceaux indexés » (glossaire) | « chunks », « embeddings », « vecteurs » |
| « Tâche verrouillée » (glossaire) | « Tâche bloquée », « Tâche clôturée » |

## Accessibilité

_L'accessibilité, c'est permettre à tout le monde d'utiliser l'app, y compris avec un lecteur d'écran (VoiceOver, TalkBack) ou un texte très grand._ Ces règles reprennent NFR-6.

- Un bouton avec une icône seule a un libellé lu à voix haute.
- Une ligne de tâche se lit d'un bloc : « Corriger le formulaire de contact, à faire, priorité haute, en retard, échéance 24 décembre, assignée à Paul ».
- La barre d'avancement se lit : « 4 terminées, 3 en cours, 3 à faire ».
- Les erreurs et la fin du chargement de l'assistant sont annoncées.
- Chaque champ a un libellé visible, et chaque erreur s'affiche sous le champ concerné.
- Avec la plus grande taille de texte, les écrans principaux (connexion, liste des projets, détail d'un projet, détail d'une tâche, assistant IA) restent lisibles : tout passe à la ligne et rien n'est coupé.
- En thème clair comme en thème sombre, aucun élément ne devient invisible.
- Si le téléphone réduit les animations, les formes grises et les icônes ne bougent plus.

## Maquettes

Une **maquette** est un dessin réaliste de l'écran, sans vraie app derrière. Les données sont des exemples. En cas de différence, DESIGN.md et ce document l'emportent.

Ouvre chaque fichier HTML dans ton navigateur : des boutons au-dessus du téléphone changent l'état, le thème et la taille du texte.

### Tableau de bord et liste des projets

[Ouvrir la maquette](mockups/1-accueil.html)

![Tableau de bord : complet, fin de liste, thème sombre, vide, chargement, erreur](mockups/apercus/1-accueil.png)

### Détail d'un projet

[Ouvrir la maquette](mockups/2-detail-projet.html), avec un bouton pour comparer la vue de Marie (propriétaire) et celle de Paul (membre), qui voit « Quitter le projet ».

![Détail d'un projet : sections Tâches, Membres et Ressources, projet clôturé, vide, chargement, erreur et accès refusé](mockups/apercus/2-detail-projet.png)

### Assistant IA

[Ouvrir la maquette](mockups/3-assistant-ia.html). Tu peux y saisir une question ; si elle contient « crêpe », tu obtiens l'état « Aucune information ».

![Assistant IA : réponse, sources, vide, chargement, aucune information, erreur, sans connaissances et accès perdu](mockups/apercus/3-assistant-ia.png)

## Hypothèses

Ces choix d'UX ne contredisent pas le PRD, qui ne les tranche pas. **Tous validés le 2026-12-29.**

| N° | Choix validé | Pourquoi | Autre possibilité écartée |
| --- | --- | --- | --- |
| **U-1** | Demander confirmation avant d'abandonner un formulaire modifié | Éviter de perdre une saisie | Fermer sans demander |
| **U-2** | Compléter le profil juste après l'inscription | Suit l'étape 3 de UJ-6 : le nom est obligatoire (FR-5), mais l'inscription ne demande que l'email et le mot de passe (FR-1) | Demander le nom dès l'inscription |
| **U-3** | Prévenir un membre avant qu'il termine une tâche | Il ne peut pas revenir en arrière seul (FR-17) | Ne rien demander |
| **U-4** | Projets actifs d'abord, clôturés ensuite | Montrer le travail en cours | Ordre alphabétique |
| **U-5** | Trois sections dans un projet, dont « Ressources » pour la base de connaissances et les tags | Tout empiler donnerait une page très longue | Une seule longue page |
| **U-6** | Priorité « Moyenne » par défaut | Seuls le titre et l'échéance sont obligatoires (H-39, H-49) | Aucune valeur par défaut |
| **U-7** | Filtre d'échéance : en retard, cette semaine (d'aujourd'hui à dimanche) | Plus rapide que deux dates à saisir | Choisir une période |
| **U-8** | Tri de départ par état, puis par échéance | Les tâches terminées restent en bas | Tri par échéance |
| **U-9** | Une seule question affichée, sans historique | H-31 (historique des questions) a été retirée du PRD | Conversation continue |
| **U-10** | Un état propre quand les connaissances n'ont jamais été mises à jour | Sinon, « Aucune information » laisserait croire que la question est mauvaise | Garder le message habituel |
| **U-11** | Confirmation avant de clôturer un projet | Le projet passe en lecture seule pour toute l'équipe | Clôturer sans demander |
| **U-12** | « Supprimer le projet » reste visible sur un projet actif et affiche le message de FR-11 | Le critère de FR-11 prévoit ce refus avec ce message | Cacher le bouton |
| **U-13** | Choix d'un même critère additionnés, critères différents combinés, un seul tri à la fois | Fonctionnement le plus courant, et celui de l'exemple de FR-19 | Plusieurs tris successifs |
| **U-14** | Ordre précis de chaque tri | FR-19 compare l'ordre affiché à une requête SQL de contrôle | Laisser l'ordre au code |
| **U-15** | Projet choisi d'office dans l'assistant ; changer de projet efface la réponse | Ne jamais mélanger deux projets | Toujours demander le projet |
| **U-16** | Un seul message pour un projet privé ou supprimé | La base ne fait pas la différence, et le message ne révèle pas qu'un projet privé existe (UJ-4) | Deux messages distincts |
| **U-17** | Pas de message « Succès » | Le résultat visible suffit | Message après chaque action |

## Points à régler hors UX

L'UX suit le PRD. Ces points concernent la base de données et les tests.

| Point | Ce qu'il faut faire |
| --- | --- |
| **L'assistant ne connaît que le titre des tâches et les documents de démonstration** (FR-25). Il ne sait pas qui fait quoi ni ce qui est en retard. | Choisir des questions de démo dont la réponse est dans un titre ou un document, comme « Quelles tâches bloquent la mise en ligne ? » |
| **La base doit appliquer les nouvelles règles de dates** : échéance obligatoire et au plus tard à la fin du projet (FR-14), date de fin jamais avant une échéance (FR-9, H-51). | Ajouter les contraintes ou triggers dans une migration, et les cas correspondants au script des droits. Vérifier aussi que la colonne `due_date` de `tasks` est obligatoire : la clé publique ne permet pas de le lire. |
| **Quitter un projet (FR-43)** est une nouvelle case de la matrice des droits. | Écrire la politique RLS et ajouter les cas au script des droits (FR-38) : un membre se retire lui-même, le propriétaire et un projet clôturé sont refusés. |
