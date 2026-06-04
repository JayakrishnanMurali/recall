import { create } from "zustand"
import { persist } from "zustand/middleware"
import type { SolveLayoutPreset } from "./settings-store"

export type SubmitStatus = "idle" | "running" | "submitting" | "accepted" | "failed"

export interface RunCaseResult {
  label: string
  passed: boolean
  detail?: string
}

/** Per-problem editor buffer — survives navigation, no layout shift (PRD §15). */
export interface ProblemBuffer {
  code: string
  runResults: RunCaseResult[]
  submitStatus: SubmitStatus
}

/** Per-problem Solve-workbench layout, persisted so reloads don't shift. */
export interface LayoutState {
  preset: SolveLayoutPreset
  /** Resizable split position, percentage of the problem panel. */
  splitPercent: number
  fullscreen: boolean
  zen: boolean
  /** Problem panel on the right instead of the left. */
  swapped: boolean
}

const defaultLayout: LayoutState = {
  preset: "split-vertical",
  splitPercent: 45,
  fullscreen: false,
  zen: false,
  swapped: false,
}

const emptyBuffer: ProblemBuffer = {
  code: "",
  runResults: [],
  submitStatus: "idle",
}

interface EditorStore {
  buffers: Record<string, ProblemBuffer>
  layouts: Record<string, LayoutState>
  getBuffer: (slug: string) => ProblemBuffer
  getLayout: (slug: string) => LayoutState
  setCode: (slug: string, code: string) => void
  setRunResults: (slug: string, runResults: RunCaseResult[]) => void
  setSubmitStatus: (slug: string, submitStatus: SubmitStatus) => void
  updateLayout: (slug: string, patch: Partial<LayoutState>) => void
}

export const useEditorStore = create<EditorStore>()(
  persist(
    (set, get) => ({
      buffers: {},
      layouts: {},
      getBuffer: (slug) => get().buffers[slug] ?? emptyBuffer,
      getLayout: (slug) => get().layouts[slug] ?? defaultLayout,
      setCode: (slug, code) =>
        set((state) => ({
          buffers: {
            ...state.buffers,
            [slug]: { ...(state.buffers[slug] ?? emptyBuffer), code },
          },
        })),
      setRunResults: (slug, runResults) =>
        set((state) => ({
          buffers: {
            ...state.buffers,
            [slug]: { ...(state.buffers[slug] ?? emptyBuffer), runResults },
          },
        })),
      setSubmitStatus: (slug, submitStatus) =>
        set((state) => ({
          buffers: {
            ...state.buffers,
            [slug]: { ...(state.buffers[slug] ?? emptyBuffer), submitStatus },
          },
        })),
      updateLayout: (slug, patch) =>
        set((state) => ({
          layouts: {
            ...state.layouts,
            [slug]: { ...(state.layouts[slug] ?? defaultLayout), ...patch },
          },
        })),
    }),
    {
      name: "recall-editor",
      // Only persist layouts; code buffers stay in memory for the session.
      partialize: (state) => ({ layouts: state.layouts }),
    },
  ),
)
