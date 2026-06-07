import "server-only"
import type { createSupabaseServerClient } from "@/lib/supabase/server"
import type {
  WorkbenchContext,
  WorkbenchExercise,
} from "@/components/solve/exercise-workbench"
import type { Difficulty, ExerciseKind } from "@/lib/types"

type SupabaseClient = Awaited<ReturnType<typeof createSupabaseServerClient>>

function humanize(slug: string): string {
  return slug
    .split("-")
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ")
}

/**
 * Loads everything the Solve workbench needs for an exercise slug — the exercise
 * joined to its competency → track + lesson — and builds the {exercise, context}
 * pair. Shared by the Solve page and the mock runner so they stay in sync. An
 * unseeded slug falls back to a raw-LeetCode DSA problem (the catch-all path).
 */
export async function loadWorkbenchExercise(
  supabase: SupabaseClient,
  slug: string,
): Promise<{ exercise: WorkbenchExercise; context: WorkbenchContext }> {
  const { data: exerciseRow } = await supabase
    .from("exercises")
    .select(
      "id, competency_id, kind, slug, title, difficulty, prompt_md, constraints_md, ref_lc_slug, topic_tags",
    )
    .eq("slug", slug)
    .maybeSingle()

  if (!exerciseRow) {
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
    return { exercise, context: { gatePattern: null } }
  }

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

  return { exercise, context }
}
