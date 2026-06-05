import { SolveWorkbench } from "@/components/solve/solve-workbench"
import { getProblemBySlug, seedProblems } from "@/lib/seed/sheets"
import { getPatternBySlug } from "@/lib/seed/patterns"
import { ensureProblem } from "@/lib/leetcode/ensure-problem"
import type { Difficulty, Problem } from "@/lib/types"

export function generateStaticParams() {
  return seedProblems.map((problem) => ({ slug: problem.lcSlug }))
}

const STARTER_CODE = `/**
 * @param {number[]} nums
 * @return {number}
 */
var solve = function (nums) {
  // your code here
}`

/** "two-sum" → "Two Sum" for an unseeded slug, until live metadata loads. */
function humanize(slug: string): string {
  return slug
    .split("-")
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ")
}

export default async function SolvePage({
  params,
}: {
  params: Promise<{ slug: string }>
}) {
  const { slug } = await params

  // Fast path: a seeded catalog problem (with its pattern lesson/template).
  const seed = getProblemBySlug(slug)
  if (seed) {
    const pattern = getPatternBySlug(seed.primaryPatternSlug)
    return (
      <SolveWorkbench
        problem={seed}
        patternName={pattern?.name ?? null}
        pattern={
          pattern
            ? {
                name: pattern.name,
                trigger: pattern.trigger,
                lessonMarkdown: pattern.lessonMarkdown,
                templateCode: pattern.templateCode,
              }
            : null
        }
        starterCode={STARTER_CODE}
      />
    )
  }

  // Any other LeetCode slug: create/track it from live metadata (catch-all
  // pattern). If the session is down, fall back to a placeholder the client
  // hydrates from the live fetch — either way the page works, no 404.
  const ensured = await ensureProblem(slug).catch(() => null)
  const problem: Problem = ensured
    ? {
        id: ensured.id,
        lcSlug: ensured.lc_slug,
        title: ensured.title,
        difficulty: ensured.difficulty as Difficulty,
        primaryPatternSlug: "uncategorized",
        topicTags: [],
      }
    : {
        id: "",
        lcSlug: slug,
        title: humanize(slug),
        difficulty: "Medium",
        primaryPatternSlug: "uncategorized",
        topicTags: [],
      }

  return (
    <SolveWorkbench
      problem={problem}
      patternName={null}
      pattern={null}
      starterCode={STARTER_CODE}
    />
  )
}
