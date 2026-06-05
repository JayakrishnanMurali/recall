"use client"

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { CURRICULUM, weekFromElapsedDays } from "@/lib/plan/curriculum"
import { useSettingsStore } from "@/lib/stores/settings-store"
import { cn } from "@/lib/utils"

const DAY_MS = 86_400_000

interface PatternStat {
  pattern: string
  slug: string
  mastery: number
  solved: number
}

function masteryTone(mastery: number, solved: number): string {
  if (solved === 0) return "border-border text-muted-foreground"
  if (mastery >= 80) return "border-primary/50 bg-primary/10 text-primary"
  if (mastery >= 40) return "border-warning/40 bg-warning/10 text-warning"
  return "border-border bg-muted text-muted-foreground"
}

/**
 * The sequenced 90-day pattern plan: which patterns to work each week, with your
 * live mastery on each. The current week (from your plan start date) is pinned.
 */
export function CurriculumPlan({ patterns }: { patterns: PatternStat[] }) {
  const planStartDate = useSettingsStore((state) => state.planStartDate)
  const bySlug = new Map(patterns.map((p) => [p.slug, p]))

  let currentWeek = 1
  if (planStartDate) {
    const start = new Date(`${planStartDate}T00:00:00`).getTime()
    const today = new Date(`${new Date().toISOString().slice(0, 10)}T00:00:00`).getTime()
    const elapsed = Math.max(0, Math.floor((today - start) / DAY_MS))
    currentWeek = weekFromElapsedDays(elapsed)
  }

  return (
    <Card className="mt-4">
      <CardHeader>
        <CardTitle className="text-sm">90-day curriculum</CardTitle>
      </CardHeader>
      <CardContent className="space-y-1.5">
        {CURRICULUM.map((week) => {
          const isCurrent = week.week === currentWeek
          return (
            <div
              key={week.week}
              className={cn(
                "flex flex-wrap items-center gap-x-3 gap-y-1.5 rounded-lg border px-3 py-2",
                isCurrent ? "border-primary/40 bg-primary/[0.06]" : "border-transparent",
              )}
            >
              <div className="flex w-40 shrink-0 items-center gap-2">
                <span className="font-mono text-[11px] text-muted-foreground">W{week.week}</span>
                <span className={cn("text-sm", isCurrent ? "font-medium text-foreground" : "text-muted-foreground")}>
                  {week.title}
                </span>
                {isCurrent ? (
                  <span className="rounded-full bg-primary/15 px-1.5 text-[9px] font-medium uppercase tracking-wide text-primary">
                    now
                  </span>
                ) : null}
              </div>
              <div className="flex flex-1 flex-wrap gap-1.5">
                {week.patternSlugs.map((slug) => {
                  const stat = bySlug.get(slug)
                  return (
                    <span
                      key={slug}
                      className={cn(
                        "rounded-full border px-2 py-0.5 font-mono text-[10px]",
                        masteryTone(stat?.mastery ?? 0, stat?.solved ?? 0),
                      )}
                    >
                      {stat?.pattern ?? slug}
                      {stat ? ` ${stat.mastery}` : ""}
                    </span>
                  )
                })}
              </div>
            </div>
          )
        })}
      </CardContent>
    </Card>
  )
}
