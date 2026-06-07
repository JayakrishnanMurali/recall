import "server-only"
import type { createSupabaseServerClient } from "@/lib/supabase/server"
import type { ExerciseKind, MockType } from "@/lib/types"

type SupabaseClient = Awaited<ReturnType<typeof createSupabaseServerClient>>

export interface MockPlanItem {
  slug: string
  title: string
  difficulty: string | null
  kind: ExerciseKind
}

/** Mock type → which exercises make up its questions. */
const TYPE_SOURCE: Record<MockType, { kind: ExerciseKind; track?: string }> = {
  coding: { kind: "dsa-problem" },
  "fe-design": { kind: "design-prompt", track: "frontend-system-design" },
  "sys-design": { kind: "design-prompt", track: "general-system-design" },
  behavioral: { kind: "behavioral" },
}

const DIFFICULTY_RANK: Record<string, number> = { Easy: 0, Medium: 1, Hard: 2 }

/** Fisher–Yates shuffle (server-side; randomness is fine in route handlers). */
function shuffle<T>(items: T[]): T[] {
  const out = [...items]
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[out[i], out[j]] = [out[j], out[i]]
  }
  return out
}

interface ExerciseRow {
  id: string
  slug: string
  title: string
  difficulty: string | null
  kind: ExerciseKind
  competency_id: string
  competencies: { tracks: { slug: string } | null } | null
}

/**
 * Picks the questions for a mock (PRD v3 §07): `count` exercises of the type's
 * kind/track, preferring unsolved ones, one per competency where possible, and —
 * for coding — laddered Easy→Medium→Hard so a short mock spans difficulty. Used
 * at mock-creation time and frozen into the mock's plan so it's stable across
 * runner reloads.
 */
export async function pickMockPlan(
  supabase: SupabaseClient,
  type: MockType,
  count: number,
): Promise<MockPlanItem[]> {
  const source = TYPE_SOURCE[type]
  const n = Math.max(1, Math.min(4, Math.round(count)))

  const { data: exercises } = await supabase
    .from("exercises")
    .select("id, slug, title, difficulty, kind, competency_id, competencies(tracks(slug))")
    .eq("kind", source.kind)

  let pool = ((exercises ?? []) as unknown as ExerciseRow[]).filter((e) =>
    source.track ? e.competencies?.tracks?.slug === source.track : true,
  )

  const { data: passedRows } = await supabase
    .from("attempts")
    .select("exercise_id, verdict")
    .in("verdict", ["Accepted", "Graded"])
  const passed = new Set((passedRows ?? []).map((a) => a.exercise_id as string))

  // Shuffle so each mock pulls a DIFFERENT set (otherwise the unsolved-first,
  // difficulty-ordered pick is deterministic and repeats every time).
  pool = shuffle(pool)

  // Order: coding ladders by difficulty (stable over the shuffle, so questions
  // still go Easy→Hard but vary within a difficulty); others keep shuffled order.
  if (type === "coding") {
    pool = [...pool].sort(
      (a, b) =>
        (DIFFICULTY_RANK[a.difficulty ?? "Medium"] ?? 1.5) -
        (DIFFICULTY_RANK[b.difficulty ?? "Medium"] ?? 1.5),
    )
  }

  // Prefer unsolved, then one-per-competency, filling from the rest if short.
  const chosen: ExerciseRow[] = []
  const usedCompetencies = new Set<string>()
  const consider = (predicate: (e: ExerciseRow) => boolean) => {
    for (const e of pool) {
      if (chosen.length >= n) break
      if (chosen.includes(e)) continue
      if (predicate(e)) {
        chosen.push(e)
        usedCompetencies.add(e.competency_id)
      }
    }
  }
  consider((e) => !passed.has(e.id) && !usedCompetencies.has(e.competency_id)) // fresh, new competency
  consider((e) => !passed.has(e.id)) // any fresh
  consider(() => true) // backfill (already solved) if still short

  return chosen.slice(0, n).map((e) => ({
    slug: e.slug,
    title: e.title,
    difficulty: e.difficulty,
    kind: e.kind,
  }))
}
