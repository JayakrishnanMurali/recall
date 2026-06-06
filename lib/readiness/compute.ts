/**
 * Pure readiness math (PRD v3 §07) — no DB, fully unit-testable. Three tiers:
 * competency mastery → track readiness → company readiness. The orchestrator in
 * ./index.ts feeds these from Supabase rows.
 */
import type {
  Calibration,
  CompanyBand,
  CompanyReadiness,
  CompetencyMastery,
  Difficulty,
} from "@/lib/types"

const difficultyWeight: Record<string, number> = { Easy: 1, Medium: 1.5, Hard: 2 }

/** One piece of evidence (a passing attempt) toward a competency. */
export interface EvidenceAttempt {
  exerciseSlug: string
  difficulty?: Difficulty | null
  unaided: boolean
  /** Highest struggle tier used on this attempt, if any. */
  hintLevel?: string | null
  /** 0..1 quality of the attempt (DSA accepted = 1; design/story from verdict). */
  gradeScore: number
}

export interface CompetencyInput {
  slug: string
  minEvidence: number
  weight: number
  evidence: EvidenceAttempt[]
  /** Backing cards' current FSRS retrievability (0..1) or null if unscheduled. */
  cardRetrievabilities: (number | null)[]
  /** Backing cards' last grade as 1..4, for fallback when unscheduled. */
  cardLastGrades: number[]
}

// ── Tier 1: competency mastery ───────────────────────────────────────────────
export function computeCompetencyMastery(input: CompetencyInput): CompetencyMastery {
  const { evidence } = input
  const evidenceCount = new Set(evidence.map((e) => e.exerciseSlug)).size

  if (evidenceCount === 0) {
    return {
      competencySlug: input.slug,
      mastery: 0,
      evidenceCount: 0,
      unaidedPercent: 100,
      ready: false,
    }
  }

  // Difficulty-weighted coverage against the evidence target (caps Easy farming).
  const evidenceWeight = evidence.reduce(
    (sum, e) => sum + (e.difficulty ? difficultyWeight[e.difficulty] ?? 1 : 1),
    0,
  )
  const coverage = Math.min(1, evidenceWeight / Math.max(1, input.minEvidence))

  // Recall: avg FSRS retrievability; fall back to avg last-grade when unscheduled.
  const retrs = input.cardRetrievabilities.filter((r): r is number => r != null)
  const gradeQuality =
    evidence.reduce((sum, e) => sum + e.gradeScore, 0) / evidence.length
  const recall = retrs.length
    ? retrs.reduce((a, b) => a + b, 0) / retrs.length
    : input.cardLastGrades.length
      ? input.cardLastGrades.reduce((a, b) => a + b, 0) / input.cardLastGrades.length / 4
      : gradeQuality

  const unaidedRate = evidence.filter((e) => e.unaided).length / evidence.length

  // Peeked solutions are weak evidence — drag mastery down (PRD §07).
  const peeked = evidence.filter(
    (e) => e.hintLevel === "hint" || e.hintLevel === "solution",
  ).length
  const strugglePenalty = 0.3 * (peeked / evidence.length)

  const quality = 0.4 * recall + 0.3 * gradeQuality + 0.3 * unaidedRate
  const mastery = Math.round(coverage * quality * (1 - strugglePenalty) * 100)

  return {
    competencySlug: input.slug,
    mastery,
    evidenceCount,
    unaidedPercent: Math.round(unaidedRate * 100),
    ready: mastery >= 80 && evidenceCount >= input.minEvidence,
  }
}

// ── Tier 2: track readiness ──────────────────────────────────────────────────
export interface TrackCompetency {
  mastery: number
  weight: number
  ready: boolean
}

/**
 * Coverage-weighted track score with a GAP PENALTY: a strong sub-area can't mask
 * a fatal gap (PRD §07 — "graphs 90 / DP 10" must not read as a healthy 50). The
 * weighted average is multiplied by (readyCount / total)^0.5.
 */
export function computeTrackReadiness(competencies: TrackCompetency[]): number {
  if (competencies.length === 0) return 0
  const totalWeight = competencies.reduce((s, c) => s + c.weight, 0) || 1
  const weightedAvg =
    competencies.reduce((s, c) => s + c.mastery * c.weight, 0) / totalWeight
  const readyFraction =
    competencies.filter((c) => c.ready).length / competencies.length
  const coverageFactor = Math.sqrt(Math.max(readyFraction, 0.15)) // floor so an early track isn't fully zeroed
  return Math.round(weightedAvg * coverageFactor)
}

// ── Calibration (PRD §07 — metacognition) ─────────────────────────────────────
/** One prediction→outcome pair: did you expect success, and did it happen? */
export interface CalibrationEvent {
  predicted: boolean
  actual: boolean
}

/** Compares pre-verdict self-predictions to the judged outcomes. Null until
 *  there's at least one prediction to score. */
export function computeCalibration(events: CalibrationEvent[]): Calibration | null {
  if (events.length === 0) return null
  const predictedPass = events.filter((e) => e.predicted)
  const predictedFail = events.filter((e) => !e.predicted)
  const pct = (n: number, d: number) => (d ? Math.round((n / d) * 100) : 0)
  return {
    overconfidenceRate: pct(predictedPass.filter((e) => !e.actual).length, predictedPass.length),
    underconfidenceRate: pct(predictedFail.filter((e) => e.actual).length, predictedFail.length),
    sampleSize: events.length,
  }
}

// ── Tier 3: company readiness ─────────────────────────────────────────────────
export interface CompanyInput {
  slug: string
  /** trackSlug → 0..1 weight (the loop's emphasis vector). */
  weights: Record<string, number>
  /** trackSlug → min score; caps readiness if unmet. */
  hardGates: Record<string, number>
}

function bandFor(score: number): CompanyBand {
  if (score >= 80) return "ready"
  if (score >= 60) return "close"
  return "out-of-reach"
}

export function computeCompanyReadiness(
  company: CompanyInput,
  trackScores: Record<string, number>,
): CompanyReadiness {
  const entries = Object.entries(company.weights).filter(([t]) => t in trackScores)
  const totalWeight = entries.reduce((s, [, w]) => s + w, 0) || 1
  const raw = Math.round(
    entries.reduce((s, [track, w]) => s + (trackScores[track] ?? 0) * w, 0) / totalWeight,
  )

  // Hard gates CAP the score (never average away a missing essential), PRD §07.
  let score = raw
  let gateBlocker: string | null = null
  let worstGateDeficit = 0
  for (const [track, min] of Object.entries(company.hardGates)) {
    const trackScore = trackScores[track] ?? 0
    if (trackScore < min) {
      score = Math.min(score, trackScore)
      const deficit = min - trackScore
      if (deficit > worstGateDeficit) {
        worstGateDeficit = deficit
        gateBlocker = track
      }
    }
  }

  // Blocker: the gated track if any, else the highest-weighted track furthest below 80.
  let blocker: string | null = gateBlocker
  if (!blocker && score < 80) {
    let worstImpact = -1
    for (const [track, w] of entries) {
      const impact = (80 - (trackScores[track] ?? 0)) * w
      if (impact > worstImpact) {
        worstImpact = impact
        blocker = track
      }
    }
  }

  return { companySlug: company.slug, score, band: bandFor(score), blocker }
}
