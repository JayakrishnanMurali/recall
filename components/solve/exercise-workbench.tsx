"use client"

import { useEffect, useRef, useState } from "react"
import {
  ArrowLeftRight,
  BookOpenCheck,
  Check,
  CalendarClock,
  ChevronLeft,
  ChevronRight,
  FileText,
  Flag,
  Focus,
  Lightbulb,
  Lock,
  LayoutTemplate,
  Maximize2,
  Minimize2,
  PenLine,
  StickyNote,
  Timer,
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
import { CaptureDialog } from "./capture-dialog"
import { EditorSettingsPopover } from "./editor-settings-popover"
import { StruggleGates, type GatePattern } from "./struggle-gates"
import { ValidationPanel } from "./validation-panel"
import { DsaWorkbench } from "./dsa-workbench"
import { DesignPanel, ExplainPanel, StarEditor, DrillPanel } from "./answer-panels"
import type { Difficulty, ExerciseKind, StruggleTier } from "@/lib/types"
import type { RecallGradeLabel } from "@/lib/fsrs/scheduler"
import { useEditorStore } from "@/lib/stores/editor-store"
import { useSettingsStore, type SolveLayoutPreset } from "@/lib/stores/settings-store"
import { useStruggleStore } from "@/lib/stores/struggle-store"
import { useZenStore } from "@/lib/stores/zen-store"
import { useProblem } from "@/lib/hooks/use-problem"
import { useNote, type SavedNote } from "@/lib/hooks/use-note"
import { apiFetch } from "@/lib/api"
import { cn } from "@/lib/utils"

/** Everything the workbench needs to render any exercise kind — resolved by the
 *  Solve page from `/api/exercise/[slug]` (or seed). */
export interface WorkbenchExercise {
  slug: string
  kind: ExerciseKind
  title: string
  difficulty?: Difficulty | null
  promptMarkdown: string
  constraintsMarkdown: string
  refLcSlug?: string | null
  topicTags: string[]
}

export interface WorkbenchContext {
  trackName?: string | null
  competencyName?: string | null
  /** DSA: the pattern lesson for the struggle gates + nudge/hint/solution. */
  gatePattern?: GatePattern | null
  /** Lesson template/code shown for drill + design reference. */
  lesson?: { bodyMarkdown: string; templateCode: string; pitfallsMarkdown: string } | null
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

/** Live active-time timer that pauses while the tab is hidden (PRD §04). */
function useActiveTimer(active: boolean) {
  const [seconds, setSeconds] = useState(0)
  useEffect(() => {
    if (!active) return
    const interval = setInterval(() => {
      if (document.visibilityState === "visible") setSeconds((value) => value + 1)
    }, 1000)
    return () => clearInterval(interval)
  }, [active])
  return seconds
}

/**
 * The shared Solve frame (PRD v3 §03/B3). Owns the chrome — active timer, layout
 * presets, swap, zen, fullscreen, resizable panels — the kind-aware left prompt
 * panel, the struggle/approach gate, and the capture/grade step. It dispatches
 * on `exercise.kind` to render the right answer panel: DSA → {@link DsaWorkbench}
 * (Monaco + LeetCode), behavioral → STAR editor, explain → from-memory textarea,
 * design → design canvas textarea, drill → blind-template Monaco.
 */
export interface ExamControls {
  index: number
  total: number
  /** Countdown label, e.g. "32:10". */
  remaining: string
  /** True once the timer hits zero. */
  expired?: boolean
  onPrev: () => void
  onNext: () => void
  onJump: (index: number) => void
  onFinish: () => void
}

export function ExerciseWorkbench({
  exercise,
  context,
  exam,
}: {
  exercise: WorkbenchExercise
  context: WorkbenchContext
  /** When present, the workbench runs as a full-screen mock exam: a timer +
   *  question palette + Finish HUD in the toolbar, and full-viewport height. */
  exam?: ExamControls
}) {
  const containerRef = useRef<HTMLDivElement>(null)
  const key = exercise.slug
  const isDsa = exercise.kind === "dsa-problem"
  const usesEditor =
    isDsa || exercise.kind === "drill" || exercise.kind === "machine-coding"
  const lcSlug = exercise.refLcSlug ?? exercise.slug

  const gateBudgets = useSettingsStore((state) => state.gateBudgetsMinutes)
  const editorPrefs = useSettingsStore((state) => state.editor)
  const defaultPreset = useSettingsStore((state) => state.solveLayoutPreset)

  const layout = useEditorStore((state) => state.layouts[key]) ?? {
    preset: defaultPreset,
    splitPercent: 45,
    fullscreen: false,
    zen: false,
    swapped: false,
  }
  const buffer = useEditorStore((state) => state.buffers[key])
  const setCode = useEditorStore((state) => state.setCode)
  const updateLayout = useEditorStore((state) => state.updateLayout)

  const [timerStopped, setTimerStopped] = useState(false)
  const elapsed = useActiveTimer(!timerStopped)
  const elapsedRef = useRef(elapsed)
  useEffect(() => {
    elapsedRef.current = elapsed
  }, [elapsed])
  const [isFullscreen, setIsFullscreen] = useState(false)

  // DSA-only LeetCode metadata, for the description tab + notes.
  const { data: liveProblem, isLoading: problemLoading } = useProblem(isDsa ? lcSlug : "")
  const { data: noteData } = useNote(isDsa ? lcSlug : "")

  const struggle = useStruggleStore((state) => state.byExercise[key])
  const solutionRevealed = struggle?.revealedTier === "solution"
  const reveal = useStruggleStore((state) => state.reveal)

  const [captureOpen, setCaptureOpen] = useState(false)
  const [hadConceptualMiss, setHadConceptualMiss] = useState(false)

  // Approach-first gate (DSA) / answer-written gate (others). Reset per exercise.
  const [activeTab, setActiveTab] = useState("desc")
  const [approachWritten, setApproachWritten] = useState(false)
  const [approachSkipped, setApproachSkipped] = useState(false)
  const [gateKey, setGateKey] = useState(key)
  if (gateKey !== key) {
    setGateKey(key)
    setActiveTab("desc")
    setApproachWritten(false)
    setApproachSkipped(false)
    setTimerStopped(false)
    setHadConceptualMiss(false)
  }

  const baseSuggestedGrade: RecallGradeLabel =
    struggle?.revealedTier === "solution"
      ? "Again"
      : struggle?.revealedTier === "hint"
        ? "Hard"
        : (struggle?.failedRuns ?? 0) > 2
          ? "Hard"
          : "Good"
  const suggestedGrade: RecallGradeLabel =
    hadConceptualMiss && baseSuggestedGrade === "Good" ? "Hard" : baseSuggestedGrade

  function openCapture() {
    setTimerStopped(true)
    setCaptureOpen(true)
  }

  function handleReveal(tier: Exclude<StruggleTier, "approach">) {
    reveal(key, tier)
    if (tier === "solution" && isDsa) {
      void apiFetch(`/api/retry/${lcSlug}`, { method: "POST" }).catch(() => {})
    }
  }

  function toggleFullscreen() {
    const element = containerRef.current
    if (!element) return
    if (!document.fullscreenElement) {
      void element.requestFullscreen?.()
      setIsFullscreen(true)
    } else {
      void document.exitFullscreen?.()
      setIsFullscreen(false)
    }
  }

  useEffect(() => {
    const onChange = () => setIsFullscreen(Boolean(document.fullscreenElement))
    document.addEventListener("fullscreenchange", onChange)
    return () => document.removeEventListener("fullscreenchange", onChange)
  }, [])

  // Z toggles zen — never while typing in the editor / an input.
  const toggleZen = useZenToggle()
  const zen = useZenState()

  const budgetMinutes =
    exercise.difficulty === "Easy"
      ? gateBudgets.easy
      : exercise.difficulty === "Hard"
        ? gateBudgets.hard
        : gateBudgets.medium

  const showProblem = layout.preset !== "editor-only"
  const showEditor = layout.preset !== "problem-only"
  const isSplit = showProblem && showEditor
  const groupOrientation: "horizontal" | "vertical" =
    layout.preset === "split-horizontal" ? "vertical" : "horizontal"

  const approachGateActive = isDsa && showProblem && !approachWritten && !approachSkipped

  const approachGate = (
    <div className="absolute inset-0 z-20 flex flex-col items-center justify-center gap-4 bg-[#0c0f0e]/95 px-8 text-center backdrop-blur-sm">
      <span className="flex size-12 items-center justify-center rounded-full bg-primary/10">
        <PenLine className="size-6 text-primary" aria-hidden />
      </span>
      <div>
        <p className="text-base font-medium">State your approach first</p>
        <p className="mt-1 max-w-sm text-sm text-muted-foreground">
          Articulate the plan before you write code. This is the habit that separates a pass from a
          fumble. A sentence or two is enough.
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
  )

  // ── Left prompt panel (kind-aware) ────────────────────────────────────────
  const promptPanel = (
    <div className="flex h-full flex-col">
      <div className="border-b border-border px-5 py-4">
        <div className="flex items-center gap-3">
          <h1 className="text-lg font-semibold tracking-tight">{exercise.title}</h1>
          {exercise.difficulty ? (
            <span className={cn("font-mono text-xs", difficultyColor[exercise.difficulty])}>
              {exercise.difficulty}
            </span>
          ) : null}
        </div>
        <p className="mt-1 text-xs text-muted-foreground">
          {context.trackName ? `${context.trackName} · ` : ""}
          {context.competencyName ?? exercise.topicTags.join(" · ")}
        </p>
      </div>

      {isDsa ? (
        <Tabs value={activeTab} onValueChange={setActiveTab} className="flex min-h-0 flex-1 flex-col">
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
                <div className="lc-content" dangerouslySetInnerHTML={{ __html: liveProblem.contentHtml }} />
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
                slug={exercise.slug}
                title={exercise.title}
                difficulty={exercise.difficulty ?? "Medium"}
                descriptionHtml={liveProblem?.contentHtml}
                code={buffer?.code ?? ""}
                onConceptualMiss={() => setHadConceptualMiss(true)}
                onApproachChange={setApproachWritten}
              />
            </TabsContent>
            <TabsContent value="notes" className="mt-0">
              <NotesPanel note={noteData?.note ?? null} lastSolution={noteData?.lastSolution ?? null} />
            </TabsContent>
            <TabsContent value="solution" className="mt-0">
              <p className="mb-1 text-xs text-muted-foreground">
                Earn help by struggling first. Each rung unlocks with time and effort. Using any
                of them means this solve no longer counts as unaided.
              </p>
              <StruggleGates
                difficulty={exercise.difficulty ?? "Medium"}
                elapsedSeconds={elapsed}
                runAttempts={struggle?.runAttempts ?? 0}
                failedRuns={struggle?.failedRuns ?? 0}
                budgetMinutes={budgetMinutes}
                revealedTier={struggle?.revealedTier ?? null}
                pattern={context.gatePattern ?? null}
                onReveal={handleReveal}
              />
            </TabsContent>
          </div>
        </Tabs>
      ) : (
        <div className="min-h-0 flex-1 overflow-y-auto px-5 py-4 text-sm">
          {exercise.promptMarkdown ? (
            <div className="whitespace-pre-wrap leading-relaxed text-foreground/85">
              {exercise.promptMarkdown}
            </div>
          ) : (
            <p className="text-muted-foreground">{exercise.title}</p>
          )}
          {exercise.constraintsMarkdown ? (
            <div className="mt-4">
              <p className="font-mono text-[10px] uppercase tracking-wide text-muted-foreground">
                Constraints / scale
              </p>
              <div className="mt-1 whitespace-pre-wrap text-foreground/80">
                {exercise.constraintsMarkdown}
              </div>
            </div>
          ) : null}
          <div className="mt-6">
            <Button size="sm" variant="outline" onClick={openCapture}>
              <CalendarClock className="size-3.5" aria-hidden /> Capture &amp; schedule
            </Button>
          </div>
        </div>
      )}
    </div>
  )

  // ── Right answer panel (dispatch on kind) ─────────────────────────────────
  const answerPanel = (
    <AnswerPanel
      exercise={exercise}
      context={context}
      exerciseKey={key}
      lcSlug={lcSlug}
      durationSecondsRef={elapsedRef}
      approachGateActive={approachGateActive}
      approachGate={approachGate}
      onAccepted={openCapture}
      onGraded={(weak) => {
        if (weak) setHadConceptualMiss(true)
        openCapture()
      }}
      code={buffer?.code ?? ""}
      setCode={setCode}
      editorPrefs={editorPrefs}
    />
  )

  return (
    <>
      <div
        ref={containerRef}
        className={cn(
          "flex flex-col bg-background data-[fullscreen=true]:h-screen",
          exam || zen ? "h-svh" : "h-[calc(100svh-3.5rem)]",
        )}
        data-fullscreen={isFullscreen}
      >
        {exam ? <ExamBar exam={exam} title={exercise.title} /> : null}
        <div className="flex items-center gap-2 border-b border-border px-4 py-2">
          {exam ? (
            // The exam HUD countdown above is the authoritative timer; hide the
            // per-session active-time counter so it doesn't look like it resets.
            <div className="mr-auto" />
          ) : (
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
          )}

          <Select
            value={layout.preset}
            onValueChange={(value) => updateLayout(key, { preset: value as SolveLayoutPreset })}
          >
            <SelectTrigger size="sm" className="w-[170px]">
              <LayoutTemplate className="size-3.5" aria-hidden />
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="split-vertical">Split vertical</SelectItem>
              <SelectItem value="split-horizontal">Split horizontal</SelectItem>
              <SelectItem value="editor-only">Answer only</SelectItem>
              <SelectItem value="problem-only">Prompt only</SelectItem>
            </SelectContent>
          </Select>

          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                size="icon"
                variant="ghost"
                onClick={() => updateLayout(key, { swapped: !layout.swapped })}
                disabled={!isSplit}
              >
                <ArrowLeftRight className="size-4" aria-hidden />
              </Button>
            </TooltipTrigger>
            <TooltipContent>Swap sides</TooltipContent>
          </Tooltip>

          {usesEditor ? <EditorSettingsPopover /> : null}

          <Tooltip>
            <TooltipTrigger asChild>
              <Button size="icon" variant={zen ? "secondary" : "ghost"} onClick={toggleZen}>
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
                {layout.swapped ? answerPanel : promptPanel}
              </ResizablePanel>
              <ResizableHandle withHandle />
              <ResizablePanel defaultSize={100 - layout.splitPercent} minSize={20}>
                {layout.swapped ? promptPanel : answerPanel}
              </ResizablePanel>
            </ResizablePanelGroup>
          ) : showProblem ? (
            promptPanel
          ) : (
            answerPanel
          )}
        </div>
      </div>

      <CaptureDialog
        open={captureOpen}
        onOpenChange={setCaptureOpen}
        slug={exercise.slug}
        suggestedGrade={suggestedGrade}
        defaultTrigger={context.competencyName ?? undefined}
        existingNote={noteData?.note ?? null}
      />
    </>
  )
}

