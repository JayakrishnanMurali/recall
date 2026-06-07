import { NextResponse } from "next/server"
import { createSupabaseServerClient } from "@/lib/supabase/server"

interface MockPlanItem {
  slug: string
  title: string
  difficulty: string | null
  kind: string
}

/**
 * GET /api/mock/[id] — the mock plus auto-computed solved/total: how many of its
 * planned questions have a passing attempt (Accepted/Graded) since it started.
 * Powers the runner's "Finish & log" pre-fill.
 */
export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params
  const supabase = await createSupabaseServerClient()
  const { data: mock } = await supabase
    .from("mocks")
    .select("id, type, scheduled_at, outcome, notes, created_at")
    .eq("id", id)
    .maybeSingle()
  if (!mock) return NextResponse.json({ error: "NOT_FOUND" }, { status: 404 })

  const plan = ((mock.outcome as { plan?: MockPlanItem[] } | null)?.plan ?? []) as MockPlanItem[]
  const slugs = plan.map((p) => p.slug)
  const since = mock.scheduled_at ?? mock.created_at ?? new Date(0).toISOString()

  let solved = 0
  if (slugs.length) {
    const { data: exercises } = await supabase
      .from("exercises")
      .select("id, slug")
      .in("slug", slugs)
    const idBySlug = new Map((exercises ?? []).map((e) => [e.slug as string, e.id as string]))
    const ids = slugs.map((s) => idBySlug.get(s)).filter(Boolean) as string[]
    if (ids.length) {
      const { data: passed } = await supabase
        .from("attempts")
        .select("exercise_id")
        .in("verdict", ["Accepted", "Graded"])
        .gte("created_at", since)
        .in("exercise_id", ids)
      solved = new Set((passed ?? []).map((a) => a.exercise_id)).size
    }
  }

  return NextResponse.json({
    id: mock.id,
    type: mock.type,
    scheduledAt: mock.scheduled_at,
    plan,
    solved,
    total: plan.length,
  })
}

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

  const supabase = await createSupabaseServerClient()
  const { error } = await supabase.from("mocks").update(patch).eq("id", id)
  if (error) {
    console.error("mock update failed", error)
    return NextResponse.json({ error: "UPDATE_FAILED" }, { status: 500 })
  }
  return NextResponse.json({ ok: true })
}
