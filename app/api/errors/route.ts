import { NextResponse } from "next/server"
import { createSupabaseServerClient } from "@/lib/supabase/server"

interface ErrorRow {
  id: string
  class: string
  tag: string | null
  detail: string | null
  created_at: string
  exercises: { slug: string; title: string; competencies: { name: string } | null } | null
  tracks: { name: string } | null
}

/** GET /api/errors — the cross-track error log (PRD v3 §12). */
export async function GET() {
  const supabase = await createSupabaseServerClient()
  const { data } = await supabase
    .from("errors")
    .select(
      "id, class, tag, detail, created_at, exercises(slug, title, competencies(name)), tracks(name)",
    )
    .order("created_at", { ascending: false })
    .limit(200)

  const errors = ((data ?? []) as unknown as ErrorRow[]).map((row) => ({
    id: row.id,
    class: row.class,
    tag: row.tag,
    detail: row.detail,
    createdAt: row.created_at,
    exerciseSlug: row.exercises?.slug ?? null,
    exerciseTitle: row.exercises?.title ?? null,
    competencyName: row.exercises?.competencies?.name ?? null,
    trackName: row.tracks?.name ?? null,
  }))

  return NextResponse.json({ errors })
}
