"use client"

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { apiFetch } from "@/lib/api"
import { useSettingsStore } from "@/lib/stores/settings-store"

import type {
  SessionItemKind,
  SessionItemReason,
  SessionItemStatus,
} from "@/lib/types"

export interface TodaySessionItem {
  id: string
  reason: SessionItemReason
  kind: SessionItemKind
  status: SessionItemStatus
  refId: string | null
  exerciseSlug?: string
  trackSlug: string
  estimateMinutes: number
  note: string
  title: string
  difficulty: "Easy" | "Medium" | "Hard" | null
  /** Added by "keep going" after the plan was done — extra reps beyond budget. */
  bonus?: boolean
}

export interface TodaySession {
  date: string
  minutesBudget: number
  items: TodaySessionItem[]
  completedCount: number
  total: number
  status: "active" | "complete"
  streak: number
  unaidedPercent: number
}

/** Is the given date a weekend (local)? Drives weekday vs weekend capacity. */
function isWeekendToday(): boolean {
  const day = new Date().getDay()
  return day === 0 || day === 6
}

export function useTodaySession() {
  const capacity = useSettingsStore((state) => state.capacityMinutes)
  const weekend = isWeekendToday()
  const minutes = weekend ? capacity.weekend : capacity.weekday
  const query = new URLSearchParams({ minutes: String(minutes), weekend: String(weekend) })
  return useQuery({
    queryKey: ["today-session", minutes, weekend],
    queryFn: () => apiFetch<TodaySession>(`/api/session/today?${query.toString()}`),
  })
}

export interface CompanyTarget {
  name: string
  slug: string
  problemCount: number
}

export function useCompanies() {
  return useQuery({
    queryKey: ["companies"],
    queryFn: () => apiFetch<{ companies: CompanyTarget[] }>("/api/companies"),
    staleTime: 1000 * 60 * 60,
  })
}

export interface CompanyProblem {
  slug: string
  qid: string | null
  title: string
  difficulty: "Easy" | "Medium" | "Hard"
  patternName: string | null
  frequency: number
  recency: string
  solved: boolean
}

export function useCompanyProblems(slug: string | null) {
  return useQuery({
    queryKey: ["company-problems", slug],
    queryFn: () =>
      apiFetch<{ name: string; problems: CompanyProblem[] }>(`/api/companies/${slug}`),
    enabled: Boolean(slug),
    staleTime: 1000 * 60 * 10,
  })
}

export function useSessionAction() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (input: { itemId: string; action: "skip" | "defer" }) =>
      apiFetch("/api/session/action", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(input),
      }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["today-session"] }),
  })
}

/** "Keep going": append a few extra practice reps after the plan is complete. */
export function useExtendSession() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: () =>
      apiFetch<{ added: number; exhausted?: boolean }>("/api/session/extend", {
        method: "POST",
      }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["today-session"] }),
  })
}
