import { NextResponse } from "next/server"
import { createSupabaseServerClient } from "@/lib/supabase/server"

/**
 * GET /api/notes/[slug] — your last accepted solution for an exercise, so a
 * problem coming back for review can be checked against your own past code.
 * `[slug]` is the exercise slug. v3 retired the standalone `notes` table; recall
 * triggers/invariants now live as knowledge units, so `note` is always null here.
 */
export async function GET(
  _request: Request,
  { params }: { params: Promise<{ slug: string }> },
) {
  const { slug } = await params
  const supabase = await createSupabaseServerClient()

  const { data: exercise } = await supabase
    .from("exercises")
    .select("id")
    .or(`slug.eq.${slug},ref_lc_slug.eq.${slug}`)
    .maybeSingle()
  if (!exercise) {
    return NextResponse.json({ note: null, lastSolution: null })
  }

  const { data: lastAccepted } = await supabase
    .from("attempts")
    .select("payload, created_at")
    .eq("exercise_id", exercise.id)
    .eq("verdict", "Accepted")
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle()

  const payload = lastAccepted?.payload as { code?: string } | null
  return NextResponse.json({ note: null, lastSolution: payload?.code ?? null })
}
