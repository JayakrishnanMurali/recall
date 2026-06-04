import "server-only"
import { randomUUID } from "node:crypto"
import { createSupabaseServiceClient } from "@/lib/supabase/server"

export type SessionReason = "review" | "new" | "weak" | "flashcard"
export type SessionItemStatus =
  | "pending"
  | "active"
  | "solved"
  | "skipped"
  | "deferred"

export interface ComposedItem {
  id: string
  reason: SessionReason
  status: SessionItemStatus
  problemId: string | null
  problemSlug: string | null
  flashcardId?: string | null
  flashcardFront?: string | null
  note: string
}

export interface ComposeOptions {
  activeSheetSlug: string
  size: number
  ratio: [number, number, number] // [review, new, weak] percentages
}

interface SheetProblem {
  id: string
  slug: string
  patternId: string | null
  patternName: string
  position: number
}

/**
 * Composes today's session (PRD §03): ~50% due reviews (most-overdue first),
 * ~30% interleaved new from the active sheet, ~20% weak-pattern reinforcement,
 * with prior-day skips requeued to the front and backfill so the session always
 * reaches `size`.
 */
export async function composeSession(
  options: ComposeOptions,
): Promise<ComposedItem[]> {
  const supabase = createSupabaseServiceClient()
  const { activeSheetSlug, size } = options

  const { data: sheet } = await supabase
    .from("sheets")
    .select("id")
    .eq("slug", activeSheetSlug)
    .maybeSingle()
  if (!sheet) return []

  const { data: rows } = await supabase
    .from("sheet_problems")
    .select("position, problems(id, lc_slug, primary_pattern_id)")
    .eq("sheet_id", sheet.id)
    .order("position")

  const { data: patterns } = await supabase.from("patterns").select("id, name")
  const patternName = new Map((patterns ?? []).map((p) => [p.id, p.name]))

  const sheetProblems: SheetProblem[] = (rows ?? [])
    .map((row) => {
      const problem = row.problems as unknown as {
        id: string
        lc_slug: string
        primary_pattern_id: string | null
      } | null
      if (!problem) return null
      return {
        id: problem.id,
        slug: problem.lc_slug,
        patternId: problem.primary_pattern_id,
        patternName: problem.primary_pattern_id
          ? patternName.get(problem.primary_pattern_id) ?? "Pattern"
          : "Pattern",
        position: row.position,
      }
    })
    .filter((value): value is SheetProblem => value !== null)

  const problemIds = sheetProblems.map((problem) => problem.id)
  const { data: cards } = await supabase
    .from("cards")
    .select("ref_id, due_at, last_grade")
    .eq("ref_type", "problem")
    .in("ref_id", problemIds.length ? problemIds : ["00000000-0000-0000-0000-000000000000"])

  const cardByProblem = new Map(
    (cards ?? []).map((card) => [card.ref_id as string, card]),
  )
  const now = Date.now()

  // Pattern strength = number of cards per pattern (for weak ranking).
  const solvedByPattern = new Map<string, number>()
  for (const card of cards ?? []) {
    const problem = sheetProblems.find((p) => p.id === card.ref_id)
    if (problem?.patternId) {
      solvedByPattern.set(
        problem.patternId,
        (solvedByPattern.get(problem.patternId) ?? 0) + 1,
      )
    }
  }

  const dueProblems = sheetProblems
    .filter((problem) => {
      const card = cardByProblem.get(problem.id)
      return card?.due_at && new Date(card.due_at).getTime() <= now
    })
    .sort((a, b) => {
      const aDue = new Date(cardByProblem.get(a.id)!.due_at as string).getTime()
      const bDue = new Date(cardByProblem.get(b.id)!.due_at as string).getTime()
      return aDue - bDue // most overdue first ≈ lowest retrievability
    })

  const weakProblems = sheetProblems
    .filter((problem) => {
      const card = cardByProblem.get(problem.id)
      return card && (card.last_grade === "Again" || card.last_grade === "Hard")
    })
    .sort(
      (a, b) =>
        (solvedByPattern.get(a.patternId ?? "") ?? 0) -
        (solvedByPattern.get(b.patternId ?? "") ?? 0),
    )

  const newProblems = interleaveByPattern(
    sheetProblems.filter((problem) => !cardByProblem.has(problem.id)),
  )

  // Prior-day skips → requeue to the front.
  const { data: priorSessions } = await supabase
    .from("sessions")
    .select("items, date")
    .order("date", { ascending: false })
    .limit(1)
  const skippedSlugs = new Set<string>()
  for (const item of (priorSessions?.[0]?.items as ComposedItem[] | undefined) ?? []) {
    if (item.status === "skipped" && item.problemSlug) skippedSlugs.add(item.problemSlug)
  }
  const requeued = sheetProblems.filter((problem) => skippedSlugs.has(problem.slug))

  // Due flashcards are interleaved into the same session (PRD §03/§06). Reserve
  // ~15% of the slots for them when any are due.
  const { data: dueFlashCards } = await supabase
    .from("cards")
    .select("ref_id, due_at")
    .eq("ref_type", "flashcard")
    .lte("due_at", new Date().toISOString())
    .order("due_at", { ascending: true })
  const flashTarget = (dueFlashCards ?? []).length
    ? Math.min((dueFlashCards ?? []).length, Math.max(1, Math.round(size * 0.15)))
    : 0
  const problemSlots = Math.max(1, size - flashTarget)

  // ── Assemble problems, respecting the problem slots + dedup ──
  const chosen: ComposedItem[] = []
  const used = new Set<string>()
  const add = (problem: SheetProblem, reason: SessionReason, note: string) => {
    if (chosen.length >= problemSlots || used.has(problem.id)) return
    used.add(problem.id)
    chosen.push({
      id: randomUUID(),
      reason,
      status: "pending",
      problemId: problem.id,
      problemSlug: problem.slug,
      note,
    })
  }
  const addMany = (
    list: SheetProblem[],
    reason: SessionReason,
    max: number,
    note: (p: SheetProblem) => string,
  ) => {
    let added = 0
    for (const problem of list) {
      if (added >= max || chosen.length >= problemSlots) break
      const before = chosen.length
      add(problem, reason, note(problem))
      if (chosen.length > before) added++
    }
  }

  const dueTarget = Math.round((problemSlots * options.ratio[0]) / 100)
  const weakTarget = Math.round((problemSlots * options.ratio[2]) / 100)

  addMany(requeued, "weak", problemSlots, () => "requeued — skipped earlier")
  addMany(dueProblems, "review", dueTarget, () => "due for review")
  addMany(weakProblems, "weak", weakTarget, (p) => `weak · ${p.patternName}`)
  addMany(newProblems, "new", problemSlots, (p) => `interleaved · ${p.patternName}`)
  // Backfill any shortfall (e.g. nothing due on day one).
  addMany(dueProblems, "review", problemSlots, () => "due for review")
  addMany(newProblems, "new", problemSlots, (p) => `interleaved · ${p.patternName}`)

  // Append due flashcards as interleaved session items.
  if (flashTarget > 0) {
    const flashIds = (dueFlashCards ?? []).slice(0, flashTarget).map((c) => c.ref_id)
    const { data: flashRows } = await supabase
      .from("flashcards")
      .select("id, front, type, patterns(name)")
      .in("id", flashIds)
    const flashById = new Map((flashRows ?? []).map((f) => [f.id, f]))
    for (const cardRow of (dueFlashCards ?? []).slice(0, flashTarget)) {
      const flashcard = flashById.get(cardRow.ref_id)
      if (!flashcard) continue
      const pattern = flashcard.patterns as unknown as { name: string } | null
      chosen.push({
        id: randomUUID(),
        reason: "flashcard",
        status: "pending",
        problemId: null,
        problemSlug: null,
        flashcardId: flashcard.id,
        flashcardFront: flashcard.front,
        note: `${flashcard.type} · ${pattern?.name ?? "flashcard"}`,
      })
    }
  }

  return chosen
}

/** Round-robin across patterns so consecutive new items differ in pattern. */
function interleaveByPattern(problems: SheetProblem[]): SheetProblem[] {
  const groups = new Map<string, SheetProblem[]>()
  for (const problem of problems) {
    const key = problem.patternId ?? "none"
    if (!groups.has(key)) groups.set(key, [])
    groups.get(key)!.push(problem)
  }
  const buckets = [...groups.values()]
  const result: SheetProblem[] = []
  let index = 0
  while (result.length < problems.length) {
    const bucket = buckets[index % buckets.length]
    const next = bucket.shift()
    if (next) result.push(next)
    index++
    if (buckets.every((b) => b.length === 0)) break
  }
  return result
}
