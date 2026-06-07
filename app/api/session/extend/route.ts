import { randomUUID } from "node:crypto"
import { NextResponse } from "next/server"
import { createSupabaseServerClient } from "@/lib/supabase/server"
import { composeSession, type ComposedItem } from "@/lib/session/compose"

function todayString(): string {
  return new Date().toISOString().slice(0, 10)
}

function isWeekendToday(): boolean {
  const day = new Date().getDay()
  return day === 0 || day === 6
}

/**
 * POST /api/session/extend — the "keep going" round (PRD §08/§11). After the
 * day's planned set is done and the candidate still has appetite, append a few
 * EXTRA practice reps beyond the minutes budget: fresh DSA/practice picks the day
 * hasn't already covered, composed in `bonus` mode (no new cards, no reviews, no
 * due re-solves). When practice is exhausted, fall back to suggesting a mock —
 * the highest-signal extra. Extras carry a `bonus` flag and re-open the session.
 */
export async function POST() {
  const supabase = await createSupabaseServerClient()
  const today = todayString()

  const { data: session } = await supabase
    .from("sessions")
    .select("items, minutes_budget")
    .eq("date", today)
    .maybeSingle()
  if (!session) return NextResponse.json({ error: "NO_SESSION" }, { status: 404 })

  const items = (session.items as ComposedItem[]) ?? []

  // Never re-offer an exercise/lesson already in today's queue (solved or not).
  const excludeExerciseIds = items
    .filter((i) => i.refId && (i.kind === "exercise" || i.kind === "drill" || i.kind === "lesson"))
    .map((i) => i.refId as string)

  const bonus = await composeSession({
    date: today,
    minutesBudget: session.minutes_budget ?? 75,
    isWeekend: isWeekendToday(),
    introduceNew: false,
    mode: "bonus",
    excludeExerciseIds,
    bonusCount: 3,
  })

  const additions: ComposedItem[] = [...bonus]

  // Practice exhausted → offer a mock instead (unless one's already pending).
  if (additions.length === 0) {
    const hasPendingMock = items.some(
      (i) => i.kind === "mock" && i.status !== "solved" && i.status !== "skipped",
    )
    if (!hasPendingMock) {
      additions.push({
        id: randomUUID(),
        reason: "practice",
        kind: "mock",
        status: "pending",
        refId: null,
        trackSlug: "mock-interviews",
        estimateMinutes: 45,
        note: "run a timed mock · highest-signal extra",
        bonus: true,
      })
    }
  }

  if (additions.length === 0) {
    return NextResponse.json({ added: 0, exhausted: true })
  }

  const nextItems = [...items, ...additions]
  await supabase
    .from("sessions")
    .update({ items: nextItems, status: "active" })
    .eq("date", today)

  return NextResponse.json({ added: additions.length })
}
