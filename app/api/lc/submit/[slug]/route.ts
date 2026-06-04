import { NextResponse } from "next/server"
import { getLeetCodeClient, SessionExpiredError } from "@/lib/leetcode/client"
import { submitAndAwait } from "@/lib/leetcode/submit"
import { createSupabaseServiceClient } from "@/lib/supabase/server"

/**
 * POST /api/lc/submit/[slug] — submit JS to LeetCode, poll the authoritative
 * verdict, and capture the attempt (PRD §09 sync contract; struggle/FSRS
 * integration lands in later steps). Returns 401 SESSION_EXPIRED for re-auth.
 */
export async function POST(
  request: Request,
  { params }: { params: Promise<{ slug: string }> },
) {
  const { slug } = await params
  let body: {
    code?: string
    durationSeconds?: number
    unaided?: boolean
    hintLevel?: "nudge" | "hint" | "solution" | null
  }
  try {
    body = await request.json()
  } catch {
    return NextResponse.json({ error: "BAD_REQUEST" }, { status: 400 })
  }
  const code = body.code
  const durationSeconds = Math.max(0, Math.round(body.durationSeconds ?? 0))
  const unaided = body.unaided !== false
  const hintLevel = body.hintLevel ?? null
  const hintCounts: Record<string, number> = { nudge: 1, hint: 2, solution: 3 }
  const hintsUsed = hintLevel ? hintCounts[hintLevel] ?? 0 : 0
  if (!code?.trim()) {
    return NextResponse.json({ error: "EMPTY_CODE" }, { status: 400 })
  }

  try {
    // The submit payload needs LeetCode's INTERNAL questionId, not the frontend id.
    const { client } = await getLeetCodeClient()
    const problem = await client.problem(slug)
    if (!problem?.questionId) {
      return NextResponse.json({ error: "NOT_FOUND" }, { status: 404 })
    }

    const verdict = await submitAndAwait(slug, problem.questionId, code)
    const accepted = verdict.statusMsg === "Accepted"

    // Capture the attempt (best-effort; ignore if the problem isn't seeded).
    const supabase = createSupabaseServiceClient()
    const { data: problemRow } = await supabase
      .from("problems")
      .select("id")
      .eq("lc_slug", slug)
      .maybeSingle()
    if (problemRow) {
      await supabase.from("attempts").insert({
        problem_id: problemRow.id,
        code,
        verdict: verdict.statusMsg,
        runtime_pct: verdict.runtimePercentile,
        mem_pct: verdict.memoryPercentile,
        duration_s: durationSeconds,
        hints_used: hintsUsed,
        hint_level: hintLevel,
        unaided,
      })
    }

    return NextResponse.json({ accepted, ...verdict })
  } catch (error) {
    if (error instanceof SessionExpiredError) {
      return NextResponse.json({ error: "SESSION_EXPIRED" }, { status: 401 })
    }
    console.error("submit failed", error)
    return NextResponse.json({ error: "SUBMIT_FAILED" }, { status: 502 })
  }
}
