import { NextResponse } from "next/server"
import { createSupabaseServerClient } from "@/lib/supabase/server"
import { getServerSettings } from "@/lib/settings/server"
import { scheduleProblemCard } from "@/lib/exercise/problem-card"
import type { RecallGradeLabel } from "@/lib/fsrs/scheduler"

const VALID_GRADES: RecallGradeLabel[] = ["Again", "Hard", "Good", "Easy"]

interface CaptureBody {
  grade?: RecallGradeLabel
  recallTrigger?: string
  invariant?: string
  timeCx?: string
  spaceCx?: string
}

/**
 * POST /api/capture/[slug] — the capture/grade step (PRD v3 §03/§09). From the
 * confirmed recall grade we schedule the exercise's PROBLEM card (hybrid spaced
 * repetition — the same problem resurfaces to re-solve from memory when due, see
 * lib/exercise/problem-card.ts). Evidence for the competency mastery rollup comes
 * from the submit (DSA) / validate (design·story·explain) attempt, so capture
 * doesn't double-insert one; it just attaches the recall note to that attempt.
 *
 * Dynamic route params are async Promises in this Next.js — await them.
 */
export async function POST(
  request: Request,
  { params }: { params: Promise<{ slug: string }> },
) {
  const { slug } = await params
  let body: CaptureBody
  try {
    body = await request.json()
  } catch {
    return NextResponse.json({ error: "BAD_REQUEST" }, { status: 400 })
  }
  if (!body.grade || !VALID_GRADES.includes(body.grade)) {
    return NextResponse.json({ error: "INVALID_GRADE" }, { status: 400 })
  }

  const supabase = await createSupabaseServerClient()
  const { targetRetention } = await getServerSettings(supabase)

  const { data: exercise } = await supabase
    .from("exercises")
    .select("id")
    .or(`slug.eq.${slug},ref_lc_slug.eq.${slug}`)
    .maybeSingle()
  if (!exercise) {
    return NextResponse.json({ error: "EXERCISE_NOT_FOUND" }, { status: 404 })
  }

  const review = await scheduleProblemCard(
    supabase,
    exercise.id as string,
    body.grade,
    targetRetention,
  )

  // Best-effort: attach the recall note to the most recent attempt for retrieval
  // on the next re-solve. (No new attempt — evidence is recorded at submit/validate.)
  const note = {
    recallTrigger: body.recallTrigger ?? null,
    invariant: body.invariant ?? null,
    timeCx: body.timeCx ?? null,
    spaceCx: body.spaceCx ?? null,
  }
  if (Object.values(note).some(Boolean)) {
    const { data: lastAttempt } = await supabase
      .from("attempts")
      .select("id, payload")
      .eq("exercise_id", exercise.id)
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle()
    if (lastAttempt) {
      await supabase
        .from("attempts")
        .update({ payload: { ...(lastAttempt.payload as object), note } })
        .eq("id", lastAttempt.id)
    }
  }

  return NextResponse.json({ dueAt: review.dueAt, intervalDays: review.intervalDays })
}
