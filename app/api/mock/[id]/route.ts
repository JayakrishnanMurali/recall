import { NextResponse } from "next/server"
import { createSupabaseServiceClient } from "@/lib/supabase/server"

/**
 * PATCH /api/mock/[id] — log a mock's outcome / notes after running it (PRD v3
 * §07). Body: { outcome?: { verdict, score, ... }, notes?, scheduledAt? }. The
 * outcome feeds company readiness (mocks-passed).
 */
export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params
  let body: {
    outcome?: Record<string, unknown> | null
    notes?: string | null
    scheduledAt?: string | null
  }
  try {
    body = await request.json()
  } catch {
    return NextResponse.json({ error: "BAD_REQUEST" }, { status: 400 })
  }

  const patch: Record<string, unknown> = {}
  if (body.outcome !== undefined) patch.outcome = body.outcome ?? {}
  if (body.notes !== undefined) patch.notes = body.notes
  if (body.scheduledAt !== undefined) patch.scheduled_at = body.scheduledAt
  if (Object.keys(patch).length === 0) {
    return NextResponse.json({ error: "NOTHING_TO_UPDATE" }, { status: 400 })
  }

  const supabase = createSupabaseServiceClient()
  const { error } = await supabase.from("mocks").update(patch).eq("id", id)
  if (error) {
    console.error("mock update failed", error)
    return NextResponse.json({ error: "UPDATE_FAILED" }, { status: 500 })
  }
  return NextResponse.json({ ok: true })
}
