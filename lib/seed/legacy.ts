/**
 * v2 authoring shapes for the DSA content sources (`patterns.ts`, `sheets.ts`).
 * These are no longer domain types — they exist only to type the hand-authored
 * DSA catalog that `content/dsa.ts` re-expresses into the v3 competency tree.
 */
import type { Difficulty } from "@/lib/types"

export interface Pattern {
  id: string
  name: string
  slug: string
  lessonMarkdown: string
  templateCode: string
  trigger: string
  complexity: { time: string; space: string }
  mastery: number
  problemsSolved: number
  pitfalls: string[]
}

export interface Problem {
  id?: string
  lcSlug: string
  lcQuestionId?: string
  title: string
  difficulty: Difficulty
  primaryPatternSlug: string
  topicTags: string[]
}

export interface Sheet {
  id?: string
  name: string
  slug: string
  problemSlugs: string[]
  solvedCount?: number
}
