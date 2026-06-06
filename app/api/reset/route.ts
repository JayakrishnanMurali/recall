import { NextResponse } from "next/server"
import { createSupabaseServiceClient } from "@/lib/supabase/server"

const ZERO_UUID = "00000000-0000-0000-0000-000000000000"

/**
 * POST /api/reset — a complete clean slate (PRD v3 danger zone). Wipes everything
 * that isn't the authored competency catalog or the LeetCode connection:
 *   • progress/evidence — attempts (cascades approaches/complexity_checks/
 *     design_grades), errors, mocks, sessions, readiness snapshots
 *   • the FSRS schedule — problem cards deleted, knowledge cards reset to NEW
 *   • the plan — plan + plan_phases
 *   • settings — the singleton settings row, and companies.is_target flags
 * The competency graph (tracks/competencies/lessons/knowledge units/exercises/
 * stories/companies) and the encrypted LeetCode session are kept.
 */
export async function POST() {
  const supabase = createSupabaseServiceClient()

  // ── Progress / evidence (explicit deletes; rows with null attempt_id won't
  //    cascade), then attempts, then standalone tables, then the plan. ────────
  const tables = [
    { name: "approaches", key: "id" },
    { name: "complexity_checks", key: "id" },
    { name: "design_grades", key: "id" },
    { name: "errors", key: "id" },
    { name: "attempts", key: "id" },
    { name: "mocks", key: "id" },
    { name: "sessions", key: "id" },
    { name: "readiness_snapshots", key: "id" },
    { name: "plan", key: "id" }, // cascades plan_phases
  ] as const

  for (const table of tables) {
    const { error } = await supabase.from(table.name).delete().neq(table.key, ZERO_UUID)
    if (error) {
      console.error(`reset: failed clearing ${table.name}`, error)
      return NextResponse.json({ error: "RESET_FAILED", table: table.name }, { status: 500 })
    }
  }

  // ── FSRS cards: drop problem re-solve cards; reset knowledge cards to NEW ───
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

  // ── Settings → defaults: drop the singleton row + clear target flags ───────
  const { error: settingsError } = await supabase.from("settings").delete().eq("id", true)
  if (settingsError) {
    console.error("reset: failed clearing settings", settingsError)
    return NextResponse.json({ error: "RESET_FAILED", table: "settings" }, { status: 500 })
  }
  const { error: targetError } = await supabase
    .from("companies")
    .update({ is_target: false, execution: false })
    .neq("slug", "__none__")
  if (targetError) {
    console.error("reset: failed clearing company targets", targetError)
    return NextResponse.json({ error: "RESET_FAILED", table: "companies" }, { status: 500 })
  }

  return NextResponse.json({ ok: true })
}
