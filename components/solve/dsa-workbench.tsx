"use client"

import { useCallback, useEffect, useState } from "react"
import { toast } from "sonner"
import { Check, CloudUpload, Play, Send, X } from "lucide-react"
import { Button } from "@/components/ui/button"
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip"
import { useEditorStore } from "@/lib/stores/editor-store"
import { useSettingsStore } from "@/lib/stores/settings-store"
import { useStruggleStore } from "@/lib/stores/struggle-store"
import { useAuthStore } from "@/lib/stores/auth-store"
import { useProblem } from "@/lib/hooks/use-problem"
import { runInSandbox, type RunOutcome } from "@/lib/run/sandbox"
import { apiFetch, SessionExpiredError } from "@/lib/api"
import { CodeEditor } from "./code-editor"
import { cn } from "@/lib/utils"

export interface SubmitVerdict {
  accepted: boolean
  statusMsg: string
  totalCorrect: number | null
  totalTestcases: number | null
  runtime: string | null
  runtimePercentile: number | null
  memory: string | null
  memoryPercentile: number | null
  errorMessage: string | null
}

const STARTER_CODE = `/**
 * @param {number[]} nums
 * @return {number}
 */
var solve = function (nums) {
  // your code here
}`

function renderRunOutcome(
  outcome: RunOutcome | null,
  running: boolean,
  source: "local" | "leetcode",
) {
  if (running)
    return (
      <p className="text-muted-foreground">
        {source === "leetcode" ? "Running on LeetCode's judge…" : "Running in sandbox…"}
      </p>
    )
  if (!outcome)
    return (
      <p className="text-muted-foreground">
        <strong className="text-foreground">Run</strong> = local sandbox (instant, offline).{" "}
        <strong className="text-foreground">LC Run</strong> = LeetCode&apos;s judge
        (authoritative pass/fail).
      </p>
    )
  if (outcome.status !== "ok")
    return <p className="text-warning whitespace-pre-wrap">{outcome.message}</p>

  const judged = outcome.cases.filter((testCase) => typeof testCase.passed === "boolean")
  const passedCount = judged.filter((testCase) => testCase.passed).length
  const allKnown = judged.length > 0 && judged.length === outcome.cases.length

  return (
    <div className="space-y-2 py-1">
      <div className="text-[10px] uppercase tracking-wide text-muted-foreground">
        {source === "leetcode" ? "via LeetCode judge" : "via local sandbox"}
      </div>
      {judged.length > 0 ? (
        <div
          className={cn(
            "flex items-center gap-1.5 text-xs font-semibold",
            passedCount === judged.length ? "text-primary" : "text-destructive",
          )}
        >
          {passedCount === judged.length ? (
            <Check className="size-3.5" aria-hidden />
          ) : (
            <X className="size-3.5" aria-hidden />
          )}
          {passedCount}/{judged.length} sample case{judged.length === 1 ? "" : "s"} passed
          {allKnown ? "" : " (others not comparable)"}
        </div>
      ) : null}

      {outcome.cases.map((testCase, index) => {
        const status =
          testCase.error || testCase.passed === false
            ? "fail"
            : testCase.passed === true
              ? "pass"
              : "unknown"
        return (
          <div
            key={index}
            className={cn(
              "rounded border bg-background/40 p-2",
              status === "pass" && "border-primary/40",
              status === "fail" && "border-destructive/40",
              status === "unknown" && "border-border",
            )}
          >
            <div className="flex items-center justify-between">
              <span className="text-muted-foreground">Input: {testCase.input}</span>
              {status === "pass" ? (
                <span className="flex items-center gap-1 text-primary">
                  <Check className="size-3" aria-hidden /> passed
                </span>
              ) : status === "fail" ? (
                <span className="flex items-center gap-1 text-destructive">
                  <X className="size-3" aria-hidden /> failed
                </span>
              ) : null}
            </div>
            {testCase.error ? (
              <div className="text-destructive">Error: {testCase.error}</div>
            ) : (
              <>
                <div className={status === "fail" ? "text-destructive" : "text-foreground/90"}>
                  Output: {testCase.output}
                </div>
                {testCase.expected !== undefined ? (
                  <div className="text-muted-foreground">Expected: {testCase.expected}</div>
                ) : null}
              </>
            )}
            {testCase.logs.length > 0 ? (
              <div className="mt-1 text-foreground/60">
                {testCase.logs.map((line, logIndex) => (
                  <div key={logIndex}>› {line}</div>
                ))}
              </div>
            ) : null}
          </div>
        )
      })}
    </div>
  )
}

