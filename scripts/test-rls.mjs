#!/usr/bin/env node

/**
 * Teste la matrice des droits FR-34 (RLS) avec 4 comptes de démo :
 *   Propriétaire = Marie, Membre = Tom, Non-membre = Paul,
 *   et Léa, qui ne partage aucun projet avec les autres (lecture des profils et avatars).
 *
 * Lancement (depuis la racine du projet) :
 *   node --env-file=.env.local scripts/test-rls.mjs
 *
 * Variables lues dans .env.local (jamais écrites dans ce fichier) :
 *   EXPO_PUBLIC_SUPABASE_URL, EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
 *   DEMO_MARIE_EMAIL, DEMO_MARIE_PASSWORD, DEMO_TOM_EMAIL, DEMO_TOM_PASSWORD,
 *   DEMO_PAUL_EMAIL, DEMO_PAUL_PASSWORD, DEMO_LEA_EMAIL, DEMO_LEA_PASSWORD
 *
 * Données de démo : le script ne fait que les LIRE. Toutes les écritures et suppressions
 * portent sur des données créées par le script (préfixe TEST_) : un projet de test dont
 * Marie est propriétaire et Tom membre (Paul n'en est pas membre), et un projet de test
 * de Paul. Elles sont supprimées à la fin, même si un test échoue.
 * Seule exception, sans effet sur le contenu : « modifier son profil » réécrit le prénom
 * de Marie avec sa valeur actuelle (la colonne updated_at peut changer).
 */

import { createClient } from '@supabase/supabase-js';
import { randomUUID } from 'node:crypto';

// Données de démo, lues seulement
const DEMO_VITRINE = 'Lancement site vitrine'; // Marie propriétaire, Tom et Paul membres
const DEMO_REFONTE = 'Refonte appli mobile'; // Marie propriétaire, Tom membre, Paul non-membre
const DEMO_ECOMMERCE = 'Lancement site e-commerce'; // Paul propriétaire, Marie membre, Tom non-membre
const DEMO_TACHE_VERROUILLEE = "Choisir l'hébergeur"; // état done

// Bucket Storage des avatars : un dossier par utilisateur, nommé avec son id (FR-5)
const BUCKET_AVATARS = 'avatars';

const STAMP = Date.now();
const NOM_PROJET_TEST = `TEST_RLS_${STAMP}`;
const NOM_PROJET_TEST_PAUL = `TEST_RLS_Paul_${STAMP}`;
const ECHEANCE = '2030-01-01';
// Image PNG de 1×1 pixel
const PNG = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=',
  'base64',
);

const VARIABLES = [
  'EXPO_PUBLIC_SUPABASE_URL',
  'EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY',
  'DEMO_MARIE_EMAIL',
  'DEMO_MARIE_PASSWORD',
  'DEMO_TOM_EMAIL',
  'DEMO_TOM_PASSWORD',
  'DEMO_PAUL_EMAIL',
  'DEMO_PAUL_PASSWORD',
  'DEMO_LEA_EMAIL',
  'DEMO_LEA_PASSWORD',
];

const manquantes = VARIABLES.filter((nom) => !process.env[nom]);
if (manquantes.length > 0) {
  console.error(`Variables manquantes dans .env.local : ${manquantes.join(', ')}`);
  console.error('Lance le script avec : node --env-file=.env.local scripts/test-rls.mjs');
  process.exit(1);
}

const env = process.env;

// ---------------------------------------------------------------------------
// Outils
// ---------------------------------------------------------------------------

let reussis = 0;
let total = 0;

function section(titre) {
  console.log(`\n=== ${titre} ===`);
}

/**
 * Exécute un cas de test.
 * attendu : 'ok' (l'action doit réussir) ou 'refus' (elle doit être refusée).
 * operation : fonction qui renvoie { ok: boolean, detail?: string }.
 * Renvoie true si l'action a réussi (pour pouvoir réparer un effet non voulu).
 */
async function cas(role, libelle, attendu, operation) {
  let resultat;
  try {
    resultat = await operation();
  } catch (e) {
    resultat = { ok: false, detail: e.message };
  }
  total++;
  const conforme = (attendu === 'ok') === resultat.ok;
  if (conforme) reussis++;
  const obtenu = resultat.ok ? 'autorisé' : 'refusé';
  const prevu = attendu === 'ok' ? 'autorisé' : 'refusé';
  let ligne = `  ${conforme ? '✅' : '❌'} [${role}] ${libelle} — attendu : ${prevu}, obtenu : ${obtenu}`;
  if (!conforme && resultat.detail) ligne += ` (${resultat.detail})`;
  console.log(ligne);
  return resultat.ok;
}

const P = 'Propriétaire';
const M = 'Membre';
const N = 'Non-membre';

