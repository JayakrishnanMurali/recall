"use client"

import { useQuery } from "@tanstack/react-query"
import { apiFetch } from "@/lib/api"

export interface ProblemMeta {
  slug: string
  questionId: string
  title: string
  difficulty: string
  isPaidOnly: boolean
  contentHtml: string
  exampleTestcases: string
  sampleTestCase: string
  expectedOutputs: string[]
  hints: string[]
  topicTags: { name: string; slug: string }[]
  starterCode: string | null
}

/** Live LeetCode problem metadata (cached server-side + by TanStack Query). */
export function useProblem(slug: string) {
  return useQuery({
    queryKey: ["problem", slug],
    queryFn: () => apiFetch<ProblemMeta>(`/api/lc/problem/${slug}`),
  })
}
