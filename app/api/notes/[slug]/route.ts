import { NextResponse } from "next/server"
import { createSupabaseServiceClient } from "@/lib/supabase/server"

/**
 * GET /api/notes/[slug] — your saved recall note for a problem plus your last
 * accepted solution, so when a problem comes back for review you can check your
 * own past trigger/invariant/complexity instead of starting cold.
 */
export async function GET(
  _request: Request,
  { params }: { params: Promise<{ slug: string }> },
) {
  const { slug } = await params
  const supabase = createSupabaseServiceClient()

  const { data: problem } = await supabase
    .from("problems")
    .select("id")
    .eq("lc_slug", slug)
    .maybeSingle()
  if (!problem) {
    return NextResponse.json({ note: null, lastSolution: null })
  }

  const [{ data: note }, { data: lastAccepted }] = await Promise.all([
    supabase
      .from("notes")
      .select("recall_trigger, invariant, time_cx, space_cx, updated_at")
      .eq("problem_id", problem.id)
      .maybeSingle(),
    supabase
      .from("attempts")
      .select("code, created_at")
      .eq("problem_id", problem.id)
      .eq("verdict", "Accepted")
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle(),
  ])

  return NextResponse.json({
    note: note
      ? {
          recallTrigger: note.recall_trigger,
          invariant: note.invariant,
          timeCx: note.time_cx,
          spaceCx: note.space_cx,
          updatedAt: note.updated_at,
        }
      : null,
    lastSolution: lastAccepted?.code ?? null,
  })
}
