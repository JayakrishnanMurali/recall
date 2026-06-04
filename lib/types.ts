/**
 * Domain types for Recall, mirroring the data model in PRD §14. These are the
 * shared shapes used by seed data, Zustand stores, and (later) the Supabase
 * data layer. Kept deliberately framework-agnostic.
 */

export type Difficulty = "Easy" | "Medium" | "Hard"

export type RecallGrade = "Again" | "Hard" | "Good" | "Easy"

/** Struggle-ladder tiers (PRD §04). */
export type StruggleTier = "approach" | "nudge" | "hint" | "solution"

/** Session item provenance — why it's in today's queue (PRD §03). */
export type SessionItemReason = "review" | "new" | "weak" | "flashcard"

export type SessionItemStatus =
  | "pending"
  | "active"
  | "solved"
  | "skipped"
  | "deferred"

export type ErrorClass =
  | "TLE"
  | "WA"
  | "RE"
  | "CE"
  | "concept"
  | "complexity-miss"

export type FlashcardType = "trigger" | "template" | "complexity" | "pitfall"

export type Verdict =
  | "Accepted"
  | "Wrong Answer"
  | "Time Limit Exceeded"
  | "Runtime Error"
  | "Compile Error"
  | "Pending"

export interface Pattern {
  id: string
  name: string
  slug: string
  /** Concise authored lesson, markdown (PRD §06). */
  lessonMarkdown: string
  /** The canonical skeleton the user must be able to write blind. */
  templateCode: string
  /** "Signals in a problem that mean reach for this." */
  trigger: string
  complexity: { time: string; space: string }
  /** Computed mastery 0–100 (PRD §03 Pattern Engine). */
  mastery: number
  problemsSolved: number
  /** Authored common mistakes; grows from the Error Engine over time. */
  pitfalls: string[]
}

export interface Problem {
  id: string
  lcSlug: string
  lcQuestionId?: string
  title: string
  difficulty: Difficulty
  primaryPatternSlug: string
  topicTags: string[]
}

export interface Sheet {
  id: string
  name: string
  slug: string
  problemSlugs: string[]
  solvedCount: number
}

export interface SessionItem {
  id: string
  reason: SessionItemReason
  status: SessionItemStatus
  /** For problem items. */
  problemSlug?: string
  /** For flashcard items. */
  flashcardId?: string
  /** Human-readable reason line shown in the UI. */
  note?: string
}

export interface DailySession {
  id: string
  /** ISO date (YYYY-MM-DD). */
  date: string
  items: SessionItem[]
  completedCount: number
  status: "active" | "complete"
}

export interface Flashcard {
  id: string
  patternSlug: string
  type: FlashcardType
  front: string
  back: string
  dueCount?: number
}

export interface Pitfall {
  problemSlug: string
  patternSlug: string
  errorClass: ErrorClass
  detail: string
}

/** Aggregate dashboard figures (PRD §11 Stats). Computed server-side later. */
export interface DashboardStats {
  readiness: number
  streak: number
  unaidedPercent: number
  solved: number
  total: number
  patternMastery: { pattern: string; mastery: number }[]
  errorCounts: { class: ErrorClass; count: number }[]
}
