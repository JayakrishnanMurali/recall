"use client"

import { AlertTriangle, CheckCircle2, ArrowUpRight } from "lucide-react"
import { Progress } from "@/components/ui/progress"
import { usePlan } from "@/lib/stores/plan-store"
import { trackLabel } from "@/lib/tracks/labels"
import { cn } from "@/lib/utils"

function companyLabel(slug: string): string {
  const special: Record<string, string> = { linkedin: "LinkedIn", phonepe: "PhonePe" }
  return (
    special[slug] ??
    slug
      .split("-")
      .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
      .join(" ")
  )
}

/**
 * "Will you make it?" — honest reachability of each target by the goal date, with
 * the levers when one's at risk (PRD v3 §08). Full-width single-column list so the
 * layout always fills, whatever the target count. Renders nothing until a plan
 * exists.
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
      <div className="space-y-2">
        {reachability.map((target) => (
          <div
            key={target.companySlug}
            className={cn(
              "rounded-2xl border bg-card px-4 py-3.5 ring-1 ring-foreground/10",
              target.reachable ? "border-border" : "border-warning/40",
            )}
          >
            <div className="flex items-center gap-3">
              {target.reachable ? (
                <CheckCircle2 className="size-4 shrink-0 text-primary" aria-hidden />
              ) : (
                <AlertTriangle className="size-4 shrink-0 text-warning" aria-hidden />
              )}
              <span className="text-sm font-medium">{companyLabel(target.companySlug)}</span>
              <span className="ml-auto font-mono text-xs text-muted-foreground tabular-nums">
                {target.currentScore}
                <span className="text-muted-foreground/50">/80</span>
              </span>
            </div>
            <Progress
              value={Math.min(100, (target.currentScore / 80) * 100)}
              className="mt-2.5 h-1.5"
            />
            {!target.reachable && target.levers.length > 0 ? (
              <ul className="mt-3 grid gap-1.5 sm:grid-cols-2">
                {target.levers.map((lever) => (
                  <li
                    key={lever}
                    className="flex items-start gap-2 text-xs text-muted-foreground"
                  >
                    <ArrowUpRight className="mt-0.5 size-3.5 shrink-0 text-warning" aria-hidden />
                    <span>{lever.replace(/\bgoal date\b/, "goal")}</span>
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
