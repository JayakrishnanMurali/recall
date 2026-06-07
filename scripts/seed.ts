/**
 * Seeds Supabase from the v3 competency tree (PRD v3 §05/§12). Idempotent —
 * upserts on natural keys; never deletes knowledge_units (preserves FSRS cards).
 * Walks: tracks → modules → competencies → lessons → knowledge_units → cards →
 * exercises → stories, then companies. Run with:
 *   node_modules/.bin/tsx scripts/seed.ts
 */
import ws from "ws"
import { createClient } from "@supabase/supabase-js"
import { seedTracks, seedCompanies } from "../lib/seed"

process.loadEnvFile(".env.local")
// Node has no global WebSocket, which supabase-js's realtime client needs.
;(globalThis as { WebSocket?: unknown }).WebSocket ??= ws

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!,
  { auth: { persistSession: false } },
)

function must<T>(label: string, error: unknown, data?: T): T {
  if (error) {
    console.error(`${label} failed:`, error)
    throw error
  }
  return data as T
}

async function main() {
  // ── Tracks ────────────────────────────────────────────────────────────────
  const { error: trackErr } = await supabase.from("tracks").upsert(
    seedTracks.map((t, i) => ({
      slug: t.slug,
      name: t.name,
      kind: t.kind,
      blurb: t.blurb,
      position: i,
    })),
    { onConflict: "slug" },
  )
  must("tracks", trackErr)
  const { data: trackRows } = await supabase.from("tracks").select("id, slug")
  const trackId = new Map((trackRows ?? []).map((r) => [r.slug, r.id as string]))
  console.log(`tracks: ${trackRows?.length}`)

  // ── Modules ───────────────────────────────────────────────────────────────
  const moduleRows = seedTracks.flatMap((t) =>
    t.modules.map((m, i) => ({
      track_id: trackId.get(t.slug)!,
      slug: m.slug,
      name: m.name,
      phase: m.phase,
      position: i,
    })),
  )
  must("modules", (await supabase.from("modules").upsert(moduleRows, { onConflict: "track_id,slug" })).error)
  const { data: moduleDb } = await supabase.from("modules").select("id, track_id, slug")
  // module id keyed by "trackSlug::moduleSlug"
  const moduleId = new Map<string, string>()
  for (const m of moduleDb ?? []) {
    const tSlug = [...trackId.entries()].find(([, id]) => id === m.track_id)?.[0]
    if (tSlug) moduleId.set(`${tSlug}::${m.slug}`, m.id as string)
  }
  console.log(`modules: ${moduleDb?.length}`)

  // ── Competencies ────────────────────────────────────────────────────────────
  const compRows = seedTracks.flatMap((t) =>
    t.competencies.map((c, i) => ({
      track_id: trackId.get(t.slug)!,
      module_id: c.moduleSlug ? (moduleId.get(`${t.slug}::${c.moduleSlug}`) ?? null) : null,
      slug: c.slug,
      name: c.name,
      description: c.description ?? "",
      min_evidence: c.minEvidence ?? 3,
      weight: c.weight ?? 1,
      position: i,
    })),
  )
  must("competencies", (await supabase.from("competencies").upsert(compRows, { onConflict: "slug" })).error)
  const { data: compDb } = await supabase.from("competencies").select("id, slug")
  const compId = new Map((compDb ?? []).map((r) => [r.slug, r.id as string]))
  console.log(`competencies: ${compDb?.length}`)

  // ── Lessons ───────────────────────────────────────────────────────────────
  const lessonRows = seedTracks.flatMap((t) =>
    t.competencies
      .filter((c) => c.lesson)
      .map((c) => ({
        competency_id: compId.get(c.slug)!,
        body_md: c.lesson!.bodyMarkdown,
        template_code: c.lesson!.templateCode ?? "",
        pitfalls_md: c.lesson!.pitfallsMarkdown ?? "",
        resources: c.lesson!.resources ?? [],
      })),
  )
  must("lessons", (await supabase.from("lessons").upsert(lessonRows, { onConflict: "competency_id" })).error)
  console.log(`lessons: ${lessonRows.length}`)

  // ── Knowledge units (upsert; never delete → preserves cards) ────────────────
  const unitRows = seedTracks.flatMap((t) =>
    t.competencies.flatMap((c) =>
      (c.units ?? []).map((u) => ({
        competency_id: compId.get(c.slug)!,
        type: u.type,
        front: u.front,
        back: u.back,
      })),
    ),
  )
  must(
    "knowledge_units",
    (await supabase.from("knowledge_units").upsert(unitRows, { onConflict: "competency_id,type,front" })).error,
  )
  const { data: unitDb } = await supabase.from("knowledge_units").select("id")
  console.log(`knowledge_units: ${unitDb?.length}`)

  // Cards are NO LONGER seeded: with per-user RLS, FSRS state is per user. The
  // session composer creates each user's cards lazily from knowledge_units the
  // first time it introduces a unit into their schedule (lib/session/compose.ts).

  // ── Exercises ───────────────────────────────────────────────────────────────
  const exerciseRows = seedTracks.flatMap((t) =>
    t.competencies.flatMap((c) =>
      (c.exercises ?? []).map((e) => ({
        competency_id: compId.get(c.slug)!,
        kind: e.kind,
        slug: e.slug,
        title: e.title,
        difficulty: e.difficulty ?? null,
        prompt_md: e.promptMarkdown ?? "",
        constraints_md: e.constraintsMarkdown ?? "",
        ref_lc_slug: e.refLcSlug ?? null,
        topic_tags: e.topicTags ?? [],
        est_minutes: e.estimateMinutes ?? 25,
      })),
    ),
  )
  must("exercises", (await supabase.from("exercises").upsert(exerciseRows, { onConflict: "slug" })).error)
  console.log(`exercises: ${exerciseRows.length}`)

  // Stories are NO LONGER seeded: with per-user RLS, a story (the user's authored
  // STAR answer) belongs to a user, and the service-role seed has no auth.uid().
  // Behavioral story scaffolds are authored per-user via the Behavioral track.

  // ── Companies ───────────────────────────────────────────────────────────────
  must(
    "companies",
    (
      await supabase.from("companies").upsert(
        seedCompanies.map((co) => ({
          slug: co.slug,
          name: co.name,
          loop: co.loop,
          weights: co.weights,
          hard_gates: co.hardGates,
          is_target: co.isTarget,
        })),
        { onConflict: "slug" },
      )
    ).error,
  )
  console.log(`companies: ${seedCompanies.length}`)

  console.log("✓ seed complete")
}

main().catch((error) => {
  console.error("seed failed:", error)
  process.exit(1)
})
