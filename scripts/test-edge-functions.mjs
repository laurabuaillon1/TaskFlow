#!/usr/bin/env node

/**
 * Teste les 2 Edge Functions déployées (index-project et ask-assistant) avec les comptes de démo.
 *
 * Lancement (depuis la racine du projet) :
 *   node --env-file=.env.local scripts/test-edge-functions.mjs
 *
 * Variables lues dans .env.local (jamais écrites dans ce fichier) :
 *   EXPO_PUBLIC_SUPABASE_URL, EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
 *   DEMO_MARIE_EMAIL, DEMO_MARIE_PASSWORD, DEMO_PAUL_EMAIL, DEMO_PAUL_PASSWORD
 *
 * Attention : index-project remplace réellement les morceaux indexés du projet,
 * et ask-assistant consomme le quota Gemini.
 */

import { createClient } from '@supabase/supabase-js';

const PROJET_MARIE = 'Lancement site vitrine';
const PROJET_INTERDIT_PAUL = 'Refonte appli mobile';
const QUESTION = 'Quelles tâches bloquent la mise en ligne ?';
const QUESTION_HORS_SUJET = 'Quelle est la recette de la pâte à crêpes ?';

// Colonne qui contient le nom du projet dans la table projects
const COLONNE_NOM_PROJET = 'name';

const VARIABLES = [
  'EXPO_PUBLIC_SUPABASE_URL',
  'EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY',
  'DEMO_MARIE_EMAIL',
  'DEMO_MARIE_PASSWORD',
  'DEMO_PAUL_EMAIL',
  'DEMO_PAUL_PASSWORD',
];

const manquantes = VARIABLES.filter((nom) => !process.env[nom]);
if (manquantes.length > 0) {
  console.error(`Variables manquantes dans .env.local : ${manquantes.join(', ')}`);
  console.error('Lance le script avec : node --env-file=.env.local scripts/test-edge-functions.mjs');
  process.exit(1);
}

const env = process.env;
let echecs = 0;

function ok(message) {
  console.log(`  ✅ ${message}`);
}

function echec(message) {
  console.log(`  ❌ ${message}`);
  echecs++;
}

