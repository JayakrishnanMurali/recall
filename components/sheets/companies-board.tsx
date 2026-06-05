"use client"

import { useMemo, useState } from "react"
import Link from "next/link"
import { Check, Search, Building2 } from "lucide-react"
import { Input } from "@/components/ui/input"
import {
  useCompanies,
  useCompanyProblems,
} from "@/lib/hooks/use-today-session"
import { useSettingsStore } from "@/lib/stores/settings-store"
import { cn } from "@/lib/utils"

const difficultyColor: Record<string, string> = {
  Easy: "text-primary",
  Medium: "text-warning",
  Hard: "text-destructive",
}

type DiffFilter = "All" | "Easy" | "Medium" | "Hard"

/**
 * Practice a company's frequently-asked set — a free-time surface, fully
 * independent of the daily sheet. Pick a company, see its problems ranked by
 * ask-frequency, click to solve. The frequency numbers are curated estimates.
 */
export function CompaniesBoard() {
  const { data: companyData } = useCompanies()
  const companies = useMemo(() => companyData?.companies ?? [], [companyData])

  const remembered = useSettingsStore((state) => state.targetCompanySlug)
  const update = useSettingsStore((state) => state.update)
  const selected = remembered ?? companies[0]?.slug ?? null

  const { data, isLoading } = useCompanyProblems(selected)
  const [search, setSearch] = useState("")
  const [diff, setDiff] = useState<DiffFilter>("All")

  const problems = useMemo(() => data?.problems ?? [], [data])
  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase()
    return problems.filter((p) => {
      if (query && !p.title.toLowerCase().includes(query)) return false
      if (diff !== "All" && p.difficulty !== diff) return false
      return true
    })
  }, [problems, search, diff])

  const solvedCount = problems.filter((p) => p.solved).length

  if (companies.length === 0) {
    return (
      <p className="rounded-2xl border border-border bg-card px-4 py-10 text-center text-sm text-muted-foreground">
        No companies yet.
      </p>
    )
  }

  return (
    <div className="space-y-6">
      {/* Company picker */}
      <div className="flex flex-wrap gap-2">
        {companies.map((company) => (
          <button
            key={company.slug}
            onClick={() => update({ targetCompanySlug: company.slug })}
            className={cn(
              "flex items-center gap-2 rounded-lg border px-3.5 py-2 text-sm transition-colors",
              selected === company.slug
                ? "border-primary/50 bg-primary/10 text-primary"
                : "border-border bg-card text-muted-foreground hover:border-border-strong",
            )}
          >
            <Building2 className="size-3.5" aria-hidden />
            {company.name}
            <span className="font-mono text-xs opacity-70">{company.problemCount}</span>
          </button>
        ))}
      </div>

      <div className="space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div className="min-w-0">
            <h2 className="text-lg font-semibold tracking-tight">{data?.name ?? "…"}</h2>
            <p className="font-mono text-xs text-muted-foreground">
              {`${solvedCount} / ${problems.length} solved · ranked by how often it's asked`}
            </p>
          </div>
          <div className="relative">
            <Search className="absolute left-2.5 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground" aria-hidden />
            <Input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search problems"
              className="h-9 w-56 pl-8 text-sm"
            />
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          {(["All", "Easy", "Medium", "Hard"] as DiffFilter[]).map((d) => (
            <button
              key={d}
              onClick={() => setDiff(d)}
              className={cn(
                "rounded-full border px-3.5 py-1.5 text-xs transition-colors",
                diff === d
                  ? "border-primary/50 bg-primary/10 text-primary"
                  : "border-border bg-card text-muted-foreground hover:border-border-strong",
              )}
            >
              {d}
            </button>
          ))}
        </div>

        <p className="font-mono text-[11px] text-muted-foreground">
          {`curated estimates · ${filtered.length} of ${problems.length} problems`}
        </p>

        <div className="overflow-hidden rounded-2xl border border-border bg-card ring-1 ring-foreground/10">
          {isLoading ? (
            <p className="px-4 py-10 text-center text-sm text-muted-foreground">Loading…</p>
          ) : filtered.length === 0 ? (
            <p className="px-4 py-10 text-center text-sm text-muted-foreground">
              No problems match these filters.
            </p>
          ) : (
            <div className="divide-y divide-border">
              {filtered.map((problem) => (
                <Link
                  key={problem.slug}
                  href={`/solve/${problem.slug}`}
                  className="flex items-center gap-3 px-4 py-2.5 transition-colors hover:bg-accent/50"
                >
                  <span className="w-8 shrink-0 font-mono text-[11px] text-muted-foreground">
                    {problem.qid}
                  </span>
                  <span
                    className={cn(
                      "flex size-4 shrink-0 items-center justify-center rounded-full",
                      problem.solved ? "bg-primary/15 text-primary" : "text-transparent",
                    )}
                  >
                    <Check className="size-3" aria-hidden />
                  </span>
                  <span className={cn("flex-1 truncate text-sm", problem.solved && "text-muted-foreground")}>
                    {problem.title}
                  </span>
                  {problem.patternName ? (
                    <span className="hidden rounded-full border border-border px-2 py-0.5 text-[10px] text-muted-foreground sm:inline">
                      {problem.patternName}
                    </span>
                  ) : null}
                  {/* Frequency bar */}
                  <span className="hidden w-16 items-center gap-1 sm:flex" title={`asked ~${problem.frequency}/100 · ${problem.recency}`}>
                    <span className="h-1 flex-1 overflow-hidden rounded-full bg-muted">
                      <span
                        className="block h-full rounded-full bg-primary/70"
                        style={{ width: `${problem.frequency}%` }}
                      />
                    </span>
                  </span>
                  <span className={cn("w-16 text-right font-mono text-xs", difficultyColor[problem.difficulty])}>
                    {problem.difficulty}
                  </span>
                </Link>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
