import { NextResponse } from "next/server"
import { getLeetCodeClient, SessionExpiredError } from "@/lib/leetcode/client"
import { interpretAndAwait } from "@/lib/leetcode/submit"
import { parseEntry } from "@/lib/run/sandbox"

/**
 * POST /api/lc/run/[slug] — authoritative sample-case Run on LeetCode's judge
 * (interpret_solution). Returns per-case actual vs expected + pass/fail in the
 * same shape the Tests panel renders. 401 SESSION_EXPIRED for re-auth.
 */
export async function POST(
  request: Request,
  { params }: { params: Promise<{ slug: string }> },
) {
  const { slug } = await params
  let body: { code?: string }
  try {
    body = await request.json()
  } catch {
    return NextResponse.json({ error: "BAD_REQUEST" }, { status: 400 })
  }
  const code = body.code
  if (!code?.trim()) return NextResponse.json({ error: "EMPTY_CODE" }, { status: 400 })

  try {
    const { client } = await getLeetCodeClient()
    const problem = await client.problem(slug)
    if (!problem?.questionId) {
      return NextResponse.json({ error: "NOT_FOUND" }, { status: 404 })
    }

    const dataInput = problem.exampleTestcases || problem.sampleTestCase || ""
    const result = await interpretAndAwait(slug, problem.questionId, code, dataInput)

    if (result.compileError) {
      return NextResponse.json({ status: "compile-error", message: result.compileError })
    }
    if (result.runtimeError) {
      return NextResponse.json({ status: "runtime-error", message: result.runtimeError })
    }

    // Re-group the sample inputs to label each case (best-effort).
    const paramCount = parseEntry(code)?.paramCount ?? 1
    const lines = dataInput.split("\n").map((line) => line.trim()).filter(Boolean)
    const cases = result.codeAnswers
      .map((output, index) => {
        const expected = result.expectedAnswers[index]
        const inputSlice = lines.slice(index * paramCount, index * paramCount + paramCount)
        return {
          input: inputSlice.join(", ") || `case ${index + 1}`,
          output,
          expected,
          passed: expected !== undefined ? output === expected : null,
          logs: result.stdout[index] ? [result.stdout[index]] : [],
        }
      })
      // Drop LeetCode's trailing empty placeholder entry.
      .filter((testCase, index) => !(testCase.output === "" && !lines[index * paramCount]))

    return NextResponse.json({ status: "ok", source: "leetcode", cases })
  } catch (error) {
    if (error instanceof SessionExpiredError) {
      return NextResponse.json({ error: "SESSION_EXPIRED" }, { status: 401 })
    }
    console.error("lc run failed", error)
    return NextResponse.json({ error: "RUN_FAILED" }, { status: 502 })
  }
}
