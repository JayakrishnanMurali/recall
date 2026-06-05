"use client"

import { useMemo, useState } from "react"
import Link from "next/link"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { MasteryRing } from "@/components/patterns/mastery-ring"
import { cn } from "@/lib/utils"

export interface PatternCard {
  slug: string
  name: string
  trigger: string
  mastery: number
  solved: number
  ready: boolean
}

type Filter = "all" | "ready" | "progress" | "new"
type Sort = "mastery" | "alpha"

export function PatternsBoard({ patterns }: { patterns: PatternCard[] }) {
  const [filter, setFilter] = useState<Filter>("all")
  const [sort, setSort] = useState<Sort>("mastery")

  const readyCount = patterns.filter((p) => p.ready).length
  const startedCount = patterns.filter((p) => p.solved > 0 || p.mastery > 0).length
  const avgMastery = patterns.length
    ? Math.round(patterns.reduce((sum, p) => sum + p.mastery, 0) / patterns.length)
    : 0

  const counts: Record<Filter, number> = {
    all: patterns.length,
    ready: readyCount,
    progress: patterns.filter((p) => !p.ready && (p.solved > 0 || p.mastery > 0)).length,
    new: patterns.filter((p) => p.solved === 0 && p.mastery === 0).length,
  }

  const shown = useMemo(() => {
    const list = patterns.filter((p) => {
      if (filter === "ready") return p.ready
      if (filter === "progress") return !p.ready && (p.solved > 0 || p.mastery > 0)
      if (filter === "new") return p.solved === 0 && p.mastery === 0
      return true
    })
    return list.sort((a, b) =>
      sort === "alpha" ? a.name.localeCompare(b.name) : b.mastery - a.mastery,
    )
  }, [patterns, filter, sort])

  const filters: { key: Filter; label: string }[] = [
    { key: "all", label: "All" },
    { key: "ready", label: "Ready" },
    { key: "progress", label: "In progress" },
    { key: "new", label: "Not started" },
  ]

  return (
    <div className="space-y-6">
      {/* Summary */}
      <div className="flex flex-wrap gap-8 rounded-2xl border border-border bg-card px-5 py-4 ring-1 ring-foreground/10">
        <Stat label="Interview-ready" value={`${readyCount}`} sub={`of ${patterns.length}`} accent />
        <Stat label="In progress" value={`${counts.progress}`} />
        <Stat label="Avg mastery" value={`${avgMastery}`} />
      </div>

      {/* Controls */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          {filters.map((f) => (
            <button
              key={f.key}
              onClick={() => setFilter(f.key)}
              className={cn(
                "flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs transition-colors",
                filter === f.key
                  ? "border-primary/50 bg-primary/10 text-primary"
                  : "border-border bg-card text-muted-foreground hover:border-border-strong",
              )}
            >
              {f.label}
              <span className={cn("font-mono", filter === f.key ? "text-primary" : "text-foreground")}>
                {counts[f.key]}
              </span>
            </button>
          ))}
        </div>
        <Select value={sort} onValueChange={(v) => setSort(v as Sort)}>
          <SelectTrigger size="sm" className="w-40">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="mastery">Sort: mastery</SelectItem>
            <SelectItem value="alpha">Sort: A–Z</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* Grid */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {shown.map((pattern) => (
          <Link
            key={pattern.slug}
            href={`/patterns/${pattern.slug}`}
            className="group flex flex-col rounded-2xl border border-border bg-card p-4 ring-1 ring-foreground/10 transition-colors hover:border-border-strong"
          >
            <div className="flex items-start justify-between gap-3">
              <h3 className="min-w-0 text-base font-medium leading-tight">{pattern.name}</h3>
              <MasteryRing value={pattern.mastery} />
            </div>
            <p className="mt-2 line-clamp-2 flex-1 text-xs leading-relaxed text-muted-foreground">
              {pattern.trigger}
            </p>
            <div className="mt-3 flex items-center justify-between border-t border-border pt-3 font-mono text-[11px] text-muted-foreground">
              <span>{pattern.solved} solved</span>
              {pattern.ready ? (
                <span className="rounded-full bg-primary/15 px-2 py-0.5 font-sans text-[10px] font-medium text-primary">
                  interview-ready
                </span>
              ) : (
                <span>mastery {pattern.mastery}</span>
              )}
            </div>
          </Link>
        ))}
      </div>
    </div>
  )
}

function Stat({ label, value, sub, accent }: { label: string; value: string; sub?: string; accent?: boolean }) {
  return (
    <div>
      <p className="font-mono text-[10px] uppercase tracking-wider text-muted-foreground">{label}</p>
      <p className="mt-0.5 flex items-baseline gap-1">
        <span className={cn("text-2xl font-semibold tracking-tight", accent && "text-primary")}>{value}</span>
        {sub ? <span className="text-xs text-muted-foreground">{sub}</span> : null}
      </p>
    </div>
  )
}
