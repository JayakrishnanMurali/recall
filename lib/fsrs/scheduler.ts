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

/**
 * Previews the next interval for every grade (Anki-style hints under the grade
 * buttons), without committing the review.
 */
export function previewIntervals(
  existingState: unknown | null,
  targetRetention = 0.9,
  now: Date = new Date(),
): Record<RecallGradeLabel, string> {
  const scheduler = fsrs(generatorParameters({ request_retention: targetRetention }))
  const hasState =
    existingState !== null &&
    typeof existingState === "object" &&
    "due" in (existingState as Record<string, unknown>)
  const card: Card = hasState ? (existingState as Card) : createEmptyCard(now)
  const preview = scheduler.repeat(card, now)
  const labels: RecallGradeLabel[] = ["Again", "Hard", "Good", "Easy"]
  const ratings: Grade[] = [Rating.Again, Rating.Hard, Rating.Good, Rating.Easy]
  const out = {} as Record<RecallGradeLabel, string>
  labels.forEach((label, index) => {
    const due = new Date(preview[ratings[index]].card.due)
    out[label] = shortInterval(due.getTime() - now.getTime())
  })
  return out
}

/** Compact interval label from a millisecond delta (e.g. "10m", "1d", "3w"). */
function shortInterval(ms: number): string {
  const minutes = Math.round(ms / 60000)
  if (minutes < 60) return `${Math.max(1, minutes)}m`
  const hours = Math.round(minutes / 60)
  if (hours < 24) return `${hours}h`
  const days = Math.round(hours / 24)
  if (days < 7) return `${days}d`
  if (days < 30) return `${Math.round(days / 7)}w`
  if (days < 365) return `${Math.round(days / 30)}mo`
  return `${(days / 365).toFixed(1)}y`
}

/** Human-readable "next review" label from a day interval. */
export function formatInterval(intervalDays: number): string {
  if (intervalDays <= 0) return "later today"
  if (intervalDays === 1) return "tomorrow"
  if (intervalDays < 30) return `in ${intervalDays} days`
  if (intervalDays < 365) return `in ${Math.round(intervalDays / 30)} months`
  return `in ${(intervalDays / 365).toFixed(1)} years`
}
