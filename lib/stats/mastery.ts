import "server-only"
import { fsrs, type Card } from "ts-fsrs"
import type { createSupabaseServiceClient } from "@/lib/supabase/server"

const gradeNum: Record<string, number> = { Again: 1, Hard: 2, Good: 3, Easy: 4 }

/** Difficulty coverage weights — solving Hards proves more than solving Easys. */
const difficultyWeight: Record<string, number> = { Easy: 1, Medium: 2, Hard: 3 }
/** Weighted coverage for full credit, but capped at what the pattern offers.
 *  ≈ four Mediums, or a Hard + a few Mediums. Easy-only solves barely move it. */
const COVERAGE_TARGET = 8

const scheduler = fsrs()

/**
 * Current FSRS retrievability (0..1) of a stored card. Returns null when the
 * card has no real schedule yet (e.g. fsrs_state '{}'). Defensive: never throws
 * into the stats pipeline.
 */
function retrievabilityOf(fsrsState: unknown, now: Date): number | null {
  if (
    !fsrsState ||
    typeof fsrsState !== "object" ||
    !("due" in (fsrsState as Record<string, unknown>)) ||
    !("stability" in (fsrsState as Record<string, unknown>))
  ) {
    return null
  }
  try {
    return scheduler.get_retrievability(fsrsState as Card, now, false) as number
  } catch {
    return null
  }
}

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
 * 0.35·difficulty-weighted-coverage + 0.25·avg-recall-grade + 0.2·unaided-rate +
 * 0.2·current-retention; 0 with no solves. The retention term means mastery
 * decays as cards go overdue (the forgetting curve the whole app is built on),
 * and coverage is weighted by difficulty so Easy-only farming can't max it out.
 */
export async function computeMastery(supabase: SupabaseClient): Promise<MasterySnapshot> {
  const now = new Date()
  const [{ data: patterns }, { data: problems }, { data: attempts }, { data: cards }] =
    await Promise.all([
      supabase.from("patterns").select("id, name, slug"),
      supabase.from("problems").select("id, primary_pattern_id, difficulty"),
      supabase.from("attempts").select("problem_id, verdict, unaided"),
      supabase
        .from("cards")
        .select("ref_id, last_grade, fsrs_state")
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
  const retentionByProblem = new Map(
    (cards ?? []).map((c) => [c.ref_id as string, retrievabilityOf(c.fsrs_state, now)]),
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

    // Difficulty-weighted coverage, measured against what the pattern actually
    // offers (capped at COVERAGE_TARGET) so Easy-only solves can't fill the bar.
    const solvedWeight = solved.reduce(
      (sum, p) => sum + (difficultyWeight[p.difficulty as string] ?? 1),
      0,
    )
    const availableWeight = problemsInPattern.reduce(
      (sum, p) => sum + (difficultyWeight[p.difficulty as string] ?? 1),
      0,
    )
    const coverageTarget = Math.min(COVERAGE_TARGET, availableWeight)
    const coverage = coverageTarget > 0 ? Math.min(1, solvedWeight / coverageTarget) : 0

    // Current retention: average FSRS retrievability across solved cards. Decays
    // toward 0 as reviews go overdue. Falls back to the recall grade when a card
    // has no usable schedule yet, so a fresh solve isn't unfairly penalised.
    const retentions = solved
      .map((p) => retentionByProblem.get(p.id))
      .filter((r): r is number => r !== null && r !== undefined)
    const retention = retentions.length
      ? retentions.reduce((a, b) => a + b, 0) / retentions.length
      : avgGrade / 4

    // Quality of the solves you DID make (0..1): recall grade, unaided rate, and
    // current retention.
    const quality = 0.4 * (avgGrade / 4) + 0.3 * unaidedRate + 0.3 * retention

    // Mastery = coverage GATED by quality (multiplicative), not an additive blend.
    // A couple of clean Easy solves give low coverage → low mastery, no matter how
    // clean. You need real breadth across difficulties AND quality to climb.
    const mastery = solved.length === 0 ? 0 : Math.round(coverage * quality * 100)
    return {
      id: pattern.id,
      name: pattern.name,
      slug: pattern.slug,
      mastery,
      solved: solved.length,
      ready: mastery >= 80 && solvedWeight >= 6,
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
