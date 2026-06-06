"use client"

import { useEffect, useMemo, useState } from "react"
import Link from "next/link"
import {
  Bug,
  CircleX,
  FileWarning,
  Gauge,
  Inbox,
  Lightbulb,
  Timer,
  type LucideIcon,
} from "lucide-react"
import { cn } from "@/lib/utils"

export interface ErrorEntry {
  id: string
  class: string
  tag: string | null
  detail: string | null
  createdAt: string
  exerciseSlug: string | null
  exerciseTitle: string | null
  competencyName: string | null
  trackName: string | null
}

interface ClassMeta {
  label: string
  icon: LucideIcon
  tone: string // text
  ring: string // active ring
  soft: string // soft bg
}

const CLASS_META: Record<string, ClassMeta> = {
  WA: { label: "Wrong Answer", icon: CircleX, tone: "text-destructive", ring: "ring-destructive/40", soft: "bg-destructive/10" },
  TLE: { label: "Time Limit", icon: Timer, tone: "text-warning", ring: "ring-warning/40", soft: "bg-warning/10" },
  RE: { label: "Runtime Error", icon: Bug, tone: "text-warning", ring: "ring-warning/40", soft: "bg-warning/10" },
  CE: { label: "Compile Error", icon: FileWarning, tone: "text-warning", ring: "ring-warning/40", soft: "bg-warning/10" },
  concept: { label: "Conceptual", icon: Lightbulb, tone: "text-info", ring: "ring-info/40", soft: "bg-info/10" },
  "complexity-miss": { label: "Complexity", icon: Gauge, tone: "text-info", ring: "ring-info/40", soft: "bg-info/10" },
}

function metaFor(cls: string): ClassMeta {
  return (
    CLASS_META[cls] ?? {
      label: cls,
      icon: Bug,
      tone: "text-muted-foreground",
      ring: "ring-border",
      soft: "bg-muted",
    }
  )
}

// `now` is null until mount, so SSR and the first client render produce
// identical (time-free) output — no hydration mismatch.
function relativeTime(iso: string, now: number | null): string {
  if (now === null) return ""
  const minutes = Math.round((now - new Date(iso).getTime()) / 60000)
  if (minutes < 1) return "just now"
  if (minutes < 60) return `${minutes}m ago`
  const hours = Math.round(minutes / 60)
  if (hours < 24) return `${hours}h ago`
  const days = Math.round(hours / 24)
  if (days === 1) return "yesterday"
  if (days < 7) return `${days}d ago`
  return new Date(iso).toLocaleDateString(undefined, { month: "short", day: "numeric" })
}

function dayBucket(iso: string, now: number | null): string {
  if (now === null) return "Recent"
  const date = new Date(iso)
  const startOf = (ms: number) => {
    const d = new Date(ms)
    return new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime()
  }
  const diffDays = Math.round((startOf(now) - startOf(date.getTime())) / 86_400_000)
  if (diffDays <= 0) return "Today"
  if (diffDays === 1) return "Yesterday"
  if (diffDays < 7) return "This week"
  return "Earlier"
}

