# Cahier des charges — TaskFlow

> Document source, recopié tel que fourni. Ne pas modifier : les évolutions se font dans le [PRD](prd/prd-taskflow.md).

La startup TaskFlow souhaite proposer à ses équipes une application mobile de gestion de projet ergonomique, sécurisée et disponible sur smartphone. Elle doit permettre aux utilisateurs de s'authentifier, de créer et gérer des projets, d'assigner des tâches et de collaborer avec leur équipe.

## Spécifications fonctionnelles

L'application doit proposer au minimum les fonctionnalités suivantes :

### Authentification et profil

- Inscription et connexion par email et mot de passe avec Supabase Auth.
- Déconnexion, persistance de session et gestion des sessions expirées.
- Profil utilisateur avec prénom, nom et avatar facultatif stocké dans Supabase Storage.

### Projets et membres

- Afficher les projets auxquels l'utilisateur appartient.
- Créer, consulter, modifier et supprimer un projet selon les droits de l'utilisateur.
- Afficher les membres d'un projet et permettre au propriétaire d'ajouter ou retirer des membres.
- Gérer les statuts actif et clôturé ainsi que les dates du projet.

### Tâches et collaboration

- Créer, consulter, modifier et supprimer des tâches rattachées à un projet.
- Assigner une tâche à un membre du projet.
- Gérer l'état, la priorité, l'échéance et les tags d'une tâche.
- Filtrer et trier les tâches par état, priorité, membre, tag ou échéance.
- Afficher les mises à jour récentes sans recharger toute l'application, à l'aide de Supabase Realtime ou d'un rafraîchissement maîtrisé.

### Tableau de bord

- Présenter le nombre de tâches à faire, en cours, terminées et en retard.
- Calculer et afficher le pourcentage d'avancement d'un projet.
- Afficher une synthèse par membre ou par projet à partir de vues ou requêtes Supabase.

### Assistant IA et recherche sémantique

- Créer un espace de connaissances par projet à partir de descriptions, notes, tâches ou documents de démonstration.
- Découper les contenus utiles, générer leurs embeddings et les enregistrer dans une table vectorielle Supabase avec leurs métadonnées et leur projet d'origine.
- Permettre à l'utilisateur de poser une question en langage naturel depuis l'application mobile et rechercher les passages les plus pertinents dans les seuls projets auxquels il appartient.
- Produire une réponse contextualisée à partir des résultats retrouvés, afficher les sources utilisées et signaler clairement lorsqu'aucune information suffisamment pertinente n'est disponible.
- Protéger les appels au modèle et au service d'embeddings côté serveur, sans exposer de clé secrète dans l'application mobile.

## Backend Supabase obligatoire

- Créer les tables profiles, projects, project_members, tasks, tags et task_tags, ou un modèle équivalent justifié.
- Définir les clés primaires, étrangères, contraintes, valeurs par défaut et index utiles.
- Relier les profils à Supabase Auth et prévoir la création du profil lors de l'inscription.
- Écrire des politiques RLS garantissant qu'un utilisateur ne voit que les projets dont il est membre et que les actions sensibles sont réservées au propriétaire.
- Empêcher la modification d'une tâche clôturée et protéger les suppressions de projets et de tâches.
- Configurer Supabase Storage si des avatars ou fichiers sont utilisés.
- Fournir les migrations SQL, un jeu de données de démonstration et les variables d'environnement documentées.
- Activer l'extension pgvector et créer une table de connaissances vectorielles contenant au minimum le texte, l'embedding, les métadonnées et l'identifiant du projet.
- Créer une fonction de recherche par similarité avec un index vectoriel adapté et filtrer les résultats selon le projet et les droits de l'utilisateur.
- Utiliser une Supabase Edge Function ou un service serveur équivalent pour générer les embeddings, interroger le modèle d'IA et conserver les clés secrètes hors de l'application mobile.

## Spécifications techniques

- Frontend mobile au choix : React Native (avec ou sans Expo), Flutter, ou Swift/SwiftUI.
- Méthode imposée : développement en vibe coding avec un assistant génératif au choix, par itérations courtes et vérifiées. Le code généré doit être relu, testé, corrigé et versionné.
- Backend imposé : Supabase PostgreSQL, Auth et RLS ; Storage, Realtime et Edge Functions selon les besoins du projet.
- Sécurité : aucune clé de service dans l'application mobile, validation des entrées, politiques RLS testées et gestion explicite des erreurs.
- Architecture : organisation modulaire, couche d'accès aux données identifiable et gestion d'état cohérente avec la technologie retenue.
- Accessibilité : écrans adaptatifs, thème clair/sombre si pertinent, libellés accessibles et tailles de texte lisibles.
- Tests : tests des parcours principaux côté mobile et vérification des politiques d'accès Supabase avec plusieurs profils utilisateurs.
- IA embarquée : assistant contextuel de type RAG, embeddings et recherche vectorielle avec Supabase pgvector, appel au modèle côté serveur, sources affichées et absence de fuite entre projets.

## Interfaces attendues

- Inscription, connexion et récupération ou renouvellement de session.
- Tableau de bord et liste des projets.
- Détail d'un projet avec membres, tâches, tags et indicateurs.
- Formulaires de création et de modification d'un projet et d'une tâche.
- Écran de détail d'une tâche avec assignation et changement d'état.
- Filtres et tris des tâches.
- Profil utilisateur et déconnexion.
- Écran d'assistant IA permettant de poser une question sur le projet, de consulter la réponse contextualisée, les sources utilisées et un état explicite lorsqu'aucun résultat pertinent n'est trouvé.

## Critères de réussite

- L'application est exécutable sur un simulateur ou un appareil et ne se limite pas à une maquette.
- Les données affichées et modifiées proviennent réellement de Supabase.
- Deux utilisateurs de démonstration permettent de vérifier les rôles et les politiques RLS.
- Les principaux parcours fonctionnent de bout en bout : authentification, projet, membre, tâche, assignation et changement d'état.
- Les erreurs réseau, droits insuffisants et formulaires invalides donnent un retour compréhensible à l'utilisateur.
- Une question de démonstration déclenche réellement une recherche vectorielle et produit une réponse fondée sur les données du projet avec ses sources.
- La recherche IA respecte les droits d'accès : un utilisateur ne peut pas récupérer de contenu appartenant à un projet dont il n'est pas membre.
- Le journal de vibe coding permet de comprendre les principales itérations, les prompts décisifs, les erreurs corrigées et les tests effectués.