// Un client par compte, sans session persistée (on est dans Node, pas dans l'app)
async function connecter(email, password) {
  const client = createClient(env.EXPO_PUBLIC_SUPABASE_URL, env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const { error } = await client.auth.signInWithPassword({ email, password });
  if (error) throw new Error(`Connexion impossible pour ${email} : ${error.message}`);
  return client;
}

async function trouverProjet(client, nom) {
  const { data, error } = await client
    .from('projects')
    .select('id')
    .eq(COLONNE_NOM_PROJET, nom)
    .maybeSingle();
  if (error) throw new Error(`Recherche du projet « ${nom} » : ${error.message}`);
  return data?.id ?? null;
}

// Appelle une fonction et renvoie { status, body }, y compris quand la réponse est une erreur HTTP
async function appeler(client, fonction, body) {
  const { data, error } = await client.functions.invoke(fonction, { body });
  if (!error) return { status: 200, body: data };

  const reponse = error.context;
  if (reponse && typeof reponse.status === 'number') {
    let contenu = null;
    try {
      contenu = await reponse.json();
    } catch {
      // corps vide ou non JSON
    }
    return { status: reponse.status, body: contenu };
  }
  // Erreur réseau ou fonction introuvable : pas de réponse HTTP exploitable
  return { status: null, body: { error: error.message } };
}

async function main() {
  // --- Marie ---
  console.log('\n1. Marie : connexion et indexation de « ' + PROJET_MARIE + ' »');
  const marie = await connecter(env.DEMO_MARIE_EMAIL, env.DEMO_MARIE_PASSWORD);
  ok('Marie est connectée');

  const idProjetMarie = await trouverProjet(marie, PROJET_MARIE);
  if (!idProjetMarie) throw new Error(`Projet « ${PROJET_MARIE} » introuvable pour Marie`);

  const indexation = await appeler(marie, 'index-project', { project_id: idProjetMarie });
  if (indexation.status === 200 && typeof indexation.body?.count === 'number') {
    ok(`Indexation réussie : ${indexation.body.count} morceau(x)`);
  } else {
    echec(`Indexation refusée (HTTP ${indexation.status}) : ${JSON.stringify(indexation.body)}`);
  }

  console.log('\n2. Marie : question à l\'assistant sur « ' + PROJET_MARIE + ' »');
  console.log(`  Question : ${QUESTION}`);
  const assistant = await appeler(marie, 'ask-assistant', {
    project_id: idProjetMarie,
    question: QUESTION,
  });
  if (assistant.status !== 200) {
    echec(`Appel refusé (HTTP ${assistant.status}) : ${JSON.stringify(assistant.body)}`);
  } else if (assistant.body?.no_result) {
    echec('Aucune réponse : aucun extrait assez pertinent (no_result), alors que des sources sont attendues');
  } else {
    ok('Réponse reçue');
    console.log(`\n  Réponse :\n  ${assistant.body.answer.split('\n').join('\n  ')}`);
    console.log('\n  Sources :');
    for (const s of assistant.body.sources ?? []) {
      console.log(`  - [${s.type}] ${s.title} (similarité ${s.similarity})`);
      console.log(`    « ${s.excerpt} »`);
    }
  }

  // L'id du projet interdit est cherché avec Marie : Paul ne peut pas le voir (RLS).
  // Ainsi, le refus testé ensuite porte sur un vrai projet, pas sur un id inexistant.
  const idProjetInterdit = await trouverProjet(marie, PROJET_INTERDIT_PAUL);
  await marie.auth.signOut();

  // --- Paul ---
  console.log('\n3. Paul : question à l\'assistant sur « ' + PROJET_INTERDIT_PAUL + ' » (doit être refusée)');
  if (!idProjetInterdit) {
    echec(`Projet « ${PROJET_INTERDIT_PAUL} » introuvable avec le compte de Marie : impossible d'obtenir son id`);
  } else {
    const paul = await connecter(env.DEMO_PAUL_EMAIL, env.DEMO_PAUL_PASSWORD);
    ok('Paul est connecté');

    const refus = await appeler(paul, 'ask-assistant', {
      project_id: idProjetInterdit,
      question: QUESTION,
    });
    if (refus.status === 403) {
      ok(`Appel refusé comme prévu (HTTP 403 : ${refus.body?.error ?? 'sans message'})`);
    } else if (refus.status === 200) {
      echec('FAILLE : Paul a obtenu une réponse sur un projet dont il n\'est pas membre');
    } else {
      echec(`Refus inattendu (HTTP ${refus.status}, 403 attendu) : ${JSON.stringify(refus.body)}`);
    }
    await paul.auth.signOut();
  }

  // --- Marie, question hors sujet ---
  console.log('\n4. Marie : question hors sujet sur « ' + PROJET_MARIE + ' » (doit donner no_result)');
  console.log(`  Question : ${QUESTION_HORS_SUJET}`);
  const marie2 = await connecter(env.DEMO_MARIE_EMAIL, env.DEMO_MARIE_PASSWORD);
  const horsSujet = await appeler(marie2, 'ask-assistant', {
    project_id: idProjetMarie,
    question: QUESTION_HORS_SUJET,
  });
  if (horsSujet.status !== 200) {
    echec(`Appel refusé (HTTP ${horsSujet.status}) : ${JSON.stringify(horsSujet.body)}`);
  } else if (horsSujet.body?.no_result === true) {
    ok('Aucune information pertinente (no_result: true), comme prévu');
  } else {
    const similarites = (horsSujet.body?.sources ?? []).map((s) => s.similarity).join(', ');
    echec(`L'assistant a trouvé des sources pour une question hors sujet (similarités : ${similarites || 'aucune'})`);
  }
  await marie2.auth.signOut();

  console.log(echecs === 0 ? '\nTous les tests sont passés.\n' : `\n${echecs} test(s) en échec.\n`);
  process.exit(echecs === 0 ? 0 : 1);
}

main().catch((e) => {
  console.error(`\n❌ ${e.message}\n`);
  process.exit(1);
});
