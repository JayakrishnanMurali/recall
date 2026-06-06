"use client"

import { useCallback, useEffect, useMemo, useState } from "react"
import { toast } from "sonner"
import { useMutation } from "@tanstack/react-query"
import { Button } from "@/components/ui/button"
import { Progress } from "@/components/ui/progress"
import { apiFetch } from "@/lib/api"
import { previewIntervals, type RecallGradeLabel } from "@/lib/fsrs/scheduler"
import { useSettingsStore } from "@/lib/stores/settings-store"
import type { UnitType } from "@/lib/types"
import { cn } from "@/lib/utils"

export interface ReviewItem {
  cardId: string
  type: UnitType
  front: string
  back: string
  trackName: string | null
  trackSlug: string
  competencyName: string | null
  fsrsState: unknown
}

const GRADES: { label: RecallGradeLabel; key: string; className: string }[] = [
  { label: "Again", key: "1", className: "border-destructive/40 text-destructive hover:bg-destructive/10" },
  { label: "Hard", key: "2", className: "border-warning/40 text-warning hover:bg-warning/10" },
  { label: "Good", key: "3", className: "border-primary/40 text-primary hover:bg-primary/10" },
  { label: "Easy", key: "4", className: "border-info/40 text-info hover:bg-info/10" },
]

const typeLabel: Record<UnitType, string> = {
  concept: "Concept",
  trigger: "Trigger",
  template: "Template",
  tradeoff: "Tradeoff",
  fact: "Fact",
  story: "Story",
}

/**
 * The active-recall flip-card loop (PRD v3 §09): blank front → reveal → grade
 * (Again/Hard/Good/Easy) → FSRS reschedule → next. Extracted so it powers both
 * the full /review queue and an in-place per-competency review modal. Owns its
 * index/reveal/grade state; calls `onExhausted` after the last card is graded so
 * the parent can refetch. Keyboard: space/enter reveals, 1–4 grade.
 */
