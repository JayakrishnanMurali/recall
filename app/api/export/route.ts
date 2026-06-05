import { NextResponse } from "next/server"
import { createSupabaseServiceClient } from "@/lib/supabase/server"

/**
 * GET /api/export — a full JSON snapshot of your progress (attempts, cards,
 * notes, errors, validations, sessions, mocks) so 90 days of work isn't trapped
 * in one database. Catalog tables are excluded — they're reproducible from seed.
 */
export async function GET() {
  const supabase = createSupabaseServiceClient()
  const tables = [
    "attempts",
    "cards",
    "notes",
    "errors",
    "approaches",
    "complexity_checks",
    "sessions",
    "mocks",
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
