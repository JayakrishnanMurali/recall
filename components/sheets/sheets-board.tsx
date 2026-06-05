"use client"

import { useMemo, useState } from "react"
import Link from "next/link"
import { toast } from "sonner"
import { Check, Search } from "lucide-react"
import { Progress } from "@/components/ui/progress"
import { Input } from "@/components/ui/input"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { useSettingsStore } from "@/lib/stores/settings-store"
import { cn } from "@/lib/utils"

export interface SheetProblemView {
  slug: string
  qid: string | null
  title: string
  difficulty: "Easy" | "Medium" | "Hard"
  tag: string | null
  solved: boolean
}

export interface SheetView {
  slug: string
  name: string
  problems: SheetProblemView[]
  solvedCount: number
}

const difficultyColor: Record<string, string> = {
  Easy: "text-primary",
  Medium: "text-warning",
  Hard: "text-destructive",
}

type DiffFilter = "All" | "Easy" | "Medium" | "Hard"
type StatusFilter = "All" | "Unsolved" | "Solved"

export function SheetsBoard({ sheets }: { sheets: SheetView[] }) {
  const activeSheetSlug = useSettingsStore((state) => state.activeSheetSlug)
  const update = useSettingsStore((state) => state.update)
  const active = sheets.find((s) => s.slug === activeSheetSlug) ?? sheets[0] ?? null

  const [search, setSearch] = useState("")
  const [diff, setDiff] = useState<DiffFilter>("All")
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("All")

  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase()
    return (active?.problems ?? []).filter((p) => {
      if (query && !p.title.toLowerCase().includes(query)) return false
      if (diff !== "All" && p.difficulty !== diff) return false
      if (statusFilter === "Solved" && !p.solved) return false
      if (statusFilter === "Unsolved" && p.solved) return false
      return true
    })
  }, [active, search, diff, statusFilter])

  const activeTotal = active?.problems.length ?? 0
  const activePct = activeTotal > 0 ? Math.round(((active?.solvedCount ?? 0) / activeTotal) * 100) : 0

  return (
    <div className="space-y-6">
      {/* Compact sheet switcher (switching is rare; keep it slim) */}
      <div className="flex flex-wrap gap-2">
        {sheets.map((sheet) => {
          const total = sheet.problems.length
          const pct = total > 0 ? Math.round((sheet.solvedCount / total) * 100) : 0
          const isActive = active?.slug === sheet.slug
          return (
            <button
              key={sheet.slug}
              onClick={() => {
                update({ activeSheetSlug: sheet.slug })
                toast.success(`${sheet.name} is now your active sheet.`)
              }}
              className={cn(
                "flex items-center gap-2 rounded-lg border px-3.5 py-2 text-sm transition-colors",
                isActive
                  ? "border-primary/50 bg-primary/10 text-primary"
                  : "border-border bg-card text-muted-foreground hover:border-border-strong",
              )}
            >
              {sheet.name}
              <span className="font-mono text-xs opacity-70">{pct}%</span>
            </button>
          )
        })}
      </div>

      {/* Catalog — the focus of the page */}
      <div className="space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div className="min-w-0">
            <h2 className="text-lg font-semibold tracking-tight">{active?.name}</h2>
            <p className="font-mono text-xs text-muted-foreground">
              {active?.solvedCount ?? 0} / {activeTotal} solved · {activePct}%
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

        <Progress value={activePct} className="h-1" />

        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap gap-2">
            {(["All", "Easy", "Medium", "Hard"] as DiffFilter[]).map((d) => (
              <Chip key={d} active={diff === d} onClick={() => setDiff(d)}>
                {d}
              </Chip>
            ))}
          </div>
          <Select value={statusFilter} onValueChange={(v) => setStatusFilter(v as StatusFilter)}>
            <SelectTrigger size="sm" className="w-36">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="All">All problems</SelectItem>
              <SelectItem value="Unsolved">Unsolved</SelectItem>
              <SelectItem value="Solved">Solved</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <p className="font-mono text-[11px] text-muted-foreground">
          {filtered.length} of {activeTotal} problems
        </p>

        <div className="overflow-hidden rounded-2xl border border-border bg-card ring-1 ring-foreground/10">
          {filtered.length === 0 ? (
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
                  <span className="w-10 shrink-0 font-mono text-[11px] text-muted-foreground">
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
                  <span
                    className={cn(
                      "flex-1 truncate text-sm",
                      problem.solved && "text-muted-foreground",
                    )}
                  >
                    {problem.title}
                  </span>
                  {problem.tag ? (
                    <span className="hidden rounded-full border border-border px-2 py-0.5 text-[10px] text-muted-foreground sm:inline">
                      {problem.tag}
                    </span>
                  ) : null}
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

function Chip({
  active,
  onClick,
  children,
}: {
  active: boolean
  onClick: () => void
  children: React.ReactNode
}) {
  return (
    <button
      onClick={onClick}
      className={cn(
        "rounded-full border px-3.5 py-1.5 text-xs transition-colors",
        active
          ? "border-primary/50 bg-primary/10 text-primary"
          : "border-border bg-card text-muted-foreground hover:border-border-strong",
      )}
    >
      {children}
    </button>
  )
}
