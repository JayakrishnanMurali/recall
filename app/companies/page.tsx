"use client"

import Link from "next/link"
import { ChevronRight, Zap } from "lucide-react"
import { PageContainer } from "@/components/page-container"
import { useCompanies, type CompanyListItem } from "@/lib/hooks/use-companies"
import type { CompanyBand } from "@/lib/types"
import { cn } from "@/lib/utils"

const BAND_CHIP: Record<CompanyBand, { label: string; className: string }> = {
  ready: { label: "ready", className: "border-primary/40 bg-primary/10 text-primary" },
  close: { label: "close", className: "border-warning/40 bg-warning/10 text-warning" },
  "out-of-reach": {
    label: "out of reach",
    className: "border-destructive/40 bg-destructive/10 text-destructive",
  },
}

function CompanyRow({ company }: { company: CompanyListItem }) {
  const chip = BAND_CHIP[company.band]
  return (
    <Link
      href={`/companies/${company.slug}`}
      className="group flex items-center gap-4 rounded-xl border border-border bg-card px-4 py-3.5 ring-1 ring-foreground/10 transition-colors hover:border-primary/40"
    >
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2">
          <span className="truncate text-sm font-medium">{company.name}</span>
          {company.execution ? (
            <span className="flex items-center gap-1 rounded-full border border-primary/40 bg-primary/10 px-1.5 py-0.5 font-mono text-[10px] uppercase tracking-wide text-primary">
              <Zap className="size-2.5" aria-hidden /> execution
            </span>
          ) : null}
        </div>
        <p className="mt-1 text-xs text-muted-foreground">
          {company.roundCount} rounds
          {company.blocker ? ` · blocked on ${company.blocker.replace(/-/g, " ")}` : ""}
        </p>
      </div>
      <span
        className={cn(
          "rounded-full border px-2 py-0.5 font-mono text-[10px] uppercase tracking-wide",
          chip.className,
        )}
      >
        {chip.label}
      </span>
      <span className="w-10 text-right font-mono text-lg font-semibold tabular-nums">
        {company.score}
      </span>
      <ChevronRight
        className="size-4 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5"
        aria-hidden
      />
    </Link>
  )
}

export default function CompaniesPage() {
  const { data, isLoading } = useCompanies()
  const companies = data?.companies ?? []
  const targets = companies.filter((company) => company.isTarget)
  const others = companies.filter((company) => !company.isTarget)

  return (
    <PageContainer
      title="Companies"
      description="Your targets, ranked by how ready you are for their loop. Open one to see the rounds and weighted gaps."
    >
      {isLoading ? (
        <div className="rounded-2xl border border-border bg-card py-16 text-center text-sm text-muted-foreground ring-1 ring-foreground/10">
          Loading companies…
        </div>
      ) : (
        <div className="space-y-6">
          <section>
            <h2 className="mb-3 text-sm font-medium">Targets</h2>
            {targets.length === 0 ? (
              <p className="rounded-xl border border-border bg-card px-4 py-6 text-center text-sm text-muted-foreground ring-1 ring-foreground/10">
                No targets selected yet. Choose them on the Plan page.
              </p>
            ) : (
              <div className="space-y-2">
                {targets.map((company) => (
                  <CompanyRow key={company.slug} company={company} />
                ))}
              </div>
            )}
          </section>

          {others.length > 0 ? (
            <section>
              <h2 className="mb-3 text-sm font-medium text-muted-foreground">Other companies</h2>
              <div className="space-y-2">
                {others.map((company) => (
                  <CompanyRow key={company.slug} company={company} />
                ))}
              </div>
            </section>
          ) : null}
        </div>
      )}
    </PageContainer>
  )
}
