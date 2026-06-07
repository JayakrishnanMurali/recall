import { NextResponse } from "next/server"
import { createSupabaseServerClient } from "@/lib/supabase/server"

/**
 * The clipboard-grader verdict shapes (PRD v3 §04). Recall never calls an LLM —
 * the client copies a strict judge prompt, the user pastes the JSON verdict back,
 * and this route records it as evidence and feeds the Error Engine.
 */
type ApproachBody = {
  kind: "approach"
  text: string
  invariant: string
  sound: boolean
  gap?: string
  /** Pre-verdict self-prediction (calibration): did they expect "sound"? */
  predictedSound?: boolean | null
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
type GradeBody = {
  // design-prompt | machine-coding | explain | behavioral all grade through here.
  kind: "design" | "explanation" | "story"
  scores: Record<string, number>
  verdict: "no-hire" | "lean-no" | "lean-hire" | "hire" | "strong-hire"
  biggestGap?: string
  /** The graded answer text — recorded on the attempt payload. */
  answer?: string
  /** Pre-verdict self-prediction (calibration): did they expect a pass (hire+)? */
  predictedPass?: boolean | null
}

type ValidateBody = ApproachBody | ComplexityBody | GradeBody

/** A verdict at or below this bar is a gap worth logging to the Error Engine. */
const WEAK_VERDICTS = new Set(["no-hire", "lean-no", "lean-hire"])

/**
 * POST /api/validate/[slug] — record a clipboard-grader verdict against the
 * exercise identified by `slug`. By kind it writes to approaches /
 * complexity_checks / design_grades and logs a cross-track error (concept |
 * complexity-miss | design-gap | story-gap) when the verdict is weak.
 *
 * Dynamic route params are async Promises in this Next.js — await them.
 */
export async function POST(
  request: Request,
  { params }: { params: Promise<{ slug: string }> },
) {
  const { slug } = await params
  let body: ValidateBody
  try {
    body = await request.json()
  } catch {
    return NextResponse.json({ error: "BAD_REQUEST" }, { status: 400 })
  }

  const supabase = await createSupabaseServerClient()
  const { data: exercise } = await supabase
    .from("exercises")
    .select("id, competency_id")
    .eq("slug", slug)
    .maybeSingle()
  if (!exercise) {
    return NextResponse.json({ error: "EXERCISE_NOT_FOUND" }, { status: 404 })
  }
  const exerciseId = exercise.id

  // The Error Engine logs against the track when known.
  const trackId = await resolveTrackId(supabase, exercise.competency_id)

  if (body.kind === "approach") {
    await supabase.from("approaches").insert({
      exercise_id: exerciseId,
      text: body.text ?? "",
      invariant: body.invariant ?? "",
      validated: body.sound,
      gap: body.sound ? null : body.gap ?? null,
      predicted_sound: body.predictedSound ?? null,
    })
    if (!body.sound) {
      await supabase.from("errors").insert({
        track_id: trackId,
        exercise_id: exerciseId,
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
      exercise_id: exerciseId,
      claimed_time: body.claimedTime,
      claimed_space: body.claimedSpace,
      actual_time: body.actualTime ?? null,
      actual_space: body.actualSpace ?? null,
      ok,
    })
    if (!ok) {
      const detail = `Claimed time=${body.claimedTime} space=${body.claimedSpace}; actual time=${body.actualTime ?? "?"} space=${body.actualSpace ?? "?"}.`
      await supabase.from("errors").insert({
        track_id: trackId,
        exercise_id: exerciseId,
        class: "complexity-miss",
        tag: "complexity-miss",
        detail,
      })
    }
    return NextResponse.json({ ok: true, conceptualMiss: !ok })
  }

  if (body.kind === "design" || body.kind === "explanation" || body.kind === "story") {
    // A graded subjective answer is an attempt with verdict 'Graded'; the
    // dimension scores + verdict + biggest gap live in design_grades.
    const { data: attempt } = await supabase
      .from("attempts")
      .insert({
        exercise_id: exerciseId,
        payload: body.answer ? { answer: body.answer } : {},
        verdict: "Graded",
        predicted_pass: body.predictedPass ?? null,
      })
      .select("id")
      .single()

    await supabase.from("design_grades").insert({
      attempt_id: attempt?.id ?? null,
      scores: body.scores ?? {},
      verdict: body.verdict,
      biggest_gap: body.biggestGap ?? null,
    })

    const weak = WEAK_VERDICTS.has(body.verdict)
    if (weak) {
      const errorClass = body.kind === "story" ? "story-gap" : "design-gap"
      await supabase.from("errors").insert({
        track_id: trackId,
        exercise_id: exerciseId,
        attempt_id: attempt?.id ?? null,
        class: errorClass,
        tag: errorClass,
        detail: body.biggestGap || `${body.verdict} on ${body.kind} grade.`,
      })
    }
    return NextResponse.json({ ok: true, attemptId: attempt?.id ?? null, weak })
  }

  return NextResponse.json({ error: "BAD_KIND" }, { status: 400 })
}

type ServiceClient = Awaited<ReturnType<typeof createSupabaseServerClient>>

/** competency → track id, for tagging Error Engine rows by track. */
async function resolveTrackId(
  supabase: ServiceClient,
  competencyId: string | null,
): Promise<string | null> {
  if (!competencyId) return null
  const { data } = await supabase
    .from("competencies")
    .select("track_id")
    .eq("id", competencyId)
    .maybeSingle()
  return data?.track_id ?? null
}
