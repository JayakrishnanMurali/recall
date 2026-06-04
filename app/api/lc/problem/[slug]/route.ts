import { NextResponse } from "next/server"
import { getLeetCodeClient, SessionExpiredError } from "@/lib/leetcode/client"
import { createSupabaseServiceClient } from "@/lib/supabase/server"

/**
 * GET /api/lc/problem/[slug] — live LeetCode metadata via questionData, cached
 * back into the `problems` row (PRD §09). Returns 401 SESSION_EXPIRED when the
 * cookie is no longer valid so the client can pop the re-auth dialog.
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

    // Cache into the catalog row (best-effort; ignore if the problem isn't seeded).
    const supabase = createSupabaseServiceClient()
    await supabase
      .from("problems")
      .update({
        lc_question_id: payload.questionId,
        description_md: problem.content,
        starter_code: starterCode,
      })
      .eq("lc_slug", slug)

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
