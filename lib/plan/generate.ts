import "server-only"
import type { createSupabaseServerClient } from "@/lib/supabase/server"
import { applyTrackConfig } from "@/lib/settings/track-focus"
import type { TrackConfig } from "@/lib/settings/schema"
import type { Plan, PlanPhase } from "@/lib/types"

type SupabaseClient = Awaited<ReturnType<typeof createSupabaseServerClient>>

export interface GeneratePlanInput {
  /** ISO date the 6-month goal lands. */
  goalDate: string
  /** Target company slugs. */
  targets: string[]
  /** Per-track activation + emphasis; disabled tracks are dropped from every
   *  phase's focus and enabled tracks are scaled by emphasis (PRD §05). */
  perTrackConfig?: Record<string, TrackConfig>
}

const PHASE_ORDER: PlanPhase[] = ["foundations", "intermediate", "advanced", "execution"]
/** Fraction of the runway each phase gets (≈ months 1-2 / 3-4 / 5 / 6 of six). */
const PHASE_SPAN: Record<PlanPhase, number> = {
  foundations: 0.33,
  intermediate: 0.33,
  advanced: 0.17,
  execution: 0.17,
}

/** Per-phase track emphasis multipliers (PRD §08 — what each phase leans on). */
const PHASE_EMPHASIS: Record<PlanPhase, Record<string, number>> = {
  foundations: {
    dsa: 1,
    "javascript-internals": 0.8,
    "react-internals": 0.7,
    "browser-internals": 0.6,
    behavioral: 0.7,
  },
  intermediate: {
    dsa: 1,
    "frontend-system-design": 0.9,
    "general-system-design": 0.7,
    "frontend-performance": 0.6,
    behavioral: 0.6,
  },
  advanced: {
    dsa: 0.9,
    "frontend-system-design": 0.9,
    "general-system-design": 0.9,
    "frontend-performance": 0.7,
    "mock-interviews": 0.8,
  },
  execution: {
    "mock-interviews": 1,
    resume: 0.8,
    networking: 0.7,
    dsa: 0.6,
    "frontend-system-design": 0.6,
  },
}

function addDays(iso: string, days: number): string {
  return new Date(new Date(iso).getTime() + days * 86_400_000).toISOString().slice(0, 10)
}

/**
 * Generates (and persists) the 6-month plan and its four phases (PRD v3 §08).
 * Each phase's `focus` blends the target companies' track-weight vectors with
 * the phase's emphasis, so the daily composer leans where it raises a target's
 * offer probability fastest. Idempotent: replaces the latest plan's phases.
 */
export async function generatePlan(
  supabase: SupabaseClient,
  input: GeneratePlanInput,
): Promise<Plan> {
  const today = new Date().toISOString().slice(0, 10)
  const totalDays = Math.max(
    28,
    Math.round((new Date(input.goalDate).getTime() - new Date(today).getTime()) / 86_400_000),
  )

  // Aggregate target-company track importance (normalised to a 0..1-ish base).
  const { data: companies } = await supabase
    .from("companies")
    .select("slug, weights")
    .in("slug", input.targets.length ? input.targets : ["__none__"])
  const baseImportance: Record<string, number> = {}
  for (const co of companies ?? []) {
    for (const [track, w] of Object.entries((co.weights as Record<string, number>) ?? {})) {
      baseImportance[track] = (baseImportance[track] ?? 0) + Number(w)
    }
  }
  const maxImportance = Math.max(1, ...Object.values(baseImportance))

  const { data: planRow } = await supabase
    .from("plan")
    .insert({ goal_date: input.goalDate, targets: input.targets })
    .select("id, goal_date, targets")
    .single()

  // Phase windows over the runway.
  let cursorOffset = 0
  const phaseRows = PHASE_ORDER.map((phase, index) => {
    const span =
      index === PHASE_ORDER.length - 1
        ? totalDays - cursorOffset
        : Math.round(totalDays * PHASE_SPAN[phase])
    const startsOn = addDays(today, cursorOffset)
    const endsOn = addDays(today, cursorOffset + Math.max(1, span) - 1)
    cursorOffset += span

    // focus = phase emphasis × (1 + normalised target importance).
    const rawFocus: Record<string, number> = {}
    const emphasis = PHASE_EMPHASIS[phase]
    const tracks = new Set([...Object.keys(emphasis), ...Object.keys(baseImportance)])
    for (const track of tracks) {
      const e = emphasis[track] ?? 0.3
      const imp = (baseImportance[track] ?? 0) / maxImportance
      rawFocus[track] = Math.round((e * (0.6 + 0.4 * imp)) * 100) / 100
    }
    // Honour the user's per-track settings across every phase of the plan.
    const focus = applyTrackConfig(rawFocus, input.perTrackConfig)

    return {
      plan_id: planRow!.id as string,
      phase,
      starts_on: startsOn,
      ends_on: endsOn,
      focus,
    }
  })

  await supabase.from("plan_phases").upsert(phaseRows, { onConflict: "plan_id,phase" })

  return {
    id: planRow!.id as string,
    goalDate: planRow!.goal_date as string,
    targets: (planRow!.targets as string[]) ?? [],
    phases: phaseRows.map((p) => ({
      phase: p.phase,
      startsOn: p.starts_on,
      endsOn: p.ends_on,
      focus: p.focus,
    })),
  }
}
