"use client"

import Link from "next/link"
import { toast } from "sonner"
import { Check, ChevronRight, Circle, SkipForward, Clock, Zap } from "lucide-react"
import { PageContainer } from "@/components/page-container"
import { Badge } from "@/components/ui/badge"
import { Progress } from "@/components/ui/progress"
import { Card } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import {
  useTodaySession,
  useSessionAction,
  type TodaySessionItem,
} from "@/lib/hooks/use-today-session"
import { cn } from "@/lib/utils"

const reasonLabel: Record<TodaySessionItem["reason"], string> = {
  review: "REVIEW",
  new: "NEW",
  weak: "WEAK",
  flashcard: "FLASH",
}

function StatusIcon({ status }: { status: TodaySessionItem["status"] }) {
  if (status === "solved") return <Check className="size-4 text-primary" aria-label="solved" />
  if (status === "skipped")
    return <SkipForward className="size-4 text-muted-foreground" aria-label="skipped" />
  if (status === "active") return <ChevronRight className="size-4 text-primary" aria-label="active" />
  return <Circle className="size-3.5 text-muted-foreground" aria-label="pending" />
}

function SessionRow({
  item,
  onSkip,
  onDefer,
  busy,
}: {
  item: TodaySessionItem
  onSkip: () => void
  onDefer: () => void
  busy: boolean
}) {
  const resolved = item.status === "solved" || item.status === "skipped"
  const href = item.problemSlug ? `/solve/${item.problemSlug}` : "/review"
  return (
    <div
      className={cn(
        "group flex items-center gap-4 px-4 py-3 transition-colors hover:bg-accent/40",
        item.status === "active" && "bg-accent/40",
      )}
    >
      <StatusIcon status={item.status} />
      <Badge
        variant="outline"
        className={cn(
          "w-16 justify-center font-mono text-[10px] tracking-wider",
          item.reason === "flashcard" && "border-info/40 text-info",
          item.reason === "review" && "border-primary/40 text-primary",
          item.reason === "weak" && "border-warning/40 text-warning",
        )}
      >
        {item.reason === "flashcard" ? <Zap className="mr-1 size-3" aria-hidden /> : null}
        {reasonLabel[item.reason]}
      </Badge>
      <Link
        href={href}
        className={cn(
          "flex-1 truncate text-sm hover:text-primary",
          resolved && "text-muted-foreground line-through decoration-muted-foreground/60",
        )}
      >
        {item.title}
      </Link>
      {item.patternName ? (
        <span className="hidden text-xs text-muted-foreground lg:inline">
          {item.patternName}
        </span>
      ) : null}
      <span className="hidden w-40 truncate text-right font-mono text-[11px] text-muted-foreground md:inline">
        {item.note}
      </span>
      {!resolved ? (
        <div className="flex items-center gap-1 opacity-0 transition-opacity group-hover:opacity-100">
          <Button size="sm" variant="ghost" className="h-7 px-2 text-xs" onClick={onDefer} disabled={busy}>
            <Clock className="size-3.5" aria-hidden /> Defer
          </Button>
          <Button size="sm" variant="ghost" className="h-7 px-2 text-xs" onClick={onSkip} disabled={busy}>
            <SkipForward className="size-3.5" aria-hidden /> Skip
          </Button>
        </div>
      ) : null}
    </div>
  )
}

export default function TodayPage() {
  const { data, isLoading } = useTodaySession()
  const action = useSessionAction()

  const items = data?.items ?? []
  const total = data?.total ?? 0
  const completed = data?.completedCount ?? 0
  const progressValue = total > 0 ? Math.round((completed / total) * 100) : 0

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

  function runAction(itemId: string, kind: "skip" | "defer") {
    action.mutate(
      { itemId, action: kind },
      {
        onSuccess: () =>
          toast.success(kind === "skip" ? "Skipped. Requeued for tomorrow." : "Deferred to the end of today."),
        onError: () => toast.error("Couldn't update the session."),
      },
    )
  }

  return (
    <PageContainer
      title="Today"
      description="Your interleaved session: due reviews, new problems, and weak-pattern reinforcement."
      actions={
        <div className="flex items-center gap-3">
          <span className="font-mono text-sm text-muted-foreground">
            {completed} of {total} done
          </span>
          <Progress value={progressValue} className="w-28" />
        </div>
      }
    >
      <Card className="overflow-hidden py-0">
        {items.length === 0 ? (
          <div className="px-4 py-10 text-center text-sm text-muted-foreground">
            {isLoading ? "Composing today's session…" : "No items yet. Add problems to your active sheet."}
          </div>
        ) : (
          <div className="divide-y divide-border">
            {items.map((item) => (
              <SessionRow
                key={item.id}
                item={item}
                busy={action.isPending}
                onSkip={() => runAction(item.id, "skip")}
                onDefer={() => runAction(item.id, "defer")}
              />
            ))}
          </div>
        )}
        {whyParts.length > 0 ? (
          <div className="border-t border-border bg-elevated/50 px-4 py-2.5 font-mono text-[11px] text-muted-foreground">
            why this session? · {whyParts.join(" · ")}
            {data?.status === "complete" ? " · ✓ complete" : ""}
          </div>
        ) : null}
      </Card>
    </PageContainer>
  )
}
