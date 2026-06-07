import { NextResponse } from "next/server"
import { createSupabaseServerClient } from "@/lib/supabase/server"
import type { ComposedItem } from "@/lib/session/compose"

function todayString(): string {
  return new Date().toISOString().slice(0, 10)
}

/**
 * POST /api/session/action — skip or defer a session item (PRD §07).
 * Skip: mark skipped, log a knowledge-gap error, requeue tomorrow (the compose
 * step pulls prior-day skips). Defer: move to the end of today, no penalty.
 */
export async function POST(request: Request) {
  let body: { itemId?: string; action?: "skip" | "defer" }
  try {
    body = await request.json()
  } catch {
    return NextResponse.json({ error: "BAD_REQUEST" }, { status: 400 })
  }
  if (!body.itemId || (body.action !== "skip" && body.action !== "defer")) {
    return NextResponse.json({ error: "BAD_REQUEST" }, { status: 400 })
  }

  const supabase = await createSupabaseServerClient()
  const today = todayString()
  const { data: session } = await supabase
    .from("sessions")
    .select("items")
    .eq("date", today)
    .maybeSingle()
  if (!session) return NextResponse.json({ error: "NO_SESSION" }, { status: 404 })

  let items = (session.items as ComposedItem[]) ?? []
  const target = items.find((item) => item.id === body.itemId)
  if (!target) return NextResponse.json({ error: "ITEM_NOT_FOUND" }, { status: 404 })

  if (body.action === "skip") {
    items = items.map((item) =>
      item.id === body.itemId ? { ...item, status: "skipped" as const } : item,
    )
    // Log the knowledge gap (Error Engine, conceptual class).
    const exerciseId =
      target.kind === "exercise" || target.kind === "drill" ? target.refId : null
    const { data: track } = await supabase
      .from("tracks")
      .select("id")
      .eq("slug", target.trackSlug)
      .maybeSingle()
    await supabase.from("errors").insert({
      track_id: track?.id ?? null,
      exercise_id: exerciseId,
      class: "concept",
      tag: "knowledge-gap",
      detail: "Skipped in the daily session; didn't know the approach.",
    })
  } else {
    // Defer: move to the end, keep it pending, flag the note.
    const rest = items.filter((item) => item.id !== body.itemId)
    const deferred: ComposedItem = {
      ...target,
      status: "pending",
      note: target.note.startsWith("(deferred)") ? target.note : `(deferred) ${target.note}`,
    }
    items = [...rest, deferred]
  }

  const isResolved = (item: ComposedItem) =>
    item.status === "solved" || item.status === "skipped"
  const allResolved = items.length > 0 && items.every(isResolved)
  await supabase
    .from("sessions")
    .update({
      items,
      completed_count: items.filter((i) => i.status === "solved").length,
      status: allResolved ? "complete" : "active",
    })
    .eq("date", today)

  return NextResponse.json({ ok: true })
}
