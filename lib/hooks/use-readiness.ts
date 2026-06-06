"use client"

import { useQuery } from "@tanstack/react-query"
import { apiFetch } from "@/lib/api"
import type { Calibration, CompanyReadiness, CompetencyMastery } from "@/lib/types"

export interface ReadinessResponse {
  overall: number
  perTrack: Record<string, number>
  perCompany: CompanyReadiness[]
  competencies: CompetencyMastery[]
  unaidedPercent: number
  calibration: Calibration | null
  goalDate: string | null
  daysToGoal: number | null
  mocksPassed: number
  mocksTotal: number
  trend: { date: string; overall: number; perTrack: Record<string, number> }[]
}

/** The 3-tier readiness rollup (PRD v3 §07/§10) — the headline metric. */
export function useReadiness() {
  return useQuery({
    queryKey: ["readiness"],
    queryFn: () => apiFetch<ReadinessResponse>("/api/readiness"),
    staleTime: 1000 * 60,
  })
}
