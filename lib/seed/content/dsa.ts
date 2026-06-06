/**
 * DSA track content, derived from the v2 authored catalog (PRD v3 §13: DSA
 * carries over at full depth). Each v2 Pattern becomes a DSA competency with a
 * lesson + trigger/template/complexity/pitfall knowledge units; each NeetCode
 * problem becomes a `dsa-problem` exercise linked to its competency. No row
 * migration — this re-expresses the hand-authored content under the new spine.
 */
import type { PlanPhase } from "@/lib/types"
import { seedPatterns } from "../patterns"
import { seedProblems } from "../sheets"
import { dsaResources } from "./dsa-resources"
import type { SeedCompetency, SeedExercise, SeedModule, SeedTrack } from "../shape"

/** pattern slug → { module slug, phase }. Groups the 27 patterns into the
 * NeetCode-style modules and assigns each to a plan phase. */
const PATTERN_MODULE: Record<string, { module: string; phase: PlanPhase }> = {
  hashing: { module: "arrays-hashing", phase: "foundations" },
  "prefix-sum": { module: "arrays-hashing", phase: "foundations" },
  "two-pointers": { module: "two-pointers-sliding", phase: "foundations" },
  "sliding-window": { module: "two-pointers-sliding", phase: "foundations" },
  stack: { module: "stacks", phase: "foundations" },
  "monotonic-stack": { module: "stacks", phase: "foundations" },
  "binary-search": { module: "binary-search", phase: "foundations" },
  "binary-search-on-answer": { module: "binary-search", phase: "intermediate" },
  "linked-list": { module: "linked-lists", phase: "intermediate" },
  "fast-slow-pointers": { module: "linked-lists", phase: "intermediate" },
  "binary-tree": { module: "trees-heaps", phase: "intermediate" },
  heap: { module: "trees-heaps", phase: "intermediate" },
  "top-k-heap": { module: "trees-heaps", phase: "intermediate" },
  trie: { module: "tries", phase: "intermediate" },
  "merge-intervals": { module: "intervals", phase: "intermediate" },
  bfs: { module: "graphs", phase: "intermediate" },
  dfs: { module: "graphs", phase: "intermediate" },
  "topological-sort": { module: "graphs", phase: "advanced" },
  "union-find": { module: "graphs", phase: "advanced" },
  "advanced-graphs": { module: "advanced-topics", phase: "advanced" },
  "dynamic-programming-1d": { module: "dynamic-programming", phase: "advanced" },
  "dynamic-programming-2d": { module: "dynamic-programming", phase: "advanced" },
  greedy: { module: "greedy-backtracking", phase: "advanced" },
  backtracking: { module: "greedy-backtracking", phase: "advanced" },
  "bit-manipulation": { module: "advanced-topics", phase: "advanced" },
  "math-geometry": { module: "advanced-topics", phase: "advanced" },
}

const MODULE_NAMES: Record<string, string> = {
  "arrays-hashing": "Arrays & Hashing",
  "two-pointers-sliding": "Two Pointers & Sliding Window",
  stacks: "Stacks",
  "binary-search": "Binary Search",
  "linked-lists": "Linked Lists",
  "trees-heaps": "Trees & Heaps",
  tries: "Tries",
  intervals: "Intervals",
  graphs: "Graphs",
  "dynamic-programming": "Dynamic Programming",
  "greedy-backtracking": "Greedy & Backtracking",
  "advanced-topics": "Advanced Topics",
}

const MODULE_ORDER = [
  "arrays-hashing",
  "two-pointers-sliding",
  "stacks",
  "binary-search",
  "linked-lists",
  "trees-heaps",
  "tries",
  "intervals",
  "graphs",
  "dynamic-programming",
  "greedy-backtracking",
  "advanced-topics",
]

const estimateByDifficulty = { Easy: 20, Medium: 30, Hard: 45 } as const

const modules: SeedModule[] = MODULE_ORDER.map((slug) => ({
  slug,
  name: MODULE_NAMES[slug],
  phase: PATTERN_MODULE[
    Object.keys(PATTERN_MODULE).find((p) => PATTERN_MODULE[p].module === slug)!
  ].phase,
}))

const competencies: SeedCompetency[] = seedPatterns.map((pattern) => {
  const mapping = PATTERN_MODULE[pattern.slug] ?? {
    module: "advanced-topics",
    phase: "advanced" as PlanPhase,
  }
  const exercises: SeedExercise[] = seedProblems
    .filter((problem) => problem.primaryPatternSlug === pattern.slug)
    .map((problem) => ({
      kind: "dsa-problem" as const,
      slug: problem.lcSlug,
      title: problem.title,
      difficulty: problem.difficulty,
      refLcSlug: problem.lcSlug,
      topicTags: problem.topicTags,
      estimateMinutes: estimateByDifficulty[problem.difficulty],
    }))

  return {
    slug: pattern.slug,
    name: pattern.name,
    moduleSlug: mapping.module,
    description: pattern.trigger,
    minEvidence: 4,
    weight: 1,
    lesson: {
      bodyMarkdown: pattern.lessonMarkdown,
      templateCode: pattern.templateCode,
      pitfallsMarkdown: pattern.pitfalls.map((p) => `- ${p}`).join("\n"),
      resources: dsaResources[pattern.slug] ?? [],
    },
    units: [
      {
        type: "trigger" as const,
        front: pattern.trigger,
        back: `Reach for ${pattern.name}.`,
      },
      {
        type: "template" as const,
        front: `Write the ${pattern.name} skeleton from memory.`,
        back: pattern.templateCode,
      },
      {
        type: "fact" as const,
        front: `${pattern.name}: typical time & space?`,
        back: `time ${pattern.complexity.time}, space ${pattern.complexity.space}`,
      },
      ...(pattern.pitfalls[0]
        ? [
            {
              type: "tradeoff" as const,
              front: `${pattern.name}: the classic pitfall?`,
              back: pattern.pitfalls.join(" "),
            },
          ]
        : []),
    ],
    exercises,
  }
})

export const dsaTrack: SeedTrack = {
  slug: "dsa",
  name: "Data Structures & Algorithms",
  kind: "mastery",
  blurb: "Solve unseen problems under time; pick the right structure.",
  modules,
  competencies,
}
