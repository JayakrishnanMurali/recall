"use client"

import Link from "next/link"
import { useCallback, useEffect, useMemo, useState } from "react"
import { toast } from "sonner"
import { useQuery, useMutation } from "@tanstack/react-query"
import { Sparkles, Clock, RotateCcw, Layers } from "lucide-react"
import { PageContainer } from "@/components/page-container"
import { Button } from "@/components/ui/button"
import { Progress } from "@/components/ui/progress"
import { apiFetch } from "@/lib/api"
import { previewIntervals, type RecallGradeLabel } from "@/lib/fsrs/scheduler"
import { useSettingsStore } from "@/lib/stores/settings-store"
import type { UnitType } from "@/lib/types"
import { cn } from "@/lib/utils"

interface ReviewItem {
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

/** "in ~6 min" / "in ~2 h" / "tomorrow" / "on Jun 14" from an ISO timestamp. */
function relativeFromNow(iso: string): string {
  const ms = new Date(iso).getTime() - Date.now()
  if (ms <= 0) return "now"
  const minutes = Math.round(ms / 60000)
  if (minutes < 60) return `in ~${Math.max(1, minutes)} min`
  const hours = Math.round(minutes / 60)
  if (hours < 24) return `in ~${hours} h`
  const days = Math.round(hours / 24)
  if (days === 1) return "tomorrow"
  if (days < 30) return `in ${days} days`
  return `on ${new Date(iso).toLocaleDateString(undefined, { month: "short", day: "numeric" })}`
}

export default function ReviewPage() {
  const targetRetention = useSettingsStore((state) => state.targetRetention)

  const { data, isLoading, refetch } = useQuery({
    queryKey: ["review-due"],
    queryFn: () => apiFetch<{ items: ReviewItem[]; nextDueAt: string | null }>("/api/review/due"),
  })

  const [index, setIndex] = useState(0)
  const [revealed, setRevealed] = useState(false)
  const [reviewedCount, setReviewedCount] = useState(0)

  const grade = useMutation({
    mutationFn: (input: { cardId: string; grade: RecallGradeLabel }) =>
      apiFetch<{ intervalDays: number }>("/api/review/grade", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...input, targetRetention }),
      }),
  })

  const items = data?.items ?? []
  const current = items[index]
  const done = !isLoading && (items.length === 0 || index >= items.length)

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
            // Use the precise FSRS preview (minutes/hours), not day-granularity.
            toast.success(`Next review in ${intervals?.[label] ?? "soon"}`)
            setReviewedCount((count) => count + 1)
            setRevealed(false)
            if (wasLast) {
              // End of the queue: park on the caught-up screen while we pull a
              // fresh due list, then start from the top of whatever's left.
              setIndex(items.length)
              void refetch().then(() => setIndex(0))
            } else {
              setIndex((value) => value + 1)
            }
          },
          onError: () => toast.error("Couldn't save the review."),
        },
      )
    },
    [current, grade, intervals, index, items.length, refetch],
  )

  // Keyboard: Space/Enter reveals, 1-4 grades.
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

  const progressValue =
    items.length > 0 ? Math.round((reviewedCount / (reviewedCount + items.length - index)) * 100) : 0

  return (
    <PageContainer
      title="Review"
      description="Active recall. The card opens blank; retrieve from memory before revealing."
      actions={
        <div className="flex items-center gap-3">
          {items.length > 0 && !done ? (
            <span className="font-mono text-sm text-muted-foreground">
              {index + 1} / {items.length}
            </span>
          ) : null}
          <Button asChild size="sm" variant="outline">
            <Link href="/flashcards">
              <Layers className="size-3.5" aria-hidden /> Manage cards
            </Link>
          </Button>
        </div>
      }
    >
      <div className="mx-auto max-w-xl">
        {done ? (
          <div className="flex flex-col items-center gap-3 rounded-2xl border border-border bg-card py-16 text-center ring-1 ring-foreground/10">
            <span className="flex size-12 items-center justify-center rounded-full bg-primary/10">
              <Sparkles className="size-6 text-primary" aria-hidden />
            </span>
            <p className="text-base font-medium">
              {reviewedCount > 0 ? "Caught up." : "Nothing due right now."}
            </p>
            <p className="max-w-xs text-sm text-muted-foreground">
              {reviewedCount > 0
                ? `${reviewedCount} card${reviewedCount === 1 ? "" : "s"} reviewed, interleaved across every track.`
                : "Cards from every track appear here when their spaced-repetition interval comes due."}
            </p>
            {data?.nextDueAt ? (
              <span className="mt-1 flex items-center gap-1.5 rounded-full border border-border bg-elevated px-3 py-1 text-xs text-foreground">
                <Clock className="size-3.5 text-primary" aria-hidden />
                Next card due {relativeFromNow(data.nextDueAt)}
              </span>
            ) : (
              <span className="text-xs text-muted-foreground">No upcoming reviews scheduled.</span>
            )}
            <Button variant="ghost" size="sm" className="mt-2" onClick={() => refetch()}>
              <RotateCcw className="size-3.5" aria-hidden /> Check again
            </Button>
          </div>
        ) : current ? (
          <div className="space-y-5">
            <Progress value={progressValue} className="h-1" />

            {/* Flip card */}
            <div className="[perspective:1400px]">
              <div
                className={cn(
                  "relative min-h-[260px] transition-transform duration-500 [transform-style:preserve-3d]",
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
                <div className="flex min-h-[260px] flex-col items-center justify-center gap-3 rounded-2xl border border-primary/30 bg-card px-8 text-center ring-1 ring-primary/15 [backface-visibility:hidden] [transform:rotateY(180deg)] [background:radial-gradient(120%_80%_at_50%_-10%,rgba(52,211,153,0.14),transparent_60%),var(--card)]">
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

            {/* Grades */}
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
        ) : (
          <div className="rounded-2xl border border-border bg-card py-16 text-center text-sm text-muted-foreground ring-1 ring-foreground/10">
            Loading due cards…
          </div>
        )}
      </div>
    </PageContainer>
  )
}
