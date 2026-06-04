import { create } from "zustand"

/**
 * LeetCode session validity + the SESSION_EXPIRED re-auth flow (PRD §09/§15).
 * When a server LC action returns 401, the client flips `sessionExpired`, the
 * cookie Dialog opens, and `queuedRetry` is auto-run after re-auth.
 */
interface AuthStore {
  /** Whether the stored LeetCode cookie is currently valid. */
  leetcodeValid: boolean
  /** Drives the session dot + the re-auth Dialog. */
  sessionExpired: boolean
  /** The action to replay once the user re-authenticates. */
  queuedRetry: (() => void) | null
  markValid: () => void
  markExpired: (retry?: () => void) => void
  resolveRetry: () => void
  /** Close the re-auth dialog without changing validity (user dismissed). */
  dismiss: () => void
}

export const useAuthStore = create<AuthStore>((set, get) => ({
  leetcodeValid: true,
  sessionExpired: false,
  queuedRetry: null,
  markValid: () => set({ leetcodeValid: true, sessionExpired: false }),
  markExpired: (retry) =>
    set({ leetcodeValid: false, sessionExpired: true, queuedRetry: retry ?? null }),
  resolveRetry: () => {
    const { queuedRetry } = get()
    queuedRetry?.()
    set({ leetcodeValid: true, sessionExpired: false, queuedRetry: null })
  },
  dismiss: () => set({ sessionExpired: false }),
}))
