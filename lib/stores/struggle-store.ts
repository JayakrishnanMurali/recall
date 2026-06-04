import { create } from "zustand"
import type { StruggleTier } from "@/lib/types"

/**
 * Per-problem struggle state (PRD §04): the active-time timer (pauses when the
 * tab is hidden), which gate tiers have unlocked, and the highest tier the user
 * actually revealed (which drives the readiness penalty). Timer accrual and
 * unlock evaluation are wired in the Struggle System phase.
 */
export interface ProblemStruggle {
  /** Genuine active seconds spent (tab-hidden time excluded). */
  activeSeconds: number
  runAttempts: number
  failedRuns: number
  unlocked: Record<Exclude<StruggleTier, "approach">, boolean>
  /** Highest tier revealed so far; null = fully unaided. */
  revealedTier: StruggleTier | null
}

const emptyStruggle: ProblemStruggle = {
  activeSeconds: 0,
  runAttempts: 0,
  failedRuns: 0,
  unlocked: { nudge: false, hint: false, solution: false },
  revealedTier: null,
}

interface StruggleStore {
  byProblem: Record<string, ProblemStruggle>
  get: (slug: string) => ProblemStruggle
  tick: (slug: string, seconds: number) => void
  recordRun: (slug: string, failed: boolean) => void
  unlock: (slug: string, tier: Exclude<StruggleTier, "approach">) => void
  reveal: (slug: string, tier: StruggleTier) => void
}

export const useStruggleStore = create<StruggleStore>((set, get) => ({
  byProblem: {},
  get: (slug) => get().byProblem[slug] ?? emptyStruggle,
  tick: (slug, seconds) =>
    set((state) => {
      const current = state.byProblem[slug] ?? emptyStruggle
      return {
        byProblem: {
          ...state.byProblem,
          [slug]: { ...current, activeSeconds: current.activeSeconds + seconds },
        },
      }
    }),
  recordRun: (slug, failed) =>
    set((state) => {
      const current = state.byProblem[slug] ?? emptyStruggle
      return {
        byProblem: {
          ...state.byProblem,
          [slug]: {
            ...current,
            runAttempts: current.runAttempts + 1,
            failedRuns: current.failedRuns + (failed ? 1 : 0),
          },
        },
      }
    }),
  unlock: (slug, tier) =>
    set((state) => {
      const current = state.byProblem[slug] ?? emptyStruggle
      return {
        byProblem: {
          ...state.byProblem,
          [slug]: { ...current, unlocked: { ...current.unlocked, [tier]: true } },
        },
      }
    }),
  reveal: (slug, tier) =>
    set((state) => {
      const current = state.byProblem[slug] ?? emptyStruggle
      return {
        byProblem: {
          ...state.byProblem,
          [slug]: { ...current, revealedTier: tier },
        },
      }
    }),
}))
