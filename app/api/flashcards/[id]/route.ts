import { NextResponse } from "next/server"
import { createSupabaseServiceClient } from "@/lib/supabase/server"

const TYPES = ["trigger", "template", "complexity", "pitfall"] as const
type FlashcardType = (typeof TYPES)[number]

/** PATCH /api/flashcards/[id] — edit a flashcard's pattern, type, front, or back. */
export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params
  let body: { patternId?: string; type?: string; front?: string; back?: string }
  try {
    body = await request.json()
  } catch {
    return NextResponse.json({ error: "BAD_REQUEST" }, { status: 400 })
  }

  const patch: Record<string, string> = {}
  if (body.patternId) patch.pattern_id = body.patternId
  if (body.type && TYPES.includes(body.type as FlashcardType)) patch.type = body.type
  if (body.front?.trim()) patch.front = body.front.trim()
  if (body.back?.trim()) patch.back = body.back.trim()
  if (Object.keys(patch).length === 0) {
    return NextResponse.json({ error: "NOTHING_TO_UPDATE" }, { status: 400 })
  }

  const supabase = createSupabaseServiceClient()
  const { error } = await supabase.from("flashcards").update(patch).eq("id", id)
  if (error) return NextResponse.json({ error: "UPDATE_FAILED" }, { status: 500 })
  return NextResponse.json({ ok: true })
}

/** DELETE /api/flashcards/[id] — remove a flashcard and its review card. */
export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params
  const supabase = createSupabaseServiceClient()
  // cards.ref_id is a generic uuid (no FK), so remove the review card explicitly.
  await supabase.from("cards").delete().eq("ref_type", "flashcard").eq("ref_id", id)
  const { error } = await supabase.from("flashcards").delete().eq("id", id)
  if (error) return NextResponse.json({ error: "DELETE_FAILED" }, { status: 500 })
  return NextResponse.json({ ok: true })
}
