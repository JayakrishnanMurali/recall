import "server-only"
import { reviewCard, type RecallGradeLabel } from "@/lib/fsrs/scheduler"
import type { createSupabaseServerClient } from "@/lib/supabase/server"

type SupabaseClient = Awaited<ReturnType<typeof createSupabaseServerClient>>

/**
 * Hybrid spaced repetition for exercises (PRD v3 §09, owner decision): an
 * exercise (esp. a DSA problem) you solve/fail/peek gets its OWN FSRS card
 * (`cards.exercise_id`) so the *same problem resurfaces to re-solve from memory*
 * when due — alongside the competency's knowledge cards and the mastery rollup.
 * Solve grades it on the recalled grade; fail/peek grade it "Again" so it comes
 * back soon. Returns the scheduling result.
 */
export async function scheduleProblemCard(
  supabase: SupabaseClient,
  exerciseId: string,
  grade: RecallGradeLabel,
  targetRetention = 0.9,
) {
  const { data: existing } = await supabase
    .from("cards")
    .select("fsrs_state")
    .eq("exercise_id", exerciseId)
    .maybeSingle()
  const review = reviewCard(existing?.fsrs_state ?? null, grade, targetRetention)
  const { error } = await supabase.from("cards").upsert(
    {
      exercise_id: exerciseId,
      fsrs_state: review.card,
      last_grade: grade,
      due_at: review.dueAt,
    },
    { onConflict: "exercise_id" },
  )
  if (error) throw error
  return review
}
