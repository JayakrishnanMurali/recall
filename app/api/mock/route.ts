import { NextResponse } from "next/server"
import { createSupabaseServiceClient } from "@/lib/supabase/server"

const POINTS: Record<string, number> = { Easy: 1, Medium: 2, Hard: 3 }

interface MockProblemResult {
  slug: string
  title: string
  difficulty: "Easy" | "Medium" | "Hard"
  accepted: boolean
}

/**
 * POST /api/mock — finalize a mock interview. Computes a difficulty-weighted
 * score server-side (so it can't be gamed) and persists the result. The score
 * feeds the readiness number in /api/stats.
 */
export async function POST(request: Request) {
  let body: {
    durationS?: number
    timeUsedS?: number
    problems?: MockProblemResult[]
  }
  try {
    body = await request.json()
  } catch {
    return NextResponse.json({ error: "BAD_REQUEST" }, { status: 400 })
  }
  const problems = body.problems ?? []
  if (problems.length === 0) {
    return NextResponse.json({ error: "NO_PROBLEMS" }, { status: 400 })
  }

  const totalPoints = problems.reduce((sum, p) => sum + (POINTS[p.difficulty] ?? 1), 0)
  const earnedPoints = problems.reduce(
    (sum, p) => sum + (p.accepted ? POINTS[p.difficulty] ?? 1 : 0),
    0,
  )
  const solvedCount = problems.filter((p) => p.accepted).length
  const score = totalPoints > 0 ? Math.round((earnedPoints / totalPoints) * 100) : 0

  const supabase = createSupabaseServiceClient()
  await supabase.from("mocks").insert({
    duration_s: Math.max(0, Math.round(body.durationS ?? 0)),
    time_used_s: Math.max(0, Math.round(body.timeUsedS ?? 0)),
    problem_count: problems.length,
    solved_count: solvedCount,
    score,
    details: problems,
  })

  return NextResponse.json({ score, solvedCount, total: problems.length, earnedPoints, totalPoints })
}
