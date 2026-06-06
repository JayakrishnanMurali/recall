import { NextResponse } from "next/server"
import { createSupabaseServiceClient } from "@/lib/supabase/server"
import type { UnitType } from "@/lib/types"

interface DueRow {
  id: string
  due_at: string | null
  fsrs_state: unknown
  knowledge_units: {
    type: UnitType
    front: string
    back: string
    competencies: {
      name: string
      tracks: { name: string; slug: string } | null
    } | null
  } | null
}

/**
 * GET /api/review/due — every due FSRS card across all tracks (PRD v3 §09), joined
 * knowledge_units → competencies → tracks. Cards are interleaved by track (round-
 * robin) rather than strict most-overdue order, so a single session spreads across
 * DSA, internals, design, and behavioral instead of front-loading one track.
 */
export async function GET() {
  const supabase = createSupabaseServiceClient()
  const nowIso = new Date().toISOString()

  const { data: dueCards } = await supabase
    .from("cards")
    .select(
      "id, due_at, fsrs_state, knowledge_units(type, front, back, competencies(name, tracks(name, slug)))",
    )
    .lte("due_at", nowIso)
    .order("due_at", { ascending: true })

  // The soonest card coming due (so the caught-up screen can say "back in ~6m").
  const { data: upcoming } = await supabase
    .from("cards")
    .select("due_at")
    .gt("due_at", nowIso)
    .order("due_at", { ascending: true })
    .limit(1)
  const nextDueAt = upcoming?.[0]?.due_at ?? null

  const rows = (dueCards ?? []) as unknown as DueRow[]
  if (rows.length === 0) return NextResponse.json({ items: [], nextDueAt })

  const items = rows
    .map((card) => {
      const unit = card.knowledge_units
      if (!unit) return null
      const competency = unit.competencies
      const track = competency?.tracks ?? null
      return {
        cardId: card.id,
        type: unit.type,
        front: unit.front,
        back: unit.back,
        trackName: track?.name ?? null,
        trackSlug: track?.slug ?? "other",
        competencyName: competency?.name ?? null,
        fsrsState: card.fsrs_state ?? null,
      }
    })
    .filter((item): item is NonNullable<typeof item> => item !== null)

  // Interleave by track: round-robin across per-track queues (each already in
  // most-overdue order) so the session spreads across the whole graph.
  const byTrack = new Map<string, typeof items>()
  for (const item of items) {
    const queue = byTrack.get(item.trackSlug) ?? []
    queue.push(item)
    byTrack.set(item.trackSlug, queue)
  }
  const queues = [...byTrack.values()]
  const interleaved: typeof items = []
  let added = true
  while (added) {
    added = false
    for (const queue of queues) {
      const next = queue.shift()
      if (next) {
        interleaved.push(next)
        added = true
      }
    }
  }

  return NextResponse.json({ items: interleaved, nextDueAt })
}
