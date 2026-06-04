import { PageContainer } from "@/components/page-container"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { MasteryBar } from "@/components/mastery-bar"
import { seedStats } from "@/lib/seed/dashboard"
import { cn } from "@/lib/utils"

function StatCard({
  label,
  value,
  sub,
  accent,
}: {
  label: string
  value: string
  sub?: string
  accent?: boolean
}) {
  return (
    <Card>
      <CardContent className="py-5">
        <p className="font-mono text-[11px] uppercase tracking-wider text-muted-foreground">
          {label}
        </p>
        <p className={cn("mt-1 text-3xl font-semibold tracking-tight", accent && "text-primary")}>
          {value}
        </p>
        {sub ? <p className="mt-1 text-xs text-muted-foreground">{sub}</p> : null}
      </CardContent>
    </Card>
  )
}

/** Deterministic intensity so SSR and client render identically (no hydration drift). */
function heatIntensity(index: number): number {
  return (index * 7 + 3) % 5
}

export default function StatsPage() {
  const maxError = Math.max(...seedStats.errorCounts.map((error) => error.count))
  const topPatterns = [...seedStats.patternMastery]
    .sort((a, b) => b.mastery - a.mastery)
    .slice(0, 8)

  return (
    <PageContainer
      title="Stats"
      description="Your honest readiness — with unaided % so it can't be inflated by peeking."
    >
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Readiness" value={`${seedStats.readiness}`} sub="/ 100" accent />
        <StatCard label="Streak" value={`🔥 ${seedStats.streak}`} sub="days" />
        <StatCard label="Unaided %" value={`${seedStats.unaidedPercent}%`} sub="of solves cold" />
        <StatCard
          label="Solved"
          value={`${seedStats.solved}`}
          sub={`/ ${seedStats.total}`}
        />
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="text-sm">Pattern mastery</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {topPatterns.map((entry) => (
              <div key={entry.pattern} className="flex items-center gap-3">
                <span className="w-40 truncate text-xs text-muted-foreground">
                  {entry.pattern}
                </span>
                <MasteryBar mastery={entry.mastery} className="flex-1" />
                <span className="w-8 text-right font-mono text-[11px] text-muted-foreground">
                  {entry.mastery}
                </span>
              </div>
            ))}
            <p className="pt-1 font-mono text-[10px] text-muted-foreground">
              radar chart (recharts) lands with the dashboard phase
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-sm">Error classes</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2.5">
            {seedStats.errorCounts.map((error) => (
              <div key={error.class} className="flex items-center gap-3">
                <span className="w-28 truncate font-mono text-[11px] text-muted-foreground">
                  {error.class}
                </span>
                <div className="h-2 flex-1 overflow-hidden rounded-full bg-border">
                  <div
                    className="h-full rounded-full bg-primary/70"
                    style={{ width: `${(error.count / maxError) * 100}%` }}
                  />
                </div>
                <span className="w-6 text-right font-mono text-[11px] text-muted-foreground">
                  {error.count}
                </span>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>

      <Card className="mt-4">
        <CardHeader>
          <CardTitle className="text-sm">90-day activity</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex flex-wrap gap-1">
            {Array.from({ length: 126 }, (_, index) => {
              const intensity = heatIntensity(index)
              return (
                <span
                  key={index}
                  className="size-3 rounded-[3px]"
                  style={{
                    backgroundColor:
                      intensity === 0 ? "var(--border)" : "var(--primary)",
                    opacity: intensity === 0 ? 1 : 0.25 + intensity * 0.18,
                  }}
                />
              )
            })}
          </div>
        </CardContent>
      </Card>
    </PageContainer>
  )
}
