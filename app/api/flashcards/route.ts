import { NextResponse } from "next/server"
import { createSupabaseServiceClient } from "@/lib/supabase/server"

const TYPES = ["trigger", "template", "complexity", "pitfall"] as const
type FlashcardType = (typeof TYPES)[number]

/**
 * GET /api/flashcards — all flashcards (with pattern name) plus the pattern list
 * for the authoring form. Powers the Cards management page.
 */
export async function GET() {
  const supabase = createSupabaseServiceClient()
  const [{ data: flashcards }, { data: patterns }, { data: cards }] = await Promise.all([
    supabase
      .from("flashcards")
      .select("id, type, front, back, pattern_id, patterns(name)")
      .order("created_at", { ascending: false }),
    supabase.from("patterns").select("id, name, slug").order("name"),
    supabase.from("cards").select("ref_id, due_at").eq("ref_type", "flashcard"),
  ])

  const dueByRef = new Map((cards ?? []).map((c) => [c.ref_id as string, c.due_at as string | null]))

  return NextResponse.json({
    flashcards: (flashcards ?? []).map((flashcard) => {
      const pattern = flashcard.patterns as unknown as { name: string } | null
      return {
        id: flashcard.id,
        type: flashcard.type,
        front: flashcard.front,
        back: flashcard.back,
        patternId: flashcard.pattern_id,
        patternName: pattern?.name ?? null,
        dueAt: dueByRef.get(flashcard.id) ?? null,
      }
    }),
    patterns: (patterns ?? []).map((p) => ({ id: p.id, name: p.name, slug: p.slug })),
  })
}

/**
 * POST /api/flashcards — create a flashcard and seed a due review card for it so
 * it immediately enters the spaced-repetition queue.
 */
export async function POST(request: Request) {
  let body: { patternId?: string; type?: string; front?: string; back?: string }
  try {
    body = await request.json()
  } catch {
    return NextResponse.json({ error: "BAD_REQUEST" }, { status: 400 })
  }

  const front = body.front?.trim()
  const back = body.back?.trim()
  const type = body.type as FlashcardType | undefined
  if (!body.patternId || !front || !back || !type || !TYPES.includes(type)) {
    return NextResponse.json({ error: "MISSING_FIELDS" }, { status: 400 })
  }

  const supabase = createSupabaseServiceClient()
  const { data: created, error } = await supabase
    .from("flashcards")
    .insert({ pattern_id: body.patternId, type, front, back })
    .select("id")
    .single()
  if (error || !created) {
    return NextResponse.json({ error: "CREATE_FAILED" }, { status: 500 })
  }

  // Seed a due FSRS card so it shows up in Review right away.
  await supabase.from("cards").insert({
    ref_type: "flashcard",
    ref_id: created.id,
    due_at: new Date().toISOString(),
    fsrs_state: {},
  })

  return NextResponse.json({ id: created.id })
}
