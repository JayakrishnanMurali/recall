/**
 * Domain types for Recall v3 (PRD v3 §06/§12). The spine is the competency
 * graph: tracks → modules → competencies → knowledge units (FSRS cards) +
 * exercises (evidence). Readiness rolls up three tiers (competency → track →
 * company). DSA is one of eleven tracks; a DSA problem is one exercise kind.
 *
 * Kept framework-agnostic — shared by seed data, Zustand stores, and the
 * Supabase data layer.
 */

export type Difficulty = "Easy" | "Medium" | "Hard"

export type RecallGrade = "Again" | "Hard" | "Good" | "Easy"

/** Struggle-ladder tiers (PRD §04, carried from v2). */
export type StruggleTier = "approach" | "nudge" | "hint" | "solution"

/** `mastery` tracks get a 0–100 score; `signal` tracks (Resume, Networking,
 * Mocks) report completion/outcome instead. */
export type TrackKind = "mastery" | "signal"

/** The four phases of the 6-month plan (PRD §08). */
export type PlanPhase = "foundations" | "intermediate" | "advanced" | "execution"

/** Knowledge-unit types — the generalised flashcard (PRD §09). */
export type UnitType =
  | "concept"
  | "trigger"
  | "template"
  | "tradeoff"
  | "fact"
  | "story"

/** Ways to prove a competency (PRD §06). */
export type ExerciseKind =
  | "dsa-problem"
  | "design-prompt"
  | "machine-coding"
  | "drill"
  | "explain"
  | "behavioral"

export type AttemptVerdict =
  | "Accepted"
  | "WrongAnswer"
  | "TLE"
  | "RE"
  | "CE"
  | "Pending"
  | "Graded"
  | "Skipped"

/** Clipboard design/explanation/story verdict (PRD §04). */
export type GradeVerdict =
  | "no-hire"
  | "lean-no"
  | "lean-hire"
  | "hire"
  | "strong-hire"

/** Cross-track error classes (PRD §12 — adds design/story gaps over v2). */
export type ErrorClass =
  | "TLE"
  | "WA"
  | "RE"
  | "CE"
  | "concept"
  | "complexity-miss"
  | "design-gap"
  | "story-gap"

export type MockType = "coding" | "fe-design" | "sys-design" | "behavioral"

export type CompanyBand = "ready" | "close" | "out-of-reach"

// ── Graph spine ─────────────────────────────────────────────────────────────

export interface Track {
  id: string
  slug: string
  name: string
  kind: TrackKind
  /** "What it proves" — one line shown on the tracks board. */
  blurb: string
  position: number
}

export interface Module {
  id: string
  trackSlug: string
  slug: string
  name: string
  phase: PlanPhase
  position: number
}

/** The atom of value — a testable skill (PRD §06, replaces v2's Pattern). */
export interface Competency {
  id: string
  trackSlug: string
  moduleSlug?: string
  slug: string
  name: string
  description: string
  /** Evidence count required before the competency can be "ready". */
  minEvidence: number
  /** Intra-track coverage weight. */
  weight: number
  position: number
}

export interface Lesson {
  competencySlug: string
  /** Authored markdown that builds the schema. */
  bodyMarkdown: string
  /** DSA skeleton / machine-coding starter (Shiki-highlighted). */
  templateCode: string
  pitfallsMarkdown: string
}

/** FSRS-scheduled atom of memory (PRD §09). */
export interface KnowledgeUnit {
  id: string
  competencySlug: string
  type: UnitType
  front: string
  back: string
}

export interface Exercise {
  id: string
  competencySlug: string
  kind: ExerciseKind
  /** lc_slug for dsa-problem; synthetic slug otherwise. */
  slug: string
  title: string
  difficulty?: Difficulty
  promptMarkdown: string
  constraintsMarkdown: string
  /** DSA only: the LeetCode slug used for run/submit/sync. */
  refLcSlug?: string
  topicTags: string[]
  /** Timeline sizing input (minutes). */
  estimateMinutes: number
}

export interface Story {
  id: string
  competencySlug?: string
  title: string
  themes: string[]
  situation: string
  task: string
  action: string
  result: string
}

// ── Targets, plan, readiness ─────────────────────────────────────────────────

export type RoundType =
  | MockType
  | "phone-screen"
  | "machine-coding"
  | "values"
  | "hiring-manager"

export interface CompanyRound {
  name: string
  type: RoundType
}

export interface Company {
  id: string
  slug: string
  name: string
  /** Ordered interview rounds. */
  loop: CompanyRound[]
  /** trackSlug | competencySlug → weight 0..1 (the loop's emphasis vector). */
  weights: Record<string, number>
  /** trackSlug → min score; caps company readiness if unmet (PRD §07). */
  hardGates: Record<string, number>
  isTarget: boolean
  execution: boolean
}

export interface PhaseWindow {
  phase: PlanPhase
  startsOn: string
  endsOn: string
  /** trackSlug → emphasis weight for the phase. */
  focus: Record<string, number>
}

export interface Plan {
  id: string
  /** ISO date the 6-month goal lands. */
  goalDate: string
  targets: string[]
  phases: PhaseWindow[]
}

/** Tier-1 (PRD §07). */
export interface CompetencyMastery {
  competencySlug: string
  mastery: number
  evidenceCount: number
  unaidedPercent: number
  ready: boolean
}

/** Tier-3 (PRD §07). */
export interface CompanyReadiness {
  companySlug: string
  score: number
  band: CompanyBand
  /** The single weighted gap holding the score down, if any. */
  blocker: string | null
}

/** How well self-predictions match judged outcomes (PRD §07 — metacognition). */
export interface Calibration {
  /** Of the times you predicted success, the share that actually failed. */
  overconfidenceRate: number
  /** Of the times you predicted failure, the share that actually passed. */
  underconfidenceRate: number
  /** Predictions with a known outcome. */
  sampleSize: number
}

/** Top-level readiness rollup (PRD §07/§10). */
export interface ReadinessSnapshot {
  overall: number
  /** trackSlug → 0..100. */
  perTrack: Record<string, number>
  perCompany: CompanyReadiness[]
  competencies: CompetencyMastery[]
  unaidedPercent: number
  /** Overconfidence/underconfidence vs judged outcomes, or null pre-evidence. */
  calibration: Calibration | null
}

// ── Daily session (PRD §08/§11) ───────────────────────────────────────────────

/** Why an item is in tonight's queue (PRD §08). */
export type SessionItemReason =
  | "review"
  | "learn"
  | "weak"
  | "practice"
  | "longform"

/** What the item actually is — drives the open target. */
export type SessionItemKind =
  | "review"
  | "lesson"
  | "exercise"
  | "mock"
  | "drill"

export type SessionItemStatus =
  | "pending"
  | "active"
  | "solved"
  | "skipped"
  | "deferred"

export interface SessionItem {
  id: string
  reason: SessionItemReason
  kind: SessionItemKind
  status: SessionItemStatus
  /** cardId | competencyId | exerciseId | mockId, by kind. */
  refId: string | null
  /** For exercise/lesson items, the slug to open. */
  exerciseSlug?: string
  trackSlug: string
  estimateMinutes: number
  /** One-line "why tonight" reason shown in the UI. */
  note: string
  /** True for items added by "keep going" after the day's plan was completed —
   *  extra reps beyond the budget, not part of the core completable list. */
  bonus?: boolean
}

export interface DailySession {
  id: string
  /** ISO date (YYYY-MM-DD). */
  date: string
  minutesBudget: number
  items: SessionItem[]
  completedCount: number
  status: "active" | "complete"
}
