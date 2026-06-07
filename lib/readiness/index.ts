import "server-only"
import { fsrs, type Card } from "ts-fsrs"
import type { createSupabaseServiceClient } from "@/lib/supabase/server"
import type {
  CompanyReadiness,
  CompetencyMastery,
  GradeVerdict,
  ReadinessSnapshot,
} from "@/lib/types"
import {
  computeCalibration,
  computeCompanyReadiness,
  computeCompetencyMastery,
  computeTrackReadiness,
  type CalibrationEvent,
  type CompanyInput,
  type EvidenceAttempt,
  type TrackCompetency,
} from "./compute"

type SupabaseClient = ReturnType<typeof createSupabaseServiceClient>

const scheduler = fsrs()
const gradeNum: Record<string, number> = { Again: 1, Hard: 2, Good: 3, Easy: 4 }
const verdictScore: Record<GradeVerdict, number> = {
  "no-hire": 0.1,
  "lean-no": 0.3,
  "lean-hire": 0.6,
  hire: 0.85,
  "strong-hire": 1,
}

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

/**
 * The 3-tier readiness rollup (PRD v3 §07), the single source of truth for the
 * dashboard, tracks, and companies. One batched fetch, then pure rollups from
 * ./compute.ts. Mastery/track/company never drift from the underlying evidence.
 */
