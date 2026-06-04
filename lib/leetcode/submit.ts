import "server-only"
import { USER_AGENT } from "leetcode-query"
import { getActiveSession } from "./session"
import { SessionExpiredError } from "./client"

const BASE_URL = "https://leetcode.com"

export interface SubmissionResult {
  state: string
  statusMsg: string
  totalCorrect: number | null
  totalTestcases: number | null
  runtime: string | null
  runtimePercentile: number | null
  memory: string | null
  memoryPercentile: number | null
  errorMessage: string | null
}

async function authHeaders(slug: string): Promise<HeadersInit> {
  const active = await getActiveSession()
  if (!active) throw new SessionExpiredError()
  return {
    "content-type": "application/json",
    "x-csrftoken": active.csrf,
    cookie: `LEETCODE_SESSION=${active.session}; csrftoken=${active.csrf}`,
    referer: `${BASE_URL}/problems/${slug}/`,
    origin: BASE_URL,
    "user-agent": USER_AGENT,
  }
}

/** POST a solution; returns LeetCode's submission_id. */
export async function submitSolution(
  slug: string,
  internalQuestionId: string,
  code: string,
): Promise<number> {
  const response = await fetch(`${BASE_URL}/problems/${slug}/submit/`, {
    method: "POST",
    headers: await authHeaders(slug),
    body: JSON.stringify({
      lang: "javascript",
      question_id: internalQuestionId,
      typed_code: code,
    }),
  })
  if (response.status === 401 || response.status === 403) throw new SessionExpiredError()
  if (!response.ok) {
    throw new Error(`Submit failed: ${response.status}`)
  }
  const data = (await response.json()) as { submission_id?: number }
  if (!data.submission_id) throw new Error("No submission_id returned")
  return data.submission_id
}

/** Poll a submission's verdict once. */
export async function checkSubmission(
  slug: string,
  submissionId: number,
): Promise<SubmissionResult> {
  const response = await fetch(
    `${BASE_URL}/submissions/detail/${submissionId}/check/`,
    { headers: await authHeaders(slug) },
  )
  if (response.status === 401 || response.status === 403) throw new SessionExpiredError()
  if (!response.ok) throw new Error(`Poll failed: ${response.status}`)
  const data = (await response.json()) as Record<string, unknown>
  return {
    state: String(data.state ?? "PENDING"),
    statusMsg: String(data.status_msg ?? ""),
    totalCorrect: numeric(data.total_correct),
    totalTestcases: numeric(data.total_testcases),
    runtime: data.status_runtime ? String(data.status_runtime) : null,
    runtimePercentile: numeric(data.runtime_percentile),
    memory: data.status_memory ? String(data.status_memory) : null,
    memoryPercentile: numeric(data.memory_percentile),
    errorMessage:
      (data.full_compile_error as string) ??
      (data.full_runtime_error as string) ??
      (data.compile_error as string) ??
      (data.runtime_error as string) ??
      null,
  }
}

/** Submit, then poll until LeetCode finishes judging (or we give up). */
export async function submitAndAwait(
  slug: string,
  internalQuestionId: string,
  code: string,
): Promise<SubmissionResult> {
  const submissionId = await submitSolution(slug, internalQuestionId, code)
  const maxPolls = 20
  for (let attempt = 0; attempt < maxPolls; attempt++) {
    const result = await checkSubmission(slug, submissionId)
    if (result.state === "SUCCESS") return result
    await delay(1000)
  }
  return {
    state: "TIMEOUT",
    statusMsg: "Judging timed out — check LeetCode directly.",
    totalCorrect: null,
    totalTestcases: null,
    runtime: null,
    runtimePercentile: null,
    memory: null,
    memoryPercentile: null,
    errorMessage: null,
  }
}

export interface InterpretResult {
  statusMsg: string
  correct: boolean
  totalCorrect: number | null
  totalTestcases: number | null
  codeAnswers: string[]
  expectedAnswers: string[]
  stdout: string[]
  compileError: string | null
  runtimeError: string | null
}

/**
 * Authoritative sample-case Run via LeetCode's `interpret_solution` (the same
 * endpoint as their "Run Code" button). Returns per-case actual vs expected so
 * pass/fail is correct even for multiple-valid-answer problems. `dataInput` is
 * the newline-delimited sample testcases.
 */
export async function interpretAndAwait(
  slug: string,
  internalQuestionId: string,
  code: string,
  dataInput: string,
): Promise<InterpretResult> {
  const start = await fetch(`${BASE_URL}/problems/${slug}/interpret_solution/`, {
    method: "POST",
    headers: await authHeaders(slug),
    body: JSON.stringify({
      lang: "javascript",
      question_id: internalQuestionId,
      typed_code: code,
      data_input: dataInput,
    }),
  })
  if (start.status === 401 || start.status === 403) throw new SessionExpiredError()
  if (!start.ok) throw new Error(`Interpret failed: ${start.status}`)
  const { interpret_id: interpretId } = (await start.json()) as {
    interpret_id?: string
  }
  if (!interpretId) throw new Error("No interpret_id returned")

  for (let attempt = 0; attempt < 20; attempt++) {
    const response = await fetch(
      `${BASE_URL}/submissions/detail/${interpretId}/check/`,
      { headers: await authHeaders(slug) },
    )
    if (response.status === 401 || response.status === 403) throw new SessionExpiredError()
    if (!response.ok) throw new Error(`Interpret poll failed: ${response.status}`)
    const data = (await response.json()) as Record<string, unknown>
    if (String(data.state ?? "") === "SUCCESS") {
      return {
        statusMsg: String(data.status_msg ?? ""),
        correct: Boolean(data.correct_answer),
        totalCorrect: numeric(data.total_correct),
        totalTestcases: numeric(data.total_testcases),
        codeAnswers: asStringArray(data.code_answer),
        expectedAnswers: asStringArray(data.expected_code_answer),
        stdout: asStringArray(data.std_output_list ?? data.std_output),
        compileError:
          (data.full_compile_error as string) ?? (data.compile_error as string) ?? null,
        runtimeError:
          (data.full_runtime_error as string) ?? (data.runtime_error as string) ?? null,
      }
    }
    await delay(1000)
  }
  throw new Error("Interpret timed out")
}

function asStringArray(value: unknown): string[] {
  if (Array.isArray(value)) return value.map((item) => String(item))
  if (typeof value === "string" && value) return [value]
  return []
}

function numeric(value: unknown): number | null {
  return typeof value === "number" ? value : null
}

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms))
}
