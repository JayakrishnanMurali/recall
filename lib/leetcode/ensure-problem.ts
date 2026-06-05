import "server-only"
import { getLeetCodeClient } from "./client"
import { createSupabaseServiceClient } from "@/lib/supabase/server"

type SupabaseClient = ReturnType<typeof createSupabaseServiceClient>

export interface EnsuredProblem {
  id: string
  lc_slug: string
  title: string
  difficulty: "Easy" | "Medium" | "Hard"
  primary_pattern_id: string | null
}

/** Minimal shape of a leetcode-query problem we rely on. */
interface LcProblemLike {
  questionId?: string
  questionFrontendId?: string
  title?: string
  difficulty?: string
  content?: string | null
  topicTags?: { name: string }[]
}

/** The catch-all pattern for problems solved outside the curated catalog. */
async function uncategorizedPatternId(supabase: SupabaseClient): Promise<string | null> {
  const { data } = await supabase
    .from("patterns")
    .select("id")
    .eq("slug", "uncategorized")
    .maybeSingle()
  if (data) return data.id
  const { data: created } = await supabase
    .from("patterns")
    .insert({ name: "Uncategorized", slug: "uncategorized" })
    .select("id")
    .single()
  return created?.id ?? null
}

/**
 * Returns the catalog row for a slug, creating it from live LeetCode metadata if
 * it isn't already in the catalog (so you can solve & track ANY LeetCode problem,
 * not just the seeded sheets). New problems land under the "uncategorized"
 * pattern. `prefetched` lets a caller that already fetched the LC problem avoid a
 * second round-trip. Returns null if the slug can't be resolved.
 */
export async function ensureProblem(
  slug: string,
  prefetched?: LcProblemLike | null,
): Promise<EnsuredProblem | null> {
  const supabase = createSupabaseServiceClient()
  const { data: existing } = await supabase
    .from("problems")
    .select("id, lc_slug, title, difficulty, primary_pattern_id")
    .eq("lc_slug", slug)
    .maybeSingle()
  if (existing) return existing as EnsuredProblem

  let problem = prefetched ?? null
  if (!problem) {
    const { client } = await getLeetCodeClient()
    problem = (await client.problem(slug)) as LcProblemLike
  }
  if (!problem || !problem.questionId) return null

  const patternId = await uncategorizedPatternId(supabase)
  const difficulty =
    problem.difficulty === "Easy" || problem.difficulty === "Hard"
      ? problem.difficulty
      : "Medium"

  const { data: created } = await supabase
    .from("problems")
    .insert({
      lc_slug: slug,
      lc_question_id: problem.questionFrontendId || problem.questionId,
      title: problem.title ?? slug,
      difficulty,
      primary_pattern_id: patternId,
      topic_tags: (problem.topicTags ?? []).map((tag) => tag.name),
      description_md: problem.content ?? null,
    })
    .select("id, lc_slug, title, difficulty, primary_pattern_id")
    .single()

  return (created as EnsuredProblem) ?? null
}
