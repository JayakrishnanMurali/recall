import {
  createEmptyCard,
  fsrs,
  generatorParameters,
  Rating,
  type Card,
  type Grade,
} from "ts-fsrs"

export type RecallGradeLabel = "Again" | "Hard" | "Good" | "Easy"

const gradeToRating: Record<RecallGradeLabel, Grade> = {
  Again: Rating.Again,
  Hard: Rating.Hard,
  Good: Rating.Good,
  Easy: Rating.Easy,
}

export interface ReviewResult {
  /** The updated FSRS card to persist as `fsrs_state`. */
  card: Card
  /** Next review timestamp (ISO). */
  dueAt: string
  /** Days until the next review. */
  intervalDays: number
}

/**
 * Applies a recall grade to a card and returns the rescheduled state (FSRS-6 via
 * ts-fsrs, PRD §03). `existingState` is the stored `fsrs_state` jsonb (dates
 * arrive as ISO strings; ts-fsrs normalises them) or null for a brand-new card.
 */
export function reviewCard(
  existingState: unknown | null,
  grade: RecallGradeLabel,
  targetRetention = 0.9,
  now: Date = new Date(),
): ReviewResult {
  const scheduler = fsrs(
    generatorParameters({ request_retention: targetRetention, enable_fuzz: true }),
  )
  // Treat null / empty-object state as a brand-new card (seeded flashcard cards
  // start with fsrs_state = {}).
  const hasState =
    existingState !== null &&
    typeof existingState === "object" &&
    "due" in (existingState as Record<string, unknown>)
  const card: Card = hasState ? (existingState as Card) : createEmptyCard(now)
  const { card: next } = scheduler.next(card, now, gradeToRating[grade])
  const dueDate = new Date(next.due)
  const intervalDays = Math.max(
    0,
    Math.round((dueDate.getTime() - now.getTime()) / 86_400_000),
  )
  return { card: next, dueAt: dueDate.toISOString(), intervalDays }
}

/** Human-readable "next review" label from a day interval. */
export function formatInterval(intervalDays: number): string {
  if (intervalDays <= 0) return "later today"
  if (intervalDays === 1) return "tomorrow"
  if (intervalDays < 30) return `in ${intervalDays} days`
  if (intervalDays < 365) return `in ${Math.round(intervalDays / 30)} months`
  return `in ${(intervalDays / 365).toFixed(1)} years`
}