function renderVerdict(verdict: SubmitVerdict | null, submitting: boolean) {
  if (submitting)
    return <p className="text-muted-foreground">Submitting to LeetCode & polling…</p>
  if (!verdict)
    return (
      <p className="text-muted-foreground">
        Submit sends your code to LeetCode for the authoritative verdict.
      </p>
    )
  return (
    <div className="space-y-1.5 py-1">
      <div
        className={cn(
          "flex items-center gap-1.5 text-sm font-semibold",
          verdict.accepted ? "text-primary" : "text-destructive",
        )}
      >
        {verdict.accepted ? (
          <Check className="size-4" aria-hidden />
        ) : (
          <X className="size-4" aria-hidden />
        )}
        {verdict.statusMsg}
      </div>
      {verdict.totalCorrect !== null ? (
        <div className="text-muted-foreground">
          {verdict.totalCorrect} / {verdict.totalTestcases} testcases passed
        </div>
      ) : null}
      {verdict.accepted ? (
        <div className="text-muted-foreground">
          runtime {verdict.runtime} (beats {verdict.runtimePercentile?.toFixed(1)}%) ·
          memory {verdict.memory} (beats {verdict.memoryPercentile?.toFixed(1)}%)
        </div>
      ) : null}
      {verdict.errorMessage ? (
        <pre className="mt-1 whitespace-pre-wrap text-destructive">
          {verdict.errorMessage}
        </pre>
      ) : null}
    </div>
  )
}

/**
 * The DSA answer body (PRD v3 §03) — lifted from the v2 Solve workbench nearly
 * verbatim: Monaco + local/LeetCode run + authoritative submit. The LeetCode
 * integration is keyed on the exercise's `lcSlug` (= `exercise.ref_lc_slug`),
 * while editor/struggle state are keyed on `exerciseKey` (the exercise slug) so
 * any LeetCode problem maps to the right buffer.
 *
 * `onAccepted` fires on an Accepted submit so the shared frame can stop the
 * timer and open the capture/grade step.
 */
