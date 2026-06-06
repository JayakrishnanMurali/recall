import "server-only"
import { randomUUID } from "node:crypto"
import { createSupabaseServiceClient } from "@/lib/supabase/server"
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
  min_evidence: number
  position: number
}

/**
 * Composes today's session sized to tonight's MINUTES (PRD v3 §08), blending five
 * sources in priority order: due reviews (non-negotiable), phase-driven new
 * learning, weakness reinforcement weighted by target-company importance, spaced
 * exercise practice, and weekend-only long-form. Each item carries a one-line
 * "why tonight". Replaces v2's fixed-size 50/30/20 ratio composer.
 */
export async function composeSession(options: ComposeOptions): Promise<ComposedItem[]> {
  const supabase = createSupabaseServiceClient()
  const { minutesBudget, isWeekend, date } = options
  const now = Date.now()

  const [
    { data: tracks },
    { data: competencies },
    { data: exercises },
    { data: attempts },
    { data: dueCards },
    { data: phaseRow },
    { data: companies },
  ] = await Promise.all([
    supabase.from("tracks").select("id, slug, kind, name"),
    supabase.from("competencies").select("id, slug, name, track_id, min_evidence, position"),
    supabase.from("exercises").select("id, slug, title, kind, difficulty, est_minutes, competency_id"),
    supabase.from("attempts").select("exercise_id, verdict"),
    supabase.from("cards").select("id, due_at").lte("due_at", new Date().toISOString()),
    supabase
      .from("plan_phases")
      .select("phase, focus")
      .lte("starts_on", date)
      .gte("ends_on", date)
      .maybeSingle(),
    supabase.from("companies").select("weights, is_target").eq("is_target", true),
  ])

  const trackSlugById = new Map((tracks ?? []).map((t) => [t.id as string, t.slug as string]))
  const trackKindBySlug = new Map((tracks ?? []).map((t) => [t.slug as string, t.kind as string]))
  const trackNameBySlug = new Map((tracks ?? []).map((t) => [t.slug as string, t.name as string]))

  // Target-company track importance steers where effort flows (PRD §08).
  const trackImportance: Record<string, number> = {}
  for (const co of companies ?? []) {
    for (const [track, w] of Object.entries((co.weights as Record<string, number>) ?? {})) {
      trackImportance[track] = (trackImportance[track] ?? 0) + Number(w)
    }
  }
  const focus: Record<string, number> =
    phaseRow?.focus && Object.keys(phaseRow.focus).length
      ? (phaseRow.focus as Record<string, number>)
      : Object.keys(trackImportance).length
        ? trackImportance
        : DEFAULT_FOCUS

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

  const focusScore = (trackSlug: string) => focus[trackSlug] ?? 0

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

  // ── 1. Due reviews — non-negotiable, always included (PRD §08) ──────────────
  const dueCount = (dueCards ?? []).length
  if (dueCount > 0) {
    const est = Math.min(30, Math.max(5, Math.round(dueCount * 1.2)))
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

  const competencyTrack = (c: CompetencyRow) => trackSlugById.get(c.track_id) ?? "dsa"

  interface Pick {
    item: ComposedItem
    competencyId: string
  }

  // ── 2. Phase-driven new learning: an un-started competency with a lesson ────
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

  // ── 3+4. Practice/weakness: a fresh exercise proving a competency ───────────
  function nextExercise(longform: boolean): Pick | null {
    // Weakest engaged-but-not-ready competencies first, weighted by importance.
    const ranked = masteryCompetencies
      .filter((c) => {
        if (usedCompetencies.has(c.id)) return false
        const fresh = freshExercisesByCompetency.get(c.id) ?? []
        return fresh.some((e) =>
          longform
            ? e.kind === "design-prompt" || e.kind === "machine-coding"
            : e.kind === "dsa-problem" || e.kind === "explain" || e.kind === "drill",
        )
      })
      .map((c) => {
        const evidence = evidenceByCompetency.get(c.id) ?? 0
        const need = Math.max(0, c.min_evidence - evidence)
        const importance = focusScore(competencyTrack(c)) + 0.001
        // Higher = pick sooner: needs evidence × matters to a target.
        return { c, score: (need + 1) * importance, engaged: evidence > 0 }
      })
      .sort((a, b) => {
        // Weak (engaged) before brand-new, then by score.
        if (a.engaged !== b.engaged) return a.engaged ? -1 : 1
        return b.score - a.score
      })

    for (const trackSlug of pickTrackOrder()) {
      const hit = ranked.find((r) => competencyTrack(r.c) === trackSlug)
      if (!hit) continue
      const fresh = (freshExercisesByCompetency.get(hit.c.id) ?? []).filter((e) =>
        longform
          ? e.kind === "design-prompt" || e.kind === "machine-coding"
          : e.kind === "dsa-problem" || e.kind === "explain" || e.kind === "drill",
      )
      const exercise = fresh[0]
      if (!exercise) continue
      const reason: SessionItemReason = hit.engaged ? "weak" : "practice"
      const kind: SessionItemKind = exercise.kind === "drill" ? "drill" : "exercise"
      return {
        competencyId: hit.c.id,
        item: {
          id: randomUUID(),
          reason,
          kind,
          status: "pending",
          refId: exercise.id,
          exerciseSlug: exercise.slug,
          trackSlug,
          estimateMinutes: exercise.est_minutes,
          note:
            reason === "weak"
              ? `weak · ${trackNameBySlug.get(trackSlug) ?? trackSlug}: ${hit.c.name}`
              : `practice · ${exercise.title}`,
        },
      }
    }
    return null
  }

  // ── Fill to budget, alternating learn / practice; weekends allow long-form ──
  let alternate = 0
  let stalls = 0
  while (spent < minutesBudget && stalls < 4) {
    const remaining = minutesBudget - spent
    let pick: Pick | null = null

    if (isWeekend && remaining >= 40 && items.length >= 1) {
      pick = nextExercise(true) // long-form first on weekends when time allows
    }
    if (!pick) pick = alternate % 2 === 0 ? nextNewLearning() : nextExercise(false)
    if (!pick) pick = alternate % 2 === 0 ? nextExercise(false) : nextNewLearning()
    alternate += 1

    if (!pick) {
      stalls += 1
      continue
    }
    // Respect the budget unless we'd otherwise add nothing this round.
    if (pick.item.estimateMinutes > remaining && items.length > (dueCount > 0 ? 1 : 0)) {
      stalls += 1
      continue
    }
    items.push(pick.item)
    spent += pick.item.estimateMinutes
    usedTracks.push(pick.item.trackSlug)
    usedCompetencies.add(pick.competencyId)
    stalls = 0
  }

  return items
}
