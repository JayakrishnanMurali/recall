"use client"

import Link from "next/link"
import { toast } from "sonner"
import { useQueryClient } from "@tanstack/react-query"
import {
  Check,
  ChevronRight,
  Circle,
  SkipForward,
  Clock,
  Target,
  Plus,
  Sparkles,
} from "lucide-react"
import { PageContainer } from "@/components/page-container"
import { Badge } from "@/components/ui/badge"
import { Progress } from "@/components/ui/progress"
import { Card } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { ReviewDialog } from "@/components/review/review-dialog"
import {
  useTodaySession,
  useSessionAction,
  useExtendSession,
  type TodaySessionItem,
} from "@/lib/hooks/use-today-session"
import { usePlan } from "@/lib/stores/plan-store"
import type { PlanPhase } from "@/lib/types"
import { cn } from "@/lib/utils"

const PHASE_LABEL: Record<PlanPhase, string> = {
  foundations: "Foundations",
  intermediate: "Intermediate",
  advanced: "Advanced",
  execution: "Execution",
}

const reasonLabel: Record<TodaySessionItem["reason"], string> = {
  review: "REVIEW",
  learn: "LEARN",
  weak: "WEAK",
  practice: "PRACTICE",
  longform: "LONG",
}

/** Where a session item opens, by what it is. */
function itemHref(item: TodaySessionItem): string {
  if (item.kind === "review") return "/review"
  if (item.kind === "mock") return "/mocks"
  if (item.kind === "lesson") return `/tracks/${item.trackSlug}?competency=${item.exerciseSlug ?? ""}`
  if (item.exerciseSlug) return `/solve/${item.exerciseSlug}`
  return `/tracks/${item.trackSlug}`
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
  onReviewClose,
  busy,
}: {
  item: TodaySessionItem
  onSkip: () => void
  onDefer: () => void
  onReviewClose: () => void
  busy: boolean
}) {
  const resolved = item.status === "solved" || item.status === "skipped"
  const titleClassName = cn(
    "flex-1 truncate text-left text-sm hover:text-primary",
    resolved && "text-muted-foreground line-through decoration-muted-foreground/60",
  )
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
          "w-20 justify-center font-mono text-[10px] tracking-wider",
          item.reason === "review" && "border-primary/40 text-primary",
          item.reason === "weak" && "border-warning/40 text-warning",
          item.reason === "learn" && "border-info/40 text-info",
        )}
      >
        {reasonLabel[item.reason]}
      </Badge>
      {item.bonus ? (
        <Sparkles className="size-3.5 text-info" aria-label="bonus" />
      ) : null}
      {item.kind === "review" ? (
        // Due reviews open the FSRS flip-card loop in place — no navigation.
        <ReviewDialog
          onClose={onReviewClose}
          trigger={
            <button type="button" className={titleClassName}>
              {item.title}
            </button>
          }
        />
      ) : (
        <Link href={itemHref(item)} className={titleClassName}>
          {item.title}
        </Link>
      )}
      <span className="hidden text-xs text-muted-foreground lg:inline">{item.trackSlug}</span>
      <span className="w-12 shrink-0 text-right font-mono text-[11px] text-muted-foreground">
        ~{item.estimateMinutes}m
      </span>
      {!resolved && item.kind !== "review" ? (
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
  const { data: planData } = usePlan()
  const action = useSessionAction()
  const extend = useExtendSession()
  const queryClient = useQueryClient()

  function handleKeepGoing() {
    extend.mutate(undefined, {
      onSuccess: (result) => {
        if (result.added > 0) {
          toast.success(
            `Added ${result.added} bonus rep${result.added === 1 ? "" : "s"}. Keep going.`,
          )
        } else {
          toast.info("You've cleared today's available work. A mock is your best next rep.")
        }
      },
      onError: () => toast.error("Couldn't add more right now."),
    })
  }

  // After an in-place review session, refresh Today (the review item reconciles
  // to solved once nothing's due) and the readiness rollup.
  const handleReviewClose = () => {
    void queryClient.invalidateQueries({ queryKey: ["today-session"] })
    void queryClient.invalidateQueries({ queryKey: ["readiness"] })
  }

  const plan = planData?.plan ?? null
  const currentPhase = plan?.currentPhase ? PHASE_LABEL[plan.currentPhase] : null
  const daysToGoal = plan?.goalDate
    ? Math.max(0, Math.ceil((new Date(plan.goalDate).getTime() - Date.now()) / 86_400_000))
    : null

  const items = data?.items ?? []
  const total = data?.total ?? 0
  const completed = data?.completedCount ?? 0
  const progressValue = total > 0 ? Math.round((completed / total) * 100) : 0
  const minutesBudget = data?.minutesBudget ?? 0
  const plannedMinutes = items.reduce((sum, item) => sum + item.estimateMinutes, 0)

  // "Why tonight?" — the single highest-leverage reason from the queue.
  const weak = items.find((item) => item.reason === "weak")
  const learn = items.find((item) => item.reason === "learn")
  const whyParts = [
    items.some((item) => item.reason === "review") ? "retention due" : null,
    learn ? learn.note.replace(/^learn · /, "phase: ") : null,
    weak ? weak.note.replace(/^weak · /, "weakest weighted gap: ") : null,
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
      description="Exactly what to study tonight, sized to your minutes and ordered by what moves a target company's readiness."
      actions={
        <div className="flex items-center gap-3">
          <span className="font-mono text-sm text-muted-foreground">
            ~{plannedMinutes}/{minutesBudget} min · {completed} of {total} done
          </span>
          <Progress value={progressValue} className="w-28" />
        </div>
      }
    >
      {currentPhase || daysToGoal !== null ? (
        <div className="mb-4 flex items-center gap-2 text-xs text-muted-foreground">
          <Target className="size-3.5 text-primary" aria-hidden />
          {currentPhase ? <span className="font-medium text-foreground">{currentPhase}</span> : null}
          {currentPhase && daysToGoal !== null ? <span className="text-muted-foreground/50">·</span> : null}
          {daysToGoal !== null ? (
            <span>
              <span className="font-medium text-foreground tabular-nums">{daysToGoal}</span> days to goal
            </span>
          ) : null}
        </div>
      ) : null}

      <Card className="overflow-hidden py-0">
        {items.length === 0 ? (
          <div className="px-4 py-10 text-center text-sm text-muted-foreground">
            {isLoading
              ? "Composing tonight's session…"
              : "Nothing queued. Set your goal, targets, and capacity in Settings to generate a plan."}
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
                onReviewClose={handleReviewClose}
              />
            ))}
          </div>
        )}
        {whyParts.length > 0 ? (
          <div className="flex items-center border-t border-border bg-elevated/50 px-4 py-2.5 font-mono text-[11px] text-muted-foreground">
            why tonight? · {whyParts.join(" · ")}
            {data?.status === "complete" ? (
              <span className="ml-1 inline-flex items-center gap-1">
                · <Check className="size-3" aria-hidden /> complete
              </span>
            ) : null}
          </div>
        ) : null}
      </Card>

      {/* "Keep going" — the optional bonus round once the plan is done. The core
          list stays completable; this just gives extra appetite an on-ramp. Gated
          on a real solve (not all-skipped) so the session won't recompose-wipe it. */}
      {data?.status === "complete" && completed > 0 ? (
        <div className="mt-4 flex flex-col items-center gap-3 rounded-2xl border border-border bg-card py-6 text-center ring-1 ring-foreground/10">
          <p className="flex items-center gap-1.5 text-sm font-medium text-foreground">
            <Check className="size-4 text-primary" aria-hidden /> Today&apos;s plan is done — streak safe.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-2">
            <Button size="sm" onClick={handleKeepGoing} disabled={extend.isPending}>
              <Plus className="size-3.5" aria-hidden /> Keep going
            </Button>
            <Button asChild size="sm" variant="outline">
              <Link href="/mocks">
                <Target className="size-3.5" aria-hidden /> Run a mock
              </Link>
            </Button>
          </div>
          <p className="max-w-sm text-[11px] text-muted-foreground">
            Bonus reps count toward readiness just the same — they&apos;re extra, never required.
          </p>
        </div>
      ) : null}
    </PageContainer>
  )
}
