import { NextResponse } from "next/server"
import { createSupabaseServerClient } from "@/lib/supabase/server"

/**
 * GET /api/exercise/[slug] — load one exercise by its slug, joined to its
 * competency → track + module + lesson. Returns everything the Solve workbench
 * needs to render any exercise kind (DSA prompt, design prompt, behavioral STAR,
 * explain, drill, machine-coding). For DSA exercises `refLcSlug` is the LeetCode
 * slug the LC integration is keyed on.
 *
 * Dynamic route params are async Promises in this Next.js — await them.
 */
export async function GET(
  _request: Request,
  { params }: { params: Promise<{ slug: string }> },
) {
  const { slug } = await params
  const supabase = await createSupabaseServerClient()

  const { data: exercise } = await supabase
    .from("exercises")
    .select(
      "id, competency_id, kind, slug, title, difficulty, prompt_md, constraints_md, ref_lc_slug, topic_tags, est_minutes",
    )
    .eq("slug", slug)
    .maybeSingle()

  if (!exercise) {
    return NextResponse.json({ error: "EXERCISE_NOT_FOUND" }, { status: 404 })
  }

  const { data: competency } = await supabase
    .from("competencies")
    .select("id, track_id, module_id, slug, name, description")
    .eq("id", exercise.competency_id)
    .maybeSingle()

  const [trackResult, moduleResult, lessonResult] = await Promise.all([
    competency?.track_id
      ? supabase
          .from("tracks")
          .select("slug, name")
          .eq("id", competency.track_id)
          .maybeSingle()
      : Promise.resolve({ data: null }),
    competency?.module_id
      ? supabase
          .from("modules")
          .select("slug, name")
          .eq("id", competency.module_id)
          .maybeSingle()
      : Promise.resolve({ data: null }),
    competency?.id
      ? supabase
          .from("lessons")
          .select("body_md, template_code, pitfalls_md")
          .eq("competency_id", competency.id)
          .maybeSingle()
      : Promise.resolve({ data: null }),
  ])

  const track = trackResult.data
  const moduleRow = moduleResult.data
  const lesson = lessonResult.data

  return NextResponse.json({
    exercise: {
      id: exercise.id,
      kind: exercise.kind,
      slug: exercise.slug,
      title: exercise.title,
      difficulty: exercise.difficulty,
      promptMarkdown: exercise.prompt_md ?? "",
      constraintsMarkdown: exercise.constraints_md ?? "",
      refLcSlug: exercise.ref_lc_slug ?? null,
      topicTags: exercise.topic_tags ?? [],
      estimateMinutes: exercise.est_minutes,
    },
    competency: competency
      ? {
          slug: competency.slug,
          name: competency.name,
          description: competency.description,
        }
      : null,
    track: track ? { slug: track.slug, name: track.name } : null,
    module: moduleRow ? { slug: moduleRow.slug, name: moduleRow.name } : null,
    lesson: lesson
      ? {
          bodyMarkdown: lesson.body_md ?? "",
          templateCode: lesson.template_code ?? "",
          pitfallsMarkdown: lesson.pitfalls_md ?? "",
        }
      : null,
  })
}
