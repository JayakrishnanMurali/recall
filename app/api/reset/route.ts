import { NextResponse } from "next/server"
import { createSupabaseServiceClient } from "@/lib/supabase/server"

const ZERO_UUID = "00000000-0000-0000-0000-000000000000"

/**
 * POST /api/reset — full clean slate (PRD v3). Wipes all progress: attempts
 * (cascades approaches/complexity_checks/design_grades), errors, mocks, sessions,
 * and readiness snapshots, then resets every FSRS card to due-now/empty. The
 * competency graph (tracks, competencies, lessons, knowledge units, exercises,
 * stories, companies) and the LeetCode connection are kept.
 */
export async function POST() {
  const supabase = createSupabaseServiceClient()

  // Explicit deletes first (rows with a null attempt_id won't cascade), then
  // attempts (cascades the rest), then standalone evidence tables.
  const tables = [
    { name: "approaches", key: "id" },
    { name: "complexity_checks", key: "id" },
    { name: "design_grades", key: "id" },
    { name: "errors", key: "id" },
    { name: "attempts", key: "id" },
    { name: "mocks", key: "id" },
    { name: "sessions", key: "id" },
    { name: "readiness_snapshots", key: "id" },
  ] as const

  for (const table of tables) {
    const { error } = await supabase.from(table.name).delete().neq(table.key, ZERO_UUID)
    if (error) {
      console.error(`reset: failed clearing ${table.name}`, error)
      return NextResponse.json({ error: "RESET_FAILED", table: table.name }, { status: 500 })
    }
  }

  // Problem re-solve cards are progress → delete them (they're recreated as you
  // solve again). Knowledge cards become NEW (unscheduled) so the review queue
  // starts empty and is re-introduced gradually — not all due at once.
  const { error: problemCardError } = await supabase
    .from("cards")
    .delete()
    .not("exercise_id", "is", null)
  if (problemCardError) {
    console.error("reset: failed deleting problem cards", problemCardError)
    return NextResponse.json({ error: "RESET_FAILED", table: "cards" }, { status: 500 })
  }
  const { error: cardError } = await supabase
    .from("cards")
    .update({ fsrs_state: {}, last_grade: null, due_at: null })
    .not("unit_id", "is", null)
  if (cardError) {
    console.error("reset: failed resetting cards", cardError)
    return NextResponse.json({ error: "RESET_FAILED", table: "cards" }, { status: 500 })
  }

  return NextResponse.json({ ok: true })
}
