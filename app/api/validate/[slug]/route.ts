import { NextResponse } from "next/server"
import { createSupabaseServiceClient } from "@/lib/supabase/server"

type ApproachBody = {
  kind: "approach"
  text: string
  invariant: string
  sound: boolean
  gap?: string
}
type ComplexityBody = {
  kind: "complexity"
  claimedTime: string
  claimedSpace: string
  timeOk: boolean
  spaceOk: boolean
  actualTime?: string
  actualSpace?: string
}

/**
 * POST /api/validate/[slug] — records an approach or complexity verdict from the
 * clipboard loop (PRD §05). Unsound approaches log a conceptual error; wrong
 * complexity claims log a complexity-miss with claimed-vs-actual.
 */
export async function POST(
  request: Request,
  { params }: { params: Promise<{ slug: string }> },
) {
  const { slug } = await params
  let body: ApproachBody | ComplexityBody
  try {
    body = await request.json()
  } catch {
    return NextResponse.json({ error: "BAD_REQUEST" }, { status: 400 })
  }

  const supabase = createSupabaseServiceClient()
  const { data: problemRow } = await supabase
    .from("problems")
    .select("id")
    .eq("lc_slug", slug)
    .maybeSingle()
  if (!problemRow) return NextResponse.json({ error: "NOT_FOUND" }, { status: 404 })
  const problemId = problemRow.id

  if (body.kind === "approach") {
    await supabase.from("approaches").insert({
      problem_id: problemId,
      text: body.text ?? "",
      invariant: body.invariant ?? "",
      validated: body.sound,
      gap: body.sound ? null : body.gap ?? null,
    })
    if (!body.sound) {
      await supabase.from("errors").insert({
        problem_id: problemId,
        class: "concept",
        tag: "approach-unsound",
        detail: body.gap || "Approach judged unsound by validation.",
      })
    }
    return NextResponse.json({ ok: true, conceptualMiss: !body.sound })
  }

  if (body.kind === "complexity") {
    const ok = body.timeOk && body.spaceOk
    await supabase.from("complexity_checks").insert({
      problem_id: problemId,
      claimed_time: body.claimedTime,
      claimed_space: body.claimedSpace,
      actual_time: body.actualTime ?? null,
      actual_space: body.actualSpace ?? null,
      ok,
    })
    if (!ok) {
      const detail = `Claimed time=${body.claimedTime} space=${body.claimedSpace}; actual time=${body.actualTime ?? "?"} space=${body.actualSpace ?? "?"}.`
      await supabase.from("errors").insert({
        problem_id: problemId,
        class: "complexity-miss",
        tag: "complexity-miss",
        detail,
      })
    }
    return NextResponse.json({ ok: true, conceptualMiss: !ok })
  }

  return NextResponse.json({ error: "BAD_KIND" }, { status: 400 })
}