export function DsaWorkbench({
  exerciseKey,
  lcSlug,
  durationSecondsRef,
  approachGateActive,
  approachGate,
  onAccepted,
  onLiveStarter,
}: {
  /** Exercise slug — keys the editor buffer + struggle state. */
  exerciseKey: string
  /** LeetCode slug for run/submit/sync. */
  lcSlug: string
  durationSecondsRef: { current: number }
  approachGateActive: boolean
  approachGate: React.ReactNode
  onAccepted: () => void
  /** Surface LeetCode's live starter code to the frame (for the desc panel). */
  onLiveStarter?: (starter: string | null) => void
}) {
  const editorPrefs = useSettingsStore((state) => state.editor)
  const buffer = useEditorStore((state) => state.buffers[exerciseKey])
  const setCode = useEditorStore((state) => state.setCode)
  const recordRun = useStruggleStore((state) => state.recordRun)
  const markExpired = useAuthStore((state) => state.markExpired)

  const { data: liveProblem } = useProblem(lcSlug)

  // Seed the buffer with starter code the first time this exercise opens.
  useEffect(() => {
    if (buffer?.code === undefined || buffer.code === "") {
      setCode(exerciseKey, STARTER_CODE)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [exerciseKey])

  // When LeetCode's real starter code arrives, adopt it — but only if the user
  // hasn't edited away from the generic placeholder yet.
  useEffect(() => {
    const current = useEditorStore.getState().buffers[exerciseKey]?.code
    if (liveProblem?.starterCode && (current === undefined || current === STARTER_CODE)) {
      setCode(exerciseKey, liveProblem.starterCode)
    }
    onLiveStarter?.(liveProblem?.starterCode ?? null)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [liveProblem?.starterCode, exerciseKey])

  const code = buffer?.code ?? STARTER_CODE

  const [running, setRunning] = useState(false)
  const [lcRunning, setLcRunning] = useState(false)
  const [runSource, setRunSource] = useState<"local" | "leetcode">("local")
  const [runOutcome, setRunOutcome] = useState<RunOutcome | null>(null)
  const [submitting, setSubmitting] = useState(false)
  const [verdict, setVerdict] = useState<SubmitVerdict | null>(null)
  const [activeOutput, setActiveOutput] = useState<"tests" | "submit">("tests")

  const handleRun = useCallback(async () => {
    setRunning(true)
    setRunSource("local")
    setActiveOutput("tests")
    try {
      const outcome = await runInSandbox(
        code,
        liveProblem?.exampleTestcases ?? "",
        liveProblem?.expectedOutputs ?? [],
      )
      setRunOutcome(outcome)
      const failed =
        outcome.status !== "ok" ||
        outcome.cases.some((testCase) => testCase.error || testCase.passed === false)
      recordRun(exerciseKey, failed)
    } finally {
      setRunning(false)
    }
  }, [code, liveProblem?.exampleTestcases, liveProblem?.expectedOutputs, recordRun, exerciseKey])

  const handleLcRun = useCallback(() => {
    const doLcRun = async (): Promise<void> => {
      setLcRunning(true)
      setRunSource("leetcode")
      setActiveOutput("tests")
      try {
        const outcome = await apiFetch<RunOutcome & { message?: string }>(
          `/api/lc/run/${lcSlug}`,
          {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ code }),
          },
        )
        setRunOutcome(
          outcome.status === "ok"
            ? { status: "ok", cases: outcome.cases ?? [] }
            : { status: "compile-error", message: outcome.message, cases: [] },
        )
        const failed =
          outcome.status !== "ok" ||
          (outcome.cases ?? []).some((testCase) => testCase.passed === false)
        recordRun(exerciseKey, failed)
      } catch (error) {
        if (error instanceof SessionExpiredError) {
          markExpired(() => void doLcRun())
        } else {
          toast.error("LeetCode run failed. Try again.")
        }
      } finally {
        setLcRunning(false)
      }
    }
    void doLcRun()
  }, [code, lcSlug, exerciseKey, recordRun, markExpired])

  const handleSubmit = useCallback(() => {
    const doSubmit = async (): Promise<void> => {
      setSubmitting(true)
      setActiveOutput("submit")
      try {
        const revealedTier =
          useStruggleStore.getState().byExercise[exerciseKey]?.revealedTier ?? null
        const result = await apiFetch<SubmitVerdict>(`/api/lc/submit/${lcSlug}`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            code,
            durationSeconds: durationSecondsRef.current,
            unaided: revealedTier === null,
            hintLevel: revealedTier,
          }),
        })
        setVerdict(result)
        if (result.accepted) {
          onAccepted()
          toast.success("Accepted ✓")
        } else {
          toast.error(result.statusMsg || "Not accepted")
        }
      } catch (error) {
        if (error instanceof SessionExpiredError) {
          markExpired(() => void doSubmit())
        } else {
          toast.error("Submit failed. Try again.")
        }
      } finally {
        setSubmitting(false)
      }
    }
    void doSubmit()
  }, [code, lcSlug, exerciseKey, durationSecondsRef, onAccepted, markExpired])

  return (
    <div className="relative flex h-full flex-col bg-[#0c0f0e]">
      {approachGateActive ? approachGate : null}
      <div className="min-h-0 flex-1">
        <CodeEditor
          value={code}
          onChange={(next) => setCode(exerciseKey, next)}
          fontSize={editorPrefs.fontSize}
          tabWidth={editorPrefs.tabWidth}
          minimap={editorPrefs.minimap}
          wordWrap={editorPrefs.wordWrap}
          vimMode={editorPrefs.vimMode}
        />
      </div>

      <div className="flex max-h-[40%] min-h-[44px] flex-col border-t border-border">
        <div className="flex items-center justify-between gap-2 px-4 py-2">
          <div className="flex items-center gap-1 text-[11px]">
            <button
              onClick={() => setActiveOutput("tests")}
              className={cn(
                "rounded px-2 py-1 font-mono",
                activeOutput === "tests" ? "bg-accent text-foreground" : "text-muted-foreground",
              )}
            >
              Tests
            </button>
            <button
              onClick={() => setActiveOutput("submit")}
              className={cn(
                "rounded px-2 py-1 font-mono",
                activeOutput === "submit" ? "bg-accent text-foreground" : "text-muted-foreground",
              )}
            >
              Submit
            </button>
          </div>
          <div className="flex items-center gap-2">
            <Tooltip>
              <TooltipTrigger asChild>
                <Button size="sm" variant="outline" onClick={handleRun} disabled={running}>
                  <Play className="size-3.5" aria-hidden /> {running ? "Running…" : "Run"}
                </Button>
              </TooltipTrigger>
              <TooltipContent>Local sandbox · instant, offline</TooltipContent>
            </Tooltip>
            <Tooltip>
              <TooltipTrigger asChild>
                <Button size="sm" variant="outline" onClick={handleLcRun} disabled={lcRunning}>
                  <CloudUpload className="size-3.5" aria-hidden />{" "}
                  {lcRunning ? "Running…" : "LC Run"}
                </Button>
              </TooltipTrigger>
              <TooltipContent>LeetCode judge · authoritative sample cases</TooltipContent>
            </Tooltip>
            <Button size="sm" onClick={handleSubmit} disabled={submitting}>
              <Send className="size-3.5" aria-hidden /> {submitting ? "Submitting…" : "Submit"}
            </Button>
          </div>
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto px-4 pb-3 font-mono text-[11px]">
          {activeOutput === "submit"
            ? renderVerdict(verdict, submitting)
            : renderRunOutcome(runOutcome, running || lcRunning, runSource)}
        </div>
      </div>
    </div>
  )
}