/** The mock-exam HUD strip (HackerRank-style): question palette, countdown, and
 *  Finish — rendered above the workbench toolbar only in exam mode. */
function ExamBar({ exam, title }: { exam: ExamControls; title: string }) {
  return (
    <div className="flex items-center gap-3 border-b border-border bg-elevated/60 px-4 py-2">
      <span className="flex shrink-0 items-center gap-1.5 text-sm font-medium">
        <Flag className="size-4 text-primary" aria-hidden />
        Mock
      </span>
      {exam.total > 1 ? (
        <div className="flex items-center gap-1">
          {Array.from({ length: exam.total }).map((_, i) => (
            <button
              key={i}
              type="button"
              onClick={() => exam.onJump(i)}
              aria-label={`Question ${i + 1}`}
              className={cn(
                "flex size-7 items-center justify-center rounded-md border font-mono text-xs transition-colors",
                i === exam.index
                  ? "border-primary bg-primary/15 text-primary"
                  : "border-border text-muted-foreground hover:text-foreground",
              )}
            >
              {i + 1}
            </button>
          ))}
        </div>
      ) : null}
      <span className="hidden min-w-0 truncate text-xs text-muted-foreground sm:block">{title}</span>
      <span
        className={cn(
          "ml-auto flex shrink-0 items-center gap-1.5 rounded-full border px-2.5 py-1 font-mono text-sm tabular-nums",
          exam.expired
            ? "border-destructive/40 bg-destructive/10 text-destructive"
            : "border-primary/40 bg-primary/10 text-primary",
        )}
      >
        <Timer className="size-3.5" aria-hidden />
        {exam.remaining}
      </span>
      <div className="flex shrink-0 items-center gap-1">
        <Button size="icon" variant="ghost" onClick={exam.onPrev} disabled={exam.index === 0}>
          <ChevronLeft className="size-4" aria-hidden />
        </Button>
        <Button
          size="icon"
          variant="ghost"
          onClick={exam.onNext}
          disabled={exam.index >= exam.total - 1}
        >
          <ChevronRight className="size-4" aria-hidden />
        </Button>
        <Button size="sm" onClick={exam.onFinish}>
          Finish
        </Button>
      </div>
    </div>
  )
}

