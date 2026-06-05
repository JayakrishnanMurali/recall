import type { DashboardStats, Flashcard, Pitfall } from "@/lib/types"
import { seedPatterns } from "./patterns"

/**
 * Pattern flashcards (PRD §06) — the fast-retrieval layer. Generated from the
 * authored pattern catalog so every pattern gets the four retrieval cards
 * (trigger, template, complexity, pitfall) instead of a hand-picked few. Fronts
 * are the cue; backs are what you must recall. No AI generation — pure mapping
 * over the hand-written pattern data.
 */
export const seedFlashcards: Flashcard[] = seedPatterns.flatMap((pattern) => {
  const cards: Flashcard[] = [
    {
      id: `fc-trigger-${pattern.slug}`,
      patternSlug: pattern.slug,
      type: "trigger",
      front: pattern.trigger,
      back: `Reach for ${pattern.name}.`,
    },
    {
      id: `fc-template-${pattern.slug}`,
      patternSlug: pattern.slug,
      type: "template",
      front: `Write the ${pattern.name} skeleton from memory.`,
      back: pattern.templateCode,
    },
    {
      id: `fc-complexity-${pattern.slug}`,
      patternSlug: pattern.slug,
      type: "complexity",
      front: `${pattern.name}: typical time & space?`,
      back: `time ${pattern.complexity.time}, space ${pattern.complexity.space}`,
    },
  ]
  if (pattern.pitfalls[0]) {
    cards.push({
      id: `fc-pitfall-${pattern.slug}`,
      patternSlug: pattern.slug,
      type: "pitfall",
      front: `${pattern.name}: the classic pitfall?`,
      back: pattern.pitfalls.join(" "),
    })
  }
  return cards
})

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
