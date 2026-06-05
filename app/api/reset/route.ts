import { NextResponse } from "next/server"
import { createSupabaseServiceClient } from "@/lib/supabase/server"

const ZERO_UUID = "00000000-0000-0000-0000-000000000000"

/**
 * POST /api/reset — full clean slate. Wipes all progress (attempts, FSRS cards,
 * notes, errors, approaches, complexity checks, sessions). Stats, heatmap, and
 * streak are computed from this data, so they reset too. The catalog (patterns,
 * problems, sheets, flashcards) and the LeetCode connection are kept.
 */
export async function POST() {
  const supabase = createSupabaseServiceClient()

  // Child references first, then attempts last (FK-safe).
  const tables = [
    { name: "approaches", key: "id" },
    { name: "complexity_checks", key: "id" },
    { name: "errors", key: "id" },
    { name: "cards", key: "id" },
    { name: "notes", key: "problem_id" },
    { name: "sessions", key: "id" },
    { name: "attempts", key: "id" },
  ] as const

  for (const table of tables) {
    const { error } = await supabase.from(table.name).delete().neq(table.key, ZERO_UUID)
    if (error) {
      console.error(`reset: failed clearing ${table.name}`, error)
      return NextResponse.json({ error: "RESET_FAILED", table: table.name }, { status: 500 })
    }
  }

  // A clean slate still has flashcards due for review — recreate their cards.
  const { data: flashcards } = await supabase.from("flashcards").select("id")
  if (flashcards?.length) {
    await supabase.from("cards").insert(
      flashcards.map((f) => ({
        ref_type: "flashcard" as const,
        ref_id: f.id,
        due_at: new Date().toISOString(),
        fsrs_state: {},
      })),
    )
  }

  return NextResponse.json({ ok: true })
}
