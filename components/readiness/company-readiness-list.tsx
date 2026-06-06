"use client"

import Link from "next/link"
import { Badge } from "@/components/ui/badge"
import { Progress } from "@/components/ui/progress"
import type { CompanyBand } from "@/lib/types"
import { cn } from "@/lib/utils"

export interface CompanyReadinessRow {
  slug: string
  name: string
  score: number
  band: CompanyBand
  blocker: string | null
}

const BAND_META: Record<CompanyBand, { label: string; badge: string; bar: string }> = {
  ready: {
    label: "ready",
    badge: "border-primary/40 bg-primary/10 text-primary",
    bar: "[&_[data-slot=progress-indicator]]:bg-primary",
  },
  close: {
    label: "close",
    badge: "border-warning/40 bg-warning/10 text-warning",
    bar: "[&_[data-slot=progress-indicator]]:bg-warning",
  },
  "out-of-reach": {
    label: "out of reach",
    badge: "border-destructive/40 bg-destructive/10 text-destructive",
    bar: "[&_[data-slot=progress-indicator]]:bg-destructive",
  },
}

/** Track slug → readable label for the blocker line. */
function blockerLabel(blocker: string): string {
  return blocker
    .split("-")
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ")
}

/**
 * COMPANY READINESS — the dashboard centerpiece (PRD v3 §10). Each target is a
 * compact tile in a responsive grid: band chip, big score, a band-toned bar, and
 * the single weighted gap holding it down. Sorted by score upstream.
 */
export function CompanyReadinessList({ companies }: { companies: CompanyReadinessRow[] }) {
  if (companies.length === 0) {
    return (
      <div className="rounded-2xl border border-border bg-card py-12 text-center text-sm text-muted-foreground ring-1 ring-foreground/10">
        No target companies yet. Pick targets in Settings.
      </div>
    )
  }

  return (
    <div className="grid gap-3 sm:grid-cols-2">
      {companies.map((company) => {
        const meta = BAND_META[company.band]
        return (
          <Link
            key={company.slug}
            href={`/companies/${company.slug}`}
            className="group flex flex-col gap-3 rounded-xl border border-border bg-card p-4 ring-1 ring-foreground/10 transition-colors hover:border-primary/40"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <span className="block truncate text-sm font-medium">{company.name}</span>
                <Badge
                  variant="outline"
                  className={cn("mt-1 font-mono text-[10px] uppercase tracking-wide", meta.badge)}
                >
                  {meta.label}
                </Badge>
              </div>
              <span className="shrink-0 font-mono text-3xl font-semibold leading-none tabular-nums">
                {company.score}
              </span>
            </div>
            <Progress
              value={company.score}
              aria-label={`${company.score} of 100`}
              className={cn("h-1.5", meta.bar)}
            />
            <p className="truncate text-xs text-muted-foreground">
              {company.blocker ? `Blocker: ${blockerLabel(company.blocker)} gap` : "No blocking gate"}
            </p>
          </Link>
        )
      })}
    </div>
  )
}
