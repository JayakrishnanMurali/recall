import Link from "next/link"
import { Check, ChevronRight, Circle, Zap } from "lucide-react"
import { PageContainer } from "@/components/page-container"
import { Badge } from "@/components/ui/badge"
import { Progress } from "@/components/ui/progress"
import { Card } from "@/components/ui/card"
import { seedSession } from "@/lib/seed/session"
import { getProblemBySlug } from "@/lib/seed/sheets"
import { getPatternBySlug } from "@/lib/seed/patterns"
import { getFlashcardById } from "@/lib/seed/dashboard"
import type { SessionItem, SessionItemReason } from "@/lib/types"
import { cn } from "@/lib/utils"

const reasonLabel: Record<SessionItemReason, string> = {
  review: "REVIEW",
  new: "NEW",
  weak: "WEAK",
  flashcard: "FLASH",
}

function StatusIcon({ item }: { item: SessionItem }) {
  if (item.status === "solved")
    return <Check className="size-4 text-primary" aria-label="solved" />
  if (item.status === "active")
    return <ChevronRight className="size-4 text-primary" aria-label="active" />
  return <Circle className="size-3.5 text-muted-foreground" aria-label="pending" />
}

function SessionRow({ item }: { item: SessionItem }) {
  const problem = item.problemSlug ? getProblemBySlug(item.problemSlug) : undefined
  const pattern = problem ? getPatternBySlug(problem.primaryPatternSlug) : undefined
  const flashcard = item.flashcardId ? getFlashcardById(item.flashcardId) : undefined

  const title = problem?.title ?? (flashcard ? `"${flashcard.front}"` : "Unknown")
  const patternName =
    pattern?.name ?? (flashcard ? getPatternBySlug(flashcard.patternSlug)?.name : undefined)
  const href = problem ? `/solve/${problem.lcSlug}` : "/review"

  return (
    <Link
      href={href}
      className={cn(
        "flex items-center gap-4 px-4 py-3 transition-colors hover:bg-accent/50",
        item.status === "active" && "bg-accent/40",
      )}
    >
      <StatusIcon item={item} />
      <Badge
        variant="outline"
        className={cn(
          "w-16 justify-center font-mono text-[10px] tracking-wider",
          item.reason === "flashcard" && "border-info/40 text-info",
          item.reason === "review" && "border-primary/40 text-primary",
        )}
      >
        {item.reason === "flashcard" ? (
          <Zap className="mr-1 size-3" aria-hidden />
        ) : null}
        {reasonLabel[item.reason]}
      </Badge>
      <span
        className={cn(
          "flex-1 truncate text-sm",
          item.status === "solved" && "text-muted-foreground",
        )}
      >
        {title}
      </span>
      {patternName ? (
        <span className="hidden text-xs text-muted-foreground sm:inline">
          {patternName}
        </span>
      ) : null}
      {item.note ? (
        <span className="hidden w-44 truncate text-right font-mono text-[11px] text-muted-foreground md:inline">
          {item.note}
        </span>
      ) : null}
    </Link>
  )
}

export default function TodayPage() {
  const { items, completedCount } = seedSession
  const total = items.length
  const progressValue = Math.round((completedCount / total) * 100)

  const counts = items.reduce<Record<string, number>>((acc, item) => {
    acc[item.reason] = (acc[item.reason] ?? 0) + 1
    return acc
  }, {})
  const whyParts = [
    counts.review ? `${counts.review} due` : null,
    counts.new ? `${counts.new} new` : null,
    counts.weak ? `${counts.weak} weak` : null,
    counts.flashcard ? `${counts.flashcard} flashcard` : null,
  ].filter(Boolean)

  return (
    <PageContainer
      title="Today"
      description="Mon · Jun 4 — your interleaved session for the day"
      actions={
        <div className="flex items-center gap-3">
          <span className="font-mono text-sm text-muted-foreground">
            {completedCount} of {total} done
          </span>
          <Progress value={progressValue} className="w-28" />
        </div>
      }
    >
      <Card className="overflow-hidden py-0">
        <div className="divide-y divide-border">
          {items.map((item) => (
            <SessionRow key={item.id} item={item} />
          ))}
        </div>
        <div className="border-t border-border bg-elevated/50 px-4 py-2.5 font-mono text-[11px] text-muted-foreground">
          why this session? · {whyParts.join(" · ")}
        </div>
      </Card>
    </PageContainer>
  )
}
