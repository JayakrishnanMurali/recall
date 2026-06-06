"use client"

import Link from "next/link"
import { ChevronRight } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { Progress } from "@/components/ui/progress"
import { trackLabel } from "@/lib/tracks/labels"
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

/**
 * COMPANY READINESS — the dashboard centerpiece (PRD v3 §10). A full-width
 * leaderboard: one row per target (score · name · band · bar · blocker), sorted
 * by score. Single column so the layout always fills regardless of how many
 * targets you have. Each row links to the company detail.
 */
export function CompanyReadinessList({ companies }: { companies: CompanyReadinessRow[] }) {
  if (companies.length === 0) {
    return (
      <div className="rounded-2xl border border-dashed border-border bg-card py-12 text-center text-sm text-muted-foreground">
        No target companies yet. Pick targets in Settings.
      </div>
    )
  }

  return (
    <div className="overflow-hidden rounded-2xl border border-border ring-1 ring-foreground/10">
      {companies.map((company, i) => {
        const meta = BAND_META[company.band]
        return (
          <Link
            key={company.slug}
            href={`/companies/${company.slug}`}
            className={cn(
              "group flex items-center gap-4 bg-card px-4 py-3.5 transition-colors hover:bg-accent/40",
              i > 0 && "border-t border-border",
            )}
          >
            <span className="w-9 shrink-0 text-center font-mono text-2xl font-semibold leading-none tabular-nums">
              {company.score}
            </span>
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2">
                <span className="truncate text-sm font-medium">{company.name}</span>
                <Badge
                  variant="outline"
                  className={cn("font-mono text-[10px] uppercase tracking-wide", meta.badge)}
                >
                  {meta.label}
                </Badge>
                <span className="ml-auto truncate text-xs text-muted-foreground">
                  {company.blocker ? `gap: ${trackLabel(company.blocker)}` : "no blocking gate"}
                </span>
              </div>
              <Progress
                value={company.score}
                aria-label={`${company.score} of 100`}
                className={cn("mt-2 h-1.5", meta.bar)}
              />
            </div>
            <ChevronRight
              className="size-4 shrink-0 text-muted-foreground/50 transition-colors group-hover:text-foreground"
              aria-hidden
            />
          </Link>
        )
      })}
    </div>
  )
}
