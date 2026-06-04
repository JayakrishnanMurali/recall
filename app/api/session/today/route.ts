import { NextResponse } from "next/server"
import { createSupabaseServiceClient } from "@/lib/supabase/server"
import { composeSession, type ComposedItem } from "@/lib/session/compose"

function todayString(): string {
  return new Date().toISOString().slice(0, 10)
}

function isResolved(item: ComposedItem): boolean {
  return item.status === "solved" || item.status === "skipped"
}

/**
 * GET /api/session/today — returns (composing + persisting on first hit) today's
 * session, reconciles solved items against Accepted attempts, and computes the
 * streak + unaided %.
 */
export async function GET(request: Request) {
  const url = new URL(request.url)
  const activeSheetSlug = url.searchParams.get("sheet") ?? "neetcode-150"
  const size = Number(url.searchParams.get("size") ?? 5)
  const ratio: [number, number, number] = [
    Number(url.searchParams.get("review") ?? 50),
    Number(url.searchParams.get("new") ?? 30),
    Number(url.searchParams.get("weak") ?? 20),
  ]

  const supabase = createSupabaseServiceClient()
  const today = todayString()

  let { data: session } = await supabase
    .from("sessions")
    .select("id, date, items, status")
    .eq("date", today)
    .maybeSingle()

  if (!session) {
    const items = await composeSession({ activeSheetSlug, size, ratio })
    const { data: inserted } = await supabase
      .from("sessions")
      .insert({ date: today, items, status: "active", completed_count: 0 })
      .select("id, date, items, status")
      .maybeSingle()
    session = inserted ?? { id: "", date: today, items, status: "active" }
  }

  let items = (session.items as ComposedItem[]) ?? []

  // Reconcile: mark items solved if an Accepted attempt exists since midnight.
  const pendingProblemIds = items
    .filter((item) => item.problemId && !isResolved(item))
    .map((item) => item.problemId as string)
  if (pendingProblemIds.length) {
    const { data: accepted } = await supabase
      .from("attempts")
      .select("problem_id")
      .eq("verdict", "Accepted")
      .gte("created_at", `${today}T00:00:00Z`)
      .in("problem_id", pendingProblemIds)
    const solvedIds = new Set((accepted ?? []).map((a) => a.problem_id))
    let changed = false
    items = items.map((item) => {
      if (item.problemId && solvedIds.has(item.problemId) && !isResolved(item)) {
        changed = true
        return { ...item, status: "solved" as const }
      }
      return item
    })
    if (changed) {
      const allResolved = items.every(isResolved)
      await supabase
        .from("sessions")
        .update({
          items,
          completed_count: items.filter((i) => i.status === "solved").length,
          status: allResolved ? "complete" : "active",
        })
        .eq("date", today)
    }
  }

  // Reconcile flashcards: a due flashcard whose card has been pushed into the
  // future was reviewed today → mark solved.
  const pendingFlashIds = items
    .filter((item) => item.flashcardId && !isResolved(item))
    .map((item) => item.flashcardId as string)
  if (pendingFlashIds.length) {
    const { data: flashCards } = await supabase
      .from("cards")
      .select("ref_id, due_at")
      .eq("ref_type", "flashcard")
      .in("ref_id", pendingFlashIds)
    const reviewed = new Set(
      (flashCards ?? [])
        .filter((c) => c.due_at && new Date(c.due_at).getTime() > Date.now())
        .map((c) => c.ref_id),
    )
    if (reviewed.size) {
      items = items.map((item) =>
        item.flashcardId && reviewed.has(item.flashcardId) && !isResolved(item)
          ? { ...item, status: "solved" as const }
          : item,
      )
      const allResolved = items.every(isResolved)
      await supabase
        .from("sessions")
        .update({
          items,
          completed_count: items.filter((i) => i.status === "solved").length,
          status: allResolved ? "complete" : "active",
        })
        .eq("date", today)
    }
  }

  // Enrich with display fields.
  const ids = items.map((item) => item.problemId).filter(Boolean) as string[]
  const { data: problems } = ids.length
    ? await supabase
        .from("problems")
        .select("id, title, difficulty, primary_pattern_id, patterns(name)")
        .in("id", ids)
    : { data: [] }
  const byId = new Map((problems ?? []).map((p) => [p.id, p]))
  const enriched = items.map((item) => {
    const problem = item.problemId ? byId.get(item.problemId) : undefined
    const pattern = problem?.patterns as unknown as { name: string } | null
    return {
      ...item,
      title: problem?.title ?? item.flashcardFront ?? item.problemSlug ?? "Unknown",
      difficulty: problem?.difficulty ?? null,
      patternName: pattern?.name ?? null,
    }
  })

  const completedCount = items.filter((item) => item.status === "solved").length
  const total = items.length
  const sessionComplete = total > 0 && items.every(isResolved)

  const [streak, unaidedPercent] = await Promise.all([
    computeStreak(supabase, today, sessionComplete),
    computeUnaidedPercent(supabase),
  ])

  return NextResponse.json({
    date: today,
    items: enriched,
    completedCount,
    total,
    status: sessionComplete ? "complete" : "active",
    streak,
    unaidedPercent,
  })
}

async function computeStreak(
  supabase: ReturnType<typeof createSupabaseServiceClient>,
  today: string,
  todayComplete: boolean,
): Promise<number> {
  const { data } = await supabase
    .from("sessions")
    .select("date, status")
    .lte("date", today)
    .order("date", { ascending: false })
    .limit(120)
  const rows = data ?? []
  let streak = 0
  let cursor = new Date(`${today}T00:00:00Z`)
  for (const row of rows) {
    const expected = cursor.toISOString().slice(0, 10)
    if (row.date !== expected) break
    if (row.date === today && !todayComplete) {
      cursor = new Date(cursor.getTime() - 86_400_000)
      continue // today not done yet — don't break the prior streak
    }
    if (row.status !== "complete") break
    streak++
    cursor = new Date(cursor.getTime() - 86_400_000)
  }
  return streak
}

async function computeUnaidedPercent(
  supabase: ReturnType<typeof createSupabaseServiceClient>,
): Promise<number> {
  const { data } = await supabase
    .from("attempts")
    .select("unaided, verdict")
    .eq("verdict", "Accepted")
  const accepted = data ?? []
  if (accepted.length === 0) return 100
  const unaided = accepted.filter((a) => a.unaided).length
  return Math.round((unaided / accepted.length) * 100)
}
