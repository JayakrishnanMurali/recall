"use client"

import { useState } from "react"
import { useQuery } from "@tanstack/react-query"
import { BookOpen } from "lucide-react"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { apiFetch } from "@/lib/api"
import { ReviewDeck, type ReviewItem } from "@/components/review/review-deck"

/**
 * In-place review (PRD v3 §09): run the FSRS flip-card loop in a modal instead of
 * navigating to /review.
 *  - scoped: pass `competencySlug` → that competency's cards (due first).
 *  - global: omit it → every card due across all tracks (used from Today's "Due
 *    reviews" item).
 * Cards load only while open; `onClose` lets the caller refetch (e.g. Today, so
 * the review item reconciles to solved once nothing's due).
 */
export function ReviewDialog({
  trigger,
  competencySlug,
  competencyName,
  unitCount,
  onClose,
}: {
  trigger?: React.ReactNode
  competencySlug?: string
  competencyName?: string
  unitCount?: number
  onClose?: () => void
}) {
  const [open, setOpen] = useState(false)
  const scoped = Boolean(competencySlug)

  const { data, isLoading, refetch } = useQuery({
    queryKey: scoped ? ["review-due", "competency", competencySlug] : ["review-due", "modal-all"],
    queryFn: () =>
      apiFetch<{ items: ReviewItem[] }>(
        scoped
          ? `/api/review/due?competency=${encodeURIComponent(competencySlug!)}`
          : "/api/review/due",
      ),
    enabled: open,
  })

  const items = data?.items ?? []

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        setOpen(next)
        if (!next) onClose?.()
      }}
    >
      <DialogTrigger asChild>
        {trigger ?? (
          <Button size="sm" variant="ghost" className="h-7 text-xs">
            Review
          </Button>
        )}
      </DialogTrigger>
      <DialogContent className="sm:max-w-xl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-base">
            <BookOpen className="size-4 text-primary" aria-hidden />
            {scoped ? `Review · ${competencyName}` : "Review · due cards"}
          </DialogTitle>
          <DialogDescription>
            {scoped
              ? `${unitCount ?? 0} card${unitCount === 1 ? "" : "s"} on this competency — retrieve from memory, then grade.`
              : "Every card due across your tracks, interleaved — retrieve from memory, then grade."}
          </DialogDescription>
        </DialogHeader>
        {isLoading ? (
          <div className="py-12 text-center text-sm text-muted-foreground">Loading cards…</div>
        ) : (
          <ReviewDeck
            items={items}
            onExhausted={() => void refetch()}
            renderDone={(reviewedCount) => (
              <div className="py-12 text-center">
                <p className="text-sm font-medium">
                  {reviewedCount > 0 ? "Done for now." : "Nothing due here right now."}
                </p>
                <p className="mt-1 text-xs text-muted-foreground">
                  {reviewedCount > 0
                    ? `${reviewedCount} reviewed. They'll resurface on their FSRS schedule.`
                    : scoped
                      ? "Cards are introduced gradually as you work through the plan."
                      : "New cards enter review a few at a time each day."}
                </p>
              </div>
            )}
          />
        )}
      </DialogContent>
    </Dialog>
  )
}
