import { NextResponse } from "next/server"
import { createSupabaseServerClient } from "@/lib/supabase/server"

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
  const supabase = await createSupabaseServerClient()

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

  // ── FSRS cards: delete them all (per-user). The composer recreates knowledge
  //    cards lazily on the next session, so a clean delete == a fresh schedule. ─
  const { error: cardError } = await supabase.from("cards").delete().neq("id", ZERO_UUID)
  if (cardError) {
    console.error("reset: failed deleting cards", cardError)
    return NextResponse.json({ error: "RESET_FAILED", table: "cards" }, { status: 500 })
  }

  // ── Settings → defaults: drop the user's settings row. (Targets live in
  //    settings, so this also clears them — no global companies flag to reset.) ─
  const { error: settingsError } = await supabase
    .from("settings")
    .delete()
    .neq("user_id", ZERO_UUID)
  if (settingsError) {
    console.error("reset: failed clearing settings", settingsError)
    return NextResponse.json({ error: "RESET_FAILED", table: "settings" }, { status: 500 })
  }

  return NextResponse.json({ ok: true })
}
