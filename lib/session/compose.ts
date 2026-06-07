import "server-only"
import { randomUUID } from "node:crypto"
import { createSupabaseServerClient } from "@/lib/supabase/server"
import { applyTrackConfig } from "@/lib/settings/track-focus"
import type { TrackConfig } from "@/lib/settings/schema"
import type {
  PlanPhase,
  SessionItem,
  SessionItemKind,
  SessionItemReason,
} from "@/lib/types"

export type ComposedItem = SessionItem

export interface ComposeOptions {
  date: string
  minutesBudget: number
  isWeekend: boolean
  /** Whether to admit a fresh batch of new cards into the review schedule. True
   *  on the day's FIRST composition; false when re-composing an unstarted session
   *  after a settings change, so we don't keep eating into the new-card pool. */
  introduceNew?: boolean
  /** "bonus" composes a few EXTRA practice picks beyond the budget (the "keep
   *  going" round after the day's plan is done): no new cards, no reviews, no due
   *  re-solves — just fresh reps, capped at `bonusCount`, excluding what's already
   *  in today's session via `excludeExerciseIds`. */
  mode?: "full" | "bonus"
  excludeExerciseIds?: string[]
  bonusCount?: number
}

/** Track emphasis when no plan phase covers today (PRD §08 Foundations row). */
const DEFAULT_FOCUS: Record<string, number> = {
  dsa: 1,
  behavioral: 0.8,
  "javascript-internals": 0.6,
  "react-internals": 0.6,
  "browser-internals": 0.5,
}

const LEARN_MINUTES = 18
const PHASE_RANK: Record<PlanPhase, number> = {
  foundations: 0,
  intermediate: 1,
  advanced: 2,
  execution: 3,
}
const DIFFICULTY_RANK: Record<string, number> = { Easy: 0, Medium: 1, Hard: 2 }

interface ExerciseRow {
  id: string
  slug: string
  title: string
  kind: string
  difficulty: string | null
  est_minutes: number
  competency_id: string
}
interface CompetencyRow {
  id: string
  slug: string
  name: string
  track_id: string
  module_id: string | null
  min_evidence: number
  position: number
}

/**
 * Composes today's session sized to tonight's MINUTES (PRD v3 §08). Order of
 * sources, by priority:
 *   1. A capped batch of NEW knowledge cards is introduced into the schedule
 *      (gradual, never the whole deck — see introduceNewCards).
 *   2. Due knowledge reviews (flip cards) — non-negotiable retention.
 *   3. Due PROBLEM re-solves (hybrid SR: a solved problem resurfaces to re-solve
 *      from memory when its FSRS card comes due).
 *   4. A GUARANTEED fresh DSA problem, chosen by a growth strategy (curriculum
 *      order + difficulty ladder + finish-what-you-started) — the candidate is
 *      weak at DSA, so every day carries at least one.
 *   5. Phase-driven new learning + weakness/practice fill, interleaved by track;
 *      weekend-only long-form.
 * Each item carries a one-line "why tonight".
 */
