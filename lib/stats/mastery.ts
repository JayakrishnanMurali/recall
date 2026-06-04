import "server-only"
import type { createSupabaseServiceClient } from "@/lib/supabase/server"

const gradeNum: Record<string, number> = { Again: 1, Hard: 2, Good: 3, Easy: 4 }

export interface PatternMasteryEntry {
  id: string
  name: string
  slug: string
  mastery: number
  solved: number
  ready: boolean
}

export interface MasterySnapshot {
  patterns: PatternMasteryEntry[]
  bySlug: Map<string, PatternMasteryEntry>
  solvedProblemIds: Set<string>
  unaidedPercent: number
  avgMastery: number
}

type SupabaseClient = ReturnType<typeof createSupabaseServiceClient>

/**
 * Single source of truth for pattern mastery + readiness inputs (PRD §03), so
 * the dashboard, sheets, and pattern pages never disagree. Mastery per pattern =
 * 0.4·solved-coverage + 0.3·avg-recall-grade + 0.3·unaided-rate; 0 with no solves.
 */
export async function computeMastery(supabase: SupabaseClient): Promise<MasterySnapshot> {
  const [{ data: patterns }, { data: problems }, { data: attempts }, { data: cards }] =
    await Promise.all([
      supabase.from("patterns").select("id, name, slug"),
      supabase.from("problems").select("id, primary_pattern_id"),
      supabase.from("attempts").select("problem_id, verdict, unaided"),
      supabase
        .from("cards")
        .select("ref_id, last_grade")
        .eq("ref_type", "problem"),
    ])

  const accepted = (attempts ?? []).filter((a) => a.verdict === "Accepted")
  const solvedProblemIds = new Set(accepted.map((a) => a.problem_id))
  const patternOfProblem = new Map(
    (problems ?? []).map((p) => [p.id, p.primary_pattern_id]),
  )
  const lastGradeByProblem = new Map(
    (cards ?? []).map((c) => [c.ref_id as string, c.last_grade as string | null]),
  )

  const unaidedPercent =
    accepted.length === 0
      ? 100
      : Math.round((accepted.filter((a) => a.unaided).length / accepted.length) * 100)

  const entries: PatternMasteryEntry[] = (patterns ?? []).map((pattern) => {
    const problemsInPattern = (problems ?? []).filter(
      (p) => p.primary_pattern_id === pattern.id,
    )
    const solved = problemsInPattern.filter((p) => solvedProblemIds.has(p.id))
    const acceptedInPattern = accepted.filter(
      (a) => patternOfProblem.get(a.problem_id) === pattern.id,
    )
    const grades = problemsInPattern
      .map((p) => lastGradeByProblem.get(p.id))
      .filter((g): g is string => Boolean(g))
      .map((g) => gradeNum[g] ?? 0)
    const avgGrade = grades.length ? grades.reduce((a, b) => a + b, 0) / grades.length : 0
    const unaidedRate = acceptedInPattern.length
      ? acceptedInPattern.filter((a) => a.unaided).length / acceptedInPattern.length
      : 0
    const mastery =
      solved.length === 0
        ? 0
        : Math.round(
            0.4 * Math.min(1, solved.length / 5) * 100 +
              0.3 * (avgGrade / 4) * 100 +
              0.3 * unaidedRate * 100,
          )
    return {
      id: pattern.id,
      name: pattern.name,
      slug: pattern.slug,
      mastery,
      solved: solved.length,
      ready: mastery >= 80 && solved.length >= 5,
    }
  })

  const avgMastery = entries.length
    ? entries.reduce((sum, p) => sum + p.mastery, 0) / entries.length
    : 0

  return {
    patterns: entries,
    bySlug: new Map(entries.map((entry) => [entry.slug, entry])),
    solvedProblemIds,
    unaidedPercent,
    avgMastery,
  }
}
