"use client"

import { useQuery } from "@tanstack/react-query"
import {
  Bar,
  BarChart,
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
} from "recharts"
import { PageContainer } from "@/components/page-container"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { apiFetch } from "@/lib/api"
import { palette } from "@/lib/theme/tokens"
import { useSettingsStore } from "@/lib/stores/settings-store"
import { cn } from "@/lib/utils"

interface Stats {
  readiness: number
  streak: number
  unaidedPercent: number
  solved: number
  total: number
  patternMastery: { pattern: string; mastery: number; solved: number; ready: boolean }[]
  errorCounts: { class: string; count: number }[]
  heatmap: { date: string; count: number }[]
  forecast: { day: string; due: number }[]
  mockAvg: number | null
  mockCount: number
  recentMocks: { score: number; solved: number; total: number; createdAt: string }[]
}

const tooltipStyle = {
  background: palette.card,
  border: `1px solid ${palette.border}`,
  borderRadius: 8,
  fontSize: 12,
}

function StatCard({ label, value, sub, accent }: { label: string; value: string; sub?: string; accent?: boolean }) {
  return (
    <Card>
      <CardContent className="py-5">
        <p className="font-mono text-[11px] uppercase tracking-wider text-muted-foreground">{label}</p>
        <p className={cn("mt-1 text-3xl font-semibold tracking-tight", accent && "text-primary")}>{value}</p>
        {sub ? <p className="mt-1 text-xs text-muted-foreground">{sub}</p> : null}
      </CardContent>
    </Card>
  )
}

export default function StatsPage() {
  const sheet = useSettingsStore((state) => state.activeSheetSlug)
  const { data } = useQuery({
    queryKey: ["stats", sheet],
    queryFn: () => apiFetch<Stats>(`/api/stats?sheet=${sheet}`),
  })

  const radarData = [...(data?.patternMastery ?? [])]
    .sort((a, b) => b.mastery - a.mastery)
    .slice(0, 8)
  const maxError = Math.max(1, ...(data?.errorCounts ?? []).map((e) => e.count))

  return (
    <PageContainer
      title="Stats"
      description="Your honest readiness, with unaided % so it can't be inflated by peeking."
    >
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Readiness" value={`${data?.readiness ?? 0}`} sub="/ 100" accent />
        <StatCard label="Streak" value={`🔥 ${data?.streak ?? 0}`} sub="days" />
        <StatCard label="Unaided %" value={`${data?.unaidedPercent ?? 100}%`} sub="of solves cold" />
        <StatCard label="Solved" value={`${data?.solved ?? 0}`} sub={`/ ${data?.total ?? 0}`} />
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
            <CardTitle className="text-sm">Retention forecast · reviews due (14d)</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={data?.forecast ?? []}>
                  <CartesianGrid stroke={palette.border} vertical={false} />
                  <XAxis dataKey="day" tick={{ fill: palette.foregroundMuted, fontSize: 10 }} />
                  <YAxis allowDecimals={false} tick={{ fill: palette.foregroundMuted, fontSize: 10 }} width={24} />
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
          <CardTitle className="text-sm">Error classes</CardTitle>
        </CardHeader>
        <CardContent>
          {(data?.errorCounts ?? []).length === 0 ? (
            <p className="text-sm text-muted-foreground">No errors logged yet.</p>
          ) : (
            <div className="h-48">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={data?.errorCounts ?? []}>
                  <CartesianGrid stroke={palette.border} vertical={false} />
                  <XAxis dataKey="class" tick={{ fill: palette.foregroundMuted, fontSize: 10 }} />
                  <YAxis allowDecimals={false} domain={[0, maxError]} tick={{ fill: palette.foregroundMuted, fontSize: 10 }} width={24} />
                  <Bar dataKey="count" fill={palette.accent} radius={[4, 4, 0, 0]} />
                  <Tooltip contentStyle={tooltipStyle} cursor={{ fill: palette.border }} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </CardContent>
      </Card>

      <Card className="mt-4">
        <CardHeader>
          <CardTitle className="text-sm">Mock interviews</CardTitle>
        </CardHeader>
        <CardContent>
          {(data?.recentMocks ?? []).length === 0 ? (
            <p className="text-sm text-muted-foreground">
              No mocks yet. Run one to pressure-test under a timer; your average feeds readiness.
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
                    <div key={index} className="flex flex-1 flex-col items-center gap-1">
                      <div className="flex h-20 w-full items-end">
                        <div
                          className="w-full rounded-t bg-primary/70"
                          style={{ height: `${Math.max(4, mock.score)}%` }}
                          title={`${mock.score} · ${mock.solved}/${mock.total}`}
                        />
                      </div>
                      <span className="font-mono text-[10px] text-muted-foreground">{mock.score}</span>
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
                  backgroundColor: cell.count === 0 ? palette.border : palette.accent,
                  opacity: cell.count === 0 ? 1 : Math.min(1, 0.35 + cell.count * 0.2),
                }}
              />
            ))}
          </div>
        </CardContent>
      </Card>
    </PageContainer>
  )
}
