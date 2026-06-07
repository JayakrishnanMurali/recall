import { NextResponse } from "next/server"
import { createSupabaseServerClient } from "@/lib/supabase/server"
import { getServerSettings } from "@/lib/settings/server"
import { scheduleProblemCard } from "@/lib/exercise/problem-card"

/**
 * POST /api/retry/[slug] — after you gave up on an exercise (revealed the solution
 * without an accepted submit), schedule THIS problem "Again" (hybrid SR) so a
 * "learned, not solved" problem resurfaces to re-solve instead of disappearing.
 * `[slug]` is the exercise slug. Best-effort.
 */
export async function POST(
  _request: Request,
  { params }: { params: Promise<{ slug: string }> },
) {
  const { slug } = await params
  const supabase = await createSupabaseServerClient()
  const { targetRetention } = await getServerSettings(supabase)
  const { data: exercise } = await supabase
    .from("exercises")
    .select("id")
    .or(`slug.eq.${slug},ref_lc_slug.eq.${slug}`)
    .maybeSingle()
  if (!exercise) return NextResponse.json({ error: "NOT_FOUND" }, { status: 404 })

  const review = await scheduleProblemCard(
    supabase,
    exercise.id as string,
    "Again",
    targetRetention,
  )
  return NextResponse.json({ dueAt: review.dueAt, intervalDays: review.intervalDays })
}
