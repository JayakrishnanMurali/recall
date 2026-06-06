"use client"

import Link from "next/link"
import { useQuery } from "@tanstack/react-query"
import { Sparkles, Clock, RotateCcw, Layers } from "lucide-react"
import { PageContainer } from "@/components/page-container"
import { Button } from "@/components/ui/button"
import { apiFetch } from "@/lib/api"
import { ReviewDeck, type ReviewItem } from "@/components/review/review-deck"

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
  const { data, isLoading, refetch } = useQuery({
    queryKey: ["review-due"],
    queryFn: () => apiFetch<{ items: ReviewItem[]; nextDueAt: string | null }>("/api/review/due"),
  })

  const items = data?.items ?? []

  return (
    <PageContainer
      title="Review"
      description="Active recall. The card opens blank, so retrieve from memory before revealing."
      actions={
        <div className="flex items-center gap-3">
          {items.length > 0 ? (
            <span className="font-mono text-sm text-muted-foreground">{items.length} due</span>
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
        {isLoading ? (
          <div className="rounded-2xl border border-border bg-card py-16 text-center text-sm text-muted-foreground ring-1 ring-foreground/10">
            Loading due cards…
          </div>
        ) : (
          <ReviewDeck
            items={items}
            onExhausted={() => void refetch()}
            renderDone={(reviewedCount) => (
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
            )}
          />
        )}
      </div>
    </PageContainer>
  )
}
