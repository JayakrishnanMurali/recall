"use client"

import { useQuery } from "@tanstack/react-query"
import { apiFetch } from "@/lib/api"
import type { PlanPhase } from "@/lib/types"
import type { CompanyReachability } from "@/lib/plan/feasibility"

export interface PlanResponse {
  plan: {
    id: string
    goalDate: string
    targets: string[]
    phases: { phase: PlanPhase; startsOn: string; endsOn: string; focus: Record<string, number> }[]
    currentPhase: PlanPhase | null
  } | null
  reachability?: CompanyReachability[]
}

/** The active 6-month plan + current phase + reachability (PRD v3 §08). */
export function usePlan() {
  return useQuery({
    queryKey: ["plan"],
    queryFn: () => apiFetch<PlanResponse>("/api/plan"),
    staleTime: 1000 * 60 * 5,
  })
}
