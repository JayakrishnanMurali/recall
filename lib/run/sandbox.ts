/**
 * Local Run sandbox (PRD §09): executes the user's JS against the problem's
 * visible sample cases inside a Web Worker with no DOM and network access
 * stripped, and a hard timeout enforced by terminating the worker from the main
 * thread (a worker can't interrupt its own infinite loop). Instant, unlimited,
 * offline — the authoritative verdict still comes from Submit.
 */

export interface RunCaseOutcome {
  input: string
  output?: string
  expected?: string
  /** true/false when an expected answer is known, null when it can't be compared. */
  passed?: boolean | null
  error?: string
  logs: string[]
}

/** Normalise a value string so [0,1] === [0, 1] and "x" === "x". */
function normalizeValue(value: string): string {
  try {
    return JSON.stringify(JSON.parse(value))
  } catch {
    return value.trim()
  }
}

export interface RunOutcome {
  status: "ok" | "timeout" | "compile-error" | "no-entry" | "no-cases"
  message?: string
  cases: RunCaseOutcome[]
}

const RUN_TIMEOUT_MS = 4000

/** Find the entry function name + parameter count from LeetCode JS starter. */
export function parseEntry(
  code: string,
): { functionName: string; paramCount: number } | null {
  const assigned = code.match(/(?:var|let|const)\s+(\w+)\s*=\s*function\s*\(([^)]*)\)/)
  const declared = code.match(/function\s+(\w+)\s*\(([^)]*)\)/)
  const arrow = code.match(/(?:var|let|const)\s+(\w+)\s*=\s*\(([^)]*)\)\s*=>/)
  const match = assigned ?? declared ?? arrow
  if (!match) return null
  const params = match[2]
    .split(",")
    .map((part) => part.trim())
    .filter(Boolean)
  return { functionName: match[1], paramCount: Math.max(1, params.length) }
}

/** Group LeetCode's newline-delimited example inputs into per-case arg arrays. */
export function parseCases(
  exampleTestcases: string,
  paramCount: number,
): { raw: string; args: unknown[] }[] {
  const lines = exampleTestcases
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean)
  const cases: { raw: string; args: unknown[] }[] = []
  for (let i = 0; i + paramCount <= lines.length; i += paramCount) {
    const slice = lines.slice(i, i + paramCount)
    try {
      const args = slice.map((line) => JSON.parse(line))
      cases.push({ raw: slice.join(", "), args })
    } catch {
      // Skip a case we can't parse as JSON args.
    }
  }
  return cases
}

const WORKER_SOURCE = `
self.onmessage = (event) => {
  const { code, functionName, cases } = event.data;
  // Strip network/import access — sandbox is compute-only.
  try { self.fetch = undefined; } catch {}
  try { self.XMLHttpRequest = undefined; } catch {}
  try { self.importScripts = undefined; } catch {}
  try { self.WebSocket = undefined; } catch {}

  let entry;
  try {
    const factory = new Function(code + "\\n; return typeof " + functionName + " !== 'undefined' ? " + functionName + " : undefined;");
    entry = factory();
  } catch (err) {
    self.postMessage({ kind: "compile-error", message: String(err && err.message || err) });
    return;
  }
  if (typeof entry !== "function") {
    self.postMessage({ kind: "no-entry" });
    return;
  }

  const results = [];
  for (const testCase of cases) {
    const logs = [];
    const originalLog = console.log;
    console.log = (...args) => logs.push(args.map((a) => {
      try { return typeof a === "object" ? JSON.stringify(a) : String(a); } catch { return String(a); }
    }).join(" "));
    try {
      const cloned = JSON.parse(JSON.stringify(testCase.args));
      const output = entry(...cloned);
      results.push({ input: testCase.raw, output: JSON.stringify(output), logs });
    } catch (err) {
      results.push({ input: testCase.raw, error: String(err && err.message || err), logs });
    } finally {
      console.log = originalLog;
    }
  }
  self.postMessage({ kind: "ok", results });
};
`

export async function runInSandbox(
  code: string,
  exampleTestcases: string,
  expectedOutputs: string[] = [],
): Promise<RunOutcome> {
  const entry = parseEntry(code)
  if (!entry) {
    return {
      status: "no-entry",
      message: "Couldn't find a function to run (design/class problems run via Submit).",
      cases: [],
    }
  }
  const cases = parseCases(exampleTestcases, entry.paramCount)
  if (cases.length === 0) {
    return {
      status: "no-cases",
      message: "No parseable sample cases — use Submit for the full test suite.",
      cases: [],
    }
  }

  const blobUrl = URL.createObjectURL(
    new Blob([WORKER_SOURCE], { type: "text/javascript" }),
  )
  const worker = new Worker(blobUrl)

  return new Promise<RunOutcome>((resolve) => {
    const timer = setTimeout(() => {
      worker.terminate()
      URL.revokeObjectURL(blobUrl)
      resolve({
        status: "timeout",
        message: `Timed out after ${RUN_TIMEOUT_MS / 1000}s (possible infinite loop).`,
        cases: [],
      })
    }, RUN_TIMEOUT_MS)

    worker.onmessage = (event: MessageEvent) => {
      clearTimeout(timer)
      worker.terminate()
      URL.revokeObjectURL(blobUrl)
      const data = event.data
      if (data.kind === "compile-error") {
        resolve({ status: "compile-error", message: data.message, cases: [] })
      } else if (data.kind === "no-entry") {
        resolve({
          status: "no-entry",
          message: `Function "${entry.functionName}" wasn't defined.`,
          cases: [],
        })
      } else {
        const cases: RunCaseOutcome[] = (data.results as RunCaseOutcome[]).map(
          (testCase, index) => {
            const expected = expectedOutputs[index]
            if (testCase.error || expected === undefined || testCase.output === undefined) {
              return { ...testCase, expected, passed: expected ? null : undefined }
            }
            return {
              ...testCase,
              expected,
              passed: normalizeValue(testCase.output) === normalizeValue(expected),
            }
          },
        )
        resolve({ status: "ok", cases })
      }
    }

    worker.onerror = (event) => {
      clearTimeout(timer)
      worker.terminate()
      URL.revokeObjectURL(blobUrl)
      resolve({ status: "compile-error", message: event.message, cases: [] })
    }

    worker.postMessage({ code, functionName: entry.functionName, cases })
  })
}
