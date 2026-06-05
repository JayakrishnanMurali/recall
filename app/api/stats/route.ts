import { NextResponse } from "next/server"
import { createSupabaseServiceClient } from "@/lib/supabase/server"
import { computeMastery } from "@/lib/stats/mastery"

/**
 * GET /api/stats — the dashboard aggregates (PRD §11). Computes an honest
 * readiness score from pattern mastery, unaided %, and sheet coverage; plus
 * per-pattern mastery, error classes, a 126-day activity heatmap, and a 14-day
 * review forecast — all from live data.
 */
export async function GET(request: Request) {
  const supabase = createSupabaseServiceClient()
  const activeSheetSlug =
    new URL(request.url).searchParams.get("sheet") ?? "neetcode-150"

  const { patterns, solvedProblemIds, unaidedPercent, avgMastery } =
    await computeMastery(supabase)
  const { data: attempts } = await supabase
    .from("attempts")
    .select("created_at, duration_s, verdict, problems(difficulty)")
  const patternMastery = patterns.map((p) => ({
    pattern: p.name,
    slug: p.slug,
    mastery: p.mastery,
    solved: p.solved,
    ready: p.ready,
  }))

  // Average solve time per difficulty (accepted attempts only) — a speed signal
  // unaided % can't give. Targets: a medium under ~25 min is interview pace.
  const solveTimes = computeSolveTimes(attempts ?? [])

  // Active sheet coverage.
  const { data: sheet } = await supabase
    .from("sheets")
    .select("id")
    .eq("slug", activeSheetSlug)
    .maybeSingle()
  let sheetTotal = 0
  let sheetSolved = 0
  if (sheet) {
    const { data: members } = await supabase
      .from("sheet_problems")
      .select("problem_id")
      .eq("sheet_id", sheet.id)
    sheetTotal = members?.length ?? 0
    sheetSolved = (members ?? []).filter((m) => solvedProblemIds.has(m.problem_id)).length
  }
  const sheetProgress = sheetTotal > 0 ? (sheetSolved / sheetTotal) * 100 : 0

  // Mock interviews: average of recent scores feeds readiness once any exist.
  const { data: mockRows } = await supabase
    .from("mocks")
    .select("score, solved_count, problem_count, time_used_s, created_at")
    .order("created_at", { ascending: false })
    .limit(10)
  const recentMocks = mockRows ?? []
  const mockSample = recentMocks.slice(0, 5)
  const mockAvg =
    mockSample.length > 0
      ? Math.round(mockSample.reduce((sum, m) => sum + m.score, 0) / mockSample.length)
      : null

  // Blend the mock average into readiness when mocks exist; otherwise keep the
  // three-factor split so a fresh account isn't penalised for not mocking yet.
  const readiness =
    mockAvg === null
      ? Math.round(0.6 * avgMastery + 0.2 * unaidedPercent + 0.2 * sheetProgress)
      : Math.round(
          0.5 * avgMastery + 0.2 * unaidedPercent + 0.15 * sheetProgress + 0.15 * mockAvg,
        )

  // Error classes.
  const { data: errorRows } = await supabase.from("errors").select("class")
  const errorCounts = Object.entries(
    (errorRows ?? []).reduce<Record<string, number>>((acc, row) => {
      acc[row.class] = (acc[row.class] ?? 0) + 1
      return acc
    }, {}),
  ).map(([cls, count]) => ({ class: cls, count }))

  // 126-day activity heatmap (oldest → newest).
  const attemptsByDate = (attempts ?? []).reduce<Record<string, number>>((acc, a) => {
    const day = String(a.created_at).slice(0, 10)
    acc[day] = (acc[day] ?? 0) + 1
    return acc
  }, {})
  const heatmap: { date: string; count: number }[] = []
  for (let offset = 125; offset >= 0; offset--) {
    const date = new Date(Date.now() - offset * 86_400_000).toISOString().slice(0, 10)
    heatmap.push({ date, count: attemptsByDate[date] ?? 0 })
  }

  // 14-day review forecast (due problem + flashcard cards per day).
  const { data: allDue } = await supabase.from("cards").select("due_at")
  const dueByDate = (allDue ?? []).reduce<Record<string, number>>((acc, c) => {
    if (!c.due_at) return acc
    const day = String(c.due_at).slice(0, 10)
    acc[day] = (acc[day] ?? 0) + 1
    return acc
  }, {})
  const forecast: { day: string; due: number }[] = []
  for (let offset = 0; offset < 14; offset++) {
    const date = new Date(Date.now() + offset * 86_400_000).toISOString().slice(0, 10)
    forecast.push({ day: `+${offset}d`, due: dueByDate[date] ?? 0 })
  }

  // Streak from completed sessions.
  const streak = await computeStreak(supabase)

  return NextResponse.json({
    readiness,
    streak,
    unaidedPercent,
    solved: sheetSolved,
    total: sheetTotal,
    patternMastery,
    solveTimes,
    errorCounts,
    heatmap,
    forecast,
    mockAvg,
    mockCount: recentMocks.length,
    recentMocks: recentMocks.slice(0, 6).map((m) => ({
      score: m.score,
      solved: m.solved_count,
      total: m.problem_count,
      createdAt: m.created_at,
    })),
  })
}

interface AttemptTimeRow {
  duration_s: number | null
  verdict: string | null
  problems: unknown
}

/** Average accepted-solve time (seconds) per difficulty, with sample counts. */
function computeSolveTimes(attempts: AttemptTimeRow[]) {
  const buckets: Record<string, { total: number; count: number }> = {
    Easy: { total: 0, count: 0 },
    Medium: { total: 0, count: 0 },
    Hard: { total: 0, count: 0 },
  }
  for (const attempt of attempts) {
    const rel = attempt.problems as
      | { difficulty?: string }
      | { difficulty?: string }[]
      | null
    const difficulty = Array.isArray(rel) ? rel[0]?.difficulty : rel?.difficulty
    if (
      attempt.verdict !== "Accepted" ||
      !difficulty ||
      !buckets[difficulty] ||
      !attempt.duration_s ||
      attempt.duration_s <= 0
    ) {
      continue
    }
    buckets[difficulty].total += attempt.duration_s
    buckets[difficulty].count += 1
  }
  const out: Record<string, { avgSec: number; count: number }> = {}
  for (const [difficulty, { total, count }] of Object.entries(buckets)) {
    out[difficulty] = { avgSec: count > 0 ? Math.round(total / count) : 0, count }
  }
  return out
}

async function computeStreak(
  supabase: ReturnType<typeof createSupabaseServiceClient>,
): Promise<number> {
  const today = new Date().toISOString().slice(0, 10)
  const { data } = await supabase
    .from("sessions")
    .select("date, status")
    .lte("date", today)
    .order("date", { ascending: false })
    .limit(120)
  let streak = 0
  let cursor = new Date(`${today}T00:00:00Z`)
  for (const row of data ?? []) {
    const expected = cursor.toISOString().slice(0, 10)
    if (row.date !== expected) break
    if (row.date === today && row.status !== "complete") {
      cursor = new Date(cursor.getTime() - 86_400_000)
      continue
    }
    if (row.status !== "complete") break
    streak++
    cursor = new Date(cursor.getTime() - 86_400_000)
  }
  return streak
}
