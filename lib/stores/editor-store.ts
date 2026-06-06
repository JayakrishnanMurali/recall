import { create } from "zustand"
import { persist } from "zustand/middleware"
import type { SolveLayoutPreset } from "./settings-store"

export type SubmitStatus = "idle" | "running" | "submitting" | "accepted" | "failed"

export interface RunCaseResult {
  label: string
  passed: boolean
  detail?: string
}

/** Per-exercise answer buffer — survives navigation, no layout shift (PRD §15).
 *  For DSA/machine-coding this holds Monaco code; for explain/design/drill the
 *  free-text answer; STAR stories carry their own structured buffer. */
export interface ExerciseBuffer {
  code: string
  runResults: RunCaseResult[]
  submitStatus: SubmitStatus
}

/** Per-exercise Solve-workbench layout, persisted so reloads don't shift. */
export interface LayoutState {
  preset: SolveLayoutPreset
  /** Resizable split position, percentage of the prompt panel. */
  splitPercent: number
  fullscreen: boolean
  zen: boolean
  /** Prompt panel on the right instead of the left. */
  swapped: boolean
}

const defaultLayout: LayoutState = {
  preset: "split-vertical",
  splitPercent: 45,
  fullscreen: false,
  zen: false,
  swapped: false,
}

const emptyBuffer: ExerciseBuffer = {
  code: "",
  runResults: [],
  submitStatus: "idle",
}

interface EditorStore {
  buffers: Record<string, ExerciseBuffer>
  layouts: Record<string, LayoutState>
  getBuffer: (exerciseKey: string) => ExerciseBuffer
  getLayout: (exerciseKey: string) => LayoutState
  setCode: (exerciseKey: string, code: string) => void
  setRunResults: (exerciseKey: string, runResults: RunCaseResult[]) => void
  setSubmitStatus: (exerciseKey: string, submitStatus: SubmitStatus) => void
  updateLayout: (exerciseKey: string, patch: Partial<LayoutState>) => void
}

export const useEditorStore = create<EditorStore>()(
  persist(
    (set, get) => ({
      buffers: {},
      layouts: {},
      getBuffer: (exerciseKey) => get().buffers[exerciseKey] ?? emptyBuffer,
      getLayout: (exerciseKey) => get().layouts[exerciseKey] ?? defaultLayout,
      setCode: (exerciseKey, code) =>
        set((state) => ({
          buffers: {
            ...state.buffers,
            [exerciseKey]: { ...(state.buffers[exerciseKey] ?? emptyBuffer), code },
          },
        })),
      setRunResults: (exerciseKey, runResults) =>
        set((state) => ({
          buffers: {
            ...state.buffers,
            [exerciseKey]: { ...(state.buffers[exerciseKey] ?? emptyBuffer), runResults },
          },
        })),
      setSubmitStatus: (exerciseKey, submitStatus) =>
        set((state) => ({
          buffers: {
            ...state.buffers,
            [exerciseKey]: { ...(state.buffers[exerciseKey] ?? emptyBuffer), submitStatus },
          },
        })),
      updateLayout: (exerciseKey, patch) =>
        set((state) => ({
          layouts: {
            ...state.layouts,
            [exerciseKey]: { ...(state.layouts[exerciseKey] ?? defaultLayout), ...patch },
          },
        })),
    }),
    {
      name: "recall-editor",
      // Only persist layouts; answer buffers stay in memory for the session.
      partialize: (state) => ({ layouts: state.layouts }),
    },
  ),
)
