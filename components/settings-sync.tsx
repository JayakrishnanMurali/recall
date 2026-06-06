"use client"

import { useEffect, useRef } from "react"
import { useQueryClient, type QueryClient } from "@tanstack/react-query"
import { settingsSnapshot, useSettingsStore } from "@/lib/stores/settings-store"
import { useSettingsSyncStatus } from "@/lib/stores/settings-sync-status"
import type { RecallSettings } from "@/lib/settings/schema"

/**
 * Maps each server-relevant setting to the React Query caches that derive from
 * it. When one of these changes, those queries are invalidated so every page
 * reflects the new value immediately — no manual refresh. Editor/layout/
 * validation prefs are read live from the store, so they need no entry here.
 */
const FIELD_QUERY_KEYS: Partial<Record<keyof RecallSettings, string[][]>> = {
  capacityMinutes: [["today-session"]],
  perTrackConfig: [["today-session"], ["plan"]],
  goalDate: [["plan"], ["readiness"], ["companies"], ["company"]],
  targetCompanySlugs: [["plan"], ["readiness"], ["companies"], ["company"], ["company-problems"]],
  targetRetention: [["review-due"]],
}

function writeSettings(snapshot: RecallSettings): Promise<Response> {
  return fetch("/api/settings", {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(snapshot),
  })
}

/** Invalidate the caches affected by the keys that changed between two snapshots. */
function invalidateChanged(
  queryClient: QueryClient,
  previous: RecallSettings | null,
  next: RecallSettings,
) {
  const seen = new Set<string>()
  for (const key of Object.keys(FIELD_QUERY_KEYS) as (keyof RecallSettings)[]) {
    const changed =
      !previous || JSON.stringify(previous[key]) !== JSON.stringify(next[key])
    if (!changed) continue
    for (const queryKey of FIELD_QUERY_KEYS[key]!) {
      const id = queryKey.join("/")
      if (seen.has(id)) continue
      seen.add(id)
      void queryClient.invalidateQueries({ queryKey })
    }
  }
}

/**
 * Owns settings persistence and cross-page reactivity (the store itself only
 * holds in-memory + localStorage state, which already updates store-reading
 * components live). On boot it reconciles with the server without clobbering
 * fresh local edits; thereafter it debounces a write-through on every change,
 * then invalidates exactly the server-derived queries that the change affects.
 * Renders nothing.
 */
export function SettingsSync() {
  const queryClient = useQueryClient()
  const setStatus = useSettingsSyncStatus((state) => state.setStatus)
  const baselineRef = useRef<RecallSettings | null>(null)
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const bootedRef = useRef(false)

  // Boot: pull the server copy once. If a row exists it wins (cross-device sync);
  // if not, keep local and seed the row from it so an empty DB never resets you.
  useEffect(() => {
    let cancelled = false
    fetch("/api/settings")
      .then((response) => (response.ok ? response.json() : null))
      .then((data) => {
        if (cancelled) return
        if (data?.exists && data.settings) {
          useSettingsStore.getState().hydrateFromServer(data.settings)
        } else {
          void writeSettings(settingsSnapshot(useSettingsStore.getState())).catch(() => {})
        }
        baselineRef.current = settingsSnapshot(useSettingsStore.getState())
        bootedRef.current = true
      })
      .catch(() => {
        baselineRef.current = settingsSnapshot(useSettingsStore.getState())
        bootedRef.current = true
      })
    return () => {
      cancelled = true
    }
  }, [])

  // Persist + targeted invalidate on every local change (debounced).
  useEffect(() => {
    const unsubscribe = useSettingsStore.subscribe(() => {
      if (!bootedRef.current) return
      const next = settingsSnapshot(useSettingsStore.getState())
      if (JSON.stringify(next) === JSON.stringify(baselineRef.current)) return
      setStatus("saving")
      if (timerRef.current) clearTimeout(timerRef.current)
      timerRef.current = setTimeout(async () => {
        const previous = baselineRef.current
        try {
          const response = await writeSettings(next)
          if (!response.ok) throw new Error()
          baselineRef.current = next
          invalidateChanged(queryClient, previous, next)
          setStatus("saved")
        } catch {
          setStatus("error")
        }
      }, 500)
    })
    return () => unsubscribe()
  }, [queryClient, setStatus])

  return null
}
