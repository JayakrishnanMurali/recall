import { create } from "zustand"
import type { StruggleTier } from "@/lib/types"

/**
 * Per-exercise struggle state (PRD v3 §04): the active-time timer (pauses when
 * the tab is hidden), which gate tiers have unlocked, and the highest tier the
 * user actually revealed (which drives the readiness penalty). Keyed by the
 * exercise slug — any exercise kind, not just DSA.
 */
export interface ExerciseStruggle {
  /** Genuine active seconds spent (tab-hidden time excluded). */
  activeSeconds: number
  runAttempts: number
  failedRuns: number
  unlocked: Record<Exclude<StruggleTier, "approach">, boolean>
  /** Highest tier revealed so far; null = fully unaided. */
  revealedTier: StruggleTier | null
}

const emptyStruggle: ExerciseStruggle = {
  activeSeconds: 0,
  runAttempts: 0,
  failedRuns: 0,
  unlocked: { nudge: false, hint: false, solution: false },
  revealedTier: null,
}

interface StruggleStore {
  byExercise: Record<string, ExerciseStruggle>
  get: (exerciseKey: string) => ExerciseStruggle
  tick: (exerciseKey: string, seconds: number) => void
  recordRun: (exerciseKey: string, failed: boolean) => void
  unlock: (exerciseKey: string, tier: Exclude<StruggleTier, "approach">) => void
  reveal: (exerciseKey: string, tier: StruggleTier) => void
}

export const useStruggleStore = create<StruggleStore>((set, get) => ({
  byExercise: {},
  get: (exerciseKey) => get().byExercise[exerciseKey] ?? emptyStruggle,
  tick: (exerciseKey, seconds) =>
    set((state) => {
      const current = state.byExercise[exerciseKey] ?? emptyStruggle
      return {
        byExercise: {
          ...state.byExercise,
          [exerciseKey]: { ...current, activeSeconds: current.activeSeconds + seconds },
        },
      }
    }),
  recordRun: (exerciseKey, failed) =>
    set((state) => {
      const current = state.byExercise[exerciseKey] ?? emptyStruggle
      return {
        byExercise: {
          ...state.byExercise,
          [exerciseKey]: {
            ...current,
            runAttempts: current.runAttempts + 1,
            failedRuns: current.failedRuns + (failed ? 1 : 0),
          },
        },
      }
    }),
  unlock: (exerciseKey, tier) =>
    set((state) => {
      const current = state.byExercise[exerciseKey] ?? emptyStruggle
      return {
        byExercise: {
          ...state.byExercise,
          [exerciseKey]: { ...current, unlocked: { ...current.unlocked, [tier]: true } },
        },
      }
    }),
  reveal: (exerciseKey, tier) =>
    set((state) => {
      const current = state.byExercise[exerciseKey] ?? emptyStruggle
      return {
        byExercise: {
          ...state.byExercise,
          [exerciseKey]: { ...current, revealedTier: tier },
        },
      }
    }),
}))