export async function composeSession(options: ComposeOptions): Promise<ComposedItem[]> {
  const supabase = await createSupabaseServerClient()
  const {
    minutesBudget,
    isWeekend,
    date,
    introduceNew = true,
    mode = "full",
    excludeExerciseIds = [],
    bonusCount = 3,
  } = options
  const isBonus = mode === "bonus"
  const nowIso = new Date().toISOString()

  const [
    { data: tracks },
    { data: competencies },
    { data: exercises },
    { data: attempts },
    { data: modules },
    { data: phaseRow },
    { data: companies },
    { data: settingsRow },
  ] = await Promise.all([
    supabase.from("tracks").select("id, slug, kind, name"),
    supabase.from("competencies").select("id, slug, name, track_id, module_id, min_evidence, position"),
    supabase.from("exercises").select("id, slug, title, kind, difficulty, est_minutes, competency_id"),
    supabase.from("attempts").select("exercise_id, verdict"),
    supabase.from("modules").select("id, phase"),
    supabase
      .from("plan_phases")
      .select("phase, focus")
      .lte("starts_on", date)
      .gte("ends_on", date)
      .maybeSingle(),
    supabase.from("companies").select("slug, weights, is_target"),
    supabase.from("settings").select("data").maybeSingle(),
  ])

  const settingsData =
    (settingsRow?.data as {
      perTrackConfig?: Record<string, TrackConfig>
      targetCompanySlugs?: string[]
    } | null) ?? null
  const perTrackConfig = settingsData?.perTrackConfig ?? {}

  // Targets are per-user (settings.targetCompanySlugs); fall back to the seeded
  // companies.is_target defaults before the user has chosen any.
  const targetSlugs = settingsData?.targetCompanySlugs ?? []
  const targetCompanies = targetSlugs.length
    ? (companies ?? []).filter((c) => targetSlugs.includes(c.slug as string))
    : (companies ?? []).filter((c) => c.is_target)

  const trackSlugById = new Map((tracks ?? []).map((t) => [t.id as string, t.slug as string]))
  const trackKindBySlug = new Map((tracks ?? []).map((t) => [t.slug as string, t.kind as string]))
  const trackNameBySlug = new Map((tracks ?? []).map((t) => [t.slug as string, t.name as string]))
  const modulePhaseById = new Map(
    (modules ?? []).map((m) => [m.id as string, m.phase as PlanPhase]),
  )
  const currentRank = PHASE_RANK[(phaseRow?.phase as PlanPhase) ?? "foundations"]

  // Target-company track importance steers where effort flows (PRD §08).
  const trackImportance: Record<string, number> = {}
  for (const co of targetCompanies) {
    for (const [track, w] of Object.entries((co.weights as Record<string, number>) ?? {})) {
      trackImportance[track] = (trackImportance[track] ?? 0) + Number(w)
    }
  }
  const baseFocus: Record<string, number> =
    phaseRow?.focus && Object.keys(phaseRow.focus).length
      ? (phaseRow.focus as Record<string, number>)
      : Object.keys(trackImportance).length
        ? trackImportance
        : DEFAULT_FOCUS
  // Honour the user's per-track settings: drop disabled tracks, scale by emphasis.
  const focus = applyTrackConfig(baseFocus, perTrackConfig)
  const focusScore = (trackSlug: string) => focus[trackSlug] ?? 0

  // Passing attempts → which exercises are done, and per-competency evidence.
  const passedExercises = new Set<string>()
  const evidenceByCompetency = new Map<string, number>()
  const exerciseById = new Map((exercises ?? []).map((e) => [e.id as string, e as ExerciseRow]))
  for (const a of attempts ?? []) {
    if (a.verdict === "Accepted" || a.verdict === "Graded") {
      passedExercises.add(a.exercise_id as string)
      const ex = exerciseById.get(a.exercise_id as string)
      if (ex) {
        evidenceByCompetency.set(
          ex.competency_id,
          (evidenceByCompetency.get(ex.competency_id) ?? 0) + 1,
        )
      }
    }
  }

  const masteryCompetencies = (competencies ?? []).filter(
    (c) => trackKindBySlug.get(trackSlugById.get(c.track_id as string) ?? "") !== "signal",
  ) as CompetencyRow[]

  // Fresh (unpassed) exercises grouped by competency, for practice/weak items.
  const freshExercisesByCompetency = new Map<string, ExerciseRow[]>()
  for (const e of (exercises ?? []) as ExerciseRow[]) {
    if (passedExercises.has(e.id)) continue
    if (!freshExercisesByCompetency.has(e.competency_id))
      freshExercisesByCompetency.set(e.competency_id, [])
    freshExercisesByCompetency.get(e.competency_id)!.push(e)
  }

  const items: ComposedItem[] = []
  let spent = 0
  const usedTracks: string[] = []
  const usedCompetencies = new Set<string>()
  const usedExercises = new Set<string>()
  // Bonus round: never re-offer what's already in today's session.
  for (const id of excludeExerciseIds) usedExercises.add(id)

  // ── 1. Introduce new knowledge cards gradually (NOT the whole deck) ─────────
  // New cards start unscheduled (due_at null). Each day a capped batch enters the
  // schedule, prioritised by the active focus tracks, so review grows steadily
  // instead of dumping every seeded card into review on day one. Skipped when
  // re-composing an unstarted session (introduceNew=false) so a settings tweak
  // doesn't admit extra cards every time the page reloads.
  if (introduceNew && !isBonus) {
    const newPerDay = Math.min(12, Math.max(4, Math.round(minutesBudget / 10)))
    // Per-user model: a card exists only once the user has started a unit. The
    // "new pool" is therefore the GLOBAL knowledge units the user has no card for
    // yet; we lazily create a capped batch (due now) so review grows steadily.
    const { data: myCards } = await supabase
      .from("cards")
      .select("unit_id")
      .not("unit_id", "is", null)
    const carded = new Set((myCards ?? []).map((c) => c.unit_id as string))
    const { data: units } = await supabase
      .from("knowledge_units")
      .select("id, competencies(track_id)")
    // Group candidate units by track, then round-robin across focus tracks (in
    // weight order) so introduction spreads breadth — higher-focus tracks (DSA)
    // first each round — rather than one track monopolising the day's batch.
    const newByTrack = new Map<string, string[]>()
    for (const u of units ?? []) {
      const unitId = u.id as string
      if (carded.has(unitId)) continue
      const comp = u.competencies as unknown as { track_id: string } | null
      const trackSlug = trackSlugById.get(comp?.track_id ?? "") ?? ""
      if (focusScore(trackSlug) <= 0) continue // skip disabled tracks
      if (!newByTrack.has(trackSlug)) newByTrack.set(trackSlug, [])
      newByTrack.get(trackSlug)!.push(unitId)
    }
    const trackByFocus = [...newByTrack.keys()].sort((a, b) => focusScore(b) - focusScore(a))
    const toCreate: string[] = []
    let round = 0
    while (toCreate.length < newPerDay && trackByFocus.some((t) => (newByTrack.get(t)?.length ?? 0) > round)) {
      for (const trackSlug of trackByFocus) {
        const bucket = newByTrack.get(trackSlug)!
        if (bucket[round] && toCreate.length < newPerDay) toCreate.push(bucket[round])
      }
      round += 1
    }
    if (toCreate.length) {
      // user_id defaults to auth.uid(); these units were filtered as not-yet-carded.
      await supabase
        .from("cards")
        .insert(toCreate.map((unitId) => ({ unit_id: unitId, due_at: nowIso })))
    }
  }

  // ── 2. Due knowledge reviews (flip cards) — non-negotiable ──────────────────
  const { count: dueKnowledge } = await supabase
    .from("cards")
    .select("id", { count: "exact", head: true })
    .not("unit_id", "is", null)
    .lte("due_at", nowIso)
  const dueCount = dueKnowledge ?? 0
  if (dueCount > 0 && !isBonus) {
    // Honest sizing: a flip knowledge card takes ~30s to retrieve + grade. Cap at
    // 60 min (not 30) so a real retention backlog SHOWS UP in the budget instead
    // of being silently understated — reviews are non-negotiable, so the day must
    // reflect their true cost rather than pretend it fits.
    const est = Math.min(60, Math.max(5, Math.round(dueCount * 0.5)))
    items.push({
      id: randomUUID(),
      reason: "review",
      kind: "review",
      status: "pending",
      refId: null,
      trackSlug: "mixed",
      estimateMinutes: est,
      note: `${dueCount} due card${dueCount === 1 ? "" : "s"} · retention due`,
    })
    spent += est
  }

  // ── 3. Due PROBLEM re-solves (hybrid spaced repetition) ─────────────────────
  const { data: dueProblems } = await supabase
    .from("cards")
    .select("exercise_id, due_at")
    .not("exercise_id", "is", null)
    .lte("due_at", nowIso)
    .order("due_at", { ascending: true })
  for (const card of (isBonus ? [] : dueProblems) ?? []) {
    if (spent >= minutesBudget) break
    const ex = exerciseById.get(card.exercise_id as string)
    if (!ex || usedExercises.has(ex.id)) continue
    const est = Math.min(30, Math.max(10, Math.round(ex.est_minutes * 0.6)))
    items.push({
      id: randomUUID(),
      reason: "review",
      kind: "exercise",
      status: "pending",
      refId: ex.id,
      exerciseSlug: ex.slug,
      trackSlug: trackSlugById.get(exerciseById.get(ex.id)!.competency_id) ?? "mixed",
      estimateMinutes: est,
      note: `re-solve from memory · ${ex.title}`,
    })
    spent += est
    usedExercises.add(ex.id)
    usedCompetencies.add(ex.competency_id)
    usedTracks.push("dsa")
  }

  const competencyTrack = (c: CompetencyRow) => trackSlugById.get(c.track_id) ?? "dsa"

  interface Pick {
    item: ComposedItem
    competencyId: string
    exerciseId?: string
  }

  // ── 4. Guaranteed daily DSA problem — research-grounded growth order ────────
  // Strategy (mastery learning + deliberate practice + interleaving): only DSA
  // competencies whose module phase is at or before the current plan phase are
  // "unlocked" (don't throw DP at week one). Among those, FINISH-WHAT-YOU-STARTED
  // (in-progress competencies first) before advancing the curriculum frontier
  // (earliest phase, then module order). Within a competency, climb the DIFFICULTY
  // LADDER (Easy → Medium → Hard). Day-to-day the chosen competency naturally
  // rotates as evidence accrues, giving interleaving across sessions.
  function dsaGrowthPick(): Pick | null {
    const hasFreshProblem = (c: CompetencyRow) =>
      (freshExercisesByCompetency.get(c.id) ?? []).some(
        (e) => e.kind === "dsa-problem" && !usedExercises.has(e.id),
      )
    const dsaCandidates = (maxRank: number) =>
      masteryCompetencies
        .filter((c) => competencyTrack(c) === "dsa" && !usedCompetencies.has(c.id))
        .filter((c) => {
          const phase = modulePhaseById.get(c.module_id ?? "") ?? "foundations"
          return PHASE_RANK[phase] <= maxRank
        })
        .filter(hasFreshProblem)

    // Exhaustion override (reward being ahead): try the current plan phase first,
    // but if every unlocked DSA competency is already cleared, climb the phase
    // ceiling so a daily DSA problem is still GUARANTEED — pulling forward the
    // next module rather than serving nothing. Mastery-correct because this only
    // triggers once the current phase's problems are genuinely exhausted.
    let candidates = dsaCandidates(currentRank)
    for (let rank = currentRank + 1; candidates.length === 0 && rank <= PHASE_RANK.advanced; rank++) {
      candidates = dsaCandidates(rank)
    }
    candidates.sort((a, b) => {
      const aEv = evidenceByCompetency.get(a.id) ?? 0
      const bEv = evidenceByCompetency.get(b.id) ?? 0
      const aInProgress = aEv > 0 && aEv < a.min_evidence ? 0 : 1
      const bInProgress = bEv > 0 && bEv < b.min_evidence ? 0 : 1
      if (aInProgress !== bInProgress) return aInProgress - bInProgress
      // Interleave (Rohrer & Taylor): among in-progress patterns, advance the one
      // with the LEAST evidence so days rotate across patterns (round-robin to a
      // foothold) instead of blocking on one pattern until it's fully drained —
      // blocked practice trains less transfer than interleaved.
      if (aInProgress === 0 && aEv !== bEv) return aEv - bEv
      const aPhase = PHASE_RANK[modulePhaseById.get(a.module_id ?? "") ?? "foundations"]
      const bPhase = PHASE_RANK[modulePhaseById.get(b.module_id ?? "") ?? "foundations"]
      if (aPhase !== bPhase) return aPhase - bPhase
      return a.position - b.position
    })
    const comp = candidates[0]
    if (!comp) return null
    const problem = (freshExercisesByCompetency.get(comp.id) ?? [])
      .filter((e) => e.kind === "dsa-problem" && !usedExercises.has(e.id))
      .sort(
        (a, b) =>
          (DIFFICULTY_RANK[a.difficulty ?? "Medium"] ?? 1.5) -
          (DIFFICULTY_RANK[b.difficulty ?? "Medium"] ?? 1.5),
      )[0]
    if (!problem) return null
    const evidence = evidenceByCompetency.get(comp.id) ?? 0
    return {
      competencyId: comp.id,
      exerciseId: problem.id,
      item: {
        id: randomUUID(),
        reason: evidence > 0 ? "weak" : "practice",
        kind: "exercise",
        status: "pending",
        refId: problem.id,
        exerciseSlug: problem.slug,
        trackSlug: "dsa",
        estimateMinutes: problem.est_minutes,
        note: `DSA · ${comp.name}: ${problem.title} (${problem.difficulty ?? "Medium"})`,
      },
    }
  }

  const guaranteedDsa = dsaGrowthPick()
  if (guaranteedDsa) {
    items.push(guaranteedDsa.item)
    spent += guaranteedDsa.item.estimateMinutes
    usedTracks.push("dsa")
    usedCompetencies.add(guaranteedDsa.competencyId)
    if (guaranteedDsa.exerciseId) usedExercises.add(guaranteedDsa.exerciseId)
  }

  // Interleave-by-track helper: prefer the focus track we've used least.
  const pickTrackOrder = () =>
    Object.keys(focus)
      .filter((t) => trackKindBySlug.get(t) !== "signal")
      .sort((a, b) => {
        const usedA = usedTracks.filter((t) => t === a).length
        const usedB = usedTracks.filter((t) => t === b).length
        if (usedA !== usedB) return usedA - usedB
        return focusScore(b) - focusScore(a)
      })

  // ── 5a. Phase-driven new learning: an un-started competency with a lesson ───
  function nextNewLearning(): Pick | null {
    for (const trackSlug of pickTrackOrder()) {
      const candidate = masteryCompetencies
        .filter(
          (c) =>
            competencyTrack(c) === trackSlug &&
            !usedCompetencies.has(c.id) &&
            (evidenceByCompetency.get(c.id) ?? 0) === 0,
        )
        .sort((a, b) => a.position - b.position)[0]
      if (candidate) {
        return {
          competencyId: candidate.id,
          item: {
            id: randomUUID(),
            reason: "learn",
            kind: "lesson",
            status: "pending",
            refId: candidate.id,
            exerciseSlug: candidate.slug,
            trackSlug,
            estimateMinutes: LEARN_MINUTES,
            note: `learn · ${trackNameBySlug.get(trackSlug) ?? trackSlug}: ${candidate.name}`,
          },
        }
      }
    }
    return null
  }

  // ── 5b. Practice/weakness: a fresh exercise proving a competency ────────────
  function nextExercise(longform: boolean): Pick | null {
    const ranked = masteryCompetencies
      .filter((c) => {
        if (usedCompetencies.has(c.id)) return false
        const fresh = freshExercisesByCompetency.get(c.id) ?? []
        return fresh.some(
          (e) =>
            !usedExercises.has(e.id) &&
            (longform
              ? e.kind === "design-prompt" || e.kind === "machine-coding"
              : e.kind === "dsa-problem" || e.kind === "explain" || e.kind === "drill"),
        )
      })
      .map((c) => {
        const evidence = evidenceByCompetency.get(c.id) ?? 0
        const need = Math.max(0, c.min_evidence - evidence)
        const importance = focusScore(competencyTrack(c)) + 0.001
        return { c, score: (need + 1) * importance, engaged: evidence > 0 }
      })
      .sort((a, b) => {
        if (a.engaged !== b.engaged) return a.engaged ? -1 : 1
        return b.score - a.score
      })

    for (const trackSlug of pickTrackOrder()) {
      const hit = ranked.find((r) => competencyTrack(r.c) === trackSlug)
      if (!hit) continue
      const fresh = (freshExercisesByCompetency.get(hit.c.id) ?? []).filter(
        (e) =>
          !usedExercises.has(e.id) &&
          (longform
            ? e.kind === "design-prompt" || e.kind === "machine-coding"
            : e.kind === "dsa-problem" || e.kind === "explain" || e.kind === "drill"),
      )
      const exercise = fresh[0]
      if (!exercise) continue
      // Weekend long-form (design / machine-coding) carries its own reason so the
      // "LONG" badge actually renders; otherwise weakness drives weak vs practice.
      const reason: SessionItemReason = longform
        ? "longform"
        : hit.engaged
          ? "weak"
          : "practice"
      const kind: SessionItemKind = exercise.kind === "drill" ? "drill" : "exercise"
      const note =
        reason === "longform"
          ? `long-form · ${exercise.title}`
          : reason === "weak"
            ? `weak · ${trackNameBySlug.get(trackSlug) ?? trackSlug}: ${hit.c.name}`
            : `practice · ${exercise.title}`
      return {
        competencyId: hit.c.id,
        exerciseId: exercise.id,
        item: {
          id: randomUUID(),
          reason,
          kind,
          status: "pending",
          refId: exercise.id,
          exerciseSlug: exercise.slug,
          trackSlug,
          estimateMinutes: exercise.est_minutes,
          note,
        },
      }
    }
    return null
  }

  // ── Fill: full mode fills to the minutes budget; bonus mode just yields a few
  //    extra reps until `bonusCount` items, ignoring the budget. ──────────────
  let alternate = 0
  let stalls = 0
  while ((isBonus ? items.length < bonusCount : spent < minutesBudget) && stalls < 4) {
    const remaining = isBonus ? Number.MAX_SAFE_INTEGER : minutesBudget - spent
    let pick: Pick | null = null

    // Weekend long-form is a budget-fill nicety, not a bonus rep — skip in bonus.
    if (!isBonus && isWeekend && remaining >= 40 && items.length >= 1) {
      pick = nextExercise(true)
    }
    if (!pick) pick = alternate % 2 === 0 ? nextNewLearning() : nextExercise(false)
    if (!pick) pick = alternate % 2 === 0 ? nextExercise(false) : nextNewLearning()
    alternate += 1

    if (!pick) {
      stalls += 1
      continue
    }
    if (pick.item.estimateMinutes > remaining && items.length > 1) {
      stalls += 1
      continue
    }
    items.push(pick.item)
    spent += pick.item.estimateMinutes
    usedTracks.push(pick.item.trackSlug)
    usedCompetencies.add(pick.competencyId)
    if (pick.exerciseId) usedExercises.add(pick.exerciseId)
    stalls = 0
  }

  // Tag bonus-round picks so the UI can mark them as extra (beyond the plan).
  return isBonus ? items.map((item) => ({ ...item, bonus: true })) : items
}
