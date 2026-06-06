import type { CompanyReadiness, Plan } from "@/lib/types"

export interface CompanyReachability {
  companySlug: string
  currentScore: number
  reachable: boolean
  /** The two levers when unreachable (PRD §08 — no silent over-promising). */
  levers: string[]
  blocker: string | null
}

/**
 * Honest reachability check (PRD v3 §08). Given the plan's goal date and current
 * per-company readiness, estimates whether each target can reach 80 by the date
 * at a nominal improvement rate, and surfaces the two levers (more time / drop a
 * target) rather than quietly promising the impossible.
 */
export function assessReachability(
  plan: Pick<Plan, "goalDate">,
  perCompany: CompanyReadiness[],
  /** Nominal readiness points gained per week of focused effort. */
  pointsPerWeek = 2.5,
): CompanyReachability[] {
  const weeksLeft = Math.max(
    0,
    (new Date(plan.goalDate).getTime() - Date.now()) / (7 * 86_400_000),
  )
  const reachableCeiling = pointsPerWeek * weeksLeft

  return perCompany.map((c) => {
    const gap = 80 - c.score
    const reachable = gap <= reachableCeiling
    const levers: string[] = []
    if (!reachable) {
      const extraWeeks = Math.ceil((gap - reachableCeiling) / pointsPerWeek)
      levers.push(`Add ~${extraWeeks} week${extraWeeks === 1 ? "" : "s"} to the goal date`)
      levers.push("Or drop this target to focus the runway")
    }
    return {
      companySlug: c.companySlug,
      currentScore: c.score,
      reachable,
      levers,
      blocker: c.blocker,
    }
  })
}
