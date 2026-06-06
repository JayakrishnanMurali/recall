"use client"

import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"

const EMERALD = "#34d399"

export interface TrendPoint {
  date: string
  overall: number
  perTrack: Record<string, number>
}

/** Tooltip themed to the card surface (recharts defaults are white). */
function TrendTooltip({
  active,
  payload,
  label,
}: {
  active?: boolean
  payload?: { value?: number }[]
  label?: string
}) {
  if (!active || !payload?.length) return null
  return (
    <div className="rounded-lg border border-border bg-card px-3 py-2 text-xs shadow-md ring-1 ring-foreground/10">
      <p className="text-muted-foreground">{label}</p>
      <p className="mt-0.5 font-mono font-medium text-foreground">
        {payload[0]?.value ?? 0} readiness
      </p>
    </div>
  )
}

/**
 * Readiness trend (PRD v3 §10): overall readiness over the last 90 days from the
 * snapshot history, answering "am I improving?".
 */
export function ReadinessTrend({ trend }: { trend: TrendPoint[] }) {
  // Keep the trailing 90 days.
  const points = trend.slice(-90).map((point) => ({
    date: point.date,
    label: new Date(point.date).toLocaleDateString(undefined, {
      month: "short",
      day: "numeric",
    }),
    overall: point.overall,
  }))

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-sm">Readiness trend (90d)</CardTitle>
      </CardHeader>
      <CardContent>
        {points.length < 2 ? (
          <div className="flex h-64 items-center justify-center text-center text-sm text-muted-foreground">
            Not enough history yet — the trend fills in as daily snapshots accrue.
          </div>
        ) : (
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={points} margin={{ top: 8, right: 8, bottom: 0, left: -16 }}>
                <CartesianGrid stroke="var(--border)" strokeDasharray="3 3" vertical={false} />
                <XAxis
                  dataKey="label"
                  tick={{ fill: "var(--muted-foreground)", fontSize: 11 }}
                  tickLine={false}
                  axisLine={{ stroke: "var(--border)" }}
                  minTickGap={32}
                />
                <YAxis
                  domain={[0, 100]}
                  tick={{ fill: "var(--muted-foreground)", fontSize: 11 }}
                  tickLine={false}
                  axisLine={false}
                  width={36}
                />
                <Tooltip content={<TrendTooltip />} />
                <Line
                  type="monotone"
                  dataKey="overall"
                  stroke={EMERALD}
                  strokeWidth={2}
                  dot={false}
                  activeDot={{ r: 4, fill: EMERALD }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        )}
      </CardContent>
    </Card>
  )
}
