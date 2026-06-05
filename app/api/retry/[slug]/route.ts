import { NextResponse } from "next/server"
import { createSupabaseServiceClient } from "@/lib/supabase/server"
import { ensureProblem } from "@/lib/leetcode/ensure-problem"
import { reviewCard } from "@/lib/fsrs/scheduler"

/**
 * POST /api/retry/[slug] — schedule a problem to resurface soon after you gave up
 * (revealed the solution without an accepted submit). Applies an FSRS "Again" so
 * a "learned, not solved" problem doesn't fall out of the review loop. Best-effort.
 */
export async function POST(
  request: Request,
  { params }: { params: Promise<{ slug: string }> },
) {
  const { slug } = await params
  let targetRetention = 0.9
  try {
    const body = await request.json()
    if (typeof body?.targetRetention === "number") targetRetention = body.targetRetention
  } catch {
    // no body is fine
  }

  let problem
  try {
    problem = await ensureProblem(slug)
  } catch {
    return NextResponse.json({ error: "LOOKUP_FAILED" }, { status: 502 })
  }
  if (!problem) return NextResponse.json({ error: "NOT_FOUND" }, { status: 404 })

  const supabase = createSupabaseServiceClient()
  const { data: existingCard } = await supabase
    .from("cards")
    .select("fsrs_state")
    .eq("ref_type", "problem")
    .eq("ref_id", problem.id)
    .maybeSingle()

  const review = reviewCard(existingCard?.fsrs_state ?? null, "Again", targetRetention)
  await supabase.from("cards").upsert(
    {
      ref_type: "problem",
      ref_id: problem.id,
      fsrs_state: review.card,
      last_grade: "Again",
      due_at: review.dueAt,
    },
    { onConflict: "ref_type,ref_id" },
  )

  return NextResponse.json({ dueAt: review.dueAt, intervalDays: review.intervalDays })
}
