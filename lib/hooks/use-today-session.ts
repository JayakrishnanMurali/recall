"use client"

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { apiFetch } from "@/lib/api"
import { useSettingsStore } from "@/lib/stores/settings-store"

export interface TodaySessionItem {
  id: string
  reason: "review" | "new" | "weak" | "flashcard"
  status: "pending" | "active" | "solved" | "skipped" | "deferred"
  problemSlug: string | null
  note: string
  title: string
  difficulty: "Easy" | "Medium" | "Hard" | null
  patternName: string | null
}

export interface TodaySession {
  date: string
  items: TodaySessionItem[]
  completedCount: number
  total: number
  status: "active" | "complete"
  streak: number
  unaidedPercent: number
}

export function useTodaySession() {
  const sheet = useSettingsStore((state) => state.activeSheetSlug)
  const size = useSettingsStore((state) => state.dailySessionSize)
  const ratio = useSettingsStore((state) => state.reviewNewWeakRatio)
  const query = new URLSearchParams({
    sheet,
    size: String(size),
    review: String(ratio[0]),
    new: String(ratio[1]),
    weak: String(ratio[2]),
  })
  return useQuery({
    queryKey: ["today-session", sheet, size, ratio.join("-")],
    queryFn: () => apiFetch<TodaySession>(`/api/session/today?${query.toString()}`),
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
