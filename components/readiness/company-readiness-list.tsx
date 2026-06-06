"use client"

import Link from "next/link"
import { ChevronRight } from "lucide-react"
import type { CompanyBand } from "@/lib/types"
import { cn } from "@/lib/utils"

export interface CompanyReadinessRow {
  slug: string
  name: string
  score: number
  band: CompanyBand
  blocker: string | null
}

const BAND_META: Record<CompanyBand, { label: string; dot: string; chip: string }> = {
  ready: {
    label: "ready",
    dot: "bg-primary",
    chip: "border-primary/40 bg-primary/10 text-primary",
  },
  close: {
    label: "close",
    dot: "bg-warning",
    chip: "border-warning/40 bg-warning/10 text-warning",
  },
  "out-of-reach": {
    label: "out of reach",
    dot: "bg-destructive",
    chip: "border-destructive/40 bg-destructive/10 text-destructive",
  },
}

/** Track slug → readable label for the blocker line. */
function blockerLabel(blocker: string): string {
  return blocker
    .split("-")
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ")
}

/** Ten-dot readiness bar: dots fill in the band's tone up to the score. */
function DotBar({ score, band }: { score: number; band: CompanyBand }) {
  const filled = Math.round(score / 10)
  return (
    <div className="flex items-center gap-1" aria-label={`${score} of 100`}>
      {Array.from({ length: 10 }, (_, i) => (
        <span
          key={i}
          className={cn(
            "h-2 w-2 rounded-full",
            i < filled ? BAND_META[band].dot : "bg-muted",
          )}
        />
      ))}
    </div>
  )
}

/**
 * COMPANY READINESS — the dashboard centerpiece (PRD v3 §10). Each target reads
 * as a 10-dot bar + band chip + the single weighted gap holding it down. Sorted
 * by score upstream; rendered most-ready first.
 */
export function CompanyReadinessList({ companies }: { companies: CompanyReadinessRow[] }) {
  if (companies.length === 0) {
    return (
      <div className="rounded-2xl border border-border bg-card py-12 text-center text-sm text-muted-foreground ring-1 ring-foreground/10">
        No target companies yet. Pick targets on the Plan page.
      </div>
    )
  }

  return (
    <div className="space-y-2">
      {companies.map((company) => {
        const meta = BAND_META[company.band]
        return (
          <Link
            key={company.slug}
            href={`/companies/${company.slug}`}
            className="group flex items-center gap-4 rounded-xl border border-border bg-card px-4 py-3.5 ring-1 ring-foreground/10 transition-colors hover:border-primary/40"
          >
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2">
                <span className="truncate text-sm font-medium">{company.name}</span>
                <span
                  className={cn(
                    "rounded-full border px-2 py-0.5 font-mono text-[10px] uppercase tracking-wide",
                    meta.chip,
                  )}
                >
                  {meta.label}
                </span>
              </div>
              {company.blocker ? (
                <p className="mt-1 truncate text-xs text-muted-foreground">
                  Blocker: {blockerLabel(company.blocker)} gap
                </p>
              ) : (
                <p className="mt-1 truncate text-xs text-muted-foreground">No blocking gate</p>
              )}
            </div>
            <DotBar score={company.score} band={company.band} />
            <span className="w-10 text-right font-mono text-lg font-semibold tabular-nums">
              {company.score}
            </span>
            <ChevronRight className="size-4 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5" aria-hidden />
          </Link>
        )
      })}
    </div>
  )
}
