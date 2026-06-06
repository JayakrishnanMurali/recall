import type { TrackConfig } from "@/lib/settings/schema"

/**
 * Folds the user's per-track settings into a track→weight focus vector: a
 * disabled track is dropped entirely (no effort flows to it), and an enabled
 * track's weight is scaled by its emphasis (0–1). Tracks with no explicit config
 * default to enabled at full emphasis, so an untuned setup behaves exactly as
 * before. Shared by the session composer (PRD §08) and the plan generator (§05).
 */
export function applyTrackConfig(
  focus: Record<string, number>,
  perTrackConfig: Record<string, TrackConfig> | undefined | null,
): Record<string, number> {
  const config = perTrackConfig ?? {}
  const tuned: Record<string, number> = {}
  for (const [track, weight] of Object.entries(focus)) {
    const cfg = config[track]
    if (cfg?.enabled === false) continue
    const emphasis = cfg?.emphasis ?? 1
    tuned[track] = weight * emphasis
  }
  return tuned
}
