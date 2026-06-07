import { ExerciseWorkbench } from "@/components/solve/exercise-workbench"
import { createSupabaseServerClient } from "@/lib/supabase/server"
import { loadWorkbenchExercise } from "@/lib/exercise/load"

/**
 * The Solve workbench page (PRD v3 §03). The dynamic segment is the EXERCISE
 * slug — Today and the tracks pages link to `/solve/${exerciseSlug}`. It loads
 * the exercise (joined to competency → track + lesson) and renders the shared
 * workbench, which dispatches on `exercise.kind`. A slug that isn't a seeded
 * exercise is treated as a raw LeetCode slug so any DSA problem still opens.
 *
 * Dynamic route params are async Promises in this Next.js — await them.
 */
export default async function SolvePage({
  params,
}: {
  params: Promise<{ slug: string }>
}) {
  const { slug } = await params
  const supabase = await createSupabaseServerClient()
  const { exercise, context } = await loadWorkbenchExercise(supabase, slug)
  return <ExerciseWorkbench exercise={exercise} context={context} />
}
