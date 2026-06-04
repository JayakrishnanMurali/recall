import { create } from "zustand"
import type { DailySession, SessionItem, SessionItemStatus } from "@/lib/types"

/**
 * Today's session: items, the active item, progress, and the skip log
 * (PRD §07/§15). Hydrated from the server; mutations here are optimistic and
 * reconciled by the Session Engine in a later phase.
 */
interface SessionStore {
  session: DailySession | null
  activeIndex: number
  hydrate: (session: DailySession) => void
  setActiveIndex: (index: number) => void
  setItemStatus: (itemId: string, status: SessionItemStatus) => void
  completedCount: () => number
}

export const useSessionStore = create<SessionStore>((set, get) => ({
  session: null,
  activeIndex: 0,
  hydrate: (session) => set({ session, activeIndex: 0 }),
  setActiveIndex: (index) => set({ activeIndex: index }),
  setItemStatus: (itemId, status) =>
    set((state) => {
      if (!state.session) return state
      const items: SessionItem[] = state.session.items.map((item) =>
        item.id === itemId ? { ...item, status } : item,
      )
      const completedCount = items.filter(
        (item) => item.status === "solved",
      ).length
      return { session: { ...state.session, items, completedCount } }
    }),
  completedCount: () =>
    get().session?.items.filter((item) => item.status === "solved").length ?? 0,
}))
