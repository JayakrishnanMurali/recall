import type { DailySession } from "@/lib/types"

/**
 * A sample composed Today session (PRD §03 Session Engine): ~50% due reviews,
 * ~30% new, ~20% weak-pattern reinforcement, plus an interleaved flashcard.
 * Real composition lands with the Session Engine phase.
 */
export const seedSession: DailySession = {
  id: "session-today",
  date: "2026-06-04",
  status: "active",
  completedCount: 2,
  items: [
    {
      id: "si-1",
      reason: "review",
      status: "solved",
      problemSlug: "coin-change",
      note: "due · graded Good",
    },
    {
      id: "si-2",
      reason: "new",
      status: "solved",
      problemSlug: "valid-anagram",
      note: "AC unaided",
    },
    {
      id: "si-3",
      reason: "review",
      status: "active",
      problemSlug: "lru-cache",
      note: "due · retrievability 81%",
    },
    {
      id: "si-4",
      reason: "new",
      status: "pending",
      problemSlug: "course-schedule",
      note: "interleaved · Topological Sort",
    },
    {
      id: "si-5",
      reason: "flashcard",
      status: "pending",
      flashcardId: "fc-trigger-heap",
      note: "trigger card · Top-K Heap",
    },
  ],
}

/** Header summary figures shown in the topbar (PRD §11 app shell). */
export const seedHeaderSummary = {
  streak: 14,
  unaidedPercent: 78,
}
