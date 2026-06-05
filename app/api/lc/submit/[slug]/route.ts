import { NextResponse } from "next/server"
import { getLeetCodeClient, SessionExpiredError } from "@/lib/leetcode/client"
import { submitAndAwait } from "@/lib/leetcode/submit"
import { ensureProblem } from "@/lib/leetcode/ensure-problem"
import { reviewCard } from "@/lib/fsrs/scheduler"
import { createSupabaseServiceClient } from "@/lib/supabase/server"

/** Map a non-Accepted LeetCode verdict to one of our error classes. */
function verdictToErrorClass(statusMsg: string): string | null {
  const map: Record<string, string> = {
    "Wrong Answer": "WA",
    "Time Limit Exceeded": "TLE",
    "Memory Limit Exceeded": "RE",
    "Runtime Error": "RE",
    "Compile Error": "CE",
  }
  return map[statusMsg] ?? null
}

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

    // Capture the attempt against the catalog row, creating it from live metadata
    // if this slug isn't seeded yet (so any LeetCode problem is tracked).
    const supabase = createSupabaseServiceClient()
    const problemRow = await ensureProblem(slug, problem).catch(() => null)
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

      // A failed submit logs the error class AND schedules a retry (FSRS "Again")
      // so problems you couldn't crack come back instead of disappearing.
      if (!accepted) {
        const errorClass = verdictToErrorClass(verdict.statusMsg)
        if (errorClass) {
          await supabase
            .from("errors")
            .insert({ problem_id: problemRow.id, class: errorClass, detail: verdict.statusMsg })
        }
        const { data: existingCard } = await supabase
          .from("cards")
          .select("fsrs_state")
          .eq("ref_type", "problem")
          .eq("ref_id", problemRow.id)
          .maybeSingle()
        const review = reviewCard(existingCard?.fsrs_state ?? null, "Again", 0.9)
        await supabase.from("cards").upsert(
          {
            ref_type: "problem",
            ref_id: problemRow.id,
            fsrs_state: review.card,
            last_grade: "Again",
            due_at: review.dueAt,
          },
          { onConflict: "ref_type,ref_id" },
        )
      }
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
