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
  activeSheetSlug: string
  /** When set, new problems in the daily session are biased toward this company's
   * favourites. null = no company focus. Applies to the next composed session. */
  targetCompanySlug: string | null
  dailySessionSize: number
  targetRetention: number
  /** [review, new, weak] percentages, summing to 100. */
  reviewNewWeakRatio: [number, number, number]
  /** 90-day plan: ISO start date (YYYY-MM-DD) or null if not started yet. */
  planStartDate: string | null
  /** Plan length in days (the deadline horizon). */
  planTargetDays: number
  /** Struggle-gate budgets per difficulty, in minutes (PRD §04/§14). */
  gateBudgetsMinutes: { easy: number; medium: number; hard: number }
  validationLlm: ValidationLlm
  autoSuggestGrade: boolean
  editor: EditorPrefs
  solveLayoutPreset: SolveLayoutPreset
  dailyReminderTime: string
  theme: "dark" | "light"
}

/** Defaults from PRD §14 Settings table. */
export const defaultSettings: RecallSettings = {
  activeSheetSlug: "neetcode-150",
  targetCompanySlug: null,
  dailySessionSize: 5,
  targetRetention: 0.9,
  reviewNewWeakRatio: [50, 30, 20],
  planStartDate: null,
  planTargetDays: 90,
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
