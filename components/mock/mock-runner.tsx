"use client"

import { useCallback, useEffect, useRef, useState } from "react"
import { toast } from "sonner"
import { Play, Send, Timer, Check, CircleDot, Flag } from "lucide-react"
import { Button } from "@/components/ui/button"
import {
  ResizableHandle,
  ResizablePanel,
  ResizablePanelGroup,
} from "@/components/ui/resizable"
import { CodeEditor } from "@/components/solve/code-editor"
import { useProblem } from "@/lib/hooks/use-problem"
import { runInSandbox, type RunOutcome } from "@/lib/run/sandbox"
import { apiFetch } from "@/lib/api"
import { useSettingsStore } from "@/lib/stores/settings-store"
import { cn } from "@/lib/utils"

export interface MockProblem {
  slug: string
  title: string
  difficulty: "Easy" | "Medium" | "Hard"
}

type Status = "idle" | "attempted" | "accepted"

export interface MockSummary {
  score: number
  solvedCount: number
  total: number
  timeUsedS: number
  problems: { slug: string; title: string; difficulty: MockProblem["difficulty"]; accepted: boolean }[]
}

function clock(total: number) {
  const m = Math.floor(total / 60)
  const s = total % 60
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`
}

const difficultyColor: Record<string, string> = {
  Easy: "text-primary",
  Medium: "text-warning",
  Hard: "text-destructive",
}

export function MockRunner({
  problems,
  minutes,
  onFinish,
}: {
  problems: MockProblem[]
  minutes: number
  onFinish: (summary: MockSummary) => void
}) {
  const editorPrefs = useSettingsStore((state) => state.editor)
  const overlayRef = useRef<HTMLDivElement>(null)

  const [activeIndex, setActiveIndex] = useState(0)
  const [remaining, setRemaining] = useState(minutes * 60)
  const [status, setStatus] = useState<Record<string, Status>>({})
  const [codeBySlug, setCodeBySlug] = useState<Record<string, string>>({})
  const [runOutcome, setRunOutcome] = useState<RunOutcome | null>(null)
  const [running, setRunning] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [confirming, setConfirming] = useState(false)
  const finishedRef = useRef(false)

  const active = problems[activeIndex]
  const { data: problem } = useProblem(active.slug)
  const code = codeBySlug[active.slug] ?? ""

  // Enter fullscreen + warn before leaving while the mock is live.
  useEffect(() => {
    overlayRef.current?.requestFullscreen?.().catch(() => {})
    const warn = (event: BeforeUnloadEvent) => {
      if (!finishedRef.current) event.preventDefault()
    }
    window.addEventListener("beforeunload", warn)
    return () => {
      window.removeEventListener("beforeunload", warn)
      if (document.fullscreenElement) void document.exitFullscreen?.()
    }
  }, [])

  // Seed each problem's editor with its starter code once it loads.
  useEffect(() => {
    if (problem?.starterCode && codeBySlug[active.slug] === undefined) {
      setCodeBySlug((prev) => ({ ...prev, [active.slug]: problem.starterCode ?? "" }))
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [problem?.starterCode, active.slug])

  const finish = useCallback(() => {
    if (finishedRef.current) return
    finishedRef.current = true
    const results = problems.map((p) => ({
      slug: p.slug,
      title: p.title,
      difficulty: p.difficulty,
      accepted: status[p.slug] === "accepted",
    }))
    const timeUsedS = minutes * 60 - remaining
    apiFetch<{ score: number; solvedCount: number; total: number }>("/api/mock", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ durationS: minutes * 60, timeUsedS, problems: results }),
    })
      .then((res) => {
        if (document.fullscreenElement) void document.exitFullscreen?.()
        onFinish({ ...res, timeUsedS, problems: results })
      })
      .catch(() => {
        if (document.fullscreenElement) void document.exitFullscreen?.()
        const solvedCount = results.filter((r) => r.accepted).length
        onFinish({ score: 0, solvedCount, total: results.length, timeUsedS, problems: results })
      })
  }, [problems, status, minutes, remaining, onFinish])

  // Countdown; auto-finish at zero.
  useEffect(() => {
    if (remaining <= 0) {
      finish()
      return
    }
    const id = setInterval(() => setRemaining((r) => r - 1), 1000)
    return () => clearInterval(id)
  }, [remaining, finish])

  const handleRun = useCallback(async () => {
    setRunning(true)
    try {
      const outcome = await runInSandbox(code, problem?.exampleTestcases ?? "", problem?.expectedOutputs ?? [])
      setRunOutcome(outcome)
    } finally {
      setRunning(false)
    }
  }, [code, problem?.exampleTestcases, problem?.expectedOutputs])

  const handleSubmit = useCallback(async () => {
    setSubmitting(true)
    try {
      const result = await apiFetch<{ accepted: boolean; statusMsg: string }>(
        `/api/lc/submit/${active.slug}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ code }),
        },
      )
      setStatus((prev) => ({ ...prev, [active.slug]: result.accepted ? "accepted" : "attempted" }))
      if (result.accepted) toast.success("Accepted ✓")
      else toast.error(result.statusMsg || "Not accepted")
    } catch {
      toast.error("Submit failed.")
    } finally {
      setSubmitting(false)
    }
  }, [active.slug, code])

  const solved = problems.filter((p) => status[p.slug] === "accepted").length
  const low = remaining <= 60

  return (
    <div ref={overlayRef} className="fixed inset-0 z-[60] flex flex-col bg-background">
      {/* Top bar */}
      <div className="flex items-center gap-4 border-b border-border px-4 py-2.5">
        <div className="flex items-center gap-2">
          <Timer className={cn("size-5", low ? "text-destructive" : "text-primary")} aria-hidden />
          <span className={cn("font-mono text-2xl font-semibold tabular-nums", low && "text-destructive")}>
            {clock(remaining)}
          </span>
        </div>

        <div className="mx-auto flex items-center gap-1.5">
          {problems.map((p, index) => {
            const st = status[p.slug] ?? "idle"
            return (
              <button
                key={p.slug}
                onClick={() => {
                  setActiveIndex(index)
                  setRunOutcome(null)
                }}
                className={cn(
                  "flex items-center gap-1.5 rounded-md border px-2.5 py-1 text-xs transition-colors",
                  index === activeIndex
                    ? "border-border-strong bg-accent text-foreground"
                    : "border-border text-muted-foreground hover:text-foreground",
                )}
              >
                <span
                  className={cn(
                    "size-1.5 rounded-full",
                    st === "accepted" ? "bg-primary" : st === "attempted" ? "bg-warning" : "bg-border-strong",
                  )}
                />
                Q{index + 1}
              </button>
            )
          })}
        </div>

        <span className="font-mono text-xs text-muted-foreground">
          {solved}/{problems.length} solved
        </span>
        <Button size="sm" variant="destructive" onClick={() => setConfirming(true)}>
          <Flag className="size-3.5" aria-hidden /> Finish
        </Button>
      </div>

      {/* IDE */}
      <ResizablePanelGroup orientation="horizontal" className="min-h-0 flex-1">
        <ResizablePanel defaultSize={42} minSize={25}>
          <div className="flex h-full flex-col">
            <div className="border-b border-border px-5 py-3">
              <div className="flex items-center gap-3">
                <h2 className="text-base font-semibold tracking-tight">{active.title}</h2>
                <span className={cn("font-mono text-xs", difficultyColor[active.difficulty])}>
                  {active.difficulty}
                </span>
              </div>
            </div>
            <div className="min-h-0 flex-1 overflow-y-auto px-5 py-4 text-sm">
              {problem?.contentHtml ? (
                <div className="lc-content" dangerouslySetInnerHTML={{ __html: problem.contentHtml }} />
              ) : (
                <p className="text-muted-foreground">Loading the problem…</p>
              )}
            </div>
          </div>
        </ResizablePanel>
        <ResizableHandle withHandle />
        <ResizablePanel defaultSize={58} minSize={30}>
          <div className="flex h-full flex-col bg-[#0c0f0e]">
            <div className="min-h-0 flex-1">
              <CodeEditor
                value={code}
                onChange={(next) => setCodeBySlug((prev) => ({ ...prev, [active.slug]: next }))}
                fontSize={editorPrefs.fontSize}
                tabWidth={editorPrefs.tabWidth}
                minimap={false}
                wordWrap={editorPrefs.wordWrap}
                vimMode={editorPrefs.vimMode}
              />
            </div>
            <div className="flex max-h-[38%] min-h-[48px] flex-col border-t border-border">
              <div className="flex items-center justify-between px-4 py-2">
                <span className="font-mono text-[11px] text-muted-foreground">Tests</span>
                <div className="flex items-center gap-2">
                  <Button size="sm" variant="outline" onClick={handleRun} disabled={running}>
                    <Play className="size-3.5" aria-hidden /> {running ? "Running…" : "Run"}
                  </Button>
                  <Button size="sm" onClick={handleSubmit} disabled={submitting}>
                    <Send className="size-3.5" aria-hidden /> {submitting ? "Submitting…" : "Submit"}
                  </Button>
                </div>
              </div>
              <div className="min-h-0 flex-1 overflow-y-auto px-4 pb-3 font-mono text-[11px]">
                <RunResults outcome={runOutcome} running={running} />
              </div>
            </div>
          </div>
        </ResizablePanel>
      </ResizablePanelGroup>

      {/* Finish confirm (custom, above the overlay) */}
      {confirming ? (
        <div className="absolute inset-0 z-10 flex items-center justify-center bg-background/80 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-2xl border border-border bg-card p-6 ring-1 ring-foreground/10">
            <h3 className="text-lg font-semibold">Finish the mock?</h3>
            <p className="mt-1 text-sm text-muted-foreground">
              You&apos;ve solved {solved} of {problems.length}. Submitting ends the mock and
              scores it. You can&apos;t come back to this session.
            </p>
            <div className="mt-5 flex justify-end gap-2">
              <Button variant="ghost" onClick={() => setConfirming(false)}>
                Keep going
              </Button>
              <Button variant="destructive" onClick={finish}>
                Submit & finish
              </Button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  )
}

function RunResults({ outcome, running }: { outcome: RunOutcome | null; running: boolean }) {
  if (running) return <p className="text-muted-foreground">Running in sandbox…</p>
  if (!outcome) return <p className="text-muted-foreground">Run to check the sample cases locally.</p>
  if (outcome.status !== "ok") return <p className="text-warning">{outcome.message}</p>
  return (
    <div className="space-y-1.5 py-1">
      {outcome.cases.map((testCase, index) => {
        const pass = testCase.passed === true
        const fail = Boolean(testCase.error) || testCase.passed === false
        return (
          <div key={index} className="flex items-center gap-2">
            {pass ? (
              <Check className="size-3 text-primary" aria-hidden />
            ) : fail ? (
              <CircleDot className="size-3 text-destructive" aria-hidden />
            ) : (
              <CircleDot className="size-3 text-muted-foreground" aria-hidden />
            )}
            <span className="truncate text-muted-foreground">
              {testCase.error ?? `out ${testCase.output}${testCase.expected ? ` · exp ${testCase.expected}` : ""}`}
            </span>
          </div>
        )
      })}
    </div>
  )
}
