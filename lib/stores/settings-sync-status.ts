import { create } from "zustand"

export type SettingsSyncState = "idle" | "saving" | "saved" | "error"

interface SettingsSyncStatusStore {
  status: SettingsSyncState
  setStatus: (status: SettingsSyncState) => void
}

/**
 * The live save state of the settings auto-sync, surfaced as the "Saving… / Saved"
 * indicator on the settings page. Written by SettingsSync, read by the page.
 */
export const useSettingsSyncStatus = create<SettingsSyncStatusStore>((set) => ({
  status: "idle",
  setStatus: (status) => set({ status }),
}))
