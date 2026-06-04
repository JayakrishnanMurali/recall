import { notFound } from "next/navigation"
import { SolveWorkbench } from "@/components/solve/solve-workbench"
import { getProblemBySlug, seedProblems } from "@/lib/seed/sheets"
import { getPatternBySlug } from "@/lib/seed/patterns"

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

export default async function SolvePage({
  params,
}: {
  params: Promise<{ slug: string }>
}) {
  const { slug } = await params
  const problem = getProblemBySlug(slug)
  if (!problem) notFound()
  const pattern = getPatternBySlug(problem.primaryPatternSlug)

  return (
    <SolveWorkbench
      problem={problem}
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
