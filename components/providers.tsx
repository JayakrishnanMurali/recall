"use client"

import { useState } from "react"
import {
  MutationCache,
  QueryCache,
  QueryClient,
  QueryClientProvider,
} from "@tanstack/react-query"
import { SessionExpiredError } from "@/lib/api"
import { useAuthStore } from "@/lib/stores/auth-store"
import { SettingsSync } from "@/components/settings-sync"

/**
 * App-wide TanStack Query provider with a 401 re-auth interceptor: any query or
 * mutation that throws SessionExpiredError flips the auth store, which opens the
 * cookie dialog. The triggering action is replayed after re-auth (PRD §09/§15).
 */
export function Providers({ children }: { children: React.ReactNode }) {
  const [queryClient] = useState(() => {
    const onSessionExpired = (error: unknown, retry: () => void) => {
      if (error instanceof SessionExpiredError) {
        useAuthStore.getState().markExpired(retry)
      }
    }
    return new QueryClient({
      defaultOptions: {
        queries: { retry: false, staleTime: 60_000, refetchOnWindowFocus: false },
      },
      queryCache: new QueryCache({
        onError: (error, query) =>
          onSessionExpired(error, () => query.fetch()),
      }),
      mutationCache: new MutationCache({
        onError: (error, _vars, _ctx, mutation) =>
          onSessionExpired(error, () => mutation.execute(mutation.state.variables)),
      }),
    })
  })

  return (
    <QueryClientProvider client={queryClient}>
      <SettingsSync />
      {children}
    </QueryClientProvider>
  )
}
