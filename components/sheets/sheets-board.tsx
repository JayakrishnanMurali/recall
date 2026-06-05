"use client"

import Link from "next/link"
import { toast } from "sonner"
import { Check } from "lucide-react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Progress } from "@/components/ui/progress"
import { Badge } from "@/components/ui/badge"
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

/**
 * Sheet cards are selectable — clicking one makes it the active sheet (which
 * feeds the Today New queue) and shows its catalog. The active sheet is stored
 * in settings and highlighted.
 */
export function SheetsBoard({ sheets }: { sheets: SheetView[] }) {
  const activeSheetSlug = useSettingsStore((state) => state.activeSheetSlug)
  const update = useSettingsStore((state) => state.update)

  // Fall back to the first sheet if the stored active slug isn't present.
  const active =
    sheets.find((s) => s.slug === activeSheetSlug) ?? sheets[0] ?? null

  return (
    <>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {sheets.map((sheet) => {
          const total = sheet.problems.length
          const pct = total > 0 ? Math.round((sheet.solvedCount / total) * 100) : 0
          const isActive = active?.slug === sheet.slug
          return (
            <button key={sheet.slug} onClick={() => update({ activeSheetSlug: sheet.slug })} className="text-left">
              <Card
                className={cn(
                  "h-full transition-colors",
                  isActive ? "ring-2 ring-primary" : "hover:border-border-strong",
                )}
              >
                <CardHeader>
                  <CardTitle className="flex items-center justify-between gap-2 text-base">
                    <span>{sheet.name}</span>
                    {isActive ? (
                      <span className="rounded-full bg-primary/15 px-2 py-0.5 text-[10px] font-medium text-primary">
                        active
                      </span>
                    ) : null}
                  </CardTitle>
                  <p className="font-mono text-xs text-muted-foreground">
                    {sheet.solvedCount} / {total} solved
                  </p>
                </CardHeader>
                <CardContent className="space-y-3">
                  <Progress value={pct} />
                  <span className="font-mono text-xs text-muted-foreground">{pct}%</span>
                </CardContent>
              </Card>
            </button>
          )
        })}
      </div>

      <div className="mt-10 mb-3 flex items-center justify-between">
        <h2 className="text-sm font-semibold text-muted-foreground">
          Catalog · {active?.name ?? "none"}
        </h2>
        <span className="font-mono text-xs text-muted-foreground">
          {active?.problems.length ?? 0} problems
        </span>
      </div>
      <Card className="overflow-hidden py-0">
        <div className="divide-y divide-border">
          {(active?.problems ?? []).map((problem) => (
            <Link
              key={problem.slug}
              href={`/solve/${problem.slug}`}
              className="flex items-center gap-4 px-4 py-2.5 transition-colors hover:bg-accent/50"
            >
              <span className="w-10 font-mono text-[11px] text-muted-foreground">
                {problem.qid}
              </span>
              {problem.solved ? (
                <Check className="size-3.5 text-primary" aria-label="solved" />
              ) : (
                <span className="size-3.5" />
              )}
              <span className="flex-1 truncate text-sm">{problem.title}</span>
              <Badge variant="outline" className="hidden font-normal text-muted-foreground sm:inline-flex">
                {problem.tag}
              </Badge>
              <span className={cn("w-16 text-right font-mono text-xs", difficultyColor[problem.difficulty])}>
                {problem.difficulty}
              </span>
            </Link>
          ))}
        </div>
      </Card>
    </>
  )
}
