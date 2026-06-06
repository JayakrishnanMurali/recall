"use client"

import Link from "next/link"
import { toast } from "sonner"
import { useMutation, useQueryClient } from "@tanstack/react-query"
import { ArrowLeft, Zap, ZapOff, AlertTriangle } from "lucide-react"
import { PageContainer } from "@/components/page-container"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { apiFetch } from "@/lib/api"
import { useCompany, type CompanyWeightedTrack } from "@/lib/hooks/use-companies"
import type { CompanyBand } from "@/lib/types"
import { cn } from "@/lib/utils"

const BAND_CHIP: Record<CompanyBand, { label: string; className: string }> = {
  ready: { label: "ready", className: "border-primary/40 bg-primary/10 text-primary" },
  close: { label: "close", className: "border-warning/40 bg-warning/10 text-warning" },
  "out-of-reach": {
    label: "out of reach",
    className: "border-destructive/40 bg-destructive/10 text-destructive",
  },
}

function WeightedTrackBar({ track }: { track: CompanyWeightedTrack }) {
  return (
    <div className="flex items-center gap-3">
      <div className="w-40 shrink-0">
        <div className="flex items-center gap-1.5">
          <span className="truncate text-sm">{track.trackName}</span>
          {track.isBlocker ? (
            <span className="rounded bg-destructive/15 px-1 font-mono text-[9px] uppercase text-destructive">
              blocker
            </span>
          ) : null}
        </div>
        <span className="font-mono text-[10px] text-muted-foreground">
          weight {track.weight.toFixed(2)}
          {track.gate !== null ? ` · gate ${track.gate}` : ""}
        </span>
      </div>
      <div className="relative h-2 flex-1 overflow-hidden rounded-full bg-muted">
        <div
          className={cn(
            "h-full rounded-full",
            track.gateUnmet
              ? "bg-destructive"
              : track.score >= 80
                ? "bg-primary"
                : track.score >= 40
                  ? "bg-warning"
                  : "bg-muted-foreground/50",
          )}
          style={{ width: `${Math.max(2, track.score)}%` }}
        />
        {track.gate !== null ? (
          <div
            className="absolute top-[-2px] h-3 w-0.5 bg-foreground/70"
            style={{ left: `${Math.min(100, track.gate)}%` }}
            title={`Hard gate: ${track.gate}`}
          />
        ) : null}
      </div>
      <span className="w-8 text-right font-mono text-xs text-muted-foreground tabular-nums">
        {track.score}
      </span>
    </div>
  )
}

