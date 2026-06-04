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

/**
 * POST /api/capture/[slug] — the AC sync contract (PRD §09): create/update the
 * FSRS review card from the recall grade and store the recall note. Idempotent
 * upserts keyed on (ref_type, ref_id) and problem_id.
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
  const { data: problemRow } = await supabase
    .from("problems")
    .select("id")
    .eq("lc_slug", slug)
    .maybeSingle()
  if (!problemRow) {
    return NextResponse.json({ error: "NOT_FOUND" }, { status: 404 })
  }

  // Load any existing FSRS state for this problem card.
  const { data: existingCard } = await supabase
    .from("cards")
    .select("fsrs_state")
    .eq("ref_type", "problem")
    .eq("ref_id", problemRow.id)
    .maybeSingle()

  const review = reviewCard(
    existingCard?.fsrs_state ?? null,
    body.grade,
    body.targetRetention ?? 0.9,
  )

  const { error: cardError } = await supabase.from("cards").upsert(
    {
      ref_type: "problem",
      ref_id: problemRow.id,
      fsrs_state: review.card,
      last_grade: body.grade,
      due_at: review.dueAt,
    },
    { onConflict: "ref_type,ref_id" },
  )
  if (cardError) {
    console.error("card upsert failed", cardError)
    return NextResponse.json({ error: "CAPTURE_FAILED" }, { status: 500 })
  }

  // Store the recall note — only when there's content, so a grade-only
  // re-review never wipes an existing note.
  const noteFields = {
    recall_trigger: body.recallTrigger?.trim() || null,
    invariant: body.invariant?.trim() || null,
    time_cx: body.timeCx?.trim() || null,
    space_cx: body.spaceCx?.trim() || null,
  }
  if (Object.values(noteFields).some(Boolean)) {
    await supabase.from("notes").upsert(
      { problem_id: problemRow.id, ...noteFields, updated_at: new Date().toISOString() },
      { onConflict: "problem_id" },
    )
  }

  return NextResponse.json({
    dueAt: review.dueAt,
    intervalDays: review.intervalDays,
  })
}
