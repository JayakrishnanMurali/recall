"use client"

import { CartesianGrid, Line, LineChart, XAxis, YAxis } from "recharts"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from "@/components/ui/chart"

export interface TrendPoint {
  date: string
  overall: number
  perTrack: Record<string, number>
}

const chartConfig = {
  overall: { label: "Readiness", color: "var(--primary)" },
} satisfies ChartConfig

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
          <ChartContainer config={chartConfig} className="h-64 w-full">
            <LineChart data={points} margin={{ top: 8, right: 8, bottom: 0, left: -16 }}>
              <CartesianGrid vertical={false} strokeDasharray="3 3" />
              <XAxis dataKey="label" tickLine={false} axisLine={false} minTickGap={32} />
              <YAxis domain={[0, 100]} width={36} tickLine={false} axisLine={false} />
              <ChartTooltip content={<ChartTooltipContent />} />
              <Line
                dataKey="overall"
                type="monotone"
                stroke="var(--color-overall)"
                strokeWidth={2}
                dot={false}
                activeDot={{ r: 4 }}
              />
            </LineChart>
          </ChartContainer>
        )}
      </CardContent>
    </Card>
  )
}
