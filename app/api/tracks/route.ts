import { NextResponse } from "next/server"
import { createSupabaseServerClient } from "@/lib/supabase/server"

/**
 * GET /api/tracks — the 11 tracks (PRD v3 §05) with their competency counts, for
 * the Tracks board. Track readiness itself comes from `/api/readiness`
 * (useReadiness.perTrack) so the board doesn't recompute it here; this route is
 * just the catalog spine (track metadata + how many competencies each holds).
 */
export async function GET() {
  const supabase = await createSupabaseServerClient()

  const [{ data: tracks }, { data: competencies }] = await Promise.all([
    supabase
      .from("tracks")
      .select("id, slug, name, kind, blurb, position")
      .order("position"),
    supabase.from("competencies").select("id, track_id"),
  ])

  const competencyCountByTrack = (competencies ?? []).reduce<Record<string, number>>(
    (acc, row) => {
      acc[row.track_id] = (acc[row.track_id] ?? 0) + 1
      return acc
    },
    {},
  )

  return NextResponse.json({
    tracks: (tracks ?? []).map((track) => ({
      slug: track.slug,
      name: track.name,
      kind: track.kind,
      blurb: track.blurb,
      position: track.position,
      competencyCount: competencyCountByTrack[track.id] ?? 0,
    })),
  })
}
