import { NextResponse } from "next/server"
import { createSupabaseServerClient } from "@/lib/supabase/server"
import { computeReadiness } from "@/lib/readiness"
import type { CompanyRound } from "@/lib/types"

/**
 * GET /api/companies/[slug] — a single company's interview loop (ordered rounds),
 * its weighted track emphasis with each track's live score (blocker flagged), the
 * hard gates, and a "reach 80 by <goalDate>" estimate (PRD v3 §07/§08). Powers the
 * company detail page.
 */
export async function GET(
  _request: Request,
  { params }: { params: Promise<{ slug: string }> },
) {
  const { slug } = await params
  const supabase = await createSupabaseServerClient()

  const { data: company } = await supabase
    .from("companies")
    .select("id, slug, name, loop, weights, hard_gates, is_target, execution")
    .eq("slug", slug)
    .maybeSingle()
  if (!company) {
    return NextResponse.json({ error: "NOT_FOUND" }, { status: 404 })
  }

  const [readiness, { data: plan }, { data: tracks }] = await Promise.all([
    computeReadiness(supabase),
    supabase
      .from("plan")
      .select("goal_date")
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle(),
    supabase.from("tracks").select("slug, name"),
  ])

  const trackNameBySlug = new Map(
    (tracks ?? []).map((track) => [track.slug as string, track.name as string]),
  )
  const companyReadiness = readiness.perCompany.find((c) => c.companySlug === slug)
  const score = companyReadiness?.score ?? 0

  const weights = (company.weights ?? {}) as Record<string, number>
  const hardGates = (company.hard_gates ?? {}) as Record<string, number>

  // Each weighted track shown as a gap bar; only those that resolve to a real
  // track score are surfaced (competency-keyed weights are folded into tracks
  // upstream and skipped here).
  const weightedTracks = Object.entries(weights)
    .filter(([trackSlug]) => trackSlug in readiness.perTrack)
    .map(([trackSlug, weight]) => {
      const trackScore = readiness.perTrack[trackSlug] ?? 0
      const gate = hardGates[trackSlug] ?? null
      const gateUnmet = gate !== null && trackScore < gate
      return {
        trackSlug,
        trackName: trackNameBySlug.get(trackSlug) ?? trackSlug,
        weight,
        score: trackScore,
        gate,
        gateUnmet,
        isBlocker: companyReadiness?.blocker === trackSlug,
      }
    })
    .sort((a, b) => b.weight - a.weight || a.score - b.score)

  // "Reach 80 by <goalDate>" estimate, same nominal rate as plan feasibility.
  const goalDate = (plan?.goal_date as string | null) ?? null
  const POINTS_PER_WEEK = 2.5
  const gapTo80 = Math.max(0, 80 - score)
  let reach: {
    goalDate: string | null
    weeksLeft: number | null
    weeksNeeded: number
    reachable: boolean | null
  }
  if (goalDate) {
    const weeksLeft = Math.max(
      0,
      (new Date(goalDate).getTime() - Date.now()) / (7 * 86_400_000),
    )
    const weeksNeeded = Math.ceil(gapTo80 / POINTS_PER_WEEK)
    reach = {
      goalDate,
      weeksLeft: Math.round(weeksLeft * 10) / 10,
      weeksNeeded,
      reachable: gapTo80 <= POINTS_PER_WEEK * weeksLeft,
    }
  } else {
    reach = {
      goalDate: null,
      weeksLeft: null,
      weeksNeeded: Math.ceil(gapTo80 / POINTS_PER_WEEK),
      reachable: null,
    }
  }

  return NextResponse.json({
    slug: company.slug,
    name: company.name,
    // perCompany only contains the user's targets, so presence == targeted.
    isTarget: Boolean(companyReadiness),
    execution: company.execution,
    loop: (company.loop ?? []) as CompanyRound[],
    score,
    band: companyReadiness?.band ?? "out-of-reach",
    blocker: companyReadiness?.blocker ?? null,
    weightedTracks,
    reach,
  })
}

/**
 * POST /api/companies/[slug] — toggle Execution mode for a company (PRD v3 §07).
 * Body: { execution: boolean }. Returns the new flag.
 */
export async function POST(
  request: Request,
  { params }: { params: Promise<{ slug: string }> },
) {
  const { slug } = await params
  let body: { execution?: boolean }
  try {
    body = await request.json()
  } catch {
    return NextResponse.json({ error: "BAD_REQUEST" }, { status: 400 })
  }
  if (typeof body.execution !== "boolean") {
    return NextResponse.json({ error: "BAD_REQUEST" }, { status: 400 })
  }

  const supabase = await createSupabaseServerClient()
  const { error } = await supabase
    .from("companies")
    .update({ execution: body.execution })
    .eq("slug", slug)
  if (error) {
    console.error("company execution toggle failed", error)
    return NextResponse.json({ error: "UPDATE_FAILED" }, { status: 500 })
  }

  return NextResponse.json({ execution: body.execution })
}
