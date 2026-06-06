import { create } from "zustand"
import { persist } from "zustand/middleware"

export type SolveLayoutPreset =
  | "split-vertical"
  | "split-horizontal"
  | "editor-only"
  | "problem-only"

export type ValidationLlm = "Claude" | "ChatGPT" | "Other"

export interface EditorPrefs {
  fontSize: number
  tabWidth: number
  vimMode: boolean
  minimap: boolean
  wordWrap: boolean
}

export interface RecallSettings {
  // ── v3 (PRD v3 §08/§11) ────────────────────────────────────────────────────
  /** ISO date the 6-month goal lands (YYYY-MM-DD) or null pre-onboarding. */
  goalDate: string | null
  /** Target company slugs (drives company readiness + plan focus). */
  targetCompanySlugs: string[]
  /** Available minutes per day; the daily session is sized to this (PRD §08). */
  capacityMinutes: { weekday: number; weekend: number }
  /** Which of the 11 tracks are active + their emphasis weight. */
  perTrackConfig: Record<string, { enabled: boolean; emphasis: number }>

  // ── Carried over from v2 ────────────────────────────────────────────────────
  targetRetention: number
  /** Struggle-gate budgets per difficulty, in minutes (PRD §04/§14). */
  gateBudgetsMinutes: { easy: number; medium: number; hard: number }
  validationLlm: ValidationLlm
  autoSuggestGrade: boolean
  editor: EditorPrefs
  solveLayoutPreset: SolveLayoutPreset
  dailyReminderTime: string
  theme: "dark" | "light"

  // ── Deprecated v2 fields (removed with the settings-page rework) ────────────
  /** @deprecated v2 sheet concept; retired by the competency graph. */
  activeSheetSlug: string
  /** @deprecated use targetCompanySlugs. */
  targetCompanySlug: string | null
  /** @deprecated session is sized by minutes now. */
  dailySessionSize: number
  /** @deprecated composition is source-priority, not a fixed ratio. */
  reviewNewWeakRatio: [number, number, number]
  /** @deprecated use goalDate. */
  planStartDate: string | null
  /** @deprecated use goalDate. */
  planTargetDays: number
}

/** Defaults from PRD v3 §08/§11. */
export const defaultSettings: RecallSettings = {
  goalDate: null,
  targetCompanySlugs: [],
  capacityMinutes: { weekday: 75, weekend: 180 },
  perTrackConfig: {},
  targetRetention: 0.9,
  gateBudgetsMinutes: { easy: 15, medium: 25, hard: 35 },
  validationLlm: "Claude",
  autoSuggestGrade: true,
  editor: {
    fontSize: 14,
    tabWidth: 2,
    vimMode: false,
    minimap: false,
    wordWrap: true,
  },
  solveLayoutPreset: "split-vertical",
  dailyReminderTime: "09:00",
  theme: "dark",
  // deprecated v2 defaults (kept until the v2 pages are removed)
  activeSheetSlug: "neetcode-150",
  targetCompanySlug: null,
  dailySessionSize: 5,
  reviewNewWeakRatio: [50, 30, 20],
  planStartDate: null,
  planTargetDays: 90,
}

interface SettingsStore extends RecallSettings {
  update: (patch: Partial<RecallSettings>) => void
  updateEditor: (patch: Partial<EditorPrefs>) => void
  reset: () => void
}

export const useSettingsStore = create<SettingsStore>()(
  persist(
    (set) => ({
      ...defaultSettings,
      update: (patch) => set((state) => ({ ...state, ...patch })),
      updateEditor: (patch) =>
        set((state) => ({ editor: { ...state.editor, ...patch } })),
      reset: () => set({ ...defaultSettings }),
    }),
    { name: "recall-settings" },
  ),
)
