import { NextResponse } from "next/server"
import { createSupabaseServiceClient } from "@/lib/supabase/server"
import { getServerSettings } from "@/lib/settings/server"
import { generatePlan } from "@/lib/plan/generate"
import { assessReachability } from "@/lib/plan/feasibility"
import { computeReadiness } from "@/lib/readiness"
import type { PlanPhase } from "@/lib/types"

/**
 * GET /api/plan — the active 6-month plan: phases, the current phase, and an
 * honest per-target reachability assessment (PRD v3 §08).
 */
export async function GET() {
  const supabase = createSupabaseServiceClient()
  const { data: plan } = await supabase
    .from("plan")
    .select("id, goal_date, targets")
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle()

  if (!plan) return NextResponse.json({ plan: null })

  const today = new Date().toISOString().slice(0, 10)
  const [{ data: phases }, readiness] = await Promise.all([
    supabase
      .from("plan_phases")
      .select("phase, starts_on, ends_on, focus")
      .eq("plan_id", plan.id)
      .order("starts_on"),
    computeReadiness(supabase),
  ])

  const currentPhase =
    (phases ?? []).find((p) => p.starts_on <= today && today <= p.ends_on)?.phase ??
    ((phases ?? [])[0]?.phase as PlanPhase | undefined) ??
    null

  const reachability = assessReachability({ goalDate: plan.goal_date }, readiness.perCompany)

  return NextResponse.json({
    plan: {
      id: plan.id,
      goalDate: plan.goal_date,
      targets: plan.targets ?? [],
      phases: (phases ?? []).map((p) => ({
        phase: p.phase,
        startsOn: p.starts_on,
        endsOn: p.ends_on,
        focus: p.focus,
      })),
      currentPhase,
    },
    reachability,
  })
}

/**
 * POST /api/plan — (re)generate the plan from a goal date + targets (onboarding
 * and the Plan page's "regenerate"). Body: { goalDate, targets }.
 */
export async function POST(request: Request) {
  const supabase = createSupabaseServiceClient()
  const body = (await request.json()) as { goalDate?: string; targets?: string[] }
  if (!body.goalDate) {
    return NextResponse.json({ error: "GOAL_DATE_REQUIRED" }, { status: 400 })
  }
  const { perTrackConfig } = await getServerSettings(supabase)
  const plan = await generatePlan(supabase, {
    goalDate: body.goalDate,
    targets: body.targets ?? [],
    perTrackConfig,
  })
  // Reflect the chosen targets on the companies table.
  if (plan.targets.length) {
    await supabase.from("companies").update({ is_target: false }).neq("slug", "__none__")
    await supabase.from("companies").update({ is_target: true }).in("slug", plan.targets)
  }
  return NextResponse.json({ plan })
}
