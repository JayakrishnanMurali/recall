import { NextResponse } from "next/server"
import { getLeetCodeClient, SessionExpiredError } from "@/lib/leetcode/client"
import { submitAndAwait } from "@/lib/leetcode/submit"
import { reviewCard } from "@/lib/fsrs/scheduler"
import { createSupabaseServiceClient } from "@/lib/supabase/server"
import { ensureRecallCardForExercise } from "@/lib/exercise/recall-card"

/** LeetCode verdict → our attempt_verdict enum. */
function toAttemptVerdict(statusMsg: string): string {
  const map: Record<string, string> = {
    Accepted: "Accepted",
    "Wrong Answer": "WrongAnswer",
    "Time Limit Exceeded": "TLE",
    "Memory Limit Exceeded": "RE",
    "Runtime Error": "RE",
    "Compile Error": "CE",
  }
  return map[statusMsg] ?? "WrongAnswer"
}

/** Non-Accepted verdict → Error Engine class. */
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
 * verdict, and capture the attempt against the v3 schema (exercise-keyed). On a
 * failed submit it logs a cross-track error and schedules the competency's recall
 * card "Again" so problems you couldn't crack resurface. `[slug]` is the exercise
 * slug (= the LeetCode slug for DSA). Returns 401 SESSION_EXPIRED for re-auth.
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

    // Resolve the v3 exercise (DSA exercise slug = LeetCode slug; also try ref).
    const supabase = createSupabaseServiceClient()
    const { data: exercise } = await supabase
      .from("exercises")
      .select("id, competency_id, slug, ref_lc_slug, competencies(track_id)")
      .or(`slug.eq.${slug},ref_lc_slug.eq.${slug}`)
      .maybeSingle()

    if (exercise) {
      const competency = exercise.competencies as unknown as { track_id: string } | null
      const { data: attempt } = await supabase
        .from("attempts")
        .insert({
          exercise_id: exercise.id,
          payload: { code },
          verdict: toAttemptVerdict(verdict.statusMsg),
          runtime_pct: verdict.runtimePercentile,
          mem_pct: verdict.memoryPercentile,
          duration_s: durationSeconds,
          hints_used: hintsUsed,
          hint_level: hintLevel,
          unaided,
        })
        .select("id")
        .maybeSingle()

      if (!accepted) {
        const errorClass = verdictToErrorClass(verdict.statusMsg)
        if (errorClass) {
          await supabase.from("errors").insert({
            track_id: competency?.track_id ?? null,
            exercise_id: exercise.id,
            attempt_id: attempt?.id ?? null,
            class: errorClass,
            detail: verdict.statusMsg,
          })
        }
        // Schedule the competency's recall card "Again" so it comes back.
        const unitId = await ensureRecallCardForExercise(supabase, exercise.competency_id as string)
        if (unitId) {
          const { data: existingCard } = await supabase
            .from("cards")
            .select("fsrs_state")
            .eq("unit_id", unitId)
            .maybeSingle()
          const review = reviewCard(existingCard?.fsrs_state ?? null, "Again", 0.9)
          await supabase.from("cards").upsert(
            { unit_id: unitId, fsrs_state: review.card, last_grade: "Again", due_at: review.dueAt },
            { onConflict: "unit_id" },
          )
        }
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
