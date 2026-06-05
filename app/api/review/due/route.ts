import { NextResponse } from "next/server"
import { createSupabaseServiceClient } from "@/lib/supabase/server"

/**
 * GET /api/review/due — flashcard cards whose FSRS due date has arrived
 * (PRD §06 retrieval layer), most-overdue first, enriched with the flashcard
 * front/back/type and pattern name.
 */
export async function GET() {
  const supabase = createSupabaseServiceClient()
  const nowIso = new Date().toISOString()

  const { data: dueCards } = await supabase
    .from("cards")
    .select("id, ref_id, due_at, fsrs_state")
    .eq("ref_type", "flashcard")
    .lte("due_at", nowIso)
    .order("due_at", { ascending: true })

  // The soonest card coming due (so the caught-up screen can say "back in ~6m").
  const { data: upcoming } = await supabase
    .from("cards")
    .select("due_at")
    .eq("ref_type", "flashcard")
    .gt("due_at", nowIso)
    .order("due_at", { ascending: true })
    .limit(1)
  const nextDueAt = upcoming?.[0]?.due_at ?? null

  const cards = dueCards ?? []
  if (cards.length === 0) return NextResponse.json({ items: [], nextDueAt })

  const flashcardIds = cards.map((card) => card.ref_id)
  const { data: flashcards } = await supabase
    .from("flashcards")
    .select("id, type, front, back, patterns(name)")
    .in("id", flashcardIds)
  const byId = new Map((flashcards ?? []).map((f) => [f.id, f]))

  const items = cards
    .map((card) => {
      const flashcard = byId.get(card.ref_id)
      if (!flashcard) return null
      const pattern = flashcard.patterns as unknown as { name: string } | null
      return {
        cardId: card.id,
        type: flashcard.type,
        front: flashcard.front,
        back: flashcard.back,
        patternName: pattern?.name ?? null,
        fsrsState: card.fsrs_state ?? null,
      }
    })
    .filter(Boolean)

  return NextResponse.json({ items, nextDueAt })
}
