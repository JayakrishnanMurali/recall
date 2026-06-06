"use client";

import Link from "next/link";
import {
  TrendingUp,
  CalendarClock,
  Hand,
  Trophy,
  AlertTriangle,
  Timer,
  Gauge,
} from "lucide-react";
import { PageContainer } from "@/components/page-container";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { CompanyReadinessList } from "@/components/readiness/company-readiness-list";
import { ReachabilityPanel } from "@/components/readiness/reachability-panel";
import { TrackRadar } from "@/components/readiness/track-radar";
import { ReadinessTrend } from "@/components/readiness/readiness-trend";
import { useReadiness } from "@/lib/hooks/use-readiness";
import { cn } from "@/lib/utils";

/** competency slug → readable label. */
function humanize(slug: string): string {
  return slug
    .split("-")
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
}

/** Tints a Progress bar's indicator by mastery tier (strong / partial / weak). */
function masteryBarColor(mastery: number): string {
  if (mastery >= 80) return "[&_[data-slot=progress-indicator]]:bg-primary";
  if (mastery >= 40) return "[&_[data-slot=progress-indicator]]:bg-warning";
  return "[&_[data-slot=progress-indicator]]:bg-destructive";
}

function StatTile({
  icon: Icon,
  label,
  value,
  sub,
}: {
  icon: React.ElementType;
  label: string;
  value: string;
  sub?: string;
}) {
  return (
    <Card>
      <CardContent className="flex items-center gap-3 py-4">
        <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-primary/10">
          <Icon className="size-4 text-primary" aria-hidden />
        </span>
        <div className="min-w-0">
          <p className="font-mono text-[10px] uppercase tracking-wider text-muted-foreground">
            {label}
          </p>
          <p className="text-xl font-semibold tracking-tight tabular-nums">
            {value}
          </p>
          {sub ? (
            <p className="truncate text-[11px] text-muted-foreground">{sub}</p>
          ) : null}
        </div>
      </CardContent>
    </Card>
  );
}

export default function ReadinessPage() {
  const { data, isLoading } = useReadiness();

  const overall = data?.overall ?? 0;
  const daysToGoal = data?.daysToGoal ?? null;
  const unaidedPercent = data?.unaidedPercent ?? 0;
  const mocksPassed = data?.mocksPassed ?? 0;
  const mocksTotal = data?.mocksTotal ?? 0;
  const perTrack = data?.perTrack ?? {};
  const trend = data?.trend ?? [];
  const calibration = data?.calibration ?? null;

  const companies = (data?.perCompany ?? []).map((company) => ({
    slug: company.companySlug,
    name: humanize(company.companySlug),
    score: company.score,
    band: company.band,
    blocker: company.blocker,
  }));

  // Weakest competencies by mastery (ascending), only those with evidence so far.
  const weakest = [...(data?.competencies ?? [])]
    .sort((a, b) => a.mastery - b.mastery)
    .slice(0, 6);

  return (
    <PageContainer
      title="Readiness"
      description="The honest readout: how close you are to passing each target's loop, not how many problems you've solved."
    >
      {/* (a) Stat strip */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatTile
          icon={TrendingUp}
          label="Overall"
          value={isLoading ? "–" : String(overall)}
          sub="readiness / 100"
        />
        <StatTile
          icon={CalendarClock}
          label="Days to goal"
          value={daysToGoal === null ? "–" : String(daysToGoal)}
          sub={daysToGoal === null ? "set a goal date" : "until target date"}
        />
        <StatTile
          icon={Hand}
          label="Unaided"
          value={isLoading ? "–" : `${unaidedPercent}%`}
          sub="solved without hints"
        />
        <StatTile
          icon={Trophy}
          label="Mocks passed"
          value={`${mocksPassed}/${mocksTotal}`}
          sub="loop simulations"
        />
      </div>

      {/* Calibration — does your self-assessment match the judge? (PRD §07) */}
      {calibration && calibration.sampleSize > 0 ? (
        <div
          className={cn(
            "mt-3 flex flex-wrap items-center gap-x-2 gap-y-1 rounded-lg border px-3 py-2 text-xs",
            calibration.overconfidenceRate >= 30
              ? "border-warning/40 bg-warning/5 text-warning"
              : "border-border bg-elevated/50 text-muted-foreground",
          )}
        >
          <Gauge className="size-3.5 shrink-0" aria-hidden />
          <span className="font-medium text-foreground">Calibration</span>
          <span>
            You predicted a pass but missed{" "}
            <span className="font-mono tabular-nums">{calibration.overconfidenceRate}%</span> of the
            time
            {calibration.underconfidenceRate > 0 ? (
              <>
                {" "}
                · under-rated yourself{" "}
                <span className="font-mono tabular-nums">{calibration.underconfidenceRate}%</span>
              </>
            ) : null}
            <span className="text-muted-foreground/70">
              {" "}
              · {calibration.sampleSize} prediction{calibration.sampleSize === 1 ? "" : "s"}
            </span>
          </span>
          {calibration.overconfidenceRate >= 30 ? (
            <span className="w-full text-[11px] text-warning/90">
              Overconfidence is the blind spot that sinks solo prep — trust the judge over your gut
              here.
            </span>
          ) : null}
        </div>
      ) : null}

      {/* (b) Company readiness — the centerpiece */}
      <section className="mt-8">
        <h2 className="mb-3 text-sm font-medium text-foreground">
          Company readiness
        </h2>
        <CompanyReadinessList companies={companies} />
      </section>

      {/* Reachability by goal date (folded in from the retired Plan page) */}
      <ReachabilityPanel />

      {/* (c) + (d) Radar + trend */}
      <div className="mt-6 grid gap-4 lg:grid-cols-2">
        <TrackRadar perTrack={perTrack} />
        <ReadinessTrend trend={trend} />
      </div>

      {/* (e) Weakest competencies */}
      <section className="mt-6">
        <Card>
          <CardHeader>
            <CardTitle className="text-sm">Weakest competencies</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            {weakest.length === 0 ? (
              <p className="py-4 text-center text-sm text-muted-foreground">
                No competency evidence yet.
              </p>
            ) : (
              weakest.map((competency) => (
                <div
                  key={competency.competencySlug}
                  className="flex items-center gap-3"
                >
                  <span className="w-44 shrink-0 truncate text-sm">
                    {humanize(competency.competencySlug)}
                  </span>
                  <Progress
                    value={Math.max(2, competency.mastery)}
                    className={cn(
                      "h-2 flex-1",
                      masteryBarColor(competency.mastery),
                    )}
                  />
                  <span className="w-16 text-right font-mono text-xs text-muted-foreground tabular-nums">
                    {competency.mastery} · {competency.evidenceCount}ev
                  </span>
                </div>
              ))
            )}
          </CardContent>
        </Card>
      </section>

      {/* (f) Blocking footer — "problems solved" lives here, demoted */}
      <footer className="mt-6 flex flex-col gap-2 rounded-xl border border-border bg-elevated/40 px-4 py-3 text-sm sm:flex-row sm:items-center sm:justify-between">
        <span className="flex items-center gap-2 text-muted-foreground">
          <Timer className="size-4 text-primary" aria-hidden />
          Next mock:{" "}
          <Link
            href="/mocks"
            className="text-primary underline-offset-4 hover:underline"
          >
            schedule one
          </Link>
        </span>
      </footer>
    </PageContainer>
  );
}