export async function computeReadiness(
  supabase: SupabaseClient,
): Promise<ReadinessSnapshot> {
  const now = new Date()
  const [
    { data: tracks },
    { data: competencies },
    { data: exercises },
    { data: attempts },
    { data: designGrades },
    { data: units },
    { data: cards },
    { data: companies },
    { data: approaches },
    { data: settingsRow },
  ] = await Promise.all([
    supabase.from("tracks").select("id, slug, kind"),
    supabase.from("competencies").select("id, slug, track_id, min_evidence, weight"),
    supabase.from("exercises").select("id, competency_id, kind, difficulty, slug"),
    supabase.from("attempts").select("id, exercise_id, verdict, unaided, hint_level, predicted_pass"),
    supabase.from("design_grades").select("attempt_id, verdict"),
    supabase.from("knowledge_units").select("id, competency_id"),
    supabase.from("cards").select("unit_id, last_grade, fsrs_state"),
    supabase.from("companies").select("slug, weights, hard_gates, is_target"),
    supabase.from("approaches").select("validated, predicted_sound"),
    supabase.from("settings").select("data").maybeSingle(),
  ])

  // Targets are per-user (settings.targetCompanySlugs); fall back to the seeded
  // companies.is_target defaults before the user has chosen any.
  const targetSlugs =
    ((settingsRow?.data as { targetCompanySlugs?: string[] } | null)?.targetCompanySlugs) ?? []
  const isTargetCompany = (co: { slug: string; is_target: boolean }) =>
    targetSlugs.length ? targetSlugs.includes(co.slug) : co.is_target

  const trackSlugById = new Map((tracks ?? []).map((t) => [t.id as string, t.slug as string]))
  const trackKindBySlug = new Map((tracks ?? []).map((t) => [t.slug as string, t.kind as string]))
  const exerciseById = new Map((exercises ?? []).map((e) => [e.id as string, e]))
  const designByAttempt = new Map(
    (designGrades ?? []).map((g) => [g.attempt_id as string, g.verdict as GradeVerdict | null]),
  )

  // Card recall signal grouped by competency (via unit → competency).
  const competencyOfUnit = new Map((units ?? []).map((u) => [u.id as string, u.competency_id as string]))
  const retrByCompetency = new Map<string, (number | null)[]>()
  const lastGradeByCompetency = new Map<string, number[]>()
  for (const card of cards ?? []) {
    const compId = competencyOfUnit.get(card.unit_id as string)
    if (!compId) continue
    if (!retrByCompetency.has(compId)) retrByCompetency.set(compId, [])
    if (!lastGradeByCompetency.has(compId)) lastGradeByCompetency.set(compId, [])
    retrByCompetency.get(compId)!.push(retrievabilityOf(card.fsrs_state, now))
    const g = card.last_grade as string | null
    if (g) lastGradeByCompetency.get(compId)!.push(gradeNum[g] ?? 0)
  }

  // Passing attempts grouped into evidence per competency.
  const evidenceByCompetency = new Map<string, EvidenceAttempt[]>()
  let totalAccepted = 0
  let totalUnaided = 0
  for (const a of attempts ?? []) {
    const verdict = a.verdict as string
    const isPassing = verdict === "Accepted" || verdict === "Graded"
    if (!isPassing) continue
    const exercise = exerciseById.get(a.exercise_id as string)
    if (!exercise) continue
    const compId = exercise.competency_id as string
    const designVerdict = designByAttempt.get(a.id as string)
    const gradeScore =
      verdict === "Accepted"
        ? 1
        : designVerdict
          ? verdictScore[designVerdict]
          : 0.6
    if (!evidenceByCompetency.has(compId)) evidenceByCompetency.set(compId, [])
    evidenceByCompetency.get(compId)!.push({
      exerciseSlug: exercise.slug as string,
      difficulty: exercise.difficulty as EvidenceAttempt["difficulty"],
      unaided: a.unaided as boolean,
      hintLevel: a.hint_level as string | null,
      gradeScore,
    })
    totalAccepted += 1
    if (a.unaided) totalUnaided += 1
  }

  // Tier 1: competency mastery.
  const masteryByCompId = new Map<string, CompetencyMastery>()
  const competencyMasteries: CompetencyMastery[] = (competencies ?? []).map((c) => {
    const m = computeCompetencyMastery({
      slug: c.slug as string,
      minEvidence: (c.min_evidence as number) ?? 3,
      weight: Number(c.weight ?? 1),
      evidence: evidenceByCompetency.get(c.id as string) ?? [],
      cardRetrievabilities: retrByCompetency.get(c.id as string) ?? [],
      cardLastGrades: lastGradeByCompetency.get(c.id as string) ?? [],
    })
    masteryByCompId.set(c.id as string, m)
    return m
  })

  // Tier 2: track readiness (mastery tracks roll up competencies).
  const trackCompetencies = new Map<string, TrackCompetency[]>()
  for (const c of competencies ?? []) {
    const slug = trackSlugById.get(c.track_id as string)
    if (!slug) continue
    const m = masteryByCompId.get(c.id as string)!
    if (!trackCompetencies.has(slug)) trackCompetencies.set(slug, [])
    trackCompetencies.get(slug)!.push({
      mastery: m.mastery,
      weight: Number(c.weight ?? 1),
      ready: m.ready,
    })
  }
  const perTrack: Record<string, number> = {}
  for (const t of tracks ?? []) {
    const slug = t.slug as string
    // Signal tracks (Resume/Networking/Mocks) report completion/outcome; for the
    // foundation they start at 0 until outcomes are logged (P1).
    perTrack[slug] =
      trackKindBySlug.get(slug) === "signal"
        ? 0
        : computeTrackReadiness(trackCompetencies.get(slug) ?? [])
  }

  // Tier 3: company readiness.
  const perCompany: CompanyReadiness[] = (companies ?? [])
    .filter((co) => isTargetCompany(co as { slug: string; is_target: boolean }))
    .map((co) =>
      computeCompanyReadiness(
        {
          slug: co.slug as string,
          weights: (co.weights as CompanyInput["weights"]) ?? {},
          hardGates: (co.hard_gates as CompanyInput["hardGates"]) ?? {},
        },
        perTrack,
      ),
    )
    .sort((a, b) => b.score - a.score)

  // Overall = weighted-by-targets average of company readiness (the headline that
  // corresponds to offers); fall back to mastery-track average pre-targets.
  const masteryTrackScores = (tracks ?? [])
    .filter((t) => trackKindBySlug.get(t.slug as string) !== "signal")
    .map((t) => perTrack[t.slug as string] ?? 0)
  const overall = perCompany.length
    ? Math.round(perCompany.reduce((s, c) => s + c.score, 0) / perCompany.length)
    : masteryTrackScores.length
      ? Math.round(masteryTrackScores.reduce((a, b) => a + b, 0) / masteryTrackScores.length)
      : 0

  const unaidedPercent =
    totalAccepted === 0 ? 100 : Math.round((totalUnaided / totalAccepted) * 100)

  // Calibration: compare each pre-verdict self-prediction to the judged outcome.
  // Approaches predict "sound" vs the judge's `validated`; graded attempts predict
  // "pass (hire+)" vs the design_grade verdict.
  const PASS_VERDICTS = new Set(["hire", "strong-hire"])
  const calibrationEvents: CalibrationEvent[] = [
    ...(approaches ?? [])
      .filter((a) => a.predicted_sound != null && a.validated != null)
      .map((a) => ({ predicted: a.predicted_sound as boolean, actual: a.validated as boolean })),
    ...(attempts ?? [])
      .filter((a) => a.predicted_pass != null)
      .map((a) => ({
        predicted: a.predicted_pass as boolean,
        actual: PASS_VERDICTS.has(designByAttempt.get(a.id as string) ?? ""),
      })),
  ]
  const calibration = computeCalibration(calibrationEvents)

  return {
    overall,
    perTrack,
    perCompany,
    competencies: competencyMasteries,
    unaidedPercent,
    calibration,
  }
}

/** Persist a point-in-time readiness snapshot (drives the trend line, PRD §10). */
export async function snapshotReadiness(supabase: SupabaseClient): Promise<ReadinessSnapshot> {
  const readiness = await computeReadiness(supabase)
  await supabase.from("readiness_snapshots").insert({
    overall: readiness.overall,
    per_track: readiness.perTrack,
    per_company: Object.fromEntries(
      readiness.perCompany.map((c) => [c.companySlug, { score: c.score, band: c.band, blocker: c.blocker }]),
    ),
  })
  return readiness
}
