"use client"

import { useState } from "react"
import { toast } from "sonner"
import { useQuery, useMutation } from "@tanstack/react-query"
import { RefreshCw, Sparkles } from "lucide-react"
import { PageContainer } from "@/components/page-container"
import { Card, CardContent } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { apiFetch } from "@/lib/api"
import { formatInterval, type RecallGradeLabel } from "@/lib/fsrs/scheduler"
import { useSettingsStore } from "@/lib/stores/settings-store"
import { cn } from "@/lib/utils"

interface ReviewItem {
  cardId: string
  type: "trigger" | "template" | "complexity" | "pitfall"
  front: string
  back: string
  patternName: string | null
}

const GRADES: { label: RecallGradeLabel; className: string }[] = [
  { label: "Again", className: "text-destructive hover:bg-destructive/10" },
  { label: "Hard", className: "text-warning hover:bg-warning/10" },
  { label: "Good", className: "text-primary hover:bg-primary/10" },
  { label: "Easy", className: "text-info hover:bg-info/10" },
]

export default function ReviewPage() {
  const targetRetention = useSettingsStore((state) => state.targetRetention)

  const { data, isLoading } = useQuery({
    queryKey: ["review-due"],
    queryFn: () => apiFetch<{ items: ReviewItem[] }>("/api/review/due"),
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

  function handleGrade(label: RecallGradeLabel) {
    if (!current) return
    grade.mutate(
      { cardId: current.cardId, grade: label },
      {
        onSuccess: (result) => {
          toast.success(`Next review ${formatInterval(result.intervalDays)}`)
          setReviewedCount((count) => count + 1)
          setRevealed(false)
          setIndex((value) => value + 1)
        },
        onError: () => toast.error("Couldn't save the review."),
      },
    )
  }

  return (
    <PageContainer
      title="Review"
      description="Active recall — the card opens blank. Retrieve from memory before revealing."
      actions={
        items.length > 0 && !done ? (
          <span className="font-mono text-sm text-muted-foreground">
            {index + 1} / {items.length}
          </span>
        ) : null
      }
    >
      {done ? (
        <Card>
          <CardContent className="flex flex-col items-center gap-2 py-14 text-center">
            <Sparkles className="size-6 text-primary" aria-hidden />
            <p className="text-sm">
              {reviewedCount > 0
                ? `Caught up — ${reviewedCount} card${reviewedCount === 1 ? "" : "s"} reviewed.`
                : "No flashcards due right now."}
            </p>
            <p className="text-xs text-muted-foreground">
              Problem reviews are interleaved into your Today session.
            </p>
          </CardContent>
        </Card>
      ) : current ? (
        <Card>
          <CardContent className="flex min-h-[280px] flex-col py-6">
            <div className="mb-4 flex items-center gap-2">
              <Badge variant="outline" className="font-mono text-[10px] tracking-wide">
                {current.type}
              </Badge>
              {current.patternName ? (
                <span className="text-xs text-muted-foreground">{current.patternName}</span>
              ) : null}
            </div>

            <div className="flex flex-1 flex-col items-center justify-center gap-6 text-center">
              <p className="text-lg font-medium">{current.front}</p>
              {revealed ? (
                <>
                  <div className="h-px w-16 bg-border" />
                  <p className="max-w-md text-sm text-foreground/85">{current.back}</p>
                </>
              ) : null}
            </div>

            <div className="mt-6">
              {!revealed ? (
                <Button className="w-full" onClick={() => setRevealed(true)}>
                  <RefreshCw className="size-4" aria-hidden /> Show answer
                </Button>
              ) : (
                <div className="grid grid-cols-4 gap-2">
                  {GRADES.map((option) => (
                    <Button
                      key={option.label}
                      variant="outline"
                      disabled={grade.isPending}
                      className={cn("font-medium", option.className)}
                      onClick={() => handleGrade(option.label)}
                    >
                      {option.label}
                    </Button>
                  ))}
                </div>
              )}
            </div>
          </CardContent>
        </Card>
      ) : (
        <Card>
          <CardContent className="py-14 text-center text-sm text-muted-foreground">
            Loading due cards…
          </CardContent>
        </Card>
      )}
    </PageContainer>
  )
}
