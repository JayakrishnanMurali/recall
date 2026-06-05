"use client";

import { useQuery } from "@tanstack/react-query";
import {
  CartesianGrid,
  Line,
  LineChart,
  PolarAngleAxis,
  PolarGrid,
  Radar,
  RadarChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Flame, type LucideIcon } from "lucide-react";
import { PageContainer } from "@/components/page-container";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { PlanPacing } from "@/components/stats/plan-pacing";
import { CurriculumPlan } from "@/components/stats/curriculum-plan";
import { ErrorsBoard, type ErrorEntry } from "@/components/errors/errors-board";
import { apiFetch } from "@/lib/api";
import { palette } from "@/lib/theme/tokens";
import { useSettingsStore } from "@/lib/stores/settings-store";
import { cn } from "@/lib/utils";

interface Stats {
  readiness: number;
  streak: number;
  unaidedPercent: number;
  solved: number;
  total: number;
  patternMastery: {
    pattern: string;
    slug: string;
    mastery: number;
    solved: number;
    ready: boolean;
  }[];
  errorCounts: { class: string; count: number }[];
  heatmap: { date: string; count: number }[];
  forecast: { day: string; due: number }[];
  solveTimes: Record<string, { avgSec: number; count: number }>;
  mockAvg: number | null;
  mockCount: number;
  recentMocks: {
    score: number;
    solved: number;
    total: number;
    createdAt: string;
  }[];
}

const TIME_TARGETS: Record<string, number> = {
  Easy: 900,
  Medium: 1500,
  Hard: 2700,
};

function formatMinutes(seconds: number): string {
  if (seconds <= 0) return "—";
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return s >= 30 ? `${m + 1}m` : `${m}m`;
}

function SolveTimeCard({ solveTimes }: { solveTimes: Stats["solveTimes"] }) {
  const order = ["Easy", "Medium", "Hard"] as const;
  const any = order.some((d) => (solveTimes?.[d]?.count ?? 0) > 0);
  return (
    <Card className="mt-4">
      <CardHeader>
        <CardTitle className="text-sm">
          Solve time · accepted, vs interview pace
        </CardTitle>
      </CardHeader>
      <CardContent>
        {!any ? (
          <p className="text-sm text-muted-foreground">
            No timed solves yet. Your average time per difficulty shows up here
            as you submit.
          </p>
        ) : (
          <div className="grid grid-cols-3 gap-3">
            {order.map((difficulty) => {
              const bucket = solveTimes?.[difficulty] ?? {
                avgSec: 0,
                count: 0,
              };
              const target = TIME_TARGETS[difficulty];
              const over = bucket.count > 0 && bucket.avgSec > target;
              return (
                <div
                  key={difficulty}
                  className="rounded-lg border border-border bg-elevated/40 py-3 text-center"
                >
                  <p className="font-mono text-[10px] uppercase tracking-wider text-muted-foreground">
                    {difficulty}
                  </p>
                  <p
                    className={cn(
                      "mt-0.5 text-2xl font-semibold tabular-nums",
                      bucket.count === 0
                        ? "text-muted-foreground"
                        : over
                          ? "text-warning"
                          : "text-primary",
                    )}
                  >
                    {formatMinutes(bucket.avgSec)}
                  </p>
                  <p className="text-[10px] text-muted-foreground">
                    {bucket.count > 0
                      ? `${bucket.count} solve${bucket.count === 1 ? "" : "s"} · target ${formatMinutes(target)}`
                      : `target ${formatMinutes(target)}`}
                  </p>
                </div>
              );
            })}
          </div>
        )}
      </CardContent>
    </Card>
  );
}

const tooltipStyle = {
  background: palette.card,
  border: `1px solid ${palette.border}`,
  borderRadius: 8,
  fontSize: 12,
};

function StatCard({
  label,
  value,
  sub,
  accent,
  icon: Icon,
}: {
  label: string;
  value: string;
  sub?: string;
  accent?: boolean;
  icon?: LucideIcon;
}) {
  return (
    <Card>
      <CardContent className="py-5">
        <p className="font-mono text-[11px] uppercase tracking-wider text-muted-foreground">
          {label}
        </p>
        <p
          className={cn(
            "mt-1 flex items-center gap-1.5 text-3xl font-semibold tracking-tight",
            accent && "text-primary",
          )}
        >
          {Icon ? <Icon className="size-6 text-primary" aria-hidden /> : null}
          {value}
        </p>
        {sub ? (
          <p className="mt-1 text-xs text-muted-foreground">{sub}</p>
        ) : null}
      </CardContent>
    </Card>
  );
}

