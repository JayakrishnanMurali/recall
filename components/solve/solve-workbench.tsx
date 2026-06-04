"use client"

import { useCallback, useEffect, useRef, useState } from "react"
import {
  ArrowLeftRight,
  LayoutTemplate,
  Lock,
  Maximize2,
  Minimize2,
  Play,
  Send,
  Timer,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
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
import { useEditorStore } from "@/lib/stores/editor-store"
import {
  useSettingsStore,
  type SolveLayoutPreset,
} from "@/lib/stores/settings-store"
import { useProblem } from "@/lib/hooks/use-problem"
import type { Difficulty, Problem } from "@/lib/types"
import { cn } from "@/lib/utils"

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
function useActiveTimer() {
  const [seconds, setSeconds] = useState(0)
  useEffect(() => {
    const interval = setInterval(() => {
      if (document.visibilityState === "visible") {
        setSeconds((value) => value + 1)
      }
    }, 1000)
    return () => clearInterval(interval)
  }, [])
  return seconds
}

function GateBadge({
  label,
  unlocked,
  remainingSeconds,
}: {
  label: string
  unlocked: boolean
  remainingSeconds?: number
}) {
  return (
    <Badge
      variant="outline"
      className={cn(
        "gap-1.5 font-mono text-[11px]",
        unlocked
          ? "cursor-pointer border-primary/50 text-primary hover:bg-primary/10"
          : "text-muted-foreground",
      )}
    >
      {unlocked ? null : <Lock className="size-3" aria-hidden />}
      {label}
      {!unlocked && remainingSeconds !== undefined ? (
        <span className="tabular-nums">{formatClock(remainingSeconds)}</span>
      ) : null}
    </Badge>
  )
}

export function SolveWorkbench({
  problem,
  patternName,
  starterCode,
}: {
  problem: Problem
  patternName: string | null
  starterCode: string
}) {
  const containerRef = useRef<HTMLDivElement>(null)
  const slug = problem.lcSlug

  const layout = useEditorStore((state) => state.layouts[slug]) ?? {
    preset: "split-vertical" as SolveLayoutPreset,
    splitPercent: 45,
    fullscreen: false,
    zen: false,
    swapped: false,
  }
  const buffer = useEditorStore((state) => state.buffers[slug])
  const setCode = useEditorStore((state) => state.setCode)
  const updateLayout = useEditorStore((state) => state.updateLayout)

  const gateBudgets = useSettingsStore((state) => state.gateBudgetsMinutes)
  const editorPrefs = useSettingsStore((state) => state.editor)

  const elapsed = useActiveTimer()
  const [isFullscreen, setIsFullscreen] = useState(false)

  const { data: liveProblem, isLoading: problemLoading } = useProblem(slug)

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

  const nudgeBudgetSeconds =
    (problem.difficulty === "Easy"
      ? gateBudgets.easy
      : problem.difficulty === "Hard"
        ? gateBudgets.hard
        : gateBudgets.medium) * 60
  const nudgeRemaining = Math.max(0, nudgeBudgetSeconds - elapsed)
  const nudgeUnlocked = nudgeRemaining === 0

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

      <Tabs defaultValue="desc" className="flex min-h-0 flex-1 flex-col">
        <TabsList className="mx-4 mt-3 w-fit">
          <TabsTrigger value="desc">Desc</TabsTrigger>
          <TabsTrigger value="approach">Approach</TabsTrigger>
          <TabsTrigger value="note">Note</TabsTrigger>
          <TabsTrigger value="err">Err</TabsTrigger>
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
                  : "Description unavailable — reconnect your LeetCode session."}
              </p>
            )}
          </TabsContent>
          <TabsContent value="approach" className="mt-0">
            <div className="rounded-lg border border-border bg-elevated p-4">
              <p className="mb-2 text-xs text-muted-foreground">
                Write your plan + invariant before coding (zero penalty, encouraged).
              </p>
              <textarea
                className="h-32 w-full resize-none rounded-md border border-border bg-background px-3 py-2 font-mono text-xs outline-none focus-visible:ring-1 focus-visible:ring-ring"
                placeholder="My approach… / Invariant…"
              />
              <Button size="sm" variant="outline" className="mt-3" disabled>
                Copy validation prompt
              </Button>
            </div>
          </TabsContent>
          <TabsContent value="note" className="mt-0 text-muted-foreground">
            Recall note + old solution diff appear here on review.
          </TabsContent>
          <TabsContent value="err" className="mt-0 text-muted-foreground">
            Failed submissions and conceptual misses for this problem.
          </TabsContent>
        </div>

        <div className="flex flex-wrap items-center gap-2 border-t border-border px-4 py-3">
          <GateBadge label="Nudge" unlocked={nudgeUnlocked} remainingSeconds={nudgeRemaining} />
          <GateBadge label="Hint" unlocked={false} />
          <GateBadge label="Solution" unlocked={false} />
        </div>
      </Tabs>
    </div>
  )

  const editorPanel = (
    <div className="flex h-full flex-col bg-[#0c0f0e]">
      <textarea
        spellCheck={false}
        value={code}
        onChange={(event) => setCode(slug, event.target.value)}
        style={{ fontSize: editorPrefs.fontSize, tabSize: editorPrefs.tabWidth }}
        className="min-h-0 flex-1 resize-none bg-transparent p-4 font-mono leading-relaxed text-[#b9c2bd] outline-none"
        aria-label="Code editor (Monaco mounts in the Solve engine phase)"
      />
      <div className="flex items-center justify-between border-t border-border px-4 py-3">
        <span className="font-mono text-[11px] text-muted-foreground">
          Tests · Console — local Web Worker sandbox lands next
        </span>
        <div className="flex items-center gap-2">
          <Button size="sm" variant="outline">
            <Play className="size-3.5" aria-hidden /> Run
          </Button>
          <Button size="sm">
            <Send className="size-3.5" aria-hidden /> Submit
          </Button>
        </div>
      </div>
    </div>
  )

  const showProblem = layout.preset !== "editor-only"
  const showEditor = layout.preset !== "problem-only"
  const isSplit = showProblem && showEditor
  const groupOrientation: "horizontal" | "vertical" =
    layout.preset === "split-horizontal" ? "vertical" : "horizontal"

  return (
    <div
      ref={containerRef}
      className="flex h-[calc(100svh-3.5rem)] flex-col bg-background data-[fullscreen=true]:h-screen"
      data-fullscreen={isFullscreen}
    >
      <div className="flex items-center gap-2 border-b border-border px-4 py-2">
        <div className="mr-auto flex items-center gap-1.5 font-mono text-xs text-muted-foreground">
          <Timer className="size-3.5" aria-hidden />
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
            <SelectItem value="split-vertical">Split — vertical</SelectItem>
            <SelectItem value="split-horizontal">Split — horizontal</SelectItem>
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
  )
}
