---
name: TaskFlow
description: Application mobile de gestion de projet. Claire, factuelle, lisible en thème clair comme en thème sombre.
status: final
updated: 2026-12-29
sources: [../prd/prd-taskflow.md, ../../src/constants/theme.ts]
colors:
  background: '#F2F5F9'
  surface: '#FFFFFF'
  neutral-soft: '#E8EDF3'
  ink: '#14202E'
  ink-secondary: '#526071'
  line: '#D8E0E9'
  line-strong: '#76859A'
  primary: '#1763C6'
  on-primary: '#FFFFFF'
  primary-soft: '#E2EDFB'
  success: '#1A7446'
  danger: '#B3261E'
  on-danger: '#FFFFFF'
  danger-soft: '#FBE8E6'
  background-dark: '#0D141C'
  surface-dark: '#17212C'
  neutral-soft-dark: '#253241'
  ink-dark: '#EDF2F7'
  ink-secondary-dark: '#A6B4C3'
  line-dark: '#2C3947'
  line-strong-dark: '#71829A'
  primary-dark: '#74B0F7'
  on-primary-dark: '#0A1E36'
  primary-soft-dark: '#1B3450'
  success-dark: '#6FCD9B'
  danger-dark: '#FF9C94'
  on-danger-dark: '#380D0A'
  danger-soft-dark: '#46211F'
typography:
  title: { fontFamily: system, fontSize: 28px, lineHeight: 34px, fontWeight: 700 }
  heading: { fontFamily: system, fontSize: 20px, lineHeight: 26px, fontWeight: 600 }
  number: { fontFamily: system, fontSize: 24px, lineHeight: 30px, fontWeight: 700 }
  body: { fontFamily: system, fontSize: 16px, lineHeight: 24px, fontWeight: 400 }
  body-strong: { fontFamily: system, fontSize: 16px, lineHeight: 24px, fontWeight: 600 }
  meta: { fontFamily: system, fontSize: 14px, lineHeight: 20px, fontWeight: 400 }
  tab: { fontFamily: system, fontSize: 12px, lineHeight: 16px, fontWeight: 400 }
rounded:
  sm: 6px
  md: 8px
  lg: 12px
  full: 9999px
spacing:
  half: 2px
  one: 4px
  two: 8px
  three: 16px
  four: 24px
  five: 32px
  six: 64px
components:
  button-primary: { background: '{colors.primary}', color: '{colors.on-primary}', typography: '{typography.body-strong}', rounded: '{rounded.md}', minHeight: 48px, paddingHorizontal: '{spacing.three}' }
  button-secondary: { background: '{colors.surface}', color: '{colors.primary}', borderColor: '{colors.line-strong}', typography: '{typography.body-strong}', rounded: '{rounded.md}', minHeight: 48px }
  button-text: { color: '{colors.primary}', typography: '{typography.body-strong}', minHeight: 48px }
  button-danger: { background: '{colors.danger}', color: '{colors.on-danger}', typography: '{typography.body-strong}', rounded: '{rounded.md}', minHeight: 48px }
  button-disabled: { background: '{colors.neutral-soft}', color: '{colors.ink-secondary}' }
  field: { background: '{colors.surface}', color: '{colors.ink}', borderColor: '{colors.line-strong}', rounded: '{rounded.md}', minHeight: 48px, paddingHorizontal: '{spacing.three}' }
  field-error: { borderColor: '{colors.danger}', messageColor: '{colors.danger}', messageTypography: '{typography.meta}' }
  card: { background: '{colors.surface}', borderColor: '{colors.line}', rounded: '{rounded.lg}', padding: '{spacing.three}' }
  chip: { background: '{colors.neutral-soft}', color: '{colors.ink}', typography: '{typography.meta}', rounded: '{rounded.sm}' }
  filter: { background: '{colors.surface}', borderColor: '{colors.line-strong}', rounded: '{rounded.md}', minHeight: 44px }
  filter-active: { background: '{colors.primary-soft}', color: '{colors.primary}', borderColor: '{colors.primary}' }
  segment: { background: '{colors.neutral-soft}', selectedBackground: '{colors.surface}', selectedColor: '{colors.primary}', rounded: '{rounded.md}', minHeight: 44px }
  progress-bar: { height: 12px, rounded: '{rounded.sm}', done: '{colors.success}', inProgress: '{colors.primary}', todo: '{colors.line-strong}', empty: '{colors.neutral-soft}' }
  avatar: { background: '{colors.primary-soft}', color: '{colors.primary}', rounded: '{rounded.full}', size: 28px }
  banner: { background: '{colors.neutral-soft}', color: '{colors.ink}', rounded: '{rounded.md}' }
  banner-late: { background: '{colors.danger-soft}', iconColor: '{colors.danger}', color: '{colors.ink}', rounded: '{rounded.md}' }
---

# TaskFlow : le design

