import { NextResponse } from "next/server"
import { createSupabaseServerClient } from "@/lib/supabase/server"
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

function toItem(card: DueRow) {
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
}

const CARD_SELECT =
  "id, due_at, fsrs_state, knowledge_units(type, front, back, competencies(name, tracks(name, slug)))"

/**
 * GET /api/review/due — the FSRS flip-card review queue (PRD v3 §09).
 *  - default: every DUE card across all tracks, interleaved by track (round-robin)
 *    so a session spreads across the graph instead of front-loading one track.
 *  - ?competency=<slug>: that competency's cards (due first, then the rest) so you
 *    can review a single competency in place (e.g. from a Tracks modal) — even if
 *    nothing is strictly due yet.
 */
export async function GET(request: Request) {
  const supabase = await createSupabaseServerClient()
  const nowIso = new Date().toISOString()
  const competencySlug = new URL(request.url).searchParams.get("competency")

  // ── Competency-scoped (in-place review from Tracks) ─────────────────────────
  if (competencySlug) {
    const { data: competency } = await supabase
      .from("competencies")
      .select("id")
      .eq("slug", competencySlug)
      .maybeSingle()
    if (!competency) return NextResponse.json({ items: [], nextDueAt: null })

    const { data: unitRows } = await supabase
      .from("knowledge_units")
      .select("id")
      .eq("competency_id", competency.id)
    const unitIds = (unitRows ?? []).map((u) => u.id as string)
    if (unitIds.length === 0) return NextResponse.json({ items: [], nextDueAt: null })

    const { data: cards } = await supabase
      .from("cards")
      .select(CARD_SELECT)
      .in("unit_id", unitIds)
      .order("due_at", { ascending: true, nullsFirst: false })

    const items = ((cards ?? []) as unknown as DueRow[])
      .map(toItem)
      .filter((item): item is NonNullable<typeof item> => item !== null)
    return NextResponse.json({ items, nextDueAt: null })
  }

  // ── Default: due across all tracks, interleaved ─────────────────────────────
  const { data: dueCards } = await supabase
    .from("cards")
    .select(CARD_SELECT)
    .lte("due_at", nowIso)
    .order("due_at", { ascending: true })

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
    .map(toItem)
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