export function ReviewDeck({
  items,
  onExhausted,
  renderDone,
}: {
  items: ReviewItem[]
  onExhausted?: () => void
  renderDone?: (reviewedCount: number) => React.ReactNode
}) {
  const targetRetention = useSettingsStore((state) => state.targetRetention)
  const [index, setIndex] = useState(0)
  const [revealed, setRevealed] = useState(false)
  const [reviewedCount, setReviewedCount] = useState(0)

  // A fresh batch (new array identity) restarts at the top.
  useEffect(() => {
    setIndex(0)
    setRevealed(false)
  }, [items])

  const grade = useMutation({
    mutationFn: (input: { cardId: string; grade: RecallGradeLabel }) =>
      apiFetch<{ intervalDays: number }>("/api/review/grade", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(input),
      }),
  })

  const current = items[index]
  const done = items.length === 0 || index >= items.length

  const intervals = useMemo(
    () => (current ? previewIntervals(current.fsrsState, targetRetention) : null),
    [current, targetRetention],
  )

  const handleGrade = useCallback(
    (label: RecallGradeLabel) => {
      if (!current || grade.isPending) return
      const wasLast = index + 1 >= items.length
      grade.mutate(
        { cardId: current.cardId, grade: label },
        {
          onSuccess: () => {
            toast.success(`Next review in ${intervals?.[label] ?? "soon"}`)
            setReviewedCount((count) => count + 1)
            setRevealed(false)
            setIndex((value) => value + 1)
            if (wasLast) onExhausted?.()
          },
          onError: () => toast.error("Couldn't save the review."),
        },
      )
    },
    [current, grade, intervals, index, items.length, onExhausted],
  )

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (!current) return
      if (!revealed && (event.key === " " || event.key === "Enter")) {
        event.preventDefault()
        setRevealed(true)
        return
      }
      if (revealed) {
        const match = GRADES.find((g) => g.key === event.key)
        if (match) {
          event.preventDefault()
          handleGrade(match.label)
        }
      }
    }
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [current, revealed, handleGrade])

  if (done) {
    return (
      <>{renderDone ? renderDone(reviewedCount) : <DefaultDone reviewedCount={reviewedCount} />}</>
    )
  }

  const remaining = reviewedCount + items.length - index
  const progressValue = remaining > 0 ? Math.round((reviewedCount / remaining) * 100) : 0

  return (
    <div className="space-y-5">
      <Progress value={progressValue} className="h-1" />

      <div className="[perspective:1400px]">
        <div
          className={cn(
            "relative min-h-[240px] transition-transform duration-500 [transform-style:preserve-3d]",
            revealed && "[transform:rotateY(180deg)]",
          )}
        >
          {/* Front */}
          <button
            onClick={() => !revealed && setRevealed(true)}
            className="absolute inset-0 flex w-full flex-col items-center justify-center gap-4 rounded-2xl border border-border bg-card px-8 text-center ring-1 ring-foreground/10 [backface-visibility:hidden] [background:radial-gradient(120%_80%_at_50%_-10%,rgba(52,211,153,0.10),transparent_60%),var(--card)]"
          >
            <div className="absolute left-5 top-5 flex items-center gap-2">
              <span className="rounded-full border border-border px-2 py-0.5 font-mono text-[10px] uppercase tracking-wide text-muted-foreground">
                {typeLabel[current.type]}
              </span>
              {current.trackName ? (
                <span className="text-xs text-muted-foreground">{current.trackName}</span>
              ) : null}
              {current.competencyName ? (
                <span className="text-xs text-muted-foreground/70">· {current.competencyName}</span>
              ) : null}
            </div>
            <p className="text-2xl font-medium tracking-tight">{current.front}</p>
            <p className="absolute bottom-5 font-mono text-[11px] text-muted-foreground">
              tap or press <span className="text-foreground">space</span> to reveal
            </p>
          </button>

          {/* Back */}
          <div className="flex min-h-[240px] flex-col items-center justify-center gap-3 rounded-2xl border border-primary/30 bg-card px-8 text-center ring-1 ring-primary/15 [backface-visibility:hidden] [transform:rotateY(180deg)] [background:radial-gradient(120%_80%_at_50%_-10%,rgba(52,211,153,0.14),transparent_60%),var(--card)]">
            <span className="absolute left-5 top-5 rounded-full border border-border px-2 py-0.5 font-mono text-[10px] uppercase tracking-wide text-muted-foreground">
              {typeLabel[current.type]}
            </span>
            <p className="text-sm text-muted-foreground">{current.front}</p>
            <div className="h-px w-12 bg-border" />
            <p
              className={cn(
                "font-medium text-foreground",
                current.type === "story"
                  ? "whitespace-pre-line text-left text-sm leading-relaxed"
                  : "text-lg",
              )}
            >
              {current.back}
            </p>
          </div>
        </div>
      </div>

      <div
        className={cn(
          "grid grid-cols-4 gap-2 transition-opacity",
          revealed ? "opacity-100" : "pointer-events-none opacity-0",
        )}
      >
        {GRADES.map((option) => (
          <Button
            key={option.label}
            variant="outline"
            disabled={grade.isPending}
            onClick={() => handleGrade(option.label)}
            className={cn("h-auto flex-col gap-0.5 py-2 font-medium", option.className)}
          >
            <span className="flex items-center gap-1.5">
              <span className="rounded bg-foreground/10 px-1 font-mono text-[9px] text-muted-foreground">
                {option.key}
              </span>
              {option.label}
            </span>
            {intervals ? (
              <span className="font-mono text-[10px] opacity-70">{intervals[option.label]}</span>
            ) : null}
          </Button>
        ))}
      </div>
    </div>
  )
}

function DefaultDone({ reviewedCount }: { reviewedCount: number }) {
  return (
    <div className="rounded-2xl border border-border bg-card py-12 text-center text-sm text-muted-foreground ring-1 ring-foreground/10">
      {reviewedCount > 0
        ? `Caught up — ${reviewedCount} card${reviewedCount === 1 ? "" : "s"} reviewed.`
        : "Nothing due right now."}
    </div>
  )
}
