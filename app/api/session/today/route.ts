import { NextResponse } from "next/server"
import { createSupabaseServerClient } from "@/lib/supabase/server"
import { composeSession, type ComposedItem } from "@/lib/session/compose"

function todayString(): string {
  return new Date().toISOString().slice(0, 10)
}

function isResolved(item: ComposedItem): boolean {
  return item.status === "solved" || item.status === "skipped"
}

/**
 * GET /api/session/today — composes (and persists on first hit) today's session
 * sized to tonight's MINUTES (PRD v3 §08/§11), reconciles solved items against
 * passing attempts + reviewed cards, and returns streak + unaided %.
 * Query: ?minutes=75&weekend=false (from the client's capacity settings).
 */
export async function GET(request: Request) {
  const url = new URL(request.url)
  const minutesBudget = Number(url.searchParams.get("minutes") ?? 75)
  const isWeekend = url.searchParams.get("weekend") === "true"

  const supabase = await createSupabaseServerClient()
  const today = todayString()

  let { data: session } = await supabase
    .from("sessions")
    .select("id, date, items, status, minutes_budget, completed_count")
    .eq("date", today)
    .maybeSingle()

  if (!session) {
    const items = await composeSession({ date: today, minutesBudget, isWeekend, introduceNew: true })
    const { data: inserted } = await supabase
      .from("sessions")
      .insert({ date: today, items, status: "active", completed_count: 0, minutes_budget: minutesBudget })
      .select("id, date, items, status, minutes_budget, completed_count")
      .maybeSingle()
    session = inserted ?? {
      id: "",
      date: today,
      items,
      status: "active",
      minutes_budget: minutesBudget,
      completed_count: 0,
    }
  } else if ((session.completed_count ?? 0) === 0) {
    // Nothing solved yet — re-compose so a capacity/track change made today takes
    // effect right away. introduceNew=false keeps it side-effect-free (no extra
    // new cards), and zero progress means nothing is lost. Once the first item is
    // solved, the day's plan locks until tomorrow.
    const items = await composeSession({ date: today, minutesBudget, isWeekend, introduceNew: false })
    await supabase
      .from("sessions")
      .update({ items, minutes_budget: minutesBudget })
      .eq("date", today)
    session = { ...session, items, minutes_budget: minutesBudget }
  }

  let items = (session.items as ComposedItem[]) ?? []

  // Reconcile exercise/drill items: solved if a passing attempt exists today.
  const pendingExerciseIds = items
    .filter((i) => (i.kind === "exercise" || i.kind === "drill") && i.refId && !isResolved(i))
    .map((i) => i.refId as string)
  if (pendingExerciseIds.length) {
    const { data: passed } = await supabase
      .from("attempts")
      .select("exercise_id, verdict")
      .in("verdict", ["Accepted", "Graded"])
      .gte("created_at", `${today}T00:00:00Z`)
      .in("exercise_id", pendingExerciseIds)
    const solvedIds = new Set((passed ?? []).map((a) => a.exercise_id))
    items = items.map((i) =>
      i.refId && solvedIds.has(i.refId) && !isResolved(i) ? { ...i, status: "solved" as const } : i,
    )
  }

  // Reconcile the flip-review item: solved once no KNOWLEDGE (unit) cards are due.
  // Due problem re-solves are separate exercise items, reconciled above.
  if (items.some((i) => i.kind === "review" && !isResolved(i))) {
    const { count } = await supabase
      .from("cards")
      .select("id", { count: "exact", head: true })
      .not("unit_id", "is", null)
      .lte("due_at", new Date().toISOString())
    if ((count ?? 0) === 0) {
      items = items.map((i) =>
        i.kind === "review" && !isResolved(i) ? { ...i, status: "solved" as const } : i,
      )
    }
  }

  const completedCount = items.filter((i) => i.status === "solved").length
  const sessionComplete = items.length > 0 && items.every(isResolved)
  await supabase
    .from("sessions")
    .update({ items, completed_count: completedCount, status: sessionComplete ? "complete" : "active" })
    .eq("date", today)

  // Enrich exercise items with title/difficulty for display.
  const exerciseIds = items
    .filter((i) => i.refId && (i.kind === "exercise" || i.kind === "drill" || i.kind === "lesson"))
    .map((i) => i.refId as string)
  const { data: exercises } = exerciseIds.length
    ? await supabase.from("exercises").select("id, title, difficulty").in("id", exerciseIds)
    : { data: [] }
  const exerciseById = new Map((exercises ?? []).map((e) => [e.id, e]))
  const enriched = items.map((i) => {
    const ex = i.refId ? exerciseById.get(i.refId) : undefined
    return {
      ...i,
      title: ex?.title ?? (i.kind === "review" ? "Due reviews" : i.note),
      difficulty: ex?.difficulty ?? null,
    }
  })

  const [streak, unaidedPercent] = await Promise.all([
    computeStreak(supabase, today, sessionComplete),
    computeUnaidedPercent(supabase),
  ])

  return NextResponse.json({
    date: today,
    minutesBudget: session.minutes_budget ?? minutesBudget,
    items: enriched,
    completedCount,
    total: items.length,
    status: sessionComplete ? "complete" : "active",
    streak,
    unaidedPercent,
  })
}

async function computeStreak(
  supabase: Awaited<ReturnType<typeof createSupabaseServerClient>>,
  today: string,
  todayComplete: boolean,
): Promise<number> {
  const { data } = await supabase
    .from("sessions")
    .select("date, status")
    .lte("date", today)
    .order("date", { ascending: false })
    .limit(120)
  let streak = 0
  let cursor = new Date(`${today}T00:00:00Z`)
  for (const row of data ?? []) {
    const expected = cursor.toISOString().slice(0, 10)
    if (row.date !== expected) break
    if (row.date === today && !todayComplete) {
      cursor = new Date(cursor.getTime() - 86_400_000)
      continue
    }
    if (row.status !== "complete") break
    streak++
    cursor = new Date(cursor.getTime() - 86_400_000)
  }
  return streak
}

async function computeUnaidedPercent(
  supabase: Awaited<ReturnType<typeof createSupabaseServerClient>>,
): Promise<number> {
  const { data } = await supabase
    .from("attempts")
    .select("unaided, verdict")
    .in("verdict", ["Accepted", "Graded"])
  const passed = data ?? []
  if (passed.length === 0) return 100
  return Math.round((passed.filter((a) => a.unaided).length / passed.length) * 100)
}
