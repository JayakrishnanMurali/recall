"use client"

import Link from "next/link"
import { useMemo } from "react"
import { PageContainer } from "@/components/page-container"
import { MasteryRing } from "@/components/patterns/mastery-ring"
import { useTracks, type TrackSummary } from "@/lib/hooks/use-tracks"
import { useReadiness } from "@/lib/hooks/use-readiness"
import { cn } from "@/lib/utils"

type Band = "ready" | "close" | "weak"

function bandFor(score: number): Band {
  if (score >= 80) return "ready"
  if (score >= 50) return "close"
  return "weak"
}

const bandMeta: Record<Band, { label: string; className: string }> = {
  ready: { label: "ready", className: "bg-primary/15 text-primary" },
  close: { label: "close", className: "bg-warning/15 text-warning" },
  weak: { label: "needs work", className: "bg-destructive/15 text-destructive" },
}

export default function TracksPage() {
  const { data: tracksData, isLoading } = useTracks()
  const { data: readiness } = useReadiness()

  const tracks = useMemo(() => tracksData?.tracks ?? [], [tracksData])
  const perTrack = useMemo(() => readiness?.perTrack ?? {}, [readiness])

  const { readyCount, avgReadiness, weakest } = useMemo(() => {
    const masteryTracks = tracks.filter((t) => t.kind === "mastery")
    const scored = masteryTracks.map((t) => ({
      track: t,
      score: Math.round(perTrack[t.slug] ?? 0),
    }))
    const ready = scored.filter((s) => s.score >= 80).length
    const avg = scored.length
      ? Math.round(scored.reduce((sum, s) => sum + s.score, 0) / scored.length)
      : 0
    const weak = scored.length
      ? [...scored].sort((a, b) => a.score - b.score)[0]
      : null
    return { readyCount: ready, avgReadiness: avg, weakest: weak }
  }, [tracks, perTrack])

  return (
    <PageContainer
      title="Tracks"
      description="The eleven competencies of a senior loop. Each track proves a distinct interview signal — open one to see its modules, lessons, and evidence."
    >
      <div className="space-y-6">
        {/* Summary strip */}
        <div className="flex flex-wrap gap-8 rounded-2xl border border-border bg-card px-5 py-4 ring-1 ring-foreground/10">
          <Stat
            label="Tracks ready"
            value={`${readyCount}`}
            sub={`of ${tracks.filter((t) => t.kind === "mastery").length}`}
            accent
          />
          <Stat label="Avg readiness" value={`${avgReadiness}`} />
          <Stat
            label="Weakest track"
            value={weakest ? weakest.track.name : "—"}
            sub={weakest ? `${weakest.score}` : undefined}
            muted
          />
        </div>

        {/* Track grid */}
        {isLoading ? (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 6 }).map((_, index) => (
              <div
                key={index}
                className="h-40 animate-pulse rounded-2xl border border-border bg-card ring-1 ring-foreground/10"
              />
            ))}
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {tracks.map((track) => (
              <TrackCard
                key={track.slug}
                track={track}
                score={Math.round(perTrack[track.slug] ?? 0)}
              />
            ))}
          </div>
        )}
      </div>
    </PageContainer>
  )
}

function TrackCard({ track, score }: { track: TrackSummary; score: number }) {
  const band = bandMeta[bandFor(score)]
  const isSignal = track.kind === "signal"
  return (
    <Link
      href={`/tracks/${track.slug}`}
      className="group flex flex-col rounded-2xl border border-border bg-card p-4 ring-1 ring-foreground/10 transition-colors hover:border-border-strong"
    >
      <div className="flex items-start justify-between gap-3">
        <h3 className="min-w-0 text-base font-medium leading-tight">{track.name}</h3>
        <MasteryRing value={score} />
      </div>
      <p className="mt-2 line-clamp-3 flex-1 text-xs leading-relaxed text-muted-foreground">
        {track.blurb}
      </p>
      <div className="mt-3 flex items-center justify-between border-t border-border pt-3 font-mono text-[11px] text-muted-foreground">
        <span>
          {track.competencyCount} {track.competencyCount === 1 ? "competency" : "competencies"}
        </span>
        <span
          className={cn(
            "rounded-full px-2 py-0.5 font-sans text-[10px] font-medium",
            band.className,
          )}
        >
          {isSignal ? "signal" : band.label}
        </span>
      </div>
    </Link>
  )
}

function Stat({
  label,
  value,
  sub,
  accent,
  muted,
}: {
  label: string
  value: string
  sub?: string
  accent?: boolean
  muted?: boolean
}) {
  return (
    <div className="min-w-0">
      <p className="font-mono text-[10px] uppercase tracking-wider text-muted-foreground">
        {label}
      </p>
      <p className="mt-0.5 flex items-baseline gap-1">
        <span
          className={cn(
            "truncate text-2xl font-semibold tracking-tight",
            accent && "text-primary",
            muted && "text-lg",
          )}
        >
          {value}
        </span>
        {sub ? <span className="text-xs text-muted-foreground">{sub}</span> : null}
      </p>
    </div>
  )
}
