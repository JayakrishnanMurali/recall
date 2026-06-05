"use client"

import { useCallback, useEffect, useRef, useState } from "react"
import { toast } from "sonner"
import {
  ArrowLeftRight,
  Check,
  CloudUpload,
  LayoutTemplate,
  Maximize2,
  Minimize2,
  Play,
  Send,
  Timer,
  Focus,
  X,
  PenLine,
  FileText,
  Lightbulb,
  Lock,
  BookOpenCheck,
  StickyNote,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip"
import {
  ResizableHandle,
  ResizablePanel,
  ResizablePanelGroup,
} from "@/components/ui/resizable"
import { CodeEditor } from "./code-editor"
import { CaptureDialog } from "./capture-dialog"
import { StruggleGates, type GatePattern } from "./struggle-gates"
import { ValidationPanel } from "./validation-panel"
import type { StruggleTier } from "@/lib/types"
import type { RecallGradeLabel } from "@/lib/fsrs/scheduler"
import { useEditorStore } from "@/lib/stores/editor-store"
import {
  useSettingsStore,
  type SolveLayoutPreset,
} from "@/lib/stores/settings-store"
import { useStruggleStore } from "@/lib/stores/struggle-store"
import { useAuthStore } from "@/lib/stores/auth-store"
import { useZenStore } from "@/lib/stores/zen-store"
import { useProblem } from "@/lib/hooks/use-problem"
import { useNote, type SavedNote } from "@/lib/hooks/use-note"
import { runInSandbox, type RunOutcome } from "@/lib/run/sandbox"
import { apiFetch, SessionExpiredError } from "@/lib/api"
import type { Difficulty, Problem } from "@/lib/types"
import { cn } from "@/lib/utils"

interface SubmitVerdict {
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

const difficultyColor: Record<Difficulty, string> = {
  Easy: "text-primary",
  Medium: "text-warning",
  Hard: "text-destructive",
}

function formatClock(totalSeconds: number): string {
  const minutes = Math.floor(totalSeconds / 60)
  const seconds = totalSeconds % 60
  return `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`
}

/**
 * Live active-time timer that pauses while the tab is hidden — mirrors the
 * struggle-gate rule that idling doesn't count (PRD §04).
 */
function useActiveTimer(active: boolean) {
  const [seconds, setSeconds] = useState(0)
  useEffect(() => {
    if (!active) return // frozen once the problem is solved
    const interval = setInterval(() => {
      if (document.visibilityState === "visible") {
        setSeconds((value) => value + 1)
      }
    }, 1000)
    return () => clearInterval(interval)
  }, [active])
  return seconds
}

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

export function SolveWorkbench({
  problem,
  patternName,
  pattern,
  starterCode,
}: {
  problem: Problem
  patternName: string | null
  pattern: GatePattern | null
  starterCode: string
}) {
  const containerRef = useRef<HTMLDivElement>(null)
  const slug = problem.lcSlug

  const gateBudgets = useSettingsStore((state) => state.gateBudgetsMinutes)
  const editorPrefs = useSettingsStore((state) => state.editor)
  const defaultPreset = useSettingsStore((state) => state.solveLayoutPreset)

  // Per-problem layout if set, otherwise the preset from Settings.
  const layout = useEditorStore((state) => state.layouts[slug]) ?? {
    preset: defaultPreset,
    splitPercent: 45,
    fullscreen: false,
    zen: false,
    swapped: false,
  }
  const buffer = useEditorStore((state) => state.buffers[slug])
  const setCode = useEditorStore((state) => state.setCode)
  const updateLayout = useEditorStore((state) => state.updateLayout)

  const [timerStopped, setTimerStopped] = useState(false)
  const elapsed = useActiveTimer(!timerStopped)
  const elapsedRef = useRef(elapsed)
  elapsedRef.current = elapsed
  const [isFullscreen, setIsFullscreen] = useState(false)

  const { data: liveProblem, isLoading: problemLoading } = useProblem(slug)
  const { data: noteData } = useNote(slug)

  // Seed the buffer with starter code the first time this problem opens.
  useEffect(() => {
    if (buffer?.code === undefined || buffer.code === "") {
      setCode(slug, starterCode)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [slug])

  // When LeetCode's real starter code arrives, adopt it — but only if the user
  // hasn't edited away from the generic placeholder yet.
  useEffect(() => {
    const current = useEditorStore.getState().buffers[slug]?.code
    if (liveProblem?.starterCode && (current === undefined || current === starterCode)) {
      setCode(slug, liveProblem.starterCode)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [liveProblem?.starterCode, slug])

  const code = buffer?.code ?? starterCode

  const recordRun = useStruggleStore((state) => state.recordRun)
  const struggle = useStruggleStore((state) => state.byProblem[slug])
  const solutionRevealed = struggle?.revealedTier === "solution"
  const markExpired = useAuthStore((state) => state.markExpired)
  const [captureOpen, setCaptureOpen] = useState(false)
  const [hadConceptualMiss, setHadConceptualMiss] = useState(false)

  // Approach-first: the editor is gated until a plan is written (or the user
  // deliberately skips it for this problem). State resets per problem via the
  // render-time "reset on prop change" pattern (no effect, no cascading render).
  const [activeTab, setActiveTab] = useState("desc")
  const [approachWritten, setApproachWritten] = useState(false)
  const [approachSkipped, setApproachSkipped] = useState(false)
  const [gateSlug, setGateSlug] = useState(slug)
  if (gateSlug !== slug) {
    setGateSlug(slug)
    setActiveTab("desc")
    setApproachWritten(false)
    setApproachSkipped(false)
  }

  const baseSuggestedGrade: RecallGradeLabel =
    struggle?.revealedTier === "solution"
      ? "Again"
      : struggle?.revealedTier === "hint"
        ? "Hard"
        : (struggle?.failedRuns ?? 0) > 2
          ? "Hard"
          : "Good"
  // A wrong approach/complexity means you understood it less than an AC implies.
  const suggestedGrade: RecallGradeLabel =
    hadConceptualMiss && baseSuggestedGrade === "Good" ? "Hard" : baseSuggestedGrade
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
        outcome.cases.some(
          (testCase) => testCase.error || testCase.passed === false,
        )
      recordRun(slug, failed)
    } finally {
      setRunning(false)
    }
  }, [code, liveProblem?.exampleTestcases, liveProblem?.expectedOutputs, recordRun, slug])

  const handleLcRun = useCallback(() => {
    const doLcRun = async (): Promise<void> => {
      setLcRunning(true)
      setRunSource("leetcode")
      setActiveOutput("tests")
      try {
        const outcome = await apiFetch<RunOutcome & { message?: string }>(
          `/api/lc/run/${slug}`,
          {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ code }),
          },
        )
        // Normalise non-ok server statuses into the RunOutcome union.
        setRunOutcome(
          outcome.status === "ok"
            ? { status: "ok", cases: outcome.cases ?? [] }
            : { status: "compile-error", message: outcome.message, cases: [] },
        )
        const failed =
          outcome.status !== "ok" ||
          (outcome.cases ?? []).some((testCase) => testCase.passed === false)
        recordRun(slug, failed)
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
  }, [code, slug, recordRun, markExpired])

  const handleSubmit = useCallback(() => {
    const doSubmit = async (): Promise<void> => {
      setSubmitting(true)
      setActiveOutput("submit")
      try {
        const revealedTier = useStruggleStore.getState().byProblem[slug]?.revealedTier ?? null
        const result = await apiFetch<SubmitVerdict>(`/api/lc/submit/${slug}`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            code,
            durationSeconds: elapsedRef.current,
            unaided: revealedTier === null,
            hintLevel: revealedTier,
          }),
        })
        setVerdict(result)
        if (result.accepted) {
          setTimerStopped(true) // freeze the solve timer once solved
          setCaptureOpen(true) // prompt the capture/grade step
          toast.success(`Accepted ✓ · solved in ${formatClock(elapsedRef.current)}`)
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
  }, [code, slug, markExpired])

  const reveal = useStruggleStore((state) => state.reveal)
  const budgetMinutes =
    problem.difficulty === "Easy"
      ? gateBudgets.easy
      : problem.difficulty === "Hard"
        ? gateBudgets.hard
        : gateBudgets.medium

  const handleReveal = useCallback(
    (tier: Exclude<StruggleTier, "approach">) => {
      reveal(slug, tier)
      const penalty = tier === "nudge" ? "small" : tier === "hint" ? "medium" : "large"
      toast.message(`${tier[0].toUpperCase()}${tier.slice(1)} revealed`, {
        description: `${penalty} penalty. This solve no longer counts as unaided.`,
      })
      // Revealing the full solution = "learned, not solved" — schedule it to
      // resurface soon (FSRS Again) even if you never get an Accepted submit.
      if (tier === "solution") {
        void apiFetch(`/api/retry/${slug}`, { method: "POST" }).catch(() => {})
      }
    },
    [reveal, slug],
  )

  const toggleFullscreen = useCallback(() => {
    const element = containerRef.current
    if (!element) return
    if (!document.fullscreenElement) {
      void element.requestFullscreen?.()
      setIsFullscreen(true)
    } else {
      void document.exitFullscreen?.()
      setIsFullscreen(false)
    }
  }, [])

  useEffect(() => {
    const onChange = () => setIsFullscreen(Boolean(document.fullscreenElement))
    document.addEventListener("fullscreenchange", onChange)
    return () => document.removeEventListener("fullscreenchange", onChange)
  }, [])

  // Z toggles zen mode — but never while typing in the editor / an input.
  const toggleZen = useZenStore((state) => state.toggle)
  const zen = useZenStore((state) => state.zen)
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== "z" && event.key !== "Z") return
      if (event.metaKey || event.ctrlKey || event.altKey) return
      const el = document.activeElement
      const editable =
        el instanceof HTMLInputElement ||
        el instanceof HTMLTextAreaElement ||
        (el as HTMLElement | null)?.isContentEditable ||
        el?.closest(".monaco-editor")
      if (editable) return
      event.preventDefault()
      toggleZen()
    }
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [toggleZen])

  // Leaving the page should never strand the app in zen.
  useEffect(() => () => useZenStore.getState().set(false), [])

  const problemPanel = (
    <div className="flex h-full flex-col">
      <div className="border-b border-border px-5 py-4">
        <div className="flex items-center gap-3">
          <h1 className="text-lg font-semibold tracking-tight">{problem.title}</h1>
          <span className={cn("font-mono text-xs", difficultyColor[problem.difficulty])}>
            {problem.difficulty}
          </span>
        </div>
        <p className="mt-1 text-xs text-muted-foreground">
          {patternName ? `${patternName} · ` : ""}
          {problem.topicTags.join(" · ")}
        </p>
      </div>

      <Tabs
        value={activeTab}
        onValueChange={setActiveTab}
        className="flex min-h-0 flex-1 flex-col"
      >
        <TabsList className="mx-4 mt-3 w-fit">
          <TabsTrigger value="desc" className="gap-1.5">
            <FileText className="size-3.5" aria-hidden /> Description
          </TabsTrigger>
          <TabsTrigger value="approach" className="gap-1.5">
            <Lightbulb className="size-3.5" aria-hidden /> Approach
          </TabsTrigger>
          <TabsTrigger value="notes" className="gap-1.5">
            <StickyNote className="size-3.5" aria-hidden /> Notes
          </TabsTrigger>
          <TabsTrigger value="solution" className="gap-1.5">
            {solutionRevealed ? (
              <BookOpenCheck className="size-3.5" aria-hidden />
            ) : (
              <Lock className="size-3.5" aria-hidden />
            )}{" "}
            Solution
          </TabsTrigger>
        </TabsList>

        <div className="min-h-0 flex-1 overflow-y-auto px-5 py-4 text-sm">
          <TabsContent value="desc" className="mt-0 text-foreground/85">
            {liveProblem?.contentHtml ? (
              <div
                className="lc-content"
                dangerouslySetInnerHTML={{ __html: liveProblem.contentHtml }}
              />
            ) : (
              <p className="text-sm text-muted-foreground">
                {problemLoading
                  ? "Fetching the description from LeetCode…"
                  : "Description unavailable. Reconnect your LeetCode session."}
              </p>
            )}
          </TabsContent>
          <TabsContent value="approach" className="mt-0">
            <ValidationPanel
              slug={slug}
              title={problem.title}
              difficulty={problem.difficulty}
              descriptionHtml={liveProblem?.contentHtml}
              code={code}
              onConceptualMiss={() => setHadConceptualMiss(true)}
              onApproachChange={setApproachWritten}
            />
          </TabsContent>
          <TabsContent value="notes" className="mt-0">
            <NotesPanel note={noteData?.note ?? null} lastSolution={noteData?.lastSolution ?? null} />
          </TabsContent>
          <TabsContent value="solution" className="mt-0">
            <p className="mb-1 text-xs text-muted-foreground">
              Earn help by struggling first. Each rung unlocks with time and effort —
              using any of them means this solve no longer counts as unaided.
            </p>
            <StruggleGates
              difficulty={problem.difficulty}
              elapsedSeconds={elapsed}
              runAttempts={struggle?.runAttempts ?? 0}
              failedRuns={struggle?.failedRuns ?? 0}
              budgetMinutes={budgetMinutes}
              revealedTier={struggle?.revealedTier ?? null}
              pattern={pattern}
              onReveal={handleReveal}
            />
          </TabsContent>
        </div>
      </Tabs>
    </div>
  )

  const showProblem = layout.preset !== "editor-only"
  const showEditor = layout.preset !== "problem-only"
  const isSplit = showProblem && showEditor
  const groupOrientation: "horizontal" | "vertical" =
    layout.preset === "split-horizontal" ? "vertical" : "horizontal"

  // Only gate when the Approach tab is reachable (i.e. the problem panel shows).
  const approachGateActive = showProblem && !approachWritten && !approachSkipped

  const editorPanel = (
    <div className="relative flex h-full flex-col bg-[#0c0f0e]">
      {approachGateActive ? (
        <div className="absolute inset-0 z-20 flex flex-col items-center justify-center gap-4 bg-[#0c0f0e]/95 px-8 text-center backdrop-blur-sm">
          <span className="flex size-12 items-center justify-center rounded-full bg-primary/10">
            <PenLine className="size-6 text-primary" aria-hidden />
          </span>
          <div>
            <p className="text-base font-medium">State your approach first</p>
            <p className="mt-1 max-w-sm text-sm text-muted-foreground">
              Articulate the plan before you write code — the habit that separates a pass
              from a fumble. A sentence or two is enough.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Button size="sm" onClick={() => setActiveTab("approach")}>
              <PenLine className="size-3.5" aria-hidden /> Write approach
            </Button>
            <Button size="sm" variant="ghost" onClick={() => setApproachSkipped(true)}>
              Skip for now
            </Button>
          </div>
        </div>
      ) : null}
      <div className="min-h-0 flex-1">
        <CodeEditor
          value={code}
          onChange={(next) => setCode(slug, next)}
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
                activeOutput === "tests"
                  ? "bg-accent text-foreground"
                  : "text-muted-foreground",
              )}
            >
              Tests
            </button>
            <button
              onClick={() => setActiveOutput("submit")}
              className={cn(
                "rounded px-2 py-1 font-mono",
                activeOutput === "submit"
                  ? "bg-accent text-foreground"
                  : "text-muted-foreground",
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
              <Send className="size-3.5" aria-hidden />{" "}
              {submitting ? "Submitting…" : "Submit"}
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

  return (
    <>
    <div
      ref={containerRef}
      className={cn(
        "flex flex-col bg-background data-[fullscreen=true]:h-screen",
        zen ? "h-svh" : "h-[calc(100svh-3.5rem)]",
      )}
      data-fullscreen={isFullscreen}
    >
      <div className="flex items-center gap-2 border-b border-border px-4 py-2">
        <div
          className={cn(
            "mr-auto flex items-center gap-1.5 font-mono text-xs",
            timerStopped ? "text-primary" : "text-muted-foreground",
          )}
        >
          {timerStopped ? (
            <Check className="size-3.5" aria-hidden />
          ) : (
            <Timer className="size-3.5" aria-hidden />
          )}
          <span className="tabular-nums">{formatClock(elapsed)}</span>
        </div>

        <Select
          value={layout.preset}
          onValueChange={(value) =>
            updateLayout(slug, { preset: value as SolveLayoutPreset })
          }
        >
          <SelectTrigger size="sm" className="w-[170px]">
            <LayoutTemplate className="size-3.5" aria-hidden />
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="split-vertical">Split vertical</SelectItem>
            <SelectItem value="split-horizontal">Split horizontal</SelectItem>
            <SelectItem value="editor-only">Editor only</SelectItem>
            <SelectItem value="problem-only">Problem only</SelectItem>
          </SelectContent>
        </Select>

        <Tooltip>
          <TooltipTrigger asChild>
            <Button
              size="icon"
              variant="ghost"
              onClick={() => updateLayout(slug, { swapped: !layout.swapped })}
              disabled={!isSplit}
            >
              <ArrowLeftRight className="size-4" aria-hidden />
            </Button>
          </TooltipTrigger>
          <TooltipContent>Swap sides</TooltipContent>
        </Tooltip>

        <Tooltip>
          <TooltipTrigger asChild>
            <Button
              size="icon"
              variant={zen ? "secondary" : "ghost"}
              onClick={toggleZen}
            >
              <Focus className="size-4" aria-hidden />
            </Button>
          </TooltipTrigger>
          <TooltipContent>Zen mode · Z</TooltipContent>
        </Tooltip>

        <Tooltip>
          <TooltipTrigger asChild>
            <Button size="icon" variant="ghost" onClick={toggleFullscreen}>
              {isFullscreen ? (
                <Minimize2 className="size-4" aria-hidden />
              ) : (
                <Maximize2 className="size-4" aria-hidden />
              )}
            </Button>
          </TooltipTrigger>
          <TooltipContent>Fullscreen</TooltipContent>
        </Tooltip>
      </div>

      <div className="min-h-0 flex-1">
        {isSplit ? (
          <ResizablePanelGroup orientation={groupOrientation}>
            <ResizablePanel defaultSize={layout.splitPercent} minSize={20}>
              {layout.swapped ? editorPanel : problemPanel}
            </ResizablePanel>
            <ResizableHandle withHandle />
            <ResizablePanel defaultSize={100 - layout.splitPercent} minSize={20}>
              {layout.swapped ? problemPanel : editorPanel}
            </ResizablePanel>
          </ResizablePanelGroup>
        ) : showProblem ? (
          problemPanel
        ) : (
          editorPanel
        )}
      </div>
    </div>

      <CaptureDialog
        open={captureOpen}
        onOpenChange={setCaptureOpen}
        slug={slug}
        suggestedGrade={suggestedGrade}
        defaultTrigger={patternName ?? undefined}
        existingNote={noteData?.note ?? null}
      />
    </>
  )
}

/** Read-only view of your saved recall note + last accepted solution, shown when
 *  a problem comes back for review so you can self-check before revealing. */
function NotesPanel({
  note,
  lastSolution,
}: {
  note: SavedNote | null
  lastSolution: string | null
}) {
  if (!note && !lastSolution) {
    return (
      <p className="text-sm text-muted-foreground">
        No saved notes yet. After you solve and capture this problem, your recall trigger,
        invariant, and last solution appear here for next time.
      </p>
    )
  }
  return (
    <div className="space-y-4">
      {note ? (
        <div className="space-y-3">
          <NoteField label="Recall trigger" value={note.recallTrigger} />
          <NoteField label="Invariant / key insight" value={note.invariant} />
          <div className="flex gap-3">
            <NoteField label="Time" value={note.timeCx} mono />
            <NoteField label="Space" value={note.spaceCx} mono />
          </div>
        </div>
      ) : null}
      {lastSolution ? (
        <div>
          <p className="mb-1.5 font-mono text-[10px] uppercase tracking-wide text-muted-foreground">
            Your last accepted solution
          </p>
          <pre className="overflow-x-auto rounded-lg border border-border bg-[#0c0f0e] p-3 font-mono text-[12px] leading-relaxed text-[#b9c2bd]">
            {lastSolution}
          </pre>
        </div>
      ) : null}
    </div>
  )
}

function NoteField({ label, value, mono }: { label: string; value: string | null; mono?: boolean }) {
  return (
    <div className="flex-1">
      <p className="font-mono text-[10px] uppercase tracking-wide text-muted-foreground">{label}</p>
      <p className={cn("mt-0.5 text-sm text-foreground/90", mono && "font-mono")}>
        {value || <span className="text-muted-foreground">—</span>}
      </p>
    </div>
  )
}