export default function StatsPage() {
  const sheet = useSettingsStore((state) => state.activeSheetSlug);
  const { data } = useQuery({
    queryKey: ["stats", sheet],
    queryFn: () => apiFetch<Stats>(`/api/stats?sheet=${sheet}`),
  });
  const { data: errorsData } = useQuery({
    queryKey: ["errors"],
    queryFn: () => apiFetch<{ errors: ErrorEntry[] }>("/api/errors"),
  });

  const radarData = [...(data?.patternMastery ?? [])]
    .sort((a, b) => b.mastery - a.mastery)
    .slice(0, 8);
  const errorTotal = errorsData?.errors.length ?? 0;

  return (
    <PageContainer
      title="Stats"
      description="Your honest readiness, with unaided % so it can't be inflated by peeking."
    >
      <Tabs defaultValue="overview">
        <TabsList className="mb-5">
          <TabsTrigger value="overview">Overview</TabsTrigger>
          <TabsTrigger value="errors">
            Errors{errorTotal ? ` · ${errorTotal}` : ""}
          </TabsTrigger>
        </TabsList>
        <TabsContent value="overview" className="mt-0">
          <div className="mb-4">
            <PlanPacing solved={data?.solved ?? 0} total={data?.total ?? 0} />
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <StatCard
              label="Readiness"
              value={`${data?.readiness ?? 0}`}
              sub="/ 100"
              accent
            />
            <StatCard
              label="Streak"
              value={`${data?.streak ?? 0}`}
              sub="days"
              icon={Flame}
            />
            <StatCard
              label="Unaided %"
              value={`${data?.unaidedPercent ?? 100}%`}
              sub="of solves cold"
            />
            <StatCard
              label="Solved"
              value={`${data?.solved ?? 0}`}
              sub={`/ ${data?.total ?? 0}`}
            />
          </div>

          <div className="mt-4 grid gap-4 lg:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle className="text-sm">Pattern mastery</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="h-64">
                  <ResponsiveContainer width="100%" height="100%">
                    <RadarChart data={radarData} outerRadius="70%">
                      <PolarGrid stroke={palette.border} />
                      <PolarAngleAxis
                        dataKey="pattern"
                        tick={{ fill: palette.foregroundMuted, fontSize: 10 }}
                      />
                      <Radar
                        dataKey="mastery"
                        stroke={palette.accent}
                        fill={palette.accent}
                        fillOpacity={0.3}
                      />
                      <Tooltip contentStyle={tooltipStyle} />
                    </RadarChart>
                  </ResponsiveContainer>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="text-sm">
                  Retention forecast · reviews due (14d)
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="h-64">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={data?.forecast ?? []}>
                      <CartesianGrid stroke={palette.border} vertical={false} />
                      <XAxis
                        dataKey="day"
                        tick={{ fill: palette.foregroundMuted, fontSize: 10 }}
                      />
                      <YAxis
                        allowDecimals={false}
                        tick={{ fill: palette.foregroundMuted, fontSize: 10 }}
                        width={24}
                      />
                      <Line
                        type="monotone"
                        dataKey="due"
                        stroke={palette.accentBright}
                        strokeWidth={2}
                        dot={{ r: 2, fill: palette.accentBright }}
                      />
                      <Tooltip contentStyle={tooltipStyle} />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              </CardContent>
            </Card>
          </div>

          <Card className="mt-4">
            <CardHeader>
              <CardTitle className="text-sm">Mock interviews</CardTitle>
            </CardHeader>
            <CardContent>
              {(data?.recentMocks ?? []).length === 0 ? (
                <p className="text-sm text-muted-foreground">
                  No mocks yet. Run one to pressure-test under a timer; your
                  average feeds readiness.
                </p>
              ) : (
                <div className="flex items-center gap-6">
                  <div>
                    <p className="text-3xl font-semibold tracking-tight text-primary">
                      {data?.mockAvg}
                    </p>
                    <p className="font-mono text-[11px] text-muted-foreground">
                      avg over {data?.mockCount}
                    </p>
                  </div>
                  <div className="flex flex-1 items-end gap-2">
                    {(data?.recentMocks ?? [])
                      .slice()
                      .reverse()
                      .map((mock, index) => (
                        <div
                          key={index}
                          className="flex flex-1 flex-col items-center gap-1"
                        >
                          <div className="flex h-20 w-full items-end">
                            <div
                              className="w-full rounded-t bg-primary/70"
                              style={{ height: `${Math.max(4, mock.score)}%` }}
                              title={`${mock.score} · ${mock.solved}/${mock.total}`}
                            />
                          </div>
                          <span className="font-mono text-[10px] text-muted-foreground">
                            {mock.score}
                          </span>
                        </div>
                      ))}
                  </div>
                </div>
              )}
            </CardContent>
          </Card>

          <Card className="mt-4">
            <CardHeader>
              <CardTitle className="text-sm">90-day activity</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex flex-wrap gap-1">
                {(data?.heatmap ?? []).map((cell) => (
                  <span
                    key={cell.date}
                    title={`${cell.date}: ${cell.count}`}
                    className="size-3 rounded-[3px]"
                    style={{
                      backgroundColor:
                        cell.count === 0 ? palette.border : palette.accent,
                      opacity:
                        cell.count === 0
                          ? 1
                          : Math.min(1, 0.35 + cell.count * 0.2),
                    }}
                  />
                ))}
              </div>
            </CardContent>
          </Card>

          <SolveTimeCard solveTimes={data?.solveTimes ?? {}} />

          {/* <CurriculumPlan patterns={data?.patternMastery ?? []} /> */}
        </TabsContent>

        <TabsContent value="errors" className="mt-0">
          <ErrorsBoard errors={errorsData?.errors ?? []} />
        </TabsContent>
      </Tabs>
    </PageContainer>
  );
}
