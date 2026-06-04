import { create } from "zustand"

/**
 * Zen mode (PRD §12): hides the sidebar + topbar for distraction-free solving,
 * toggled with the Z key. Shared so the shell and the workbench agree.
 */
interface ZenStore {
  zen: boolean
  toggle: () => void
  set: (zen: boolean) => void
}

export const useZenStore = create<ZenStore>((set) => ({
  zen: false,
  toggle: () => set((state) => ({ zen: !state.zen })),
  set: (zen) => set({ zen }),
}))