export function CompanyDetailView({ slug }: { slug: string }) {
  const queryClient = useQueryClient()
  const { data: company, isLoading } = useCompany(slug)

  const toggleExecution = useMutation({
    mutationFn: (execution: boolean) =>
      apiFetch<{ execution: boolean }>(`/api/companies/${slug}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ execution }),
      }),
    onSuccess: (result) => {
      toast.success(result.execution ? "Execution mode on." : "Execution mode off.")
      void queryClient.invalidateQueries({ queryKey: ["company", slug] })
      void queryClient.invalidateQueries({ queryKey: ["companies"] })
    },
    onError: () => toast.error("Couldn't toggle execution mode."),
  })

  if (isLoading || !company) {
    return (
      <PageContainer title="Company" description="">
        <div className="rounded-2xl border border-border bg-card py-16 text-center text-sm text-muted-foreground ring-1 ring-foreground/10">
          {isLoading ? "Loading…" : "Company not found."}
        </div>
      </PageContainer>
    )
  }

  const chip = BAND_CHIP[company.band]
  const reach = company.reach

  return (
    <PageContainer
      title={company.name}
      description={`Readiness ${company.score} / 100`}
      actions={
        <div className="flex items-center gap-2">
          <Button asChild size="sm" variant="outline">
            <Link href="/companies">
              <ArrowLeft className="size-3.5" aria-hidden /> All companies
            </Link>
          </Button>
          <Button
            size="sm"
            variant={company.execution ? "outline" : "default"}
            disabled={toggleExecution.isPending}
            onClick={() => toggleExecution.mutate(!company.execution)}
          >
            {company.execution ? (
              <>
                <ZapOff className="size-3.5" aria-hidden /> Exit Execution mode
              </>
            ) : (
              <>
                <Zap className="size-3.5" aria-hidden /> Enter Execution mode
              </>
            )}
          </Button>
        </div>
      }
    >
      <div className="mb-6 flex items-center gap-2">
        <span
          className={cn(
            "rounded-full border px-2.5 py-0.5 font-mono text-xs uppercase tracking-wide",
            chip.className,
          )}
        >
          {chip.label}
        </span>
        {company.blocker ? (
          <span className="flex items-center gap-1.5 text-xs text-muted-foreground">
            <AlertTriangle className="size-3.5 text-warning" aria-hidden />
            Blocked on {company.blocker.replace(/-/g, " ")}
          </span>
        ) : null}
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        {/* Interview loop — ordered rounds */}
        <Card>
          <CardHeader>
            <CardTitle className="text-sm">Interview loop</CardTitle>
          </CardHeader>
          <CardContent>
            <ol className="space-y-2">
              {company.loop.map((round, index) => (
                <li
                  key={`${round.name}-${index}`}
                  className="flex items-center gap-3 rounded-lg border border-border bg-elevated/40 px-3 py-2"
                >
                  <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-primary/10 font-mono text-xs text-primary">
                    {index + 1}
                  </span>
                  <span className="flex-1 text-sm">{round.name}</span>
                  <span className="rounded-full border border-border px-2 py-0.5 font-mono text-[10px] uppercase tracking-wide text-muted-foreground">
                    {round.type}
                  </span>
                </li>
              ))}
            </ol>
          </CardContent>
        </Card>

        {/* Reach estimate */}
        <Card>
          <CardHeader>
            <CardTitle className="text-sm">Reach estimate</CardTitle>
          </CardHeader>
          <CardContent>
            {reach.goalDate ? (
              <div className="space-y-3">
                <p className="text-sm">
                  To reach <span className="font-semibold text-foreground">80</span> by{" "}
                  <span className="font-medium text-foreground">
                    {new Date(reach.goalDate).toLocaleDateString(undefined, {
                      month: "long",
                      day: "numeric",
                      year: "numeric",
                    })}
                  </span>
                  .
                </p>
                <div className="flex flex-wrap gap-4 text-sm">
                  <div>
                    <p className="font-mono text-[10px] uppercase tracking-wider text-muted-foreground">
                      weeks left
                    </p>
                    <p className="text-lg font-semibold tabular-nums">{reach.weeksLeft}</p>
                  </div>
                  <div>
                    <p className="font-mono text-[10px] uppercase tracking-wider text-muted-foreground">
                      weeks needed
                    </p>
                    <p className="text-lg font-semibold tabular-nums">{reach.weeksNeeded}</p>
                  </div>
                </div>
                <span
                  className={cn(
                    "inline-flex rounded-full border px-2.5 py-0.5 font-mono text-[11px] uppercase tracking-wide",
                    reach.reachable
                      ? "border-primary/40 bg-primary/10 text-primary"
                      : "border-destructive/40 bg-destructive/10 text-destructive",
                  )}
                >
                  {reach.reachable ? "on pace" : "behind pace"}
                </span>
                {!reach.reachable ? (
                  <p className="text-xs text-muted-foreground">
                    At the nominal rate you need ~{reach.weeksNeeded - Math.floor(reach.weeksLeft ?? 0)}{" "}
                    more weeks — add time to the goal or focus the runway.
                  </p>
                ) : null}
              </div>
            ) : (
              <p className="text-sm text-muted-foreground">
                Set a goal date on the{" "}
                <Link href="/plan" className="text-primary underline-offset-4 hover:underline">
                  Plan
                </Link>{" "}
                page to estimate when you&apos;ll be ready.
              </p>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Weighted gaps */}
      <Card className="mt-4">
        <CardHeader>
          <CardTitle className="text-sm">Weighted gaps</CardTitle>
        </CardHeader>
        <CardContent className="space-y-2.5">
          {company.weightedTracks.length === 0 ? (
            <p className="py-4 text-center text-sm text-muted-foreground">
              No track weights configured for this loop.
            </p>
          ) : (
            company.weightedTracks.map((track) => (
              <WeightedTrackBar key={track.trackSlug} track={track} />
            ))
          )}
        </CardContent>
      </Card>
    </PageContainer>
  )
}
