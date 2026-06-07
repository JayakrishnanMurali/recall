import { NextResponse } from "next/server"
import { createSupabaseServerClient } from "@/lib/supabase/server"
import { getServerSettings } from "@/lib/settings/server"
import { computeReadiness } from "@/lib/readiness"

/**
 * GET /api/readiness — the 3-tier rollup (PRD v3 §07/§10): overall, per-track,
 * per-company (with band + blocker), and per-competency mastery. Also returns
 * days-to-goal, mocks-passed, and the readiness trend from snapshots so the
 * dashboard can answer "am I improving?".
 */
export async function GET() {
  const supabase = await createSupabaseServerClient()
  const readiness = await computeReadiness(supabase)

  const [{ data: plan }, { data: mocks }, { data: snapshots }, settings] = await Promise.all([
    supabase.from("plan").select("goal_date, targets").order("created_at", { ascending: false }).limit(1).maybeSingle(),
    supabase.from("mocks").select("outcome").not("outcome", "is", null),
    supabase
      .from("readiness_snapshots")
      .select("taken_at, overall, per_track")
      .order("taken_at", { ascending: true })
      .limit(180),
    getServerSettings(supabase),
  ])

  // Settings is the source of truth for the goal date; fall back to the plan's so
  // "days to goal" updates the moment you change it, without regenerating.
  const goalDate = settings.goalDate ?? plan?.goal_date ?? null
  const daysToGoal = goalDate
    ? Math.max(
        0,
        Math.round((new Date(goalDate).getTime() - Date.now()) / 86_400_000),
      )
    : null

  const mocksPassed = (mocks ?? []).filter((m) => {
    const outcome = m.outcome as { verdict?: string; score?: number } | null
    return outcome?.verdict === "pass" || (outcome?.score ?? 0) >= 70
  }).length

  const trend = (snapshots ?? []).map((s) => ({
    date: String(s.taken_at).slice(0, 10),
    overall: s.overall as number,
    perTrack: s.per_track as Record<string, number>,
  }))

  return NextResponse.json({
    ...readiness,
    goalDate,
    daysToGoal,
    mocksPassed,
    mocksTotal: (mocks ?? []).length,
    trend,
  })
}
