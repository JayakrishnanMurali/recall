"use client"

import { AlertTriangle, CheckCircle2, ArrowUpRight } from "lucide-react"
import { Progress } from "@/components/ui/progress"
import { usePlan } from "@/lib/stores/plan-store"
import { cn } from "@/lib/utils"

function humanize(slug: string): string {
  return slug
    .split("-")
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ")
}

/**
 * "Will you make it?" — honest reachability of each target by the goal date, with
 * the levers when one's at risk (PRD v3 §08: surface levers, never silently
 * over-promise). Folded into Readiness since it's a readiness-vs-goal-date
 * question. Renders nothing until a plan exists.
 */
export function ReachabilityPanel() {
  const { data } = usePlan()
  const reachability = data?.reachability ?? []
  if (reachability.length === 0) return null
  const unreachable = reachability.filter((t) => !t.reachable)

  return (
    <section className="mt-8">
      <h2 className="mb-1 flex items-center gap-2 text-sm font-medium">
        {unreachable.length > 0 ? (
          <AlertTriangle className="size-4 text-warning" aria-hidden />
        ) : (
          <CheckCircle2 className="size-4 text-primary" aria-hidden />
        )}
        Will you make it by your goal date?
      </h2>
      <p className="mb-3 text-xs text-muted-foreground">
        {unreachable.length > 0
          ? `${unreachable.length} target${unreachable.length === 1 ? "" : "s"} at risk at your current pace. Here are the levers.`
          : "Every target is reachable at your current pace."}
      </p>
      <div className="grid gap-3 sm:grid-cols-2">
        {reachability.map((target) => (
          <div
            key={target.companySlug}
            className={cn(
              "flex flex-col gap-2 rounded-xl border bg-card px-3.5 py-3",
              target.reachable ? "border-border" : "border-warning/40",
            )}
          >
            <div className="flex items-center justify-between gap-2">
              <span className="flex items-center gap-2 text-sm font-medium">
                {target.reachable ? (
                  <CheckCircle2 className="size-4 text-primary" aria-hidden />
                ) : (
                  <AlertTriangle className="size-4 text-warning" aria-hidden />
                )}
                {humanize(target.companySlug)}
              </span>
              <span className="font-mono text-xs text-muted-foreground tabular-nums">
                {target.currentScore}
                <span className="text-muted-foreground/50">/80</span>
              </span>
            </div>
            <Progress value={Math.min(100, (target.currentScore / 80) * 100)} className="h-2" />
            {!target.reachable && target.levers.length > 0 ? (
              <ul className="space-y-1">
                {target.levers.map((lever) => (
                  <li
                    key={lever}
                    className="flex items-start gap-2 text-xs text-muted-foreground"
                  >
                    <ArrowUpRight className="mt-0.5 size-3.5 shrink-0 text-warning" aria-hidden />
                    <span>{lever}</span>
                  </li>
                ))}
              </ul>
            ) : null}
          </div>
        ))}
      </div>
    </section>
  )
}
