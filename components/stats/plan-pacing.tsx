"use client"

import { CalendarRange, Flag } from "lucide-react"
import { Card, CardContent } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { useSettingsStore } from "@/lib/stores/settings-store"
import { cn } from "@/lib/utils"

const DAY_MS = 86_400_000

function todayIso(): string {
  return new Date().toISOString().slice(0, 10)
}

/**
 * The 90-day plan pacing view: are you on track to finish the active sheet by
 * your deadline? Compares actual solved against the linear target for today and
 * projects a finish date from your current pace.
 */
export function PlanPacing({ solved, total }: { solved: number; total: number }) {
  const planStartDate = useSettingsStore((state) => state.planStartDate)
  const planTargetDays = useSettingsStore((state) => state.planTargetDays)
  const update = useSettingsStore((state) => state.update)

  if (!planStartDate) {
    return (
      <Card>
        <CardContent className="flex flex-col items-start gap-3 py-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3">
            <span className="flex size-9 items-center justify-center rounded-full bg-primary/10">
              <Flag className="size-4 text-primary" aria-hidden />
            </span>
            <div>
              <p className="text-sm font-medium">Start your {planTargetDays}-day plan</p>
              <p className="text-xs text-muted-foreground">
                Track whether you&apos;re on pace to finish the sheet by your deadline.
              </p>
            </div>
          </div>
          <Button size="sm" onClick={() => update({ planStartDate: todayIso() })}>
            Start today
          </Button>
        </CardContent>
      </Card>
    )
  }

  const start = new Date(`${planStartDate}T00:00:00`)
  const now = new Date(`${todayIso()}T00:00:00`)
  const daysElapsedRaw = Math.floor((now.getTime() - start.getTime()) / DAY_MS)
  const daysElapsed = Math.max(0, Math.min(planTargetDays, daysElapsedRaw))
  const daysRemaining = Math.max(0, planTargetDays - daysElapsed)
  const remaining = Math.max(0, total - solved)

  // Display is 1-indexed — the day you start is Day 1, not Day 0. The math below
  // still uses daysElapsed (true elapsed time) so pace/targets stay correct.
  const dayNumber = Math.min(planTargetDays, daysElapsed + 1)
  const requiredPace = daysRemaining > 0 ? remaining / daysRemaining : remaining
  const currentPace = solved / Math.max(1, daysElapsed)
  const expectedByNow = Math.round((total * daysElapsed) / planTargetDays)
  const delta = solved - expectedByNow
  const projectedFinishDays =
    currentPace > 0 ? Math.ceil(daysElapsed + remaining / currentPace) : Infinity

  const done = remaining === 0
  const status: { label: string; tone: string } = done
    ? { label: "Complete", tone: "border-primary/40 bg-primary/10 text-primary" }
    : delta >= 0
      ? { label: "On track", tone: "border-primary/40 bg-primary/10 text-primary" }
      : delta >= -Math.max(2, total * 0.05)
        ? { label: "Slightly behind", tone: "border-warning/40 bg-warning/10 text-warning" }
        : { label: "Behind", tone: "border-destructive/40 bg-destructive/10 text-destructive" }

  const solvedPct = total > 0 ? (solved / total) * 100 : 0
  const expectedPct = total > 0 ? (expectedByNow / total) * 100 : 0

  return (
    <Card>
      <CardContent className="py-5">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <CalendarRange className="size-4 text-primary" aria-hidden />
            <p className="text-sm font-medium">
              Day {dayNumber} of {planTargetDays}
            </p>
            <span
              className={cn(
                "rounded-full border px-2 py-0.5 font-mono text-[10px] uppercase tracking-wide",
                status.tone,
              )}
            >
              {status.label}
            </span>
          </div>
          <button
            onClick={() => update({ planStartDate: null })}
            className="font-mono text-[11px] text-muted-foreground hover:text-foreground"
          >
            reset plan
          </button>
        </div>

        {/* Progress with an expected-by-now marker. */}
        <div className="relative mt-4 h-2 w-full overflow-hidden rounded-full bg-muted">
          <div
            className="h-full rounded-full bg-primary transition-all"
            style={{ width: `${Math.min(100, solvedPct)}%` }}
          />
          {!done ? (
            <div
              className="absolute top-[-2px] h-3 w-0.5 bg-foreground/70"
              style={{ left: `${Math.min(100, expectedPct)}%` }}
              title={`Target by today: ${expectedByNow}`}
            />
          ) : null}
        </div>
        <div className="mt-1.5 flex justify-between font-mono text-[10px] text-muted-foreground">
          <span>
            {solved}/{total} solved
          </span>
          <span>target by today: {expectedByNow}</span>
        </div>

        <div className="mt-4 grid grid-cols-3 gap-3 text-center">
          <Stat
            label="need / day"
            value={done ? "–" : requiredPace.toFixed(1)}
            sub={`${daysRemaining}d left`}
          />
          <Stat
            label="doing / day"
            value={currentPace.toFixed(1)}
            sub="your pace"
          />
          <Stat
            label="finish"
            value={
              done
                ? "done"
                : projectedFinishDays === Infinity
                  ? "–"
                  : `day ${projectedFinishDays}`
            }
            sub={
              done
                ? "complete"
                : projectedFinishDays === Infinity
                  ? "start solving"
                  : projectedFinishDays <= planTargetDays
                    ? "on time"
                    : `${projectedFinishDays - planTargetDays}d late`
            }
          />
        </div>
      </CardContent>
    </Card>
  )
}

function Stat({ label, value, sub }: { label: string; value: string; sub: string }) {
  return (
    <div className="rounded-lg border border-border bg-elevated/40 py-2.5">
      <p className="font-mono text-[10px] uppercase tracking-wider text-muted-foreground">{label}</p>
      <p className="mt-0.5 text-xl font-semibold tracking-tight tabular-nums">{value}</p>
      <p className="text-[10px] text-muted-foreground">{sub}</p>
    </div>
  )
}