> **À quoi sert ce document ?** Il dit à quoi ressemble l'app. Le bloc technique tout en haut liste des **jetons** (_tokens_) : des valeurs qui portent un nom, comme `primary` pour le bleu principal. Dans le code, on écrit toujours le nom, jamais la valeur : pour changer un bleu partout, on le modifie à un seul endroit.
>
> Le comportement des écrans est décrit dans [EXPERIENCE.md](EXPERIENCE.md). Les numéros **[U-n]** renvoient à ses [hypothèses validées](EXPERIENCE.md#hypothèses).

## Brand & Style

_L'esprit général._

TaskFlow doit répondre en quelques secondes à « où en est-on ? ». Le style est donc factuel : fonds calmes, chiffres bien visibles, et une couleur vive réservée à ce qui compte.

L'élément reconnaissable de l'app est la **barre d'avancement en trois parties** (terminées, en cours, à faire). Elle a la même forme sur l'accueil et dans chaque projet.

## Colors

_Les couleurs, et leur rôle._

Chaque couleur a une version claire et une version sombre. Le thème suit le réglage du téléphone.

| Jeton | Clair | Sombre | Sert à |
| --- | --- | --- | --- |
| `background` | `#F2F5F9` | `#0D141C` | Fond de l'écran |
| `surface` | `#FFFFFF` | `#17212C` | Cartes, listes, champs, barre d'onglets |
| `neutral-soft` | `#E8EDF3` | `#253241` | Étiquettes, bandeaux, formes de chargement |
| `ink` | `#14202E` | `#EDF2F7` | Texte principal |
| `ink-secondary` | `#526071` | `#A6B4C3` | Texte secondaire |
| `line` | `#D8E0E9` | `#2C3947` | Séparateurs et bord des cartes |
| `line-strong` | `#76859A` | `#71829A` | Bord des champs, état « à faire » |
| `primary` | `#1763C6` | `#74B0F7` | Boutons, liens, onglet actif, état « en cours » |
| `on-primary` | `#FFFFFF` | `#0A1E36` | Texte posé sur `primary` |
| `primary-soft` | `#E2EDFB` | `#1B3450` | Filtre actif, avatar sans photo |
| `success` | `#1A7446` | `#6FCD9B` | État « terminée » uniquement |
| `danger` | `#B3261E` | `#FF9C94` | Retard, erreur de champ, suppression |
| `on-danger` | `#FFFFFF` | `#380D0A` | Texte posé sur `danger` |
| `danger-soft` | `#FBE8E6` | `#46211F` | Fond du bandeau de retard |

**Lisibilité vérifiée.** Le contraste mesure l'écart entre un texte et son fond. Le minimum recommandé est de 4,5:1 pour un texte courant. Toutes les paires texte/fond prévues ici sont au-dessus (la plus basse : `primary` sur `primary-soft` en clair, 4,88:1). Les bords de champs dépassent 3:1, le minimum pour un élément qui n'est pas du texte.

**Le bleu `#208AEF` reste sur l'écran de démarrage**, mais pas sur les boutons : avec du texte blanc, il n'atteint que 3,53:1.

**Une couleur ne porte jamais une information seule.** Un retard affiche aussi une icône et le mot « En retard ». Un état affiche aussi son icône et son nom.

## Typography

_Les textes._

On utilise la **police du téléphone** (San Francisco sur iOS, Roboto sur Android). Rien à charger, et elle suit la taille de texte choisie par l'utilisateur.

| Style | Taille / interligne | Graisse | Sert à |
| --- | --- | --- | --- |
| `title` | 28 / 34 | 700 | Titre de l'écran, pourcentage d'avancement (en 600) |
| `heading` | 20 / 26 | 600 | Titre d'une carte ou d'une section |
| `number` | 24 / 30 | 700 | Compteurs, avec des chiffres de même largeur |
| `body` | 16 / 24 | 400 | Texte courant, saisie |
| `body-strong` | 16 / 24 | 600 | Boutons, libellés, titre d'une tâche ou d'un projet |
| `meta` | 14 / 20 | 400 | Dates, rôles, étiquettes, messages d'erreur (en 600) |
| `tab` | 12 / 16 | 400 | Barre d'onglets uniquement |

- La graisse est l'épaisseur des lettres : 400 = normal, 700 = gras.
- Les tailles du tableau sont celles du réglage normal. Ne pas bloquer l'agrandissement choisi sur le téléphone.
- Un titre trop long passe à la ligne. Il n'est jamais coupé par « … ».

## Layout & Spacing

_Les espaces._

On garde l'échelle déjà présente dans `src/constants/theme.ts` : 2, 4, 8, 16, 24, 32, 64.

| Où | Espace |
| --- | --- |
| Bords gauche et droit de l'écran | `three` (16) |
| Intérieur d'une carte | `three` (16) |
| Entre deux éléments liés | `two` (8) |
| Entre deux cartes | `three` (16) |
| Entre deux grandes sections | `four` (24) |

- Une seule colonne, en portrait.
- Tout élément qu'on touche mesure au moins 44 de haut sur iOS et 48 sur Android. La valeur commune conseillée est 48.
- Avec un grand texte, les éléments côte à côte passent à la ligne au lieu de rétrécir.

## Elevation & Depth

_Le relief._

Pas d'ombre. Une carte se détache par son fond `surface` et son bord `line`, ce qui fonctionne aussi en thème sombre. Les fenêtres qui montent du bas utilisent l'apparence du téléphone.

## Shapes

_Les formes._

| Rayon | Sert à |
| --- | --- |
| `sm` (6) | Étiquettes, barre d'avancement |
| `md` (8) | Boutons, champs, filtres, bandeaux |
| `lg` (12) | Cartes et listes |
| `full` | Avatars uniquement |

## Components

_Les composants : les briques réutilisées d'un écran à l'autre._

### Boutons

| Bouton | Quand l'utiliser | Exemple |
| --- | --- | --- |
| **Principal** (`button-primary`) | L'action la plus importante, une seule par zone visible | « Enregistrer » |
| **Secondaire** (`button-secondary`) | Une action utile mais moins centrale | « Mettre à jour les connaissances » |
| **Texte** (`button-text`) | Une action discrète | « Modifier », « Annuler » |
| **Danger** (`button-danger`) | Confirmer une suppression, dans la fenêtre de confirmation seulement | « Supprimer le projet » |

- **Appuyé** : opacité à 80 %.
- **Désactivé** (`button-disabled`) : seulement pendant un envoi. Un formulaire incomplet garde son bouton actif, et l'appui affiche les erreurs.
- **En cours** : le texte change (« Enregistrement… ») et une icône tourne.
- Le bouton qui ouvre une confirmation (« Supprimer la tâche ») est un bouton texte de couleur `danger`.

### Champs de formulaire

Libellé toujours visible au-dessus (`body-strong`), champ, puis message d'erreur dessous. En erreur, le bord passe en `danger`. Le texte d'exemple dans le champ ne remplace jamais le libellé.

### Champ de choix

Même apparence que le champ de formulaire, avec une flèche vers le bas à droite. Sert au projet de l'assistant, à l'assigné et aux dates.

### Barre d'avancement et compteurs

La barre va de gauche à droite : terminées (`success`), en cours (`primary`), à faire (`line-strong`), avec 2 d'espace entre les parties. Les compteurs dessous suivent **le même ordre** et servent de légende. Sans tâche, la barre est vide et affiche 0 %.

### Icônes d'état d'une tâche

| État | Icône | Couleur |
| --- | --- | --- |
| À faire | Cercle vide | `line-strong` |
| En cours | Cercle à moitié plein | `primary` |
| Terminée | Cercle plein avec une coche, plus un cadenas à côté du nom | `success` |

### Priorité

Trois petites barres verticales : une pleine pour basse, deux pour moyenne, trois pour haute, avec le mot à côté. Pas de couleur : le rouge reste réservé aux retards et aux erreurs.

### Autres composants

- **Ligne de tâche** : icône d'état à gauche ; titre, état, priorité, échéance et tags au centre ; avatar de l'assigné à droite (cercle en pointillés si personne).
- **Ligne de projet** : nom, statut, rôle, barre, « 4 terminées sur 10 », retards, pourcentage. Un projet clôturé porte l'étiquette « Clôturé » avec un cadenas.
- **Ligne de membre** : avatar, prénom et nom (`body-strong`), rôle, puis la synthèse « 1 à faire · 2 en cours · 2 terminées » (`meta`). « Retirer » en bouton texte à droite, pour le propriétaire.
- **Étiquette** (`chip`) : tags et statut du projet. « Clôturé » porte un cadenas.
- **Filtre** (`filter`) : bord fin au repos, fond `primary-soft` quand il est actif.
- **Sélecteur de sections** (`segment`) : Tâches, Membres, Ressources dans un projet.
- **Avatar** : photo ronde, ou initiale du prénom s'il n'y a pas de photo.
- **Bandeau** (`banner`) : lecture seule, hors ligne. **Bandeau de retard** (`banner-late`) : sur l'accueil.
- **Ligne de source** : icône, type, titre, extrait entre guillemets. Sans flèche, car elle ne s'ouvre pas.
- **Bloc de message** : icône, titre, explication, un bouton. Sert aux états vide, erreur et accès refusé.

## Do's and Don'ts

_À faire et à éviter._

| À faire | À éviter |
| --- | --- |
| Utiliser le nom d'un jeton dans le code | Écrire `#1763C6` directement dans un écran |
| Garder `danger` pour les retards, erreurs et suppressions | Mettre du rouge sur une priorité haute |
| Accompagner chaque couleur d'un mot ou d'une icône | Signaler un état par une pastille de couleur seule |
| Laisser le texte passer à la ligne | Couper un titre ou fixer la hauteur d'une ligne |
| Vérifier chaque écran en clair et en sombre | Utiliser du blanc ou du noir écrits en dur |

## Correspondance avec le code existant

Pour le jour où tu coderas : `src/constants/theme.ts` contient déjà cinq couleurs du modèle Expo. Leurs équivalents ici :

| Nom actuel | Nom dans ce document |
| --- | --- |
| `text` | `ink` |
| `textSecondary` | `ink-secondary` |
| `background` | `background` |
| `backgroundElement` | `surface` pour une carte, `neutral-soft` pour une étiquette |
| `backgroundSelected` | `primary-soft` |
