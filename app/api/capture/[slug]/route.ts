import { NextResponse } from "next/server"
import { createSupabaseServiceClient } from "@/lib/supabase/server"
import { reviewCard, type RecallGradeLabel } from "@/lib/fsrs/scheduler"

const VALID_GRADES: RecallGradeLabel[] = ["Again", "Hard", "Good", "Easy"]

interface CaptureBody {
  grade?: RecallGradeLabel
  targetRetention?: number
  recallTrigger?: string
  invariant?: string
  timeCx?: string
  spaceCx?: string
}

type ServiceClient = ReturnType<typeof createSupabaseServiceClient>

/**
 * POST /api/capture/[slug] — the capture/grade step (PRD v3 §03/§09): from the
 * confirmed recall grade, create/upsert the exercise's FSRS review card and
 * record the recall note.
 *
 * v3 collapses v2's polymorphic (ref_type, ref_id) into a single ref:
 * `cards.unit_id` → `knowledge_units`. So we resolve the exercise → competency,
 * find-or-create a `type='trigger'` knowledge unit that represents this
 * exercise's recall card, and upsert the FSRS card on its `unit_id`. The note
 * (trigger / invariant / complexity) is stored on the unit's front/back so it
 * resurfaces in the unified review queue.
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

  const supabase = createSupabaseServiceClient()

  const { data: exercise } = await supabase
    .from("exercises")
    .select("id, competency_id, title")
    .eq("slug", slug)
    .maybeSingle()
  if (!exercise) {
    return NextResponse.json({ error: "EXERCISE_NOT_FOUND" }, { status: 404 })
  }

  const unitId = await ensureRecallUnit(supabase, {
    competencyId: exercise.competency_id,
    exerciseTitle: exercise.title,
    recallTrigger: body.recallTrigger,
    invariant: body.invariant,
    timeCx: body.timeCx,
    spaceCx: body.spaceCx,
  })
  if (!unitId) {
    return NextResponse.json({ error: "CAPTURE_FAILED" }, { status: 500 })
  }

  // Load any existing FSRS state for this unit's card.
  const { data: existingCard } = await supabase
    .from("cards")
    .select("fsrs_state")
    .eq("unit_id", unitId)
    .maybeSingle()

  const review = reviewCard(
    existingCard?.fsrs_state ?? null,
    body.grade,
    body.targetRetention ?? 0.9,
  )

  const { error: cardError } = await supabase.from("cards").upsert(
    {
      unit_id: unitId,
      fsrs_state: review.card,
      last_grade: body.grade,
      due_at: review.dueAt,
    },
    { onConflict: "unit_id" },
  )
  if (cardError) {
    console.error("card upsert failed", cardError)
    return NextResponse.json({ error: "CAPTURE_FAILED" }, { status: 500 })
  }

  // Record the capture as an attempt so it counts as evidence for the
  // competency's mastery rollup.
  await supabase.from("attempts").insert({
    exercise_id: exercise.id,
    payload: {
      recallTrigger: body.recallTrigger ?? null,
      invariant: body.invariant ?? null,
      timeCx: body.timeCx ?? null,
      spaceCx: body.spaceCx ?? null,
    },
    verdict: "Accepted",
  })

  return NextResponse.json({
    dueAt: review.dueAt,
    intervalDays: review.intervalDays,
  })
}

/**
 * Find-or-create the `type='trigger'` knowledge unit that owns this exercise's
 * recall card. Idempotent on (competency_id, front=exercise title): re-capturing
 * the same exercise reuses (and refreshes the back of) the same unit/card rather
 * than spawning duplicates. Returns the unit id, or null on failure.
 */
async function ensureRecallUnit(
  supabase: ServiceClient,
  input: {
    competencyId: string
    exerciseTitle: string
    recallTrigger?: string
    invariant?: string
    timeCx?: string
    spaceCx?: string
  },
): Promise<string | null> {
  const front = input.recallTrigger?.trim() || input.exerciseTitle
  const backParts = [
    input.invariant?.trim() ? `Invariant: ${input.invariant.trim()}` : null,
    input.timeCx?.trim() ? `Time: ${input.timeCx.trim()}` : null,
    input.spaceCx?.trim() ? `Space: ${input.spaceCx.trim()}` : null,
  ].filter(Boolean)
  const back = backParts.join(" · ")

  const { data: existing } = await supabase
    .from("knowledge_units")
    .select("id")
    .eq("competency_id", input.competencyId)
    .eq("type", "trigger")
    .eq("front", front)
    .maybeSingle()

  if (existing) {
    // Refresh the back only when there's new note content.
    if (back) {
      await supabase.from("knowledge_units").update({ back }).eq("id", existing.id)
    }
    return existing.id
  }

  const { data: created, error } = await supabase
    .from("knowledge_units")
    .insert({
      competency_id: input.competencyId,
      type: "trigger",
      front,
      back,
    })
    .select("id")
    .single()
  if (error) {
    console.error("knowledge_unit insert failed", error)
    return null
  }
  return created?.id ?? null
}
