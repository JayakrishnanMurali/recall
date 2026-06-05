import { NextResponse } from "next/server"
import { createSupabaseServiceClient } from "@/lib/supabase/server"

interface ErrorRow {
  id: string
  class: string
  tag: string | null
  detail: string | null
  created_at: string
  problems: { lc_slug: string; title: string; patterns: { name: string } | null } | null
}

/** GET /api/errors — the error log for the Errors tab on Stats. */
export async function GET() {
  const supabase = createSupabaseServiceClient()
  const { data } = await supabase
    .from("errors")
    .select("id, class, tag, detail, created_at, problems(lc_slug, title, patterns(name))")
    .order("created_at", { ascending: false })
    .limit(200)

  const errors = ((data ?? []) as unknown as ErrorRow[]).map((row) => ({
    id: row.id,
    class: row.class,
    tag: row.tag,
    detail: row.detail,
    createdAt: row.created_at,
    problemSlug: row.problems?.lc_slug ?? null,
    problemTitle: row.problems?.title ?? null,
    patternName: row.problems?.patterns?.name ?? null,
  }))

  return NextResponse.json({ errors })
}
