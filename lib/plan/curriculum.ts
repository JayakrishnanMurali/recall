/**
 * A sequenced 90-day pattern curriculum (~13 weeks): foundational patterns
 * first, building to graphs and DP, finishing with the grab-bag. This is the
 * "what to work on this week" spine the daily session doesn't prescribe on its
 * own. Pattern slugs match the catalog; unknown slugs are simply ignored.
 */
export interface CurriculumWeek {
  week: number
  title: string
  patternSlugs: string[]
}

export const CURRICULUM: CurriculumWeek[] = [
  { week: 1, title: "Arrays & hashing", patternSlugs: ["hashing", "two-pointers", "prefix-sum"] },
  { week: 2, title: "Sliding window & stack", patternSlugs: ["sliding-window", "stack"] },
  { week: 3, title: "Binary search", patternSlugs: ["binary-search", "binary-search-on-answer"] },
  { week: 4, title: "Linked lists", patternSlugs: ["linked-list", "fast-slow-pointers"] },
  { week: 5, title: "Trees", patternSlugs: ["binary-tree"] },
  { week: 6, title: "Graph traversal", patternSlugs: ["bfs", "dfs"] },
  { week: 7, title: "Heaps", patternSlugs: ["heap", "top-k-heap"] },
  { week: 8, title: "Backtracking", patternSlugs: ["backtracking"] },
  { week: 9, title: "Tries & monotonic stack", patternSlugs: ["trie", "monotonic-stack"] },
  {
    week: 10,
    title: "Advanced graphs",
    patternSlugs: ["advanced-graphs", "union-find", "topological-sort"],
  },
  { week: 11, title: "1-D dynamic programming", patternSlugs: ["dynamic-programming-1d"] },
  { week: 12, title: "2-D dynamic programming", patternSlugs: ["dynamic-programming-2d"] },
  {
    week: 13,
    title: "Greedy, intervals & math",
    patternSlugs: ["greedy", "merge-intervals", "bit-manipulation", "math-geometry"],
  },
]

export const CURRICULUM_WEEKS = CURRICULUM.length

/** 1-indexed current week from an elapsed-day count, clamped to the plan. */
export function weekFromElapsedDays(daysElapsed: number): number {
  return Math.max(1, Math.min(CURRICULUM_WEEKS, Math.floor(daysElapsed / 7) + 1))
}
