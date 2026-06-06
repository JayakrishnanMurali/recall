import { NextResponse } from "next/server"
import { getLeetCodeClient, SessionExpiredError } from "@/lib/leetcode/client"

/**
 * GET /api/lc/problem/[slug] — live LeetCode metadata via questionData for the
 * DSA workbench (description, examples, starter, expected outputs). v3 doesn't
 * cache it (the `problems` table is gone; the exercise catalog is authored), so
 * this is a pure live read. Returns 401 SESSION_EXPIRED for the re-auth dialog.
 */
export async function GET(
  _request: Request,
  { params }: { params: Promise<{ slug: string }> },
) {
  const { slug } = await params
  try {
    const { client } = await getLeetCodeClient()
    const problem = await client.problem(slug)

    if (!problem || !problem.questionId) {
      return NextResponse.json({ error: "NOT_FOUND" }, { status: 404 })
    }

    const starterCode =
      problem.codeSnippets?.find((snippet) => snippet.langSlug === "javascript")?.code ??
      null

    const payload = {
      slug: problem.titleSlug,
      questionId: problem.questionFrontendId || problem.questionId,
      title: problem.title,
      difficulty: problem.difficulty,
      isPaidOnly: problem.isPaidOnly,
      contentHtml: problem.content,
      exampleTestcases: problem.exampleTestcases,
      sampleTestCase: problem.sampleTestCase,
      // Expected answers parsed from the "Output:" lines in the examples, so the
      // local Run can show pass/fail (LeetCode's API omits these otherwise).
      expectedOutputs: extractExpectedOutputs(problem.content),
      hints: problem.hints ?? [],
      topicTags: (problem.topicTags ?? []).map((tag) => ({
        name: tag.name,
        slug: tag.slug,
      })),
      starterCode,
    }

    return NextResponse.json(payload)
  } catch (error) {
    if (error instanceof SessionExpiredError) {
      return NextResponse.json({ error: "SESSION_EXPIRED" }, { status: 401 })
    }
    console.error("problem fetch failed", error)
    return NextResponse.json({ error: "FETCH_FAILED" }, { status: 502 })
  }
}

/**
 * Pull the `Output: …` values out of a problem's example blocks, in order, so
 * they line up 1:1 with the parsed sample inputs. Heuristic — some problems
 * (multiple valid answers, custom equality) won't match exactly; Submit stays
 * authoritative.
 */
function extractExpectedOutputs(contentHtml: string | null): string[] {
  if (!contentHtml) return []
  const text = contentHtml
    .replace(/<[^>]+>/g, "")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
  const outputs: string[] = []
  const matcher = /Output:\s*([^\n]+)/gi
  let match: RegExpExecArray | null
  while ((match = matcher.exec(text)) !== null) {
    outputs.push(match[1].trim())
  }
  return outputs
}