async function connecter(email, password) {
  const client = createClient(env.EXPO_PUBLIC_SUPABASE_URL, env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const { data, error } = await client.auth.signInWithPassword({ email, password });
  if (error) throw new Error(`Connexion impossible pour ${email} : ${error.message}`);
  return { client, id: data.user.id };
}

// Lecture : réussie si au moins une ligne est visible
async function lire(client, table, filtres) {
  const { data, error } = await client.from(table).select('*').match(filtres);
  if (error) return { ok: false, detail: error.message };
  return { ok: data.length > 0, detail: data.length === 0 ? 'aucune ligne visible' : undefined };
}

// Insertion sans .select() : la ligne créée n'a pas besoin d'être relisible tout de suite
async function inserer(client, table, ligne) {
  const { error } = await client.from(table).insert(ligne);
  return { ok: !error, detail: error?.message };
}

// Modification : réussie seulement si une ligne a vraiment été modifiée
async function modifier(client, table, valeurs, filtres) {
  const { data, error } = await client.from(table).update(valeurs).match(filtres).select('id');
  if (error) return { ok: false, detail: error.message };
  return { ok: data.length > 0, detail: data.length === 0 ? 'aucune ligne modifiée' : undefined };
}

// Suppression : réussie seulement si une ligne a vraiment été supprimée
async function supprimer(client, table, filtres) {
  const { data, error } = await client.from(table).delete().match(filtres).select('id');
  if (error) return { ok: false, detail: error.message };
  return { ok: data.length > 0, detail: data.length === 0 ? 'aucune ligne supprimée' : undefined };
}

// Appel d'une Edge Function : réussi seulement si la réponse est un succès HTTP
async function appelerFonction(client, fonction, body) {
  const { error } = await client.functions.invoke(fonction, { body });
  if (!error) return { ok: true };
  const status = error.context?.status;
  return { ok: false, detail: status ? `HTTP ${status}` : error.message };
}

// Id renvoyé par find_profile_by_email, quelle que soit sa forme : uuid, ligne ou liste de lignes
function idTrouve(data) {
  if (!data) return null;
  if (typeof data === 'string') return data;
  const ligne = Array.isArray(data) ? data[0] : data;
  return ligne?.id ?? null;
}

async function idProjet(client, nom) {
  const { data, error } = await client.from('projects').select('id').eq('name', nom).maybeSingle();
  if (error) throw new Error(`Recherche du projet « ${nom} » : ${error.message}`);
  return data?.id ?? null;
}

// ---------------------------------------------------------------------------
// Nettoyage : supprime tout ce que le script a créé, même après un échec
// ---------------------------------------------------------------------------

const crees = {
  projetTest: null, // id du projet TEST_ de Marie
  projetPaul: null, // id du projet TEST_ de Paul
  fichiers: [], // chemins Storage à supprimer (avec le client de Marie)
  fichiersLea: [], // chemins Storage à supprimer (avec le client de Léa)
};

async function existeProjet(client, id) {
  const { data } = await client.from('projects').select('id').eq('id', id).maybeSingle();
  return Boolean(data);
}

// Dernier recours si la suppression d'un projet clôturé n'a pas marché
async function viderPuisSupprimer(client, id) {
  await client.from('projects').update({ status: 'active' }).eq('id', id);
  await client.from('tasks').update({ status: 'in_progress' }).match({ project_id: id, status: 'done' });
  const { data: taches } = await client.from('tasks').select('id').eq('project_id', id);
  const idsTaches = (taches ?? []).map((t) => t.id);
  if (idsTaches.length > 0) await client.from('task_tags').delete().in('tasks_id', idsTaches);
  await client.from('tags').delete().eq('project_id', id);
  await client.from('tasks').delete().eq('project_id', id);
  await client.from('project_members').delete().match({ projects_id: id, role: 'member' });
  await client.from('projects').update({ status: 'closed' }).eq('id', id);
  await client.from('projects').delete().eq('id', id);
}

async function nettoyer(marie, paul, lea) {
  console.log('\n=== Nettoyage des données TEST_ ===');
  const restes = [];

  for (const [compte, fichiers] of [
    [marie, crees.fichiers],
    [lea, crees.fichiersLea],
  ]) {
    if (!compte || fichiers.length === 0) continue;
    await compte.client.storage.from(BUCKET_AVATARS).remove(fichiers);
    for (const chemin of fichiers) {
      const dossier = chemin.split('/')[0];
      const nom = chemin.split('/')[1];
      const { data } = await compte.client.storage.from(BUCKET_AVATARS).list(dossier, { search: nom });
      if ((data ?? []).some((f) => f.name === nom)) restes.push(`fichier ${BUCKET_AVATARS}/${chemin}`);
    }
  }

  for (const [compte, id, nom] of [
    [paul, crees.projetPaul, NOM_PROJET_TEST_PAUL],
    [marie, crees.projetTest, NOM_PROJET_TEST],
  ]) {
    if (!compte || !id) continue;
    if (await existeProjet(compte.client, id)) {
      await viderPuisSupprimer(compte.client, id);
      if (await existeProjet(compte.client, id)) restes.push(`projet « ${nom} » (id ${id})`);
    }
  }

  if (restes.length === 0) {
    console.log('  Toutes les données TEST_ ont été supprimées.');
  } else {
    console.log('  ⚠️ À supprimer à la main dans le tableau de bord Supabase :');
    for (const r of restes) console.log(`     - ${r}`);
  }
}

// ---------------------------------------------------------------------------
// Tests
// ---------------------------------------------------------------------------

async function tests(marie, tom, paul, lea) {
  const T = crees.projetTest;

  // --- projects -----------------------------------------------------------
  section('projects');

  await cas(P, 'lire le projet', 'ok', () => lire(marie.client, 'projects', { id: T }));
  await cas(M, 'lire le projet', 'ok', () => lire(tom.client, 'projects', { id: T }));
  await cas(N, 'lire le projet', 'refus', () => lire(paul.client, 'projects', { id: T }));

  // Créer : tout utilisateur connecté, qui devient propriétaire (testé avec Paul)
  const idPaul = randomUUID();
  const cree = await cas('Utilisateur connecté', 'créer un projet', 'ok', () =>
    inserer(paul.client, 'projects', { id: idPaul, name: NOM_PROJET_TEST_PAUL, owner_id: paul.id }),
  );
  if (cree) {
    crees.projetPaul = idPaul;
    await cas('Utilisateur connecté', 'devient propriétaire du projet créé', 'ok', async () => {
      const { data, error } = await paul.client.from('projects').select('owner_id').eq('id', idPaul).maybeSingle();
      if (error) return { ok: false, detail: error.message };
      return { ok: data?.owner_id === paul.id, detail: `owner_id = ${data?.owner_id ?? 'illisible'}` };
    });
  }

  await cas(P, 'modifier le projet (nom)', 'ok', () =>
    modifier(marie.client, 'projects', { name: `${NOM_PROJET_TEST}_modifié` }, { id: T }),
  );
  await cas(M, 'modifier le projet (nom)', 'refus', () =>
    modifier(tom.client, 'projects', { name: `${NOM_PROJET_TEST}_par_Tom` }, { id: T }),
  );
  await cas(N, 'modifier le projet (nom)', 'refus', () =>
    modifier(paul.client, 'projects', { name: `${NOM_PROJET_TEST}_par_Paul` }, { id: T }),
  );
  await cas(M, 'clôturer le projet', 'refus', () =>
    modifier(tom.client, 'projects', { status: 'closed' }, { id: T }),
  );
  await cas(N, 'clôturer le projet', 'refus', () =>
    modifier(paul.client, 'projects', { status: 'closed' }, { id: T }),
  );

  if (crees.projetPaul) {
    await cas(P, 'supprimer son projet encore actif', 'refus', () =>
      supprimer(paul.client, 'projects', { id: crees.projetPaul }),
    );
    if (await existeProjet(paul.client, crees.projetPaul)) {
      await cas(P, 'clôturer son projet', 'ok', () =>
        modifier(paul.client, 'projects', { status: 'closed' }, { id: crees.projetPaul }),
      );
      const supprime = await cas(P, 'supprimer son projet clôturé', 'ok', () =>
        supprimer(paul.client, 'projects', { id: crees.projetPaul }),
      );
      if (supprime) crees.projetPaul = null;
    } else {
      crees.projetPaul = null;
    }
  }

  // --- project_members ----------------------------------------------------
  section('project_members');

  await cas(P, 'lire les membres', 'ok', () => lire(marie.client, 'project_members', { projects_id: T }));
  await cas(M, 'lire les membres', 'ok', () => lire(tom.client, 'project_members', { projects_id: T }));
  await cas(N, 'lire les membres', 'refus', () => lire(paul.client, 'project_members', { projects_id: T }));

  // L'ajout de Tom par Marie a été fait (et testé) pendant la préparation
  if (
    await cas(M, 'ajouter un membre (Paul)', 'refus', () =>
      inserer(tom.client, 'project_members', { projects_id: T, profiles_id: paul.id, role: 'member' }),
    )
  ) {
    await marie.client.from('project_members').delete().match({ projects_id: T, profiles_id: paul.id });
  }
  if (
    await cas(N, "s'ajouter lui-même comme membre", 'refus', () =>
      inserer(paul.client, 'project_members', { projects_id: T, profiles_id: paul.id, role: 'member' }),
    )
  ) {
    await marie.client.from('project_members').delete().match({ projects_id: T, profiles_id: paul.id });
  }

  // Recherche d'un compte par email exact (FR-12), réservée au propriétaire du projet
  await cas(P, "trouver un compte par email (Tom), avec l'id correct", 'ok', async () => {
    const { data, error } = await marie.client.rpc('find_profile_by_email', {
      p_email: env.DEMO_TOM_EMAIL,
      p_project_id: T,
    });
    if (error) return { ok: false, detail: error.message };
    const id = idTrouve(data);
    return { ok: id === tom.id, detail: id ? `id renvoyé ${id}, attendu ${tom.id}` : 'aucun compte renvoyé' };
  });
  await cas(M, 'trouver un compte par email (Paul)', 'refus', async () => {
    const { data, error } = await tom.client.rpc('find_profile_by_email', {
      p_email: env.DEMO_PAUL_EMAIL,
      p_project_id: T,
    });
    if (error) return { ok: false, detail: error.message };
    // Un résultat vide compte aussi comme un refus : la fonction ne révèle rien
    const id = idTrouve(data);
    return { ok: Boolean(id), detail: id ? `id renvoyé ${id}` : 'aucun compte renvoyé' };
  });

  const ligneMarie = { projects_id: T, profiles_id: marie.id, role: 'owner' };
  if (
    await cas(P, 'se retirer lui-même', 'refus', () =>
      supprimer(marie.client, 'project_members', { projects_id: T, profiles_id: marie.id }),
    )
  ) {
    await marie.client.from('project_members').insert(ligneMarie);
  }
  if (
    await cas(M, 'retirer un membre (la propriétaire)', 'refus', () =>
      supprimer(tom.client, 'project_members', { projects_id: T, profiles_id: marie.id }),
    )
  ) {
    await marie.client.from('project_members').insert(ligneMarie);
  }
  if (
    await cas(N, 'retirer un membre (Tom)', 'refus', () =>
      supprimer(paul.client, 'project_members', { projects_id: T, profiles_id: tom.id }),
    )
  ) {
    await marie.client.from('project_members').insert({ projects_id: T, profiles_id: tom.id, role: 'member' });
  }
  // « retirer un membre : propriétaire ✔ » est testé plus bas, après les tests où Tom doit être membre

  // --- tasks --------------------------------------------------------------
  section('tasks');

  const A = randomUUID(); // tâche de Marie, reste non verrouillée
  const B = randomUUID(); // tâche de Tom, sera verrouillée
  const D = randomUUID(); // tâche de Marie, pour les suppressions
  await cas(P, 'créer une tâche', 'ok', () =>
    inserer(marie.client, 'tasks', { id: A, project_id: T, name: 'TEST_tâche_A', due_date: ECHEANCE }),
  );
  await cas(M, 'créer une tâche', 'ok', () =>
    inserer(tom.client, 'tasks', { id: B, project_id: T, name: 'TEST_tâche_B', due_date: ECHEANCE }),
  );
  await cas(N, 'créer une tâche', 'refus', () =>
    inserer(paul.client, 'tasks', { project_id: T, name: 'TEST_tâche_Paul', due_date: ECHEANCE }),
  );
  await marie.client.from('tasks').insert({ id: D, project_id: T, name: 'TEST_tâche_D', due_date: ECHEANCE });

  await cas(P, 'lire les tâches', 'ok', () => lire(marie.client, 'tasks', { project_id: T }));
  await cas(M, 'lire les tâches', 'ok', () => lire(tom.client, 'tasks', { project_id: T }));
  await cas(N, 'lire les tâches', 'refus', () => lire(paul.client, 'tasks', { project_id: T }));

  await cas(P, 'modifier une tâche (titre)', 'ok', () =>
    modifier(marie.client, 'tasks', { name: 'TEST_tâche_A_par_Marie' }, { id: A }),
  );
  await cas(M, 'modifier une tâche (titre)', 'ok', () =>
    modifier(tom.client, 'tasks', { name: 'TEST_tâche_A_par_Tom' }, { id: A }),
  );
  await cas(N, 'modifier une tâche (titre)', 'refus', () =>
    modifier(paul.client, 'tasks', { name: 'TEST_tâche_A_par_Paul' }, { id: A }),
  );

  await cas(P, 'assigner une tâche (à Tom)', 'ok', () =>
    modifier(marie.client, 'tasks', { assignee_id: tom.id }, { id: A }),
  );
  await cas(M, 'assigner une tâche (à Marie)', 'ok', () =>
    modifier(tom.client, 'tasks', { assignee_id: marie.id }, { id: A }),
  );
  await cas(N, 'assigner une tâche (à lui-même)', 'refus', () =>
    modifier(paul.client, 'tasks', { assignee_id: paul.id }, { id: A }),
  );
  await cas(P, 'assigner une tâche à un non-membre (FR-16)', 'refus', () =>
    modifier(marie.client, 'tasks', { assignee_id: paul.id }, { id: A }),
  );

  await cas(M, "changer l'état (à faire → en cours)", 'ok', () =>
    modifier(tom.client, 'tasks', { status: 'in_progress' }, { id: A }),
  );
  await cas(P, "changer l'état (en cours → à faire)", 'ok', () =>
    modifier(marie.client, 'tasks', { status: 'todo' }, { id: A }),
  );
  await cas(N, "changer l'état", 'refus', () =>
    modifier(paul.client, 'tasks', { status: 'in_progress' }, { id: A }),
  );

  // --- tags (création et lecture) -----------------------------------------
  section('tags');

  const t1 = randomUUID(); // créé par Marie
  const t2 = randomUUID(); // créé par Tom, posé sur aucune tâche verrouillée
  const t3 = randomUUID(); // posé sur la tâche B, qui sera verrouillée
  await cas(P, 'créer un tag', 'ok', () => inserer(marie.client, 'tags', { id: t1, project_id: T, name: 'TEST_tag_1' }));
  await cas(M, 'créer un tag', 'ok', () => inserer(tom.client, 'tags', { id: t2, project_id: T, name: 'TEST_tag_2' }));
  await cas(N, 'créer un tag', 'refus', () =>
    inserer(paul.client, 'tags', { project_id: T, name: 'TEST_tag_Paul' }),
  );
  await marie.client.from('tags').insert({ id: t3, project_id: T, name: 'TEST_tag_3' });

  await cas(P, 'lire les tags', 'ok', () => lire(marie.client, 'tags', { project_id: T }));
  await cas(M, 'lire les tags', 'ok', () => lire(tom.client, 'tags', { project_id: T }));
  await cas(N, 'lire les tags', 'refus', () => lire(paul.client, 'tags', { project_id: T }));

  // --- task_tags (sur tâche non verrouillée) -------------------------------
  section('task_tags');

  await cas(P, 'poser un tag (tâche non verrouillée)', 'ok', () =>
    inserer(marie.client, 'task_tags', { tasks_id: A, tags_id: t1 }),
  );
  await cas(M, 'poser un tag (tâche non verrouillée)', 'ok', () =>
    inserer(tom.client, 'task_tags', { tasks_id: A, tags_id: t2 }),
  );
  await cas(N, 'poser un tag', 'refus', () => inserer(paul.client, 'task_tags', { tasks_id: A, tags_id: t3 }));
  // t3 posé sur B avant son verrouillage
  await marie.client.from('task_tags').insert({ tasks_id: B, tags_id: t3 });

  await cas(P, 'lire les tags des tâches', 'ok', () => lire(marie.client, 'task_tags', { tasks_id: A }));
  await cas(M, 'lire les tags des tâches', 'ok', () => lire(tom.client, 'task_tags', { tasks_id: A }));
  await cas(N, 'lire les tags des tâches', 'refus', () => lire(paul.client, 'task_tags', { tasks_id: A }));

  await cas(N, 'retirer un tag', 'refus', () => supprimer(paul.client, 'task_tags', { tasks_id: A, tags_id: t1 }));
  await cas(M, 'retirer un tag (tâche non verrouillée)', 'ok', () =>
    supprimer(tom.client, 'task_tags', { tasks_id: A, tags_id: t2 }),
  );
  await cas(P, 'retirer un tag (tâche non verrouillée)', 'ok', () =>
    supprimer(marie.client, 'task_tags', { tasks_id: A, tags_id: t1 }),
  );

  // --- tâche verrouillée --------------------------------------------------
  section('tasks — tâche verrouillée (TEST_tâche_B en done)');

  await cas(M, "changer l'état (→ terminée)", 'ok', () =>
    modifier(tom.client, 'tasks', { status: 'done' }, { id: B }),
  );
  await cas(P, 'modifier une tâche verrouillée', 'refus', () =>
    modifier(marie.client, 'tasks', { name: 'TEST_tâche_B_modifiée' }, { id: B }),
  );
  await cas(M, 'modifier une tâche verrouillée', 'refus', () =>
    modifier(tom.client, 'tasks', { name: 'TEST_tâche_B_modifiée' }, { id: B }),
  );
  await cas(M, 'assigner une tâche verrouillée', 'refus', () =>
    modifier(tom.client, 'tasks', { assignee_id: tom.id }, { id: B }),
  );
  await cas(P, 'poser un tag sur une tâche verrouillée', 'refus', () =>
    inserer(marie.client, 'task_tags', { tasks_id: B, tags_id: t1 }),
  );
  await cas(M, 'poser un tag sur une tâche verrouillée', 'refus', () =>
    inserer(tom.client, 'task_tags', { tasks_id: B, tags_id: t2 }),
  );
  await cas(P, "retirer un tag d'une tâche verrouillée", 'refus', () =>
    supprimer(marie.client, 'task_tags', { tasks_id: B, tags_id: t3 }),
  );
  await cas(M, "retirer un tag d'une tâche verrouillée", 'refus', () =>
    supprimer(tom.client, 'task_tags', { tasks_id: B, tags_id: t3 }),
  );
  await cas(P, 'supprimer une tâche verrouillée', 'refus', () => supprimer(marie.client, 'tasks', { id: B }));
  await cas(M, 'rouvrir une tâche verrouillée', 'refus', () =>
    modifier(tom.client, 'tasks', { status: 'in_progress' }, { id: B }),
  );
  await cas(N, 'rouvrir une tâche verrouillée', 'refus', () =>
    modifier(paul.client, 'tasks', { status: 'in_progress' }, { id: B }),
  );
  await cas(P, 'rouvrir une tâche verrouillée (→ en cours)', 'ok', () =>
    modifier(marie.client, 'tasks', { status: 'in_progress' }, { id: B }),
  );
  // On la reverrouille pour le test de suppression de tag
  await tom.client.from('tasks').update({ status: 'done' }).eq('id', B);

  // --- suppression de tâches ----------------------------------------------
  section('tasks — suppression');

  await cas(M, 'supprimer une tâche', 'refus', () => supprimer(tom.client, 'tasks', { id: D }));
  await cas(N, 'supprimer une tâche', 'refus', () => supprimer(paul.client, 'tasks', { id: D }));
  await cas(P, 'supprimer une tâche non verrouillée', 'ok', () => supprimer(marie.client, 'tasks', { id: D }));

  // --- suppression de tags ------------------------------------------------
  section('tags — suppression');

  await cas(M, 'supprimer un tag', 'refus', () => supprimer(tom.client, 'tags', { id: t2 }));
  await cas(N, 'supprimer un tag', 'refus', () => supprimer(paul.client, 'tags', { id: t2 }));
  await cas(P, 'supprimer un tag posé sur une tâche verrouillée', 'refus', () =>
    supprimer(marie.client, 'tags', { id: t3 }),
  );
  await cas(P, 'supprimer un tag posé sur aucune tâche verrouillée', 'ok', () =>
    supprimer(marie.client, 'tags', { id: t2 }),
  );

  // --- project_documents --------------------------------------------------
  section('project_documents');

  await cas(M, "lancer l'indexation", 'refus', () => appelerFonction(tom.client, 'index-project', { project_id: T }));
  await cas(N, "lancer l'indexation", 'refus', () =>
    appelerFonction(paul.client, 'index-project', { project_id: T }),
  );
  await cas(P, "lancer l'indexation", 'ok', () => appelerFonction(marie.client, 'index-project', { project_id: T }));

  await cas(P, 'lire les morceaux', 'ok', () => lire(marie.client, 'project_documents', { project_id: T }));
  await cas(M, 'lire les morceaux', 'ok', () => lire(tom.client, 'project_documents', { project_id: T }));
  await cas(N, 'lire les morceaux', 'refus', () => lire(paul.client, 'project_documents', { project_id: T }));

  const morceau = {
    project_id: T,
    content: 'TEST_morceau',
    metadata: { source: 'test' },
    embedding: `[${new Array(384).fill(0).join(',')}]`,
  };
  await cas(P, 'écrire un morceau directement (hors Edge Function)', 'refus', () =>
    inserer(marie.client, 'project_documents', morceau),
  );
  await cas(M, 'écrire un morceau directement', 'refus', () => inserer(tom.client, 'project_documents', morceau));
  await cas(N, 'écrire un morceau directement', 'refus', () => inserer(paul.client, 'project_documents', morceau));
  await cas(P, 'supprimer les morceaux directement (hors Edge Function)', 'refus', () =>
    supprimer(marie.client, 'project_documents', { project_id: T }),
  );
  await cas(M, 'supprimer les morceaux directement', 'refus', () =>
    supprimer(tom.client, 'project_documents', { project_id: T }),
  );

  // --- profiles -----------------------------------------------------------
  section('profiles');

  await cas('Utilisateur', 'lire son propre profil', 'ok', () => lire(marie.client, 'profiles', { id: marie.id }));
  await cas('Utilisateur', "lire le profil d'une personne avec qui il partage un projet", 'ok', () =>
    lire(marie.client, 'profiles', { id: tom.id }),
  );

  // Les modifications réécrivent la valeur actuelle : aucun contenu de démo ne change
  const { data: profilMarie } = await marie.client.from('profiles').select('first_name').eq('id', marie.id).maybeSingle();
  const { data: profilTom } = await marie.client.from('profiles').select('first_name').eq('id', tom.id).maybeSingle();
  await cas('Utilisateur', 'modifier son propre profil', 'ok', () =>
    modifier(marie.client, 'profiles', { first_name: profilMarie?.first_name ?? null }, { id: marie.id }),
  );
  await cas('Utilisateur', "modifier le profil d'une autre personne", 'refus', () =>
    modifier(marie.client, 'profiles', { first_name: profilTom?.first_name ?? null }, { id: tom.id }),
  );

  // Léa ne partage aucun projet avec Marie. On vérifie d'abord que son profil existe,
  // sinon le refus serait obtenu pour une mauvaise raison.
  const { data: profilLea } = await lea.client.from('profiles').select('id').eq('id', lea.id).maybeSingle();
  if (profilLea) {
    await cas('Utilisateur', "lire le profil d'une personne sans projet commun (Léa)", 'refus', () =>
      lire(marie.client, 'profiles', { id: lea.id }),
    );
  } else {
    console.log("  ⚠️ Léa ne voit pas son propre profil : cas « lire le profil de Léa » ignoré");
  }

  // --- Storage (avatars) --------------------------------------------------
  section(`Storage (bucket ${BUCKET_AVATARS})`);

  const cheminMarie = `${marie.id}/TEST_rls_${STAMP}.png`;
  const cheminPaul = `${marie.id}/TEST_rls_paul_${STAMP}.png`;
  crees.fichiers.push(cheminMarie, cheminPaul);
  const options = { contentType: 'image/png' };

  await cas('Utilisateur', 'écrire dans son propre dossier', 'ok', async () => {
    const { error } = await marie.client.storage.from(BUCKET_AVATARS).upload(cheminMarie, PNG, options);
    return { ok: !error, detail: error?.message };
  });
  await cas('Utilisateur', "écrire dans le dossier d'une autre personne", 'refus', async () => {
    const { error } = await paul.client.storage.from(BUCKET_AVATARS).upload(cheminPaul, PNG, options);
    return { ok: !error, detail: error?.message };
  });
  await cas('Utilisateur', "remplacer le fichier d'une autre personne", 'refus', async () => {
    const { error } = await tom.client.storage
      .from(BUCKET_AVATARS)
      .upload(cheminMarie, PNG, { ...options, upsert: true });
    return { ok: !error, detail: error?.message };
  });
  await cas('Utilisateur', 'lire son propre fichier', 'ok', async () => {
    const { error } = await marie.client.storage.from(BUCKET_AVATARS).download(cheminMarie);
    return { ok: !error, detail: error?.message };
  });
  await cas('Utilisateur', "lire le fichier d'une personne avec qui il partage un projet", 'ok', async () => {
    const { error } = await tom.client.storage.from(BUCKET_AVATARS).download(cheminMarie);
    return { ok: !error, detail: error?.message };
  });

  // Fichier de Léa, qui ne partage aucun projet avec Marie
  const cheminLea = `${lea.id}/TEST_rls_${STAMP}.png`;
  crees.fichiersLea.push(cheminLea);
  const fichierLea = await cas('Utilisateur', 'écrire dans son propre dossier (Léa)', 'ok', async () => {
    const { error } = await lea.client.storage.from(BUCKET_AVATARS).upload(cheminLea, PNG, options);
    return { ok: !error, detail: error?.message };
  });
  if (fichierLea) {
    await cas('Utilisateur', "lire le fichier d'une personne sans projet commun (Léa)", 'refus', async () => {
      const { error } = await marie.client.storage.from(BUCKET_AVATARS).download(cheminLea);
      return { ok: !error, detail: error?.message };
    });
  } else {
    console.log("  ⚠️ Le fichier de Léa n'a pas pu être créé : cas « lire le fichier de Léa » ignoré");
  }

  // --- projet clôturé = lecture seule -------------------------------------
  section('Projet clôturé (lecture seule)');

  await cas(P, 'clôturer le projet', 'ok', () => modifier(marie.client, 'projects', { status: 'closed' }, { id: T }));
  await cas(P, 'lire le projet clôturé', 'ok', () => lire(marie.client, 'projects', { id: T }));
  await cas(M, 'lire les tâches du projet clôturé', 'ok', () => lire(tom.client, 'tasks', { project_id: T }));
  await cas(P, 'modifier le projet clôturé (nom)', 'refus', () =>
    modifier(marie.client, 'projects', { name: `${NOM_PROJET_TEST}_clos` }, { id: T }),
  );
  await cas(P, 'créer une tâche dans le projet clôturé', 'refus', () =>
    inserer(marie.client, 'tasks', { project_id: T, name: 'TEST_tâche_clos', due_date: ECHEANCE }),
  );
  await cas(M, 'modifier une tâche du projet clôturé', 'refus', () =>
    modifier(tom.client, 'tasks', { name: 'TEST_tâche_A_clos' }, { id: A }),
  );
  await cas(M, 'créer un tag dans le projet clôturé', 'refus', () =>
    inserer(tom.client, 'tags', { project_id: T, name: 'TEST_tag_clos' }),
  );
  await cas(M, 'supprimer le projet clôturé', 'refus', () => supprimer(tom.client, 'projects', { id: T }));
  await cas(N, 'supprimer le projet clôturé', 'refus', () => supprimer(paul.client, 'projects', { id: T }));
  await cas(P, 'réactiver le projet', 'ok', () => modifier(marie.client, 'projects', { status: 'active' }, { id: T }));

  // --- retrait d'un membre par le propriétaire ----------------------------
  section('project_members — retrait par le propriétaire');

  await cas(P, 'retirer un membre (Tom)', 'ok', () =>
    supprimer(marie.client, 'project_members', { projects_id: T, profiles_id: tom.id }),
  );
  await cas(M, 'lire le projet après son retrait', 'refus', () => lire(tom.client, 'projects', { id: T }));

  // --- données de démo : lecture seule ------------------------------------
  section('Données de démo (lecture seule)');

  const idVitrine = await idProjet(marie.client, DEMO_VITRINE);
  const idRefonte = await idProjet(marie.client, DEMO_REFONTE);
  const idEcommerce = await idProjet(marie.client, DEMO_ECOMMERCE);

  if (idVitrine) {
    await cas(M, `lire « ${DEMO_VITRINE} »`, 'ok', () => lire(paul.client, 'projects', { id: idVitrine }));
  } else console.log(`  ⚠️ Projet « ${DEMO_VITRINE} » introuvable pour Marie : cas ignoré`);
  if (idRefonte) {
    await cas(N, `lire « ${DEMO_REFONTE} »`, 'refus', () => lire(paul.client, 'projects', { id: idRefonte }));
    await cas(N, `lire les tâches de « ${DEMO_REFONTE} »`, 'refus', () =>
      lire(paul.client, 'tasks', { project_id: idRefonte }),
    );
    await cas(N, `lire les membres de « ${DEMO_REFONTE} »`, 'refus', () =>
      lire(paul.client, 'project_members', { projects_id: idRefonte }),
    );
  } else console.log(`  ⚠️ Projet « ${DEMO_REFONTE} » introuvable pour Marie : cas ignorés`);
  if (idEcommerce) {
    await cas(M, `lire « ${DEMO_ECOMMERCE} » (Marie, membre)`, 'ok', () =>
      lire(marie.client, 'projects', { id: idEcommerce }),
    );
    await cas(N, `lire « ${DEMO_ECOMMERCE} » (Tom, non-membre)`, 'refus', () =>
      lire(tom.client, 'projects', { id: idEcommerce }),
    );
  } else console.log(`  ⚠️ Projet « ${DEMO_ECOMMERCE} » introuvable pour Marie : cas ignorés`);
  await cas(P, `voir « ${DEMO_TACHE_VERROUILLEE} » en état terminée`, 'ok', async () => {
    const { data, error } = await marie.client.from('tasks').select('status').eq('name', DEMO_TACHE_VERROUILLEE);
    if (error) return { ok: false, detail: error.message };
    return { ok: data.length > 0 && data.every((t) => t.status === 'done'), detail: JSON.stringify(data) };
  });
}

// ---------------------------------------------------------------------------
// Programme principal
// ---------------------------------------------------------------------------

async function main() {
  let marie;
  let tom;
  let paul;
  let lea;
  let erreur = null;

  try {
    marie = await connecter(env.DEMO_MARIE_EMAIL, env.DEMO_MARIE_PASSWORD);
    tom = await connecter(env.DEMO_TOM_EMAIL, env.DEMO_TOM_PASSWORD);
    paul = await connecter(env.DEMO_PAUL_EMAIL, env.DEMO_PAUL_PASSWORD);
    lea = await connecter(env.DEMO_LEA_EMAIL, env.DEMO_LEA_PASSWORD);
    console.log('Marie (propriétaire), Tom (membre), Paul (non-membre) et Léa (aucun projet commun) sont connectés.');

    // Préparation : projet TEST_ de Marie, avec Tom comme membre
    section(`Préparation : projet « ${NOM_PROJET_TEST} »`);
    const T = randomUUID();
    const projetCree = await cas('Utilisateur connecté', 'créer un projet', 'ok', () =>
      inserer(marie.client, 'projects', { id: T, name: NOM_PROJET_TEST, owner_id: marie.id }),
    );
    if (!projetCree) throw new Error('Impossible de créer le projet de test : les autres cas ne peuvent pas tourner');
    crees.projetTest = T;

    // Le propriétaire doit être membre : on l'ajoute si aucun trigger ne l'a fait
    const { data: lignes } = await marie.client
      .from('project_members')
      .select('id')
      .match({ projects_id: T, profiles_id: marie.id });
    if (!lignes || lignes.length === 0) {
      const { error } = await marie.client
        .from('project_members')
        .insert({ projects_id: T, profiles_id: marie.id, role: 'owner' });
      if (error) throw new Error(`Impossible d'inscrire Marie comme propriétaire du projet de test : ${error.message}`);
    }

    const tomAjoute = await cas(P, 'ajouter un membre (Tom)', 'ok', () =>
      inserer(marie.client, 'project_members', { projects_id: T, profiles_id: tom.id, role: 'member' }),
    );
    if (!tomAjoute) throw new Error("Impossible d'ajouter Tom au projet de test : les cas « membre » ne peuvent pas tourner");

    await tests(marie, tom, paul, lea);

    // Suppression du projet de test par sa propriétaire : c'est aussi un cas de la matrice
    section('projects — suppression par le propriétaire');
    await marie.client.from('projects').update({ status: 'closed' }).eq('id', T);
    const supprime = await cas(P, 'supprimer le projet clôturé (avec sa tâche verrouillée)', 'ok', () =>
      supprimer(marie.client, 'projects', { id: T }),
    );
    if (supprime) crees.projetTest = null;
  } catch (e) {
    erreur = e;
    console.error(`\n❌ Arrêt : ${e.message}`);
  } finally {
    await nettoyer(marie, paul, lea);
    for (const compte of [marie, tom, paul, lea]) if (compte) await compte.client.auth.signOut();
  }

  console.log('\n=== Résumé ===');
  console.log(`  ${reussis}/${total} cas réussis`);
  console.log('');

  process.exit(erreur || reussis !== total ? 1 : 0);
}

main();