export function ErrorsBoard({ errors }: { errors: ErrorEntry[] }) {
  const [filter, setFilter] = useState<string>("all")
  const [now, setNow] = useState<number | null>(null)
  useEffect(() => setNow(Date.now()), [])

  const counts = useMemo(() => {
    const map = new Map<string, number>()
    for (const e of errors) map.set(e.class, (map.get(e.class) ?? 0) + 1)
    return [...map.entries()].sort((a, b) => b[1] - a[1])
  }, [errors])

  const topClass = counts[0]?.[0]
  const filtered = filter === "all" ? errors : errors.filter((e) => e.class === filter)

  const groups = useMemo(() => {
    const order = ["Recent", "Today", "Yesterday", "This week", "Earlier"]
    const byDay = new Map<string, ErrorEntry[]>()
    for (const e of filtered) {
      const bucket = dayBucket(e.createdAt, now)
      if (!byDay.has(bucket)) byDay.set(bucket, [])
      byDay.get(bucket)!.push(e)
    }
    return order.filter((label) => byDay.has(label)).map((label) => ({ label, items: byDay.get(label)! }))
  }, [filtered, now])

  if (errors.length === 0) {
    return (
      <div className="flex flex-col items-center gap-3 rounded-2xl border border-border bg-card py-16 text-center ring-1 ring-foreground/10">
        <span className="flex size-12 items-center justify-center rounded-full bg-primary/10">
          <Inbox className="size-6 text-primary" aria-hidden />
        </span>
        <p className="text-base font-medium">No errors logged yet</p>
        <p className="max-w-xs text-sm text-muted-foreground">
          They accumulate as you submit, skip, and validate. A clean record is a good sign.
        </p>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {topClass ? (
        <p className="text-sm text-muted-foreground">
          Your most common miss is{" "}
          <span className={cn("font-medium", metaFor(topClass).tone)}>
            {metaFor(topClass).label.toLowerCase()}
          </span>
          , {counts[0][1]} of {errors.length} logged.
        </p>
      ) : null}

      {/* Filter chips (also the class summary) */}
      <div className="flex flex-wrap gap-2">
        <FilterChip
          active={filter === "all"}
          onClick={() => setFilter("all")}
          label="All"
          count={errors.length}
        />
        {counts.map(([cls, count]) => {
          const meta = metaFor(cls)
          return (
            <button
              key={cls}
              onClick={() => setFilter(cls)}
              className={cn(
                "flex items-center gap-1.5 rounded-full border border-border bg-card px-3 py-1.5 text-xs transition-colors hover:border-border-strong",
                filter === cls && cn("ring-2", meta.ring),
              )}
            >
              <meta.icon className={cn("size-3.5", meta.tone)} aria-hidden />
              <span className={cn(filter === cls ? "text-foreground" : "text-muted-foreground")}>
                {meta.label}
              </span>
              <span className="font-mono text-foreground">{count}</span>
            </button>
          )
        })}
      </div>

      {/* Grouped list */}
      <div className="space-y-6">
        {groups.map((group) => (
          <div key={group.label}>
            <p className="mb-2 px-1 font-mono text-[11px] uppercase tracking-wide text-muted-foreground">
              {group.label}
            </p>
            <div className="overflow-hidden rounded-2xl border border-border bg-card ring-1 ring-foreground/10">
              <div className="divide-y divide-border">
                {group.items.map((error) => {
                  const meta = metaFor(error.class)
                  return (
                    <div key={error.id} className="flex gap-4 px-4 py-4">
                      <span className={cn("mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-full", meta.soft)}>
                        <meta.icon className={cn("size-4", meta.tone)} aria-hidden />
                      </span>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2">
                          <span className={cn("font-mono text-[10px] uppercase tracking-wide", meta.tone)}>
                            {meta.label}
                          </span>
                          <span className="text-muted-foreground">·</span>
                          <span className="text-xs text-muted-foreground">{relativeTime(error.createdAt, now)}</span>
                        </div>
                        <div className="mt-0.5 flex flex-wrap items-center gap-2">
                          {error.exerciseSlug ? (
                            <Link href={`/solve/${error.exerciseSlug}`} className="text-sm font-medium hover:text-primary">
                              {error.exerciseTitle}
                            </Link>
                          ) : (
                            <span className="text-sm font-medium text-muted-foreground">
                              {error.competencyName ?? "General"}
                            </span>
                          )}
                          {error.trackName ? (
                            <span className="rounded-full border border-border px-2 py-0.5 text-[11px] text-muted-foreground">
                              {error.trackName}
                            </span>
                          ) : null}
                        </div>
                        {error.detail ? (
                          <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">{error.detail}</p>
                        ) : null}
                      </div>
                    </div>
                  )
                })}
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}

function FilterChip({
  active,
  onClick,
  label,
  count,
}: {
  active: boolean
  onClick: () => void
  label: string
  count: number
}) {
  return (
    <button
      onClick={onClick}
      className={cn(
        "flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs transition-colors",
        active
          ? "border-primary/50 bg-primary/10 text-primary"
          : "border-border bg-card text-muted-foreground hover:border-border-strong",
      )}
    >
      {label}
      <span className={cn("font-mono", active ? "text-primary" : "text-foreground")}>{count}</span>
    </button>
  )
}
