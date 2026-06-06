import { create } from "zustand"
import { persist } from "zustand/middleware"
import {
  defaultSettings,
  mergeSettings,
  SETTINGS_KEYS,
  type EditorPrefs,
  type RecallSettings,
} from "@/lib/settings/schema"

// Re-export the shared schema so existing `@/lib/stores/settings-store` imports
// keep working after the move to lib/settings/schema.ts.
export {
  defaultSettings,
  type EditorPrefs,
  type RecallSettings,
  type SolveLayoutPreset,
  type TrackConfig,
  type ValidationLlm,
} from "@/lib/settings/schema"

interface SettingsStore extends RecallSettings {
  update: (patch: Partial<RecallSettings>) => void
  updateEditor: (patch: Partial<EditorPrefs>) => void
  reset: () => void
  /** Overwrite the store from the server's copy on boot. Does not re-sync. */
  hydrateFromServer: (settings: RecallSettings) => void
}

/** Pick just the persisted settings keys off the store (drops the actions).
 *  Used by SettingsSync to PUT a clean snapshot to the DB. */
export function settingsSnapshot(state: RecallSettings): RecallSettings {
  const out = {} as Record<keyof RecallSettings, unknown>
  for (const key of SETTINGS_KEYS) out[key] = state[key]
  return out as unknown as RecallSettings
}

// State mutations are purely local and synchronous, so every component reading
// the store re-renders immediately (no refresh needed). Persisting the change to
// the DB and invalidating server-derived queries is owned by SettingsSync, which
// has access to the React Query client.
export const useSettingsStore = create<SettingsStore>()(
  persist(
    (set) => ({
      ...defaultSettings,
      update: (patch) => set((state) => ({ ...state, ...patch })),
      updateEditor: (patch) => set((state) => ({ editor: { ...state.editor, ...patch } })),
      reset: () => set({ ...defaultSettings }),
      hydrateFromServer: (settings) => set({ ...mergeSettings(settings) }),
    }),
    { name: "recall-settings" },
  ),
)