/** Dispatch the right-hand answer panel on the exercise kind. */
function AnswerPanel({
  exercise,
  context,
  exerciseKey,
  lcSlug,
  durationSecondsRef,
  approachGateActive,
  approachGate,
  onAccepted,
  onGraded,
  code,
  setCode,
  editorPrefs,
}: {
  exercise: WorkbenchExercise
  context: WorkbenchContext
  exerciseKey: string
  lcSlug: string
  durationSecondsRef: { current: number }
  approachGateActive: boolean
  approachGate: React.ReactNode
  onAccepted: () => void
  onGraded: (weak: boolean) => void
  code: string
  setCode: (exerciseKey: string, code: string) => void
  editorPrefs: {
    fontSize: number
    tabWidth: number
    minimap: boolean
    wordWrap: boolean
    vimMode: boolean
  }
}) {
  switch (exercise.kind) {
    case "dsa-problem":
      return (
        <DsaWorkbench
          exerciseKey={exerciseKey}
          lcSlug={lcSlug}
          durationSecondsRef={durationSecondsRef}
          approachGateActive={approachGateActive}
          approachGate={approachGate}
          onAccepted={onAccepted}
        />
      )
    case "behavioral":
      return (
        <div className="h-full overflow-y-auto px-5 py-4">
          <StarEditor slug={exercise.slug} title={exercise.title} onGraded={onGraded} />
        </div>
      )
    case "explain":
      return (
        <div className="h-full overflow-y-auto px-5 py-4">
          <ExplainPanel
            slug={exercise.slug}
            title={exercise.title}
            prompt={exercise.promptMarkdown}
            onGraded={onGraded}
          />
        </div>
      )
    case "design-prompt":
      return (
        <div className="h-full overflow-y-auto px-5 py-4">
          <DesignPanel
            slug={exercise.slug}
            title={exercise.title}
            prompt={exercise.promptMarkdown}
            constraints={exercise.constraintsMarkdown}
            onGraded={onGraded}
          />
        </div>
      )
    case "drill":
      return (
        <DrillPanel
          templateHint={context.competencyName ? `Pattern: ${context.competencyName}.` : undefined}
          code={code}
          onCodeChange={(next) => setCode(exerciseKey, next)}
          fontSize={editorPrefs.fontSize}
          tabWidth={editorPrefs.tabWidth}
          minimap={editorPrefs.minimap}
          wordWrap={editorPrefs.wordWrap}
          vimMode={editorPrefs.vimMode}
        />
      )
    case "machine-coding":
      return (
        <DrillPanel
          templateHint="Build the component / feature. Sandbox lands in P1."
          code={code}
          onCodeChange={(next) => setCode(exerciseKey, next)}
          fontSize={editorPrefs.fontSize}
          tabWidth={editorPrefs.tabWidth}
          minimap={editorPrefs.minimap}
          wordWrap={editorPrefs.wordWrap}
          vimMode={editorPrefs.vimMode}
        />
      )
    default:
      return null
  }
}

// Zen store hooks isolated so the editable-target guard is colocated.
function useZenState() {
  return useZenStore((state) => state.zen)
}

function useZenToggle() {
  const toggle = useZenStore((state) => state.toggle)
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
      toggle()
    }
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [toggle])
  useEffect(() => () => useZenStore.getState().set(false), [])
  return toggle
}

/** Read-only recall note + last accepted solution (DSA review context). */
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
        No saved notes yet. After you solve and capture this exercise, your recall trigger,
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
        {value || <span className="text-muted-foreground">Not set</span>}
      </p>
    </div>
  )
}
