"use client"

import {
  PolarAngleAxis,
  PolarGrid,
  PolarRadiusAxis,
  Radar,
  RadarChart,
} from "recharts"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from "@/components/ui/chart"

/** The mastery tracks, in radar order, with short axis labels. */
const RADAR_TRACKS: { slug: string; label: string }[] = [
  { slug: "dsa", label: "DSA" },
  { slug: "javascript-internals", label: "JS Internals" },
  { slug: "react-internals", label: "React" },
  { slug: "browser-internals", label: "Browser" },
  { slug: "frontend-performance", label: "Perf" },
  { slug: "frontend-system-design", label: "FE Design" },
  { slug: "general-system-design", label: "Sys Design" },
  { slug: "behavioral", label: "Behavioral" },
]

const chartConfig = {
  score: { label: "Mastery", color: "var(--primary)" },
} satisfies ChartConfig

/**
 * Track radar (PRD v3 §10): mastery across the mastery tracks at a glance, so a
 * lopsided profile (strong DSA, weak design) is visible instantly.
 */
export function TrackRadar({ perTrack }: { perTrack: Record<string, number> }) {
  const data = RADAR_TRACKS.map((track) => ({
    track: track.label,
    score: Math.round(perTrack[track.slug] ?? 0),
  }))

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-sm">Track mastery</CardTitle>
      </CardHeader>
      <CardContent>
        <ChartContainer config={chartConfig} className="mx-auto aspect-square max-h-72">
          <RadarChart data={data} outerRadius="72%">
            <ChartTooltip cursor={false} content={<ChartTooltipContent />} />
            <PolarGrid />
            <PolarAngleAxis dataKey="track" />
            <PolarRadiusAxis domain={[0, 100]} tick={false} axisLine={false} />
            <Radar
              dataKey="score"
              stroke="var(--color-score)"
              fill="var(--color-score)"
              fillOpacity={0.18}
              strokeWidth={2}
              dot={{ r: 2.5, fillOpacity: 1 }}
            />
          </RadarChart>
        </ChartContainer>
      </CardContent>
    </Card>
  )
}
