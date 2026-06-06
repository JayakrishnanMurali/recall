/**
 * The canonical user-settings shape and defaults — the single source of truth
 * shared by the client store (`lib/stores/settings-store.ts`) and the server
 * (`lib/settings/server.ts`, `/api/settings`). Pure data: no zustand, no
 * "use client", so it imports cleanly into route handlers and Server Components.
 *
 * Settings persist to the singleton `settings` row in Supabase (jsonb `data`),
 * which is what makes a change here "affect the db" and follow you across
 * devices. The client mirrors the row in localStorage for instant paint.
 */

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

/** Per-track activation + emphasis weight, keyed by track slug (PRD v3 §05). */
export interface TrackConfig {
  enabled: boolean
  emphasis: number
}

export interface RecallSettings {
  // ── v3 (PRD v3 §08/§11) ────────────────────────────────────────────────────
  /** ISO date the 6-month goal lands (YYYY-MM-DD) or null pre-onboarding. */
  goalDate: string | null
  /** Target company slugs (drives company readiness + plan focus). */
  targetCompanySlugs: string[]
  /** Available minutes per day; the daily session is sized to this (PRD §08). */
  capacityMinutes: { weekday: number; weekend: number }
  /** Which of the 11 tracks are active + their emphasis weight. Read server-side
   *  by the session composer and the plan generator (PRD §05/§08). */
  perTrackConfig: Record<string, TrackConfig>

  // ── Carried over from v2 ────────────────────────────────────────────────────
  /** FSRS target retention; read server-side when grading/scheduling cards. */
  targetRetention: number
  /** Struggle-gate budgets per difficulty, in minutes (PRD §04/§14). Tuned to
   *  sensible defaults; surfaced in the Solve workbench, not the settings page. */
  gateBudgetsMinutes: { easy: number; medium: number; hard: number }
  validationLlm: ValidationLlm
  autoSuggestGrade: boolean
  editor: EditorPrefs
  solveLayoutPreset: SolveLayoutPreset

  // ── Deprecated v2 fields (still read by surviving v2 stats/sheets views) ────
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
  // deprecated v2 defaults (kept until the v2 pages are removed)
  activeSheetSlug: "neetcode-150",
  targetCompanySlug: null,
  dailySessionSize: 5,
  reviewNewWeakRatio: [50, 30, 20],
  planStartDate: null,
  planTargetDays: 90,
}

/** The persisted-settings keys, used to strip store internals before a PUT and
 *  to merge an incoming partial onto the defaults. */
export const SETTINGS_KEYS = Object.keys(defaultSettings) as (keyof RecallSettings)[]

/** Merge an unknown/partial settings object onto the defaults, keeping only
 *  recognised keys. Used by the server (incoming PUT / stored row) and the
 *  client (server hydrate) so neither trusts arbitrary shapes. */
export function mergeSettings(partial: unknown): RecallSettings {
  const source = (partial ?? {}) as Partial<RecallSettings>
  const merged = { ...defaultSettings }
  for (const key of SETTINGS_KEYS) {
    if (source[key] !== undefined) {
      // Keys are validated against the default set; the cast is safe.
      ;(merged as Record<string, unknown>)[key] = source[key]
    }
  }
  return merged
}
