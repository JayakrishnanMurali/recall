import { NextResponse } from "next/server"
import { createSupabaseServiceClient } from "@/lib/supabase/server"
import { reviewCard } from "@/lib/fsrs/scheduler"
import { ensureRecallCardForExercise } from "@/lib/exercise/recall-card"

/**
 * POST /api/retry/[slug] — schedule a competency to resurface soon after you gave
 * up on an exercise (revealed the solution without an accepted submit). Applies an
 * FSRS "Again" to the competency's recall card so "learned, not solved" doesn't
 * fall out of the loop. `[slug]` is the exercise slug. Best-effort.
 */
export async function POST(
  request: Request,
  { params }: { params: Promise<{ slug: string }> },
) {
  const { slug } = await params
  let targetRetention = 0.9
  try {
    const body = await request.json()
    if (typeof body?.targetRetention === "number") targetRetention = body.targetRetention
  } catch {
    // no body is fine
  }

  const supabase = createSupabaseServiceClient()
  const { data: exercise } = await supabase
    .from("exercises")
    .select("competency_id")
    .or(`slug.eq.${slug},ref_lc_slug.eq.${slug}`)
    .maybeSingle()
  if (!exercise) return NextResponse.json({ error: "NOT_FOUND" }, { status: 404 })

  const unitId = await ensureRecallCardForExercise(
    supabase,
    exercise.competency_id as string,
  )
  if (!unitId) return NextResponse.json({ error: "NO_UNIT" }, { status: 404 })

  const { data: existingCard } = await supabase
    .from("cards")
    .select("fsrs_state")
    .eq("unit_id", unitId)
    .maybeSingle()
  const review = reviewCard(existingCard?.fsrs_state ?? null, "Again", targetRetention)
  await supabase.from("cards").upsert(
    { unit_id: unitId, fsrs_state: review.card, last_grade: "Again", due_at: review.dueAt },
    { onConflict: "unit_id" },
  )

  return NextResponse.json({ dueAt: review.dueAt, intervalDays: review.intervalDays })
}
