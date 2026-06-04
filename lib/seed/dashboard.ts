import type { DashboardStats, Flashcard, Pitfall } from "@/lib/types"
import { seedPatterns } from "./patterns"

/** Pattern flashcards (PRD §06) — the fast-retrieval layer. */
export const seedFlashcards: Flashcard[] = [
  { id: "fc-trigger-heap", patternSlug: "top-k-heap", type: "trigger", front: "k-th largest element", back: "min-heap of size k", dueCount: 1 },
  { id: "fc-template-sw", patternSlug: "sliding-window", type: "template", front: "Sliding Window", back: "expand right → shrink left while invariant broken → record answer", dueCount: 2 },
  { id: "fc-complexity-bs", patternSlug: "binary-search", type: "complexity", front: "Binary Search", back: "time O(log n), space O(1)" },
  { id: "fc-pitfall-bfs", patternSlug: "bfs", type: "pitfall", front: "BFS marked visited too late", back: "mark visited on enqueue, not dequeue" },
  { id: "fc-trigger-monostack", patternSlug: "monotonic-stack", type: "trigger", front: "next greater element", back: "monotonic (decreasing) stack of indices", dueCount: 1 },
]

/** Conceptual + code errors surfaced on the dashboard (PRD §05 / Error Engine). */
export const seedErrors: Pitfall[] = [
  { problemSlug: "minimum-window-substring", patternSlug: "sliding-window", errorClass: "WA", detail: "Shrank the window one step too far — off-by-one on left boundary." },
  { problemSlug: "coin-change", patternSlug: "dynamic-programming-1d", errorClass: "complexity-miss", detail: "Claimed O(n) time; actual O(n·amount). Under-estimated DP time." },
  { problemSlug: "course-schedule", patternSlug: "topological-sort", errorClass: "concept", detail: "Approach missed the cycle-detection step entirely." },
  { problemSlug: "container-with-most-water", patternSlug: "two-pointers", errorClass: "TLE", detail: "Brute-forced all pairs before switching to two pointers." },
  { problemSlug: "longest-common-subsequence", patternSlug: "dynamic-programming-2d", errorClass: "WA", detail: "Filled the table in the wrong order; read an uncomputed cell." },
]

/** Aggregate dashboard figures (PRD §11 Stats). Computed server-side later. */
export const seedStats: DashboardStats = {
  readiness: 71,
  streak: 14,
  unaidedPercent: 78,
  solved: 62,
  total: 150,
  patternMastery: seedPatterns.map((pattern) => ({
    pattern: pattern.name,
    mastery: pattern.mastery,
  })),
  errorCounts: [
    { class: "WA", count: 14 },
    { class: "TLE", count: 6 },
    { class: "complexity-miss", count: 5 },
    { class: "concept", count: 4 },
    { class: "RE", count: 3 },
    { class: "CE", count: 1 },
  ],
}

export function getFlashcardById(id: string): Flashcard | undefined {
  return seedFlashcards.find((flashcard) => flashcard.id === id)
}
