"use client"

import {
  PolarAngleAxis,
  PolarGrid,
  PolarRadiusAxis,
  Radar,
  RadarChart,
  ResponsiveContainer,
} from "recharts"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"

const EMERALD = "#34d399"

/** The 7 mastery tracks, in radar order, with short axis labels. */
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
        <div className="h-72">
          <ResponsiveContainer width="100%" height="100%">
            <RadarChart data={data} outerRadius="72%">
              <PolarGrid stroke="var(--border)" />
              <PolarAngleAxis
                dataKey="track"
                tick={{ fill: "var(--muted-foreground)", fontSize: 11 }}
              />
              <PolarRadiusAxis
                domain={[0, 100]}
                tick={false}
                axisLine={false}
              />
              <Radar
                dataKey="score"
                stroke={EMERALD}
                fill={EMERALD}
                fillOpacity={0.18}
                strokeWidth={2}
                dot={{ r: 2.5, fill: EMERALD }}
              />
            </RadarChart>
          </ResponsiveContainer>
        </div>
      </CardContent>
    </Card>
  )
}
