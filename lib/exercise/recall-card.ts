import "server-only"
import type { createSupabaseServiceClient } from "@/lib/supabase/server"

type SupabaseClient = ReturnType<typeof createSupabaseServiceClient>

/**
 * Returns the knowledge_unit that owns a competency's recall card (its FSRS
 * card refs `unit_id`, the single v3 ref). Prefers an existing `trigger` unit,
 * falls back to any unit, and creates a trigger unit if the competency has none
 * — so failed/peeked DSA attempts can always schedule an "Again" review.
 */
export async function ensureRecallCardForExercise(
  supabase: SupabaseClient,
  competencyId: string,
): Promise<string | null> {
  const { data: units } = await supabase
    .from("knowledge_units")
    .select("id, type")
    .eq("competency_id", competencyId)
  const existing =
    (units ?? []).find((u) => u.type === "trigger") ?? (units ?? [])[0]
  if (existing) return existing.id as string

  const { data: competency } = await supabase
    .from("competencies")
    .select("name")
    .eq("id", competencyId)
    .maybeSingle()
  const { data: created } = await supabase
    .from("knowledge_units")
    .insert({
      competency_id: competencyId,
      type: "trigger",
      front: `When do you reach for ${competency?.name ?? "this competency"}?`,
      back: competency?.name ?? "",
    })
    .select("id")
    .maybeSingle()
  return (created?.id as string) ?? null
}
