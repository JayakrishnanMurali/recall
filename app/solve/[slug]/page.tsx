import {
  ExerciseWorkbench,
  type WorkbenchContext,
  type WorkbenchExercise,
} from "@/components/solve/exercise-workbench"
import { createSupabaseServiceClient } from "@/lib/supabase/server"
import type { Difficulty, ExerciseKind } from "@/lib/types"

/** "two-sum" → "Two Sum" for an unseeded LeetCode slug, until live metadata loads. */
function humanize(slug: string): string {
  return slug
    .split("-")
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ")
}

/**
 * The Solve workbench page (PRD v3 §03). The dynamic segment is the EXERCISE
 * slug — Today and the tracks pages link to `/solve/${exerciseSlug}`. It loads
 * the exercise joined to its competency → track + module + lesson and renders
 * the shared workbench, which dispatches on `exercise.kind`. A slug that isn't a
 * seeded exercise is treated as a raw LeetCode slug (the v2 catch-all path) so
 * any DSA problem still opens.
 *
 * Dynamic route params are async Promises in this Next.js — await them.
 */
export default async function SolvePage({
  params,
}: {
  params: Promise<{ slug: string }>
}) {
  const { slug } = await params
  const supabase = createSupabaseServiceClient()

  const { data: exerciseRow } = await supabase
    .from("exercises")
    .select(
      "id, competency_id, kind, slug, title, difficulty, prompt_md, constraints_md, ref_lc_slug, topic_tags",
    )
    .eq("slug", slug)
    .maybeSingle()

  if (exerciseRow) {
    const { data: competency } = await supabase
      .from("competencies")
      .select("id, track_id, name")
      .eq("id", exerciseRow.competency_id)
      .maybeSingle()

    const [trackResult, lessonResult] = await Promise.all([
      competency?.track_id
        ? supabase.from("tracks").select("name").eq("id", competency.track_id).maybeSingle()
        : Promise.resolve({ data: null }),
      competency?.id
        ? supabase
            .from("lessons")
            .select("body_md, template_code, pitfalls_md")
            .eq("competency_id", competency.id)
            .maybeSingle()
        : Promise.resolve({ data: null }),
    ])

    const lesson = lessonResult.data
    const exercise: WorkbenchExercise = {
      slug: exerciseRow.slug,
      kind: exerciseRow.kind as ExerciseKind,
      title: exerciseRow.title,
      difficulty: (exerciseRow.difficulty as Difficulty | null) ?? null,
      promptMarkdown: exerciseRow.prompt_md ?? "",
      constraintsMarkdown: exerciseRow.constraints_md ?? "",
      refLcSlug: exerciseRow.ref_lc_slug ?? null,
      topicTags: exerciseRow.topic_tags ?? [],
    }

    const context: WorkbenchContext = {
      trackName: trackResult.data?.name ?? null,
      competencyName: competency?.name ?? null,
      lesson: lesson
        ? {
            bodyMarkdown: lesson.body_md ?? "",
            templateCode: lesson.template_code ?? "",
            pitfallsMarkdown: lesson.pitfalls_md ?? "",
          }
        : null,
      // For DSA, the lesson doubles as the struggle-gate nudge/hint/solution.
      gatePattern:
        exerciseRow.kind === "dsa-problem" && lesson
          ? {
              name: competency?.name ?? exerciseRow.title,
              trigger: "",
              lessonMarkdown: lesson.body_md ?? "",
              templateCode: lesson.template_code ?? "",
            }
          : null,
    }

    return <ExerciseWorkbench exercise={exercise} context={context} />
  }

  // Unseeded slug → treat as a raw LeetCode DSA problem (the catch-all path).
  // The workbench hydrates the title/description/starter from live LeetCode
  // metadata via useProblem(refLcSlug).
  const exercise: WorkbenchExercise = {
    slug,
    kind: "dsa-problem",
    title: humanize(slug),
    difficulty: "Medium",
    promptMarkdown: "",
    constraintsMarkdown: "",
    refLcSlug: slug,
    topicTags: [],
  }

  return <ExerciseWorkbench exercise={exercise} context={{ gatePattern: null }} />
}
