import { NextResponse } from "next/server"
import { createSupabaseServerClient } from "@/lib/supabase/server"
import { getServerSettings } from "@/lib/settings/server"
import { reviewCard, type RecallGradeLabel } from "@/lib/fsrs/scheduler"

const VALID_GRADES: RecallGradeLabel[] = ["Again", "Hard", "Good", "Easy"]

/**
 * POST /api/review/grade — grade a flashcard review and reschedule its FSRS
 * card (PRD §06). Body: { cardId, grade }. Target retention is read from the
 * stored settings, not the request.
 */
export async function POST(request: Request) {
  let body: { cardId?: string; grade?: RecallGradeLabel }
  try {
    body = await request.json()
  } catch {
    return NextResponse.json({ error: "BAD_REQUEST" }, { status: 400 })
  }
  if (!body.cardId || !body.grade || !VALID_GRADES.includes(body.grade)) {
    return NextResponse.json({ error: "BAD_REQUEST" }, { status: 400 })
  }

  const supabase = await createSupabaseServerClient()
  const { data: card } = await supabase
    .from("cards")
    .select("fsrs_state")
    .eq("id", body.cardId)
    .maybeSingle()
  if (!card) return NextResponse.json({ error: "NOT_FOUND" }, { status: 404 })

  const { targetRetention } = await getServerSettings(supabase)
  const review = reviewCard(card.fsrs_state, body.grade, targetRetention)
  const { error } = await supabase
    .from("cards")
    .update({
      fsrs_state: review.card,
      last_grade: body.grade,
      due_at: review.dueAt,
    })
    .eq("id", body.cardId)
  if (error) {
    console.error("review grade failed", error)
    return NextResponse.json({ error: "UPDATE_FAILED" }, { status: 500 })
  }

  return NextResponse.json({ intervalDays: review.intervalDays })
}
