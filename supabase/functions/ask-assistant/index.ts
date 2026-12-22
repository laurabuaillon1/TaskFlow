// Edge Function : ask-assistant (FR-28 à FR-31 — Assistant IA)
// 1. Vérifie que l'utilisateur est membre du projet choisi
// 2. Calcule l'embedding de la question (gte-small, gratuit)
// 3. Cherche les morceaux proches avec match_project_documents
// 4. Si rien d'assez pertinent → « aucune information pertinente », sans appeler l'IA
// 5. Sinon → Gemini rédige la réponse uniquement à partir des morceaux, avec les sources

import { createClient } from "npm:@supabase/supabase-js@2";

// Seuil de pertinence (OQ-3) : à calibrer avec ton jeu de 10 questions.
// Modifiable sans toucher au code avec le secret MIN_SIMILARITY.
const MIN_SIMILARITY = Number(Deno.env.get("MIN_SIMILARITY") ?? "0.78");
const MATCH_COUNT = 5;

// Modèle Gemini gratuit. Modifiable avec le secret GEMINI_MODEL.
const GEMINI_MODEL = Deno.env.get("GEMINI_MODEL") ?? "gemini-flash-latest";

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

// @ts-ignore : Supabase est une variable globale des Edge Functions
const session = new Supabase.ai.Session("gte-small");

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });

  try {
    const { project_id, question } = await req.json();
    if (!project_id || !question?.trim()) {
      return reponse({ error: "project_id et question sont obligatoires" }, 400);
    }

    // 1. Client « utilisateur » : RLS appliquée avec le jeton de la personne connectée
    const userClient = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_ANON_KEY")!,
      { global: { headers: { Authorization: req.headers.get("Authorization") ?? "" } } },
    );

    const { data: { user } } = await userClient.auth.getUser();
    if (!user) return reponse({ error: "Non connecté" }, 401);

    // 2. Membre du projet ? La RLS de projects ne renvoie la ligne qu'aux propriétaires et membres
    const { data: projet } = await userClient
      .from("projects")
      .select("id")
      .eq("id", project_id)
      .maybeSingle();
    if (!projet) return reponse({ error: "Accès refusé à ce projet" }, 403);

    // 3. Embedding de la question
    const queryEmbedding = await session.run(question, { mean_pool: true, normalize: true });

    // 4. Recherche des morceaux les plus proches (filtrée par projet ET appartenance)
    const { data: morceaux, error: errRecherche } = await userClient.rpc(
      "match_project_documents",
      {
        query_embedding: queryEmbedding,
        p_project_id: project_id,
        match_count: MATCH_COUNT,
        min_similarity: MIN_SIMILARITY,
      },
    );
    if (errRecherche) throw errRecherche;

    // 5. Rien d'assez pertinent → état explicite, sans appeler l'IA (FR-31)
    if (!morceaux || morceaux.length === 0) {
      return reponse({ answer: null, sources: [], no_result: true });
    }

    // 6. Sources à afficher : type, titre, extrait (FR-30)
    const sources = morceaux.map((m: any) => ({
      type: m.metadata?.source === "task" ? "tâche" : "document de démonstration",
      title: m.metadata?.title ?? "Sans titre",
      excerpt: m.content.length > 200 ? m.content.slice(0, 200) + "…" : m.content,
      similarity: Math.round(m.similarity * 100) / 100,
    }));

    const contexte = morceaux
      .map((m: any, i: number) => `[${i + 1}] (${m.metadata?.source}) ${m.content}`)
      .join("\n\n");

    // 7. Appel à Gemini : la clé reste ici, côté serveur (NFR-2)
    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:generateContent`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-goog-api-key": Deno.env.get("GEMINI_API_KEY")!,
        },
        body: JSON.stringify({
          systemInstruction: {
            parts: [{
              text:
                "Tu es l'assistant de l'application TaskFlow. Réponds en français, en quelques phrases, " +
                "UNIQUEMENT à partir des extraits fournis. Si les extraits ne permettent pas de répondre, " +
                "dis-le clairement. N'invente rien.",
            }],
          },
          contents: [{
            role: "user",
            parts: [{ text: `Extraits du projet :\n${contexte}\n\nQuestion : ${question}` }],
          }],
          generationConfig: { temperature: 0.2 },
        }),
      },
    );

    if (!res.ok) {
      console.error("Gemini", res.status, await res.text());
      const message = res.status === 429
        ? "Quota gratuit atteint, réessaie dans une minute"
        : "Le service d'IA ne répond pas";
      return reponse({ error: message }, 502);
    }

    const data = await res.json();
    const answer = data.candidates?.[0]?.content?.parts?.map((p: any) => p.text).join("") ?? "";

    return reponse({ answer, sources, no_result: false });
  } catch (e) {
    console.error(e);
    return reponse({ error: "Erreur de l'assistant" }, 500);
  }
});
