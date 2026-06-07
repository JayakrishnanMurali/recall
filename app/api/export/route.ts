import { NextResponse } from "next/server"
import { createSupabaseServerClient } from "@/lib/supabase/server"

/**
 * GET /api/export — a full JSON snapshot of your progress (attempts, cards,
 * grades, stories, errors, sessions, mocks, readiness history) so months of work
 * aren't trapped in one database. The competency catalog is excluded — it's
 * reproducible from seed.
 */
export async function GET() {
  const supabase = await createSupabaseServerClient()
  const tables = [
    "attempts",
    "cards",
    "errors",
    "approaches",
    "complexity_checks",
    "design_grades",
    "stories",
    "sessions",
    "mocks",
    "readiness_snapshots",
  ] as const

  const data: Record<string, unknown[]> = {}
  for (const table of tables) {
    const { data: rows } = await supabase.from(table).select("*")
    data[table] = rows ?? []
  }

  const body = JSON.stringify({ exportedAt: new Date().toISOString(), data }, null, 2)
  return new NextResponse(body, {
    headers: {
      "Content-Type": "application/json",
      "Content-Disposition": `attachment; filename="recall-export.json"`,
    },
  })
}
