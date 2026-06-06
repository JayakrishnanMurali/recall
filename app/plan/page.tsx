"use client"

import { toast } from "sonner"
import { useMutation, useQueryClient } from "@tanstack/react-query"
import { Sparkles, AlertTriangle, CheckCircle2 } from "lucide-react"
import { PageContainer } from "@/components/page-container"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { apiFetch } from "@/lib/api"
import { usePlan } from "@/lib/stores/plan-store"
import { useSettingsStore } from "@/lib/stores/settings-store"
import type { PlanPhase } from "@/lib/types"
import { cn } from "@/lib/utils"

const PHASE_META: Record<PlanPhase, { label: string; order: number }> = {
  foundations: { label: "Foundations", order: 0 },
  intermediate: { label: "Intermediate", order: 1 },
  advanced: { label: "Advanced", order: 2 },
  execution: { label: "Execution", order: 3 },
}

function humanizeTrack(slug: string): string {
  return slug
    .split("-")
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ")
}

function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString(undefined, { month: "short", day: "numeric" })
}

export default function PlanPage() {
  const queryClient = useQueryClient()
  const { data, isLoading } = usePlan()
  const goalDate = useSettingsStore((state) => state.goalDate)
  const targetCompanySlugs = useSettingsStore((state) => state.targetCompanySlugs)

  const regenerate = useMutation({
    mutationFn: () =>
      apiFetch<{ plan: unknown }>("/api/plan", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ goalDate, targets: targetCompanySlugs }),
      }),
    onSuccess: () => {
      toast.success("Plan regenerated.")
      void queryClient.invalidateQueries({ queryKey: ["plan"] })
      void queryClient.invalidateQueries({ queryKey: ["readiness"] })
      void queryClient.invalidateQueries({ queryKey: ["companies"] })
    },
    onError: () => toast.error("Couldn't regenerate the plan."),
  })

  const plan = data?.plan ?? null
  const reachability = data?.reachability ?? []
  const phases = [...(plan?.phases ?? [])].sort(
    (a, b) => PHASE_META[a.phase].order - PHASE_META[b.phase].order,
  )
  const unreachable = reachability.filter((target) => !target.reachable)

  return (
    <PageContainer
      title="Plan"
      description="Your 6-month runway across four phases. The plan is honest — it surfaces levers instead of silently over-promising."
      actions={
        <Button
          size="sm"
          disabled={regenerate.isPending || !goalDate}
          onClick={() => regenerate.mutate()}
        >
          <Sparkles className="size-3.5" aria-hidden />
          {plan ? "Regenerate plan" : "Generate plan"}
        </Button>
      }
    >
      {isLoading ? (
        <div className="rounded-2xl border border-border bg-card py-16 text-center text-sm text-muted-foreground ring-1 ring-foreground/10">
          Loading plan…
        </div>
      ) : !plan ? (
        <div className="rounded-2xl border border-border bg-card py-16 text-center ring-1 ring-foreground/10">
          <p className="text-sm font-medium">No plan yet.</p>
          <p className="mx-auto mt-1 max-w-sm text-sm text-muted-foreground">
            {goalDate
              ? "Generate a plan from your goal date and targets to sequence the next six months."
              : "Set a goal date in Settings, then generate your plan."}
          </p>
        </div>
      ) : (
        <div className="space-y-6">
          {/* Reachability warnings — no silent over-promising (PRD §08) */}
          {reachability.length > 0 ? (
            <Card
              className={cn(
                unreachable.length > 0 ? "border-warning/40" : "border-primary/30",
              )}
            >
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-sm">
                  {unreachable.length > 0 ? (
                    <AlertTriangle className="size-4 text-warning" aria-hidden />
                  ) : (
                    <CheckCircle2 className="size-4 text-primary" aria-hidden />
                  )}
                  Reachability by goal date
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-2.5">
                {reachability.map((target) => (
                  <div
                    key={target.companySlug}
                    className="rounded-lg border border-border bg-elevated/40 px-3 py-2.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-medium">
                        {humanizeTrack(target.companySlug)}
                      </span>
                      <span
                        className={cn(
                          "rounded-full border px-2 py-0.5 font-mono text-[10px] uppercase tracking-wide",
                          target.reachable
                            ? "border-primary/40 bg-primary/10 text-primary"
                            : "border-warning/40 bg-warning/10 text-warning",
                        )}
                      >
                        {target.reachable ? "reachable" : "at risk"} · {target.currentScore}
                      </span>
                    </div>
                    {!target.reachable && target.levers.length > 0 ? (
                      <ul className="mt-1.5 space-y-0.5 text-xs text-muted-foreground">
                        {target.levers.map((lever) => (
                          <li key={lever} className="flex items-start gap-1.5">
                            <span className="text-warning">→</span>
                            {lever}
                          </li>
                        ))}
                      </ul>
                    ) : null}
                  </div>
                ))}
              </CardContent>
            </Card>
          ) : null}

          {/* Phase timeline */}
          <section>
            <h2 className="mb-3 text-sm font-medium">
              Timeline
              {plan.goalDate ? (
                <span className="ml-2 font-mono text-xs font-normal text-muted-foreground">
                  goal: {new Date(plan.goalDate).toLocaleDateString(undefined, {
                    month: "long",
                    day: "numeric",
                    year: "numeric",
                  })}
                </span>
              ) : null}
            </h2>
            <div className="space-y-2">
              {phases.map((phase) => {
                const isCurrent = plan.currentPhase === phase.phase
                const focusTracks = Object.entries(phase.focus)
                  .sort((a, b) => b[1] - a[1])
                  .slice(0, 5)
                return (
                  <div
                    key={phase.phase}
                    className={cn(
                      "rounded-xl border px-4 py-3.5",
                      isCurrent
                        ? "border-primary/40 bg-primary/[0.06] ring-1 ring-primary/20"
                        : "border-border bg-card ring-1 ring-foreground/10",
                    )}
                  >
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={cn(
                          "text-sm font-medium",
                          isCurrent ? "text-foreground" : "text-foreground",
                        )}
                      >
                        {PHASE_META[phase.phase].label}
                      </span>
                      {isCurrent ? (
                        <span className="rounded-full bg-primary/15 px-1.5 py-0.5 text-[9px] font-medium uppercase tracking-wide text-primary">
                          now
                        </span>
                      ) : null}
                      <span className="font-mono text-[11px] text-muted-foreground">
                        {formatDate(phase.startsOn)} – {formatDate(phase.endsOn)}
                      </span>
                    </div>
                    {focusTracks.length > 0 ? (
                      <div className="mt-2 flex flex-wrap gap-1.5">
                        {focusTracks.map(([trackSlug]) => (
                          <span
                            key={trackSlug}
                            className="rounded-full border border-border px-2 py-0.5 font-mono text-[10px] text-muted-foreground"
                          >
                            {humanizeTrack(trackSlug)}
                          </span>
                        ))}
                      </div>
                    ) : null}
                  </div>
                )
              })}
            </div>
          </section>
        </div>
      )}
    </PageContainer>
  )
}
