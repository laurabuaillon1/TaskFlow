// Edge Function : index-project (FR-25 — Indexation)
// Appelée par le bouton « Mettre à jour les connaissances » (propriétaire uniquement).
// Sources : titres des tâches du projet + fichiers .txt du bucket demo-documents/<project_id>/
// Embeddings : gte-small (gratuit, intégré à Supabase) → vector(384)

import { createClient } from "npm:@supabase/supabase-js@2";

// Valeur exacte de « clôturé » dans l'enum de statut de projet (FR-10)
const STATUT_CLOTURE = "closed";

const BUCKET = "demo-documents";
const TAILLE_MORCEAU = 600; // nombre de caractères max par morceau

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

function reponse(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}

// Découpe un texte en morceaux d'environ TAILLE_MORCEAU caractères, en respectant les paragraphes
function decouper(texte: string): string[] {
  const paragraphes = texte.split(/\n\s*\n/).map((p) => p.trim()).filter(Boolean);
  const morceaux: string[] = [];
  let courant = "";
  for (const p of paragraphes) {
    if ((courant + "\n\n" + p).length > TAILLE_MORCEAU && courant) {
      morceaux.push(courant);
      courant = p;
    } else {
      courant = courant ? courant + "\n\n" + p : p;
    }
  }
  if (courant) morceaux.push(courant);
  return morceaux;
}

// Modèle d'embeddings gte-small, fourni par Supabase
// @ts-ignore : Supabase est une variable globale des Edge Functions
const session = new Supabase.ai.Session("gte-small");

async function embedding(texte: string): Promise<number[]> {
  return (await session.run(texte, { mean_pool: true, normalize: true })) as number[];
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });

  try {
    const { project_id } = await req.json();
    if (!project_id) return reponse({ error: "project_id manquant" }, 400);

    // 1. Client « utilisateur » : il agit avec le jeton de la personne connectée (RLS appliquée)
    const userClient = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_ANON_KEY")!,
      { global: { headers: { Authorization: req.headers.get("Authorization") ?? "" } } },
    );

    const { data: { user } } = await userClient.auth.getUser();
    if (!user) return reponse({ error: "Non connecté" }, 401);

    // 2. Vérifier que l'utilisateur est le propriétaire du projet
    const { data: projet } = await userClient
      .from("projects")
      .select("id, owner_id, status")
      .eq("id", project_id)
      .maybeSingle();

    if (!projet) return reponse({ error: "Projet introuvable ou accès refusé" }, 403);
    if (projet.owner_id !== user.id) {
      return reponse({ error: "Seul le propriétaire peut mettre à jour les connaissances" }, 403);
    }
    if (projet.status === STATUT_CLOTURE) {
      return reponse({ error: "Projet clôturé : l'indexation est bloquée" }, 403);
    }

    // 3. Client « admin » : clé serveur, pour lire le bucket privé et écrire dans project_documents
    const admin = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
    );

    type Morceau = { content: string; metadata: Record<string, unknown> };
    const morceaux: Morceau[] = [];

    // 3a. Les tâches du projet (titre)
    const { data: taches, error: errTaches } = await admin
      .from("tasks")
      .select("id, name")
      .eq("project_id", project_id);
    if (errTaches) throw errTaches;

    for (const t of taches ?? []) {
      morceaux.push({
        content: `Tâche : ${t.name}`,
        metadata: { source: "task", task_id: t.id, title: t.name },
      });
    }

    // 3b. Les documents de démonstration du projet
    const { data: fichiers, error: errListe } = await admin.storage
      .from(BUCKET)
      .list(project_id);
    if (errListe) throw errListe;

    for (const f of fichiers ?? []) {
      if (!f.name.endsWith(".txt")) continue;
      const { data: blob, error: errFichier } = await admin.storage
        .from(BUCKET)
        .download(`${project_id}/${f.name}`);
      if (errFichier) throw errFichier;

      const texte = await blob.text();
      const titre = f.name.replace(/\.txt$/, "");
      decouper(texte).forEach((content, index) => {
        morceaux.push({
          content,
          metadata: { source: "document", file: f.name, title: titre, chunk: index },
        });
      });
    }

    // 4. Calcul des embeddings (avant de supprimer quoi que ce soit)
    const lignes = [];
    for (const m of morceaux) {
      lignes.push({
        project_id,
        content: m.content,
        metadata: m.metadata,
        embedding: await embedding(m.content),
      });
    }

    // 5. Remplacer les anciens morceaux du projet (pas de doublon)
    const { error: errSuppr } = await admin
      .from("project_documents")
      .delete()
      .eq("project_id", project_id);
    if (errSuppr) throw errSuppr;

    if (lignes.length > 0) {
      const { error: errAjout } = await admin.from("project_documents").insert(lignes);
      if (errAjout) throw errAjout;
    }

    // 6. Réponse pour l'écran : nombre de morceaux + date de mise à jour
    return reponse({ count: lignes.length, indexed_at: new Date().toISOString() });
  } catch (e) {
    console.error(e);
    return reponse({ error: "Erreur pendant l'indexation" }, 500);
  }
});
