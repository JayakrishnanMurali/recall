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
    .select("created_at")
  const patternMastery = patterns.map((p) => ({
    pattern: p.name,
    mastery: p.mastery,
    solved: p.solved,
    ready: p.ready,
  }))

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

  const readiness = Math.round(
    0.6 * avgMastery + 0.2 * unaidedPercent + 0.2 * sheetProgress,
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
    errorCounts,
    heatmap,
    forecast,
  })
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
