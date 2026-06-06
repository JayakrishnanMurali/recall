"use client"

import { useQuery } from "@tanstack/react-query"
import { apiFetch } from "@/lib/api"
import type { CompanyBand, CompanyRound } from "@/lib/types"

export interface CompanyListItem {
  slug: string
  name: string
  isTarget: boolean
  execution: boolean
  roundCount: number
  score: number
  band: CompanyBand
  blocker: string | null
}

export interface CompanyWeightedTrack {
  trackSlug: string
  trackName: string
  weight: number
  score: number
  gate: number | null
  gateUnmet: boolean
  isBlocker: boolean
}

export interface CompanyDetail {
  slug: string
  name: string
  isTarget: boolean
  execution: boolean
  loop: CompanyRound[]
  score: number
  band: CompanyBand
  blocker: string | null
  weightedTracks: CompanyWeightedTrack[]
  reach: {
    goalDate: string | null
    weeksLeft: number | null
    weeksNeeded: number
    reachable: boolean | null
  }
}

/** Target companies sorted by readiness (PRD v3 §07/§10). */
export function useCompanies() {
  return useQuery({
    queryKey: ["companies"],
    queryFn: () => apiFetch<{ companies: CompanyListItem[] }>("/api/companies"),
    staleTime: 1000 * 60,
  })
}

/** A single company's loop, weighted gaps, and reach estimate. */
export function useCompany(slug: string) {
  return useQuery({
    queryKey: ["company", slug],
    queryFn: () => apiFetch<CompanyDetail>(`/api/companies/${slug}`),
    staleTime: 1000 * 60,
    enabled: Boolean(slug),
  })
}
